"""CineCircuit 保种后移动到 115 上传目录 插件。

工作方式（只做本地文件移动，不直接上传）：
1. 定时巡检 qBittorrent / Transmission 的已完成种子；
2. 任务的保存路径位于某一行「保种目录」内；
3. 任务已完成、做种时长达到「最短保种时间」；
4. 按「目录对应（每行一组）」把本地源文件/目录【移动】到该行右侧的
   「115 上传目录」：
       /media1/downloads/seed/电视剧/国漫/xxx
       /media1/downloads/115/电视剧/国漫/xxx
   对应关系与 CineCircuit 的「目录配置」一致（一行一组，从上到下）。
5. CineCircuit 的 115 网盘「上传整理」已启用目录监控（monitor_type=directory），
   检测到 115 上传目录出现新文件后会自动上传到网盘，插件不直接调用上传接口。

设计要点：
- 「目录对应」每行一组「保种目录 => 上传目录」，一行只对应一个目标，
  目录多时不会因为顺序错位而串目录。
- 移动时先在同一文件系统内 rename（快），跨文件系统回退为 shutil.move。
- 目标目录已存在同名文件/目录时跳过，不覆盖。
- 每个任务的状态持久化在插件状态里（waiting/moved/dry_run/skipped/failed），
  已移动的任务不会因为再次巡检重复处理。
- 默认 dry_run=true：只记录命中任务与计划移动路径，不真正移动文件。
- 同时提供「统计页面」（page/snapshot 接口）：显示保种等待中、已移动数量
  与最近记录。
"""

from __future__ import annotations

import ast
import json
import os
import shutil
import sqlite3
import time
import zlib
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import PluginBase, PluginContext, PluginEvent

from .manifest import manifest


NAMESPACE = "seed-upload-after-seed"
PLUGIN_VERSION = "1.3.2"
LAST_RUN_KEY = "last_run"
HISTORY_LIMIT = 100
INVENTORY_PAGE = 200
MAX_SCAN_PER_DOWNLOADER = 5000
TASK_KEY_PREFIX = "task:"

STAGE_WAITING = "waiting"
STAGE_MOVED = "moved"
STAGE_DONE = "done"
STAGE_FAILED = "failed"
STAGE_DRY = "dry_run"
STAGE_SKIPPED = "skipped"


def _now_text() -> str:
    return time.strftime("%Y-%m-%d %H:%M:%S")


def _to_bool(value: Any, default: bool = False) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        text = value.strip().lower()
        if text in {"1", "true", "yes", "on", "y"}:
            return True
        if text in {"0", "false", "no", "off", "n", ""}:
            return False
    return default


def _to_int(value: Any, default: int = 0) -> int:
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return default


def _split_values(value: Any) -> List[str]:
    if isinstance(value, (list, tuple, set)):
        raw = [str(item) for item in value]
    else:
        raw = [str(value or "")]
    result: List[str] = []
    for item in raw:
        normalized = item.replace("，", ",").replace("\r", "\n").replace("\n", ",")
        for part in normalized.split(","):
            cleaned = part.strip()
            if cleaned and cleaned not in result:
                result.append(cleaned)
    return result


def _split_lines(value: Any) -> List[str]:
    """按行/逗号拆分配置文本。"""
    raw = str(value or "")
    text = raw.replace("，", ",").replace("\r", "\n")
    result: List[str] = []
    for piece in text.split("\n"):
        for sub in piece.split(","):
            cleaned = sub.strip()
            if cleaned:
                result.append(cleaned)
    return result


def _norm_path(value: Any) -> str:
    """规范化容器/Linux 路径（不依赖宿主操作系统，Windows 上也不会变成反斜杠）。"""
    text = str(value or "").strip().replace("\\", "/")
    if not text:
        return ""
    parts: List[str] = []
    for piece in text.split("/"):
        if piece in ("", "."):
            continue
        if piece == "..":
            if parts:
                parts.pop()
            continue
        parts.append(piece)
    return "/" + "/".join(parts) if text.startswith("/") else "/".join(parts)


def _under_any(path: str, roots: List[str]) -> bool:
    if not roots:
        return True
    for root in roots:
        if path == root or path.startswith(root.rstrip("/") + "/"):
            return True
    return False


def _format_duration(seconds: float) -> str:
    seconds = max(0.0, float(seconds or 0))
    hours = seconds / 3600.0
    if hours >= 24:
        return f"{hours / 24.0:.1f} 天"
    if hours >= 1:
        return f"{hours:.1f} 小时"
    return f"{seconds / 60.0:.0f} 分钟"


def _norm_media_type(value: Any) -> str:
    """规范化媒体类型：movie / tv。"""
    text = str(value or "").strip().lower()
    if text in {"movie", "film", "电影"}:
        return "movie"
    if text in {"tv", "series", "show", "电视剧", "动漫", "番剧", "anime"}:
        return "tv"
    return ""


CCWJ_MAGIC = b"CCWJ\x01"


def _decode_task_payload(payload: Any) -> Dict[str, Any]:
    """解码 download_task_metadata.payload（CCWJ 压缩或 JSON 文本）。"""
    if payload is None:
        return {}
    raw: Any = payload
    if isinstance(raw, str):
        if raw.startswith("b'") or raw.startswith('b"'):
            try:
                raw = ast.literal_eval(raw)
            except (ValueError, SyntaxError):
                return {}
        if isinstance(raw, str):
            try:
                data = json.loads(raw)
            except Exception:  # noqa: BLE001
                return {}
            return data if isinstance(data, dict) else {}
    if isinstance(raw, (bytes, bytearray, memoryview)):
        try:
            data_bytes = bytes(raw)
            if data_bytes.startswith(CCWJ_MAGIC):
                data_bytes = zlib.decompress(data_bytes[len(CCWJ_MAGIC) + 8:])
            text = data_bytes.decode("utf-8")
        except Exception:  # noqa: BLE001
            return {}
        try:
            data = json.loads(text)
        except Exception:  # noqa: BLE001
            return {}
        return data if isinstance(data, dict) else {}
    return {}


def _host_task_media_types() -> Dict[str, str]:
    """读取 CC 下载任务元数据，返回 {task_hash(lower): media_type(movie/tv)}。"""
    path = _config_db_path()
    if path is None:
        return {}
    result: Dict[str, str] = {}
    try:
        con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
        try:
            rows = con.execute("select external_id, payload from download_task_metadata").fetchall()
        finally:
            con.close()
    except Exception:  # noqa: BLE001
        return result
    for external_id, payload in rows or []:
        task_hash = str(external_id or "").strip().lower()
        if not task_hash:
            continue
        data = _decode_task_payload(payload)
        mtype = str(data.get("media_type") or data.get("type") or "").strip().lower()
        media = data.get("media") if isinstance(data.get("media"), dict) else {}
        if not mtype and isinstance(media, dict):
            mtype = str(media.get("media_type") or "").strip().lower()
        if mtype in {"movie", "tv"}:
            result[task_hash] = mtype
    return result


def _task_media_type(task: Dict[str, Any], host_media_types: Dict[str, str]) -> str:
    """任务媒体类型：优先任务自带字段，再查 CC 下载元数据。"""
    for key in ("media_type", "type"):
        value = str(task.get(key) or "").strip().lower()
        if value in {"movie", "tv"}:
            return value
    media = task.get("media") if isinstance(task.get("media"), dict) else {}
    if isinstance(media, dict):
        value = str(media.get("media_type") or "").strip().lower()
        if value in {"movie", "tv"}:
            return value
    task_hash = str(task.get("hash") or "").strip().lower()
    return host_media_types.get(task_hash, "")


def _default_config() -> Dict[str, Any]:
    return {
        "enabled": False,
        "dry_run": True,
        "notification_enabled": False,
        "downloaders": [],
        "dir_pairs": "/media1/downloads/seed => /media1/downloads/115\n/media2/downloads/seed => /media2/downloads/115",
        "min_seed_hours": 72,
        "check_interval_minutes": 30,
        "required_tags": "",
        "exclude_tags": "",
        "run_once": False,
    }


def _normalize_config(raw: Any) -> Dict[str, Any]:
    cfg = _default_config()
    if not isinstance(raw, dict):
        return cfg
    cfg["enabled"] = _to_bool(raw.get("enabled"), False)
    cfg["dry_run"] = _to_bool(raw.get("dry_run"), True)
    cfg["notification_enabled"] = _to_bool(raw.get("notification_enabled"), False)
    cfg["run_once"] = _to_bool(raw.get("run_once"), False)
    if "downloaders" in raw:
        cfg["downloaders"] = _split_values(raw.get("downloaders"))
    for key in ("dir_pairs", "required_tags", "exclude_tags"):
        if key in raw and raw.get(key) is not None:
            cfg[key] = str(raw.get(key) or "")
    # 兼容旧配置（1.1.0 的 seed_paths / upload_paths / path_mappings）
    legacy_pairs = _legacy_pairs(raw)
    if legacy_pairs and "dir_pairs" not in raw:
        cfg["dir_pairs"] = "\n".join(f"{src} => {dst}" for src, dst in legacy_pairs)
    if "min_seed_hours" in raw:
        cfg["min_seed_hours"] = max(1, _to_int(raw.get("min_seed_hours"), 72))
    if "check_interval_minutes" in raw:
        cfg["check_interval_minutes"] = max(5, _to_int(raw.get("check_interval_minutes"), 30))
    return cfg


def _split_pair_line(line: str) -> Optional[Tuple[str, str]]:
    """解析一行「保种目录 => 上传目录」（支持 =>、->、=）。"""
    text = str(line or "").strip()
    if not text or text.startswith("#"):
        return None
    for sep in ("=>", "->", "="):
        if sep in text:
            left, right = text.split(sep, 1)
            src = _norm_path(left.strip())
            dst = _norm_path(right.strip())
            if src.startswith("/") and dst.startswith("/"):
                return src, dst
            return None
    return None


def _split_pair_meta(line: str) -> Optional[Tuple[str, str, str, str]]:
    """解析一行，返回 (名称, 媒体类型, 保种目录, 上传目录)。

    兼容两种写法：
    - 旧格式：/seed => /115
    - 新格式：名称 | 媒体类型 | /seed => /115
      （名称、媒体类型都可省略：`电视剧 | /seed => /115` 或 `电视剧 | tv | /seed => /115`）
    """
    text = str(line or "").strip()
    if not text or text.startswith("#"):
        return None
    pair = None
    for sep in ("=>", "->", "="):
        if sep in text:
            pair = text.split(sep, 1)
            break
    if pair is None:
        return None
    left_raw = pair[0].strip()
    right_raw = pair[1].strip()
    name = ""
    media_type = ""
    src_path = ""
    parts = [seg.strip() for seg in left_raw.split("|") if seg.strip()]
    text_parts = []
    for seg in parts:
        if seg.startswith("/") or seg.startswith("./"):
            src_path = seg
            break
        text_parts.append(seg)
    if text_parts:
        first = text_parts[0]
        # 第一个文本段优先作为名称；若它是纯英文类型词（movie/tv），则当作媒体类型
        if first.lower() in {"movie", "film", "tv", "series", "show"}:
            normalized = _norm_media_type(first)
            if normalized:
                media_type = normalized
            name = ""
            rest = text_parts[1:]
        else:
            name = first
            rest = text_parts[1:]
        for seg in rest:
            normalized = _norm_media_type(seg)
            if normalized and not media_type:
                media_type = normalized
    if not src_path:
        return None
    src = _norm_path(src_path)
    dst = _norm_path(right_raw)
    if not src.startswith("/") or not dst.startswith("/"):
        return None
    return name, media_type, src, dst


def _explicit_pairs(config: Dict[str, Any]) -> List[Tuple[str, str]]:
    """解析「目录对应」配置：每行一组，一行就是一个「保种目录 => 上传目录」。"""
    return [(src, dst) for _name, _mtype, src, dst in _explicit_pair_metas(config)]


def _explicit_pair_metas(config: Dict[str, Any]) -> List[Tuple[str, str, str, str]]:
    """解析「目录对应」配置：返回 [(名称, 媒体类型, 保种目录, 上传目录)]。"""
    metas: List[Tuple[str, str, str, str]] = []
    for line in str(config.get("dir_pairs") or "").replace("，", ",").replace("\r", "\n").split("\n"):
        parsed = _split_pair_meta(line)
        if parsed:
            metas.append(parsed)
    return metas


def _legacy_pairs(raw: Dict[str, Any]) -> List[Tuple[str, str]]:
    """从 1.1.0 的 seed_paths/upload_paths/path_mappings 推导出目录对应。"""
    pairs = _split_pair_mappings(raw.get("path_mappings"))
    if pairs:
        return pairs
    seeds = _legacy_roots(raw.get("seed_paths"))
    uploads = _legacy_roots(raw.get("upload_paths"))
    return [(src, dst) for src, dst in zip(seeds, uploads)]


def _legacy_roots(text: Any) -> List[str]:
    roots: List[str] = []
    for line in _split_lines(text):
        path = _norm_path(line)
        if path.startswith("/") and path not in roots:
            roots.append(path)
    return roots


def _split_pair_mappings(text: Any) -> List[Tuple[str, str]]:
    pairs: List[Tuple[str, str]] = []
    for line in _split_lines(text):
        parsed = _split_pair_line(line)
        if parsed:
            pairs.append(parsed)
    return pairs


def _seed_roots(config: Dict[str, Any]) -> List[str]:
    """所有保种目录（「目录对应」每行左侧）。"""
    roots: List[str] = []
    for src, _dst in _explicit_pairs(config):
        if src not in roots:
            roots.append(src)
    return roots


def _upload_roots(config: Dict[str, Any]) -> List[str]:
    """所有 115 上传目录（「目录对应」每行右侧）。"""
    roots: List[str] = []
    for _src, dst in _explicit_pairs(config):
        if dst not in roots:
            roots.append(dst)
    return roots


def _pair_meta_for_save_path(save_path: str, config: Dict[str, Any]) -> Optional[Tuple[str, str, str, str]]:
    """找到 save_path 所属的（名称, 媒体类型, 保种目录, 115上传目录）；选最长前缀匹配。"""
    save_path = _norm_path(save_path)
    if not save_path:
        return None
    matched: List[Tuple[str, str, str, str]] = []
    for meta in _explicit_pair_metas(config):
        _name, _mtype, src, _dst = meta
        if save_path == src or save_path.startswith(src.rstrip("/") + "/"):
            matched.append(meta)
    if not matched:
        return None
    matched.sort(key=lambda item: len(item[2]), reverse=True)
    return matched[0]


def _pair_for_save_path(save_path: str, config: Dict[str, Any]) -> Tuple[str, str]:
    """找到 save_path 所属的（保种目录, 115上传目录）对应；选最长前缀匹配。"""
    meta = _pair_meta_for_save_path(save_path, config)
    if not meta:
        return "", ""
    return meta[2], meta[3]


def _media_type_allowed(media_type: str, row_media_type: str) -> bool:
    """行的媒体类型过滤：行为空=全部；任务类型匹配放行；任务类型未知时按目录推断（由调用方传入）。"""
    if not row_media_type:
        return True
    if not media_type:
        # 任务未知媒体类型：不拦截（保守放行，避免误跳过）；若目录能推断出类型，调用方会传入推断值
        return True
    return media_type == row_media_type


def _infer_media_type_from_save_path(save_path: str, config: Dict[str, Any]) -> str:
    """按目录对应关系反推媒体类型：同一保种目录内，只有一种行类型时返回它。"""
    save_path = _norm_path(save_path)
    if not save_path:
        return ""
    matched: List[Tuple[str, str, str, str]] = []
    for meta in _explicit_pair_metas(config):
        _name, _mtype, src, _dst = meta
        if save_path == src or save_path.startswith(src.rstrip("/") + "/"):
            matched.append(meta)
    types = {m for _n, m, _s, _d in matched if m}
    if len(types) == 1:
        return next(iter(types))
    return ""


def _resolve_upload_root(save_path: str, config: Dict[str, Any], *, media_type: str = "") -> str:
    """根据任务的保存路径，返回该行对应的 115 上传目录；找不到返回空。"""
    _src, dst = _pair_for_save_path(save_path, config)
    return dst


def _tag_sets(config: Dict[str, Any]) -> Tuple[set, set]:
    required = {item.casefold() for item in _split_values(config.get("required_tags"))}
    excluded = {item.casefold() for item in _split_values(config.get("exclude_tags"))}
    return required, excluded


def _task_tags(task: Dict[str, Any]) -> set:
    raw = task.get("tags")
    if isinstance(raw, (list, tuple, set)):
        values = [str(item) for item in raw]
    else:
        values = str(raw or "").replace("，", ",").split(",")
    return {value.strip().casefold() for value in values if value.strip()}


def _tag_allowed(task: Dict[str, Any], required: set, excluded: set) -> bool:
    tags = _task_tags(task)
    if required and not required.issubset(tags):
        return False
    if excluded and tags & excluded:
        return False
    return True


def _enable_config_errors(context: PluginContext) -> List[str]:
    errors: List[str] = []
    cfg = _normalize_config(dict(context.config or {}))
    if not cfg["enabled"]:
        errors.append("请先在插件配置中开启「启用保种后自动移动到 115 上传目录」")
    if not _explicit_pairs(cfg):
        errors.append("「目录对应」需至少填写一行「保种目录 => 115 上传目录」，两侧都要是以 / 开头的绝对路径")
    return errors


# ------------------------------------------------------------------ 状态
def _state(context: PluginContext) -> Any:
    return context.state.scoped(NAMESPACE)


def _task_key(downloader_id: str, task_hash: str) -> str:
    return f"{str(downloader_id or '').lower()}:{str(task_hash or '').lower()}"


def _load_processed(context: PluginContext) -> Dict[str, Dict[str, Any]]:
    result: Dict[str, Dict[str, Any]] = {}
    try:
        rows = _state(context).list(prefix=TASK_KEY_PREFIX, limit=500)
    except Exception:  # noqa: BLE001
        return result
    for row in rows or []:
        key = str(row.get("key") or "")
        value = row.get("value")
        if key.startswith(TASK_KEY_PREFIX) and isinstance(value, dict):
            result[key[len(TASK_KEY_PREFIX):]] = value
    return result


def _save_task_state(context: PluginContext, key: str, record: Dict[str, Any]) -> None:
    try:
        _state(context).set(TASK_KEY_PREFIX + key, record)
    except Exception:  # noqa: BLE001
        pass


def _save_last_run(context: PluginContext, summary: Dict[str, Any]) -> None:
    try:
        store = _state(context)
        store.set(LAST_RUN_KEY, summary)
        history = store.get("history") or []
        if not isinstance(history, list):
            history = []
        store.set("history", ([summary] + history)[:HISTORY_LIMIT])
    except Exception:  # noqa: BLE001
        pass


def _get_last_run(context: PluginContext) -> Optional[Dict[str, Any]]:
    try:
        value = _state(context).get(LAST_RUN_KEY)
    except Exception:  # noqa: BLE001
        return None
    return value if isinstance(value, dict) else None


# ------------------------------------------------------------------ 宿主访问
def _config_db_path() -> Optional[Path]:
    config_dir = os.getenv("CONFIG_DIR") or "/config"
    path = Path(config_dir) / "cc.db"
    try:
        if path.is_file():
            return path
    except OSError:
        pass
    return None


def _host_main_config() -> Dict[str, Any]:
    path = _config_db_path()
    if path is None:
        return {}
    try:
        con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
        try:
            row = con.execute("select payload from application_config where key='main'").fetchone()
        finally:
            con.close()
        if row and row[0]:
            data = json.loads(row[0])
            if isinstance(data, dict):
                return data
    except Exception:  # noqa: BLE001
        pass
    return {}


def _local_folder_listing(path: str) -> Dict[str, Any]:
    """列出容器内本地目录（与 CC /config/local-folders 返回结构一致）。"""
    requested = str(path or "").strip() or "/"
    target = None
    try:
        candidate = Path(requested).expanduser()
        if candidate.is_dir():
            target = candidate.resolve()
        else:
            parent_candidate = candidate.parent
            if parent_candidate.is_dir():
                target = parent_candidate.resolve()
    except Exception:  # noqa: BLE001
        target = None
    if target is None:
        target = Path("/")
    folders: List[Dict[str, str]] = []
    try:
        children = sorted(target.iterdir(), key=lambda item: item.name.lower())
    except OSError as error:
        raise ValueError(f"无法读取本地目录：{error}") from error
    for child in children:
        try:
            if child.is_dir():
                folders.append({"name": child.name, "path": str(child.resolve())})
        except OSError:
            continue
    parent = target.parent if target.parent != target else None
    return {
        "current": str(target),
        "parent": str(parent) if parent else "",
        "folders": folders,
        "roots": [],
    }


def _host_downloaders(main: Dict[str, Any]) -> List[Dict[str, Any]]:
    section = main.get("downloaders") if isinstance(main, dict) else None
    items = section.get("items") if isinstance(section, dict) else section
    return [item for item in (items or []) if isinstance(item, dict)]


# ------------------------------------------------------------------ 下载器任务
def _seeding_seconds(task: Dict[str, Any]) -> Optional[float]:
    for key in ("seed_hours", "seeding_seconds", "seed_seconds"):
        value = task.get(key)
        if value is None:
            continue
        try:
            number = float(value)
        except (TypeError, ValueError):
            continue
        if number >= 0:
            return number * 3600.0 if key == "seed_hours" else number
    for key in ("seedTime", "seeding_time", "secondsSeeding"):
        if task.get(key) is None:
            continue
        try:
            number = float(task.get(key))
        except (TypeError, ValueError):
            continue
        if number >= 0:
            return number
    return None


def _completed_timestamp(task: Dict[str, Any]) -> float:
    for key in ("completed_on", "completion_on", "doneDate", "completed_at"):
        value = task.get(key)
        if value:
            try:
                number = float(value)
                if number > 0:
                    return number
            except (TypeError, ValueError):
                continue
    return 0.0


def _is_completed(task: Dict[str, Any]) -> bool:
    try:
        progress = float(task.get("progress") or 0)
        amount_left = int(task.get("amount_left") or 0)
    except (TypeError, ValueError):
        return False
    return progress >= 100.0 and amount_left == 0


async def _list_downloader_tasks(context: PluginContext, downloader_id: str) -> List[Dict[str, Any]]:
    try:
        sdk = context.sdk.require("torrents", min_version=1)
    except Exception:  # noqa: BLE001
        return []
    tasks: List[Dict[str, Any]] = []
    offset = 0
    while offset < MAX_SCAN_PER_DOWNLOADER:
        try:
            page = await sdk.inventory(
                downloader_id,
                offset=offset,
                limit=INVENTORY_PAGE,
                completed_only=False,
            )
        except TypeError:
            page = await sdk.inventory(downloader_id, offset=offset, limit=INVENTORY_PAGE)
        items = page.get("items") or []
        tasks.extend(item for item in items if isinstance(item, dict))
        total = int(page.get("total") or 0)
        offset += len(items)
        if not items or offset >= total or len(items) < INVENTORY_PAGE:
            break
    return tasks


# ------------------------------------------------------------------ 文件移动
def _source_path(task: Dict[str, Any]) -> str:
    save_path = _norm_path(task.get("save_path") or "")
    content_path = _norm_path(task.get("content_path") or "")
    name = str(task.get("name") or "").strip()
    if content_path and os.path.exists(content_path):
        return content_path
    if save_path and name:
        candidate = _norm_path(save_path.rstrip("/") + "/" + name)
        if os.path.exists(candidate):
            return candidate
        return candidate
    return content_path


def _relative_for_source(source: str, seed_root: str) -> str:
    source = _norm_path(source)
    seed_root = _norm_path(seed_root)
    if not source:
        return ""
    if seed_root and (source == seed_root or source.startswith(seed_root.rstrip("/") + "/")):
        rel = source[len(seed_root):]
        return rel.lstrip("/")
    return ""


def _find_seed_root_for_path(save_path: str, config: Dict[str, Any]) -> str:
    src, _dst = _pair_for_save_path(save_path, config)
    return src


def _dedupe_destination(dest: str, source: str) -> str:
    """目标已存在且不是同一路径时，返回 "" 表示跳过。"""
    if not dest:
        return ""
    if _norm_path(dest) == _norm_path(source):
        return ""
    if os.path.exists(dest):
        return ""
    return dest


def _move_source(source: str, dest: str) -> Tuple[bool, str]:
    """移动文件/目录。同文件系统 rename，失败回退 shutil.move（复制后删除源）。

    返回 (是否成功, 错误信息)。
    """
    if not source or not dest:
        return False, "路径为空"
    if not os.path.exists(source):
        return False, "本地源文件不存在"
    parent = os.path.dirname(dest)
    try:
        if parent and not os.path.isdir(parent):
            os.makedirs(parent, exist_ok=True)
        try:
            os.rename(source, dest)
            return True, ""
        except OSError:
            pass
        shutil.move(source, dest)
        return True, ""
    except Exception as error:  # noqa: BLE001
        return False, f"{type(error).__name__}: {error}"


def _move_task_files(source: str, seed_root: str, upload_root: str) -> Tuple[bool, str, str]:
    """移动任务的源文件到 115 上传目录，返回 (成功, 目标路径, 错误)。

    - 源是目录：移动整个目录（保留目录名与结构）；
    - 源是文件：保留相对保种根目录的子目录结构，移动到 upload_root 下的对应位置。
    """
    source = _norm_path(source)
    if not source or not os.path.exists(source):
        return False, "", "本地源文件不存在"
    rel = _relative_for_source(source, seed_root)
    if rel:
        dest = _norm_path(upload_root.rstrip("/") + "/" + rel)
    else:
        dest = _norm_path(upload_root.rstrip("/") + "/" + os.path.basename(source))
    if _norm_path(dest) == source:
        return False, dest, "目标与源路径相同"
    if os.path.exists(dest):
        return False, dest, "目标已存在，跳过"
    ok, error = _move_source(source, dest)
    return ok, dest, error


# ------------------------------------------------------------------ 插件主体
class SeedUploadAfterSeedPlugin(PluginBase):
    """保种后自动移动到 115 上传目录插件。"""

    manifest = manifest
    disabled_read_actions = ("page", "local-folders", "local_folders")
    api_action_timeouts = {"page": 20, "scan": 120, "clear_history": 15}

    async def on_lifecycle(self, event: str, context: PluginContext, previous_version: str = "") -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    async def run(self, context: PluginContext) -> Dict[str, Any]:
        cfg = _normalize_config(dict(context.config or {}))
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        if trigger != "manual" and not cfg["enabled"]:
            return {"status": "skipped", "reason": "disabled"}
        # 一次性「立即扫描一次」开关：仅预演扫描，不改变配置。
        try:
            configuration = context.sdk.require("configuration")
            if configuration.consume_switch("run_once"):
                cfg = {**cfg, "dry_run": True}
        except Exception:  # noqa: BLE001
            pass
        return await self._scan_and_move(context, cfg, trigger=trigger)

    async def on_event(self, event: PluginEvent, context: PluginContext) -> Dict[str, Any]:
        # 该插件不再声明事件；保留兜底处理。
        return {"status": "skipped", "reason": "noop"}

    def _active_downloaders(self, cfg: Dict[str, Any], main: Dict[str, Any]) -> List[Dict[str, Any]]:
        items = _host_downloaders(main)
        selected = {item.casefold() for item in cfg.get("downloaders") or []}
        result: List[Dict[str, Any]] = []
        for item in items:
            if item.get("enabled") is False:
                continue
            dtype = str(item.get("type") or "").strip().lower()
            if dtype not in {"qbittorrent", "transmission"}:
                continue
            uid = str(item.get("uid") or "").strip()
            name = str(item.get("name") or uid).strip()
            if not uid:
                continue
            if selected and name.casefold() not in selected and uid.casefold() not in selected:
                continue
            result.append({"uid": uid, "name": name or uid, "type": dtype, "item": item})
        return result

    async def _scan_and_move(self, context: PluginContext, cfg: Dict[str, Any], *, trigger: str) -> Dict[str, Any]:
        main = _host_main_config()
        downloaders = self._active_downloaders(cfg, main)
        now = time.time()
        required_tags, excluded_tags = _tag_sets(cfg)
        min_seconds = max(1, _to_int(cfg.get("min_seed_hours"), 72)) * 3600.0
        dry_run = bool(cfg.get("dry_run", True))
        processed = _load_processed(context)
        host_media_types = _host_task_media_types()

        records: List[Dict[str, Any]] = []
        moved = 0
        waiting = 0
        skipped = 0
        failed = 0
        scanned = 0

        for downloader in downloaders:
            try:
                tasks = await _list_downloader_tasks(context, downloader["uid"])
            except Exception as error:  # noqa: BLE001
                context.logger.warning("读取下载器任务失败：%s（%s）- %s", downloader["name"], downloader["uid"], error)
                continue
            for task in tasks:
                task_hash = str(task.get("hash") or "").strip().lower()
                if not task_hash:
                    continue
                scanned += 1
                save_path = _norm_path(task.get("save_path") or "")
                pair_meta = _pair_meta_for_save_path(save_path, cfg)
                if not save_path or not pair_meta:
                    continue
                pair_name, pair_media_type, pair_src, pair_dst = pair_meta
                task_media_type = _task_media_type(task, host_media_types)
                if not task_media_type:
                    # 任务元数据没给类型时，按该行所属保种目录推断（同一目录只配了一种类型才推断）
                    inferred = _infer_media_type_from_save_path(save_path, cfg)
                    if inferred and pair_media_type and inferred == pair_media_type:
                        task_media_type = inferred
                if not _media_type_allowed(task_media_type, pair_media_type):
                    if not _is_completed(task) or not _tag_allowed(task, required_tags, excluded_tags):
                        continue
                    skipped += 1
                    context.logger.info(
                        "任务媒体类型不匹配跳过：%s（%s，任务=%s，行=%s）",
                        task.get("name"), pair_name or "未命名", task_media_type or "未知", pair_media_type,
                    )
                    key = _task_key(downloader["uid"], task_hash)
                    state = dict(processed.get(key) or {})
                    if state.get("stage") != STAGE_MOVED:
                        state.update({
                            "downloader_id": downloader["uid"], "downloader_name": downloader["name"],
                            "hash": task_hash, "name": str(task.get("name") or ""),
                            "save_path": save_path, "stage": STAGE_SKIPPED,
                            "pair_name": pair_name, "pair_media_type": pair_media_type,
                            "media_type": task_media_type,
                            "detail": f"媒体类型不匹配（任务 {task_media_type or '未知'} / 行 {pair_media_type}）",
                            "updated_at": _now_text(),
                        })
                        _save_task_state(context, key, state)
                        processed[key] = state
                        records.append(self._record(downloader, state, state["detail"]))
                    continue
                if not _is_completed(task):
                    continue
                if not _tag_allowed(task, required_tags, excluded_tags):
                    continue
                key = _task_key(downloader["uid"], task_hash)
                state = dict(processed.get(key) or {})
                if state.get("stage") == STAGE_MOVED:
                    continue

                seed_seconds = _seeding_seconds(task)
                completed_ts = _completed_timestamp(task)
                content_path = _norm_path(task.get("content_path") or "") or _norm_path(
                    save_path.rstrip("/") + "/" + str(task.get("name") or "")
                )
                if not state:
                    state = {
                        "downloader_id": downloader["uid"],
                        "downloader_name": downloader["name"],
                        "hash": task_hash,
                        "name": str(task.get("name") or ""),
                        "save_path": save_path,
                        "content_path": content_path,
                        "first_seen": now,
                        "completed_on": completed_ts,
                        "pair_name": pair_name,
                        "pair_media_type": pair_media_type,
                        "media_type": task_media_type,
                    }
                if seed_seconds is None:
                    if completed_ts:
                        seed_seconds = max(0.0, now - completed_ts)
                    else:
                        seed_seconds = max(0.0, now - float(state.get("first_seen") or now or now))
                if completed_ts and not state.get("completed_on"):
                    state["completed_on"] = completed_ts
                state["seed_seconds"] = round(seed_seconds, 1)
                state["updated_at"] = _now_text()

                if seed_seconds < min_seconds:
                    waiting += 1
                    state["stage"] = STAGE_WAITING
                    _save_task_state(context, key, state)
                    processed[key] = state
                    continue

                source = _source_path({**task, "content_path": content_path})
                if not source or not os.path.exists(source):
                    skipped += 1
                    state.update({"stage": STAGE_SKIPPED, "detail": "本地源文件不存在"})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, "本地源文件不存在"))
                    continue

                seed_root = pair_src
                upload_root = pair_dst
                if not upload_root:
                    skipped += 1
                    state.update({"stage": STAGE_SKIPPED, "detail": "目录对应中未找到该任务的 115 上传目录"})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, "目录对应中未找到该任务的 115 上传目录"))
                    continue

                rel = _relative_for_source(source, seed_root)
                dest = _norm_path(upload_root.rstrip("/") + "/" + (rel or os.path.basename(source)))
                state["destination"] = dest

                if dry_run:
                    skipped += 1
                    detail = f"预演：已保种 {_format_duration(seed_seconds)}，将移动到 {dest}"
                    if os.path.exists(dest):
                        detail += "（目标已存在，实际将跳过）"
                    state.update({"stage": STAGE_DRY, "detail": detail})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, detail))
                    continue

                ok, dest_path, error = _move_task_files(source, seed_root, upload_root)
                if ok:
                    moved += 1
                    state.update({
                        "stage": STAGE_MOVED,
                        "destination": dest_path,
                        "detail": f"已移动到 {dest_path}",
                    })
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, state["detail"]))
                    context.logger.info(
                        "已移动保种文件到 115 上传目录：%s（%s）%s -> %s",
                        state.get("name"), downloader["name"], source, dest_path,
                    )
                elif "已存在" in error or "目标与源路径相同" in error:
                    skipped += 1
                    state.update({"stage": STAGE_SKIPPED, "detail": error})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, error))
                else:
                    failed += 1
                    state.update({"stage": STAGE_FAILED, "detail": error or "移动失败"})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, state["detail"]))
                    context.logger.warning("移动保种文件失败：%s（%s）- %s", state.get("name"), downloader["name"], error)

        summary = {
            "status": "completed",
            "time": _now_text(),
            "trigger": trigger,
            "dry_run": dry_run,
            "downloaders": [d["name"] for d in downloaders],
            "scanned": scanned,
            "waiting": waiting,
            "moved": moved,
            "skipped": skipped,
            "failed": failed,
            "dir_pairs": [
                {"name": n, "media_type": m, "seed_dir": a, "upload_dir": b}
                for n, m, a, b in _explicit_pair_metas(cfg)
            ],
            "min_seed_hours": _to_int(cfg.get("min_seed_hours"), 72),
            "records": records[:50],
        }
        _save_last_run(context, summary)
        if moved and not dry_run and bool(cfg.get("notification_enabled")):
            try:
                lines = [f"保种已满，已把 {moved} 个本地源文件移动到 115 上传目录："]
                for item in records[:10]:
                    if item.get("stage") == STAGE_MOVED:
                        lines.append(f"• {item.get('name') or '-'} -> {item.get('destination') or '-'}")
                await context.notifications.send("保种后移动到 115 上传目录", "\n".join(lines))
            except Exception as error:  # noqa: BLE001
                context.logger.warning("移动通知发送失败：%s", error)
        return summary

    def _record(self, downloader: Dict[str, Any], state: Dict[str, Any], detail: str) -> Dict[str, Any]:
        return {
            "time": _now_text(),
            "stage": state.get("stage") or "",
            "hash": state.get("hash") or "",
            "name": state.get("name") or "",
            "downloader_id": downloader.get("uid") or state.get("downloader_id") or "",
            "downloader_name": downloader.get("name") or state.get("downloader_name") or "",
            "save_path": state.get("save_path") or "",
            "seed_seconds": state.get("seed_seconds") or 0,
            "destination": state.get("destination") or "",
            "pair_name": state.get("pair_name") or "",
            "pair_media_type": state.get("pair_media_type") or "",
            "media_type": state.get("media_type") or "",
            "detail": detail,
        }

    # ------------------------------------------------------------ API
    async def handle_api(self, request: Any, context: PluginContext) -> Dict[str, Any]:
        raw_action = str(getattr(request, "action", "") or "").strip()
        query: Dict[str, str] = {}
        if "?" in raw_action:
            raw_action, _, query_string = raw_action.partition("?")
            for piece in query_string.split("&"):
                if "=" in piece:
                    k, v = piece.split("=", 1)
                    query[k] = v
        action = raw_action.strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        if not query:
            ctx_query = getattr(request, "query", None)
            if isinstance(ctx_query, dict):
                query = {str(k): str(v) for k, v in ctx_query.items()}
        cfg = _normalize_config(dict(context.config or {}))
        if action in {"page", "status"} and method == "GET":
            return {"success": True, "data": self._page_snapshot(context, cfg)}
        if action in {"local-folders", "local_folders"} and method == "GET":
            from urllib.parse import unquote
            requested = unquote(str(query.get("path") or "/"))
            return {"success": True, "data": _local_folder_listing(requested)}
        if action == "scan" and method == "POST":
            summary = await self._scan_and_move(context, {**cfg, "dry_run": True}, trigger="manual")
            return {"success": True, "data": summary}
        if action == "clear_history" and method == "POST":
            try:
                _state(context).set("history", [])
            except Exception:  # noqa: BLE001
                pass
            return {"success": True, "data": {"cleared": True, "time": _now_text()}}
        raise KeyError(f"未知操作：{action}")

    def _page_snapshot(self, context: PluginContext, cfg: Dict[str, Any]) -> Dict[str, Any]:
        last_run = _get_last_run(context)
        try:
            history = _state(context).get("history") or []
        except Exception:  # noqa: BLE001
            history = []
        if not isinstance(history, list):
            history = []
        processed = _load_processed(context)
        waiting = [v for v in processed.values() if v.get("stage") == STAGE_WAITING]
        moved = [v for v in processed.values() if v.get("stage") == STAGE_MOVED]
        main = _host_main_config()
        downloaders = self._active_downloaders(cfg, main)
        return {
            "enabled": bool(cfg.get("enabled", False)),
            "dry_run": bool(cfg.get("dry_run", True)),
            "notification_enabled": bool(cfg.get("notification_enabled", False)),
            "downloaders": [d["name"] for d in downloaders],
            "dir_pairs": [
                {"name": n, "media_type": m, "seed_dir": a, "upload_dir": b}
                for n, m, a, b in _explicit_pair_metas(cfg)
            ],
            "min_seed_hours": _to_int(cfg.get("min_seed_hours"), 72),
            "check_interval_minutes": _to_int(cfg.get("check_interval_minutes"), 30),
            "counts": {
                "waiting": len(waiting),
                "moved": len(moved),
                "tracked": len(processed),
            },
            "waiting": [
                {
                    "name": v.get("name") or "",
                    "downloader_name": v.get("downloader_name") or "",
                    "save_path": v.get("save_path") or "",
                    "seed_seconds": v.get("seed_seconds") or 0,
                }
                for v in sorted(waiting, key=lambda x: float(x.get("seed_seconds") or 0), reverse=True)[:30]
            ],
            "history": history[:30],
            "last_run": last_run,
            "server_time": _now_text(),
        }
