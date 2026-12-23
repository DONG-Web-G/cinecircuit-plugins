from __future__ import annotations

import os
import time
from typing import Any

from app.modules.plugins.contracts import PluginBase, PluginContext, PluginEvent
from app.modules.plugins.permissions import PluginPermission as P

from .manifest import manifest


def _config(context: PluginContext) -> dict[str, Any]:
    value = getattr(context, "config", None)
    return value if isinstance(value, dict) else {}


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
    config = _config(context)
    errors = _required_field_errors(config)
    if not bool(config.get("enabled", False)):
        errors.append("请先在插件配置中开启「启用上传后联动清理」")
    if not _downloader_ids(config):
        errors.append("请选择「qBittorrent 下载器」")
    if _split_values(config.get("scan_roots")):
        _, _, roots = _settings(config)
        if not roots:
            errors.append("「清理范围目录」需填写至少一个绝对路径（以 / 开头）")
    return errors

NAMESPACE = "qb-upload-cleanup"
HISTORY_LIMIT = 50
INVENTORY_PAGE = 200
INVENTORY_MAX = 5000


def _now_text() -> str:
    return time.strftime("%Y-%m-%d %H:%M:%S")


def _norm_path(value: Any) -> str:
    text = str(value or "").strip()
    if not text:
        return ""
    return os.path.normpath(text)


def _split_values(value: Any) -> list[str]:
    if isinstance(value, (list, tuple, set)):
        raw = [str(item) for item in value]
    else:
        raw = [str(value or "")]
    result: list[str] = []
    for item in raw:
        normalized = item.replace("，", ",").replace("\r", "\n").replace("\n", ",")
        for part in normalized.split(","):
            cleaned = part.strip()
            if cleaned and cleaned not in result:
                result.append(cleaned)
    return result


def _task_tags(task: dict[str, Any]) -> set[str]:
    raw = task.get("tags")
    if isinstance(raw, (list, tuple, set)):
        values = [str(item) for item in raw]
    else:
        values = str(raw or "").replace("，", ",").split(",")
    return {value.strip().casefold() for value in values if value.strip()}


def _settings(config: dict[str, Any]) -> tuple[set[str], set[str], list[str] | None]:
    required = {item.casefold() for item in _split_values(config.get("required_tags"))}
    excluded = {item.casefold() for item in _split_values(config.get("exclude_tags"))}
    raw_roots = _split_values(config.get("scan_roots"))
    if not raw_roots:
        return required, excluded, None
    roots = [
        path
        for path in (_norm_path(item) for item in raw_roots)
        if path.startswith("/")
    ]
    return required, excluded, roots


def _downloader_ids(config: dict[str, Any]) -> list[str]:
    raw = config.get("downloader_id")
    if raw in (None, "", []):
        raw = config.get("downloader_ids")
    return _split_values(raw)


def _tag_allowed(
    task: dict[str, Any], required: set[str], excluded: set[str]
) -> bool:
    tags = _task_tags(task)
    if required and not required.issubset(tags):
        return False
    if excluded and tags & excluded:
        return False
    return True


def _under_any(path: str, roots: list[str] | None) -> bool:
    if roots is None:
        return True
    if not roots:
        return False
    for root in roots:
        if path == root or path.startswith(root.rstrip("/") + "/"):
            return True
    return False


def _is_completed(task: dict[str, Any]) -> bool:
    try:
        progress = float(task.get("progress") or 0)
        amount_left = int(task.get("amount_left") or 0)
    except (TypeError, ValueError):
        return False
    return progress >= 100.0 and amount_left == 0


def _local_path(save_path: str, relative: str) -> str:
    return _norm_path(os.path.join(save_path, str(relative or "").lstrip("/")))


async def _downloader_names(context: PluginContext) -> dict[str, str]:
    try:
        payload = await context.downloads.configurations()
    except Exception:  # noqa: BLE001
        return {}
    names: dict[str, str] = {}
    for item in payload.get("items") or []:
        if isinstance(item, dict) and item.get("id"):
            names[str(item["id"])] = str(item.get("name") or item["id"])
    return names


async def _list_tasks(sdk: Any, downloader_id: str) -> list[dict[str, Any]]:
    tasks: list[dict[str, Any]] = []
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


async def _inspect_files(
    sdk: Any, downloader_id: str, task: dict[str, Any]
) -> list[str] | None:
    try:
        detail = await sdk.inspect(
            downloader_id,
            str(task.get("hash") or ""),
            added_on=int(task.get("added_on") or 0),
            include_files=True,
        )
    except Exception:  # noqa: BLE001
        return None
    if not isinstance(detail, dict):
        return None
    files = detail.get("files")
    if not isinstance(files, list):
        return []
    return [
        str(item["name"])
        for item in files
        if isinstance(item, dict) and item.get("name")
    ]


def _candidate(
    task: dict[str, Any],
    *,
    downloader_id: str,
    downloader_name: str,
    save_path: str,
    files_total: int,
    files_missing: int,
    source: str = "",
) -> dict[str, Any]:
    return {
        "hash": str(task.get("hash") or ""),
        "name": str(task.get("name") or ""),
        "downloader_id": downloader_id,
        "downloader_name": downloader_name or downloader_id,
        "save_path": save_path,
        "state": str(task.get("state") or ""),
        "size": int(task.get("size") or 0),
        "tags": str(task.get("tags") or ""),
        "category": str(task.get("category") or ""),
        "added_on": int(task.get("added_on") or 0),
        "files_total": files_total,
        "files_missing": files_missing,
        "source": source,
    }


async def _record_state(
    context: PluginContext,
    records: list[dict[str, Any]],
    summary: dict[str, Any],
) -> None:
    try:
        store = context.state.scoped(NAMESPACE)
    except Exception:  # noqa: BLE001
        return
    if records:
        history = store.get("history") or []
        if not isinstance(history, list):
            history = []
        store.set("history", (records + history)[:HISTORY_LIMIT])
    stats = store.get("stats") or {}
    if not isinstance(stats, dict):
        stats = {}
    day = time.strftime("%Y-%m-%d")
    if str(stats.get("day") or "") != day:
        stats["day"] = day
        stats["day_count"] = 0
    removed = sum(1 for item in records if item.get("status") == "removed")
    failed = sum(1 for item in records if item.get("status") == "failed")
    dry_run = sum(1 for item in records if item.get("status") == "dry_run")
    stats["removed"] = int(stats.get("removed") or 0) + removed
    stats["failed"] = int(stats.get("failed") or 0) + failed
    stats["dry_run"] = int(stats.get("dry_run") or 0) + dry_run
    stats["total"] = int(stats.get("total") or 0) + removed + failed + dry_run
    stats["day_count"] = int(stats.get("day_count") or 0) + removed
    if summary.get("trigger") == "event":
        stats["events"] = int(stats.get("events") or 0) + 1
    store.set("stats", stats)
    store.set("last_run", summary)


class QbUploadCleanupPlugin(PluginBase):
    """Remove qBittorrent tasks after local source files are deleted by 115 upload."""

    manifest = manifest
    disabled_read_actions = ("page",)
    api_action_timeouts = {"page": 20, "scan": 60, "cleanup": 60, "clear_history": 15}

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    async def run(self, context: PluginContext) -> dict[str, Any]:
        trigger = str(getattr(context, "trigger", "manual") or "manual")
        if trigger != "manual" and not bool(_config(context).get("enabled", False)):
            return {"status": "skipped", "reason": "disabled"}
        candidates, scanned, downloader_ids, names = await self._collect_candidates(context)
        summary = await self._execute(
            context,
            candidates,
            scanned=scanned,
            downloader_ids=downloader_ids,
            names=names,
            trigger=trigger,
            dry_run=bool(_config(context).get("dry_run", False)),
        )
        return summary

    async def on_event(self, event: PluginEvent, context: PluginContext) -> dict[str, Any]:
        if event.type != "organizer.completed":
            return {"status": "skipped", "reason": "unsupported_event"}
        data = event.data if isinstance(event.data, dict) else {}
        kind = str(data.get("organizer_kind") or "").strip().lower()
        if kind != "upload":
            return {"status": "skipped", "reason": "unsupported_organizer_kind"}
        if not bool(_config(context).get("enabled", False)):
            return {"status": "skipped", "reason": "disabled"}

        source = _norm_path(data.get("source"))
        if not source or not source.startswith("/"):
            return {"status": "skipped", "reason": "missing_source"}
        required, excluded, roots = _settings(_config(context))
        if roots is not None and not roots:
            context.logger.warning("「清理范围目录」配置无效（无有效绝对路径），已跳过本次清理")
            return {"status": "skipped", "reason": "invalid_scan_roots"}
        if not _under_any(source, roots):
            return {"status": "skipped", "reason": "outside_scan_roots"}
        if os.path.lexists(source):
            return {"status": "skipped", "reason": "source_still_exists"}

        downloader_ids = _downloader_ids(_config(context))
        if not downloader_ids:
            return {"status": "skipped", "reason": "no_downloader"}

        sdk = context.sdk.require("torrents", min_version=1)
        names = await _downloader_names(context)
        candidates: list[dict[str, Any]] = []
        scanned = 0
        for downloader_id in downloader_ids:
            tasks = await _list_tasks(sdk, downloader_id)
            scanned += len(tasks)
            for task in tasks:
                if not _is_completed(task):
                    continue
                save_path = _norm_path(task.get("save_path"))
                if not save_path or not (
                    source == save_path or source.startswith(save_path.rstrip("/") + "/")
                ):
                    continue
                if not _tag_allowed(task, required, excluded):
                    continue
                files = await _inspect_files(sdk, downloader_id, task)
                if files is None:
                    continue
                if files:
                    full_paths = [_local_path(save_path, item) for item in files]
                    source_prefix = source.rstrip("/") + "/"
                    matched = any(p == source or p.startswith(source_prefix) for p in full_paths)
                    files_total = len(full_paths)
                    files_missing = sum(1 for item in full_paths if not os.path.lexists(item))
                    all_missing = files_missing == files_total
                else:
                    task_name = str(task.get("name") or "").strip()
                    if not task_name:
                        continue
                    content = _local_path(save_path, task_name)
                    matched = source == content or source.startswith(content.rstrip("/") + "/")
                    files_total = 1
                    files_missing = 1 if (content and not os.path.lexists(content)) else 0
                    all_missing = files_missing == 1
                if not matched or not all_missing:
                    continue
                candidates.append(
                    _candidate(
                        task,
                        downloader_id=downloader_id,
                        downloader_name=names.get(downloader_id, downloader_id),
                        save_path=save_path,
                        files_total=files_total,
                        files_missing=files_missing,
                        source=source,
                    )
                )

        dry_run = bool(_config(context).get("dry_run", False))
        summary = await self._execute(
            context,
            candidates,
            scanned=scanned,
            downloader_ids=downloader_ids,
            names=names,
            trigger="event",
            dry_run=dry_run,
            event_source=source,
        )
        return summary

    async def handle_api(self, request: Any, context: PluginContext) -> dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        if action == "page" and method == "GET":
            return {"success": True, "data": await self._page_snapshot(context)}
        if action == "scan" and method == "POST":
            candidates, scanned, downloader_ids, names = await self._collect_candidates(context)
            return {
                "success": True,
                "data": {
                    "candidates": candidates,
                    "scanned": scanned,
                    "downloaders": [names.get(item, item) for item in downloader_ids],
                    "time": _now_text(),
                },
            }
        if action == "cleanup" and method == "POST":
            candidates, scanned, downloader_ids, names = await self._collect_candidates(context)
            summary = await self._execute(
                context,
                candidates,
                scanned=scanned,
                downloader_ids=downloader_ids,
                names=names,
                trigger="manual",
                dry_run=bool(_config(context).get("dry_run", False)),
            )
            return {"success": True, "data": summary}
        if action == "clear_history" and method == "POST":
            return {"success": True, "data": self._clear_history(context)}
        raise KeyError("未知的插件接口")

    def _clear_history(self, context: PluginContext) -> dict[str, Any]:
        cleared = 0
        try:
            store = context.state.scoped(NAMESPACE)
            history = store.get("history") or []
            if isinstance(history, list):
                cleared = len(history)
            store.set("history", [])
        except Exception as error:  # noqa: BLE001
            context.logger.warning("清除清理记录失败：%s", error)
            return {"cleared": 0, "time": _now_text()}
        return {"cleared": cleared, "time": _now_text()}

    async def _collect_candidates(
        self, context: PluginContext
    ) -> tuple[list[dict[str, Any]], int, list[str], dict[str, str]]:
        config = _config(context)
        required, excluded, roots = _settings(config)
        if roots is not None and not roots:
            context.logger.warning("「清理范围目录」配置无效（无有效绝对路径），已跳过本次扫描")
            return [], 0, [], {}
        downloader_ids = _downloader_ids(config)
        if not downloader_ids:
            return [], 0, [], {}
        sdk = context.sdk.require("torrents", min_version=1)
        names = await _downloader_names(context)
        candidates: list[dict[str, Any]] = []
        scanned = 0
        for downloader_id in downloader_ids:
            tasks = await _list_tasks(sdk, downloader_id)
            scanned += len(tasks)
            for task in tasks:
                if not _is_completed(task):
                    continue
                save_path = _norm_path(task.get("save_path"))
                if not save_path or not _under_any(save_path, roots):
                    continue
                if not _tag_allowed(task, required, excluded):
                    continue
                files = await _inspect_files(sdk, downloader_id, task)
                if files is None:
                    continue
                if files:
                    full_paths = [_local_path(save_path, item) for item in files]
                    files_total = len(full_paths)
                    files_missing = sum(1 for item in full_paths if not os.path.lexists(item))
                    if files_missing < files_total:
                        continue
                else:
                    task_name = str(task.get("name") or "").strip()
                    if not task_name:
                        continue
                    content = _local_path(save_path, task_name)
                    if not content or os.path.lexists(content):
                        continue
                    files_total = 1
                    files_missing = 1
                candidates.append(
                    _candidate(
                        task,
                        downloader_id=downloader_id,
                        downloader_name=names.get(downloader_id, downloader_id),
                        save_path=save_path,
                        files_total=files_total,
                        files_missing=files_missing,
                    )
                )
        return candidates, scanned, downloader_ids, names

    async def _execute(
        self,
        context: PluginContext,
        candidates: list[dict[str, Any]],
        *,
        scanned: int,
        downloader_ids: list[str],
        names: dict[str, str],
        trigger: str,
        dry_run: bool,
        event_source: str = "",
    ) -> dict[str, Any]:
        sdk = context.sdk.require("torrents", min_version=1)
        records: list[dict[str, Any]] = []
        for item in candidates:
            now = _now_text()
            base = {
                "time": now,
                "trigger": trigger,
                "torrent": item["name"],
                "hash": item["hash"],
                "downloader_id": item["downloader_id"],
                "downloader_name": item["downloader_name"],
                "save_path": item["save_path"],
                "source": item.get("source") or event_source,
                "size": item["size"],
                "files_total": item["files_total"],
                "files_missing": item["files_missing"],
            }
            if dry_run:
                records.append(
                    {
                        **base,
                        "status": "dry_run",
                        "detail": "预演：仅匹配，未删除任务",
                    }
                )
                continue
            if not item.get("added_on"):
                records.append(
                    {
                        **base,
                        "status": "failed",
                        "detail": "任务缺少添加时间，无法安全移除",
                    }
                )
                continue
            try:
                result = await sdk.operate(
                    item["downloader_id"],
                    item["hash"],
                    "remove",
                    added_on=int(item["added_on"]),
                )
                missing = isinstance(result, dict) and result.get("status") == "missing"
                records.append(
                    {
                        **base,
                        "status": "removed",
                        "detail": "任务已不存在" if missing else "已移除 qB 任务（保留文件）",
                    }
                )
                context.logger.info(
                    "已移除 qB 任务：%s（%s）",
                    item["name"],
                    item["downloader_name"],
                )
            except Exception as error:  # noqa: BLE001
                records.append(
                    {
                        **base,
                        "status": "failed",
                        "detail": f"{type(error).__name__}: {error}",
                    }
                )
                context.logger.warning(
                    "移除 qB 任务失败：%s（%s）- %s",
                    item["name"],
                    item["downloader_name"],
                    error,
                )

        removed = sum(1 for item in records if item["status"] == "removed")
        failed = sum(1 for item in records if item["status"] == "failed")
        dry_count = sum(1 for item in records if item["status"] == "dry_run")
        summary: dict[str, Any] = {
            "status": "completed",
            "time": _now_text(),
            "trigger": trigger,
            "dry_run": dry_run,
            "scanned": scanned,
            "candidates": len(candidates),
            "removed": removed,
            "failed": failed,
            "dry_run_count": dry_count,
            "downloaders": [names.get(item, item) for item in downloader_ids],
            "records": records,
        }
        if event_source:
            summary["source"] = event_source
        await _record_state(context, records, summary)

        if removed and not dry_run and bool(_config(context).get("notification_enabled", False)):
            try:
                removed_records = [item for item in records if item["status"] == "removed"]
                lines = [f"已移除 {removed} 个 qB 任务（本地源文件已由 CineCircuit 删除）："]
                for item in removed_records[:10]:
                    lines.append(f"• {item['torrent']}（{item['downloader_name']}）")
                if len(removed_records) > 10:
                    lines.append(f"…其余 {len(removed_records) - 10} 个任务已省略")
                await context.notifications.send("qB 上传联动清理", "\n".join(lines))
            except Exception as error:  # noqa: BLE001
                context.logger.warning("清理通知发送失败：%s", error)
        return summary

    async def _page_snapshot(self, context: PluginContext) -> dict[str, Any]:
        config = _config(context)
        required, excluded, roots = _settings(config)
        downloader_ids = _downloader_ids(config)
        names = await _downloader_names(context)
        try:
            store = context.state.scoped(NAMESPACE)
            stats = store.get("stats") or {}
            history = store.get("history") or []
            last_run = store.get("last_run") or {}
        except Exception:  # noqa: BLE001
            stats, history, last_run = {}, [], {}
        if not isinstance(stats, dict):
            stats = {}
        if not isinstance(history, list):
            history = []
        if not isinstance(last_run, dict):
            last_run = {}
        today = time.strftime("%Y-%m-%d")
        day_count = int(stats.get("day_count") or 0) if str(stats.get("day") or "") == today else 0
        return {
            "enabled": bool(config.get("enabled", False)),
            "dry_run": bool(config.get("dry_run", False)),
            "notification_enabled": bool(config.get("notification_enabled", False)),
            "downloader_ids": downloader_ids,
            "downloader_names": [names.get(item, item) for item in downloader_ids],
            "required_tags": sorted(required),
            "exclude_tags": sorted(excluded),
            "scan_roots": roots or [],
            "stats": {
                "total": int(stats.get("total") or 0),
                "removed": int(stats.get("removed") or 0),
                "failed": int(stats.get("failed") or 0),
                "dry_run": int(stats.get("dry_run") or 0),
                "events": int(stats.get("events") or 0),
                "day_count": day_count,
            },
            "history": history[:30],
            "history_limit": HISTORY_LIMIT,
            "last_run": last_run,
            "server_time": _now_text(),
        }
