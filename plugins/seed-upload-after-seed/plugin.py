"""CineCircuit 保种后移动到 115 上传目录 插件。

工作方式（只做本地文件移动，不直接上传）：
1. 定时巡检 qBittorrent / Transmission 的已完成种子；
2. 任务的保存路径位于某一行「保种目录」内；
3. 任务已完成、做种时长达到「最短保种时间」；
4. 按「目录对应（每行一组）」把本地源文件/目录【移动】到该行右侧的
   「115 上传目录」：
       /media1/downloads/seed/电视剧/国漫/xxx
       /media1/downloads/115/电视剧/国漫/xxx
   对应关系与 CineCircuit 的「目录配置」一致（一行一组；多行可共用同一保种目录，
   按任务媒体类型选择对应的行，规则见 _pair_meta_for_save_path）。
5. CineCircuit 的 115 网盘「上传整理」已启用目录监控（monitor_type=directory），
   检测到 115 上传目录出现新文件后会自动上传到网盘，插件不直接调用上传接口。

设计要点：
- 「目录对应」每行一组「保种目录 => 上传目录」，一行只对应一个目标，
  目录多时不会因为顺序错位而串目录。
- 移动时先在同一文件系统内 rename（快）；跨文件系统先复制到隐藏临时文件
  （`*.cc_moving_tmp`）再原子 rename 到目标，最后删除源，避免上传监控扫到半写入文件；
  目标已送达但源删除失败时视为成功并重试删除源残留。
- 目标目录已存在同名文件/目录时跳过，不覆盖。
- 每个任务的状态持久化在插件状态里（waiting/moved/dry_run/skipped/failed），
  已移动的任务不会因为再次巡检重复处理。
- 默认 dry_run=true：只记录命中任务与计划移动路径，不真正移动文件。
- 同时提供「统计页面」（page/snapshot 接口）：显示保种等待中、已移动数量
  与最近记录。
"""

from __future__ import annotations

import ast
import asyncio
import json
import os
import shutil
import re
import sqlite3
import time
import urllib.error
import urllib.request
import zlib
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import PluginBase, PluginContext, PluginEvent

from .manifest import manifest


NAMESPACE = "seed-upload-after-seed"
PLUGIN_ID = NAMESPACE
PLUGIN_VERSION = str(getattr(manifest, "version", "1.6.12"))
LAST_RUN_KEY = "last_run"
# 最近一次真正执行的计划巡检时间（epoch）；宿主每 60 秒唤醒一次，插件按「检查间隔」自行节流
LAST_SCHEDULED_KEY = "last_scheduled_run"
SCHEDULE_TOLERANCE_SECONDS = 10.0
HISTORY_LIMIT = 100
MOVED_STATE_KEEP_LIMIT = 200
INVENTORY_PAGE = 200
MAX_SCAN_PER_DOWNLOADER = 5000
TASK_KEY_PREFIX = "task:"

DEFAULT_DIR_PAIRS = (
    "电视剧 | tv | /media1/downloads/seed => /media1/downloads/115\n"
    "电影 | movie | /media2/downloads/seed => /media2/downloads/115"
)

STAGE_WAITING = "waiting"
STAGE_MOVED = "moved"
STAGE_DONE = "done"
STAGE_FAILED = "failed"
STAGE_DRY = "dry_run"
STAGE_SKIPPED = "skipped"

# 联动删除整理记录的范围（与 CC 整理记录删除确认框一致）
DELETE_SCOPE_CHOICES = ("history", "history_media", "history_source_media", "history_source_media_strm")
DEFAULT_DELETE_SCOPE = "history_media"
DELETE_SCOPE_LABELS = {
    "history": "仅删除历史记录",
    "history_media": "删除历史记录和媒体库文件",
    "history_source_media": "删除历史记录、源文件和媒体库文件",
    "history_source_media_strm": "删除历史记录、源文件、媒体库文件、STRM",
}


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
        "dir_pairs": DEFAULT_DIR_PAIRS,
        "min_seed_hours": 72,
        "check_interval_minutes": 30,
        "required_tags": "",
        "exclude_tags": "",
        "cleanup_history_enabled": False,
        "cleanup_delete_scope": DEFAULT_DELETE_SCOPE,
        "delete_task_after_move": False,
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
    if "cleanup_history_enabled" in raw:
        cfg["cleanup_history_enabled"] = _to_bool(raw.get("cleanup_history_enabled"), False)
    if "cleanup_delete_scope" in raw:
        scope = str(raw.get("cleanup_delete_scope") or "").strip()
        if scope in DELETE_SCOPE_CHOICES:
            cfg["cleanup_delete_scope"] = scope
    if "delete_task_after_move" in raw:
        cfg["delete_task_after_move"] = _to_bool(raw.get("delete_task_after_move"), False)
    return cfg


CLEANUP_HANDLED_KEY = "cleanup_handled_v1"
CONFIG_BACKUP_KEY = "config_backup_v1"
MOVE_QUEUE_KEY = "move_queue_v1"


# ---- 配置备份（防重装/重置清空 config）----
def _config_backup_summary(context: PluginContext) -> Dict[str, Any]:
    backup = _load_config_backup(context)
    if not backup:
        return {"available": False}
    return {
        "available": True,
        "saved_at": backup.get("saved_at") or "",
        "restored_at": backup.get("restored_at") or "",
    }


def _config_backup_view(context: PluginContext) -> Dict[str, Any]:
    """页面快照里的备份信息：含备份的配置内容，便于未启用时也能一键恢复（GET page 读取）。"""
    summary = _config_backup_summary(context)
    if not summary.get("available"):
        return summary
    backup = _load_config_backup(context)
    saved = backup.get("config") if isinstance(backup, dict) else None
    if isinstance(saved, dict) and saved:
        summary = dict(summary)
        summary["config"] = _normalize_config(saved)
    return summary


def _sync_config_to_host(restored: Dict[str, Any]) -> bool:
    """把恢复后的配置回写到 CC 安装记录（PATCH /plugins/<id>），让界面与后续读取都一致。"""
    try:
        cur = {k: v for k, v in (restored or {}).items() if k in {
            "enabled", "notification_enabled", "downloaders", "dir_pairs", "min_seed_hours",
            "check_interval_minutes", "required_tags", "exclude_tags", "cleanup_history_enabled",
            "cleanup_delete_scope", "delete_task_after_move", "dry_run",
        }}
        cur["run_once"] = False
        status, data = _host_request("PATCH", f"/plugins/{getattr(manifest, 'id', NAMESPACE)}", {"config": cur}, timeout=15.0)
        return status == 200
    except Exception:  # noqa: BLE001
        return False


def _cfg_meaningful(cfg: Dict[str, Any]) -> bool:
    """配置里是否有用户数据（避免把空配置/默认配置覆盖备份）。"""
    if not isinstance(cfg, dict):
        return False
    dir_pairs = str(cfg.get("dir_pairs") or "").strip()
    default_pairs = DEFAULT_DIR_PAIRS.strip()
    scope = str(cfg.get("cleanup_delete_scope") or "").strip()
    return bool(
        _to_bool(cfg.get("enabled"), False)
        or _split_values(cfg.get("downloaders"))
        or (dir_pairs and dir_pairs != default_pairs)
        or str(cfg.get("required_tags") or "").strip()
        or str(cfg.get("exclude_tags") or "").strip()
        or _to_bool(cfg.get("notification_enabled"), False)
        or _to_bool(cfg.get("cleanup_history_enabled"), False)
        or (scope and scope != DEFAULT_DELETE_SCOPE)
        or _to_bool(cfg.get("delete_task_after_move"), False)
        or ("dry_run" in cfg and _to_bool(cfg.get("dry_run"), True) is False)
    )


def _load_config_backup(context: PluginContext) -> Dict[str, Any]:
    try:
        value = _state(context).get(CONFIG_BACKUP_KEY)
        if isinstance(value, dict):
            return value
    except Exception:  # noqa: BLE001
        pass
    return {}


def _save_config_backup(context: PluginContext, cfg: Dict[str, Any]) -> None:
    try:
        if _cfg_meaningful(cfg):
            _state(context).set(CONFIG_BACKUP_KEY, {
                "saved_at": _now_text(),
                "config": cfg,
            })
    except Exception:  # noqa: BLE001
        pass


def _restore_config_if_empty(context: PluginContext, raw: Any) -> Dict[str, Any]:
    """读取插件配置：如果当前配置为空/被重置，用插件状态里的备份恢复。

    CC 的插件配置存在安装记录（plugin_installations.config_json）上，重装插件
    会被清空；而插件状态（plugin_states）按 plugin_id 独立存储、重装不会丢。
    因此这里在配置为空时自动用备份恢复用户的目录对应、下载器、保种时间等设置，
    并把恢复后的配置回写回 CC 安装记录，避免反复丢失。
    """
    cfg = _normalize_config(raw)
    raw_dict = raw if isinstance(raw, dict) else {}
    has_user_data = _cfg_meaningful(raw_dict)
    backup = _load_config_backup(context)
    saved = backup.get("config") if isinstance(backup, dict) else None
    # 当前配置有用户数据：与备份不同才更新备份（保留用户最新设置）
    if has_user_data:
        if isinstance(saved, dict) and saved:
            if restored_from_saved(saved, raw_dict):
                _save_config_backup(context, cfg)
            return cfg
        # 没有备份：首次保存（用户正常配置）
        _save_config_backup(context, cfg)
        return cfg
    # 当前配置为空/被重置：有备份则恢复，没有备份则返回默认配置
    if not isinstance(saved, dict) or not saved:
        return cfg
    restored = _normalize_config(saved)
    try:
        _state(context).set(CONFIG_BACKUP_KEY, dict(backup, restored_at=_now_text()))
    except Exception:  # noqa: BLE001
        pass
    # 回写 CC 安装记录（best-effort；下次读取如果仍为空会再次尝试）
    try:
        _sync_config_to_host(restored)
    except Exception:  # noqa: BLE001
        pass
    return restored


def restored_from_saved(saved_cfg: Any, raw_cfg: Any) -> bool:
    """当前 raw 配置是否应写入备份（有用户数据且与已存备份不同）。"""
    if not isinstance(raw_cfg, dict):
        return False
    if not _cfg_meaningful(raw_cfg):
        return False
    if not isinstance(saved_cfg, dict) or not saved_cfg:
        return True
    try:
        return json.dumps(raw_cfg, sort_keys=True, ensure_ascii=False) != json.dumps(saved_cfg, sort_keys=True, ensure_ascii=False)
    except Exception:  # noqa: BLE001
        return True


def _handled_history_ids(context: PluginContext) -> set:
    """已联动删除过的 CC 整理记录 id 集合（持久化在插件 state 的 cleanup_handled_v1 中）。"""
    result: set = set()
    try:
        value = _state(context).get(CLEANUP_HANDLED_KEY) or []
        if isinstance(value, list):
            for item in value:
                try:
                    result.add(int(item))
                except (TypeError, ValueError):
                    continue
    except Exception:  # noqa: BLE001
        pass
    return result


def _remember_handled_history_ids(context: PluginContext, ids: List[int]) -> None:
    if not ids:
        return
    try:
        current = _handled_history_ids(context)
        current.update(int(i) for i in ids)
        # 只保留最近 1000 条，避免无限增长
        ordered = sorted(current)
        _state(context).set(CLEANUP_HANDLED_KEY, ordered[-1000:])
    except Exception:  # noqa: BLE001
        pass


def _delete_history_records(context: PluginContext, cfg: Dict[str, Any], states: List[Dict[str, Any]], *, dry_run: bool) -> Dict[str, Any]:
    """同步执行联动删除（供 run() 与 handle_api 共用），返回摘要。"""
    scope = str(cfg.get("cleanup_delete_scope") or DEFAULT_DELETE_SCOPE)
    if scope not in DELETE_SCOPE_CHOICES:
        scope = DEFAULT_DELETE_SCOPE
    handled = _handled_history_ids(context)
    matched, __ = _find_moved_histories(states, cfg, handled if not dry_run else set())
    ids = [int(h.get("id")) for h in matched if h.get("id") is not None]
    if not ids:
        return {"enabled": True, "deleted": 0, "failed": 0, "scope": scope, "records": 0}
    if dry_run:
        # 预览：matched 为预计删除条数（区别于实际删除 0 条，避免前端误读为“没匹配到”）
        return {"enabled": True, "dry_run": True, "scope": scope, "records": len(ids), "matched": len(ids)}
    deletesrc, deletedest, deletestrm = _delete_scope_flags(scope)
    # CC batch-delete 单次上限 500 条（见 contracts/organizer.py），分批删除避免超出上限时漏删。
    deleted = 0
    failed = 0
    deleted_ids: List[int] = []
    for start in range(0, len(ids), 500):
        batch = ids[start:start + 500]
        status, data = _host_request("POST", "/organizer/history/batch-delete", {
            "history_ids": batch,
            "deletesrc": deletesrc,
            "deletedest": deletedest,
            "deletestrm": deletestrm,
        }, timeout=120.0)
        if status != 200 or not isinstance(data, dict):
            failed += len(batch)
            continue
        deleted += int(data.get("deleted") or 0)
        failed += int(data.get("failed") or 0)
        batch_ids = [int(it.get("id")) for it in (data.get("items") or [])
                     if isinstance(it, dict) and it.get("id") is not None and it.get("deleted", True)]
        if not batch_ids and int(data.get("deleted") or 0) > 0:
            batch_ids = list(batch)
        deleted_ids.extend(batch_ids)
    if deleted_ids:
        _remember_handled_history_ids(context, deleted_ids)
    return {
        "enabled": True, "deleted": deleted, "failed": failed, "scope": scope,
        "records": len(ids), "deleted_history_ids": deleted_ids,
    }


def _pending_move_states(processed: Dict[str, Any]) -> List[Dict[str, Any]]:
    """待联动删除整理记录的 moved 任务状态。

    - 插件移动文件后，CC 上传整理需要一段时间才生成整理记录；
    - 若上次扫描已移动但当时没有对应记录，后续扫描继续查找；
    - 找到并删除记录后，把该任务的 cleanup 标记为 done，不再重复处理。
    """
    result: List[Dict[str, Any]] = []
    for value in processed.values():
        if not isinstance(value, dict):
            continue
        if value.get("stage") != STAGE_MOVED:
            continue
        if str(value.get("cleanup") or "") == "done":
            continue
        result.append(value)
    return result


def _cleanup_and_mark(
    context: PluginContext,
    cfg: Dict[str, Any],
    processed: Dict[str, Any],
    states: List[Dict[str, Any]],
    *,
    dry_run: bool = False,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """执行联动删除，并把「其全部匹配到的整理记录均已删除」的 moved 任务标记 cleanup=done。

    返回 (结果摘要, 更新后的 processed)。只有当该任务匹配到的全部 history ID 都已成功删除时
    才标为 done；部分失败或超出批量上限尚未删除的任务保留 pending，待下次继续清理。
    """
    previously_handled = _handled_history_ids(context)
    all_matched, _ = _find_moved_histories(states, cfg, set())
    result = _delete_history_records(context, cfg, states, dry_run=dry_run)
    if dry_run or int(result.get("deleted") or 0) <= 0:
        return result, processed
    deleted_ids = set(int(i) for i in (result.get("deleted_history_ids") or []))
    if not deleted_ids:
        return result, processed
    all_deleted_ids = deleted_ids | previously_handled
    seed_roots = [_norm_path(x) for x in _seed_roots(cfg) if _norm_path(x)]
    for key, st in processed.items():
        if not isinstance(st, dict) or st.get("stage") != STAGE_MOVED:
            continue
        if str(st.get("cleanup") or "") == "done":
            continue
        keys = _state_history_keys(st)
        if not keys:
            continue
        # 与 _find_moved_histories 保持一致：精确键匹配，再加完整任务名/末级目录名的兜底键，
        # 否则靠兜底匹配删除的任务永远算不出 task_ids，无法标 done 而一直 pending。
        match_keys = list(keys)
        for extra in _state_fallback_keys(st):
            if extra and extra not in match_keys:
                match_keys.append(extra)
        task_ids = {
            int(item["id"])
            for item in all_matched
            if item.get("id") is not None
            and _history_source_matches(item, match_keys, seed_roots, kind="local")
        }
        if task_ids and task_ids.issubset(all_deleted_ids) and bool(task_ids & deleted_ids):
            processed[key] = dict(st, cleanup="done")
            _save_task_state(context, key, processed[key])
    return result, processed


def _strict_prefix_match(candidate: str, key: str) -> bool:
    """更严格的名称匹配：candidate 以 key 开头，且后面是结尾或非字母数字字符（避免 仙逆 误配 仙逆S02）。"""
    candidate = str(candidate or "")
    key = str(key or "")
    if not candidate or not key or not candidate.startswith(key):
        return False
    if len(candidate) == len(key):
        return True
    nxt = candidate[len(key)]
    return not (nxt.isalnum() or nxt.isalpha())


# ---- 联动删除整理记录 ----
def _host_history_items(kind: str = "", *, page_size: int = 500, max_pages: int = 10) -> List[Dict[str, Any]]:
    """读取 CC 整理历史列表（/organizer/history，分页参数 page / page_size）。kind 可指定 local / upload / cloud。"""
    items: List[Dict[str, Any]] = []
    page = 1
    while page <= max_pages:
        query = f"?page={page}&page_size={page_size}"
        if kind:
            query += "&kind=" + kind
        status, data = _host_request("GET", "/organizer/history" + query)
        if status != 200 or not isinstance(data, dict):
            break
        batch = [item for item in (data.get("items") or []) if isinstance(item, dict)]
        items.extend(batch)
        total = int(data.get("total") or 0)
        if not batch or len(items) >= total:
            break
        page += 1
    return items


def _state_history_keys(state: Dict[str, Any]) -> List[str]:
    """任务在 CC 整理记录 source 里的精确匹配键。

    - 存在具体 content_path（且不等于 save_path）时，只按精确 content_path 匹配，
      避免宽泛前缀（如 <Title>.<Year>）把同剧其他季的媒体库文件误删；
    - 缺失 content_path 时仅回退到完整任务名（不再截取 <Title>.<Year> 或使用 save_path 末级目录名）。
    """
    content_path = _norm_path(str(state.get("content_path") or "").rstrip("/"))
    save_path = _norm_path(str(state.get("save_path") or "").rstrip("/"))
    if content_path and content_path != save_path:
        return [content_path]
    name = str(state.get("name") or "").strip()
    if name:
        return [name]
    return []


def _state_fallback_keys(state: Dict[str, Any]) -> List[str]:
    """精确匹配不到任何整理记录时的兜底键：完整任务名 / content_path 末级目录名。

    与精确键分开使用：只有精确键零命中才启用此兜底，且仍走 _strict_prefix_match 的
    边界校验（不会退回到 <Title>.<Year> 那种宽泛前缀，避免误删同剧其他季）。
    兜底键是“名称级”的（没有路径边界），所以对带集数/版本的媒体文件名做限制：
    - 形如 SxxExx / Exx 的单集文件名作为兜底键时，可能匹配同剧其他集；
    - 这里只把“内容本身就是任务目录/整季包”的名字作为兜底键（不含集数标记）。
    """
    keys: List[str] = []

    def _looks_like_episode(name: str) -> bool:
        return bool(re.search(r"(?i)(?:^|[.\s_\-\[\(])(?:s\d{1,2}[.\s_\-]?e\d{1,3}|e\d{2,3})(?:$|[.\s_\-\]\)])", name))

    name = str(state.get("name") or "").strip()
    if name and not _looks_like_episode(name):
        keys.append(name)
    content_path = _norm_path(str(state.get("content_path") or "").rstrip("/"))
    if content_path and content_path.startswith("/"):
        base = os.path.basename(content_path)
        if base and base not in keys and not _looks_like_episode(base):
            keys.append(base)
    return keys


def _history_source_matches(item: Dict[str, Any], keys: List[str], roots: List[str], *, kind: str = "") -> bool:
    """整理记录 source 是否与任务匹配。

    匹配维度：
    - source 等于/位于 key 路径下（如 key 为目录）；
    - source 文件名以 key 开头且边界干净（_strict_prefix_match）；
    - source 路径中某一段（目录名/文件名）含「.key」或 key + 边界（如种子名
      "[仙逆].Renegade.Immortal.2023.S01.Complete..." 对 key "仙逆" 或 "仙逆.2023"）。

    kind 指定时先校验记录类型：kind="local" 只认本地整理（provider_key=local / kind=local），
    并且必须是硬链接动作（action=hardlink）；避免误删上传整理（115）记录。
    """
    source = _norm_path(str(item.get("source") or ""))
    if not source:
        return False
    if kind == "local":
        if str(item.get("provider_key") or "").strip().lower() != "local" and str(item.get("kind") or "").strip().lower() != "local":
            return False
        action = str(item.get("action") or "").strip().lower()
        if action and action != "hardlink":
            return False
    elif kind == "upload":
        if str(item.get("kind") or "").strip().lower() != "upload":
            return False
    if roots and not any(source == root or source.startswith(root.rstrip("/") + "/") for root in roots):
        return False
    src_base = os.path.basename(source.rstrip("/"))
    segments = [seg for seg in source.split("/") if seg]
    for k in keys:
        k = str(k or "").strip()
        if not k:
            continue
        if k.startswith("/"):
            cp = _norm_path(k.rstrip("/"))
            if source == cp or source.startswith(cp + "/"):
                return True
            continue
        if src_base == k or _strict_prefix_match(src_base, k):
            return True
        kk = k.casefold()
        for seg in segments:
            low = seg.casefold()
            if seg == k or _strict_prefix_match(low, kk):
                return True
    return False


def _find_moved_histories(
    moved_states: List[Dict[str, Any]],
    cfg: Dict[str, Any],
    already_handled: Optional[set] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """查找与已移动任务对应的本地硬链接整理记录，返回 (matched, pending_states)。

    触发条件：文件已从本地保种目录移动到 115 上传目录后（stage=moved），
    删除该任务原先在本地保种目录→links 的「硬链接整理记录」（kind=local, action=hardlink）。

    整理记录结构（CC /organizer/history?kind=local）：
      source      = /media1/downloads/seed/电视剧/国漫/<任务>/<文件>  （保种目录内）
      destination = /media1/links/电视剧/国漫/<剧名>/Season 1/<文件>   （硬链接媒体库）
    因此用 moved 状态的精确 content_path（缺失时回退完整任务名）与 source 匹配，
    且 source 必须位于本地保种目录（dir_pairs 左侧）内；上传整理（115）记录不参与。
    already_handled 里的 history id 不再重复删除。
    """
    seed_roots = [_norm_path(x) for x in _seed_roots(cfg) if _norm_path(x)]
    if not seed_roots or not moved_states:
        return [], []
    items = [it for it in _host_history_items("local")
             if str(it.get("kind") or "").strip().lower() == "local"
             or str(it.get("provider_key") or "").strip().lower() == "local"]
    handled = already_handled or set()
    matched: List[Dict[str, Any]] = []
    seen_ids = set()
    pending_states: List[Dict[str, Any]] = []
    for state in moved_states:
        if not isinstance(state, dict):
            continue
        keys = _state_history_keys(state)
        if not keys:
            continue
        state_matched = False
        for item in items:
            hid = item.get("id")
            if hid is None or hid in seen_ids or hid in handled:
                continue
            if _history_source_matches(item, keys, seed_roots, kind="local"):
                seen_ids.add(hid)
                matched.append(item)
                state_matched = True
        # 精确键零命中时，用完整任务名 / content_path 末级目录名做严格边界兜底匹配，
        # 避免 content_path 与整理记录 source 形状不一致（单文件种子、CC 重命名等）导致永远 pending。
        if not state_matched:
            fallback_keys = _state_fallback_keys(state)
            if fallback_keys:
                for item in items:
                    hid = item.get("id")
                    if hid is None or hid in seen_ids or hid in handled:
                        continue
                    if _history_source_matches(item, fallback_keys, seed_roots, kind="local"):
                        seen_ids.add(hid)
                        matched.append(item)
                        state_matched = True
        if not state_matched:
            pending_states.append(state)
    return matched, pending_states


def _delete_scope_flags(scope: str) -> Tuple[bool, bool, bool]:
    """把删除范围映射为 CC /organizer/history/batch-delete 的 (deletesrc, deletedest, deletestrm)。"""
    scope = str(scope or "").strip()
    if scope not in DELETE_SCOPE_CHOICES:
        scope = DEFAULT_DELETE_SCOPE
    return (
        scope in {"history_source_media", "history_source_media_strm"},
        scope in {"history_media", "history_source_media", "history_source_media_strm"},
        scope == "history_source_media_strm",
    )


def _host_base_url() -> str:
    """CC 宿主在本机/容器内监听的地址。"""
    port = str(os.getenv("PORT") or "8000").strip() or "8000"
    return f"http://127.0.0.1:{port}"


def _host_api_token() -> str:
    """读取 CC 宿主的 API Token（application_config main → system.api_token）。"""
    path = _config_db_path()
    if path is None:
        return ""
    try:
        con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
        try:
            row = con.execute("select payload from application_config where key='main'").fetchone()
        finally:
            con.close()
        if row and row[0]:
            data = json.loads(row[0])
            if isinstance(data, dict):
                system = data.get("system") if isinstance(data.get("system"), dict) else {}
                return str(system.get("api_token") or "").strip()
    except Exception:  # noqa: BLE001
        pass
    return ""


def _host_request(method: str, path: str, body: Optional[Dict[str, Any]] = None, *, timeout: float = 30.0) -> Tuple[int, Any]:
    """调用 CC 宿主 HTTP 接口（http://127.0.0.1:<PORT><path>），返回 (status, json)。"""
    token = _host_api_token()
    url = _host_base_url() + path
    data = json.dumps(body or {}, ensure_ascii=False).encode("utf-8") if body is not None else None
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method.upper(), headers=headers)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            try:
                return resp.status, (json.loads(raw) if raw else None)
            except ValueError:
                return resp.status, raw
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(raw) if raw else None
        except ValueError:
            parsed = raw
        return error.code, parsed
    except Exception as error:  # noqa: BLE001
        return 0, {"detail": str(error)}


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



def _pair_meta_for_save_path(
    save_path: str, config: Dict[str, Any], media_type: str = ""
) -> Optional[Tuple[str, str, str, str]]:
    """找到 save_path 所属的（名称, 媒体类型, 保种目录, 115上传目录）。

    先取保种目录是 save_path 前缀的所有行，再按以下顺序选择：
    1. 任务媒体类型已知：优先「媒体类型与任务一致」的行，其次「未限制媒体类型」的行；
    2. 其余情况：取保种目录最长的那行（目录更具体的优先）。
    这样多行共用同一保种目录、仅媒体类型不同时，每一行都能被命中。
    同一优先级内保种目录长度相同时保持配置里的先后顺序。
    """
    save_path = _norm_path(save_path)
    if not save_path:
        return None
    matched = [
        meta
        for meta in _explicit_pair_metas(config)
        if save_path == meta[2] or save_path.startswith(meta[2].rstrip("/") + "/")
    ]
    if not matched:
        return None
    if media_type:
        typed = [meta for meta in matched if meta[1] == media_type]
        untyped = [meta for meta in matched if not meta[1]]
        if typed:
            matched = typed
        elif untyped:
            matched = untyped
    matched.sort(key=lambda item: len(item[2]), reverse=True)
    return matched[0]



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
    cfg = _restore_config_if_empty(context, dict(context.config or {}))
    if not cfg["enabled"]:
        errors.append("请先在插件配置中开启「启用保种到期移动到 115 上传目录」")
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
    store = _state(context)
    cursor: Any = None
    page_size = 500
    for _ in range(20):
        try:
            if cursor is not None:
                raw = store.list(prefix=TASK_KEY_PREFIX, limit=page_size, cursor=cursor)
            else:
                raw = store.list(prefix=TASK_KEY_PREFIX, limit=page_size)
        except TypeError:
            if cursor is not None:
                break
            try:
                raw = store.list(prefix=TASK_KEY_PREFIX, limit=5000)
            except Exception:  # noqa: BLE001
                return result
            rows = raw.get("items") if isinstance(raw, dict) else raw
            for row in rows or []:
                if not isinstance(row, dict):
                    continue
                key = str(row.get("key") or "")
                value = row.get("value")
                if key.startswith(TASK_KEY_PREFIX) and isinstance(value, dict):
                    result[key[len(TASK_KEY_PREFIX):]] = value
            return result
        except Exception:  # noqa: BLE001
            return result

        next_cursor = None
        if isinstance(raw, dict):
            rows = raw.get("items") or []
            next_cursor = raw.get("next_cursor") or raw.get("cursor")
        else:
            rows = raw or []
        if not rows:
            break
        before_count = len(result)
        for row in rows:
            if not isinstance(row, dict):
                continue
            key = str(row.get("key") or "")
            value = row.get("value")
            if key.startswith(TASK_KEY_PREFIX) and isinstance(value, dict):
                result[key[len(TASK_KEY_PREFIX):]] = value
        if next_cursor and next_cursor != cursor:
            cursor = next_cursor
            continue
        if len(rows) < page_size or len(result) == before_count:
            break
        if cursor is None:
            try:
                larger = store.list(prefix=TASK_KEY_PREFIX, limit=5000)
                larger_rows = larger.get("items") if isinstance(larger, dict) else larger
                for row in larger_rows or []:
                    if not isinstance(row, dict):
                        continue
                    key = str(row.get("key") or "")
                    value = row.get("value")
                    if key.startswith(TASK_KEY_PREFIX) and isinstance(value, dict):
                        result[key[len(TASK_KEY_PREFIX):]] = value
            except Exception:  # noqa: BLE001
                pass
        break
    return result


def _save_task_state(context: PluginContext, key: str, record: Dict[str, Any]) -> None:
    try:
        _state(context).set(TASK_KEY_PREFIX + key, record)
    except Exception:  # noqa: BLE001
        pass


def _delete_task_state(context: PluginContext, key: str) -> bool:
    """删除某个任务的持久化状态（任务已从下载器消失时调用）。"""
    try:
        store = _state(context)
        if hasattr(store, "delete"):
            return bool(store.delete(TASK_KEY_PREFIX + key))
    except Exception:  # noqa: BLE001
        return False
    return False


def _history_entries(summary: Dict[str, Any]) -> List[Dict[str, Any]]:
    """把一次运行的 summary 展开为「最近移动记录」所需的逐任务记录列表。

    前端历史面板按单条记录渲染（依赖 name / downloader_name / time / detail / stage），
    而 summary 本身没有这些字段；这里优先用 summary.records，缺失时退回最小字段，
    确保「最近移动记录」始终能显示出内容。
    """
    records = summary.get("records") if isinstance(summary, dict) else None
    entries: List[Dict[str, Any]] = []
    if isinstance(records, list):
        for item in records:
            if isinstance(item, dict):
                entries.append(dict(item))
    if entries:
        return entries
    # summary 没有任何 records（例如扫描无变动）时，补一条汇总记录，避免历史区显示空行。
    return [{
        "time": summary.get("time") or "",
        "stage": "done" if summary.get("status") == "completed" else str(summary.get("status") or ""),
        "name": "本次巡检",
        "downloader_name": "、".join(str(d) for d in (summary.get("downloaders") or [])) or "-",
        "detail": f"扫描 {summary.get('scanned', 0)}，等待 {summary.get('waiting', 0)}，"
                  f"移动 {summary.get('moved', 0)}，跳过 {summary.get('skipped', 0)}，失败 {summary.get('failed', 0)}",
        "destination": "",
        "seed_seconds": 0,
    }]


def _save_last_run(context: PluginContext, summary: Dict[str, Any]) -> None:
    try:
        store = _state(context)
        store.set(LAST_RUN_KEY, summary)
        history = store.get("history") or []
        if not isinstance(history, list):
            history = []
        # 历史列表统一存「逐任务记录」：本次 summary 展开后写入；
        # 旧版本遗留的 summary 对象（无 stage、带 records）也展开，避免历史断层。
        collapsed: List[Dict[str, Any]] = []
        for item in history:
            if not isinstance(item, dict):
                continue
            if item.get("stage"):
                collapsed.append(item)
            elif isinstance(item.get("records"), list) or "scanned" in item or "trigger" in item:
                collapsed.extend(_history_entries(item))
            else:
                collapsed.append(item)
        store.set("history", (_history_entries(summary) + collapsed)[:HISTORY_LIMIT])
    except Exception:  # noqa: BLE001
        pass


def _last_scheduled_run(context: PluginContext) -> float:
    """最近一次真正执行的计划巡检时间（epoch），没有记录时返回 0。"""
    try:
        return max(0.0, float(_state(context).get(LAST_SCHEDULED_KEY) or 0.0))
    except Exception:  # noqa: BLE001
        return 0.0


def _mark_scheduled_run(context: PluginContext) -> None:
    try:
        _state(context).set(LAST_SCHEDULED_KEY, time.time())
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
    sdk = context.sdk.require("torrents", min_version=1)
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
        items = page.get("items")
        if not isinstance(items, list) or any(
            not isinstance(item, dict) or not item.get("hash") for item in items
        ):
            raise ValueError("下载器返回了不完整的任务列表")
        tasks.extend(items)
        total = page.get("total")
        offset += len(items)
        if total is not None and offset >= int(total):
            return tasks
        if total is None and len(items) < INVENTORY_PAGE:
            return tasks
        if not items:
            break
    raise ValueError("任务列表未完整读取，保留已有状态")


async def _delete_downloader_task(
    context: PluginContext, downloader_id: str, task_hash: str, *, added_on: Any = None,
) -> Tuple[bool, str]:
    """从下载器删除任务（不删除文件），返回 (成功, 错误信息)。

    通过 torrents gateway 的 remove 操作实现：对 qBittorrent 会传 deleteFiles=false、
    Transmission 走 torrent-remove，源文件保留在磁盘上。
    需要 manifest 声明 downloader:delete_task 权限。
    """
    if not task_hash:
        return False, "缺少任务 hash"
    try:
        sdk = context.sdk.require("torrents", min_version=1)
    except Exception as error:  # noqa: BLE001
        return False, f"无法获取 torrents 能力：{error}"
    if not hasattr(sdk, "operate"):
        return False, "当前宿主不支持删除下载任务"
    try:
        added = int(added_on or 0)
    except (TypeError, ValueError):
        added = 0
    if added <= 0:
        return False, "缺少任务添加时间（added_on），无法安全删除"
    try:
        result = await sdk.operate(downloader_id, task_hash, "remove", added_on=added)
    except Exception as error:  # noqa: BLE001
        return False, f"{type(error).__name__}: {error}"
    if result is False or (isinstance(result, dict) and (
        result.get("success") is False or result.get("status") in ("failed", "error")
    )):
        return False, "下载器拒绝移除任务"
    return True, ""


# ------------------------------------------------------------------ 文件移动
def _source_path(task: Dict[str, Any]) -> str:
    save_path = _norm_path(task.get("save_path") or "")
    content_path = _norm_path(task.get("content_path") or "")
    name = str(task.get("name") or "").strip()
    if content_path:
        return content_path
    if save_path and name and "/" not in name and "\\" not in name:
        return _norm_path(os.path.join(save_path, name))
    return ""


def _relative_for_source(source: str, seed_root: str) -> str:
    source = _norm_path(source)
    seed_root = _norm_path(seed_root)
    if not source:
        return ""
    if seed_root and (source == seed_root or source.startswith(seed_root.rstrip("/") + "/")):
        rel = source[len(seed_root):]
        return rel.lstrip("/")
    return ""



def _remove_path(path: str) -> None:
    if not path or not os.path.lexists(path):
        return
    if os.path.isdir(path) and not os.path.islink(path):
        shutil.rmtree(path)
    else:
        os.unlink(path)


def _paths_same(a: str, b: str) -> bool:
    a_norm = _norm_path(a)
    b_norm = _norm_path(b)
    if not a_norm or not b_norm:
        return False
    if a_norm == b_norm:
        return True
    try:
        if os.path.exists(a_norm) and os.path.exists(b_norm):
            return os.path.samefile(a_norm, b_norm)
    except OSError:
        pass
    return False


def _move_source(source: str, dest: str) -> Tuple[bool, str, str]:
    """移动文件/目录，返回 (是否成功, 错误信息, 状态标记)。

    同文件系统优先 os.rename；跨文件系统时先复制到目标所在目录的隐藏临时路径
    （*.cc_moving_tmp），再原子 os.rename 到目标路径，最后删除源文件，
    避免上传监控目录提前扫到半写入文件。

    状态标记：
    - ""            ：正常完成（源已删除）；
    - "src_remains" ：目标已完整落盘，但源文件删除失败（如被占用/权限不足），
                      返回成功但需告知调用方“目标已送达、源残留”，由重复移动时只删源。

    目标已 rename 到位后若删除源失败，不能当整体失败返回（否则下次巡检会因
    「目标已存在」跳过，任务永久卡住、源和目标各留一份）。
    """
    if not source or not dest:
        return False, "路径为空", ""
    if not os.path.exists(source):
        return False, "本地源文件不存在", ""
    parent = os.path.dirname(dest)
    tmp_dest = ""
    try:
        if parent and not os.path.isdir(parent):
            os.makedirs(parent, exist_ok=True)
        try:
            os.rename(source, dest)
            return True, "", ""
        except OSError:
            pass
        base_name = os.path.basename(dest.rstrip("/"))
        tmp_dest = _norm_path(
            (parent.rstrip("/") if parent else "")
            + f"/.{base_name}.cc_moving_tmp.{os.getpid()}.{time.time_ns()}"
        )
        if os.path.islink(source):
            os.symlink(os.readlink(source), tmp_dest)
        elif os.path.isdir(source):
            shutil.copytree(source, tmp_dest, symlinks=True)
        else:
            shutil.copy2(source, tmp_dest)
        os.rename(tmp_dest, dest)
        tmp_dest = ""
        try:
            _remove_path(source)
        except Exception as remove_err:  # noqa: BLE001
            # 目标已完整落盘；源删除失败标记为残留，让上层按“已送达、需重试删源”处理
            return True, f"源文件删除失败（目标已送达）: {type(remove_err).__name__}: {remove_err}", "src_remains"
        return True, "", ""
    except Exception as error:  # noqa: BLE001
        if tmp_dest:
            try:
                _remove_path(tmp_dest)
            except Exception:  # noqa: BLE001
                pass
        return False, f"{type(error).__name__}: {error}", ""


def _is_under(path: str, root: str) -> bool:
    path = _norm_path(path)
    root = _norm_path(root)
    if not path or not root:
        return False
    return path == root or path.startswith(root.rstrip("/") + "/")


def _remove_empty_dir(path: str) -> bool:
    """仅当目录存在且为空时删除它（递归清理无内容的空子目录后删除自身）。

    返回是否删除了该目录。非空目录、根目录或删除失败都返回 False。
    """
    target = _norm_path(path)
    if not target or os.path.realpath(target) == "/" or os.path.islink(target) or not os.path.isdir(target):
        return False
    try:
        # 先清理其下所有空的子目录（自底向上），再判断自身是否为空
        for current, _dirnames, _filenames in os.walk(target, topdown=False):
            if _norm_path(current) == target:
                continue
            try:
                if not os.listdir(current):
                    os.rmdir(current)
            except OSError:
                pass
        if not os.listdir(target):
            os.rmdir(target)
            return True
    except OSError:
        return False
    return False


def _within_root(path: str, root: str) -> bool:
    """同时检查目录层级和符号链接解析后的真实位置。"""
    if not os.path.isabs(root) or not _is_under(path, root):
        return False
    real_root = os.path.realpath(root)
    real_path = os.path.realpath(path)
    return real_path != real_root and _is_under(real_path, real_root)


def _move_task_files(
    source: str, seed_root: str, upload_root: str, *, save_path: str = "", dry_run: bool = False,
) -> Tuple[bool, str, str]:
    """把任务的源内容转移到 115 上传目录，返回 (成功, 目标路径, 错误)。

    逐文件转移，同时保留相对保种根目录的目录层级——这样 115 目标侧会保留
    「任务文件夹/文件」的结构（连同文件夹一起转过去）：
    - 源是目录：移动整个目录（保留目录名与结构）；跨文件系统时先复制到隐藏临时
      文件再原子 rename 到目标，最后删除源。
    - 源是文件：按相对路径搬到 upload_root 下的对应位置。

    转移成功后，如果源文件所在的文件夹（任务文件夹）因此变空，联动删除该空文件夹；
    文件夹里还有其它未转移的源文件时保留它，等最后一个源文件转移完变空后再删。
    """
    source = _norm_path(source)
    seed_root_norm = _norm_path(seed_root)
    upload_root_norm = _norm_path(upload_root)
    save_path_norm = _norm_path(save_path or "")
    if not source or not os.path.exists(source):
        return False, "", "本地源文件不存在"
    if (seed_root_norm and _paths_same(source, seed_root_norm)) or (
        save_path_norm and _paths_same(source, save_path_norm)
    ):
        return False, "", "拒绝移动保种根目录或保存目录本身"

    if not _within_root(source, seed_root_norm) or os.path.islink(source):
        return False, "", "源文件不在保种目录内或为符号链接"
    if save_path_norm and not _within_root(source, save_path_norm):
        return False, "", "源文件不在任务保存目录内"
    rel = _relative_for_source(source, seed_root_norm)
    dest = _norm_path(os.path.join(upload_root_norm, rel))
    if not _within_root(dest, upload_root_norm):
        return False, dest, "目标不在上传目录内"
    real_source, real_dest = os.path.realpath(source), os.path.realpath(dest)
    if _is_under(real_dest, real_source) or _is_under(real_source, real_dest):
        return False, dest, "目标与源路径存在包含关系，拒绝移动"
    if _paths_same(dest, source):
        return False, dest, "目标与源路径相同"
    if _is_under(dest, source) or _is_under(source, dest):
        return False, dest, "目标与源路径存在包含关系，拒绝移动"
    if os.path.lexists(dest):
        return False, dest, "目标已存在，跳过"

    if dry_run:
        return True, dest, ""

    is_dir_source = os.path.isdir(source)
    src_parent = _norm_path(os.path.dirname(source) or "")
    ok, error, move_flag = _move_source(source, dest)
    # 目标已送达但源删除失败：仍算移动成功（目标完整），把源残留清掉再上抛提示；
    # 重试删源失败也不改变“目标已送达”的事实（下次巡检会按“目标已存在”跳过）。
    if ok and move_flag == "src_remains":
        # 目标已送达但源删除失败：再尝试清掉源残留；删除幂等，失败也不影响“已送达”的事实
        try:
            if os.path.lexists(source):
                _remove_path(source)
        except Exception:  # noqa: BLE001
            pass
    if ok:
        # 源是目录时，目录本身已被搬走，清理其可能残留的空壳；
        # 源是文件时，清理它所在的任务文件夹（仅当已变空才删，非空保留）。
        if is_dir_source:
            _remove_empty_dir(source)
        elif src_parent:
            # 只清理任务专属文件夹，绝不删除保种根目录或分类目录（save_path 本身）
            if src_parent not in (seed_root_norm, save_path_norm) and _is_under(src_parent, seed_root_norm):
                _remove_empty_dir(src_parent)
    return ok, dest, error


def _cleanup_empty_parents_for_moved(processed: Dict[str, Dict[str, Any]]) -> int:
    """为已 moved 的任务清理其源文件残留的任务文件夹（仅当目录已变空）。

    用于回收历史遗留（升级前已移动、空文件夹留在原地的）任务文件夹。
    绝不删除保种根目录或分类目录本身。
    返回删除的空文件夹数量。
    """
    removed = 0
    seen: set = set()
    for state in processed.values():
        if not isinstance(state, dict) or state.get("stage") != STAGE_MOVED:
            continue
        content_path = _norm_path(state.get("content_path") or state.get("source") or "")
        if not content_path:
            continue
        seed_root = _norm_path(state.get("source_root") or "")
        save_path = _norm_path(str(state.get("save_path") or "").rstrip("/"))
        parent = _norm_path(os.path.dirname(content_path) or "")
        if not parent or parent in seen:
            continue
        seen.add(parent)
        if parent in (seed_root, save_path):
            continue
        if not _within_root(parent, seed_root) or not _within_root(parent, save_path):
            continue
        if _remove_empty_dir(parent):
            removed += 1
    return removed


# ------------------------------------------------------------------ 插件主体
class SeedUploadAfterSeedPlugin(PluginBase):
    """保种后自动移动到 115 上传目录插件。"""

    manifest = manifest
    disabled_read_actions = ("page", "local-folders", "local_folders")
    api_action_timeouts = {"page": 20, "scan": 120, "clear_history": 15, "cleanup_history": 120, "force_cleanup": 15, "restore_config": 15}

    async def on_lifecycle(self, event: str, context: PluginContext, previous_version: str = "") -> None:
        del previous_version
        if event == "enable":
            errors = await asyncio.to_thread(_enable_config_errors, context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))
        elif event in {"install", "upgrade"}:
            # 升级/重装后若 config 被清空，尝试用插件状态备份恢复（不启用、不改开关）
            try:
                await asyncio.to_thread(_restore_config_if_empty, context, dict(context.config or {}))
            except Exception:  # noqa: BLE001
                pass

    async def run(self, context: PluginContext) -> Dict[str, Any]:
        cfg = await asyncio.to_thread(_restore_config_if_empty, context, dict(context.config or {}))
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        # 一次性「立即扫描一次」开关优先消费，避免被未启用或检查间隔节流拦截。
        run_once = False
        try:
            sdk = getattr(context, "sdk", None)
            configuration = sdk.require("configuration") if sdk is not None else None
            if configuration is not None and hasattr(configuration, "consume_switch"):
                run_once = bool(configuration.consume_switch("run_once"))
        except Exception:  # noqa: BLE001
            run_once = False
        if run_once:
            cfg = {**cfg, "dry_run": True}
        elif trigger == "scheduled":
            if not cfg["enabled"]:
                return {"status": "skipped", "reason": "disabled"}
            # 宿主按 manifest.schedule_seconds 固定唤醒；「检查间隔」由这里节流。
            # 未到点返回 idle：宿主不会把 idle 的计划运行写入运行记录。
            interval = max(1, _to_int(cfg.get("check_interval_minutes"), 30)) * 60.0
            if time.time() - _last_scheduled_run(context) < interval - SCHEDULE_TOLERANCE_SECONDS:
                return {"status": "idle", "reason": "interval_not_reached"}
            _mark_scheduled_run(context)
        elif not cfg["enabled"]:
            return {"status": "skipped", "reason": "disabled"}
        return await self._scan_and_move(context, cfg, trigger=trigger)

    async def on_event(self, event: PluginEvent, context: PluginContext) -> Dict[str, Any]:
        # 该插件不再声明事件；保留兜底处理。
        return {"status": "skipped", "reason": "noop"}

    @staticmethod
    def _filter_downloaders(cfg: Dict[str, Any], items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        selected = {item.casefold() for item in cfg.get("downloaders") or []}
        result: List[Dict[str, Any]] = []
        seen: set = set()
        for item in items or []:
            if not isinstance(item, dict):
                continue
            if item.get("enabled") is False:
                continue
            meta = item.get("metadata") if isinstance(item.get("metadata"), dict) else {}
            dtype = str(
                item.get("type")
                or item.get("provider")
                or item.get("client_type")
                or meta.get("type")
                or meta.get("provider")
                or ""
            ).strip().lower()
            if dtype == "qb":
                dtype = "qbittorrent"
            elif dtype == "tr":
                dtype = "transmission"
            if dtype and dtype not in {"qbittorrent", "transmission"}:
                continue
            uid = str(item.get("uid") or item.get("id") or "").strip()
            name = str(item.get("name") or item.get("label") or uid).strip()
            if not uid or uid.casefold() in seen:
                continue
            if selected and name.casefold() not in selected and uid.casefold() not in selected:
                continue
            seen.add(uid.casefold())
            result.append({"uid": uid, "name": name or uid, "type": dtype, "item": item})
        return result

    def _active_downloaders(self, cfg: Dict[str, Any], main: Dict[str, Any]) -> List[Dict[str, Any]]:
        return self._filter_downloaders(cfg, _host_downloaders(main))

    @staticmethod
    def _extract_downloader_items(res: Any) -> List[Dict[str, Any]]:
        """从网关/资源列表返回值提取下载器条目，兼容 dict/items/results/list 等结构。"""
        raw: Any = res
        if isinstance(res, dict):
            for key in ("items", "results", "data", "downloaders", "list"):
                value = res.get(key)
                if isinstance(value, list):
                    raw = value
                    break
            else:
                # 按 provider/类型分组的 dict：{"qbittorrent": [...], "transmission": [...]}
                merged: List[Dict[str, Any]] = []
                for value in res.values():
                    if isinstance(value, list):
                        merged.extend(x for x in value if isinstance(x, dict))
                raw = merged
        if isinstance(raw, list):
            return [x for x in raw if isinstance(x, dict)]
        return []

    async def _discover_downloaders(self, context: PluginContext, cfg: Dict[str, Any]) -> List[Dict[str, Any]]:
        """优先通过官方插件网关发现下载器，不可用时回退读取宿主主配置。"""
        items: List[Dict[str, Any]] = []
        downloads_api = getattr(context, "downloads", None)
        if downloads_api is not None and hasattr(downloads_api, "configurations"):
            try:
                res = downloads_api.configurations()
                if asyncio.iscoroutine(res):
                    res = await res
                items = self._extract_downloader_items(res)
            except Exception as err:  # noqa: BLE001
                context.logger.debug("downloads.configurations 读取失败：%s", err)
                items = []
        if not items:
            resources_api = getattr(context, "resources", None)
            if resources_api is not None and hasattr(resources_api, "list"):
                try:
                    res = resources_api.list("downloader")
                    if asyncio.iscoroutine(res):
                        res = await res
                    items = self._extract_downloader_items(res)
                except Exception as err:  # noqa: BLE001
                    context.logger.debug("resources.list(downloader) 读取失败：%s", err)
                    items = []
        if items:
            return self._filter_downloaders(cfg, items)
        context.logger.debug("插件网关未返回下载器，回退读取 cc.db 主配置")
        main = await asyncio.to_thread(_host_main_config)
        return self._active_downloaders(cfg, main)

    async def _scan_and_move(self, context: PluginContext, cfg: Dict[str, Any], *, trigger: str) -> Dict[str, Any]:
        if _cfg_meaningful(dict(context.config or {})):
            _save_config_backup(context, _normalize_config(dict(context.config or {})))
        downloaders = await self._discover_downloaders(context, cfg)
        now = time.time()
        required_tags, excluded_tags = _tag_sets(cfg)
        min_seconds = max(1, _to_int(cfg.get("min_seed_hours"), 72)) * 3600.0
        dry_run = bool(cfg.get("dry_run", True))
        processed = _load_processed(context)
        host_media_types = await asyncio.to_thread(_host_task_media_types)

        records: List[Dict[str, Any]] = []
        moved = 0
        waiting = 0
        skipped = 0
        failed = 0
        scanned = 0
        tasks_deleted = 0
        # 本次成功读取到的下载器里当前仍存在的任务 key 集合；
        # 用于扫描结束后清理插件状态中已从下载器消失（被删除/完成移除）的任务，
        # 保持插件跟踪列表与下载器实际任务一致。
        live_task_keys: set = set()
        # 只对「成功读取」的下载器做清理：读取失败/未选中的下载器名下的状态不误删。
        readable_downloader_ids: set = set()

        for downloader in downloaders:
            try:
                tasks = await _list_downloader_tasks(context, downloader["uid"])
            except Exception as error:  # noqa: BLE001
                context.logger.warning("读取下载器任务失败：%s（%s）- %s", downloader["name"], downloader["uid"], error)
                continue
            readable_downloader_ids.add(str(downloader["uid"] or "").lower())
            for task in tasks:
                task_hash = str(task.get("hash") or "").strip().lower()
                if not task_hash:
                    continue
                live_task_keys.add(_task_key(downloader["uid"], task_hash).lower())
                scanned += 1
                save_path = _norm_path(task.get("save_path") or "")
                if not save_path:
                    continue
                task_media_type = _task_media_type(task, host_media_types)
                pair_meta = _pair_meta_for_save_path(save_path, cfg, task_media_type)
                if not pair_meta:
                    continue
                pair_name, pair_media_type, pair_src, pair_dst = pair_meta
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
                    if str(state.get("cleanup") or "") == "force":
                        # 兼容旧数据：历史遗留的 force 标记清空（新版本 force_cleanup 直接写空字符串），
                        # 等扫描结束后由联动删除重新匹配，不重复走移动流程
                        state = dict(state, cleanup="")
                        _save_task_state(context, key, state)
                        processed[key] = state
                    continue

                seed_seconds = _seeding_seconds(task)
                completed_ts = _completed_timestamp(task)
                content_path = _source_path(task)
                if not state:
                    state = {
                        "downloader_id": downloader["uid"],
                        "downloader_name": downloader["name"],
                        "hash": task_hash,
                        "name": str(task.get("name") or ""),
                        "first_seen": now,
                        "completed_on": completed_ts,
                    }
                state["downloader_id"] = downloader["uid"]
                state["downloader_name"] = downloader["name"]
                state["hash"] = task_hash
                if task.get("name"):
                    state["name"] = str(task.get("name") or "")
                state["save_path"] = save_path
                state["content_path"] = content_path
                state["pair_name"] = pair_name
                state["pair_media_type"] = pair_media_type
                state["media_type"] = task_media_type
                state.setdefault("first_seen", now)
                if seed_seconds is None:
                    if completed_ts:
                        seed_seconds = max(0.0, now - completed_ts)
                    else:
                        seed_seconds = max(0.0, now - float(state.get("first_seen") or now))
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

                source = content_path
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

                if dry_run:
                    skipped += 1
                    valid, dest, reason = await asyncio.to_thread(
                        _move_task_files, source, seed_root, upload_root, save_path=save_path, dry_run=True
                    )
                    state["destination"] = dest
                    detail = (f"预演：已保种 {_format_duration(seed_seconds)}，将移动到 {dest}"
                              if valid else f"预演：{reason}")
                    state.update({"stage": STAGE_DRY, "detail": detail})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, detail))
                    continue

                ok, dest_path, error = await asyncio.to_thread(
                    _move_task_files, source, seed_root, upload_root, save_path=save_path
                )
                if ok:
                    moved += 1
                    state.update({
                        "stage": STAGE_MOVED,
                        "destination": dest_path,
                        "detail": f"已移动到 {dest_path}",
                        "source_root": seed_root,
                    })
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, state["detail"]))
                    context.logger.info(
                        "已移动保种文件到 115 上传目录：%s（%s）%s -> %s",
                        state.get("name"), downloader["name"], source, dest_path,
                    )
                    # 移动完成后删除对应的下载器任务（不删除源文件，即保留已移动的文件）。
                    if bool(cfg.get("delete_task_after_move")):
                        ok_del, err_del = await _delete_downloader_task(
                            context, downloader["uid"], task_hash, added_on=task.get("added_on"),
                        )
                        if ok_del:
                            state["task_deleted"] = True
                            tasks_deleted += 1
                            context.logger.info(
                                "已从下载器删除任务（保留文件）：%s（%s）",
                                state.get("name"), downloader["name"],
                            )
                        else:
                            state["task_deleted"] = False
                            state["task_delete_error"] = err_del
                            context.logger.warning(
                                "删除下载器任务失败：%s（%s）- %s",
                                state.get("name"), downloader["name"], err_del,
                            )
                        _save_task_state(context, key, state)
                        processed[key] = state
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

        try:
            moved_or_pending = bool(moved) or bool(_pending_move_states(_load_processed(context)))
        except Exception:  # noqa: BLE001
            moved_or_pending = bool(moved)
        # 联动删除整理记录（自动功能）：文件移动到 115 上传目录完成后，自动删除该任务
        # 对应的本地硬链接整理记录（kind=local / action=hardlink，source 在本地保种目录内）。
        # 只处理 moved 状态里 cleanup != done 的任务（本次新移动的 + 以前移动但还没删到记录的 pending），
        # 匹配到并删除后标记 cleanup=done 避免重复；预演模式不删除。
        cleanup_result: Dict[str, Any] = {"enabled": False}
        if bool(cfg.get("cleanup_history_enabled")) and not dry_run and moved_or_pending:
            try:
                processed_after = _load_processed(context)
                pending_states = _pending_move_states(processed_after)
                cleanup_result, processed_after = await asyncio.to_thread(
                    _cleanup_and_mark, context, cfg, processed_after, pending_states, dry_run=False
                )
                cleanup_result = {"enabled": True, **cleanup_result}
            except Exception as error:  # noqa: BLE001
                context.logger.warning("联动删除整理记录异常：%s", error)
                cleanup_result = {"enabled": True, "error": str(error)}

        # 回收已移动任务遗留的空任务文件夹（历史遗留 / 移动后残留）；预演模式不删除。
        empty_dirs_removed = 0
        if not dry_run:
            try:
                empty_dirs_removed = await asyncio.to_thread(
                    _cleanup_empty_parents_for_moved, _load_processed(context)
                )
            except Exception:  # noqa: BLE001
                empty_dirs_removed = 0

        # 清理已从下载器消失的任务状态，确保「保种等待中」等跟踪列表与下载器一致。
        # 规则：
        # - 本次成功读取且当前存在的任务（live_task_keys）保留；
        # - 本次某下载器读取失败时，该下载器名下的旧状态保留（避免误删）；
        # - STAGE_MOVED 状态在 cleanup != "done" 时始终保留，已完成清理的 moved 状态按最近更新保留
        #   MOVED_STATE_KEEP_LIMIT 条，避免移动后删种导致统计归零或联动清理丢失。
        stale_tasks_removed = 0
        if not dry_run and readable_downloader_ids:
            try:
                before = _load_processed(context)
                moved_done_disappeared: List[Tuple[str, str]] = []
                for key, state in before.items():
                    dl_id = str(state.get("downloader_id") or key.split(":", 1)[0] or "").lower()
                    # 读取失败的下载器：其名下状态暂不清理，等下次读取成功后判断
                    if dl_id not in readable_downloader_ids:
                        continue
                    if key.lower() in live_task_keys:
                        continue
                    if state.get("stage") == STAGE_MOVED:
                        if str(state.get("cleanup") or "") == "done":
                            moved_done_disappeared.append((str(state.get("updated_at") or ""), key))
                        continue
                    if _delete_task_state(context, key):
                        stale_tasks_removed += 1
                if len(moved_done_disappeared) > MOVED_STATE_KEEP_LIMIT:
                    moved_done_disappeared.sort(key=lambda item: item[0], reverse=True)
                    for _updated_at, stale_key in moved_done_disappeared[MOVED_STATE_KEEP_LIMIT:]:
                        if _delete_task_state(context, stale_key):
                            stale_tasks_removed += 1
            except Exception as error:  # noqa: BLE001
                context.logger.warning("清理已消失任务状态异常：%s", error)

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
            "cleanup_history": cleanup_result,
            "empty_dirs_removed": empty_dirs_removed,
            "stale_tasks_removed": stale_tasks_removed,
            "tasks_deleted": tasks_deleted,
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
        cfg = await asyncio.to_thread(_restore_config_if_empty, context, dict(context.config or {}))
        if action == "restore_config" and method == "POST":
            # 手动：用插件状态备份恢复配置（重装后被清空时前端可直接调用）
            backup = _load_config_backup(context)
            saved = backup.get("config") if isinstance(backup, dict) else None
            if not isinstance(saved, dict) or not saved:
                return {"success": True, "data": {"restored": False, "config": cfg}}
            restored = _normalize_config(saved)
            return {"success": True, "data": {"restored": True, "config": restored}}
        if action in {"page", "status"} and method == "GET":
            return {"success": True, "data": await self._page_snapshot(context, cfg)}
        if action in {"local-folders", "local_folders"} and method == "GET":
            from urllib.parse import unquote
            requested = unquote(str(query.get("path") or "/"))
            try:
                return {"success": True, "data": await asyncio.to_thread(_local_folder_listing, requested)}
            except ValueError as err:
                return {"success": False, "message": str(err)}
        if action == "scan" and method == "POST":
            summary = await self._scan_and_move(context, {**cfg, "dry_run": True}, trigger="manual")
            return {"success": True, "data": summary}
        if action == "clear_history" and method == "POST":
            cleared = 0
            try:
                existing = _state(context).get("history") or []
                if isinstance(existing, list):
                    cleared = len(existing)
                _state(context).set("history", [])
            except Exception:  # noqa: BLE001
                cleared = 0
            return {"success": True, "data": {"cleared": cleared, "time": _now_text()}}
        if action == "cleanup_history" and method == "POST":
            # 手动触发一次联动删除（按当前配置的删除范围；预演模式下只预览不删除）
            payload = getattr(request, "payload", None) or {}
            dry_run = bool(cfg.get("dry_run", True))
            if isinstance(payload, dict) and "dry_run" in payload:
                dry_run = dry_run or _to_bool(payload.get("dry_run"), True)
            processed = _load_processed(context)
            pending = _pending_move_states(processed)
            result, _updated = await asyncio.to_thread(
                _cleanup_and_mark, context, cfg, processed, pending, dry_run=dry_run
            )
            return {"success": True, "data": result}
        if action in {"force_cleanup", "cleanup_force"} and method == "POST":
            # 强制重试联动删除：把 moved 任务的 cleanup 清空（让下次扫描重新进入 pending 匹配），
            # 用于此前因匹配不到/删除失败而停在 pending 的历史任务。
            # 不写 "force" 标记：force 只在“任务仍在下载器”的循环里被清掉，
            # 任务已删种/移出下载器时该标记永远清不掉。
            count = 0
            try:
                processed = _load_processed(context)
                for key, st in processed.items():
                    if not isinstance(st, dict) or st.get("stage") != STAGE_MOVED:
                        continue
                    if str(st.get("cleanup") or "") == "done":
                        continue
                    _save_task_state(context, key, dict(st, cleanup=""))
                    count += 1
            except Exception as err:  # noqa: BLE001
                return {"success": False, "message": f"标记强制重试失败: {err}"}
            return {"success": True, "data": {"marked": count, "time": _now_text()}}
        raise KeyError(f"未知操作：{action}")

    async def _page_snapshot(self, context: PluginContext, cfg: Dict[str, Any]) -> Dict[str, Any]:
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
        downloaders = await self._discover_downloaders(context, cfg)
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
            "cleanup_history_enabled": bool(cfg.get("cleanup_history_enabled", False)),
            "cleanup_delete_scope": str(cfg.get("cleanup_delete_scope") or DEFAULT_DELETE_SCOPE),
            "config_backup": _config_backup_view(context),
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
