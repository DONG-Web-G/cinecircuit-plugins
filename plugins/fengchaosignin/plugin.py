"""蜂巢论坛签到（CineCircuit 移植版）。

移植自 MoviePilot 插件 ``madrays/plugins.v3/fengchaosignin`` v3.1.10：
签到、PT 人生快照同步、圈子资格通知、签到历史、失败重试、论坛通知 Webhook
（注册与接收）、手动 API 与详情页均保持原有行为；仅按 CineCircuit 插件平台
差异做了等价适配（调度、状态存储、Webhook 入口与通知发送方式）。
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import math
import random
import re
import time
import uuid
import zlib
from datetime import datetime, timedelta, timezone
from secrets import compare_digest
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlencode, urlparse, urlunparse

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
    PluginHttpResponse,
)

from .client import FengchaoClient
from .common import (
    DEFAULT_CRON,
    DEFAULT_TIMED_UPDATE_CRON,
    LOCAL_STATS_RETRY_DELAYS_SECONDS,
    LOGGER,
    PLUGIN_ID,
    PLUGIN_VERSION,
    SIGNIN_JITTER_SECONDS,
    SYNC_JITTER_SECONDS,
    MoviePilotStatsNotReady,
    cc_version,
    epoch,
    format_bytes,
    format_local_time,
    format_reward,
    get_system_proxy,
    local_now,
    local_timezone,
    next_cron_time,
    parse_bonus_value,
    parse_iso_datetime,
    parse_size_bytes,
    prev_cron_time,
    resolve_api_base,
    resolve_instance_id,
    safe_bonus,
    safe_config_bool,
    safe_config_int,
    safe_cron,
    safe_nonnegative_int,
    safe_positive_int,
    safe_uuid4,
    utc_now,
)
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
    if not safe_config_bool(config.get("enabled", True), True):
        errors.append("请先在插件配置中开启「启用蜂巢」")
    if safe_config_bool(config.get("webhook_enabled", False), False):
        public_url = str(config.get("webhook_public_url") or "").strip()
        try:
            parsed = urlparse(public_url)
            valid_url = (
                parsed.scheme == "https"
                and bool(parsed.netloc)
                and not parsed.username
                and not parsed.password
                and not parsed.query
                and not parsed.fragment
            )
        except Exception:
            valid_url = False
        if not valid_url:
            errors.append(
                "开启「接收论坛通知」后需填写有效的「公网地址（CineCircuit 外网访问地址）」（HTTPS）"
            )
        webhook_key = str(config.get("webhook_mp_api_key") or "").strip()
        if len(webhook_key) < 16 or len(webhook_key) > 512:
            errors.append(
                "开启「接收论坛通知」后需填写 16-512 位的「Webhook 派生密钥（原 MoviePilot APIKEY）」"
            )
    return errors

EVENT_TICK = "fengchaosignin.tick"
STATE_NAMESPACE = PLUGIN_ID
_COMPRESS_THRESHOLD_BYTES = 180_000
_WEBHOOK_TICK_HORIZON_SECONDS = 3600
RUN_RECORDS_LIMIT = 100
RUN_RECORDS_MAX_AGE_DAYS = 30


class _WebhookError(Exception):
    """Internal replacement for FastAPI HTTPException in webhook handling."""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = int(status_code)
        self.detail = str(detail)


def _pack_state(value: Any) -> Any:
    """Store large JSON values compressed so they stay under the 256 KiB limit."""
    if value is None:
        return None
    try:
        encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    except (TypeError, ValueError):
        return None
    if len(encoded.encode("utf-8")) <= _COMPRESS_THRESHOLD_BYTES:
        return value
    compressed = zlib.compress(encoded.encode("utf-8"), 6)
    return {"__fengchao_z__": base64.b64encode(compressed).decode("ascii")}


def _unpack_state(value: Any) -> Any:
    if isinstance(value, dict) and set(value.keys()) == {"__fengchao_z__"}:
        try:
            raw = base64.b64decode(str(value.get("__fengchao_z__") or ""))
            return json.loads(zlib.decompress(raw).decode("utf-8"))
        except Exception:
            return None
    return value


def _allow_plugin_notifications(context: PluginContext) -> None:
    """插件已按自身配置确认通知开启时，避免宿主因配置默认值/别名未落库而误判关闭。"""
    gateway = getattr(context, "notifications", None)
    if gateway is not None and hasattr(gateway, "enabled"):
        gateway.enabled = True


class FengchaoSigninPlugin(PluginBase):
    """蜂巢论坛签到：每日签到、PT 人生快照同步与论坛通知。"""

    manifest = manifest

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))
    api_action_timeouts = {
        "fengchao_test": 40,
        "fengchao_checkin": 70,
        "fengchao_sync": 70,
        "fengchao_status": 15,
        "page": 15,
    }
    disabled_read_actions = ("fengchao_status", "page")

    def __init__(self) -> None:
        # 单次调用内的临时状态（CineCircuit 每次执行都会创建新的插件实例）
        self._instance_id = ""
        self._current_retry = 0
        self._timed_update_current_retry = 0
        self._current_batch_id: Optional[str] = None
        self._last_push_time: Optional[str] = None
        self._signing_in = False
        self._pushing_stats = False

    # ------------------------------------------------------------------ 配置 / 状态
    @staticmethod
    def _state(context: PluginContext):
        return context.state.scoped(STATE_NAMESPACE)

    @staticmethod
    def _settings(context: PluginContext) -> Dict[str, Any]:
        config = dict(context.config or {})
        notify_value = config.get("notification_enabled", config.get("notify", True))
        return {
            "enabled": safe_config_bool(config.get("enabled", True), True),
            "notify": safe_config_bool(notify_value, True),
            "cron": safe_cron(config.get("cron", DEFAULT_CRON), DEFAULT_CRON),
            "api_key": str(config.get("api_key") or "").strip(),
            "instance_id": safe_uuid4(config.get("instance_id")),
            "history_days": safe_config_int(config.get("history_days", 30), 30, 1, 3650),
            "retry_count": safe_config_int(config.get("retry_count", 1), 1, 0, 10),
            "retry_interval": safe_config_int(config.get("retry_interval", 2), 2, 1, 24),
            "mp_push_enabled": safe_config_bool(config.get("mp_push_enabled", True), True),
            "mp_push_interval": safe_config_int(config.get("mp_push_interval", 1), 1, 1, 7),
            "use_proxy": safe_config_bool(config.get("use_proxy", False), False),
            "timed_update_enabled": safe_config_bool(config.get("timed_update_enabled", True), True),
            "timed_update_cron": safe_cron(
                config.get("timed_update_cron", DEFAULT_TIMED_UPDATE_CRON), DEFAULT_TIMED_UPDATE_CRON
            ),
            "timed_update_retry_count": safe_config_int(
                config.get("timed_update_retry_count", 1), 1, 0, 10
            ),
            "timed_update_retry_interval": safe_config_int(
                config.get("timed_update_retry_interval", 2), 2, 1, 24
            ),
            "webhook_enabled": safe_config_bool(config.get("webhook_enabled", False), False),
            "webhook_system_notification": safe_config_bool(
                config.get("webhook_system_notification", True), True
            ),
            "webhook_reply_notification": safe_config_bool(
                config.get("webhook_reply_notification", True), True
            ),
            "webhook_private_message": safe_config_bool(
                config.get("webhook_private_message", True), True
            ),
            "webhook_public_url": str(config.get("webhook_public_url") or "").strip(),
            "webhook_mp_api_key": str(config.get("webhook_mp_api_key") or "").strip(),
        }

    def _get(self, state: Any, key: str, default: Any = None) -> Any:
        try:
            value = state.get(key, default)
        except Exception:
            return default
        value = _unpack_state(value)
        return default if value is None and default is not None else value

    @staticmethod
    def _set(state: Any, key: str, value: Any) -> None:
        state.set(key, _pack_state(value))

    def _prepare_identity(self, context: PluginContext, cfg: Dict[str, Any], state: Any) -> str:
        """Port of ``init_plugin`` identity/key handling (state copy is authoritative)."""
        api_key = cfg["api_key"]
        previous_key_prefix = str(self._get(state, "api_key_prefix", "") or "")
        previous_key_fingerprint = str(self._get(state, "api_key_fingerprint", "") or "")
        current_key_fingerprint = (
            hashlib.sha256(api_key.encode("utf-8")).hexdigest() if api_key else ""
        )
        configured_instance_id = safe_uuid4(cfg.get("instance_id"))
        persisted_instance_id = safe_uuid4(self._get(state, "instance_id", ""))
        key_changed = bool(
            current_key_fingerprint
            and (
                (
                    previous_key_fingerprint
                    and previous_key_fingerprint != current_key_fingerprint
                )
                or (
                    not previous_key_fingerprint
                    and previous_key_prefix
                    and previous_key_prefix != api_key[:20]
                )
            )
        )
        instance_id = resolve_instance_id(
            configured_instance_id, persisted_instance_id, key_changed
        )
        if key_changed:
            # 同一宿主切换到另一个论坛账号时，旧的实例 UUID 不能复用。
            for cache_key in ("last_status", "last_push_time", "last_push_result", "last_sync_request"):
                state.set(cache_key, None)
        elif (
            configured_instance_id
            and persisted_instance_id
            and configured_instance_id != persisted_instance_id
        ):
            context.logger.info("检测到实例标识持久化副本不一致，使用插件数据副本修正配置")
        self._instance_id = instance_id or str(uuid.uuid4())
        self._set(state, "instance_id", self._instance_id)
        if api_key:
            self._set(state, "api_key_fingerprint", current_key_fingerprint)
            state.set("api_key_prefix", None)
        return self._instance_id

    # ------------------------------------------------------------------ 通知
    async def _send_notification(
        self, context: PluginContext, cfg: Dict[str, Any], title: str, text: str
    ) -> str:
        """Submit a result notification and return an explicit delivery state."""
        if not cfg["notify"]:
            return "未发送（结果通知已关闭）"
        try:
            _allow_plugin_notifications(context)
            result = await context.notifications.send(title, text)
            if isinstance(result, dict) and result.get("skipped"):
                return f"未发送（{result.get('reason') or '插件通知开关未开启'}）"
            return "已提交 CineCircuit 通知链"
        except Exception as exc:
            context.logger.error("[蜂巢通知] 提交失败 | 标题=%s | 原因=%s", title, exc)
            return "提交失败（详见错误日志）"

    # ------------------------------------------------------------------ API 请求
    async def _api_request(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        method: str,
        path: str,
        payload: Optional[Dict[str, Any]] = None,
    ) -> Any:
        del context, state
        proxy_url = get_system_proxy() if cfg["use_proxy"] else None
        client = FengchaoClient(
            api_key=cfg["api_key"],
            instance_id=self._instance_id,
            use_proxy=cfg["use_proxy"],
            proxy_url=proxy_url,
            host_version=cc_version(),
        )
        return await asyncio.to_thread(client.request, method, path, payload)

    # ------------------------------------------------------------------ 调度辅助
    @staticmethod
    def _next_cron_jittered(expression: str, jitter_seconds: int, after: datetime) -> float:
        try:
            base = next_cron_time(expression, after)
        except Exception as exc:
            LOGGER.warning("计算下次执行时间失败（%s）：%s", expression, exc)
            base = after + timedelta(days=1)
        return epoch(base) + random.uniform(0, max(0, int(jitter_seconds)))

    def _consume_switches(self, context: PluginContext) -> Dict[str, bool]:
        consumed = {
            "onlyonce": False,
            "update_info_now": False,
            "force_refresh": False,
            "webhook_test_now": False,
            "run_once": False,
        }
        try:
            gateway = context.sdk.require("configuration")
        except Exception:
            gateway = None
        if gateway is None:
            return consumed
        for key in list(consumed.keys()):
            try:
                consumed[key] = bool(gateway.consume_switch(key))
            except Exception:
                consumed[key] = False
        return consumed

    def _collect_one_shot(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        now: float,
        *,
        explicit_wake: bool,
    ) -> Dict[str, bool]:
        consumed = self._consume_switches(context)
        explicit_wake = explicit_wake or bool(consumed.get("run_once"))
        pending = self._get(state, "pending", {})
        if not isinstance(pending, dict):
            pending = {}
        changed = False

        run_info_now = bool(consumed.get("update_info_now"))
        run_signin_now = bool(consumed.get("onlyonce"))
        if run_info_now or run_signin_now:
            if run_info_now and run_signin_now:
                context.logger.info("[蜂巢任务] 已安排串行执行 PT 人生同步与签到")
            elif run_info_now:
                context.logger.info("蜂巢插件：立即同步 PT 人生")
            else:
                context.logger.info("[蜂巢任务] 已安排立即执行一次签到和按需 PT 人生同步")
            due = now + 3
            existing = float(pending.get("manual_due") or 0)
            pending["manual_due"] = min(existing, due) if existing > now else due
            if run_info_now:
                pending["manual_sync"] = True
            if run_signin_now:
                pending["manual_signin"] = True
            changed = True

        if consumed.get("force_refresh"):
            context.logger.info("蜂巢插件：强制刷新论坛信息")
            due = now + 3
            existing = float(pending.get("force_refresh_due") or 0)
            pending["force_refresh_due"] = min(existing, due) if existing > now else due
            changed = True

        previously_registered = bool(self._get(state, "webhook_registered", False))
        previous_fingerprint = str(self._get(state, "webhook_registration_fingerprint", "") or "")
        verified_fingerprint = str(self._get(state, "webhook_verified_fingerprint", "") or "")
        checked_fingerprint = str(self._get(state, "webhook_checked_fingerprint", "") or "")
        try:
            current_fingerprint = self._webhook_registration_fingerprint(cfg, state)
        except Exception:
            current_fingerprint = ""
        test_now = bool(consumed.get("webhook_test_now"))
        if cfg["webhook_enabled"]:
            config_changed = (
                not previously_registered or current_fingerprint != previous_fingerprint
            )
            verification_pending = (
                not current_fingerprint or current_fingerprint != verified_fingerprint
            )
            needed = config_changed or verification_pending
        else:
            verification_pending = False
            needed = (not cfg["webhook_enabled"]) and previously_registered
        schedule_webhook = test_now or (
            needed
            and (explicit_wake or current_fingerprint != checked_fingerprint)
        )
        if schedule_webhook:
            due = now + 5
            existing = float(pending.get("webhook_due") or 0)
            send_test = bool(
                cfg["webhook_enabled"] and (test_now or verification_pending)
            )
            if existing > now:
                pending["webhook_due"] = min(existing, due)
                pending["webhook_send_test"] = bool(
                    pending.get("webhook_send_test")
                ) or send_test
            else:
                pending["webhook_due"] = due
                pending["webhook_send_test"] = send_test
            changed = True
            self._set(state, "webhook_checked_fingerprint", current_fingerprint)

        if changed:
            self._set(state, "pending", pending)
        return consumed

    def _ensure_tick(self, context: PluginContext, cfg: Dict[str, Any], state: Any) -> None:
        """Schedule an internal wake-up event for the nearest future deadline (<= 1h)."""
        now = epoch(utc_now())
        deadlines: List[float] = []
        pending = self._get(state, "pending", {})
        if isinstance(pending, dict):
            for key in ("manual_due", "force_refresh_due", "webhook_due"):
                value = float(pending.get(key) or 0)
                if value > now:
                    deadlines.append(value)
        if cfg["enabled"]:
            retry = self._get(state, "retry", {})
            if isinstance(retry, dict):
                for key in ("signin_at", "sync_at", "local_at"):
                    value = float(retry.get(key) or 0)
                    if value > now:
                        deadlines.append(value)
            sched = self._get(state, "sched", {})
            if isinstance(sched, dict):
                value = float(sched.get("signin_at") or 0)
                if value > now:
                    deadlines.append(value)
                if cfg["timed_update_enabled"]:
                    value = float(sched.get("sync_at") or 0)
                    if value > now:
                        deadlines.append(value)
        if not deadlines:
            return
        target = min(deadlines)
        delta = target - now
        if delta <= 0 or delta > _WEBHOOK_TICK_HORIZON_SECONDS:
            return
        delay = max(1, min(3600, int(math.ceil(delta))))
        try:
            context.jobs.schedule_event(
                EVENT_TICK,
                {"due": [int(target)]},
                key=f"tick-{int(target)}",
                delay_seconds=delay,
                survive_restart=True,
            )
        except Exception as exc:
            context.logger.warning("[蜂巢任务] 安排内部唤醒失败：%s", exc)

    @staticmethod
    def _align_host_cron_occurrence(sched: Dict[str, Any], cfg: Dict[str, Any], now_dt: datetime) -> None:
        """当宿主的 cron 调度触发时，把本次触发的签到目标时间设为该次 cron + 抖动。"""
        occurrence = prev_cron_time(cfg["cron"], now_dt)
        if occurrence is None:
            return
        if (now_dt - occurrence).total_seconds() > 180:
            return
        occ = int(epoch(occurrence))
        if not occ:
            return
        if occ == int(sched.get("signin_occurrence") or 0) or occ == int(sched.get("signin_last") or 0):
            return
        current_at = float(sched.get("signin_at") or 0)
        if occ <= current_at <= occ + SIGNIN_JITTER_SECONDS + 5:
            return
        sched["signin_occurrence"] = occ
        sched["signin_at"] = occ + random.uniform(0, SIGNIN_JITTER_SECONDS)

    # ------------------------------------------------------------------ 入口
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        trigger = str(context.trigger or "manual")
        result = await self._dispatch(context, trigger=trigger, legacy_scheduled=True)
        if trigger == "scheduled" and result.get("status") == "idle":
            # 宿主只对 idle 的计划运行静默丢弃；把无事可做的定时唤醒归一为 idle，
            # 避免在运行记录里产生大量「nothing_due」噪音（与 run_job 事件路径一致）。
            return {"status": "idle", "reason": result.get("reason") or "nothing_due"}
        return result

    async def run_job(self, job: Any, context: PluginContext) -> Dict[str, Any]:
        name = str(getattr(job, "name", "") or "").strip().lower()
        trigger = str(context.trigger or "scheduled")
        if name == "tick":
            return await self._dispatch(context, trigger=trigger, legacy_scheduled=False)
        return await self._dispatch(context, trigger=trigger, legacy_scheduled=True)

    async def on_event(self, event: Any, context: PluginContext) -> Dict[str, Any]:
        event_type = str(getattr(event, "type", "") or "")
        if event_type != EVENT_TICK:
            return {"status": "skipped", "reason": "unsupported_event"}
        result = await self._dispatch(
            context, trigger=str(context.trigger or "event"), legacy_scheduled=False
        )
        if result.get("status") == "idle":
            # 事件触发的空闲唤醒不写入运行记录
            return {"status": "pending", "reason": "idle_tick"}
        return result

    async def _dispatch(
        self, context: PluginContext, *, trigger: str, legacy_scheduled: bool
    ) -> Dict[str, Any]:
        cfg = self._settings(context)
        state = self._state(context)
        self._prepare_identity(context, cfg, state)
        now_dt = utc_now()
        now = epoch(now_dt)
        executed: List[str] = []
        results: List[Dict[str, Any]] = []

        # 一次性开关（MP init_plugin 的即时任务安排）
        explicit_wake = trigger == "manual" or any(
            safe_config_bool(context.config.get(key, False), False)
            for key in ("onlyonce", "update_info_now", "force_refresh", "webhook_test_now", "run_once")
        )
        if legacy_scheduled and trigger == "scheduled":
            occurrence = prev_cron_time(cfg["cron"], now_dt)
            if occurrence is None or (now_dt - occurrence).total_seconds() > 180:
                # 非 cron 时刻的 scheduled 运行只可能来自 run_once
                explicit_wake = True
        self._collect_one_shot(context, cfg, state, now, explicit_wake=explicit_wake)

        # 调度簿记（对应 MP init_plugin 中增删 cron 任务）
        sched = self._get(state, "sched", {})
        if not isinstance(sched, dict):
            sched = {}
        prev_enabled = bool(sched.get("enabled"))
        if not cfg["enabled"]:
            if prev_enabled or sched.get("signin_at") or sched.get("sync_at"):
                sched = {
                    "enabled": False,
                    "signin_cron": cfg["cron"],
                    "signin_at": 0,
                    "signin_occurrence": 0,
                    "signin_last": sched.get("signin_last") or 0,
                    "sync_cron": cfg["timed_update_cron"],
                    "sync_at": 0,
                    "timed_enabled": bool(cfg["timed_update_enabled"]),
                }
            else:
                sched.setdefault("enabled", False)
        else:
            if (
                not prev_enabled
                or sched.get("signin_cron") != cfg["cron"]
                or not sched.get("signin_at")
            ):
                sched["signin_cron"] = cfg["cron"]
                sched["signin_at"] = self._next_cron_jittered(
                    cfg["cron"], SIGNIN_JITTER_SECONDS, now_dt
                )
                sched["signin_occurrence"] = 0
            if legacy_scheduled and trigger == "scheduled":
                self._align_host_cron_occurrence(sched, cfg, now_dt)
            if cfg["timed_update_enabled"]:
                if (
                    not prev_enabled
                    or sched.get("sync_cron") != cfg["timed_update_cron"]
                    or not sched.get("sync_at")
                    or not sched.get("timed_enabled")
                ):
                    sched["sync_cron"] = cfg["timed_update_cron"]
                    sched["sync_at"] = self._next_cron_jittered(
                        cfg["timed_update_cron"], SYNC_JITTER_SECONDS, now_dt
                    )
                sched["timed_enabled"] = True
            else:
                sched["sync_at"] = 0
                sched["sync_cron"] = cfg["timed_update_cron"]
                sched["timed_enabled"] = False
            sched["enabled"] = True
        self._set(state, "sched", sched)

        # (a) 即时任务：立即同步 / 立即签到（串行）
        pending = self._get(state, "pending", {})
        if not isinstance(pending, dict):
            pending = {}
        if float(pending.get("manual_due") or 0) and float(pending["manual_due"]) <= now:
            run_pt_life = bool(pending.get("manual_sync"))
            run_signin = bool(pending.get("manual_signin"))
            pending["manual_due"] = 0
            pending["manual_sync"] = False
            pending["manual_signin"] = False
            self._set(state, "pending", pending)
            executed.append("manual")
            executed_api = await self._run_manual_tasks(
                context, cfg, state, run_pt_life=run_pt_life, run_signin=run_signin
            )
            if isinstance(executed_api, list) and executed_api:
                results.extend(executed_api)

        # (b) 强制刷新论坛信息
        pending = self._get(state, "pending", {})
        if isinstance(pending, dict) and float(pending.get("force_refresh_due") or 0) and float(
            pending["force_refresh_due"]
        ) <= now:
            pending["force_refresh_due"] = 0
            self._set(state, "pending", pending)
            executed.append("force_refresh")
            refreshed = await self._force_refresh_info(context, cfg, state)
            results.append({"action": "force_refresh", "ok": bool(refreshed) if refreshed is not None else True})

        # (c) 论坛通知配置同步
        pending = self._get(state, "pending", {})
        if isinstance(pending, dict) and float(pending.get("webhook_due") or 0) and float(
            pending["webhook_due"]
        ) <= now:
            send_test = bool(pending.get("webhook_send_test"))
            pending["webhook_due"] = 0
            pending["webhook_send_test"] = False
            self._set(state, "pending", pending)
            executed.append("webhook_sync")
            wok = await self._sync_notification_webhook(context, cfg, state, send_test=send_test)
            results.append({"action": "webhook_sync", "ok": bool(wok)})

        # (d) 重试与定时任务（仅在“启用蜂巢”开启时）
        if cfg["enabled"]:
            retry = self._get(state, "retry", {})
            if not isinstance(retry, dict):
                retry = {}
            if float(retry.get("signin_at") or 0) and float(retry["signin_at"]) <= now:
                self._current_retry = int(retry.get("signin_current") or 0)
                executed.append("signin_retry")
                ok = await self._signin(context, cfg, state, is_retry=True)
                results.append({"action": "signin_retry", "ok": bool(ok)})

            retry = self._get(state, "retry", {})
            if isinstance(retry, dict) and float(retry.get("sync_at") or 0) and float(
                retry["sync_at"]
            ) <= now:
                self._timed_update_current_retry = int(retry.get("sync_current") or 0)
                batch_id = str(retry.get("sync_batch") or "")
                retry["sync_at"] = 0
                self._set(state, "retry", retry)
                executed.append("sync_retry")
                sync_res = await self._sync_pt_life(
                    context,
                    cfg,
                    state,
                    is_scheduled_run=True,
                    is_retry=True,
                    retry_batch_id=batch_id or None,
                )
                results.append({"action": "sync_retry", "ok": bool(sync_res)})

            retry = self._get(state, "retry", {})
            if isinstance(retry, dict) and float(retry.get("local_at") or 0) and float(
                retry["local_at"]
            ) <= now:
                self._timed_update_current_retry = int(retry.get("sync_current") or 0)
                batch_id = str(retry.get("local_batch") or "")
                attempt = int(retry.get("local_attempt") or 0)
                is_sched = bool(retry.get("local_scheduled_run"))
                retry["local_at"] = 0
                self._set(state, "retry", retry)
                executed.append("local_stats_retry")
                sync_res = await self._sync_pt_life(
                    context,
                    cfg,
                    state,
                    is_scheduled_run=is_sched,
                    is_retry=True,
                    retry_batch_id=batch_id or None,
                    local_retry_attempt=attempt,
                )
                results.append({"action": "local_stats_retry", "ok": bool(sync_res)})

            sched = self._get(state, "sched", {})
            if isinstance(sched, dict) and float(sched.get("signin_at") or 0) and float(
                sched["signin_at"]
            ) <= now:
                self._current_retry = 0
                executed.append("signin")
                ok = await self._signin(context, cfg, state, source="定时任务")
                results.append({"action": "signin", "ok": bool(ok)})
                sched = self._get(state, "sched", {})
                if not isinstance(sched, dict):
                    sched = {}
                next_now = utc_now()
                occurrence = prev_cron_time(cfg["cron"], next_now)
                sched["signin_last"] = int(epoch(occurrence)) if occurrence else 0
                sched["signin_occurrence"] = 0
                sched["signin_cron"] = cfg["cron"]
                sched["signin_at"] = self._next_cron_jittered(
                    cfg["cron"], SIGNIN_JITTER_SECONDS, next_now
                )
                self._set(state, "sched", sched)

            sched = self._get(state, "sched", {})
            if (
                cfg["timed_update_enabled"]
                and isinstance(sched, dict)
                and float(sched.get("sync_at") or 0)
                and float(sched["sync_at"]) <= now
            ):
                executed.append("sync")
                sync_res = await self._sync_pt_life(context, cfg, state, is_scheduled_run=True)
                results.append({"action": "sync", "ok": bool(sync_res)})
                sched = self._get(state, "sched", {})
                if not isinstance(sched, dict):
                    sched = {}
                sched["sync_cron"] = cfg["timed_update_cron"]
                sched["sync_at"] = self._next_cron_jittered(
                    cfg["timed_update_cron"], SYNC_JITTER_SECONDS, utc_now()
                )
                self._set(state, "sched", sched)

        self._ensure_tick(context, cfg, state)
        if executed:
            finished_at = local_now().strftime("%Y-%m-%d %H:%M:%S")
            summary_text = self._describe_execution(results)
            record_status = "failed" if results and all(r.get("ok") is False for r in results) else "ok"
            self._append_run_record(
                state,
                {
                    "id": f"{int(epoch(utc_now()))}-{uuid.uuid4().hex[:8]}",
                    "action": ",".join(executed),
                    "trigger": trigger,
                    "status": record_status,
                    "time": finished_at,
                    "summary": summary_text,
                    "detail": summary_text,
                    "steps": results,
                },
            )
            return {
                # 宿主以 status=completed/failed/skipped/idle/pending 判定运行结果；
                # 原先返回的 ok/partial 会让部分成功的结果被记成未知状态
                "status": "completed" if record_status == "ok" else "failed",
                "record_status": record_status,
                "trigger": trigger,
                "executed": executed,
                "finished_at": finished_at,
                "summary": summary_text,
            }
        return {"status": "idle", "trigger": trigger, "reason": "nothing_due"}

    # ------------------------------------------------------------------ 运行记录 / 统计
    def _describe_execution(self, results: List[Dict[str, Any]]) -> str:
        """把执行步骤翻译成人可读的摘要，供数据统计页展示。"""
        labels = {
            "manual_task": "手动任务",
            "force_refresh": "强制刷新论坛信息",
            "webhook_sync": "论坛通知配置同步",
            "signin_retry": "签到重试",
            "sync_retry": "PT 人生重试",
            "local_stats_retry": "本地统计重试",
            "signin": "每日签到",
            "sync": "PT 人生同步",
        }
        parts: List[str] = []
        for step in results:
            action = str(step.get("action") or "")
            label = labels.get(action, action)
            detail = str(step.get("detail") or "").strip()
            if action == "manual_task":
                # 手动任务由更具体的子步骤（签到/同步）表达，不单独占摘要
                continue
            if step.get("ok") is False:
                parts.append(f"{label}：失败" + (f"（{detail}）" if detail else ""))
            elif detail:
                parts.append(f"{label}：{detail}")
            else:
                parts.append(label)
        seen = set()
        ordered: List[str] = []
        for item in parts:
            if item not in seen:
                seen.add(item)
                ordered.append(item)
        return "、".join(ordered) or "已完成"

    def _append_run_record(self, state: Any, record: Dict[str, Any]) -> None:
        """记录一次有实际动作的执行，供插件数据统计面板展示。"""
        try:
            records = self._get(state, "run_records", []) or []
            if not isinstance(records, list):
                records = []
            records = [item for item in records if isinstance(item, dict)]
            records.insert(0, dict(record))
            # 只保留最近 RUN_RECORDS_LIMIT 条，并丢弃超期/时间非法的记录
            cutoff = utc_now() - timedelta(days=RUN_RECORDS_MAX_AGE_DAYS)
            retained: List[Dict[str, Any]] = []
            for item in records:
                text = str(item.get("time") or "")
                try:
                    when = datetime.strptime(text, "%Y-%m-%d %H:%M:%S").replace(
                        tzinfo=local_timezone()
                    )
                except Exception:
                    continue
                if when.astimezone(timezone.utc) >= cutoff:
                    retained.append(item)
                if len(retained) >= RUN_RECORDS_LIMIT:
                    break
            self._set(state, "run_records", retained)
        except Exception as exc:
            LOGGER.warning("写入插件运行记录失败：%s", exc)

    # ------------------------------------------------------------------ 签到重试 / 同步重试
    def _schedule_retry(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, hours: Optional[float] = None
    ) -> datetime:
        retry_interval = hours if hours is not None else cfg["retry_interval"]
        next_run_time = utc_now() + timedelta(hours=retry_interval)
        retry = self._get(state, "retry", {})
        if not isinstance(retry, dict):
            retry = {}
        retry["signin_at"] = epoch(next_run_time)
        retry["signin_current"] = self._current_retry
        self._set(state, "retry", retry)
        context.logger.info(
            "[蜂巢签到] 已安排重试 | 时间=%s | 进度=%s/%s",
            format_local_time(next_run_time),
            self._current_retry,
            cfg["retry_count"],
        )
        return next_run_time

    async def _send_signin_failure_notification(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        reason: str,
        attempt: int,
    ) -> str:
        retry_info = ""
        retry = self._get(state, "retry", {})
        if isinstance(retry, dict) and float(retry.get("signin_at") or 0) > epoch(utc_now()):
            retry_info = (
                f"🔄 重试信息\n"
                f"• 下次重试：{format_local_time(retry.get('signin_at'))}\n"
                f"• 重试进度：{attempt}/{cfg['retry_count']}\n"
                f"━━━━━━━━━━\n"
            )
        return await self._send_notification(
            context,
            cfg,
            title="【❌ 蜂巢签到失败】",
            text=(
                f"📢 执行结果\n"
                f"━━━━━━━━━━\n"
                f"🕐 时间：{local_now().strftime('%Y-%m-%d %H:%M:%S')}\n"
                f"❌ 状态：签到请求失败\n"
                f"💬 原因：{reason}\n"
                f"━━━━━━━━━━\n"
                f"{retry_info}"
            ),
        )

    def _schedule_info_update_retry(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, batch_id: str
    ) -> Optional[datetime]:
        retry_interval_hours = cfg["timed_update_retry_interval"]
        if retry_interval_hours <= 0:
            context.logger.warning("信息更新重试间隔配置为0或负数，不安排重试")
            return None
        next_run_time = utc_now() + timedelta(hours=retry_interval_hours)
        retry = self._get(state, "retry", {})
        if not isinstance(retry, dict):
            retry = {}
        retry["sync_at"] = epoch(next_run_time)
        retry["sync_batch"] = batch_id
        retry["sync_current"] = self._timed_update_current_retry
        self._set(state, "retry", retry)
        context.logger.info(
            "[蜂巢 PT 人生] 已安排重试 | 时间=%s | 进度=%s/%s",
            format_local_time(next_run_time),
            self._timed_update_current_retry,
            cfg["timed_update_retry_count"],
        )
        return next_run_time

    def _schedule_local_stats_retry(
        self,
        context: PluginContext,
        state: Any,
        batch_id: str,
        attempt: int,
        is_scheduled_run: bool,
    ) -> bool:
        if attempt < 1 or attempt > len(LOCAL_STATS_RETRY_DELAYS_SECONDS):
            return False
        delay_seconds = LOCAL_STATS_RETRY_DELAYS_SECONDS[attempt - 1]
        next_run_time = utc_now() + timedelta(seconds=delay_seconds)
        retry = self._get(state, "retry", {})
        if not isinstance(retry, dict):
            retry = {}
        retry["local_at"] = epoch(next_run_time)
        retry["local_batch"] = batch_id
        retry["local_attempt"] = attempt
        retry["local_scheduled_run"] = bool(is_scheduled_run)
        self._set(state, "retry", retry)
        context.logger.info(
            "[蜂巢 PT 人生] 等待 MoviePilot 站点统计 | 下次=%s | 进度=%s/%s",
            format_local_time(next_run_time),
            attempt,
            len(LOCAL_STATS_RETRY_DELAYS_SECONDS),
        )
        return True

    async def _send_info_update_failure_notification(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, reason: str
    ) -> str:
        retry_info = ""
        retry = self._get(state, "retry", {})
        if isinstance(retry, dict) and float(retry.get("sync_at") or 0) > epoch(utc_now()):
            retry_info = (
                f"🔄 重试信息\n"
                f"• 下次重试：{format_local_time(retry.get('sync_at'))}\n"
                f"• 重试进度：{self._timed_update_current_retry}/{cfg['timed_update_retry_count']}\n"
                f"━━━━━━━━━━\n"
            )
        return await self._send_notification(
            context,
            cfg,
            title="【❌ 蜂巢信息定时更新失败】",
            text=(
                f"📢 执行结果\n"
                f"━━━━━━━━━━\n"
                f"🕐 时间：{local_now().strftime('%Y-%m-%d %H:%M:%S')}\n"
                f"❌ 状态：PT 人生同步失败\n"
                f"💬 原因：{reason}\n"
                f"━━━━━━━━━━\n"
                f"{retry_info}"
            ),
        )

    # ------------------------------------------------------------------ PT 人生同步
    async def _sync_pt_life(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        is_scheduled_run: bool = False,
        is_retry: bool = False,
        retry_batch_id: Optional[str] = None,
        local_retry_attempt: int = 0,
    ) -> Any:
        """手动/定时同步：只上传本地统计模型生成的 PT 人生快照。"""
        started_monotonic = time.monotonic()
        trigger = "延迟重试" if is_retry else ("定时任务" if is_scheduled_run else "立即执行")
        context.logger.info("[蜂巢 PT 人生] 开始 | 触发=%s", trigger)
        if is_scheduled_run and not is_retry:
            self._timed_update_current_retry = 0
            retry = self._get(state, "retry", {})
            if isinstance(retry, dict):
                retry["sync_current"] = 0
                self._set(state, "retry", retry)
        if not cfg["api_key"]:
            retry = self._get(state, "retry", {})
            if isinstance(retry, dict):
                retry["sync_at"] = 0
                retry["local_at"] = 0
                self._set(state, "retry", retry)
            reason = "未配置 MP 专用 API Key，请先在论坛“隐秘的角落”生成并粘贴"
            notification_status = (
                await self._send_info_update_failure_notification(context, cfg, state, reason)
                if is_scheduled_run
                else "未触发（立即执行）"
            )
            context.logger.warning(
                "[蜂巢 PT 人生] 未执行 | 原因=%s | 通知=%s", reason, notification_status
            )
            return False
        if not cfg["mp_push_enabled"]:
            retry = self._get(state, "retry", {})
            if isinstance(retry, dict):
                retry["sync_at"] = 0
                retry["local_at"] = 0
                self._set(state, "retry", retry)
            context.logger.info("[蜂巢 PT 人生] 未执行 | 原因=设置中已关闭 PT 人生同步")
            return False
        batch_id = retry_batch_id or (
            f"{self._instance_id}-{utc_now().strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:12]}"
        )
        try:
            result = await self._push_stats_with_retries(
                context, cfg, state, retry_count=0, batch_id=batch_id
            )
            try:
                status = await self._api_request(
                    context, cfg, state, "GET", "/api/integrations/moviepilot/v1/status"
                )
                status = await self._sync_if_requested(context, cfg, state, status)
                await self._notify_status_transition(context, cfg, state, status)
            except Exception as status_error:
                context.logger.warning("读取蜂巢 PT 资格状态失败: %s", status_error)
            self._timed_update_current_retry = 0
            retry = self._get(state, "retry", {})
            if not isinstance(retry, dict):
                retry = {}
            retry["sync_at"] = 0
            retry["sync_current"] = 0
            retry["sync_batch"] = ""
            retry["local_at"] = 0
            retry["local_batch"] = ""
            retry["local_attempt"] = 0
            retry["local_scheduled_run"] = False
            self._set(state, "retry", retry)
            site_count = result.get("siteCount", 0) if isinstance(result, dict) else 0
            notification_status = await self._send_notification(
                context,
                cfg,
                title="【✅ 蜂巢 PT 人生同步成功】",
                text=f"已上传 {site_count} 个站点的最新快照。",
            )
            context.logger.info(
                "[蜂巢 PT 人生] 成功 | 站点=%s | 耗时=%.1f 秒 | 通知=%s",
                site_count,
                time.monotonic() - started_monotonic,
                notification_status,
            )
            return result
        except Exception as exc:
            if isinstance(exc, MoviePilotStatsNotReady):
                next_attempt = local_retry_attempt + 1
                if self._schedule_local_stats_retry(context, state, batch_id, next_attempt, is_scheduled_run):
                    return False
            retry = self._get(state, "retry", {})
            if not isinstance(retry, dict):
                retry = {}
            retry["local_at"] = 0
            retry["local_attempt"] = 0
            self._set(state, "retry", retry)
            next_retry_time = None
            if is_scheduled_run and self._timed_update_current_retry < cfg["timed_update_retry_count"]:
                self._timed_update_current_retry += 1
                try:
                    next_retry_time = self._schedule_info_update_retry(context, cfg, state, batch_id)
                except Exception as schedule_error:
                    self._timed_update_current_retry -= 1
                    context.logger.error(
                        "[蜂巢 PT 人生] 安排延迟重试失败 | 原因=%s", schedule_error
                    )
            retry = self._get(state, "retry", {})
            if not isinstance(retry, dict):
                retry = {}
            retry["sync_current"] = self._timed_update_current_retry
            if next_retry_time is None:
                retry["sync_at"] = 0
            self._set(state, "retry", retry)
            notification_status = await self._send_info_update_failure_notification(
                context, cfg, state, str(exc)
            )
            context.logger.error(
                "[蜂巢 PT 人生] 失败 | 触发=%s | 耗时=%.1f 秒 | 下次重试=%s | 通知=%s | 原因=%s",
                trigger,
                time.monotonic() - started_monotonic,
                format_local_time(next_retry_time),
                notification_status,
                exc,
            )
            return False

    async def _push_stats_with_retries(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        retry_count: Optional[int] = None,
        retry_interval: Optional[int] = None,
        batch_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """上传 PT 人生快照，并复用原插件的失败重试设置。"""
        if self._pushing_stats:
            context.logger.info("已有 PT 人生同步任务在执行，复用最近结果")
            cached = self._get(state, "last_push_result", None)
            if isinstance(cached, dict):
                return cached
            raise RuntimeError("已有 PT 人生同步任务正在执行")
        self._pushing_stats = True
        owns_batch_id = not bool(self._current_batch_id)
        if owns_batch_id:
            started = utc_now()
            self._current_batch_id = batch_id or (
                f"{self._instance_id}-{started.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:12]}"
            )
        configured_retries = cfg["retry_count"] if retry_count is None else retry_count
        configured_interval = cfg["retry_interval"] if retry_interval is None else retry_interval
        max_attempts = max(1, int(configured_retries or 0) + 1)
        last_error: Optional[Exception] = None
        try:
            for attempt in range(max_attempts):
                try:
                    return await self._api_push_stats(context, cfg, state)
                except Exception as exc:
                    last_error = exc
                    if attempt + 1 >= max_attempts:
                        raise
                    base_delay = min(max(1, int(configured_interval or 1)) * 60, 900)
                    delay = min(base_delay * (2 ** attempt), 1800)
                    context.logger.warning("蜂巢 PT 人生同步第 %s 次失败，将重试：%s", attempt + 1, exc)
                    await asyncio.sleep(delay + random.uniform(0, min(30, delay * 0.1)))
            raise last_error or RuntimeError("蜂巢 PT 人生同步失败")
        finally:
            self._pushing_stats = False
            if owns_batch_id:
                self._current_batch_id = None

    async def _api_push_stats(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> Dict[str, Any]:
        raw = await self._get_site_statistics(context) or {}
        managed = raw.get("managed") if isinstance(raw, dict) else {}
        if not isinstance(managed, dict):
            managed = {}
        normalized = []
        for site in (raw.get("sites", []) if isinstance(raw, dict) else [])[:200]:
            if not isinstance(site, dict) or not site.get("name") or site.get("error"):
                continue
            config = managed.get(str(site.get("name"))) or {}
            normalized.append(
                {
                    "name": str(site.get("name")),
                    "domain": str(config.get("url") or ""),
                    "mpSiteId": str(config.get("id") or ""),
                    "siteUserId": str(site.get("userid") or ""),
                    "username": str(site.get("username") or ""),
                    "userLevel": str(site.get("user_level") or ""),
                    "upload": safe_nonnegative_int(site.get("upload")),
                    "download": safe_nonnegative_int(site.get("download")),
                    "bonus": safe_bonus(site.get("bonus")),
                    "seeding": safe_nonnegative_int(site.get("seeding")),
                    "seedingSize": safe_nonnegative_int(site.get("seeding_size")),
                    "joinAt": str(site.get("join_at") or ""),
                }
            )
        if not normalized:
            raise MoviePilotStatsNotReady("MoviePilot 站点统计尚未加载，请稍后重试")
        now = utc_now().isoformat()
        result = await self._api_request(
            context,
            cfg,
            state,
            "PUT",
            "/api/integrations/moviepilot/v1/pt-life/snapshot",
            {
                "schemaVersion": 2,
                "instanceId": self._instance_id,
                "pluginVersion": PLUGIN_VERSION,
                "moviePilotVersion": cc_version(),
                "clientBatchId": self._current_batch_id or f"{self._instance_id}-{now[:19]}",
                "collectedAt": now,
                "sites": normalized,
            },
        )
        last_push_time = local_now().strftime("%Y-%m-%d %H:%M:%S")
        self._last_push_time = last_push_time
        self._set(state, "last_push_time", last_push_time)
        self._set(state, "last_push_result", result if isinstance(result, dict) else {})
        return result if isinstance(result, dict) else {}

    @staticmethod
    def _load_pt_instances() -> List[Dict[str, Any]]:
        try:
            from app.modules.config.service import ConfigService

            rows = ConfigService().get_source_instances(provider="pt", redact=False)
            return list(rows or [])
        except Exception as exc:
            LOGGER.warning("读取本地 PT 站点实例失败：%s", exc)
            return []

    async def _get_site_statistics(self, context: PluginContext) -> Optional[Dict[str, Any]]:
        """读取本地 PT 站点统计（优先官方 sites.list_statistics，失败时回退 ConfigService 并解析 account_statistics）。"""
        try:
            sites_api = getattr(context, "sites", None)
            configured_items: List[Dict[str, Any]] = []
            if sites_api is not None and hasattr(sites_api, "configurations"):
                try:
                    configurations = await sites_api.configurations()
                    configured_items = [
                        item
                        for item in (configurations.get("items") or [])
                        if isinstance(item, dict)
                    ]
                except Exception as exc:
                    context.logger.warning("[蜂巢 PT 人生] 读取 PT 站点配置失败：%s", exc)
                    configured_items = []
            cfg_by_uid = {
                str(item.get("id") or item.get("uid") or ""): item
                for item in configured_items
                if item.get("id") or item.get("uid")
            }
            cfg_by_name = {
                str(item.get("name") or "").strip(): item
                for item in configured_items
                if str(item.get("name") or "").strip()
            }

            if sites_api is not None and hasattr(sites_api, "list_statistics"):
                try:
                    gateway_res = await sites_api.list_statistics()
                    gateway_items = (
                        gateway_res.get("items")
                        if isinstance(gateway_res, dict)
                        else gateway_res
                    )
                except Exception as exc:
                    context.logger.warning("[蜂巢 PT 人生] 调用站点统计网关失败，回退本地读取：%s", exc)
                    gateway_items = None
                if isinstance(gateway_items, list) and gateway_items:
                    gw_sites: List[Dict[str, Any]] = []
                    gw_managed: Dict[str, Dict[str, str]] = {}
                    gw_seen = set()
                    for item in gateway_items:
                        if not isinstance(item, dict) or item.get("enabled") is False:
                            continue
                        uid = str(item.get("site_id") or item.get("id") or "").strip()
                        name = str(item.get("site_name") or item.get("name") or uid).strip()
                        if not name or name in gw_seen:
                            continue
                        uploaded = parse_size_bytes(item.get("uploaded"))
                        downloaded = parse_size_bytes(item.get("downloaded"))
                        bonus = parse_bonus_value(item.get("bonus"))
                        if uploaded is None and downloaded is None and bonus is None:
                            continue
                        gw_seen.add(name)
                        seeding_raw = (
                            item.get("seeding_count")
                            if item.get("seeding_count") is not None
                            else item.get("seeding")
                        )
                        gw_sites.append(
                            {
                                "name": name,
                                "userid": str(item.get("userid") or item.get("user_id") or ""),
                                "username": str(item.get("username") or ""),
                                "user_level": str(
                                    item.get("user_level") or item.get("userLevel") or ""
                                ),
                                "upload": uploaded or 0,
                                "download": downloaded or 0,
                                "bonus": bonus or "0",
                                "seeding": safe_nonnegative_int(seeding_raw),
                                "seeding_size": parse_size_bytes(item.get("seeding_size")) or 0,
                                "join_at": str(item.get("join_at") or ""),
                            }
                        )
                        cfg_item = cfg_by_uid.get(uid) or cfg_by_name.get(name) or {}
                        gw_managed[name] = {
                            "url": str(
                                item.get("url")
                                or item.get("base_url")
                                or cfg_item.get("url")
                                or cfg_item.get("base_url")
                                or ""
                            ),
                            "id": str(cfg_item.get("resource_id") or uid),
                        }
                    if gw_sites:
                        return {"sites": gw_sites, "managed": gw_managed}

            instances = await asyncio.to_thread(self._load_pt_instances)
            by_uid = {
                str(row.get("uid") or ""): row
                for row in instances
                if isinstance(row, dict) and row.get("uid")
            }
            sites: List[Dict[str, Any]] = []
            managed: Dict[str, Dict[str, str]] = {}
            seen = set()
            for item in configured_items:
                if not item.get("enabled", True):
                    continue
                uid = str(item.get("id") or "")
                name = str(item.get("name") or "").strip()
                if not uid or not name or name in seen:
                    continue
                row = by_uid.get(uid)
                if row is None:
                    continue
                config = row.get("config") if isinstance(row.get("config"), dict) else {}
                last_check = config.get("last_check") if isinstance(config.get("last_check"), dict) else {}
                data = last_check.get("data") if isinstance(last_check.get("data"), dict) else {}
                account: Dict[str, Any] = {}
                acct = last_check.get("account_statistics")
                if isinstance(acct, dict):
                    values = acct.get("values")
                    if isinstance(values, dict) and values:
                        account = dict(values)
                    else:
                        account = {
                            k: v
                            for k, v in acct.items()
                            if k not in {"values", "field_updated_at", "attempted_at", "attempted_ok"}
                        }

                def _pick(key: str, *aliases: str) -> Any:
                    for src in (data, account):
                        for field_name in (key, *aliases):
                            val = src.get(field_name)
                            if val not in (None, ""):
                                return val
                    return None

                uploaded = parse_size_bytes(_pick("uploaded", "upload"))
                downloaded = parse_size_bytes(_pick("downloaded", "download"))
                bonus = parse_bonus_value(_pick("bonus"))
                if uploaded is None and downloaded is None and bonus is None:
                    continue
                seen.add(name)
                sites.append(
                    {
                        "name": name,
                        "userid": str(_pick("userid", "user_id") or ""),
                        "username": str(_pick("username", "user_name") or ""),
                        "user_level": str(
                            _pick("user_level", "userLevel", "user_class", "level") or ""
                        ),
                        "upload": uploaded or 0,
                        "download": downloaded or 0,
                        "bonus": bonus or "0",
                        "seeding": safe_nonnegative_int(
                            _pick("seeding", "seeding_count", "seedingCount", "seeders")
                        ),
                        "seeding_size": parse_size_bytes(
                            _pick("seeding_size", "seedingSize")
                        )
                        or 0,
                        "join_at": str(_pick("join_at", "joinAt") or ""),
                    }
                )
                managed[name] = {
                    "url": str(config.get("base_url") or ""),
                    "id": str(config.get("resource_id") or uid),
                }
            if not sites:
                context.logger.error("未获取到站点数据")
                return None
            return {"sites": sites, "managed": managed}
        except Exception as exc:
            context.logger.error("获取 MoviePilot 本地站点统计数据出错: %s", exc)
            return None

    # ------------------------------------------------------------------ 状态缓存 / 圈子资格
    async def _notify_status_transition(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, status: Any
    ) -> None:
        if not isinstance(status, dict):
            return
        previous = self._get(state, "last_status", {}) or {}
        if not isinstance(previous, dict):
            previous = {}
        previous_circle = bool(previous.get("ptCircle"))
        current_circle = bool(status.get("ptCircle"))
        if current_circle and not previous_circle:
            await self._send_notification(
                context,
                cfg,
                "【✅ 蜂巢 PT 圈子认证通过】",
                "你的 PT 人生已满足圈子认证规则，隐藏圈子权限已按后台规则开放。",
            )
        elif previous_circle and not current_circle:
            await self._send_notification(
                context,
                cfg,
                "【⚠️ 蜂巢 PT 圈子资格暂停】",
                "当前同步结果不再满足圈子条件或已进入宽限期，请查看论坛 PT 人生认证中心。",
            )
        previous_qualifications = {
            str(item.get("ruleId")): item.get("state")
            for item in previous.get("qualifications", [])
            if isinstance(item, dict)
        } if isinstance(previous, dict) else {}
        rule_names = {
            str(item.get("ruleId")): str(item.get("name") or "圈子认证规则")
            for item in (
                status.get("qualificationRules")
                if isinstance(status.get("qualificationRules"), list)
                else []
            )
            if isinstance(item, dict) and item.get("ruleId")
        }
        for item in (
            status.get("qualifications")
            if isinstance(status.get("qualifications"), list)
            else []
        ):
            if not isinstance(item, dict) or not item.get("ruleId"):
                continue
            rule_state = item.get("state")
            if rule_state in {"GRACE", "SUSPENDED"} and previous_qualifications.get(
                str(item["ruleId"])
            ) not in {rule_state, "GRACE", "SUSPENDED"}:
                state_text = "进入宽限期" if rule_state == "GRACE" else "资格已暂停"
                await self._send_notification(
                    context,
                    cfg,
                    "【⚠️ 蜂巢 PT 认证状态变化】",
                    f"{rule_names.get(str(item['ruleId']), '圈子认证')}：{state_text}。请在论坛认证中心查看原因和恢复条件。",
                )
        qualifications = (
            status.get("qualifications")
            if isinstance(status.get("qualifications"), list)
            else []
        )
        compact_qualifications = [item for item in qualifications[:30] if isinstance(item, dict)]
        account_fresh = isinstance(status.get("account"), dict)
        account = (
            status.get("account")
            if account_fresh
            else (previous.get("account") if isinstance(previous.get("account"), dict) else None)
        )
        compact_account = None
        if account:
            compact_account = {
                "uid": safe_nonnegative_int(account.get("uid")),
                "username": str(account.get("username") or ""),
                "displayName": str(account.get("displayName") or account.get("username") or ""),
                "avatarPath": account.get("avatarPath")
                if isinstance(account.get("avatarPath"), str)
                else None,
                "vipLevel": safe_nonnegative_int(account.get("vipLevel")),
                "level": safe_nonnegative_int(account.get("level")),
                "levelName": str(account.get("levelName") or ""),
                "levelIcon": str(account.get("levelIcon") or "🌱"),
                "levelColor": str(account.get("levelColor") or "#64748b"),
                "points": safe_nonnegative_int(account.get("points")),
                "postCount": safe_nonnegative_int(account.get("postCount")),
                "commentCount": safe_nonnegative_int(account.get("commentCount")),
                "likeReceivedCount": safe_nonnegative_int(account.get("likeReceivedCount")),
                "favoriteCount": safe_nonnegative_int(account.get("favoriteCount")),
                "followerCount": safe_nonnegative_int(account.get("followerCount")),
                "boardCount": safe_nonnegative_int(account.get("boardCount")),
                "receivedTipCount": safe_nonnegative_int(account.get("receivedTipCount")),
                "acceptedAnswerCount": safe_nonnegative_int(account.get("acceptedAnswerCount")),
                "joinedAt": account.get("joinedAt")
                if isinstance(account.get("joinedAt"), str)
                else None,
                "lastLoginAt": account.get("lastLoginAt")
                if isinstance(account.get("lastLoginAt"), str)
                else None,
                "radar": [
                    {
                        "key": str(item.get("key") or ""),
                        "label": str(item.get("label") or ""),
                        "score": safe_nonnegative_int(item.get("score")),
                        "displayScore": safe_nonnegative_int(
                            item.get("displayScore", item.get("score"))
                        ),
                        "detail": str(item.get("detail") or ""),
                    }
                    for item in (
                        account.get("radar") if isinstance(account.get("radar"), list) else []
                    )[:6]
                    if isinstance(item, dict)
                ],
                "badges": [
                    {
                        "id": str(item.get("id") or ""),
                        "code": str(item.get("code") or ""),
                        "name": str(item.get("name") or "勋章"),
                        "description": str(item.get("description") or ""),
                        "iconText": item.get("iconText")
                        if isinstance(item.get("iconText"), str)
                        else None,
                        "iconPath": item.get("iconPath")
                        if isinstance(item.get("iconPath"), str)
                        else None,
                        "imageUrl": item.get("imageUrl")
                        if isinstance(item.get("imageUrl"), str)
                        else None,
                        "color": str(item.get("color") or "primary"),
                        "category": str(item.get("category") or "社区成就"),
                        "hidden": bool(item.get("hidden")),
                        "isDisplayed": bool(item.get("isDisplayed", True)),
                        "source": str(item.get("source") or ""),
                        "systemState": item.get("systemState")
                        if isinstance(item.get("systemState"), str)
                        else None,
                    }
                    for item in (
                        account.get("badges") if isinstance(account.get("badges"), list) else []
                    )[:60]
                    if isinstance(item, dict)
                ],
                "recentCheckIns": [
                    {
                        "date": str(item.get("date") or ""),
                        "reward": safe_nonnegative_int(item.get("reward")),
                        "isMakeUp": bool(item.get("isMakeUp")),
                    }
                    for item in (
                        account.get("recentCheckIns")
                        if isinstance(account.get("recentCheckIns"), list)
                        else []
                    )[:31]
                    if isinstance(item, dict) and item.get("date")
                ],
            }
        now_iso = utc_now().isoformat()
        self._set(
            state,
            "last_status",
            {
                "ptCircle": current_circle,
                "qualifications": compact_qualifications,
                "checkIn": status.get("checkIn")
                if isinstance(status.get("checkIn"), dict)
                else (
                    previous.get("checkIn")
                    if isinstance(previous.get("checkIn"), dict)
                    else None
                ),
                "account": compact_account,
                "connected": bool(status.get("connected")),
                "active": bool(status.get("active")),
                "state": status.get("state"),
                "lastSeenAt": status.get("lastSeenAt"),
                "lastSnapshotAt": status.get("lastSnapshotAt"),
                "cachedAt": now_iso,
                "identityRefreshedAt": now_iso
                if account_fresh
                else (previous.get("identityRefreshedAt") if isinstance(previous, dict) else None),
            },
        )

    def _get_cached_status(self, state: Any) -> Dict[str, Any]:
        status = self._get(state, "last_status", {}) or {}
        return status if isinstance(status, dict) else {}

    async def _force_refresh_info(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> bool:
        """一次性强制刷新：重新拉取身份卡、签到摘要与圈子状态并更新本地缓存。"""
        try:
            identity = await self._api_request(
                context, cfg, state, "GET", "/api/integrations/moviepilot/v1/me"
            )
            status = (
                identity.get("status")
                if isinstance(identity, dict) and isinstance(identity.get("status"), dict)
                else identity
            )
            if not isinstance(status, dict) or not isinstance(status.get("account"), dict):
                raise RuntimeError("论坛未返回身份卡数据")
            await self._notify_status_transition(context, cfg, state, status)
            try:
                current = await self._api_request(
                    context, cfg, state, "GET", "/api/integrations/moviepilot/v1/status"
                )
                current = await self._sync_if_requested(context, cfg, state, current)
                await self._notify_status_transition(context, cfg, state, current)
            except Exception as status_error:
                context.logger.warning("蜂巢强制刷新成功，但读取圈子状态失败：%s", status_error)
            await self._send_notification(
                context,
                cfg,
                "【✅ 蜂巢信息已刷新】",
                "已强制重新拉取论坛身份卡、签到摘要与圈子状态。",
            )
            return True
        except Exception as exc:
            context.logger.error("蜂巢强制刷新论坛信息失败: %s", exc)
            await self._send_notification(context, cfg, "【⚠️ 蜂巢信息刷新失败】", str(exc))
            return False

    def _identity_refresh_due(self, state: Any, max_age_hours: int = 24) -> bool:
        status = self._get_cached_status(state)
        refreshed_at = status.get("identityRefreshedAt")
        if (
            not isinstance(status.get("account"), dict)
            or not isinstance(refreshed_at, str)
            or not refreshed_at
        ):
            return True
        parsed = parse_iso_datetime(refreshed_at)
        if parsed is None:
            return True
        return (utc_now() - parsed).total_seconds() >= max_age_hours * 3600

    def _status_refresh_due(self, state: Any, max_age_hours: int = 12) -> bool:
        cached_at = self._get_cached_status(state).get("cachedAt")
        if not isinstance(cached_at, str) or not cached_at:
            return True
        parsed = parse_iso_datetime(cached_at)
        if parsed is None:
            return True
        return (utc_now() - parsed).total_seconds() >= max_age_hours * 3600

    def _cache_checkin_result(self, state: Any, result: Any) -> None:
        if not isinstance(result, dict):
            return
        previous = self._get_cached_status(state)
        summary = result.get("checkIn") if isinstance(result.get("checkIn"), dict) else {}
        if not summary:
            summary = {
                "checkedInToday": True,
                "todayReward": safe_nonnegative_int(result.get("reward")),
                "todayIsMakeUp": False,
                "currentStreak": safe_nonnegative_int(result.get("currentStreak")),
                "maxStreak": safe_nonnegative_int(result.get("maxStreak")),
                "lastCheckInDate": result.get("date"),
            }
        previous["checkIn"] = summary
        account = previous.get("account") if isinstance(previous.get("account"), dict) else None
        date_key = str(result.get("date") or local_now().strftime("%Y-%m-%d"))[:10]
        if account and date_key:
            rows = [
                item
                for item in account.get("recentCheckIns", [])
                if isinstance(item, dict) and str(item.get("date") or "") != date_key
            ]
            rows.insert(
                0,
                {
                    "date": date_key,
                    "reward": safe_nonnegative_int(result.get("reward")),
                    "isMakeUp": False,
                },
            )
            account["recentCheckIns"] = rows[:31]
            previous["account"] = account
        self._set(state, "last_status", previous)

    def _snapshot_refresh_due(self, state: Any, max_age_hours: int = 18) -> bool:
        last_push = self._get(state, "last_push_time", None)
        if not isinstance(last_push, str) or not last_push:
            return True
        try:
            # last_push_time 由 local_now() 写入，是本地墙钟时间；需按本地时区解析后再转 UTC 比较，
            # 否则会被误当成 UTC 解析，导致快照被误判为“比实际新 8 小时”而推迟刷新。
            pushed_at = datetime.strptime(last_push, "%Y-%m-%d %H:%M:%S").replace(
                tzinfo=local_timezone()
            )
            return (utc_now() - pushed_at.astimezone(timezone.utc)).total_seconds() >= max_age_hours * 3600
        except (TypeError, ValueError, OverflowError):
            return True

    async def _sync_if_requested(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, status: Any
    ) -> Any:
        if not isinstance(status, dict):
            return status
        request = status.get("syncRequest")
        requested_at = request.get("requestedAt") if isinstance(request, dict) else None
        if not requested_at or requested_at == self._get(state, "last_sync_request", None):
            return status
        try:
            await self._push_stats_with_retries(context, cfg, state, retry_count=0)
            self._set(state, "last_sync_request", requested_at)
            return await self._api_request(
                context, cfg, state, "GET", "/api/integrations/moviepilot/v1/status"
            )
        except Exception as exc:
            context.logger.warning("蜂巢后台要求同步，但快照上传失败: %s", exc)
            return status

    # ------------------------------------------------------------------ 签到
    async def _signin(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        is_retry: bool = False,
        source: str = "定时任务",
    ) -> bool:
        if not is_retry:
            self._current_retry = 0
        return await self._api_signin(
            context, cfg, state, trigger="延迟重试" if is_retry else source
        )

    async def _run_manual_tasks(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        run_pt_life: bool = False,
        run_signin: bool = False,
    ) -> List[Dict[str, Any]]:
        """串行执行用户同一次保存触发的即时任务，返回每一步的实际结果。"""
        steps: List[Dict[str, Any]] = []
        if run_pt_life:
            ok = await self._sync_pt_life(context, cfg, state)
            steps.append({"action": "sync", "ok": bool(ok)})
        if run_signin:
            ok = await self._signin(context, cfg, state, source="立即执行")
            steps.append({"action": "signin", "ok": bool(ok)})
        return steps

    async def _api_signin(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, trigger: str = "定时任务"
    ) -> bool:
        if self._signing_in:
            context.logger.info("已有签到任务在执行，跳过当前任务")
            return False
        self._signing_in = True
        started = local_now().replace(tzinfo=None)
        started_monotonic = time.monotonic()
        context.logger.info(
            "[蜂巢签到] 开始 | 触发=%s | 时间=%s", trigger, started.strftime("%Y-%m-%d %H:%M:%S")
        )
        self._current_batch_id = (
            f"{self._instance_id}-{started.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:12]}"
        )
        last_error: Optional[Exception] = None
        try:
            if self._identity_refresh_due(state):
                identity = await self._api_request(
                    context, cfg, state, "GET", "/api/integrations/moviepilot/v1/me"
                )
                identity_status = (
                    identity.get("status")
                    if isinstance(identity, dict) and isinstance(identity.get("status"), dict)
                    else identity
                )
                await self._notify_status_transition(context, cfg, state, identity_status)
            result = await self._api_request(
                context, cfg, state, "POST", "/api/integrations/moviepilot/v1/check-in", {}
            )
            if not isinstance(result, dict):
                result = {}
            self._cache_checkin_result(state, result)
            pushed_snapshot = False
            snapshot_error: Optional[Exception] = None
            if cfg["mp_push_enabled"] and (
                not cfg["timed_update_enabled"]
                or self._snapshot_refresh_due(state, max_age_hours=cfg["mp_push_interval"] * 24)
            ):
                try:
                    snapshot = await self._push_stats_with_retries(context, cfg, state, retry_count=0)
                    pushed_snapshot = True
                except Exception as exc:
                    snapshot_error = exc
                    snapshot = self._get(state, "last_push_result", {}) or {}
                    context.logger.warning("签到成功，但 PT 人生快照同步失败：%s", exc)
            else:
                snapshot = self._get(state, "last_push_result", {}) or {}
            if not isinstance(snapshot, dict):
                snapshot = {}
            if pushed_snapshot or self._status_refresh_due(state):
                try:
                    status = await self._api_request(
                        context, cfg, state, "GET", "/api/integrations/moviepilot/v1/status"
                    )
                    status = await self._sync_if_requested(context, cfg, state, status)
                    await self._notify_status_transition(context, cfg, state, status)
                except Exception as status_error:
                    context.logger.warning("蜂巢签到成功，但读取资格状态失败：%s", status_error)
            already = bool(result.get("alreadyCheckedIn"))
            status_text = "已签到" if already else "签到成功"
            check_in_summary = result.get("checkIn") if isinstance(result.get("checkIn"), dict) else {}
            reward = check_in_summary.get("todayReward", result.get("reward", 0))
            streak = result.get("currentStreak", 0)
            sync_line = (
                f"📊 PT 站点：{snapshot.get('siteCount', 0)} 个"
                if not snapshot_error
                else "📊 PT 同步：本次失败，将由独立同步任务重试"
            )
            notification_status = await self._send_notification(
                context,
                cfg,
                title=f"【✅ 蜂巢{status_text}】",
                text=(
                    f"📢 执行结果\n"
                    f"━━━━━━━━━━\n"
                    f"🕐 时间：{started.strftime('%Y-%m-%d %H:%M:%S')}\n"
                    f"✨ 状态：{status_text}\n"
                    f"🎁 奖励：{reward}\n"
                    f"📆 连续签到：{streak}\n"
                    f"{sync_line}\n"
                    f"━━━━━━━━━━"
                ),
            )
            sync_status = (
                f"成功（{snapshot.get('siteCount', 0)} 个站点）"
                if not snapshot_error
                else f"失败（{snapshot_error}）"
            )
            context.logger.info(
                "[蜂巢签到] 成功 | 状态=%s | 奖励=%s | 连续=%s 天 | PT 人生=%s | 耗时=%.1f 秒 | 通知=%s",
                status_text,
                reward,
                streak,
                sync_status,
                time.monotonic() - started_monotonic,
                notification_status,
            )
            self._save_history(
                cfg,
                state,
                {
                    "date": started.strftime("%Y-%m-%d %H:%M:%S"),
                    "status": status_text,
                    "reward": reward,
                    "currentStreak": streak,
                    "siteCount": snapshot.get("siteCount", 0),
                    "failure_count": 0,
                },
            )
            self._current_retry = 0
            retry = self._get(state, "retry", {})
            if not isinstance(retry, dict):
                retry = {}
            retry["signin_at"] = 0
            retry["signin_current"] = 0
            self._set(state, "retry", retry)
            return True
        except Exception as exc:
            next_retry_time = None
            if self._current_retry < cfg["retry_count"]:
                self._current_retry += 1
                try:
                    next_retry_time = self._schedule_retry(context, cfg, state)
                except Exception as schedule_error:
                    self._current_retry -= 1
                    context.logger.error("[蜂巢签到] 安排延迟重试失败 | 原因=%s", schedule_error)
            else:
                retry = self._get(state, "retry", {})
                if not isinstance(retry, dict):
                    retry = {}
                retry["signin_at"] = 0
                self._set(state, "retry", retry)
            retry = self._get(state, "retry", {})
            if not isinstance(retry, dict):
                retry = {}
            retry["signin_current"] = self._current_retry
            self._set(state, "retry", retry)
            self._save_history(
                cfg,
                state,
                {
                    "date": started.strftime("%Y-%m-%d %H:%M:%S"),
                    "status": "签到失败",
                    "reason": str(last_error or exc),
                    "failure_count": self._current_retry or 1,
                },
            )
            notification_status = await self._send_signin_failure_notification(
                context, cfg, state, str(last_error or exc), self._current_retry
            )
            context.logger.error(
                "[蜂巢签到] 失败 | 触发=%s | 耗时=%.1f 秒 | 下次重试=%s | 通知=%s | 原因=%s",
                trigger,
                time.monotonic() - started_monotonic,
                format_local_time(next_retry_time),
                notification_status,
                last_error or exc,
            )
            return False
        finally:
            self._signing_in = False
            self._current_batch_id = None

    # ------------------------------------------------------------------ 历史记录
    def _save_history(self, cfg: Dict[str, Any], state: Any, record: Dict[str, Any]) -> None:
        history = self._get(state, "history", []) or []
        if not isinstance(history, list):
            history = []
        try:
            record_date = record.get("date", "").split(" ")[0]
        except Exception:
            record_date = local_now().strftime("%Y-%m-%d")
        existing_index = -1
        for index, item in enumerate(history):
            if isinstance(item, dict) and str(item.get("date", "")).startswith(record_date):
                existing_index = index
                break
        is_new_success = "成功" in record.get("status", "") or "已签到" in record.get("status", "")
        if existing_index != -1:
            last_record = history[existing_index]
            is_last_success = (
                "成功" in last_record.get("status", "") or "已签到" in last_record.get("status", "")
            )
            if is_new_success:
                if not is_last_success:
                    record["failure_count"] = last_record.get("failure_count", 0)
                history[existing_index] = record
                LOGGER.info("更新日期 %s 的签到记录 (状态: %s)", record_date, record.get("status"))
            else:
                if not is_last_success:
                    last_record["failure_count"] = last_record.get("failure_count", 0) + 1
                    last_record["date"] = record["date"]
                    last_record["reason"] = record.get("reason", "")
                    LOGGER.info(
                        "更新日期 %s 的失败记录，累计次数: %s",
                        record_date,
                        last_record["failure_count"],
                    )
                else:
                    LOGGER.info("日期 %s 已有成功记录，忽略新的失败记录", record_date)
        else:
            history.append(record)
        if "失败" in record.get("status", ""):
            record["retry"] = {
                "enabled": cfg["retry_count"] > 0,
                "current": self._current_retry,
                "max": cfg["retry_count"],
                "interval": cfg["retry_interval"],
            }
        if cfg["history_days"]:
            cutoff = time.time() - int(cfg["history_days"]) * 24 * 60 * 60
            tz = local_timezone()
            pruned: List[Dict[str, Any]] = []
            for item in history:
                if not isinstance(item, dict):
                    continue
                raw_date = str(item.get("date") or "").strip()
                parsed_dt: Optional[datetime] = None
                for fmt, candidate in (
                    ("%Y-%m-%d %H:%M:%S", raw_date[:19]),
                    ("%Y-%m-%d", raw_date[:10]),
                ):
                    try:
                        parsed_dt = datetime.strptime(candidate, fmt)
                        break
                    except (TypeError, ValueError):
                        continue
                if parsed_dt is None:
                    continue
                try:
                    ts = parsed_dt.replace(tzinfo=tz).timestamp()
                except (TypeError, ValueError, OverflowError, OSError):
                    continue
                if ts >= cutoff:
                    pruned.append(item)
            history = pruned
        self._set(state, "history", history)

    # ------------------------------------------------------------------ 论坛通知 Webhook
    @staticmethod
    def _normalized_webhook_public_url(cfg: Dict[str, Any]) -> str:
        candidate = cfg["webhook_public_url"].strip().rstrip("/")
        parsed = urlparse(candidate)
        if (
            parsed.scheme != "https"
            or not parsed.netloc
            or parsed.username
            or parsed.password
            or parsed.query
            or parsed.fragment
        ):
            raise RuntimeError("MP 公网地址必须是无账号、参数和片段的 HTTPS 地址")
        path = parsed.path.rstrip("/")
        return urlunparse(("https", parsed.netloc, path, "", "", ""))

    def _webhook_token(self, cfg: Dict[str, Any], state: Any) -> str:
        del state
        api_key = cfg["webhook_mp_api_key"]
        if len(api_key) < 16 or len(api_key) > 512:
            raise RuntimeError("请填写有效的 MP APIKEY")
        message = f"fengchao-webhook:{self._instance_id}".encode("utf-8")
        return hmac.new(api_key.encode("utf-8"), message, hashlib.sha256).hexdigest()

    def _build_notification_webhook_url(self, cfg: Dict[str, Any], state: Any) -> str:
        base_url = self._normalized_webhook_public_url(cfg)
        query = urlencode(
            {"instance": self._instance_id, "token": self._webhook_token(cfg, state)}
        )
        return f"{base_url}/plugin-public/{PLUGIN_ID}/fengchao_webhook?{query}"

    def _webhook_registration_fingerprint(self, cfg: Dict[str, Any], state: Any) -> str:
        config = {
            "enabled": cfg["webhook_enabled"],
            "events": {
                "systemNotification": cfg["webhook_system_notification"],
                "replyNotification": cfg["webhook_reply_notification"],
                "privateMessage": cfg["webhook_private_message"],
            },
            "url": self._build_notification_webhook_url(cfg, state)
            if cfg["webhook_enabled"]
            else "",
        }
        encoded = json.dumps(config, ensure_ascii=True, sort_keys=True, separators=(",", ":"))
        return hashlib.sha256(encoded.encode("utf-8")).hexdigest()

    def _save_webhook_status(self, state: Any, **values: Any) -> None:
        current = self._get(state, "webhook_status", {}) or {}
        if not isinstance(current, dict):
            current = {}
        current.update(values)
        current["updatedAt"] = utc_now().isoformat()
        self._set(state, "webhook_status", current)

    @staticmethod
    def _redact_webhook_token(text: Any) -> str:
        return re.sub(r"(?i)(token=)[a-f0-9]{64}", r"\1[已隐藏]", str(text or ""))

    async def _notify_webhook_configuration_failure(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, reason: str
    ) -> None:
        """Notify once per distinct failure within six hours without exposing secrets."""
        safe_reason = self._redact_webhook_token(self._clean_webhook_text(reason, 500))
        fingerprint = hashlib.sha256(safe_reason.encode("utf-8")).hexdigest()
        previous = self._get(state, "webhook_failure_notice", {}) or {}
        if not isinstance(previous, dict):
            previous = {}
        previous_at = previous.get("at") if isinstance(previous.get("at"), (int, float)) else 0
        if previous.get("fingerprint") == fingerprint and time.time() - float(previous_at) < 6 * 3600:
            return
        del cfg
        try:
            _allow_plugin_notifications(context)
            await context.notifications.send(
                "【⚠️ 蜂巢论坛通知连接失败】",
                (
                    f"论坛通知尚未连通：{safe_reason or '未知错误'}\n\n"
                    "请检查 MoviePilot 公网 HTTPS 地址、反向代理路径和 MoviePilot APIKEY。"
                    "修正后保存插件配置，会自动重新注册并测试。"
                ),
            )
        except Exception as exc:
            context.logger.error("[蜂巢通知] 提交失败 | 标题=【⚠️ 蜂巢论坛通知连接失败】 | 原因=%s", exc)
        self._set(state, "webhook_failure_notice", {"fingerprint": fingerprint, "at": time.time()})

    async def _sync_notification_webhook(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        send_test: bool = False,
    ) -> bool:
        """先验证候选地址，再原子更新当前账号的站外通知设置。"""
        del send_test
        if not cfg["api_key"]:
            self._save_webhook_status(
                state, enabled=False, configured=False, error="请先配置论坛 MP 专用 API Key"
            )
            context.logger.warning("蜂巢论坛通知配置失败：未配置论坛 MP 专用 API Key")
            await self._notify_webhook_configuration_failure(
                context, cfg, state, "请先配置论坛 MP 专用 API Key"
            )
            return False

        callback_url = ""
        if cfg["webhook_enabled"]:
            if not any(
                (
                    cfg["webhook_system_notification"],
                    cfg["webhook_reply_notification"],
                    cfg["webhook_private_message"],
                )
            ):
                self._save_webhook_status(
                    state, enabled=False, configured=False, error="至少选择一种论坛通知"
                )
                context.logger.warning("蜂巢论坛通知配置失败：未选择通知类型")
                await self._notify_webhook_configuration_failure(
                    context, cfg, state, "至少选择一种论坛通知"
                )
                return False
            try:
                callback_url = self._build_notification_webhook_url(cfg, state)
            except Exception as exc:
                safe_err = self._redact_webhook_token(exc)
                self._save_webhook_status(state, enabled=False, configured=False, error=safe_err)
                context.logger.warning("蜂巢论坛通知配置失败：%s", safe_err)
                await self._notify_webhook_configuration_failure(context, cfg, state, safe_err)
                return False

        events = {
            "systemNotification": cfg["webhook_system_notification"],
            "replyNotification": cfg["webhook_reply_notification"],
            "privateMessage": cfg["webhook_private_message"],
        }

        if not cfg["webhook_enabled"]:
            try:
                result = await self._api_request(
                    context,
                    cfg,
                    state,
                    "PUT",
                    "/api/integrations/moviepilot/v1/notification-webhook",
                    {"enabled": False, "url": "", "events": events},
                )
            except Exception as exc:
                safe_err = self._redact_webhook_token(exc)
                self._save_webhook_status(
                    state, enabled=False, configured=False, verified=False, error=safe_err
                )
                context.logger.warning("关闭蜂巢论坛通知失败：%s", safe_err)
                await self._notify_webhook_configuration_failure(context, cfg, state, safe_err)
                return False
            state.set("webhook_registered", False)
            state.set("webhook_registration_fingerprint", None)
            state.set("webhook_verified_fingerprint", None)
            state.set("webhook_failure_notice", None)
            self._save_webhook_status(
                state,
                enabled=False,
                configured=bool(result.get("configured")) if isinstance(result, dict) else False,
                verified=False,
                tested=False,
                testError="",
                events=events,
                error="",
            )
            context.logger.info("蜂巢论坛通知已关闭")
            return True

        previous_registered = bool(self._get(state, "webhook_registered", False))
        current_fingerprint = self._webhook_registration_fingerprint(cfg, state)
        try:
            identity = await self._api_request(
                context, cfg, state, "GET", "/api/integrations/moviepilot/v1/me"
            )
            forum_user_id = safe_positive_int(identity.get("userId")) if isinstance(identity, dict) else 0
            if forum_user_id <= 0:
                identity_status = (
                    identity.get("status")
                    if isinstance(identity, dict) and isinstance(identity.get("status"), dict)
                    else {}
                )
                account = (
                    identity_status.get("account")
                    if isinstance(identity_status.get("account"), dict)
                    else {}
                )
                forum_user_id = safe_positive_int(account.get("uid"))
            if forum_user_id <= 0:
                raise RuntimeError("论坛没有返回当前绑定账号")
            self._set(state, "webhook_forum_user_id", forum_user_id)
            # 候选地址只做一次性投递测试；论坛端不会在这一步保存或启用它。
            await self._api_request(
                context,
                cfg,
                state,
                "POST",
                "/api/integrations/moviepilot/v1/notification-webhook",
                {"url": callback_url},
            )
        except Exception as exc:
            safe_err = self._redact_webhook_token(exc)
            self._save_webhook_status(
                state,
                enabled=previous_registered,
                requestedEnabled=True,
                configured=False,
                verified=False,
                tested=False,
                testError=safe_err,
                events=events,
                error="候选地址端到端测试未通过，论坛未启用该地址",
            )
            context.logger.warning("蜂巢论坛通知候选地址测试失败，论坛未启用该地址：%s", safe_err)
            await self._notify_webhook_configuration_failure(context, cfg, state, safe_err)
            return False

        try:
            result = await self._api_request(
                context,
                cfg,
                state,
                "PUT",
                "/api/integrations/moviepilot/v1/notification-webhook",
                {"enabled": True, "url": callback_url, "events": events},
            )
        except Exception as exc:
            safe_err = self._redact_webhook_token(exc)
            self._save_webhook_status(
                state,
                enabled=previous_registered,
                requestedEnabled=True,
                configured=False,
                verified=False,
                tested=True,
                testedAt=utc_now().isoformat(),
                testError="",
                events=events,
                error="候选地址已连通，但论坛保存配置失败",
            )
            context.logger.warning("蜂巢论坛通知候选地址已连通，但保存配置失败：%s", safe_err)
            await self._notify_webhook_configuration_failure(context, cfg, state, safe_err)
            return False

        state.set("webhook_registered", True)
        state.set("webhook_registration_fingerprint", current_fingerprint)
        state.set("webhook_verified_fingerprint", current_fingerprint)
        state.set("webhook_failure_notice", None)
        self._save_webhook_status(
            state,
            enabled=True,
            requestedEnabled=True,
            configured=bool(result.get("configured")) if isinstance(result, dict) else True,
            verified=True,
            tested=True,
            testedAt=utc_now().isoformat(),
            testError="",
            events=events,
            error="",
        )
        context.logger.info("蜂巢论坛通知候选地址测试通过并已启用")
        return True

    def _verify_webhook_access(
        self, cfg: Dict[str, Any], state: Any, query: Dict[str, Any]
    ) -> Optional[Tuple[int, str]]:
        if not cfg["webhook_enabled"]:
            return 503, "蜂巢论坛通知未启用"
        try:
            expected_token = self._webhook_token(cfg, state)
        except Exception:
            return 503, "蜂巢论坛通知尚未完成配置"
        instance = str(query.get("instance") or "")
        token = str(query.get("token") or "")
        if (
            len(instance) != 36
            or len(token) != 64
            or not compare_digest(instance, self._instance_id)
            or not compare_digest(token, expected_token)
        ):
            return 401, "Webhook 鉴权失败"
        return None

    @staticmethod
    def _clean_webhook_text(value: Any, limit: int) -> str:
        text = str(value or "")
        text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text).strip()
        return text[:limit]

    @staticmethod
    def _format_webhook_time(value: Any) -> str:
        text = str(value or "").strip()
        try:
            parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            return parsed.astimezone(local_now().tzinfo).strftime("%Y-%m-%d %H:%M:%S")
        except (TypeError, ValueError, OverflowError):
            return text[:32] or local_now().strftime("%Y-%m-%d %H:%M:%S")

    @staticmethod
    def _safe_forum_inbox_url(value: Any, fallback_path: str = "/notifications") -> str:
        api_base = resolve_api_base()
        fallback = f"{api_base}{fallback_path}"
        try:
            target = urlparse(str(value or ""))
            forum = urlparse(api_base)
            if (
                target.scheme != "https"
                or target.netloc.lower() != forum.netloc.lower()
                or target.username
                or target.password
            ):
                return fallback
            return urlunparse(
                (target.scheme, target.netloc, target.path or "/inbox", "", target.query, "")
            )
        except Exception:
            return fallback

    def _render_forum_webhook(
        self, cfg: Dict[str, Any], state: Any, payload: Dict[str, Any]
    ) -> Optional[Tuple[str, str, str, str]]:
        event = str(payload.get("event") or "")
        recipient = payload.get("recipient") if isinstance(payload.get("recipient"), dict) else {}
        recipient_id = safe_positive_int(recipient.get("userId"))
        expected_user_id = safe_positive_int(self._get(state, "webhook_forum_user_id", 0))
        if expected_user_id <= 0 or recipient_id != expected_user_id:
            raise _WebhookError(403, "Webhook 接收账号与论坛绑定不一致")

        if event == "integration.webhook.test":
            notification = payload.get("notification") if isinstance(payload.get("notification"), dict) else {}
            event_id = self._clean_webhook_text(notification.get("id"), 128)
            occurred_at = self._format_webhook_time(notification.get("createdAt"))
            return (
                event_id,
                "✅ 蜂巢论坛通知已连通",
                (
                    "🔔 论坛通知接入成功\n\n"
                    "当前 MoviePilot 公网地址与实例密钥均已通过端到端验证。\n\n"
                    f"🕒 验证时间：{occurred_at}\n"
                    "👉 点击卡片可前往蜂巢论坛"
                ),
                resolve_api_base(),
            )

        if event == "system.notification.created" and cfg["webhook_system_notification"]:
            notification = payload.get("notification") if isinstance(payload.get("notification"), dict) else {}
            event_id = self._clean_webhook_text(notification.get("id"), 128)
            title = self._clean_webhook_text(notification.get("title") or "系统通知", 120)
            content = self._clean_webhook_text(
                notification.get("content") or "你收到一条新的论坛通知。", 1800
            )
            occurred_at = self._format_webhook_time(notification.get("createdAt"))
            inbox_url = self._safe_forum_inbox_url(notification.get("inboxUrl"))
            return (
                event_id,
                "🔔 蜂巢论坛 · 系统通知",
                (
                    f"📌 {title}\n\n"
                    f"{content}\n\n"
                    f"🕒 通知时间：{occurred_at}\n"
                    "👉 点击卡片查看通知详情"
                ),
                inbox_url,
            )

        if event == "reply.notification.created" and cfg["webhook_reply_notification"]:
            notification = payload.get("notification") if isinstance(payload.get("notification"), dict) else {}
            event_id = self._clean_webhook_text(notification.get("id"), 128)
            title_raw = notification.get("title") or "你收到一条新回复"
            title = self._clean_webhook_text(title_raw, 120)
            content = self._clean_webhook_text(
                notification.get("content") or "论坛讨论有了新回复。", 1800
            )
            occurred_at = self._format_webhook_time(notification.get("createdAt"))
            inbox_url = self._safe_forum_inbox_url(notification.get("inboxUrl"))
            return (
                event_id,
                "💬 蜂巢论坛 · 新回复",
                (
                    f"📝 {title}\n\n"
                    f"{content}\n\n"
                    f"🕒 回复时间：{occurred_at}\n"
                    "👉 点击卡片查看完整讨论"
                ),
                inbox_url,
            )

        if event == "private.message.created" and cfg["webhook_private_message"]:
            message = payload.get("message") if isinstance(payload.get("message"), dict) else {}
            sender = payload.get("sender") if isinstance(payload.get("sender"), dict) else {}
            event_id = self._clean_webhook_text(message.get("id"), 128)
            display_name_raw = sender.get("displayName") or sender.get("username") or "论坛用户"
            display_name = self._clean_webhook_text(display_name_raw, 80)
            username = self._clean_webhook_text(sender.get("username") or "", 80)
            preview = self._clean_webhook_text(
                message.get("preview") or message.get("content") or "你收到一条新私信。", 1200
            )
            occurred_at = self._format_webhook_time(message.get("createdAt"))
            inbox_url = self._safe_forum_inbox_url(message.get("inboxUrl"), "/inbox")
            sender_line = f"👤 发件人：{display_name}" + (f"（@{username}）" if username else "")
            return (
                event_id,
                "✉️ 蜂巢论坛 · 新私信",
                (
                    f"{sender_line}\n\n"
                    f"💭 {preview}\n\n"
                    f"🕒 发送时间：{occurred_at}\n"
                    "👉 点击卡片打开私信会话"
                ),
                inbox_url,
            )

        if event not in {
            "integration.webhook.test",
            "system.notification.created",
            "reply.notification.created",
            "private.message.created",
        }:
            raise _WebhookError(422, "不支持的论坛通知类型")
        return None

    async def _receive_forum_webhook(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        payload: Dict[str, Any],
        idempotency_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        """接收论坛 POST JSON，并投递到 CineCircuit 已启用的通知渠道。"""
        now = time.time()
        rate = self._get(state, "webhook_rate", {}) or {}
        if not isinstance(rate, dict):
            rate = {}
        started = float(rate.get("start") or 0)
        count = int(rate.get("count") or 0)
        if now - started >= 60:
            started = now
            count = 0
        if count >= 120:
            raise _WebhookError(429, "Webhook 请求过于频繁")
        count += 1
        self._set(state, "webhook_rate", {"start": started, "count": count})

        rendered = self._render_forum_webhook(cfg, state, payload)
        if rendered is None:
            return {"success": True, "message": "该通知类型未订阅"}
        event_id, title, text, link = rendered
        if not event_id:
            raise _WebhookError(422, "论坛通知缺少事件 ID")

        recipient = payload.get("recipient") if isinstance(payload.get("recipient"), dict) else {}
        recipient_id = safe_positive_int(recipient.get("userId"))
        delivery_key = hashlib.sha256(
            f"{payload.get('event')}:{recipient_id}:{event_id}".encode("utf-8")
        ).hexdigest()
        now = time.time()
        recent = self._get(state, "webhook_deliveries", []) or []
        if not isinstance(recent, list):
            recent = []
        recent = [
            item
            for item in recent
            if isinstance(item, dict)
            and isinstance(item.get("at"), (int, float))
            and now - float(item["at"]) <= 7 * 86400
        ]
        if any(compare_digest(str(item.get("key") or ""), delivery_key) for item in recent):
            return {"success": True, "message": "通知已处理"}
        message_text = text
        if link:
            # CineCircuit 插件通知不支持独立的卡片链接字段，把链接附在正文末尾保留跳转能力
            message_text = f"{text}\n\n🔗 {link}"
        try:
            _allow_plugin_notifications(context)
            await context.notifications.send(title, message_text)
        except Exception as exc:
            context.logger.error("[蜂巢通知] 提交失败 | 标题=%s | 原因=%s", title, exc)
            raise _WebhookError(500, "通知提交失败")
        recent.append({"key": delivery_key, "at": now})
        self._set(state, "webhook_deliveries", recent[-200:])
        context.logger.info(
            "蜂巢论坛通知已提交到通知链，事件=%s，幂等键=%s",
            payload.get("event"),
            bool(idempotency_key),
        )
        return {"success": True, "message": "通知已提交"}

    # ------------------------------------------------------------------ 页面 / 手动 API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(request.action or "").strip().strip("/").lower()
        method = str(getattr(request, "method", "GET") or "GET").strip().upper()
        cfg = self._settings(context)
        state = self._state(context)
        if action == "fengchao_test" and method == "POST":
            self._prepare_identity(context, cfg, state)
            return await self._api_test(context, cfg, state)
        if action == "fengchao_checkin" and method == "POST":
            self._prepare_identity(context, cfg, state)
            return await self._api_checkin(context, cfg, state)
        if action == "fengchao_sync" and method == "POST":
            self._prepare_identity(context, cfg, state)
            return await self._api_sync(context, cfg, state)
        if action == "fengchao_status" and method == "GET":
            return self._api_status(state)
        if action == "page" and method == "GET":
            return {"success": True, "data": self._page_payload(cfg, state)}
        raise KeyError(f"未知操作：{action}")

    async def _api_test(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> Dict[str, Any]:
        try:
            payload = await self._api_request(
                context, cfg, state, "GET", "/api/integrations/moviepilot/v1/me"
            )
            status = (
                payload.get("status")
                if isinstance(payload, dict) and isinstance(payload.get("status"), dict)
                else payload
            )
            await self._notify_status_transition(context, cfg, state, status)
            return {"success": True, "data": {"connected": True, "status": status}}
        except Exception as exc:
            return {"success": False, "message": str(exc)}

    async def _api_checkin(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> Dict[str, Any]:
        success = bool(await self._signin(context, cfg, state, source="手动执行"))
        self._ensure_tick(context, cfg, state)
        self._append_run_record(
            state,
            {
                "id": f"{int(epoch(utc_now()))}-{uuid.uuid4().hex[:8]}",
                "action": "signin",
                "trigger": "manual",
                "status": "ok" if success else "failed",
                "time": local_now().strftime("%Y-%m-%d %H:%M:%S"),
                "summary": self._describe_execution([{"action": "signin", "ok": success}]),
                "detail": "手动签到",
            },
        )
        return {
            "success": success,
            "data": {"history": self._get(state, "history", []) or []},
        }

    async def _api_sync(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> Dict[str, Any]:
        started_monotonic = time.monotonic()
        context.logger.info("[蜂巢 PT 人生] 开始 | 触发=手动执行")
        try:
            result = await self._push_stats_with_retries(context, cfg, state, retry_count=0)
            status = await self._api_request(
                context, cfg, state, "GET", "/api/integrations/moviepilot/v1/status"
            )
            status = await self._sync_if_requested(context, cfg, state, status)
            await self._notify_status_transition(context, cfg, state, status)
            site_count = result.get("siteCount", 0) if isinstance(result, dict) else 0
            context.logger.info(
                "[蜂巢 PT 人生] 成功 | 触发=手动执行 | 站点=%s | 耗时=%.1f 秒 | 通知=未触发（手动操作）",
                site_count,
                time.monotonic() - started_monotonic,
            )
            self._ensure_tick(context, cfg, state)
            self._append_run_record(
                state,
                {
                    "id": f"{int(epoch(utc_now()))}-{uuid.uuid4().hex[:8]}",
                    "action": "sync",
                    "trigger": "manual",
                    "status": "ok",
                    "time": local_now().strftime("%Y-%m-%d %H:%M:%S"),
                    "summary": self._describe_execution(
                        [{"action": "sync", "ok": True, "detail": f"{site_count} 个站点"}]
                    ),
                    "detail": "手动同步 PT 人生",
                },
            )
            return {"success": True, "data": result}
        except Exception as exc:
            context.logger.error(
                "[蜂巢 PT 人生] 失败 | 触发=手动执行 | 耗时=%.1f 秒 | 通知=未触发（手动操作） | 原因=%s",
                time.monotonic() - started_monotonic,
                exc,
            )
            self._append_run_record(
                state,
                {
                    "id": f"{int(epoch(utc_now()))}-{uuid.uuid4().hex[:8]}",
                    "action": "sync",
                    "trigger": "manual",
                    "status": "failed",
                    "time": local_now().strftime("%Y-%m-%d %H:%M:%S"),
                    "summary": self._describe_execution([{"action": "sync", "ok": False, "detail": str(exc)}]),
                    "detail": str(exc),
                },
            )
            return {"success": False, "message": str(exc)}

    def _api_status(self, state: Any) -> Dict[str, Any]:
        return {
            "success": True,
            "data": {
                "lastSync": self._get(state, "last_push_result", {}) or {},
                "history": self._get(state, "history", []) or [],
                "runs": self._get(state, "run_records", []) or [],
                "status": self._get_cached_status(state),
                "webhook": self._get(state, "webhook_status", {}) or {},
            },
        }

    def _page_payload(self, cfg: Dict[str, Any], state: Any) -> Dict[str, Any]:
        history = [
            item for item in (self._get(state, "history", []) or []) if isinstance(item, dict)
        ]
        snapshot = self._get(state, "last_push_result", {}) or {}
        if not isinstance(snapshot, dict):
            snapshot = {}
        return {
            "history": history,
            "runs": self._get(state, "run_records", []) or [],
            "status": self._get_cached_status(state),
            "snapshot": snapshot,
            "lastPushTime": self._get(state, "last_push_time", "") or "",
            "mpPushEnabled": bool(cfg["mp_push_enabled"]),
            "webhook": self._get(state, "webhook_status", {}) or {},
            "schedule": self._schedule_payload(cfg, state),
        }

    def _schedule_payload(self, cfg: Dict[str, Any], state: Any) -> Dict[str, Any]:
        """下一次签到/同步时间，便于统计页展示调度状态。"""
        sched = self._get(state, "sched", {}) or {}
        retry = self._get(state, "retry", {}) or {}
        signin_at = float(sched.get("signin_at") or 0) if isinstance(sched, dict) else 0
        sync_at = float(sched.get("sync_at") or 0) if isinstance(sched, dict) else 0
        retry_signin = float(retry.get("signin_at") or 0) if isinstance(retry, dict) else 0
        retry_sync = float(retry.get("sync_at") or 0) if isinstance(retry, dict) else 0
        retry_local = float(retry.get("local_at") or 0) if isinstance(retry, dict) else 0
        def _iso(value: float) -> str:
            if value <= 0:
                return ""
            try:
                return datetime.fromtimestamp(value, tz=timezone.utc).astimezone(local_timezone()).isoformat()
            except Exception:
                return ""
        return {
            "cron": cfg["cron"],
            "timedUpdateCron": cfg["timed_update_cron"],
            "timedUpdateEnabled": bool(cfg["timed_update_enabled"]),
            "nextSigninAt": _iso(signin_at),
            "retrySigninAt": _iso(retry_signin),
            "nextSyncAt": _iso(sync_at),
            "retrySyncAt": _iso(min([v for v in (retry_sync, retry_local) if v > 0] or [0])),
        }

    # ------------------------------------------------------------------ 公开接口（论坛通知）
    async def handle_public_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> PluginHttpResponse:
        action = str(request.action or "").strip().strip("/").lower()
        if action != "fengchao_webhook":
            raise KeyError("插件接口不存在")
        if str(request.method or "").upper() != "POST":
            return PluginHttpResponse(
                {"success": False, "message": "Method Not Allowed", "detail": "Method Not Allowed"},
                status_code=405,
            )
        cfg = self._settings(context)
        state = self._state(context)
        self._prepare_identity(context, cfg, state)
        access_error = self._verify_webhook_access(cfg, state, dict(request.query or {}))
        if access_error is not None:
            status_code, detail = access_error
            return PluginHttpResponse(
                {"success": False, "message": detail, "detail": detail},
                status_code=status_code,
            )
        try:
            raw = request.content.decode("utf-8") if request.content else "{}"
            payload = json.loads(raw or "{}")
        except (UnicodeDecodeError, ValueError):
            return PluginHttpResponse(
                {"success": False, "message": "请求参数无效", "detail": "请求参数无效"},
                status_code=422,
            )
        if not isinstance(payload, dict):
            return PluginHttpResponse(
                {"success": False, "message": "请求参数无效", "detail": "请求参数无效"},
                status_code=422,
            )
        event = payload.get("event")
        if not isinstance(event, str) or not (1 <= len(event) <= 64):
            return PluginHttpResponse(
                {"success": False, "message": "请求参数无效", "detail": "请求参数无效"},
                status_code=422,
            )
        for optional_key in ("notification", "message", "sender"):
            if payload.get(optional_key) is not None and not isinstance(payload.get(optional_key), dict):
                return PluginHttpResponse(
                    {"success": False, "message": "请求参数无效", "detail": "请求参数无效"},
                    status_code=422,
                )
        if payload.get("recipient") is not None and not isinstance(payload.get("recipient"), dict):
            return PluginHttpResponse(
                {"success": False, "message": "请求参数无效", "detail": "请求参数无效"},
                status_code=422,
            )
        if not isinstance(payload.get("recipient"), dict):
            payload["recipient"] = {}
        try:
            result = await self._receive_forum_webhook(context, cfg, state, payload, None)
            return PluginHttpResponse(result, status_code=200)
        except _WebhookError as exc:
            return PluginHttpResponse(
                {"success": False, "message": exc.detail, "detail": exc.detail},
                status_code=exc.status_code,
            )
