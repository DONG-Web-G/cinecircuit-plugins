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
import sys
import time
from datetime import datetime
from pathlib import Path
from types import ModuleType, SimpleNamespace
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
    PluginJobSpec,
    PluginManifest,
)

_MANIFEST_PATH = Path(__file__).resolve().parent / "manifest.json"

_MANIFEST_CACHE_NAME = "_cc_plugin_manifest_cache_v1"
_manifest_cache = sys.modules.get(_MANIFEST_CACHE_NAME)
if _manifest_cache is None:
    _manifest_cache = ModuleType(_MANIFEST_CACHE_NAME)
    _manifest_cache.entries = {}
    sys.modules[_MANIFEST_CACHE_NAME] = _manifest_cache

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


def _manifest_payload() -> Dict[str, Any]:
    stat = _MANIFEST_PATH.stat()
    key = (str(_MANIFEST_PATH.resolve()), stat.st_mtime_ns, stat.st_size, "payload")
    payload = _manifest_cache.entries.get(key)
    if payload is None:
        payload = json.loads(_MANIFEST_PATH.read_text(encoding="utf-8"))
        _manifest_cache.entries[key] = payload
    return payload


def _load_manifest() -> PluginManifest:
    stat = _MANIFEST_PATH.stat()
    key = (str(_MANIFEST_PATH.resolve()), stat.st_mtime_ns, stat.st_size, "manifest")
    cached = _manifest_cache.entries.get(key)
    if cached is not None:
        return cached
    value = PluginManifest.from_dict(_manifest_payload())
    _manifest_cache.entries[key] = value
    return value


def _field_defaults() -> Dict[str, Any]:
    payload = _manifest_payload()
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
            consumed_ok = False
            if configuration is not None:
                try:
                    value = bool(configuration.consume_switch(key))
                    consumed_ok = True
                except Exception:
                    value = bool(raw.get(key))
            else:
                value = bool(raw.get(key))
            if not consumed_ok:
                # 无法自复位的一次性开关退回 raw 配置，避免每次 tick 重复触发（依赖 cc_config_update 字段按需清位）
                value = bool(raw.get(key)) and not bool(raw.get(f"_consumed_{key}"))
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
        try:
            instance.init_plugin(cfg)
        finally:
            # init_plugin 会执行 reset_task / backfill_best_version_now 并记录结果；
            # 执行完毕（成功或失败）后消费对应开关，防止每次 bootstrap 重复执行。
            # onlyonce 不在 bootstrap 中消费，由 _run_manual/_run_tick 执行全量巡检后复位。
            executed = [
                key
                for key in ("reset_task", "backfill_best_version_now")
                if cfg.get(key)
            ]
            if executed:
                self._consume_one_shot_switches(rt, cfg, executed)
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
        if action == "subscribe_toggle":
            if str(getattr(request, "method", "") or "POST").upper() != "POST":
                return {"success": False, "message": "请使用 POST 请求", "data": None}
            return self._api_toggle_subscribe(context, payload, query)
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
            if isinstance(tasks, dict) and tasks.get("__chunked__"):
                tasks = None
            if isinstance(tasks, dict):
                pending = sum(
                    1
                    for task in tasks.values()
                    if isinstance(task, dict) and task.get("state") == "P"
                )
            torrents = ns.get("k:torrents")
            if isinstance(torrents, dict) and torrents.get("__chunked__"):
                torrents = None
            if isinstance(torrents, dict):
                # 占位值（True）不计入真实监控数
                monitored = sum(1 for value in torrents.values() if isinstance(value, dict))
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

    def _api_toggle_subscribe(self, context: PluginContext, payload: Dict[str, Any], query: Dict[str, Any]) -> Dict[str, Any]:
        """POST /api/subscribe_toggle {"keyword": "订阅名或ID"}：切换订阅启用(R)/禁用(S)。"""
        keyword = str(payload.get("keyword") or payload.get("arg_str") or query.get("keyword") or query.get("arg_str") or "").strip()
        if not keyword:
            return {"success": False, "message": "请提供订阅名称或 ID", "data": None}
        try:
            rt, instance, cfg = self._bootstrap(context)
            if not cfg.get("enabled"):
                return {"success": False, "message": "插件未启用", "data": None}
            self._sync_subscription_snapshot(rt)
            from .compat.oper import SubscribeOper

            oper = SubscribeOper()
            subscribes = oper.list() or []
            if keyword.isdigit():
                matched = [s for s in subscribes if str(s.id) == keyword]
            else:
                matched = [s for s in subscribes if str(s.name or "").strip() == keyword]
            if not matched:
                return {"success": False, "message": "没有找到符合要求的订阅", "data": None}
            if len(matched) > 1:
                return {
                    "success": False,
                    "message": "匹配到多个同名订阅，请使用订阅 ID",
                    "data": {"candidates": [{"id": str(s.id), "name": s.name} for s in matched]},
                }
            subscribe = matched[0]
            lifecycle = getattr(instance, "_modules", {}).get("lifecycle")
            if lifecycle is None:
                return {"success": False, "message": "订阅生命周期未就绪，无法切换订阅状态", "data": None}
            result = lifecycle.toggle_subscribe_by_user_command(subscribe)
            new_state = result.state or ("S" if subscribe.state != "S" else "R")
            self._sync_subscription_snapshot(rt)
            return {
                "success": True,
                "message": f"{subscribe.name} 已{'禁用' if new_state == 'S' else '启用'}",
                "data": {"subscribe_id": str(subscribe.id), "name": subscribe.name, "state": new_state},
            }
        except Exception as exc:
            return {"success": False, "message": str(exc), "data": None}

    def _update_scheduler_state(self, rt: Any, **updates: Any) -> Dict[str, Any]:
        state = rt.get_data("scheduler_state", {}) or {}
        if not isinstance(state, dict):
            state = {}
        state.update(updates)
        rt.save_data("scheduler_state", state)
        return state

    def _sync_subscription_snapshot(self, rt: Any) -> None:
        """检测 CC 新增/删除/状态/总集数变化并触发插件事件（CineCircuit 无订阅变更事件）。"""
        from .compat.core import Event, EventType
        from .compat.oper import SubscribeOper

        instance = rt.target_plugin
        try:
            rows = rt.config_service.get_subscriptions() or []
        except Exception:
            # 读取订阅失败时不要写空快照，否则下一次会误判为全部新增/删除
            rt.log("warning", "同步订阅快照失败：读取订阅列表异常，本轮跳过")
            return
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
                "best_version_full": bool(row.get("best_version_full")),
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
            # 状态变化 / 用户启停：映射外部暂停/恢复归属，避免外部暂停被自动恢复误接管
            old_state = str(old.get("state") or "").upper()
            new_state = str(snapshot.get("state") or "").upper()
            old_enabled = bool(old.get("enabled", True))
            new_enabled = bool(snapshot.get("enabled", True))
            state_changed = old_state != new_state or old_enabled != new_enabled
            if state_changed:
                try:
                    subscribe = oper.get(sid)
                    if subscribe is not None:
                        info = subscribe.to_dict()
                        old_info = {**info, "state": self._effective_state(old_state, old_enabled)}
                        new_info = {**info, "state": self._effective_state(new_state, new_enabled)}
                        self._dispatch_mp_event(
                            instance,
                            EventType.SubscribeModified,
                            {
                                "subscribe_id": sid,
                                "subscribe_info": new_info,
                                "old_subscribe_info": old_info,
                                "fields": ["state"],
                            },
                        )
                except Exception as exc:
                    rt.log("warning", f"模拟订阅状态变更事件失败 id={sid}: {exc}")
            # 分集总集数变化：刷新波动记录/站点证据消费/待定观察
            old_total = int(old.get("total_episode") or 0)
            new_total = int(snapshot.get("total_episode") or 0)
            if old_total != new_total and new_total > 0:
                self._dispatch_episodes_refresh(rt, instance, {"id": sid, "total_episode": new_total}, previous_total=old_total)
            # 洗版标记变化
            if bool(old.get("best_version")) == bool(snapshot.get("best_version")) and bool(old.get("best_version_full")) == bool(snapshot.get("best_version_full")):
                continue
            try:
                subscribe = oper.get(sid)
                if subscribe is None:
                    continue
                info = subscribe.to_dict()
                old_info = {
                    **info,
                    "best_version": bool(old.get("best_version")),
                    "best_version_full": bool(old.get("best_version_full")),
                }
                self._dispatch_mp_event(
                    instance,
                    EventType.SubscribeModified,
                    {
                        "subscribe_id": sid,
                        "subscribe_info": info,
                        "old_subscribe_info": old_info,
                        "fields": ["best_version", "best_version_full"],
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
                    self._dispatch_subscribe_complete(rt, instance, sid)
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
    def _effective_state(state: str, enabled: bool) -> str:
        state = str(state or "").upper()
        if not enabled and state in {"S", "C"}:
            return "S"
        return state or "R"

    @staticmethod
    def _dispatch_mp_event(instance: Any, event_type: Any, data: Any) -> int:
        from .compat.base import eventmanager
        from .compat.core import Event

        return eventmanager.dispatch(event_type, Event(event_type, data), instance)

    def _sync_download_tasks(self, rt: Any, instance: Any) -> Dict[str, Any]:
        """把 CC 下载器中属于订阅的任务同步到插件下载监控与下载待定。"""
        from .compat.chain import DownloaderHelper
        from .compat.core import EventType, MetaInfo, TorrentInfo
        from .compat.oper import (
            SubscribeOper,
            is_subscription_download_task,
            resolve_subscription_for_task,
        )

        summary = {"scanned": 0, "registered": 0, "completed": 0}
        helper = DownloaderHelper()
        try:
            tasks = helper.list_tasks(500)
        except Exception as exc:
            rt.log("warning", f"下载任务同步失败：{exc}")
            return summary
        summary["scanned"] = len(tasks)
        # 一次任务列表读取同时用于清理过期占位，避免重复请求下载器
        try:
            self._cleanup_stale_tracking(rt, tasks)
        except Exception:
            pass
        oper = SubscribeOper()
        task_data = rt.get_data("torrents", {}) or {}
        if not isinstance(task_data, dict):
            task_data = {}
        for task in tasks:
            try:
                if not isinstance(task, dict):
                    continue
                torrent_hash = str(task.get("hash") or task.get("id") or "").strip().lower()
                if not torrent_hash:
                    continue
                # 仅处理属于订阅的下载任务（带订阅归属或订阅任务标签），避免污染手动下载监控
                if not is_subscription_download_task(task):
                    continue
                subscribe, sub_id = resolve_subscription_for_task(task, oper)
                if subscribe is None or not sub_id:
                    continue
                existing = task_data.get(torrent_hash)
                # 仅真实种子任务记录（dict）视为已登记；旧的布尔占位不阻止重新登记
                if isinstance(existing, dict):
                    continue
                downloader_id = str(task.get("downloader_id") or "")
                episodes = self._episodes_from_task(task, task.get("media") if isinstance(task.get("media"), dict) else {})
                torrent_info = TorrentInfo(
                    hash=torrent_hash,
                    title=str(task.get("name") or ""),
                    name=str(task.get("name") or ""),
                    description=str(task.get("name") or ""),
                    enclosure=str(task.get("tracker_url") or task.get("download_url") or task.get("magnet") or "") or None,
                    site_name=str(task.get("site_name") or (task.get("media") or {}).get("site_name") or ""),
                    episode_list=episodes,
                    pri_order=0,
                )
                context_obj = SimpleNamespace(
                    torrent_info=torrent_info,
                    media_info=None,
                    meta_info=MetaInfo(title=str(task.get("name") or "")),
                )
                self._dispatch_mp_event(
                    instance,
                    EventType.DownloadAdded,
                    {
                        "hash": torrent_hash,
                        "source": "Subscribe|" + json.dumps({"id": sub_id}, ensure_ascii=False),
                        "downloader": downloader_id,
                        "episodes": episodes,
                        "context": context_obj,
                        # CC 事件补充：便于部分场景按任务直接关联
                        "cc_task": task,
                    },
                )
                # 下载监控处理器负责把真实种子任务写入 torrents（dict）；不再追加布尔占位，
                # 避免占位记录与真实记录并存或被误判为“已登记”。
                summary["registered"] += 1
                if float(task.get("progress") or 0) >= 99.999 or bool(task.get("completed")):
                    summary["completed"] += 1
            except Exception as exc:
                rt.log("warning", f"同步下载任务 {task.get('name') if isinstance(task, dict) else task} 失败：{exc}")
        return summary

    def _cleanup_stale_tracking(self, rt: Any) -> None:
        """清理已未在下载器存在的遗留占位记录（True）与过期种子任务，避免监控表只增不减。"""
        try:
            from .compat.chain import DownloaderHelper
            from .compat.oper import is_subscription_download_task

            helper = DownloaderHelper()
            tasks = helper.list_tasks(limit=500) or []
            alive = {
                str(t.get("hash") or t.get("id") or "").strip().lower()
                for t in tasks
                if isinstance(t, dict)
            }
            torrents = rt.get_data("torrents", {}) or {}
            if not isinstance(torrents, dict):
                return
            removed = 0
            for key in list(torrents.keys()):
                value = torrents.get(key)
                # 仅清理插件自身登记的布尔占位；真实种子任务记录由 monitor 维护
                if value is True and key not in alive:
                    torrents.pop(key, None)
                    removed += 1
                elif isinstance(value, dict):
                    # 已无下载器任务且最近一次检查时间过久的种子任务由 monitor 的缺失阈值逻辑处理，不在此处删
                    pass
            if removed:
                rt.save_data("torrents", torrents)
                del is_subscription_download_task
        except Exception as exc:
            rt.log("warning", f"清理过期下载任务跟踪失败：{exc}")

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

    def _emit_event(self, instance: Any, event_type: Any, payload: Any) -> int:
        from .compat.base import eventmanager
        from .compat.core import Event

        return eventmanager.dispatch(event_type, Event(_SafeEvent(payload, event_type=event_type)), instance)

    def _dispatch_episodes_refresh(self, rt: Any, instance: Any, row: Dict[str, Any], previous_total: int = 0) -> None:
        """CineCircuit 集数刷新（edge 变化）→ 模拟 MP SubscribeEpisodesRefresh 链式事件。"""
        from .compat.core import SubscribeEpisodesRefreshEventData
        from .compat.oper import SubscribeOper

        try:
            sid = str(row.get("id") or "")
            if not sid:
                return
            subscribe = SubscribeOper().get(sid)
            if subscribe is None:
                return
            total = int(row.get("total_episode") or 0)
            data = SubscribeEpisodesRefreshEventData(
                subscribe_id=sid,
                subscribe=subscribe,
                mediainfo=instance._recognize_mediainfo(subscribe),
                media_source=subscribe.media_source,
                media_id=subscribe.media_id,
                season=subscribe.season,
                current_total_episode=total,
                scene="cc_total_changed",
            )
            # 把上次总集数作为基线写入 data，供波动记录按变化判断
            try:
                data.previous_total_episode = int(previous_total or 0)
            except Exception:
                pass
            self._dispatch_mp_event(instance, "SubscribeEpisodesRefresh", data)
        except Exception as exc:
            rt.log("warning", f"模拟集数刷新事件失败 id={row.get('id')}: {exc}")

    def _dispatch_subscribe_complete(self, rt: Any, instance: Any, sid: str) -> None:
        """优先从 CC 订阅历史中读取完成记录，模拟 MP SubscribeComplete。"""
        from .compat.core import EventType
        from .compat.oper import Subscribe as MPSubscribe
        from .compat.oper import SubscribeOper

        archived = None
        try:
            for item in rt.config_service.get_subscription_history(limit=100) or []:
                if isinstance(item, dict) and str(item.get("id") or "") == str(sid):
                    archived = item
                    break
        except Exception:
            archived = None
        if archived is None:
            return
        try:
            sub = MPSubscribe(SubscribeOper(), dict(archived))
            mediainfo = None
            try:
                mediainfo = instance._recognize_mediainfo(sub)
            except Exception:
                mediainfo = None
            self._dispatch_mp_event(
                instance,
                EventType.SubscribeComplete,
                {
                    "subscribe_id": str(sid),
                    "subscribe_info": sub.to_dict(),
                    "mediainfo": mediainfo.to_dict() if mediainfo is not None else None,
                },
            )
        except Exception as exc:
            rt.log("warning", f"模拟订阅完成事件失败 id={sid}: {exc}")

    def _run_guard_precheck(self, rt: Any, instance: Any) -> None:
        """对 CC 判定即将完成的电视剧订阅执行完成守卫预判；否决时进入待定（暂停）。"""
        from .compat.core import EventType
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

    def _spawn_delayed_search(self, rt: Any, instance: Any, subscribe_id: str) -> None:
        """手动运行路径下 also 为删除后补搜等短延迟搜索提供定时触发（tick 环境已由原始 Timer 处理）。"""
        try:
            chain = getattr(instance, "_subscribe_chain", None)
            sid = str(subscribe_id or "")
            if chain is None or not sid:
                return
            # 仅当配置开启自动补搜时立即在后台触发（手动路径没有后续 Timer 的 tick 上下文）
            cfg = getattr(instance, "_config", None)
            if cfg is None or not getattr(cfg, "auto_search_when_delete", True):
                return
            import threading

            threading.Timer(8.0, lambda: chain.search(sid=sid)).start()
        except Exception as exc:
            rt.log("warning", f"安排删种后补搜失败 id={subscribe_id}: {exc}")

    # ------------------------------------------------------------------ tick / manual
    def _run_manual(self, context: PluginContext) -> Dict[str, Any]:
        rt = None
        try:
            rt, instance, cfg = self._bootstrap(context)
            if not cfg.get("enabled"):
                return {"status": "idle", "skipped": True, "reason": "plugin_disabled"}
            self._sync_subscription_snapshot(rt)
            self._sync_download_tasks(rt, instance)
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

    def _consume_one_shot_switches(self, rt: Any, cfg: Dict[str, Any], keys: Optional[List[str]] = None) -> None:
        """一次性开关已执行：写回配置复位（CC 配置自身不消费开关，插件主动清理避免重复执行）。

        只复位本次实际执行的开关；未命中的开关保留原值，由后续 tick 继续处理。
        """
        target_keys = list(keys or ["onlyonce", "reset_task", "backfill_best_version_now"])
        flags = [key for key in target_keys if cfg.get(key) and not cfg.get(f"_consumed_{key}")]
        if not flags or rt.context is None:
            return
        try:
            # 宿主 1.6.x 中该网关位于 gateway_configuration（不是 sdk）；consume_switch 会把开关复位并持久化
            from app.modules.plugins.gateway_configuration import PluginConfigurationGateway
            from app.modules.plugins.service import PluginService

            gateway = PluginConfigurationGateway(PluginService(), rt.plugin_id)
            for key in flags:
                try:
                    gateway.consume_switch(key)
                except Exception:
                    continue
        except Exception:
            pass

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

            # 一次性动作：立即运行一次（CC 每次 bootstrap 都会重新执行 init_plugin，
            # 只有 _run_tick 内显式调度 run_all_checks，避免只设置 _onlyonce 却漏跑）
            if cfg.get("onlyonce"):
                rt.log("info", "立即运行一次：开始全量巡检")
                self._sync_subscription_snapshot(rt)
                try:
                    self._sync_download_tasks(rt, instance)
                    instance.run_all_checks()
                finally:
                    # 无论巡检是否成功都复位开关，避免每次 tick 重复触发全量巡检
                    self._consume_one_shot_switches(rt, cfg, ["onlyonce"])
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
            if event_type == "download.deleted":
                return self._handle_download_deleted(rt, instance, data)
            if event_type in {"download.paused", "download.resumed"}:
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
        # 同步快照（重新读取事件处理后的状态），避免下一次 tick 重复触发新增事件或误报状态变更
        snapshot = rt.get_data("sub_snapshot", {}) or {}
        if isinstance(snapshot, dict):
            fresh = oper.get(sid) or subscribe
            snapshot[sid] = {
                "state": str(getattr(fresh, "state", "") or "").upper(),
                "enabled": bool(getattr(fresh, "enabled", True)),
                "title": getattr(fresh, "name", ""),
                "season": getattr(fresh, "season", None),
                "total_episode": int(getattr(fresh, "total_episode", 0) or 0),
                "best_version": bool(getattr(fresh, "best_version", False)),
                "best_version_full": bool(getattr(fresh, "best_version_full", False)),
            }
            rt.save_data("sub_snapshot", snapshot)
        return {"status": "ok", "subscription_id": sid}

    def _handle_download_deleted(self, rt: Any, instance: Any, data: Dict[str, Any]) -> Dict[str, Any]:
        """CineCircuit 手动删种事件 → 清监控任务、恢复缺集并按配置补搜（仅处理订阅来源任务）。"""
        from .compat.chain import DownloaderHelper
        from .compat.core import EventType, MetaInfo, TorrentInfo
        from .compat.oper import SubscribeOper, is_subscription_download_task, resolve_subscription_for_task

        torrent_hash = str(data.get("task_id") or data.get("hash") or "").strip().lower()
        downloader_id = str(data.get("downloader_id") or "").strip()
        if not torrent_hash:
            return {"status": "ignored", "reason": "missing_hash"}
        monitored = rt.get_data("torrents", {}).get(torrent_hash)
        if not isinstance(monitored, dict):
            return {"status": "ignored", "reason": "not_monitored"}
        helper = DownloaderHelper()
        task = None
        for item in helper.list_tasks(limit=500):
            if str(item.get("hash") or "").strip().lower() == torrent_hash:
                task = item
                break
        if task is None:
            return {"status": "ignored", "reason": "not_subscription_task"}
        if not is_subscription_download_task(task):
            return {"status": "ignored", "reason": "not_subscription_task"}
        oper = SubscribeOper()
        subscribe, sub_id = resolve_subscription_for_task(task, oper)
        if subscribe is None or not sub_id:
            return {"status": "ignored", "reason": "subscription_missing"}
        episodes = self._episodes_from_task(task, task.get("media") if isinstance(task.get("media"), dict) else {})
        torrent_info = TorrentInfo(
            hash=torrent_hash,
            title=str(task.get("name") or ""),
            name=str(task.get("name") or ""),
            description=str(task.get("name") or ""),
            enclosure=str(task.get("tracker_url") or task.get("download_url") or task.get("magnet") or "") or None,
            site_name=str(task.get("site_name") or (task.get("media") or {}).get("site_name") or ""),
            episode_list=episodes,
            pri_order=0,
        )
        context_obj = SimpleNamespace(
            torrent_info=torrent_info,
            media_info=None,
            meta_info=MetaInfo(title=str(task.get("name") or "")),
        )
        self._dispatch_mp_event(
            instance,
            EventType.DownloadAdded,
            {
                "hash": torrent_hash,
                "source": "Subscribe|" + __import__("json").dumps({"id": sub_id}, ensure_ascii=False),
                "downloader": downloader_id or str(task.get("downloader_id") or ""),
                "episodes": episodes,
                "context": context_obj,
            },
        )
        # CC 自身已把任务从下载器删除且会清理任务媒体元数据：登记种子任务以便按"手动删除"善后
        monitor = getattr(instance, "_modules", {}).get("download_monitor")
        cleanup = getattr(instance, "_modules", {}).get("torrent_cleanup")
        if monitor is not None and cleanup is not None:
            try:
                monitor._init_torrent_task(torrent_info)
            except Exception:
                pass
            cfg = getattr(instance, "_config", None)
            manual_enabled = bool(
                cfg is not None
                and getattr(cfg, "download_monitor_enabled", False)
                and getattr(cfg, "manual_delete_listen", False)
            )
            try:
                if manual_enabled:
                    cleanup.handle_torrent_deleted(
                        subscribe,
                        torrent_hash,
                        reason="manual",
                        delete_from_downloader=False,
                        # 删种后自动补搜：仅在下载管理启用且配置开启时传 True（内部在 cleanup 已按需判断）
                        search_enabled=bool(getattr(cfg, "auto_search_when_delete", True)) and bool(cfg and getattr(cfg, "download_monitor_enabled", False)),
                    )
                else:
                    cleanup._clean_torrent_task(torrent_hash)
                    cleanup._clean_subscribe_torrent_task(sub_id, torrent_hash)
                    monitor.clear_download_pending(sub_id, torrent_hash)
            except Exception as exc:
                rt.log("warning", f"手动删种善后处理失败 hash={torrent_hash}: {exc}")
        return {"status": "ok", "subscription_id": sub_id, "hash": torrent_hash}

    def _handle_organizer_completed(self, rt: Any, instance: Any, data: Dict[str, Any]) -> Dict[str, Any]:
        from .compat.core import Event, EventType, MediaInfo, MetaInfo
        from .compat.oper import _query_success_histories, _from_organizer_row

        destination = str(data.get("destination") or data.get("path") or "")
        item_name = str(data.get("item_name") or data.get("title") or "")
        # organizer.completed 的 items 数组携带相对媒体路径；优先用相对路径片段匹配
        rel_paths: List[str] = []
        for item in data.get("items") or []:
            if isinstance(item, dict):
                rel = str(item.get("relative_media_path") or item.get("media_path") or "")
                if rel:
                    rel_paths.append(rel)
        rows = list(_query_success_histories(200))
        record = None
        for row in rows:
            row_dest = str(getattr(row, "destination", "") or "")
            row_name = str(getattr(row, "item_name", "") or "")
            if destination and row_dest != destination:
                if not any(rel and (row_dest.endswith(rel.lstrip("/")) or rel in row_dest) for rel in rel_paths):
                    continue
            if item_name and row_name and row_name != item_name and item_name not in row_dest:
                if not any(item_name in str(getattr(row, "media_summary", "")) for _ in (0,)):
                    continue
            record = _from_organizer_row(row)
            break
        subscribe_id = str(record.subscription_id) if record else str(data.get("subscription_id") or "")
        download_hash = str(record.download_hash) if record else ""
        # 事件本身不带 hash 时按信息识别兜底：仅按媒体身份匹配最近成功整理记录（时间窗内）
        if not record and subscribe_id:
            record = self._match_organizer_record_by_identity(rows, subscribe_id, item_name)
            if record is not None:
                download_hash = str(record.download_hash)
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

    @staticmethod
    def _match_organizer_record_by_identity(rows: Any, subscribe_id: str, item_name: str = "") -> Any:
        """整理完成事件缺 hash/路径时，按订阅身份匹配最近的同订阅成功整理记录。"""
        from .compat.oper import SubscribeOper, _from_organizer_row

        try:
            subscribe = SubscribeOper().get(subscribe_id)
        except Exception:
            subscribe = None
        if subscribe is None:
            return None
        target_source = str(subscribe.media_source.value if hasattr(subscribe.media_source, "value") else subscribe.media_source)
        target_id = str(subscribe.media_id)
        for row in rows:
            if not getattr(row, "subscription_id", None):
                continue
            if str(getattr(row, "subscription_id", "")) != str(subscribe_id):
                continue
            record = _from_organizer_row(row)
            # record.source_key 已是 CC 规范（tmdb/douban...）；media_id 为媒体身份 ID
            record_source = str(getattr(record, "source_key", "") or "")
            record_id = str(getattr(record, "media_id", "") or "")
            if target_source and record_source and record_source != target_source:
                continue
            if target_id and record_id and record_id != target_id:
                continue
            return record
        return None

