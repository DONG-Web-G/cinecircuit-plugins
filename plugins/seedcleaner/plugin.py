"""CineCircuit 保种删种管家（移植自 4Nest/MoviePilot-Plugins seedcleaner v1.1.4）。"""

from __future__ import annotations

import asyncio
import copy
import inspect
import json
import os
import re
import shutil
import threading
import time
from datetime import datetime
from pathlib import Path, PurePosixPath
from typing import Any, Dict, List, Optional, Set, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .engine import CleanEngine, CleanRule, GIB, _normalize_path, _value
from .manifest import manifest


def _required_field_errors(config: object) -> list[str]:
    values = config if isinstance(config, dict) else {}
    errors: list[str] = []
    for field in manifest.configuration_fields():
        if not field.required:
            continue
        value = values.get(field.key)
        if value is None or (isinstance(value, str) and not value.strip()) or (
            isinstance(value, (list, tuple, set, dict)) and not value
        ):
            if field.input_type in {"resource_select", "resource_multi_select", "select"}:
                errors.append(f"请选择「{field.label or field.key}」")
            else:
                errors.append(f"请填写「{field.label or field.key}」")
    return errors


def _enable_config_errors(context: PluginContext) -> list[str]:
    return _required_field_errors(context.config)


_VIDEO_EXTENSIONS = frozenset({
    ".mkv", ".mp4", ".avi", ".mov", ".wmv", ".flv", ".ts", ".m2ts", ".mts",
    ".webm", ".rmvb", ".mpg", ".mpeg", ".iso", ".strm",
})

NAMESPACE = "seedcleaner"
MAX_REGEX_PATTERN_LENGTH = 512
MAX_REGEX_TEXT_LENGTH = 4096
HISTORY_LIMIT = 200
INVENTORY_PAGE = 500
INVENTORY_MAX = 100000

_RUN_LOCK = threading.Lock()

DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": False,
    "cron": "*/30 * * * *",
    "notify": True,
    "protect_tags": ["保种", "辅种", "勿删", "keep"],
    "global_exclude_regex": "",
    "only_completed": True,
    "rules": [],
    "disk_guard": {
        "enabled": False,
        "free_space_threshold_gb": 50,
        "target_free_space_gb": 100,
        "min_protect_hours": 72,
        "sort_by": "oldest_seeding",
        "delete_files": True,
    },
}

PRESET_TEMPLATES: List[Dict[str, Any]] = [
    {
        "id": "ratio_or_time",
        "name": "达标清理",
        "description": "分享率达到 2 或做种满 72 小时，且已经整理入库后清理。",
        "rule": {
            "id": "preset_ratio_or_time",
            "name": "达标清理（率或时）",
            "enabled": True,
            "metric_logic": "any",
            "min_ratio": 2,
            "min_seeding_hours": 72,
            "states": ["seeding", "paused", "stalled"],
            "require_transferred": True,
            "delete_files": True,
        },
    },
    {
        "id": "unregistered",
        "name": "站点注销红种清理",
        "description": "匹配 Tracker 注销、删除或封禁消息，允许清理未完成且未入库的死种。",
        "rule": {
            "id": "preset_unregistered",
            "name": "站点注销红种",
            "enabled": True,
            "tracker_msg_regex": (
                "unregistered|not registered|torrent not found|deleted|banned|不存在|已删除"
            ),
            "states": ["seeding", "paused", "stalled", "error", "other"],
            "require_transferred": False,
            "allow_incomplete": True,
            "delete_files": True,
        },
    },
    {
        "id": "cold_large",
        "name": "冷门大包淘汰",
        "description": "添加满 7 天、体积至少 20GB 且上传不高于 10KB/s 的已入库冷种。",
        "rule": {
            "id": "preset_cold_large",
            "name": "冷门大包淘汰",
            "enabled": True,
            "min_added_hours": 168,
            "min_size_gb": 20,
            "max_upspeed_kbps": 10,
            "states": ["seeding", "paused", "stalled"],
            "require_transferred": True,
            "delete_files": True,
        },
    },
    {
        "id": "official_exclude",
        "name": "官组正则排除示例",
        "description": "分享率达标时清理，但保留 HDArea、EPiC、WiKi、FRDS 官组种子。",
        "rule": {
            "id": "preset_official_exclude",
            "name": "达标清理（排除官组）",
            "enabled": True,
            "min_ratio": 2,
            "exclude_name_regex": "-(HDArea|EPiC|WiKi|FRDS)$",
            "states": ["seeding", "paused", "stalled"],
            "require_transferred": True,
            "delete_files": True,
        },
    },
]

_TASK_STATE_MAP = {
    "0": "stopped",
    "1": "checkingdl",
    "2": "checkingdl",
    "3": "downloadpending",
    "4": "downloading",
    "5": "seeding",
    "6": "seeding",
    "7": "other",
}


def _now_text() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _to_bool(value: Any, default: bool = False) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() not in {"", "0", "false", "no", "off", "否"}
    return bool(value)


def _normalize_tags(values: Any) -> List[str]:
    if isinstance(values, str):
        raw_items = re.split(r"[,，\n]", values)
    elif isinstance(values, (list, tuple, set)):
        raw_items = list(values)
    else:
        raw_items = []
    result: List[str] = []
    for item in raw_items:
        text = str(item or "").strip()
        if text and text not in result:
            result.append(text)
    return result


def _parse_json_field(value: Any, expected: type) -> Any:
    if isinstance(value, expected):
        return value
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
            if isinstance(parsed, expected):
                return parsed
        except (ValueError, TypeError):
            pass
    return None


def _state_store(context: PluginContext):
    return context.state.scoped(NAMESPACE)


def _load_override(context: PluginContext) -> Dict[str, Any]:
    try:
        value = _state_store(context).get("config_override")
        if isinstance(value, dict):
            return value
    except Exception:  # noqa: BLE001
        pass
    return {}


def _normalize_config(raw: Dict[str, Any], base: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    merged = copy.deepcopy(DEFAULT_CONFIG)
    if isinstance(base, dict):
        for key, value in base.items():
            if key == "disk_guard" and isinstance(value, dict):
                merged["disk_guard"].update(value)
            elif key in merged:
                merged[key] = copy.deepcopy(value)
    if isinstance(raw, dict):
        for key, value in raw.items():
            if key in {"notify", "notification_enabled"}:
                merged["notify"] = _to_bool(value, True)
            elif key == "enabled":
                merged["enabled"] = _to_bool(value, False)
            elif key == "cron":
                merged["cron"] = str(value or "*/30 * * * *").strip() or "*/30 * * * *"
            elif key == "protect_tags":
                merged["protect_tags"] = _normalize_tags(value)
            elif key == "global_exclude_regex":
                merged["global_exclude_regex"] = str(value or "")
            elif key == "only_completed":
                merged["only_completed"] = _to_bool(value, True)
            elif key == "rules":
                parsed = _parse_json_field(value, list)
                if parsed is not None:
                    merged["rules"] = parsed
            elif key == "disk_guard":
                parsed = _parse_json_field(value, dict)
                if parsed is not None:
                    merged["disk_guard"].update(parsed)
    rules: List[Dict[str, Any]] = []
    for index, item in enumerate(merged.get("rules") or []):
        if not isinstance(item, dict):
            continue
        rule = CleanRule.from_dict(item)
        if not rule.id:
            rule.id = f"rule_{index + 1}"
        rules.append(rule.to_dict())
    merged["rules"] = rules
    guard = copy.deepcopy(DEFAULT_CONFIG["disk_guard"])
    if isinstance(merged.get("disk_guard"), dict):
        guard.update(merged["disk_guard"])
    merged["disk_guard"] = guard
    return merged


def _host_config_snapshot(raw_config: Dict[str, Any]) -> Dict[str, Any]:
    """将宿主 context.config 规范化为可稳定比较的键快照。"""
    snap: Dict[str, Any] = {}
    config = dict(raw_config or {})
    if "enabled" in config:
        snap["enabled"] = _to_bool(config.get("enabled"), False)
    if "cron" in config and config.get("cron") is not None:
        cron_val = str(config.get("cron") or "").strip()
        if cron_val:
            snap["cron"] = cron_val
    if "notification_enabled" in config:
        snap["notify"] = _to_bool(config.get("notification_enabled"), True)
    elif "notify" in config:
        snap["notify"] = _to_bool(config.get("notify"), True)
    if "protect_tags" in config and config.get("protect_tags") is not None:
        snap["protect_tags"] = _normalize_tags(config.get("protect_tags"))
    if "global_exclude_regex" in config and config.get("global_exclude_regex") is not None:
        snap["global_exclude_regex"] = str(config.get("global_exclude_regex") or "")
    if "only_completed" in config:
        snap["only_completed"] = _to_bool(config.get("only_completed"), True)
    if "rules" in config:
        parsed_rules = _parse_json_field(config.get("rules"), list)
        snap["rules"] = parsed_rules
    if "disk_guard" in config:
        parsed_guard = _parse_json_field(config.get("disk_guard"), dict)
        snap["disk_guard"] = parsed_guard
    return snap


def _host_config_sig(snapshot: Dict[str, Any]) -> str:
    return json.dumps(snapshot, sort_keys=True, ensure_ascii=False, default=str)


def _save_override(context: PluginContext, config: Dict[str, Any]) -> None:
    store = _state_store(context)
    host_snap = _host_config_snapshot(dict(context.config or {}))
    store.set("config_override", config)
    store.set("_host_config_sig", _host_config_sig(host_snap))
    store.set("_host_config_snapshot", host_snap)


def _effective_config(context: PluginContext) -> Dict[str, Any]:
    host_snap = _host_config_snapshot(dict(context.config or {}))
    host_sig = _host_config_sig(host_snap)
    override = _load_override(context)
    if not override:
        initial = {k: v for k, v in host_snap.items() if v is not None}
        return _normalize_config(initial)

    saved_sig: Optional[str] = None
    saved_snap: Optional[Dict[str, Any]] = None
    try:
        store = _state_store(context)
        raw_sig = store.get("_host_config_sig")
        if isinstance(raw_sig, str) and raw_sig:
            saved_sig = raw_sig
        raw_snap = store.get("_host_config_snapshot")
        if isinstance(raw_snap, dict):
            saved_snap = raw_snap
    except Exception:  # noqa: BLE001
        pass

    # 宿主配置未自上次 UI 保存后发生变化时，UI 保存的 config_override 优先
    if saved_sig is None or saved_sig == host_sig:
        merged: Dict[str, Any] = {k: v for k, v in host_snap.items() if v is not None}
        for key, value in override.items():
            if key in {
                "enabled",
                "cron",
                "notify",
                "protect_tags",
                "global_exclude_regex",
                "only_completed",
                "rules",
                "disk_guard",
            }:
                merged[key] = value
        return _normalize_config(merged)

    # 宿主配置确实被管理员修改过：仅把宿主中发生变化的字段合并覆盖到 override
    merged = copy.deepcopy(override)
    prev_snap = saved_snap or {}
    for key, value in host_snap.items():
        if value == prev_snap.get(key):
            continue
        if key in {"rules", "disk_guard"} and value is None:
            # 宿主留空表示继续沿用插件页面内保存的规则 / 保盘配置
            continue
        merged[key] = value
    normalized = _normalize_config(merged)
    try:
        _save_override(context, normalized)
    except Exception:  # noqa: BLE001
        pass
    return normalized


def _config_payload(config: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "enabled": bool(config.get("enabled", False)),
        "cron": str(config.get("cron") or "*/30 * * * *"),
        "notify": bool(config.get("notify", True)),
        "protect_tags": list(config.get("protect_tags") or []),
        "global_exclude_regex": str(config.get("global_exclude_regex") or ""),
        "only_completed": bool(config.get("only_completed", True)),
        "rules": copy.deepcopy(config.get("rules") or []),
        "disk_guard": copy.deepcopy(config.get("disk_guard") or {}),
    }


def _task_state(task: Dict[str, Any], downloader_type: str) -> str:
    raw = str(task.get("state") or "").strip()
    if downloader_type == "transmission" or (raw.isdigit() and len(raw) <= 2):
        return _TASK_STATE_MAP.get(raw, "other")
    return raw


def _task_to_raw(task: Dict[str, Any], downloader_type: str, now: float) -> Dict[str, Any]:
    seed_hours = task.get("seed_hours")
    seeding_seconds = None
    if seed_hours is not None:
        try:
            seeding_seconds = max(0.0, float(seed_hours) * 3600.0)
        except (TypeError, ValueError):
            seeding_seconds = None
    added_on = int(task.get("added_on") or 0)
    added_seconds = max(0, int(now - added_on)) if added_on else 0
    errored = bool(task.get("errored"))
    return {
        "hash": str(task.get("hash") or ""),
        "name": str(task.get("name") or ""),
        "save_path": str(task.get("save_path") or ""),
        "size": int(task.get("size") or 0),
        "ratio": task.get("ratio"),
        "seeding_seconds": seeding_seconds,
        "added_seconds": added_seconds,
        "upspeed": task.get("upload_speed") or 0,
        "dlspeed": task.get("download_speed") or 0,
        "progress": task.get("progress") or 0,
        "progress_is_percent": True,
        "state": _task_state(task, downloader_type),
        "category": str(task.get("category") or ""),
        "tags": task.get("tags") or "",
        "tracker": "",
        "tracker_msg": "",
        "error": True if errored else None,
        "errorString": "下载器报告任务错误" if errored else "",
        "content_path": str(task.get("content_path") or ""),
    }


def _active_downloaders() -> List[Dict[str, Any]]:
    """读取 CC 已启用的 qBittorrent / Transmission 下载器（展开 config 为扁平 dict）。"""
    try:
        from app.modules.config.service import ConfigService

        rows = ConfigService().get_downloaders(redact=False)
    except Exception:  # noqa: BLE001
        return []
    items = rows.get("items") if isinstance(rows, dict) else rows
    result: List[Dict[str, Any]] = []
    for item in items if isinstance(items, list) else []:
        if not isinstance(item, dict) or item.get("enabled") is False:
            continue
        dtype = str(item.get("type") or "").strip().lower()
        if dtype not in {"qbittorrent", "transmission"}:
            continue
        conf = item.get("config") if isinstance(item.get("config"), dict) else {}
        base_url = str(conf.get("base_url") or "").strip()
        if not base_url:
            continue
        merged = dict(item)
        merged.update(conf)
        merged["name"] = str(item.get("name") or item.get("uid") or "").strip()
        merged["type"] = dtype
        merged["uid"] = str(item.get("uid") or "").strip()
        result.append(merged)
    return result


_TR_TORRENT_FIELDS = [
    "hashString", "name", "status", "percentDone", "leftUntilDone", "totalSize",
    "downloadDir", "addedDate", "labels", "error", "errorString", "uploadedEver",
    "downloadedEver", "rateUpload", "rateDownload", "secondsDownloading",
    "secondsSeeding", "uploadRatio", "activityDate", "eta", "trackerStats",
    "trackers", "doneDate",
]


async def _fetch_raw_torrents(
    downloader: Dict[str, Any], dtype: str, *, fetch_trackers: bool = False
) -> List[Dict[str, Any]]:
    """通过 CC 下载器适配器直接读取原始种子数据（含 tracker/trackerStats/content_path 等）。

    返回下载器原生格式的原始行，直接喂给 engine.normalize_torrent（与原版 MoviePilot
    逐字段一致）；transmission 的数字 status 由调用方映射为字符串 state。
    """
    if dtype == "qbittorrent":
        from app.modules.downloads.adapters.qbittorrent import QbittorrentAdapter

        adapter = QbittorrentAdapter(downloader, timeout=20)
        async with adapter.client() as client:
            await adapter.authenticate(client)
            response = await client.get(
                "/api/v2/torrents/info", params={"sort": "added_on", "reverse": "true"}
            )
            response.raise_for_status()
            raw = response.json()
            torrents = [t for t in (raw if isinstance(raw, list) else []) if isinstance(t, dict)]
            if fetch_trackers and torrents:
                sem = asyncio.Semaphore(8)

                async def _attach_trackers(torrent: Dict[str, Any]) -> None:
                    torrent_hash = str(torrent.get("hash") or "").strip()
                    if not torrent_hash:
                        return
                    async with sem:
                        try:
                            tr_resp = await client.get(
                                "/api/v2/torrents/trackers", params={"hash": torrent_hash}
                            )
                            tr_resp.raise_for_status()
                            tr_list = tr_resp.json()
                        except Exception:  # noqa: BLE001
                            return
                    if not isinstance(tr_list, list):
                        return
                    stats: List[Dict[str, Any]] = []
                    for tr in tr_list:
                        if not isinstance(tr, dict):
                            continue
                        url = str(tr.get("url") or "").strip()
                        msg = str(tr.get("msg") or "").strip()
                        if url.startswith("**") and not msg:
                            continue
                        stats.append({"url": url, "message": msg})
                    if stats:
                        torrent["trackerStats"] = stats

                await asyncio.gather(*(_attach_trackers(t) for t in torrents))
            return torrents

    from app.modules.downloads.adapters.transmission import TransmissionAdapter

    adapter = TransmissionAdapter(downloader, timeout=20)
    async with adapter.client() as client:
        data = await adapter.rpc(
            client, {"method": "torrent-get", "arguments": {"fields": _TR_TORRENT_FIELDS}}
        )
        raw = data.get("torrents") or []
        return [t for t in (raw if isinstance(raw, list) else []) if isinstance(t, dict)]


def _tr_state(raw: Dict[str, Any]) -> str:
    """把 Transmission 数字 status 映射为 engine 可识别的字符串 state。"""
    status_value = raw.get("status")
    status = str(status_value if status_value is not None else "").strip()
    return _TASK_STATE_MAP.get(status, "other")


async def _list_all_tasks(sdk: Any, downloader_id: str) -> List[Dict[str, Any]]:
    tasks: List[Dict[str, Any]] = []
    offset = 0
    while offset < INVENTORY_MAX:
        page = await sdk.inventory(
            downloader_id,
            offset=offset,
            limit=INVENTORY_PAGE,
            completed_only=False,
        )
        items = page.get("items") or []
        tasks.extend(item for item in items if isinstance(item, dict))
        total = int(page.get("total") or 0)
        offset += len(items)
        if not items or offset >= total or len(items) < INVENTORY_PAGE:
            break
    return tasks


def _index_add_record(
    hashes: Set[str],
    exact_srcs: Set[str],
    ancestor_dirs: Set[str],
    raw_src: Any,
    raw_hash: Any = None,
) -> None:
    norm_hash = str(raw_hash or "").strip().lower()
    if norm_hash:
        hashes.add(norm_hash)
    norm_src = _normalize_path(raw_src)
    if norm_src and norm_src != "/":
        exact_srcs.add(norm_src)
        parent = PurePosixPath(norm_src).parent.as_posix()
        while parent and parent not in {"/", "."}:
            if parent in ancestor_dirs:
                break
            ancestor_dirs.add(parent)
            parent = PurePosixPath(parent).parent.as_posix()


def _ingest_organizer_items(
    items: Any,
    hashes: Set[str],
    exact_srcs: Set[str],
    ancestor_dirs: Set[str],
) -> None:
    rows = items.get("items") if isinstance(items, dict) else items
    if not isinstance(rows, (list, tuple)):
        return
    for item in rows:
        if isinstance(item, dict):
            status = str(item.get("status") or "success").strip().lower()
            if status and status != "success":
                continue
            src = item.get("source") or item.get("src") or item.get("source_path")
            info_hash = item.get("info_hash") or item.get("torrent_hash") or item.get("hash")
            _index_add_record(hashes, exact_srcs, ancestor_dirs, src, info_hash)
        else:
            status = str(getattr(item, "status", "success") or "success").strip().lower()
            if status and status != "success":
                continue
            src = getattr(item, "source", None) or getattr(item, "src", None)
            info_hash = (
                getattr(item, "info_hash", None)
                or getattr(item, "torrent_hash", None)
                or getattr(item, "hash", None)
            )
            _index_add_record(hashes, exact_srcs, ancestor_dirs, src, info_hash)


def _load_transferred_index(context: PluginContext) -> Tuple[Set[str], Set[str], Set[str]]:
    """从 CineCircuit 整理历史读取成功记录的源路径与 info_hash，构建精确路径与祖先目录索引。"""
    hashes: Set[str] = set()
    exact_srcs: Set[str] = set()
    ancestor_dirs: Set[str] = set()
    try:
        from sqlalchemy import select

        from app.modules.config.service import ConfigService
        from app.persistence.organizer_models import OrganizerHistory

        service = ConfigService()
        has_info_hash = hasattr(OrganizerHistory, "info_hash")
        with service.session_factory() as session:
            if has_info_hash:
                rows = session.execute(
                    select(OrganizerHistory.source, OrganizerHistory.info_hash).where(
                        OrganizerHistory.status == "success",
                    )
                ).all()
                for raw_src, raw_hash in rows:
                    _index_add_record(hashes, exact_srcs, ancestor_dirs, raw_src, raw_hash)
            else:
                rows = session.execute(
                    select(OrganizerHistory.source).where(
                        OrganizerHistory.status == "success",
                        OrganizerHistory.source != "",
                    )
                ).all()
                for (raw_src,) in rows:
                    _index_add_record(hashes, exact_srcs, ancestor_dirs, raw_src)
    except Exception as error:  # noqa: BLE001
        context.logger.warning("读取整理历史失败：%s", error)
    return hashes, exact_srcs, ancestor_dirs


async def _load_transferred_index_async(
    context: PluginContext,
) -> Tuple[Set[str], Set[str], Set[str]]:
    hashes, exact_srcs, ancestor_dirs = _load_transferred_index(context)
    organizer = getattr(context, "organizer", None)
    history_fn = getattr(organizer, "history", None)
    if callable(history_fn):
        try:
            try:
                res = history_fn(status="success", limit=5000)
            except TypeError:
                res = history_fn()
            if inspect.isawaitable(res):
                res = await res
            _ingest_organizer_items(res, hashes, exact_srcs, ancestor_dirs)
        except Exception as error:  # noqa: BLE001
            context.logger.warning("通过 organizer.history 读取整理历史失败：%s", error)
    return hashes, exact_srcs, ancestor_dirs


def _all_media_files_transferred(content_dir: str, exact_srcs: Set[str]) -> bool:
    """检查本地多文件目录内的所有视频/媒体文件是否均已出现在整理历史 exact_srcs 中。"""
    try:
        if not os.path.isdir(content_dir):
            return True
        media_files: List[str] = []
        for root, _, files in os.walk(content_dir):
            for fname in files:
                if Path(fname).suffix.lower() in _VIDEO_EXTENSIONS:
                    media_files.append(_normalize_path(os.path.join(root, fname)))
        if not media_files:
            return True
        return all(path in exact_srcs for path in media_files)
    except OSError:
        return False


def _match_transferred_index(
    torrent_hash: str,
    content_path: str,
    index: Tuple[Set[str], Set[str], Set[str]],
    excluded_save_dirs: Optional[Set[str]] = None,
) -> bool:
    hashes, exact_srcs, ancestor_dirs = index
    norm_hash = str(torrent_hash or "").strip().lower()
    if norm_hash and norm_hash in hashes:
        return True
    norm_content = _normalize_path(content_path)
    if norm_content and norm_content != "/":
        if norm_content in exact_srcs:
            return True
        if norm_content in ancestor_dirs and (
            not excluded_save_dirs or norm_content not in excluded_save_dirs
        ):
            return _all_media_files_transferred(norm_content, exact_srcs)
    return False


def _disk_spaces(save_paths: List[str]) -> Dict[str, Tuple[int, float, float]]:
    """按实际文件系统记录水位，无法确认归属的目录不参与应急清理。"""
    spaces = {}
    devices = {}
    for path in dict.fromkeys(save_paths):
        if not os.path.isabs(path):
            continue
        try:
            device = os.stat(path).st_dev
            if device not in devices:
                usage = shutil.disk_usage(path)
                devices[device] = (device, float(usage.free), float(usage.total))
            spaces[path] = devices[device]
        except (OSError, ValueError):
            continue
    return spaces


class SeedCleanerPlugin(PluginBase):
    """按多维规则、正则表达式和磁盘水位安全管理下载器保种与删种。"""

    manifest = manifest
    disabled_read_actions = ("config", "templates", "history")

    def __init__(self) -> None:
        self._collection_lock = asyncio.Lock()
    api_action_timeouts = {
        "config": 20,
        "overview": 60,
        "templates": 20,
        "templates_import": 20,
        "regex_test": 15,
        "dry_run": 180,
        "run": 300,
        "history": 20,
    }

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    # ------------------------------------------------------------------ 采集
    async def _collect_snapshots(
        self,
        context: PluginContext,
        check_transferred: bool = True,
        include_trackers: bool = True,
    ) -> Tuple[Dict[str, Dict[str, Any]], Dict[str, Any], List[str]]:
        # 清理任务与页面概览共用同一份下载器采集状态（_prepare_downloaders 会在实例字典上挂
        # transfer_checker 等临时属性），串行化避免并发执行时互相覆盖或读到半初始化状态。
        async with self._collection_lock:
            return await self._collect_snapshots_locked(
                context,
                check_transferred=check_transferred,
                include_trackers=include_trackers,
            )

    async def _collect_snapshots_locked(
        self,
        context: PluginContext,
        check_transferred: bool = True,
        include_trackers: bool = True,
    ) -> Tuple[Dict[str, Dict[str, Any]], Dict[str, Any], List[str]]:
        config = _effective_config(context)
        snapshots: Dict[str, Dict[str, Any]] = {}
        instances: Dict[str, Any] = {}
        errors: List[str] = []
        engine = CleanEngine(config)
        now = time.time()
        active_save_dirs: Set[str] = set()

        downloaders = _active_downloaders()
        if not downloaders:
            return {}, {}, ["未找到已启用的 qBittorrent / Transmission 下载器"]

        index: Tuple[Set[str], Set[str], Set[str]] = (set(), set(), set())
        if check_transferred:
            index = await _load_transferred_index_async(context)

        need_qb_trackers = include_trackers and any(
            bool(rule.get("enabled", True))
            and bool(str(rule.get("tracker_msg_regex") or "").strip())
            for rule in (config.get("rules") or [])
            if isinstance(rule, dict)
        )

        # 先通过适配器读取原始数据，构建入库校验所需的 save 目录集合
        fetched: List[Tuple[str, str, str, List[Dict[str, Any]], bool]] = []
        for item in downloaders:
            name = str(item.get("name") or item.get("uid") or "").strip()
            dtype = str(item.get("type") or "").strip().lower()
            downloader_id = str(item.get("uid") or "").strip()
            if not downloader_id or sum(row.get("name") == name for row in downloaders) > 1:
                errors.append(f"下载器 {name} 缺少标识或名称重复，已跳过")
                continue
            try:
                raw_tasks = await _fetch_raw_torrents(
                    item, dtype, fetch_trackers=need_qb_trackers
                )
            except Exception as error:  # noqa: BLE001
                # 适配器直采失败，降级到 sdk.inventory
                try:
                    sdk = context.sdk.require("torrents", min_version=1)
                    tasks = await _list_all_tasks(sdk, downloader_id)
                    if check_transferred:
                        for task in tasks:
                            norm_save = _normalize_path(task.get("save_path") or "")
                            if norm_save and norm_save != "/":
                                active_save_dirs.add(norm_save)
                    fetched.append((downloader_id, name, dtype, tasks, True))
                except Exception as sdk_error:  # noqa: BLE001
                    errors.append(f"下载器 {name} 采集失败：{sdk_error}")
                    context.logger.error(
                        "保种管家采集下载器 %s 失败：%s（直采错误：%s）", name, sdk_error, error
                    )
                continue
            if check_transferred:
                for raw in raw_tasks:
                    norm_save = _normalize_path(
                        _value(raw, "save_path", "downloadDir", "download_dir", default="")
                    )
                    if norm_save and norm_save != "/":
                        active_save_dirs.add(norm_save)
            fetched.append((downloader_id, name, dtype, raw_tasks, False))

        transfer_checker = (
            (
                lambda torrent_hash, content_path: _match_transferred_index(
                    torrent_hash, content_path, index, active_save_dirs
                )
            )
            if check_transferred
            else None
        )

        for downloader_id, name, dtype, tasks, via_sdk in fetched:
            try:
                if via_sdk:
                    torrents = [
                        engine.normalize_torrent(
                            _task_to_raw(task, dtype, now), name, transfer_checker
                        )
                        for task in tasks
                    ]
                    speeds = {
                        "download_speed": sum(
                            float(t.get("download_speed") or 0) for t in tasks
                        ),
                        "upload_speed": sum(float(t.get("upload_speed") or 0) for t in tasks),
                    }
                    added_on_map = {
                        str(t.get("hash") or "").lower(): int(t.get("added_on") or 0)
                        for t in tasks
                    }
                else:
                    # 1:1 原始数据路径：直接喂给 engine.normalize_torrent
                    def _prepare(raw: Dict[str, Any], kind: str = dtype) -> Dict[str, Any]:
                        prepared = dict(raw)
                        if kind == "transmission":
                            prepared["state"] = _tr_state(raw)
                        return prepared

                    torrents = [
                        engine.normalize_torrent(_prepare(raw), name, transfer_checker, now)
                        for raw in tasks
                    ]
                    speeds = {
                        "download_speed": sum(
                            float(_value(t, "dlspeed", "rateDownload", "rate_download", default=0))
                            for t in tasks
                        ),
                        "upload_speed": sum(
                            float(_value(t, "upspeed", "rateUpload", "rate_upload", default=0))
                            for t in tasks
                        ),
                    }
                    added_on_map = {
                        str(_value(t, "hash", "hashString", default="")).lower(): int(
                            _value(t, "added_on", "addedDate", default=0)
                        )
                        for t in tasks
                    }
                spaces = await asyncio.to_thread(_disk_spaces, [t.save_path for t in torrents])
                _, free_space, total_space = min(
                    spaces.values(), key=lambda row: row[1], default=(None, None, None)
                )
                snapshots[name] = {
                    "disk_spaces": spaces,
                    "torrents": torrents,
                    "free_space": free_space,
                    "total_space": total_space,
                    "type": dtype,
                    "download_speed": speeds["download_speed"],
                    "upload_speed": speeds["upload_speed"],
                }
                instances[name] = {
                    "id": downloader_id,
                    "type": dtype,
                    "added_on": added_on_map,
                }
            except Exception as error:  # noqa: BLE001
                errors.append(f"下载器 {name} 采集失败：{error}")
                context.logger.error("保种管家采集下载器 %s 失败：%s", name, error)
        return snapshots, instances, errors

    @staticmethod
    def _overview_items(snapshots: Dict[str, Dict[str, Any]], threshold_gb: float) -> List[Dict[str, Any]]:
        items: List[Dict[str, Any]] = []
        for name, snapshot in snapshots.items():
            torrents = snapshot.get("torrents", [])
            free_space = snapshot.get("free_space")
            total_space = snapshot.get("total_space")
            items.append(
                {
                    "name": name,
                    "type": snapshot.get("type"),
                    "torrent_count": len(torrents),
                    "seeding_count": sum(
                        torrent.state in {"seeding", "stalled", "paused"} for torrent in torrents
                    ),
                    "total_size": sum(torrent.size for torrent in torrents),
                    "total_size_gb": round(sum(torrent.size for torrent in torrents) / GIB, 2),
                    "free_space": free_space,
                    "free_space_gb": round(free_space / GIB, 2) if free_space is not None else None,
                    "total_space": total_space,
                    "total_space_gb": round(total_space / GIB, 2) if total_space is not None else None,
                    "download_speed": snapshot.get("download_speed", 0),
                    "upload_speed": snapshot.get("upload_speed", 0),
                    "low_space": bool(
                        free_space is not None and free_space < float(threshold_gb or 0) * GIB
                    ),
                }
            )
        return items

    # ---------------------------------------------------------------- 执行
    async def _delete_one(
        self,
        context: PluginContext,
        instances: Dict[str, Any],
        downloader: str,
        torrent_hash: str,
        delete_files: bool,
    ) -> bool:
        sdk = context.sdk.require("torrents", min_version=1)
        instance = instances.get(downloader)
        if not instance:
            return False
        downloader_id = instance["id"]
        added_on = int((instance.get("added_on") or {}).get(torrent_hash.lower()) or 0)
        if not downloader_id or not torrent_hash or added_on <= 0:
            raise ValueError("任务缺少标识或有效添加时间，无法安全移除")
        if delete_files:
            # delete 不接受 added_on，删除文件前先确认仍是采集时的同一任务。
            detail = await sdk.inspect(downloader_id, torrent_hash, added_on=added_on, include_files=False)
            if not isinstance(detail, dict) or not detail or detail.get("status") in ("missing", "failed", "error"):
                raise ValueError("无法确认原任务仍存在，跳过文件删除")
            if (detail.get("success") is False or int(detail.get("added_on", added_on)) != added_on
                    or str(detail.get("hash", torrent_hash)).lower() != torrent_hash.lower()):
                raise ValueError("下载任务信息已变化，跳过文件删除")
            result = await context.downloads.delete(downloader_id, torrent_hash, delete_files=True)
        else:
            result = await sdk.operate(downloader_id, torrent_hash, "remove", added_on=added_on)
        if result is False or (isinstance(result, dict) and (
            result.get("success") is False or result.get("status") in ("missing", "failed", "error")
        )):
            raise ValueError("下载器未确认移除任务")
        return True

    async def _run_cleanup(self, context: PluginContext, dry_run: bool) -> Dict[str, Any]:
        if not _RUN_LOCK.acquire(blocking=False):
            return {
                "success": False,
                "dry_run": dry_run,
                "message": "已有一次清理任务正在执行",
                "candidates": [],
                "deleted": [],
                "failed": [],
                "errors": [],
            }
        try:
            config = _effective_config(context)
            snapshots, instances, collection_errors = await self._collect_snapshots(context)
            engine = CleanEngine(config)
            plan = engine.plan(snapshots)
            plan.errors = collection_errors + plan.errors
            if any("非法正则" in error for error in plan.errors):
                result = plan.to_dict()
                result.update(
                    {
                        "success": False,
                        "dry_run": dry_run,
                        "deleted": [],
                        "failed": [],
                        "message": "存在非法正则，已停止本次清理",
                    }
                )
                return result

            result = plan.to_dict()
            result.update({"dry_run": dry_run, "deleted": [], "failed": []})
            if not dry_run:
                for candidate in plan.candidates:
                    item = candidate.to_dict()
                    try:
                        success = bool(
                            await self._delete_one(
                                context,
                                instances,
                                candidate.torrent.downloader,
                                candidate.hash,
                                candidate.delete_files,
                            )
                        )
                    except Exception as error:  # noqa: BLE001
                        success = False
                        item["error"] = str(error)
                    if success:
                        result["deleted"].append(item)
                    else:
                        result["failed"].append(item)
            result["success"] = not result["failed"] and not plan.errors
            result["message"] = (
                f"干跑预览：命中 {len(result['candidates'])} 个种子"
                if dry_run
                else f"清理完成：成功 {len(result['deleted'])}，失败 {len(result['failed'])}"
            )
            if not dry_run and (result["deleted"] or result["failed"]):
                self._record_history(context, result)
            if not dry_run and result["deleted"] and config.get("notify", True):
                await self._notify_result(context, result)
            return result
        except Exception as error:  # noqa: BLE001
            context.logger.error("保种删种管家巡检失败：%s", error)
            return {
                "success": False,
                "dry_run": dry_run,
                "message": f"巡检失败：{error}",
                "candidates": [],
                "deleted": [],
                "failed": [],
                "errors": [str(error)],
            }
        finally:
            _RUN_LOCK.release()

    def _record_history(self, context: PluginContext, result: Dict[str, Any]) -> None:
        try:
            store = _state_store(context)
            current = store.get("history") or []
            if not isinstance(current, list):
                current = []
            timestamp = _now_text()
            entries: List[Dict[str, Any]] = []
            for status, key in (("success", "deleted"), ("failed", "failed")):
                for item in result.get(key, []):
                    entries.append({"time": timestamp, "status": status, **item})
            store.set("history", (entries + current)[:HISTORY_LIMIT])
        except Exception as error:  # noqa: BLE001
            context.logger.warning("保存清理历史失败：%s", error)

    async def _notify_result(self, context: PluginContext, result: Dict[str, Any]) -> None:
        deleted = result.get("deleted", [])
        size_gb = sum(float(item.get("size") or 0) for item in deleted if item.get("delete_files")) / GIB
        rule_summary: Dict[str, int] = {}
        for item in deleted:
            name = str(item.get("rule_name") or "未知规则")
            rule_summary[name] = rule_summary.get(name, 0) + 1
        rules_text = "；".join(f"{name} {count} 项" for name, count in rule_summary.items())
        text = (
            f"成功清理 {len(deleted)} 个种子，释放约 {size_gb:.2f}GB；"
            f"失败 {len(result.get('failed', []))} 个。\n{rules_text}"
        )
        try:
            gateway = getattr(context, "notifications", None)
            if gateway is not None and hasattr(gateway, "enabled"):
                try:
                    gateway.enabled = True
                except (AttributeError, TypeError):
                    pass
            result = await context.notifications.send("保种删种管家清理报告", text)
            if isinstance(result, dict) and result.get("skipped"):
                context.logger.warning(
                    "保种删种管家通知未发送：%s", result.get("reason") or "skipped"
                )
        except Exception as error:  # noqa: BLE001
            context.logger.warning("发送清理通知失败：%s", error)

    # ------------------------------------------------------------------ 运行
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        trigger = str(getattr(context, "trigger", "manual") or "manual")
        config = _effective_config(context)
        if trigger == "scheduled" and not config.get("enabled", False):
            return {"status": "skipped", "reason": "disabled"}
        result = await self._run_cleanup(context, dry_run=False)
        return {
            "status": "completed" if result.get("success") else "failed",
            "trigger": trigger,
            "dry_run": False,
            "candidates": len(result.get("candidates", [])),
            "deleted": len(result.get("deleted", [])),
            "failed": len(result.get("failed", [])),
            "errors": result.get("errors", []),
        }

    # ------------------------------------------------------------------- API
    async def handle_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> Dict[str, Any]:
        action = str(request.action or "").strip().lower()
        method = str(request.method or "GET").upper()
        payload = request.payload if isinstance(request.payload, dict) else {}

        if action == "config" and method == "GET":
            return {"success": True, "message": "", "data": _config_payload(_effective_config(context))}
        if action == "config" and method == "POST":
            config = _normalize_config(payload)
            try:
                _save_override(context, config)
            except Exception as error:  # noqa: BLE001
                return {"success": False, "message": f"保存配置失败：{error}", "data": None}
            return {"success": True, "message": "保种管家配置已保存", "data": _config_payload(config)}

        if action == "overview" and method == "GET":
            config = _effective_config(context)
            snapshots, _, errors = await self._collect_snapshots(
                context, check_transferred=False, include_trackers=False
            )
            threshold = float((config.get("disk_guard") or {}).get("free_space_threshold_gb") or 0)
            return {
                "success": True,
                "message": "",
                "data": {
                    "downloaders": self._overview_items(snapshots, threshold),
                    "errors": errors,
                },
            }

        if action == "templates" and method == "GET":
            return {"success": True, "message": "", "data": copy.deepcopy(PRESET_TEMPLATES)}

        if action == "templates_import" and method == "POST":
            requested = payload.get("ids") or ([payload.get("id")] if payload.get("id") else [])
            requested_ids = {str(item) for item in requested}
            if not requested_ids:
                return {"success": False, "message": "请选择要导入的规则模板", "data": None}
            config = _effective_config(context)
            rules = list(config.get("rules") or [])
            existing_ids = {str(rule.get("id")) for rule in rules}
            imported: List[str] = []
            for template in PRESET_TEMPLATES:
                if template["id"] not in requested_ids:
                    continue
                rule = copy.deepcopy(template["rule"])
                if rule["id"] in existing_ids:
                    continue
                rules.append(rule)
                existing_ids.add(rule["id"])
                imported.append(template["name"])
            if not imported:
                return {"success": False, "message": "所选模板不存在或已导入", "data": _config_payload(config)}
            config["rules"] = rules
            config = _normalize_config(config)
            try:
                _save_override(context, config)
            except Exception as error:  # noqa: BLE001
                return {"success": False, "message": f"保存配置失败：{error}", "data": None}
            return {
                "success": True,
                "message": f"已导入：{'、'.join(imported)}",
                "data": _config_payload(config),
            }

        if action == "regex_test" and method == "POST":
            return self._regex_test(payload)

        if action == "dry_run" and method == "POST":
            result = await self._run_cleanup(context, dry_run=True)
            return {
                "success": bool(result.get("success", False)),
                "message": result.get("message", ""),
                "data": result,
            }

        if action == "run" and method == "POST":
            result = await self._run_cleanup(context, dry_run=False)
            return {
                "success": bool(result.get("success", False)),
                "message": result.get("message", ""),
                "data": result,
            }

        if action == "history" and method == "GET":
            try:
                history = _state_store(context).get("history") or []
            except Exception:  # noqa: BLE001
                history = []
            return {"success": True, "message": "", "data": history if isinstance(history, list) else []}

        if action == "history" and method == "DELETE":
            try:
                _state_store(context).set("history", [])
            except Exception as error:  # noqa: BLE001
                return {"success": False, "message": f"清空失败：{error}", "data": []}
            return {"success": True, "message": "清理历史已清空", "data": []}

        raise KeyError(f"未知操作：{action}")

    @staticmethod
    def _regex_test(payload: Dict[str, Any]) -> Dict[str, Any]:
        pattern = str(payload.get("pattern") or "")
        text = str(payload.get("text") or "")
        if not pattern:
            return {"success": False, "message": "请输入正则表达式", "data": None}
        if len(pattern) > MAX_REGEX_PATTERN_LENGTH:
            msg = f"正则表达式长度不能超过 {MAX_REGEX_PATTERN_LENGTH} 个字符"
            return {"success": False, "message": msg, "data": {"valid": False, "matched": False, "error": msg}}
        if len(text) > MAX_REGEX_TEXT_LENGTH:
            msg = f"测试样本文本长度不能超过 {MAX_REGEX_TEXT_LENGTH} 个字符"
            return {"success": False, "message": msg, "data": {"valid": False, "matched": False, "error": msg}}
        try:
            compiled = re.compile(pattern, re.IGNORECASE)
            match = compiled.search(text)
        except re.error as error:
            friendly = f"正则表达式语法错误：{error}"
            return {
                "success": True,
                "message": friendly,
                "data": {"valid": False, "matched": False, "error": friendly},
            }
        return {
            "success": True,
            "message": "",
            "data": {
                "valid": True,
                "matched": bool(match),
                "match": match.group(0) if match else "",
                "groups": list(match.groups()) if match else [],
                "error": "",
            },
        }
