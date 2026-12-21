"""CineCircuit 保种后自动上传 115 插件。

监控 qBittorrent / Transmission 的已完成种子：
- 任务的保存路径位于配置的「本地保种目录」内；
- 任务已完成、做种时长达到「最短保种时间」；
- 本地源文件仍存在，且 CineCircuit 尚未记录过成功上传；
- 满足条件后调用 CineCircuit 手动整理上传接口，把本地源文件上传到
  115 网盘「上传整理」的目标目录。

设计要点：
- 以 manifest.schedule_seconds（秒）定时巡检；每次巡检同时负责发现新完成
  任务（记录首次观察时间）和触发到期的上传。
- 每个任务的状态持久化在插件状态里（waiting/queued/done/failed/dry_run），
  已提交或已成功的任务不会重复上传。
- 默认 dry_run=true：只记录命中任务，不真正提交上传，确认无误后再关闭。
"""

from __future__ import annotations

import hashlib
import json
import os
import sqlite3
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import PluginBase, PluginContext, PluginEvent

from .manifest import manifest


NAMESPACE = "seed-upload-after-seed"
PLUGIN_VERSION = "1.0.1"
LAST_RUN_KEY = "last_run"
HISTORY_LIMIT = 100
INVENTORY_PAGE = 200
MAX_SCAN_PER_DOWNLOADER = 5000
TASK_KEY_PREFIX = "task:"

STAGE_WAITING = "waiting"
STAGE_QUEUED = "queued"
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


def _default_config() -> Dict[str, Any]:
    return {
        "enabled": False,
        "dry_run": True,
        "notification_enabled": False,
        "downloaders": [],
        "seed_paths": "/media1/downloads/seed\n/media2/downloads/seed",
        "min_seed_hours": 72,
        "check_interval_minutes": 30,
        "required_tags": "",
        "exclude_tags": "",
        "target_cloud_storage": "",
        "media_source_mapping": "1/2",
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
    if "seed_paths" in raw:
        cfg["seed_paths"] = str(raw.get("seed_paths") or "")
    if "min_seed_hours" in raw:
        cfg["min_seed_hours"] = max(1, _to_int(raw.get("min_seed_hours"), 72))
    if "check_interval_minutes" in raw:
        cfg["check_interval_minutes"] = max(5, _to_int(raw.get("check_interval_minutes"), 30))
    for key in ("required_tags", "exclude_tags", "target_cloud_storage", "media_source_mapping"):
        if key in raw and raw.get(key) is not None:
            cfg[key] = str(raw.get(key) or "").strip()
    if not cfg["media_source_mapping"]:
        cfg["media_source_mapping"] = "1/2"
    return cfg


def _seed_roots(config: Dict[str, Any]) -> List[str]:
    roots: List[str] = []
    raw = str(config.get("seed_paths") or "")
    for line in raw.replace("，", ",").replace("\r", "\n").replace(",", "\n").split("\n"):
        path = _norm_path(line)
        if path.startswith("/") and path not in roots:
            roots.append(path)
    return roots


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


def _mapping_indices(config: Dict[str, Any]) -> Tuple[int, int]:
    raw = str(config.get("media_source_mapping") or "1/2")
    parts = [part.strip() for part in raw.replace("：", "/").replace(":", "/").split("/") if part.strip()]
    movie = _to_int(parts[0], 1) if parts else 1
    tv = _to_int(parts[1], 2) if len(parts) > 1 else movie
    return max(1, movie), max(1, tv)


def _mapping_index_for_media(config: Dict[str, Any], media_type: str) -> int:
    movie, tv = _mapping_indices(config)
    kind = str(media_type or "").strip().lower()
    return movie if kind in {"movie", ""} else tv


def _enable_config_errors(context: PluginContext) -> List[str]:
    errors: List[str] = []
    cfg = _normalize_config(dict(context.config or {}))
    if not cfg["enabled"]:
        errors.append("请先在插件配置中开启「启用保种后自动上传」")
    if not _seed_roots(cfg):
        errors.append("「本地保种目录」需填写至少一个绝对路径（以 / 开头）")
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


def _host_base_url() -> str:
    port = os.getenv("PORT") or "8000"
    return f"http://127.0.0.1:{port}"


def _host_api_token() -> str:
    token = os.getenv("CINECIRCUIT_API_TOKEN") or os.getenv("API_TOKEN") or ""
    if token.strip():
        return token.strip()
    main = _host_main_config()
    system = main.get("system") if isinstance(main.get("system"), dict) else {}
    return str(system.get("api_token") or "").strip()


async def _host_request(method: str, path: str, *, payload: Optional[Dict[str, Any]] = None, timeout: float = 90.0) -> Tuple[int, Any]:
    import httpx

    url = _host_base_url() + "/" + path.lstrip("/")
    headers = {"Accept": "application/json"}
    token = _host_api_token()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
        if method.upper() == "GET":
            response = await client.get(url, headers=headers)
        else:
            response = await client.request(method.upper(), url, headers=headers, json=payload or {})
    try:
        data = response.json()
    except Exception:  # noqa: BLE001
        data = response.text
    return response.status_code, data


def _host_downloaders(main: Dict[str, Any]) -> List[Dict[str, Any]]:
    section = main.get("downloaders") if isinstance(main, dict) else None
    items = section.get("items") if isinstance(section, dict) else section
    return [item for item in (items or []) if isinstance(item, dict)]


def _host_cloud_storages(main: Dict[str, Any]) -> List[Dict[str, Any]]:
    section = main.get("cloud_storages") if isinstance(main, dict) else None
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


# ------------------------------------------------------------------ 上传目标
def _select_cloud_storage(main: Dict[str, Any], config: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    cloud_items = [item for item in _host_cloud_storages(main) if item.get("enabled", True) is not False]
    wanted = str(config.get("target_cloud_storage") or "").strip()
    if wanted:
        for item in cloud_items:
            if str(item.get("uid") or "") == wanted or str(item.get("name") or "") == wanted:
                return item
        return None
    candidates: List[Dict[str, Any]] = []
    for item in cloud_items:
        mappings = _upload_mappings(item)
        if mappings:
            candidates.append(item)
    if not candidates:
        return None
    for item in candidates:
        if str(item.get("provider") or "").lower() in {"115", "p115"}:
            return item
    return candidates[0]


def _upload_mappings(storage: Dict[str, Any]) -> List[Dict[str, Any]]:
    cfg = storage.get("config") if isinstance(storage.get("config"), dict) else {}
    organizer = cfg.get("organizer") if isinstance(cfg.get("organizer"), dict) else {}
    upload = organizer.get("upload") if isinstance(organizer.get("upload"), dict) else {}
    mappings = upload.get("mappings") if isinstance(upload.get("mappings"), list) else []
    return [m for m in mappings if isinstance(m, dict) and str(m.get("target_folder_id") or "").strip()]


def _manual_target_token(config: Dict[str, Any], main: Dict[str, Any], media_type: str) -> Tuple[Optional[str], Optional[Dict[str, Any]], Optional[Dict[str, Any]]]:
    storage = _select_cloud_storage(main, config)
    if storage is None:
        return None, None, None
    mappings = _upload_mappings(storage)
    if not mappings:
        return None, None, None
    index = _mapping_index_for_media(config, media_type)
    if index > len(mappings):
        index = len(mappings)
    mapping = mappings[index - 1]
    identity = {key: value for key, value in mapping.items() if key not in {"name", "_mapping_index"}}
    digest = hashlib.sha256(
        json.dumps(identity, sort_keys=True, ensure_ascii=False).encode()
    ).hexdigest()
    token = f"manual-target:v2:upload:{storage.get('uid') or ''}:upload:{digest}"
    return token, mapping, storage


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


def _already_uploaded(task_hash: str, source: str) -> bool:
    path = _config_db_path()
    if path is None:
        return False
    try:
        con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
        try:
            row = con.execute(
                "select id from organizer_history where status='success' and "
                "(lower(info_hash)=lower(?) or source=? or source like ?) limit 1",
                (task_hash, source, source.rstrip("/") + "/%"),
            ).fetchone()
        finally:
            con.close()
        return row is not None
    except Exception:  # noqa: BLE001
        return False


def _manual_source_payload(folder: str) -> Dict[str, Any]:
    name = os.path.basename(folder.rstrip("/")) or folder
    kind = "folder" if os.path.isdir(folder) else "file"
    return {
        "provider_key": "local",
        "storage_uid": "local",
        "item": {
            "kind": kind,
            "ref": {"provider_key": "local", "storage_uid": "local", "remote_id": folder},
            "path": folder,
            "name": name,
        },
    }


async def _submit_upload(
    context: PluginContext,
    config: Dict[str, Any],
    main: Dict[str, Any],
    task: Dict[str, Any],
    folder: str,
) -> Dict[str, Any]:
    token, mapping, storage = _manual_target_token(config, main, str(task.get("media_type") or ""))
    if not token:
        return {"ok": False, "error": "未找到可用的网盘上传映射（请先在 115 网盘「整理 → 上传」保存映射）"}
    source = _manual_source_payload(folder)
    options: Dict[str, Any] = {"target_token": token}
    media_type = str(task.get("media_type") or "").strip().lower()
    if media_type in {"movie", "tv"}:
        options["media_type"] = media_type
    payload = {"source": source, "options": options}
    try:
        code, data = await _host_request("POST", "/organizer/manual-source/preview", payload=payload)
    except Exception as error:  # noqa: BLE001
        return {"ok": False, "error": f"预览上传失败：{type(error).__name__}: {error}"}
    if code != 200 or not isinstance(data, dict):
        detail = data.get("detail") if isinstance(data, dict) else str(data)
        return {"ok": False, "error": f"预览上传失败：{str(detail or code)[:300]}"}
    plan_hash = str(data.get("plan_hash") or "")
    if not plan_hash:
        return {"ok": False, "error": "预览未返回可执行的上传计划"}
    submit_payload = {**payload, "plan_hash": plan_hash}
    try:
        code, result = await _host_request("POST", "/organizer/manual-source/run", payload=submit_payload)
    except Exception as error:  # noqa: BLE001
        return {"ok": False, "error": f"提交上传失败：{type(error).__name__}: {error}", "plan_hash": plan_hash}
    if code not in (200, 202) or not isinstance(result, dict) or not result.get("accepted"):
        detail = result.get("detail") if isinstance(result, dict) else str(result)
        return {"ok": False, "error": f"提交上传被拒绝：{str(detail or code)[:300]}", "plan_hash": plan_hash}
    return {
        "ok": True,
        "task_id": str(result.get("task_id") or ""),
        "plan_hash": plan_hash,
        "action": data.get("action"),
        "destination": data.get("destination"),
        "storage": str((storage or {}).get("name") or ""),
    }


# ------------------------------------------------------------------ 插件主体
class SeedUploadAfterSeedPlugin(PluginBase):
    """保种后自动上传 115 插件。"""

    manifest = manifest
    disabled_read_actions = ("page",)
    api_action_timeouts = {"page": 20, "scan": 90, "clear_history": 15}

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
        return await self._scan_and_upload(context, cfg, trigger=trigger)

    async def on_event(self, event: PluginEvent, context: PluginContext) -> Dict[str, Any]:
        if event.type != "organizer.completed":
            return {"status": "skipped", "reason": "unsupported_event"}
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

    async def _scan_and_upload(self, context: PluginContext, cfg: Dict[str, Any], *, trigger: str) -> Dict[str, Any]:
        main = _host_main_config()
        downloaders = self._active_downloaders(cfg, main)
        now = time.time()
        roots = _seed_roots(cfg)
        required_tags, excluded_tags = _tag_sets(cfg)
        min_seconds = max(1, _to_int(cfg.get("min_seed_hours"), 72)) * 3600.0
        dry_run = bool(cfg.get("dry_run", True))
        processed = _load_processed(context)

        records: List[Dict[str, Any]] = []
        submitted = 0
        done = 0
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
                if not save_path or not _under_any(save_path, roots):
                    continue
                if not _is_completed(task):
                    continue
                if not _tag_allowed(task, required_tags, excluded_tags):
                    continue
                key = _task_key(downloader["uid"], task_hash)
                state = dict(processed.get(key) or {})
                if state.get("stage") in {STAGE_DONE, STAGE_QUEUED}:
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

                folder = _source_path({**task, "content_path": content_path})
                if not folder or not os.path.exists(folder):
                    skipped += 1
                    state.update({"stage": STAGE_SKIPPED, "detail": "本地源文件不存在"})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, "本地源文件不存在"))
                    continue
                if _already_uploaded(task_hash, folder):
                    skipped += 1
                    state.update({"stage": STAGE_SKIPPED, "detail": "CineCircuit 已有成功上传记录"})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, "已有成功上传记录"))
                    continue

                if dry_run:
                    skipped += 1
                    state.update({
                        "stage": STAGE_DRY,
                        "detail": f"预演：已保种 {_format_duration(seed_seconds)}，可上传",
                    })
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, state["detail"]))
                    continue

                result = await _submit_upload(context, cfg, main, {**task, "content_path": folder}, folder)
                if result.get("ok"):
                    submitted += 1
                    state.update({
                        "stage": STAGE_QUEUED,
                        "task_id": result.get("task_id") or "",
                        "plan_hash": result.get("plan_hash") or "",
                        "destination": result.get("destination") or "",
                        "action": result.get("action") or "",
                    })
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, f"已提交上传：{result.get('destination') or ''}"))
                    context.logger.info(
                        "已提交上传任务：%s（%s）→ %s",
                        state.get("name"), downloader["name"], result.get("destination") or "-",
                    )
                else:
                    failed += 1
                    state.update({"stage": STAGE_FAILED, "detail": str(result.get("error") or "上传提交失败")})
                    _save_task_state(context, key, state)
                    processed[key] = state
                    records.append(self._record(downloader, state, state["detail"]))
                    context.logger.warning("提交上传失败：%s（%s）- %s", state.get("name"), downloader["name"], state["detail"])

        done, records = self._refresh_queued(context, processed, records, done)

        summary = {
            "status": "completed",
            "time": _now_text(),
            "trigger": trigger,
            "dry_run": dry_run,
            "downloaders": [d["name"] for d in downloaders],
            "scanned": scanned,
            "waiting": waiting,
            "submitted": submitted,
            "done": done,
            "skipped": skipped,
            "failed": failed,
            "seed_roots": roots,
            "min_seed_hours": _to_int(cfg.get("min_seed_hours"), 72),
            "records": records[:50],
        }
        _save_last_run(context, summary)
        if submitted and not dry_run and bool(cfg.get("notification_enabled")):
            try:
                lines = [f"保种已满，已提交 {submitted} 个本地任务上传到网盘："]
                for item in records[:10]:
                    if item.get("stage") == STAGE_QUEUED:
                        lines.append(f"• {item.get('name') or '-'}（{item.get('downloader_name') or '-'}）")
                await context.notifications.send("保种后自动上传 115", "\n".join(lines))
            except Exception as error:  # noqa: BLE001
                context.logger.warning("上传通知发送失败：%s", error)
        return summary

    def _refresh_queued(
        self,
        context: PluginContext,
        processed: Dict[str, Dict[str, Any]],
        records: List[Dict[str, Any]],
        done: int,
    ) -> Tuple[int, List[Dict[str, Any]]]:
        path = _config_db_path()
        if path is None:
            return done, records
        queued = [(key, value) for key, value in processed.items() if value.get("stage") == STAGE_QUEUED]
        if not queued:
            return done, records
        try:
            con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
            try:
                for key, value in queued:
                    task_hash = str(value.get("hash") or "").lower()
                    source = str(value.get("content_path") or "")
                    if not task_hash and not source:
                        continue
                    row = con.execute(
                        "select status, destination, detail from organizer_history "
                        "where lower(info_hash)=lower(?) or source=? or source like ? "
                        "order by id desc limit 1",
                        (task_hash, source, source.rstrip("/") + "/%"),
                    ).fetchone()
                    if not row:
                        continue
                    status, destination, detail = row
                    if str(status) == "success":
                        done += 1
                        d = dict(value)
                        d.update({
                            "stage": STAGE_DONE,
                            "destination": destination or d.get("destination") or "",
                            "detail": "上传成功",
                            "updated_at": _now_text(),
                        })
                        _save_task_state(context, key, d)
                        processed[key] = d
                        records.append(self._record({"uid": d.get("downloader_id"), "name": d.get("downloader_name")}, d, "上传成功"))
                    elif str(status) == "failed":
                        d = dict(value)
                        d.update({"stage": STAGE_FAILED, "detail": str(detail or "上传失败"), "updated_at": _now_text()})
                        _save_task_state(context, key, d)
                        processed[key] = d
            finally:
                con.close()
        except Exception:  # noqa: BLE001
            pass
        return done, records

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
            "task_id": state.get("task_id") or "",
            "detail": detail,
        }

    # ------------------------------------------------------------ API
    async def handle_api(self, request: Any, context: PluginContext) -> Dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        cfg = _normalize_config(dict(context.config or {}))
        if action in {"page", "status"} and method == "GET":
            return {"success": True, "data": self._page_snapshot(context, cfg)}
        if action == "scan" and method == "POST":
            summary = await self._scan_and_upload(context, {**cfg, "dry_run": True}, trigger="manual")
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
        queued = [v for v in processed.values() if v.get("stage") == STAGE_QUEUED]
        done = [v for v in processed.values() if v.get("stage") == STAGE_DONE]
        main = _host_main_config()
        downloaders = self._active_downloaders(cfg, main)
        return {
            "enabled": bool(cfg.get("enabled", False)),
            "dry_run": bool(cfg.get("dry_run", True)),
            "notification_enabled": bool(cfg.get("notification_enabled", False)),
            "downloaders": [d["name"] for d in downloaders],
            "seed_roots": _seed_roots(cfg),
            "min_seed_hours": _to_int(cfg.get("min_seed_hours"), 72),
            "check_interval_minutes": _to_int(cfg.get("check_interval_minutes"), 30),
            "counts": {
                "waiting": len(waiting),
                "queued": len(queued),
                "done": len(done),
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
