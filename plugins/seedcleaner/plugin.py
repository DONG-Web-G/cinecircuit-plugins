"""CineCircuit 保种删种管家（移植自 4Nest/MoviePilot-Plugins seedcleaner v1.1.4）。"""

from __future__ import annotations

import copy
import json
import re
import shutil
import threading
import time
from datetime import datetime
from pathlib import PurePosixPath
from typing import Any, Callable, Dict, List, Optional, Set, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .engine import CleanEngine, CleanRule, GIB, _normalize_path, _string_list, _value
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
    errors = _required_field_errors(context.config)
    try:
        enabled = bool(_effective_config(context).get("enabled", False))
    except Exception:
        enabled = bool((context.config or {}).get("enabled", False))
    if not enabled:
        errors.append("请先在插件配置中开启「启用定时巡检」")
    return errors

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


def _effective_config(context: PluginContext) -> Dict[str, Any]:
    config = dict(context.config or {})
    override = _load_override(context)
    # 配置页显式填写的字段优先于页面内保存的覆盖配置
    merged: Dict[str, Any] = {}
    for key, value in override.items():
        if key == "rules" and isinstance(value, list) and value:
            merged["rules"] = value
        elif key == "disk_guard" and isinstance(value, dict) and value:
            merged["disk_guard"] = value
        elif key in {"enabled", "cron", "protect_tags", "global_exclude_regex", "only_completed"}:
            merged[key] = value
        elif key == "notify":
            merged["notify"] = value
    for key, value in config.items():
        if key == "rules":
            parsed = _parse_json_field(value, list)
            if parsed is not None:
                merged["rules"] = parsed
        elif key == "disk_guard":
            parsed = _parse_json_field(value, dict)
            if parsed is not None:
                merged["disk_guard"] = parsed
        elif key == "notification_enabled":
            merged["notify"] = value
        elif key in {"enabled", "cron", "protect_tags", "global_exclude_regex", "only_completed", "notify"}:
            if value is not None and value != "":
                merged[key] = value
    return _normalize_config(merged)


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
        "state": _task_state(task, downloader_type),
        "category": str(task.get("category") or ""),
        "tags": task.get("tags") or "",
        "tracker": "",
        "tracker_msg": "",
        "error": True if errored else None,
        "errorString": "下载器报告任务错误" if errored else "",
        "content_path": "",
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


async def _fetch_raw_torrents(downloader: Dict[str, Any], dtype: str) -> List[Dict[str, Any]]:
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
            return [t for t in (raw if isinstance(raw, list) else []) if isinstance(t, dict)]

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


def _load_transferred_index(context: PluginContext) -> Tuple[Set[str], Set[str], Set[str]]:
    """从 CineCircuit 整理历史读取成功记录的源路径，构建精确路径与祖先目录索引。"""
    hashes: Set[str] = set()
    exact_srcs: Set[str] = set()
    ancestor_dirs: Set[str] = set()
    try:
        from sqlalchemy import select

        from app.modules.config.service import ConfigService
        from app.persistence.organizer_models import OrganizerHistory

        service = ConfigService()
        with service.session_factory() as session:
            rows = session.execute(
                select(OrganizerHistory.source).where(
                    OrganizerHistory.status == "success",
                    OrganizerHistory.source != "",
                )
            ).all()
        for (raw_src,) in rows:
            norm_src = _normalize_path(raw_src)
            if norm_src and norm_src != "/":
                exact_srcs.add(norm_src)
                parent = PurePosixPath(norm_src).parent.as_posix()
                while parent and parent not in {"/", "."}:
                    if parent in ancestor_dirs:
                        break
                    ancestor_dirs.add(parent)
                    parent = PurePosixPath(parent).parent.as_posix()
    except Exception as error:  # noqa: BLE001
        context.logger.warning("读取整理历史失败：%s", error)
    return hashes, exact_srcs, ancestor_dirs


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
            return True
    return False


def _disk_space(save_paths: List[str]) -> Tuple[Optional[float], Optional[float]]:
    for path in dict.fromkeys(save_paths):
        if not path:
            continue
        try:
            usage = shutil.disk_usage(path)
        except OSError:
            continue
        return float(usage.free), float(usage.total)
    return None, None


class SeedCleanerPlugin(PluginBase):
    """按多维规则、正则表达式和磁盘水位安全管理下载器保种与删种。"""

    manifest = manifest
    disabled_read_actions = ("config", "overview", "templates", "history")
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
        self, context: PluginContext, check_transferred: bool = True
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
            index = _load_transferred_index(context)

        # 先通过适配器读取原始数据，构建入库校验所需的 save 目录集合
        fetched: List[Tuple[str, str, str, List[Dict[str, Any]], bool]] = []
        for item in downloaders:
            name = str(item.get("name") or item.get("uid") or "").strip()
            dtype = str(item.get("type") or "").strip().lower()
            downloader_id = str(item.get("uid") or "").strip()
            try:
                raw_tasks = await _fetch_raw_torrents(item, dtype)
            except Exception as error:  # noqa: BLE001
                # 适配器直采失败，降级到 sdk.inventory
                try:
                    sdk = context.sdk.require("torrents", min_version=1)
                    tasks = await _list_all_tasks(sdk, downloader_id)
                    fetched.append((downloader_id, name, dtype, tasks, True))
                except Exception as sdk_error:  # noqa: BLE001
                    errors.append(f"下载器 {name} 采集失败：{sdk_error}")
                    context.logger.error("保种管家采集下载器 %s 失败：%s", name, sdk_error)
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
                    def _prepare(raw: Dict[str, Any]) -> Dict[str, Any]:
                        prepared = dict(raw)
                        if dtype == "transmission":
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
                free_space, total_space = _disk_space(
                    [torrent.save_path for torrent in torrents]
                )
                snapshots[name] = {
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
        if delete_files:
            await context.downloads.delete(downloader_id, torrent_hash, delete_files=True)
            return True
        added_on = int((instance.get("added_on") or {}).get(torrent_hash.lower()) or 0)
        if not added_on:
            raise ValueError("任务缺少添加时间，无法安全移除")
        await sdk.operate(downloader_id, torrent_hash, "remove", added_on=added_on)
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
            result["success"] = True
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
        size_gb = sum(float(item.get("size") or 0) for item in deleted) / GIB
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
                gateway.enabled = True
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
                _state_store(context).set("config_override", config)
            except Exception as error:  # noqa: BLE001
                return {"success": False, "message": f"保存配置失败：{error}", "data": None}
            return {"success": True, "message": "保种管家配置已保存", "data": _config_payload(config)}

        if action == "overview" and method == "GET":
            config = _effective_config(context)
            snapshots, _, errors = await self._collect_snapshots(context, check_transferred=False)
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
                _state_store(context).set("config_override", config)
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
