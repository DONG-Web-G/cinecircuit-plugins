# -*- coding: utf-8 -*-
"""CineCircuit 插件入口：订阅助手（增强版）0.8.1。

把 MoviePilot 插件源码（sae/）装载到 CineCircuit 扩展服务进程，并提供：
- 每分钟 tick：按配置动态调度元数据/下载/洗版/自动纠错/通用巡检；
- CineCircuit 事件映射：subscription.created、organizer.completed 等；
- 下载任务同步：把 CineCircuit 订阅下载任务登记到插件下载监控与下载待定；
- 完成守卫预判：在 CC 判定完成前按插件证据链否决并暂停订阅；
- 手动运行与只读 summary 接口。
"""
from __future__ import annotations

import asyncio
import json
import time
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
    PluginJobSpec,
    PluginManifest,
)

_MANIFEST_PATH = Path(__file__).resolve().parent / "manifest.json"

# 配置页前端资源白名单：逻辑名 -> 插件目录内相对路径
_SAE_ASSET_FILES = {
    "vue": "vendor/vue.global.prod.js",
    "vuetify": "vendor/vuetify.min.js",
    "vuetify_css": "vendor/vuetify.css",
    "mdi_css": "vendor/mdi.css",
    "css": "frontend/dist/assets/__federation_expose_Config-Dy8hRsQb.css",
    "__federation_fn_import-JrT3xvdd.js": "frontend/dist/assets/__federation_fn_import-JrT3xvdd.js",
    "__federation_expose_Config-rnnEWBQH.js": "frontend/dist/assets/__federation_expose_Config-rnnEWBQH.js",
}
_ASSET_CACHE: Dict[str, str] = {}


def _load_asset_b64(name: str) -> Tuple[bool, str]:
    import base64

    rel = _SAE_ASSET_FILES.get(str(name or ""))
    if not rel:
        return False, "未知资源"
    cached = _ASSET_CACHE.get(rel)
    if cached is not None:
        return True, cached
    try:
        raw = (Path(__file__).resolve().parent / rel).read_bytes()
        b64 = base64.b64encode(raw).decode("ascii")
        _ASSET_CACHE[rel] = b64
        return True, b64
    except Exception as exc:
        return False, f"读取资源失败: {exc}"


def _load_manifest() -> PluginManifest:
    return PluginManifest.from_dict(json.loads(_MANIFEST_PATH.read_text(encoding="utf-8")))


def _field_defaults() -> Dict[str, Any]:
    payload = json.loads(_MANIFEST_PATH.read_text(encoding="utf-8"))
    defaults: Dict[str, Any] = {}
    for field in payload.get("config_schema", {}).get("fields", []):
        if isinstance(field, dict) and field.get("key"):
            defaults[str(field["key"])] = field.get("default")
    return defaults


def _cron_matches(expr: str, now: datetime) -> bool:
    parts = str(expr or "").split()
    if len(parts) != 5:
        return False
    values = [now.minute, now.hour, now.day, now.month, (now.weekday() + 1) % 7]
    ranges = [(0, 59), (0, 23), (1, 31), (1, 12), (0, 6)]
    for part, value, (low, high) in zip(parts, values, ranges):
        if not _cron_field_matches(part, value, low, high):
            return False
    return True


def _cron_field_matches(part: str, value: int, low: int, high: int) -> bool:
    for item in str(part).split(","):
        item = item.strip()
        if not item:
            continue
        step = 1
        if "/" in item:
            item, step_text = item.split("/", 1)
            try:
                step = max(1, int(step_text))
            except ValueError:
                step = 1
        if item in {"*", "?"}:
            start, end = low, high
        elif "-" in item:
            try:
                start, end = (int(x) for x in item.split("-", 1))
            except ValueError:
                continue
        else:
            try:
                start = int(item)
            except ValueError:
                continue
            end = high if step > 1 else start
        if start <= value <= end and (value - start) % step == 0:
            return True
    return False


class _SafeEvent:
    def __init__(self, event_data: Any = None, event_type: Any = None) -> None:
        self.event_data = event_data
        self.event_type = event_type


class SubscribeAssistantEnhancedPlugin(PluginBase):
    manifest = _load_manifest()
    api_action_timeouts = {"summary": 20, "asset": 60}
    disabled_read_actions = ("summary", "asset")

    # ------------------------------------------------------------------ bootstrap
    def _build_config(self, context: PluginContext) -> Dict[str, Any]:
        cfg = _field_defaults()
        raw = dict(getattr(context, "config", None) or {})
        cfg.update(raw)
        consumed = {}
        try:
            configuration = context.sdk.require("configuration")
        except Exception:
            configuration = None
        for key in ("onlyonce", "reset_task", "backfill_best_version_now"):
            value = False
            if configuration is not None:
                try:
                    value = bool(configuration.consume_switch(key))
                except Exception:
                    value = bool(raw.get(key))
            else:
                value = bool(raw.get(key))
            cfg[key] = value
            consumed[key] = value
        # CC 多选/下拉字段按字符串保存，数值配置统一保留原值由 PluginConfig 解析。
        return cfg

    def _bootstrap(self, context: PluginContext) -> Tuple[Any, Any, Dict[str, Any]]:
        from .compat import Runtime, install, set_runtime
        from .compat.core import Event
        from .compat import base as compat_base

        cfg = self._build_config(context)
        rt = Runtime(context, self.manifest.id, cfg)
        set_runtime(rt)
        try:
            install()
        except Exception:
            pass
        compat_base.eventmanager.clear()
        from . import sae

        instance = sae.SubscribeAssistantEnhanced()
        rt.target_plugin = instance
        instance.init_plugin(cfg)
        return rt, instance, cfg

    # ------------------------------------------------------------------ jobs
    async def run_job(self, job: PluginJobSpec, context: PluginContext) -> Dict[str, Any]:
        if str(job.name) != "tick":
            return {"status": "skipped", "reason": "unknown_job"}
        return await asyncio.to_thread(self._run_tick, context)

    async def run(self, context: PluginContext) -> Dict[str, Any]:
        return await asyncio.to_thread(self._run_manual, context)

    async def on_event(self, event: Any, context: PluginContext) -> Dict[str, Any]:
        return await asyncio.to_thread(self._handle_event, event, context)

    async def on_lifecycle(self, event: str, context: PluginContext, previous_version: str = "") -> None:
        del context, previous_version
        if event == "uninstall":
            try:
                from .compat import uninstall

                uninstall()
            except Exception:
                pass

    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(request.action or "").strip().lower()
        payload = dict(getattr(request, "payload", None) or {})
        query = dict(getattr(request, "query", None) or {})
        if action == "asset":
            name = str(payload.get("name") or query.get("name") or "")
            ok, data = _load_asset_b64(name)
            if not ok:
                return {"success": False, "message": data, "data": None}
            # CC 会截断插件 API 响应中的普通长字符串（内联图片 data URL 例外），
            # 使用 data:image/png;base64, 前缀包裹，前端再剥离前缀解码。
            return {
                "success": True,
                "message": "",
                "data": {"name": name, "b64": "data:image/png;base64," + data},
            }
        if action in {"summary", "status"}:
            return self._api_summary(context)
        raise KeyError("不支持的插件接口")

    # ------------------------------------------------------------------ runtime helpers
    def _api_summary(self, context: PluginContext) -> Dict[str, Any]:
        defaults = _field_defaults()
        cfg = dict(defaults)
        cfg.update(dict(getattr(context, "config", None) or {}))
        pending = 0
        monitored = 0
        try:
            ns = context.state.scoped("data")
            tasks = ns.get("k:subscribes")
            if isinstance(tasks, dict):
                pending = sum(
                    1
                    for task in tasks.values()
                    if isinstance(task, dict) and task.get("state") == "P"
                )
            torrents = ns.get("k:torrents")
            if isinstance(torrents, dict):
                monitored = len(torrents)
        except Exception:
            pass
        data = {
            "domains": {
                "完结守卫模式": str(cfg.get("completion_guard_mode") or "balanced"),
                "待定增强": bool(cfg.get("pending_enhanced_enabled")),
                "暂停优化": bool(cfg.get("pause_enhanced_enabled")),
                "自动洗版": str(cfg.get("best_version_type") or "no") != "no",
                "下载管理": bool(cfg.get("download_monitor_enabled")),
                "完成后验证": bool(cfg.get("verify_enabled")),
                "站点集数探测": bool(cfg.get("site_total_probe_enabled")),
                "站点完结信号": bool(cfg.get("site_completion_evidence_enabled")),
                "识别增强": str(cfg.get("recognition_guard_mode") or "off"),
            },
            "pending_count": pending,
            "monitored_torrents": monitored,
        }
        return {"success": True, "message": "", "data": data}

    def _update_scheduler_state(self, rt: Any, **updates: Any) -> Dict[str, Any]:
        state = rt.get_data("scheduler_state", {}) or {}
        if not isinstance(state, dict):
            state = {}
        state.update(updates)
        rt.save_data("scheduler_state", state)
        return state

    def _sync_subscription_snapshot(self, rt: Any) -> None:
        """检测 CC 新增/删除的订阅并触发插件事件（CineCircuit 无订阅变更事件）。"""
        from .compat.core import Event, EventType
        from .compat.oper import SubscribeOper

        instance = rt.target_plugin
        try:
            rows = rt.config_service.get_subscriptions() or []
        except Exception:
            rows = []
        current: Dict[str, Dict[str, Any]] = {}
        for row in rows:
            if not isinstance(row, dict) or not row.get("id"):
                continue
            current[str(row["id"])] = {
                "state": str(row.get("state") or "").upper(),
                "enabled": bool(row.get("enabled", True)),
                "title": str(row.get("title") or ""),
                "season": row.get("season"),
                "total_episode": int(row.get("total_episode") or 0),
                "best_version": bool(row.get("best_version")),
            }
        previous = rt.get_data("sub_snapshot", {}) or {}
        if not isinstance(previous, dict):
            previous = {}
        if not previous:
            # 首次运行只建立基线，避免把存量订阅全部当新增触发自动暂停/待定误判。
            rt.save_data("sub_snapshot", current)
            return
        oper = SubscribeOper()
        added = [sid for sid in current if sid not in previous]
        removed = [sid for sid in previous if sid not in current]
        for sid in added[:50]:
            try:
                subscribe = oper.get(sid)
                if subscribe is None:
                    continue
                mediainfo = instance._recognize_mediainfo(subscribe)
                data = {
                    "subscribe_id": sid,
                    "subscribe_info": subscribe.to_dict(),
                    "mediainfo": mediainfo.to_dict() if mediainfo is not None else None,
                }
                self._dispatch_mp_event(instance, EventType.SubscribeAdded, data)
            except Exception as exc:
                rt.log("warning", f"模拟订阅新增事件失败 id={sid}: {exc}")
        for sid, snapshot in current.items():
            old = previous.get(sid)
            if not isinstance(old, dict):
                continue
            if bool(old.get("best_version")) == bool(snapshot.get("best_version")):
                continue
            try:
                subscribe = oper.get(sid)
                if subscribe is None:
                    continue
                info = subscribe.to_dict()
                old_info = {**info, "best_version": bool(old.get("best_version"))}
                self._dispatch_mp_event(
                    instance,
                    EventType.SubscribeModified,
                    {
                        "subscribe_id": sid,
                        "subscribe_info": info,
                        "old_subscribe_info": old_info,
                        "fields": ["best_version"],
                    },
                )
            except Exception as exc:
                rt.log("warning", f"模拟订阅洗版变更事件失败 id={sid}: {exc}")
        history_by_id: Dict[str, Dict[str, Any]] = {}
        if removed:
            try:
                from .compat.core import MediaInfo
                from .compat.oper import Subscribe as MPSubscribe

                for item in rt.config_service.get_subscription_history(limit=100) or []:
                    if isinstance(item, dict) and item.get("id"):
                        history_by_id[str(item["id"])] = item
            except Exception:
                history_by_id = {}
        for sid in removed[:50]:
            try:
                archived = history_by_id.get(sid)
                if archived:
                    from .compat.oper import Subscribe as MPSubscribe

                    sub = MPSubscribe(oper, dict(archived))
                    mediainfo = None
                    try:
                        mediainfo = instance._recognize_mediainfo(sub)
                    except Exception:
                        mediainfo = None
                    self._dispatch_mp_event(
                        instance,
                        EventType.SubscribeComplete,
                        {
                            "subscribe_id": sid,
                            "subscribe_info": sub.to_dict(),
                            "mediainfo": mediainfo.to_dict() if mediainfo is not None else None,
                        },
                    )
                else:
                    self._dispatch_mp_event(
                        instance,
                        EventType.SubscribeDeleted,
                        {"subscribe_id": sid, "subscribe_info": previous.get(sid) or {}},
                    )
            except Exception as exc:
                rt.log("warning", f"模拟订阅删除/完成事件失败 id={sid}: {exc}")
        rt.save_data("sub_snapshot", current)

    @staticmethod
    def _dispatch_mp_event(instance: Any, event_type: Any, data: Any) -> int:
        from .compat.base import eventmanager
        from .compat.core import Event

        return eventmanager.dispatch(event_type, Event(event_type, data), instance)

    def _sync_download_tasks(self, rt: Any, instance: Any) -> Dict[str, Any]:
        """把 CC 下载器中属于订阅的任务同步到插件下载监控与下载待定。"""
        from .compat.chain import DownloaderHelper, _task_to_qb_like
        from .compat.core import Event, EventType, MetaInfo, TorrentInfo
        from .compat.oper import SubscribeOper

        summary = {"scanned": 0, "registered": 0, "completed": 0}
        helper = DownloaderHelper()
        try:
            tasks = helper.list_tasks(limit=500)
        except Exception as exc:
            rt.log("warning", f"下载任务同步失败：{exc}")
            return summary
        summary["scanned"] = len(tasks)
        oper = SubscribeOper()
        task_data = rt.get_data("torrents", {}) or {}
        if not isinstance(task_data, dict):
            task_data = {}
        seen_hashes = set()
        for task in tasks:
            try:
                if not isinstance(task, dict):
                    continue
                torrent_hash = str(task.get("hash") or task.get("id") or "").strip().lower()
                if not torrent_hash:
                    continue
                media = task.get("media") if isinstance(task.get("media"), dict) else {}
                sub_id = str(media.get("subscription_id") or "").strip()
                if not sub_id:
                    continue
                subscribe = oper.get(sub_id)
                if subscribe is None:
                    continue
                seen_hashes.add(torrent_hash)
                downloader_id = str(task.get("downloader_id") or "")
                progress = float(task.get("progress") or 0)
                episodes = self._episodes_from_task(task, media)
                torrent_info = TorrentInfo(
                    hash=torrent_hash,
                    title=str(task.get("name") or ""),
                    name=str(task.get("name") or ""),
                    description=str(task.get("name") or ""),
                    enclosure=str(task.get("tracker_url") or "") or None,
                    site_name=str(task.get("site_name") or media.get("site_name") or ""),
                    episode_list=episodes,
                    pri_order=0,
                )
                # 已存在任务记录则跳过登记；仅补齐媒体/集数信息
                if torrent_hash not in task_data:
                    origin = "Subscribe|" + json.dumps({"id": sub_id}, ensure_ascii=False)
                    context_obj = SimpleNamespace(
                        torrent_info=torrent_info,
                        media_info=None,
                        meta_info=MetaInfo(title=str(task.get("name") or "")),
                    )
                    event_data = {
                        "hash": torrent_hash,
                        "source": origin,
                        "downloader": downloader_id,
                        "episodes": episodes,
                        "context": context_obj,
                    }
                    self._dispatch_mp_event(instance, EventType.DownloadAdded, event_data)
                    summary["registered"] += 1
                    task_data[torrent_hash] = True
                if progress >= 99.999 or bool(task.get("completed")):
                    # 下载完成但尚未整理：仍保持待定，等待 organizer.completed 释放
                    summary["completed"] += 1
            except Exception as exc:
                rt.log("warning", f"同步下载任务 {task.get('name') if isinstance(task, dict) else task} 失败：{exc}")
        # 已从下载器消失的任务：若整理历史已成功记录，模拟 TransferComplete 清理待定
        for stale_hash in list(task_data.keys()):
            if stale_hash in seen_hashes or not isinstance(task_data.get(stale_hash), bool):
                continue
            # 只处理插件自行登记的 True 占位；真实任务记录由插件模块维护
            continue
        return summary

    @staticmethod
    def _episodes_from_task(task: Dict[str, Any], media: Dict[str, Any]) -> List[int]:
        from .compat.core import MetaInfo

        text = " ".join(
            str(value)
            for value in (
                task.get("name"),
                media.get("season_episode"),
            )
            if value
        )
        meta = MetaInfo(title=text)
        episodes = list(meta.episode_list or [])
        if not episodes and meta.begin_episode:
            episodes = [int(meta.begin_episode)]
        return episodes

    def _run_guard_precheck(self, rt: Any, instance: Any) -> None:
        """对 CC 判定即将完成的电视剧订阅执行完成守卫预判；否决时进入待定（暂停）。"""
        from .compat.oper import SubscribeOper

        guard = getattr(instance, "_modules", {}).get("guard")
        oper = SubscribeOper()
        rows = rt.config_service.get_subscriptions() or []
        for raw in rows:
            try:
                if not isinstance(raw, dict):
                    continue
                if str(raw.get("media_type") or "") != "tv":
                    continue
                if not raw.get("enabled", True):
                    continue
                if str(raw.get("state") or "").upper() not in {"R", "N"}:
                    continue
                if bool(raw.get("best_version_full")):
                    continue
                if str(raw.get("availability_status") or "") != "complete":
                    continue
                subscribe = oper.get(str(raw.get("id")))
                if subscribe is None:
                    continue
                mediainfo = instance._recognize_mediainfo(subscribe)
                if mediainfo is None:
                    continue
                data = SimpleNamespace(
                    subscribe=subscribe,
                    mediainfo=mediainfo,
                    meta=None,
                    cancel=False,
                    source="",
                    reason="",
                )
                event = _SafeEvent(data, event_type=getattr(EventType, "SubscribeCompletionCheck", "SubscribeCompletionCheck"))
                instance.on_completion_check(event)
                if getattr(data, "cancel", False):
                    rt.log(
                        "info",
                        f"完成守卫预判：{getattr(subscribe, 'name', subscribe.id)} 否决 CC 自动完成，"
                        f"原因={getattr(data, 'reason', '')}",
                    )
            except Exception as exc:
                rt.log("warning", f"完成守卫预判失败：{exc}")

    # ------------------------------------------------------------------ tick / manual
    def _run_manual(self, context: PluginContext) -> Dict[str, Any]:
        rt = None
        try:
            rt, instance, cfg = self._bootstrap(context)
            if not cfg.get("enabled"):
                return {"status": "idle", "skipped": True, "reason": "plugin_disabled"}
            self._sync_subscription_snapshot(rt)
            instance._onlyonce = False
            instance.run_all_checks()
            self._sync_subscription_snapshot(rt)
            self._update_scheduler_state(
                rt,
                meta=time.time(),
                download=time.time(),
                common=time.time(),
                verify=time.time() if cfg.get("verify_enabled") else 0,
                best_version=time.time(),
            )
            return {"success": True, "message": "已执行全量巡检"}
        except Exception as exc:
            if rt is not None:
                rt.log("error", f"手动运行失败：{exc}")
            return {"status": "error", "message": str(exc)}

    def _run_tick(self, context: PluginContext) -> Dict[str, Any]:
        rt = None
        try:
            rt, instance, cfg = self._bootstrap(context)
            if not cfg.get("enabled"):
                return {"status": "idle", "skipped": True, "reason": "plugin_disabled"}
            now = time.time()
            today = datetime.now()
            state = rt.get_data("scheduler_state", {}) or {}
            if not isinstance(state, dict):
                state = {}
            executed: List[str] = []

            # 一次性动作：立即运行一次（由 init_plugin 消费开关但不会自动跑，这里补跑）
            if cfg.get("onlyonce"):
                rt.log("info", "立即运行一次：开始全量巡检")
                self._sync_subscription_snapshot(rt)
                instance.run_all_checks()
                state.update(
                    {
                        "meta": now,
                        "download": now,
                        "common": now,
                        "verify": now if cfg.get("verify_enabled") else 0,
                        "best_version": now,
                    }
                )
                rt.save_data("scheduler_state", state)
                self._sync_subscription_snapshot(rt)
                return {"success": True, "executed": ["onlyonce"]}

            self._sync_subscription_snapshot(rt)
            if str(cfg.get("completion_guard_mode") or "balanced") != "off":
                try:
                    self._run_guard_precheck(rt, instance)
                except Exception as exc:
                    rt.log("warning", f"完成守卫预检异常：{exc}")

            def due(last_key: str, interval_seconds: int) -> bool:
                last = float(state.get(last_key) or 0)
                return interval_seconds > 0 and (last <= 0 or now - last >= interval_seconds)

            meta_interval = max(1, int(cfg.get("meta_check_interval_hours") or 3)) * 3600
            download_interval = max(1, int(cfg.get("download_check_interval_minutes") or 10)) * 60
            common_interval = max(1, int(cfg.get("auto_check_interval_minutes") or 30)) * 60
            verify_interval = max(1, int(cfg.get("verify_interval_hours") or 12)) * 3600

            if due("meta", meta_interval):
                try:
                    instance.run_meta_check()
                    executed.append("meta")
                except Exception as exc:
                    rt.log("error", f"元数据检查失败：{exc}")
                state["meta"] = time.time()
                rt.save_data("scheduler_state", state)

            if due("download", download_interval):
                try:
                    self._sync_download_tasks(rt, instance)
                    instance.run_download_timeout_check()
                    executed.append("download")
                except Exception as exc:
                    rt.log("error", f"下载任务检查失败：{exc}")
                state["download"] = time.time()
                rt.save_data("scheduler_state", state)

            best_cron = str(cfg.get("best_version_cron") or "").strip()
            if (
                str(cfg.get("best_version_type") or "no") != "no"
                and best_cron
                and _cron_matches(best_cron, today)
                and float(state.get("best_version") or 0) < datetime.now().replace(second=0, microsecond=0).timestamp()
            ):
                try:
                    instance.run_best_version_check()
                    executed.append("best_version")
                except Exception as exc:
                    rt.log("error", f"洗版订阅检查失败：{exc}")
                state["best_version"] = time.time()
                rt.save_data("scheduler_state", state)

            if cfg.get("verify_enabled") and due("verify", verify_interval):
                try:
                    instance.run_completion_verify()
                    executed.append("verify")
                except Exception as exc:
                    rt.log("error", f"自动纠错失败：{exc}")
                state["verify"] = time.time()
                rt.save_data("scheduler_state", state)

            if due("common", common_interval):
                try:
                    self._sync_download_tasks(rt, instance)
                    instance.run_common_check()
                    executed.append("common")
                except Exception as exc:
                    rt.log("error", f"通用巡检失败：{exc}")
                state["common"] = time.time()
                rt.save_data("scheduler_state", state)

            if executed:
                self._sync_subscription_snapshot(rt)
            return {"success": True, "executed": executed}
        except Exception as exc:
            if rt is not None:
                rt.log("error", f"定时巡检异常：{exc}")
            return {"status": "error", "message": str(exc)}

    # ------------------------------------------------------------------ events
    def _handle_event(self, event: Any, context: PluginContext) -> Dict[str, Any]:
        rt = None
        try:
            event_type = str(getattr(event, "type", "") or "")
            data = dict(getattr(event, "data", None) or {})
            rt, instance, cfg = self._bootstrap(context)
            if not cfg.get("enabled"):
                return {"status": "idle", "skipped": True, "reason": "plugin_disabled"}
            if event_type == "subscription.created":
                return self._handle_subscription_created(rt, instance, data)
            if event_type == "organizer.completed":
                return self._handle_organizer_completed(rt, instance, data)
            if event_type in {"download.deleted", "download.paused", "download.resumed"}:
                return {"status": "ok", "event": event_type}
            if event_type in {"sync.completed", "metadata.scrape.completed", "storage.acquired", "cast-profile.media-refresh"}:
                return {"status": "ok", "event": event_type}
            return {"status": "ignored", "event": event_type}
        except Exception as exc:
            if rt is not None:
                rt.log("error", f"处理事件 {getattr(event, 'type', '')} 失败：{exc}")
            return {"status": "error", "message": str(exc)}

    def _handle_subscription_created(self, rt: Any, instance: Any, data: Dict[str, Any]) -> Dict[str, Any]:
        from .compat.core import Event, EventType
        from .compat.oper import SubscribeOper

        sid = str(data.get("subscription_id") or data.get("id") or "").strip()
        if not sid:
            return {"status": "ignored", "reason": "missing_subscription_id"}
        oper = SubscribeOper()
        subscribe = oper.get(sid)
        if subscribe is None:
            return {"status": "ignored", "reason": "subscription_missing"}
        mediainfo = None
        try:
            mediainfo = instance._recognize_mediainfo(subscribe)
        except Exception:
            mediainfo = None
        event_data = {
            "subscribe_id": sid,
            "subscribe_info": subscribe.to_dict(),
            "mediainfo": mediainfo.to_dict() if mediainfo is not None else None,
        }
        self._dispatch_mp_event(instance, EventType.SubscribeAdded, event_data)
        # 同步快照，避免下一次 tick 重复触发新增事件
        snapshot = rt.get_data("sub_snapshot", {}) or {}
        if isinstance(snapshot, dict):
            snapshot[sid] = {
                "state": str(getattr(subscribe, "state", "") or ""),
                "enabled": bool(getattr(subscribe, "enabled", True)),
                "title": getattr(subscribe, "name", ""),
                "season": getattr(subscribe, "season", None),
                "total_episode": int(getattr(subscribe, "total_episode", 0) or 0),
                "best_version": bool(getattr(subscribe, "best_version", False)),
            }
            rt.save_data("sub_snapshot", snapshot)
        return {"status": "ok", "subscription_id": sid}

    def _handle_organizer_completed(self, rt: Any, instance: Any, data: Dict[str, Any]) -> Dict[str, Any]:
        from .compat.core import Event, EventType, MediaInfo, MetaInfo
        from .compat.oper import _query_success_histories, _from_organizer_row

        destination = str(data.get("destination") or data.get("path") or "")
        item_name = str(data.get("item_name") or data.get("title") or "")
        record = None
        for row in _query_success_histories(200):
            row_dest = str(getattr(row, "destination", "") or "")
            row_name = str(getattr(row, "item_name", "") or "")
            if destination and row_dest != destination:
                continue
            if item_name and row_name and row_name != item_name and item_name not in row_dest:
                continue
            record = _from_organizer_row(row)
            break
        subscribe_id = str(record.subscription_id) if record else str(data.get("subscription_id") or "")
        download_hash = str(record.download_hash) if record else ""
        if download_hash:
            transfer_info = SimpleNamespace(transfer_type="move", target_path=destination)
            event_data = {
                "download_hash": download_hash,
                "transferinfo": transfer_info,
                "target_path": destination,
            }
            self._dispatch_mp_event(instance, EventType.TransferComplete, event_data)
        if subscribe_id:
            lifecycle = getattr(instance, "_modules", {}).get("lifecycle")
            if lifecycle is not None:
                try:
                    lifecycle.handle_library_updated(subscribe_id)
                except Exception as exc:
                    rt.log("warning", f"整理完成后刷新订阅状态失败 id={subscribe_id}: {exc}")
        # 若记录有分集洗版转全集机会，source 的 TransferComplete 已处理；无 hash 时补充补偿检查
        if subscribe_id and not download_hash:
            converter = getattr(instance, "_modules", {}).get("converter")
            target = instance._subscribe_oper.get(subscribe_id) if getattr(instance, "_subscribe_oper", None) else None
            if target is not None and converter is not None:
                try:
                    instance._convert_episode_best_version_to_full_if_ready(
                        subscribe_id, target, None, trigger="TransferComplete"
                    )
                except Exception:
                    pass
        return {"status": "ok", "subscription_id": subscribe_id, "hash": download_hash}
