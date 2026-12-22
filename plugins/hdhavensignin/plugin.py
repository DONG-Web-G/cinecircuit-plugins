"""栖影签到（CineCircuit 插件）。

站点：栖影 HDHaven（https://hdhaven.com）—— Next.js 前端 + JSON REST API。
签到接口：
- 普通签到：POST /api/account/checkin
- 赌狗签到：POST /api/account/checkin/gamble

登录：POST /api/auth/login（账号密码 + Cloudflare Turnstile token），成功后下发
``hdh_session`` Cookie；也可在配置里直接粘贴浏览器 Cookie 跳过登录。
"""
from __future__ import annotations

import asyncio
import base64
import json
import time
import uuid
import zlib
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .browser_session import BrowserProfile, backend_capabilities
from .client import HDHavenClient, HDHavenError
from .common import (
    DEFAULT_CRON,
    HISTORY_LIMIT,
    LOGGER,
    RUN_RECORDS_LIMIT,
    RUN_RECORDS_MAX_AGE_DAYS,
    STATE_NAMESPACE,
    epoch,
    format_local_time,
    get_system_proxy,
    has_cf_clearance_cookie,
    local_now,
    resolve_base_url,
    local_timezone,
    next_cron_time,
    safe_bool,
    safe_cron,
    safe_int,
    safe_nonnegative_int,
    safe_str,
    utc_now,
)
from .manifest import manifest

try:  # 可选：宿主装了 playwright 才启用自动 Turnstile
    from . import browser_login as _browser_login_module
except Exception:  # pragma: no cover
    _browser_login_module = None

_COMPRESS_THRESHOLD_BYTES = 180_000
API_ACTION_TIMEOUTS = {"page": 15, "checkin": 120, "refresh": 60, "test": 60}


def _new_simulated_browser(*args: Any, **kwargs: Any) -> Any:
    """创建仿真浏览器（通过模块属性查找，便于测试替换 browser_session.SimulatedBrowser）。"""
    from . import browser_session as _bs

    return _bs.SimulatedBrowser(*args, **kwargs)


def _pack_state(value: Any) -> Any:
    """Store large JSON values compressed so they stay under the state size limit."""
    if value is None:
        return None
    try:
        encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    except (TypeError, ValueError):
        return None
    if len(encoded.encode("utf-8")) <= _COMPRESS_THRESHOLD_BYTES:
        return value
    compressed = zlib.compress(encoded.encode("utf-8"), 6)
    return {"__hdh_z__": base64.b64encode(compressed).decode("ascii")}


def _unpack_state(value: Any) -> Any:
    if isinstance(value, dict) and set(value.keys()) == {"__hdh_z__"}:
        try:
            raw = base64.b64decode(str(value.get("__hdh_z__") or ""))
            return json.loads(zlib.decompress(raw).decode("utf-8"))
        except Exception:
            return None
    return value


def _required_field_errors(config: object) -> List[str]:
    values = config if isinstance(config, dict) else {}
    errors: List[str] = []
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


def _enable_config_errors(context: PluginContext) -> List[str]:
    errors = _required_field_errors(context.config)
    config = dict(context.config or {})
    if not safe_bool(config.get("enabled", True), True):
        errors.append("请先在插件配置中开启「启用定时签到」")
    return errors


def _allow_plugin_notifications(context: PluginContext) -> None:
    gateway = getattr(context, "notifications", None)
    if gateway is not None and hasattr(gateway, "enabled"):
        gateway.enabled = True


class HdhavenSigninPlugin(PluginBase):
    """栖影（HDHaven）每日签到插件。"""

    manifest = manifest
    api_action_timeouts = API_ACTION_TIMEOUTS
    disabled_read_actions = ("page",)

    def __init__(self) -> None:
        self._checking = False

    # ------------------------------------------------------------------ 生命周期
    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    # ------------------------------------------------------------------ 配置 / 状态
    @staticmethod
    def _state(context: PluginContext):
        return context.state.scoped(STATE_NAMESPACE)

    @staticmethod
    def _settings(context: PluginContext) -> Dict[str, Any]:
        config = dict(context.config or {})
        mode = safe_str(config.get("signin_mode")) or "normal"
        if mode not in {"normal", "gambler"}:
            mode = "normal"
        return {
            "enabled": safe_bool(config.get("enabled", True), True),
            "notify": safe_bool(config.get("notification_enabled", True), True),
            "username": safe_str(config.get("username")),
            "password": str(config.get("password") or "").strip(),
            "base_url": resolve_base_url(config.get("base_url")),
            "cookie": str(config.get("cookie") or "").strip(),
            "signin_mode": mode,
            "cron": safe_cron(config.get("cron", DEFAULT_CRON), DEFAULT_CRON),
            "retry_count": safe_int(config.get("retry_count", 1), 1, 0, 10),
            "retry_interval": safe_int(config.get("retry_interval", 2), 2, 1, 24),
            "history_days": safe_int(config.get("history_days", 30), 30, 1, 3650),
            "use_proxy": safe_bool(config.get("use_proxy", False), False),
            "emulate_browser": safe_bool(config.get("emulate_browser", True), True),
            "cf_auto": safe_bool(config.get("cf_auto", True), True),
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

    # ------------------------------------------------------------------ 客户端
    def _browser_solver(self):
        """返回浏览器 Turnstile 求解函数；宿主没有可用的 playwright/浏览器内核时返回 None。"""
        module = _browser_login_module
        if module is None:
            return None
        try:
            if not module.playwright_available():
                return None
        except Exception:
            return None

        def _solve(site_key: str, base_url: str) -> str:
            return module.mint_turnstile_token(site_key, base_url, timeout=45)

        return _solve

    def _browser_module(self):
        return _browser_login_module

    def _real_browser_available(self) -> bool:
        module = self._browser_module()
        if module is None:
            return False
        try:
            return bool(module.playwright_available())
        except Exception:
            return False

    def _make_client(self, cfg: Dict[str, Any]) -> HDHavenClient:
        proxy_url = get_system_proxy() if cfg["use_proxy"] else None
        client = HDHavenClient(
            base_url=cfg["base_url"],
            username=cfg["username"],
            password=cfg["password"],
            cookie=cfg["cookie"] or self._cached_cookie(cfg),
            use_proxy=cfg["use_proxy"],
            proxy_url=proxy_url,
            browser_login=self._browser_solver(),
            emulate_browser=bool(cfg.get("emulate_browser", True)),
            browser_profile=BrowserProfile(),
        )
        # 过 Cloudflare 盾（与人人人守护者一致的思路）：遇到挑战页时优先用
        # 真实浏览器导航拿 cf_clearance，没有真实浏览器则退化为仿真浏览器导航。
        if cfg.get("cf_auto", True):
            client.cf_solver = self._cf_solver(proxy_url)
        else:
            client.cf_auto_disabled = True
        return client

    def _cf_solver(self, proxy_url: Optional[str]):
        """返回 Cloudflare 过盾函数：真实浏览器优先（navigate + 等挑战通过 + 取 Cookie）。"""

        def _solve(base_url: str, cookie: str = "") -> Dict[str, Any]:
            module = self._browser_module()
            if module is not None and self._real_browser_available():
                try:
                    outcome = module.browser_clearance(
                        base_url=base_url, proxy=proxy_url, cookie=cookie, timeout=60
                    )
                    if isinstance(outcome, dict) and outcome:
                        return outcome
                except Exception as exc:  # pragma: no cover - 浏览器异常不影响 HTTP 兜底
                    LOGGER.warning("[栖影签到] 真实浏览器过盾异常：%s", exc)
            return {}

        return _solve

    def _cached_cookie(self, cfg: Dict[str, Any]) -> str:
        # 由 _checkin_once 临时注入到 client 后回写；这里只返回已持久化的会话
        return ""

    def _browser_emulation_info(self, cfg: Dict[str, Any]) -> Dict[str, Any]:
        """给页面展示当前仿真浏览器的状态。"""
        caps = backend_capabilities()
        backend = "curl_cffi" if caps.get("curl_cffi") else ("httpx" if caps.get("httpx") else "none")
        return {
            "enabled": bool(cfg.get("emulate_browser", True)),
            "backend": backend,
            "tlsImpersonation": bool(caps.get("curl_cffi")),
            "realBrowserAvailable": self._real_browser_available(),
        }

    # ------------------------------------------------------------------ Cloudflare 盾状态
    def _record_cf_state(self, state: Any, success: bool, message: str = "") -> None:
        """记录过盾结果（对应人人人守护者的 CF 盾状态面板）。"""
        try:
            now_text = local_now().strftime("%Y-%m-%d %H:%M:%S")
            record = dict(self._get(state, "cf_state", {}) or {})
            record["last_time"] = now_text
            record["last_success"] = bool(success)
            record["message"] = str(message or "")
            if success:
                record["last_success_time"] = now_text
            else:
                record["last_failure_time"] = now_text
            self._set(state, "cf_state", record)
        except Exception as exc:
            LOGGER.warning("[栖影签到] 写入过盾状态失败：%s", exc)

    def _cf_info(self, cfg: Dict[str, Any], state: Any) -> Dict[str, Any]:
        """给页面展示 Cloudflare 盾状态。"""
        cf_state = self._get(state, "cf_state", {}) or {}
        cookie_now = cfg["cookie"] or self._get(state, "session_cookie", "") or ""
        has_cf_clearance = has_cf_clearance_cookie(cookie_now)
        return {
            "enabled": True,
            "realBrowserAvailable": self._real_browser_available(),
            "hasCfClearance": has_cf_clearance,
            "lastTime": str(cf_state.get("last_time") or ""),
            "lastSuccess": bool(cf_state.get("last_success")),
            "lastSuccessTime": str(cf_state.get("last_success_time") or ""),
            "message": str(cf_state.get("message") or ""),
        }

    # ------------------------------------------------------------------ 通知
    async def _send_notification(
        self, context: PluginContext, cfg: Dict[str, Any], title: str, text: str
    ) -> str:
        if not cfg["notify"]:
            return "未发送（结果通知已关闭）"
        try:
            _allow_plugin_notifications(context)
            result = await context.notifications.send(title, text)
            if isinstance(result, dict) and result.get("skipped"):
                return f"未发送（{result.get('reason') or '插件通知开关未开启'}）"
            return "已提交 CineCircuit 通知链"
        except Exception as exc:
            context.logger.error("[栖影通知] 提交失败 | 标题=%s | 原因=%s", title, exc)
            return "提交失败（详见错误日志）"

    # ------------------------------------------------------------------ 核心：签到
    async def _browser_checkin(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, trigger: str
    ) -> Optional[Dict[str, Any]]:
        """用真实浏览器完成登录 + 签到（Turnstile 由浏览器完成）。

        返回 None 表示浏览器不可用（走 HTTP 仿真/账号密码路径）；否则返回签到结果
        （成功或失败都会给出明确 message）。
        """
        module = self._browser_module()
        if module is None or not self._real_browser_available():
            return None
        proxy_url = get_system_proxy() if cfg["use_proxy"] else None
        # 用配置里的 Cookie（若有）；状态里保存的 Cookie 可能已过期，让真实浏览器重新登录刷新
        cookie = cfg["cookie"] or ""
        try:
            outcome = await asyncio.to_thread(
                module.run_browser_checkin,
                base_url=cfg["base_url"],
                username=cfg["username"],
                password=cfg["password"],
                mode=cfg["signin_mode"],
                timeout=90,
                headless=True,
                proxy=proxy_url,
                cookie=cookie,
                fetch_account=True,
            )
        except Exception as exc:
            return {"ok": False, "status": "签到失败", "message": f"仿真浏览器执行失败：{exc}", "error_code": "browser_error"}
        if not isinstance(outcome, dict):
            return {"ok": False, "status": "签到失败", "message": "仿真浏览器返回结果无效", "error_code": "browser_error"}
        if outcome.get("ok"):
            session_cookie = str(outcome.get("cookie") or "")
            if session_cookie:
                self._set(state, "session_cookie", session_cookie)
            checkin = outcome.get("checkin") or {}
            account = outcome.get("account")
            if isinstance(account, dict) and account:
                self._set(state, "account", account)
                self._set(state, "account_updated_at", local_now().strftime("%Y-%m-%d %H:%M:%S"))
            return {
                "ok": True,
                "status": str(checkin.get("status") or "签到成功"),
                "message": str(checkin.get("message") or ""),
                "reward": safe_int(checkin.get("signin_points"), 0),
                "points_after": checkin.get("points_after"),
                "already_checked_in": bool(checkin.get("already_checked_in")),
                "mode": str(checkin.get("mode") or cfg["signin_mode"]),
                "outcome": str(checkin.get("outcome") or ""),
                "accountRefreshed": isinstance(account, dict) and bool(account),
            }
        return {
            "ok": False,
            "status": "签到失败",
            "message": str(outcome.get("error") or "仿真浏览器签到失败"),
            "error_code": f"browser_{outcome.get('stage') or 'error'}",
        }

    async def _checkin_once(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        state: Any,
        *,
        trigger: str = "scheduled",
    ) -> Dict[str, Any]:
        if self._checking:
            return {"success": False, "status": "跳过", "message": "已有签到任务在执行", "skipped": True}
        self._checking = True
        started = time.monotonic()
        started_local = local_now().strftime("%Y-%m-%d %H:%M:%S")
        attempt_no = 0
        try:
            retry_info = self._get(state, "retry", {}) or {}
            if isinstance(retry_info, dict):
                attempt_no = safe_int(retry_info.get("attempt"), 0)
        except Exception:
            attempt_no = 0
        result: Dict[str, Any] = {
            "ok": False,
            "status": "签到失败",
            "message": "",
            "reward": 0,
            "points_after": None,
            "already_checked_in": False,
            "mode": cfg["signin_mode"],
            "trigger": trigger,
            "date": started_local,
            "duration_ms": 0,
        }
        try:
            if not cfg["username"] or not cfg["password"]:
                if not cfg["cookie"]:
                    raise HDHavenError("未配置栖影账号、密码或 Cookie", code="missing_credentials")
            # 有真实浏览器时优先走「真实浏览器 + 页面登录」路径（Turnstile 由浏览器完成）
            if not cfg["cookie"] and self._real_browser_available():
                browser_outcome = await self._browser_checkin(context, cfg, state, trigger)
                if browser_outcome is not None:
                    if not browser_outcome.get("ok"):
                        raise HDHavenError(
                            str(browser_outcome.get("message") or "仿真浏览器签到失败"),
                            code=str(browser_outcome.get("error_code") or "browser_error"),
                        )
                    result.update(
                        {
                            "ok": True,
                            "status": browser_outcome.get("status") or "签到成功",
                            "message": browser_outcome.get("message") or "",
                            "reward": safe_int(browser_outcome.get("reward"), 0),
                            "points_after": browser_outcome.get("points_after"),
                            "already_checked_in": bool(browser_outcome.get("already_checked_in")),
                            "mode": browser_outcome.get("mode") or cfg["signin_mode"],
                            "outcome": browser_outcome.get("outcome") or "",
                            "account_refreshed": bool(browser_outcome.get("accountRefreshed", True)),
                        }
                    )
                    retry_info = {}
                    self._set(state, "retry", retry_info)
                    self._record_history(state, cfg, result)
                    self._update_last_account(state, cfg, client=None, result=result)
                    self._set(state, "last_checkin_at", started_local)
                    self._set(state, "last_success_date", started_local[:10])
                    if not result["already_checked_in"]:
                        icon = "🎲" if cfg["signin_mode"] == "gambler" else "✅"
                        await self._send_notification(
                            context,
                            cfg,
                            title=f"【{icon} 栖影签到成功】",
                            text=(
                                "📢 执行结果\n"
                                "━━━━━━━━━━\n"
                                f"🕐 时间：{started_local}\n"
                                f"✨ 状态：{result['status']}\n"
                                f"🎁 积分变化：{result['reward']}\n"
                                f"💰 当前积分：{result['points_after'] if result['points_after'] is not None else '—'}\n"
                                "━━━━━━━━━━"
                            ),
                        )
                    LOGGER.info(
                        "[栖影签到] 仿真浏览器签到成功 | 模式=%s | 状态=%s | 积分变化=%s | 耗时=%.1f 秒",
                        cfg["signin_mode"], result["status"], result["reward"], time.monotonic() - started,
                    )
                    result["duration_ms"] = int((time.monotonic() - started) * 1000)
                    return result
            client = self._make_client(cfg)
            client.cookie = cfg["cookie"] or self._get(state, "session_cookie", "") or ""
            try:
                if not client.cookie:
                    session_cookie = await asyncio.to_thread(client.login)
                    if session_cookie:
                        self._set(state, "session_cookie", session_cookie)
                        LOGGER.info("[栖影签到] 账号密码登录成功，已保存会话 Cookie")
                else:
                    LOGGER.info("[栖影签到] 使用已保存的会话 Cookie 直接签到")
                # 过盾成功后把 cf_clearance 一并并入会话 Cookie，后续请求继续复用
                if getattr(client, "cf_solved", False) or getattr(client, "cf_clearance", False):
                    if getattr(client, "cf_clearance", False):
                        merged_cookie = client._cookie_header()
                        if merged_cookie and has_cf_clearance_cookie(merged_cookie):
                            self._set(state, "session_cookie", merged_cookie)
                        self._record_cf_state(state, True, "签到请求遇到 Cloudflare 挑战，已过盾并取得 cf_clearance")
                    else:
                        self._record_cf_state(state, True, "签到请求遇到 Cloudflare 挑战，导航正常（未触发挑战）")
                try:
                    outcome = await asyncio.to_thread(client.checkin, cfg["signin_mode"])
                except HDHavenError as exc:
                    # 会话过期：有账号密码时强制重新登录后重试一次
                    if exc.status_code == 401 and cfg["username"] and cfg["password"]:
                        if cfg["cookie"]:
                            # 配置里的 Cookie 已失效：提示用户重新复制，不去尝试 Turnstile 登录
                            raise HDHavenError(
                                "栖影会话 Cookie 已失效，请在浏览器重新登录后复制新的 Cookie 粘贴到配置",
                                code="cookie_expired",
                                status_code=401,
                            ) from exc
                        LOGGER.warning("[栖影签到] 会话已失效，尝试重新登录：%s", exc)
                        client.cookie = ""
                        client._session_cookie = ""
                        client.cf_solved = False
                        client.cf_clearance_until = None
                        session_cookie = await asyncio.to_thread(client.login)
                        if session_cookie:
                            self._set(state, "session_cookie", session_cookie)
                        outcome = await asyncio.to_thread(client.checkin, cfg["signin_mode"])
                    else:
                        raise
            finally:
                client.close()
            result.update(
                {
                    "ok": True,
                    "status": outcome.get("status") or "签到成功",
                    "message": outcome.get("message") or "",
                    "reward": safe_int(outcome.get("signin_points"), 0),
                    "points_after": outcome.get("points_after"),
                    "already_checked_in": bool(outcome.get("already_checked_in")),
                    "mode": outcome.get("mode") or cfg["signin_mode"],
                    "outcome": outcome.get("outcome") or "",
                }
            )
            # 成功：清理重试计划、更新最近签到与账号信息
            retry_info = {}
            self._set(state, "retry", retry_info)
            self._record_history(state, cfg, result)
            self._update_last_account(state, cfg, client=None, result=result)
            self._set(state, "last_checkin_at", started_local)
            self._set(state, "last_success_date", started_local[:10])
            if not outcome.get("already_checked_in"):
                icon = "🎲" if cfg["signin_mode"] == "gambler" else "✅"
                await self._send_notification(
                    context,
                    cfg,
                    title=f"【{icon} 栖影签到成功】",
                    text=(
                        "📢 执行结果\n"
                        "━━━━━━━━━━\n"
                        f"🕐 时间：{started_local}\n"
                        f"✨ 状态：{result['status']}\n"
                        f"🎁 积分变化：{result['reward']}\n"
                        f"💰 当前积分：{result['points_after'] if result['points_after'] is not None else '—'}\n"
                        "━━━━━━━━━━"
                    ),
                )
            LOGGER.info(
                "[栖影签到] 成功 | 模式=%s | 状态=%s | 积分变化=%s | 耗时=%.1f 秒",
                cfg["signin_mode"], result["status"], result["reward"], time.monotonic() - started,
            )
        except Exception as exc:
            message = str(exc)
            result["ok"] = False
            result["status"] = "签到失败"
            result["message"] = message
            result["error_code"] = getattr(exc, "code", "")
            if result.get("error_code") == "cf_blocked":
                self._record_cf_state(state, False, message)
            # 失败重试安排
            current = attempt_no + 1
            if current <= cfg["retry_count"]:
                next_run = utc_now() + timedelta(hours=cfg["retry_interval"])
                self._set(state, "retry", {"attempt": current, "next_at": epoch(next_run)})
                retry_text = f"将于 {format_local_time(next_run)} 重试（{current}/{cfg['retry_count']}）"
            else:
                self._set(state, "retry", {})
                retry_text = "不再重试"
            LOGGER.error("[栖影签到] 失败 | 触发=%s | 原因=%s | %s", trigger, message, retry_text)
            self._record_history(state, cfg, result)
            await self._send_notification(
                context,
                cfg,
                title="【❌ 栖影签到失败】",
                text=(
                    "📢 执行结果\n"
                    "━━━━━━━━━━\n"
                    f"🕐 时间：{started_local}\n"
                    f"❌ 状态：签到失败\n"
                    f"💬 原因：{message}\n"
                    f"🔄 重试：{retry_text}\n"
                    "━━━━━━━━━━"
                ),
            )
        finally:
            self._checking = False
        result["duration_ms"] = int((time.monotonic() - started) * 1000)
        return result

    # ------------------------------------------------------------------ Cloudflare 过盾
    async def _refresh_cf(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> tuple:
        """立即过 Cloudflare 盾并刷新 Cookie（对应人人人守护者的 /refresh_cookie）。

        顺序：真实浏览器导航拿全部 Cookie（含 cf_clearance）→ 否则 HTTP 仿真首页
        导航尝试拿 clearance。成功后把 Cookie 并入会话；失败保留原 Cookie 并记录状态。
        """
        del context
        proxy_url = get_system_proxy() if cfg["use_proxy"] else None
        current_cookie = cfg["cookie"] or self._get(state, "session_cookie", "") or ""
        # HTTP 仿真兜底放在最前：没有 playwright 的宿主（如 CineCircuit 容器）也能
        # 用浏览器头/TLS 指纹导航首页拿到 cf_clearance；有真实浏览器时再交给浏览器。
        sim_message = ""
        client = self._make_client(cfg)
        client.cookie = current_cookie
        sim_created = False
        try:
            sim = getattr(client, "_sim", None)
            # 即使客户端没有内建仿真浏览器（如被替换的客户端），也尝试用模块级
            # SimulatedBrowser 访问首页过盾。
            if sim is None and cfg.get("emulate_browser", True):
                try:
                    sim = _new_simulated_browser(
                        base_url=cfg["base_url"],
                        proxy_url=proxy_url,
                        profile=BrowserProfile(),
                    )
                    sim_created = True
                except Exception:
                    sim = None
            if sim is not None:
                sim.set_cookie(client._cookie_header())
                ok, msg = await asyncio.to_thread(sim.fetch_clearance, cfg["base_url"], 30)
                sim_message = str(msg or "")
                sim_cookie = str(getattr(sim, "cookie_header", lambda: "")() or "")
                if has_cf_clearance_cookie(sim_cookie):
                    try:
                        client._merge_cookie_string(sim_cookie)
                    except Exception:
                        pass
                merged = client._cookie_header()
                if has_cf_clearance_cookie(merged) and merged != current_cookie:
                    self._set(state, "session_cookie", merged)
                    text = "已通过 Cloudflare 盾（HTTP 仿真，cf_clearance 已更新）"
                    self._record_cf_state(state, True, text)
                    LOGGER.info("[栖影签到] 过盾成功 | %s", text)
                    return True, text
                if ok:
                    # 仿真导航拿到正常页面：站点当前未触发挑战
                    text = sim_message or "站点未触发 Cloudflare 挑战"
                    self._record_cf_state(state, True, text)
                    return True, text
        finally:
            if sim_created and sim is not None:
                try:
                    sim.close()
                except Exception:
                    pass
            client.close()
        # 仿真导航失败：交给真实浏览器完成 JS 挑战
        module = self._browser_module()
        if module is not None and self._real_browser_available():
            try:
                outcome = await asyncio.to_thread(
                    module.browser_clearance,
                    base_url=cfg["base_url"],
                    proxy=proxy_url,
                    cookie=current_cookie,
                    timeout=60,
                )
            except Exception as exc:
                outcome = {"ok": False, "error": f"浏览器过盾异常：{exc}"}
            if isinstance(outcome, dict) and outcome.get("ok"):
                cookie_str = str(outcome.get("cookie") or "")
                if cookie_str:
                    self._set(state, "session_cookie", cookie_str)
                    has_cf = bool(outcome.get("has_cf_clearance")) or has_cf_clearance_cookie(cookie_str)
                    msg = (
                        f"已通过 Cloudflare 盾（cf_clearance 已更新，Cookie 长度 {len(cookie_str)}）"
                        if has_cf
                        else f"已访问站点并刷新 Cookie（长度 {len(cookie_str)}）"
                    )
                    self._record_cf_state(state, True, msg)
                    LOGGER.info("[栖影签到] 过盾成功 | %s", msg)
                    return True, msg
            err = (outcome or {}).get("error") if isinstance(outcome, dict) else ""
            if err:
                LOGGER.warning("[栖影签到] 真实浏览器过盾失败：%s", err)
                if not sim_message:
                    sim_message = err
        text = "未能通过 Cloudflare 挑战" + (f"（{sim_message}）" if sim_message else "")
        self._record_cf_state(state, False, text)
        return False, text

    # ------------------------------------------------------------------ 账号信息刷新
    async def _refresh_account(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any
    ) -> Dict[str, Any]:
        # 真实浏览器可用时，先走浏览器登录拿账号信息
        if not cfg["cookie"] and not (cfg["username"] and cfg["password"]):
            if not self._get(state, "session_cookie", ""):
                raise HDHavenError("未配置栖影账号、密码或 Cookie", code="missing_credentials")
        if not cfg["cookie"] and self._real_browser_available():
            module = self._browser_module()
            proxy_url = get_system_proxy() if cfg["use_proxy"] else None
            cookie = cfg["cookie"] or ""
            try:
                outcome = await asyncio.to_thread(
                    module.run_browser_checkin,
                    base_url=cfg["base_url"],
                    username=cfg["username"],
                    password=cfg["password"],
                    mode=cfg["signin_mode"],
                    timeout=90,
                    headless=True,
                    proxy=proxy_url,
                    cookie=cookie,
                    fetch_account=True,
                )
            except Exception as exc:
                outcome = {"ok": False, "error": f"仿真浏览器执行失败：{exc}"}
            if isinstance(outcome, dict) and outcome.get("ok"):
                if outcome.get("cookie"):
                    self._set(state, "session_cookie", str(outcome["cookie"]))
                account = outcome.get("account")
                if isinstance(account, dict) and account:
                    self._set(state, "account", account)
                    self._set(state, "account_updated_at", local_now().strftime("%Y-%m-%d %H:%M:%S"))
                    return account
            else:
                module_err = (outcome or {}).get("error") if isinstance(outcome, dict) else ""
                if module_err:
                    LOGGER.warning("[栖影签到] 仿真浏览器刷新账号失败：%s", module_err)
                if isinstance(outcome, dict) and outcome.get("stage") == "cloudflare":
                    self._record_cf_state(state, False, str(module_err or "仿真浏览器未能通过 Cloudflare 盾"))
        client = self._make_client(cfg)
        client.cookie = cfg["cookie"] or self._get(state, "session_cookie", "") or ""
        try:
            if not client.cookie:
                if not (cfg["username"] and cfg["password"]):
                    raise HDHavenError("未配置栖影账号、密码或 Cookie", code="missing_credentials")
                session_cookie = await asyncio.to_thread(client.login)
                if session_cookie:
                    self._set(state, "session_cookie", session_cookie)
            try:
                if getattr(client, "cf_solved", False) and getattr(client, "cf_clearance", False):
                    merged_cookie = client._cookie_header()
                    if merged_cookie and has_cf_clearance_cookie(merged_cookie):
                        self._set(state, "session_cookie", merged_cookie)
                    self._record_cf_state(state, True, "刷新账号信息遇到 Cloudflare 挑战，已过盾并取得 cf_clearance")
                account = await asyncio.to_thread(client.get_account_info)
            except HDHavenError as exc:
                if getattr(exc, "code", "") == "cf_blocked":
                    self._record_cf_state(state, False, str(exc))
                if exc.status_code == 401 and cfg["username"] and cfg["password"]:
                    if cfg["cookie"]:
                        raise HDHavenError(
                            "栖影会话 Cookie 已失效，请在浏览器重新登录后复制新的 Cookie 粘贴到配置",
                            code="cookie_expired",
                            status_code=401,
                        ) from exc
                    client.cookie = ""
                    client._session_cookie = ""
                    # 401 重登：清掉旧的过盾状态，按需重新过盾
                    client.cf_solved = False
                    client.cf_clearance_until = None
                    session_cookie = await asyncio.to_thread(client.login)
                    if session_cookie:
                        self._set(state, "session_cookie", session_cookie)
                    account = await asyncio.to_thread(client.get_account_info)
                else:
                    raise
        finally:
            client.close()
        self._set(state, "account", account)
        self._set(state, "account_updated_at", local_now().strftime("%Y-%m-%d %H:%M:%S"))
        return account

    # ------------------------------------------------------------------ 历史 / 运行记录
    def _record_history(self, state: Any, cfg: Dict[str, Any], result: Dict[str, Any]) -> None:
        """写入一条签到记录（同一天保留最后结果；失败时累计失败次数）。"""
        try:
            history = self._get(state, "history", []) or []
            if not isinstance(history, list):
                history = []
            history = [item for item in history if isinstance(item, dict)]
            record = {
                "date": str(result.get("date") or local_now().strftime("%Y-%m-%d %H:%M:%S")),
                "status": str(result.get("status") or "签到失败"),
                "message": str(result.get("message") or ""),
                "reward": safe_int(result.get("reward"), 0),
                "points_after": result.get("points_after"),
                "mode": str(result.get("mode") or cfg["signin_mode"]),
                "trigger": str(result.get("trigger") or ""),
                "already_checked_in": bool(result.get("already_checked_in")),
                "failure_count": 0,
            }
            day = record["date"][:10]
            success = bool(result.get("ok"))
            if success:
                existing_index = -1
                for index, item in enumerate(history):
                    if str(item.get("date") or "").startswith(day):
                        existing_index = index
                        break
                if existing_index >= 0:
                    history[existing_index] = record
                else:
                    history.append(record)
            else:
                existing_index = -1
                for index, item in enumerate(history):
                    if str(item.get("date") or "").startswith(day):
                        existing_index = index
                        break
                if existing_index >= 0:
                    last = history[existing_index]
                    if "失败" in str(last.get("status") or ""):
                        failure_count = safe_int(last.get("failure_count"), 0) + 1
                        last.update(record)
                        last["failure_count"] = failure_count
                        history[existing_index] = last
                    # 当天已经成功过：忽略新的失败记录
                else:
                    record["failure_count"] = 1
                    history.append(record)
            history.sort(key=lambda item: str(item.get("date") or ""))
            history_days = cfg["history_days"]
            cutoff = utc_now() - timedelta(days=history_days)
            kept = []
            for item in history:
                try:
                    when = datetime.strptime(
                        str(item.get("date") or "")[:19], "%Y-%m-%d %H:%M:%S"
                    ).replace(tzinfo=local_timezone())
                except Exception:
                    kept.append(item)
                    continue
                if when.astimezone(timezone.utc) >= cutoff:
                    kept.append(item)
            kept = kept[-HISTORY_LIMIT:]
            self._set(state, "history", kept)
        except Exception as exc:
            LOGGER.warning("[栖影签到] 写入历史记录失败：%s", exc)

    def _append_run_record(self, state: Any, record: Dict[str, Any]) -> None:
        try:
            records = self._get(state, "run_records", []) or []
            if not isinstance(records, list):
                records = []
            records = [item for item in records if isinstance(item, dict)]
            records.insert(0, dict(record))
            cutoff = utc_now() - timedelta(days=RUN_RECORDS_MAX_AGE_DAYS)
            retained: List[Dict[str, Any]] = []
            for item in records:
                try:
                    when = datetime.strptime(
                        str(item.get("time") or "")[:19], "%Y-%m-%d %H:%M:%S"
                    ).replace(tzinfo=local_timezone())
                except Exception:
                    continue
                if when.astimezone(timezone.utc) >= cutoff:
                    retained.append(item)
                if len(retained) >= RUN_RECORDS_LIMIT:
                    break
            self._set(state, "run_records", retained)
        except Exception as exc:
            LOGGER.warning("[栖影签到] 写入运行记录失败：%s", exc)

    def _update_last_account(self, state: Any, cfg: Dict[str, Any], client: Any, result: Dict[str, Any]) -> None:
        """签到后尽量刷新一次账号信息（失败不影响签到结果）。"""
        try:
            account = self._get(state, "account", None)
            if isinstance(account, dict) and result.get("points_after") is not None:
                updated = dict(account)
                updated["points"] = safe_nonnegative_int(result.get("points_after"))
                updated["checkin_today"] = True
                updated["last_checkin"] = (result.get("date") or "")[:10]
                self._set(state, "account", updated)
        except Exception:
            pass

    # ------------------------------------------------------------------ 入口
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        cfg = self._settings(context)
        state = self._state(context)
        trigger = str(getattr(context, "trigger", "manual") or "manual")
        if not cfg["enabled"] and trigger == "scheduled":
            return {"status": "skipped", "reason": "disabled"}
        return await self._dispatch(context, cfg, state, trigger=trigger)

    async def run_job(self, job: Any, context: PluginContext) -> Dict[str, Any]:
        del job
        return await self.run(context)

    async def _dispatch(
        self, context: PluginContext, cfg: Dict[str, Any], state: Any, *, trigger: str
    ) -> Dict[str, Any]:
        # 一次性开关：立即签到一次
        manual = trigger == "manual"
        try:
            gateway = context.sdk.require("configuration") if getattr(context, "sdk", None) is not None else None
            if gateway is not None and hasattr(gateway, "consume_switch"):
                if gateway.consume_switch("onlyonce"):
                    manual = True
        except Exception:
            pass
        state.set("onlyonce", False)
        now = epoch(utc_now())
        retry_info = self._get(state, "retry", {}) or {}
        retry_due = isinstance(retry_info, dict) and float(retry_info.get("next_at") or 0) > 0 and float(retry_info.get("next_at") or 0) <= now
        today = local_now().strftime("%Y-%m-%d")
        already_done_today = str(self._get(state, "last_success_date", "") or "") == today

        run_retry = retry_due
        run_manual = manual
        run_scheduled = (not manual) and cfg["enabled"] and (not retry_due) and (not already_done_today)

        if not (run_retry or run_manual or run_scheduled):
            # 今天已成功：不重复签到
            self._ensure_tick(context, cfg, state)
            return {
                "status": "completed",
                "trigger": trigger,
                "already_checked_in": True,
                "summary": "今日已签到，跳过",
            }

        result = await self._checkin_once(context, cfg, state, trigger=("manual" if manual else ("retry" if run_retry else "scheduled")))
        finished_at = local_now().strftime("%Y-%m-%d %H:%M:%S")
        status_text = result.get("status") or ("签到成功" if result.get("ok") else "签到失败")
        summary = f"{status_text}"
        if result.get("message"):
            summary = f"{status_text}：{result['message']}"
        self._append_run_record(
            state,
            {
                "id": f"{int(epoch(utc_now()))}-{uuid.uuid4().hex[:8]}",
                "action": "signin",
                "trigger": trigger,
                "status": "ok" if result.get("ok") else "failed",
                "time": finished_at,
                "summary": summary,
                "detail": str(result.get("message") or ""),
                "reward": safe_int(result.get("reward"), 0),
                "mode": str(result.get("mode") or cfg["signin_mode"]),
            },
        )
        # 成功后刷新一次账号信息（不阻塞结果，失败忽略）；浏览器路径已带账号信息时跳过
        if result.get("ok") and not result.get("account_refreshed"):
            try:
                await self._refresh_account(context, cfg, state)
            except Exception as exc:
                LOGGER.warning("[栖影签到] 刷新账号信息失败（不影响签到结果）：%s", exc)
        self._ensure_tick(context, cfg, state)
        return {
            "status": "completed" if result.get("ok") else "failed",
            "trigger": trigger,
            "executed": ["signin"],
            "finished_at": finished_at,
            "summary": summary,
            "reward": safe_int(result.get("reward"), 0),
        }

    def _ensure_tick(self, context: PluginContext, cfg: Dict[str, Any], state: Any) -> None:
        """在最近一次重试时间 <= 1 小时内安排内部唤醒（依赖宿主 jobs.schedule_event）。"""
        try:
            retry_info = self._get(state, "retry", {}) or {}
            next_at = float(retry_info.get("next_at") or 0) if isinstance(retry_info, dict) else 0
            if next_at <= 0:
                return
            now = epoch(utc_now())
            delta = next_at - now
            if delta <= 0 or delta > 3600:
                return
            delay = max(1, int(delta))
            jobs = getattr(context, "jobs", None)
            if jobs is not None and hasattr(jobs, "schedule_event"):
                jobs.schedule_event(
                    "hdhavensignin.retry",
                    {"due": [int(next_at)]},
                    key=f"retry-{int(next_at)}",
                    delay_seconds=delay,
                    survive_restart=True,
                )
        except Exception as exc:
            context.logger.warning("[栖影签到] 安排内部唤醒失败：%s", exc)

    async def on_event(self, event: Any, context: PluginContext) -> Dict[str, Any]:
        event_type = str(getattr(event, "type", "") or "")
        if event_type != "hdhavensignin.retry":
            return {"status": "skipped", "reason": "unsupported_event"}
        cfg = self._settings(context)
        state = self._state(context)
        retry_info = self._get(state, "retry", {}) or {}
        next_at = float(retry_info.get("next_at") or 0) if isinstance(retry_info, dict) else 0
        if next_at <= 0 or next_at > epoch(utc_now()):
            return {"status": "pending", "reason": "retry_not_due"}
        return await self._dispatch(context, cfg, state, trigger="retry")

    # ------------------------------------------------------------------ API
    async def handle_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> Dict[str, Any]:
        action = str(request.action or "").strip().strip("/").lower()
        method = str(request.method or "GET").upper()
        cfg = self._settings(context)
        state = self._state(context)
        payload = request.payload if isinstance(request.payload, dict) else {}

        if action == "page" and method == "GET":
            return {"success": True, "message": "", "data": self._page_payload(cfg, state)}
        if action == "checkin" and method == "POST":
            result = await self._dispatch(context, cfg, state, trigger="manual")
            return {"success": bool(result.get("status") == "completed"), "message": result.get("summary") or "", "data": result}
        if action == "refresh" and method == "POST":
            try:
                account = await self._refresh_account(context, cfg, state)
                return {"success": True, "message": "账号信息已刷新", "data": {"account": account}}
            except Exception as exc:
                return {"success": False, "message": str(exc), "data": None}
        if action == "test" and method == "POST":
            try:
                account = await self._refresh_account(context, cfg, state)
                return {"success": True, "message": "连接成功", "data": {"account": account}}
            except Exception as exc:
                return {"success": False, "message": str(exc), "data": None}
        if action == "cf" and method == "POST":
            ok, message = await self._refresh_cf(context, cfg, state)
            return {"success": ok, "message": message, "data": self._cf_info(cfg, state)}
        if action == "status" and method == "GET":
            return {"success": True, "message": "", "data": self._status_payload(cfg, state)}
        if action == "history" and method == "GET":
            history = self._get(state, "history", []) or []
            return {"success": True, "message": "", "data": {"history": history if isinstance(history, list) else []}}
        raise KeyError("插件接口不存在")

    def _page_payload(self, cfg: Dict[str, Any], state: Any) -> Dict[str, Any]:
        history = [item for item in (self._get(state, "history", []) or []) if isinstance(item, dict)]
        runs = [item for item in (self._get(state, "run_records", []) or []) if isinstance(item, dict)]
        return {
            "history": history,
            "runs": runs,
            "account": self._get(state, "account", None) or {},
            "accountUpdatedAt": self._get(state, "account_updated_at", "") or "",
            "lastCheckinAt": self._get(state, "last_checkin_at", "") or "",
            "signinMode": cfg["signin_mode"],
            "retry": self._get(state, "retry", {}) or {},
            "schedule": self._schedule_payload(cfg, state),
            "browserEmulation": self._browser_emulation_info(cfg),
            "cf": self._cf_info(cfg, state),
        }

    def _status_payload(self, cfg: Dict[str, Any], state: Any) -> Dict[str, Any]:
        return {
            "account": self._get(state, "account", None) or {},
            "accountUpdatedAt": self._get(state, "account_updated_at", "") or "",
            "lastCheckinAt": self._get(state, "last_checkin_at", "") or "",
            "alreadyCheckedInToday": str(self._get(state, "last_success_date", "") or "") == local_now().strftime("%Y-%m-%d"),
            "retry": self._get(state, "retry", {}) or {},
            "schedule": self._schedule_payload(cfg, state),
            "signinMode": cfg["signin_mode"],
            "browserEmulation": self._browser_emulation_info(cfg),
            "cf": self._cf_info(cfg, state),
        }

    def _schedule_payload(self, cfg: Dict[str, Any], state: Any) -> Dict[str, Any]:
        next_at = next_cron_time(cfg["cron"], utc_now())
        retry_info = self._get(state, "retry", {}) or {}
        retry_at = float(retry_info.get("next_at") or 0) if isinstance(retry_info, dict) else 0
        return {
            "cron": cfg["cron"],
            "nextCheckinAt": format_local_time(next_at) if next_at else "",
            "retryAt": format_local_time(retry_at) if retry_at > 0 else "",
            "enabled": bool(cfg["enabled"]),
        }
