from __future__ import annotations

import asyncio
import time
from typing import Any

from app.modules.plugins.contracts import PluginBase, PluginContext, PluginEvent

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
    errors = _required_field_errors(getattr(context, "config", None))
    config = dict(context.config or {})
    if not bool(config.get("enabled", False)):
        errors.append("请先在插件配置中开启「启用插件」")
    raw = config.get("mediaservers") or []
    if isinstance(raw, str):
        selected = [item.strip() for item in raw.split(",") if item.strip()]
    else:
        selected = [str(item).strip() for item in raw if str(item).strip()]
    if not selected:
        errors.append("请选择至少一台「媒体服务器」")
    return errors


SOURCE_EVENTS = ("organizer.completed", "sync.completed")
# 文件被删除/移走后，媒体服务器若未刷新会残留空壳条目（Emby 尤为明显）。
# download.deleted 是宿主唯一与"删除"相关的广播事件；它不带文件路径，
# 因此收到后走整库刷新（paths=[]），让媒体服务器自己发现并移除失效条目。
DELETE_EVENTS = ("download.deleted",)
REFRESH_EVENT = "media-server-refresh.run"
FULL_REFRESH_EVENT = "media-server-refresh.full_refresh"
PENDING_KEY = "pending_paths"
RETRY_KEY = "pending_retries"
MAX_RETRIES = 3
FULL_REFRESH_KEY = "last_full_refresh_at"
SCHEDULE_TOLERANCE_SECONDS = 15


class MediaServerRefreshPlugin(PluginBase):
    """入库后自动刷新 Emby/Jellyfin/Plex 服务器海报墙。"""

    manifest = manifest

    def __init__(self) -> None:
        # 串行化 pending 队列的读取/写回，避免并发事件排程与 drain 之间互相覆盖丢路径
        self._drain_lock = asyncio.Lock()

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    async def run(self, context: PluginContext) -> dict[str, Any]:
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        if trigger == "scheduled":
            # 宿主按 manifest.schedule_seconds 固定唤醒（默认每分钟）。
            # 真正的整库刷新间隔由配置项控制，未到点返回 idle：
            # 宿主不会把 idle 的计划运行写入运行记录，避免刷屏。
            interval_hours = self._full_refresh_interval_hours(context)
            if interval_hours <= 0:
                return {"status": "idle", "reason": "full_refresh_disabled"}
            if not bool(context.config.get("enabled", False)):
                return {"status": "idle", "reason": "disabled"}
            last = self._last_full_refresh(context)
            now = time.time()
            if last is not None and now - last < interval_hours * 3600 - SCHEDULE_TOLERANCE_SECONDS:
                return {"status": "idle", "reason": "interval_not_reached"}
            result = await self._refresh(context, paths=[], source="scheduled_full_refresh")
            if (result.get("status") or "") in {"completed", "partial"}:
                try:
                    context.state.scoped("media-server-refresh").set(FULL_REFRESH_KEY, now)
                except Exception:  # noqa: BLE001
                    pass
            return result
        # 手动运行：立即整库刷新，不受节流限制。
        return await self._refresh(context, paths=[], source=trigger)

    async def on_event(self, event: PluginEvent, context: PluginContext) -> dict[str, Any]:
        if not bool(context.config.get("enabled", False)):
            return {"status": "skipped", "reason": "disabled"}
        if event.type == FULL_REFRESH_EVENT:
            return await self._refresh(context, paths=[], source="delete_full_refresh")
        if event.type == REFRESH_EVENT:
            return await self._drain(context)
        if not await self._selected_servers(context):
            return {"status": "skipped", "reason": "no_media_servers"}

        # 删除事件不带路径，无法精准刷新；排程一次整库刷新，
        # 让媒体服务器扫描并移除已不存在文件的空壳条目。
        if event.type in DELETE_EVENTS:
            delay = self._delay_seconds(context)
            scheduled = context.jobs.schedule_event(
                FULL_REFRESH_EVENT,
                {},
                key="deleted-full-refresh",
                delay_seconds=delay,
                survive_restart=True,
            )
            if not scheduled:
                return {"status": "pending", "reason": "already_scheduled", "delay_seconds": delay}
            return {"status": "pending", "reason": "delete_full_refresh", "delay_seconds": delay}

        if event.type not in SOURCE_EVENTS:
            return {"status": "skipped", "reason": "unsupported_event"}

        paths = self._event_paths(event.data)
        if not paths:
            return {"status": "skipped", "reason": "missing_paths"}
        delay = self._delay_seconds(context)

        store = context.state.scoped("media-server-refresh")
        async with self._drain_lock:
            pending = self._pending_paths(store)
            for path in paths:
                if path not in pending:
                    pending.append(path)
            store.set(PENDING_KEY, pending)

        if delay <= 0:
            return await self._drain(context)

        scheduled = context.jobs.schedule_event(
            REFRESH_EVENT,
            {},
            key="pending-refresh",
            delay_seconds=delay,
            survive_restart=True,
        )
        if not scheduled:
            return {"status": "pending", "reason": "already_scheduled", "delay_seconds": delay}
        return {"status": "pending", "delay_seconds": delay}

    async def _drain(self, context: PluginContext) -> dict[str, Any]:
        async with self._drain_lock:
            return await self._drain_locked(context)

    async def _drain_locked(self, context: PluginContext) -> dict[str, Any]:
        store = context.state.scoped("media-server-refresh")
        paths = self._pending_paths(store)
        if not paths:
            return {"status": "skipped", "reason": "no_pending_paths"}
        # 持锁期间保留队列。请求异常、超时取消或重启时，下一次唤醒仍可恢复。
        try:
            summary = await self._refresh(context, paths=paths, source=REFRESH_EVENT)
        except Exception as error:
            context.logger.warning("读取媒体服务器失败，保留待刷新路径：%s", error)
            summary = {"status": "failed", "error": str(error), "results": []}

        # 只把「所有服务器都刷新失败」的路径留在 pending 中重试；
        # 只要有一台服务器成功，该路径即视为完成，避免无限重试。
        path_ok: dict[str, bool] = {}
        for result in summary.get("results") or []:
            path = str(result.get("path") or "")
            if not path:
                continue
            path_ok[path] = path_ok.get(path, False) or bool(result.get("ok"))
        failed_paths = [path for path in paths if not path_ok.get(path, False)]

        retries = self._retries(store)
        remaining: list[str] = []
        next_retries: dict[str, int] = {}
        for path in failed_paths:
            count = int(retries.get(path, 0)) + 1
            if count > MAX_RETRIES:
                context.logger.warning(
                    "媒体服务器刷新路径 %s 连续失败 %s 次，放弃重试", path, count - 1
                )
                continue
            remaining.append(path)
            next_retries[path] = count

        # 保留本轮仍失败且在重试上限内的路径，合并刷新期间新到达的路径
        arrived = [p for p in self._pending_paths(store) if p not in paths]
        store.set(PENDING_KEY, remaining + arrived)
        store.set(RETRY_KEY, next_retries)
        summary["retried_paths"] = len(remaining)

        delay = self._delay_seconds(context)
        jobs = getattr(context, "jobs", None)
        if jobs is not None and hasattr(jobs, "schedule_event"):
            if remaining:
                jobs.schedule_event(
                    REFRESH_EVENT,
                    {},
                    key="retry-pending",
                    delay_seconds=max(30, delay),
                    survive_restart=True,
                )
            elif arrived:
                if not jobs.schedule_event(
                    REFRESH_EVENT,
                    {},
                    key="pending-followup",
                    delay_seconds=delay,
                    survive_restart=True,
                ):
                    jobs.schedule_event(
                        REFRESH_EVENT,
                        {},
                        key="pending-refresh",
                        delay_seconds=delay,
                        survive_restart=True,
                    )
        return summary

    async def _refresh(
        self,
        context: PluginContext,
        *,
        paths: list[str],
        source: str,
    ) -> dict[str, Any]:
        started = time.monotonic()
        servers = await self._selected_servers(context)
        if not servers:
            summary = {"status": "skipped", "reason": "no_media_servers", "source": source}
            self._save_state(context, summary)
            return summary

        unique_paths = list(dict.fromkeys(path for path in paths if path))
        # 有路径时逐个通知媒体服务器（Emby/Jellyfin 的 /Library/Media/Updated 只认精确路径）；
        # 无路径（手动/定时触发）才整库刷新。
        # 不再截断到 50 条：静默丢弃会导致部分入库路径得不到刷新。
        targets = unique_paths if unique_paths else [""]
        results: list[dict[str, Any]] = []
        failed = 0
        succeeded = 0
        for server in servers:
            server_id = str(server.get("id") or "")
            for target_path in targets:
                try:
                    response = await context.media_servers.refresh(
                        server_id, path=target_path
                    )
                    if response is False or (
                        isinstance(response, dict)
                        and (response.get("success") is False or response.get("ok") is False)
                    ):
                        raise RuntimeError("媒体服务器返回刷新失败")
                    succeeded += 1
                    results.append(
                        {
                            "server_id": server_id,
                            "name": server.get("name") or "",
                            "path": target_path,
                            "ok": True,
                            "response": response,
                        }
                    )
                except Exception as error:  # noqa: BLE001
                    failed += 1
                    results.append(
                        {
                            "server_id": server_id,
                            "name": server.get("name") or "",
                            "path": target_path,
                            "ok": False,
                            "error": f"{type(error).__name__}: {error}",
                        }
                    )
                    context.logger.warning(
                        "刷新媒体服务器失败：%s - %s - %s",
                        server.get("name") or server_id,
                        target_path or "整库",
                        error,
                    )

        summary = {
            "status": "completed" if failed == 0 else ("partial" if succeeded else "failed"),
            "source": source,
            "servers": len(servers),
            "paths": unique_paths,
            "updated": succeeded,
            "failed": failed,
            "results": results,
            "duration_seconds": round(time.monotonic() - started, 2),
            "finished_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        self._save_state(context, summary)
        context.logger.info(
            "媒体库服务器刷新完成：服务器 %s，刷新 %s，失败 %s",
            len(servers),
            succeeded,
            failed,
        )
        return summary

    async def _selected_servers(self, context: PluginContext) -> list[dict[str, Any]]:
        raw = context.config.get("mediaservers") or []
        if isinstance(raw, str):
            selected = [item.strip() for item in raw.split(",") if item.strip()]
        else:
            selected = [str(item).strip() for item in raw if str(item).strip()]
        if not selected:
            return []
        payload = await context.media_servers.configurations()
        items = [
            item
            for item in payload.get("items") or []
            if item.get("id") and item.get("enabled", True)
        ]
        by_id = {str(item.get("id")): item for item in items}
        by_name = {str(item.get("name")): item for item in items}
        result: list[dict[str, Any]] = []
        for key in selected:
            item = by_id.get(key) or by_name.get(key)
            if item is None:
                context.logger.warning("媒体服务器 %s 不存在或未启用，跳过", key)
                continue
            if item not in result:
                result.append(item)
        return result

    @staticmethod
    def _pending_paths(store: Any) -> list[str]:
        value = store.get(PENDING_KEY)
        if not isinstance(value, list):
            return []
        return [str(item) for item in value if str(item).strip()]

    @staticmethod
    def _retries(store: Any) -> dict[str, int]:
        value = store.get(RETRY_KEY)
        if not isinstance(value, dict):
            return {}
        result: dict[str, int] = {}
        for key, count in value.items():
            try:
                result[str(key)] = max(0, int(count))
            except (TypeError, ValueError):
                continue
        return result

    @staticmethod
    def _event_paths(data: Any) -> list[str]:
        """从事件负载提取刷新路径。

        Emby/Jellyfin 的 /Library/Media/Updated 只接受位于媒体库 root 下的绝对路径；
        一旦混入相对路径，宿主 refresh_paths 会返回 False 并回退整库扫描。
        因此每条媒体项只取一个最精确的绝对路径（media_path 优先），不再把
        media_path/relative_media_path/target_path/path 全部展开。
        """
        if not isinstance(data, dict):
            return []

        def absolute(value: Any) -> str:
            text = str(value or "").strip()
            # 必须是绝对路径；相对路径会导致整库刷新
            return text if text.startswith("/") else ""

        paths: list[str] = []
        for item in data.get("items") or []:
            if not isinstance(item, dict):
                continue
            # 每条媒体项只取一个路径：优先绝对路径字段，按精度排序
            for key in ("media_path", "target_path", "path", "relative_media_path"):
                path = absolute(item.get(key))
                if path:
                    if path not in paths:
                        paths.append(path)
                    break
        # 没有 items 时，才回退到事件顶层字段
        if not paths:
            for key in ("destination", "target_path", "media_path", "path"):
                path = absolute(data.get(key))
                if path:
                    paths.append(path)
                    break
        return paths

    @staticmethod
    def _delay_seconds(context: PluginContext) -> int:
        try:
            return max(0, int(context.config.get("delay") or 0))
        except (TypeError, ValueError):
            return 0

    @staticmethod
    def _full_refresh_interval_hours(context: PluginContext) -> float:
        try:
            return max(0.0, float(context.config.get("full_refresh_interval_hours") or 0))
        except (TypeError, ValueError):
            return 0.0

    @staticmethod
    def _last_full_refresh(context: PluginContext) -> float | None:
        try:
            value = context.state.scoped("media-server-refresh").get(FULL_REFRESH_KEY)
            return float(value) if value is not None else None
        except Exception:  # noqa: BLE001
            return None

    @staticmethod
    def _save_state(context: PluginContext, summary: dict[str, Any]) -> None:
        try:
            context.state.scoped("media-server-refresh").set("last_run", summary)
        except Exception:  # noqa: BLE001
            pass
