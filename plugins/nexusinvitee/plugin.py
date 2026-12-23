# -*- coding: utf-8 -*-
"""后宫管理系统（CineCircuit 移植版）。

移植自 madrays/MoviePilot-Plugins 的 plugins.v3/nexusinvitee v3.0.0：
多体系 PT 站点邀请管理（NexusPHP / Gazelle / TTG / UNIT3D / M-Team 等），
统一展示邀请名额、后宫成员与分享率健康状态。
"""
from __future__ import annotations

import asyncio
import importlib
import re
import sys
import time
import traceback
import types
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urljoin

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

_MODULE_CACHE_NAME = "_cc_nexusinvitee_module_cache_v1"
_module_cache = sys.modules.get(_MODULE_CACHE_NAME)
if _module_cache is None:
    _module_cache = types.ModuleType(_MODULE_CACHE_NAME)
    _module_cache.entries = {}
    sys.modules[_MODULE_CACHE_NAME] = _module_cache


def _module_key(name: str) -> tuple:
    path = Path(__file__).with_name(f"{name}.py")
    return (str(path.resolve()), path.stat().st_mtime_ns, path.stat().st_size)


def _load_module(name: str):
    module = _module_cache.entries.get(_module_key(name))
    if module is not None:
        sys.modules[f"{__package__}.{name}"] = module
        return module
    module = importlib.import_module(f".{name}", package=__package__)
    _module_cache.entries[_module_key(name)] = module
    return module


requests = _load_module("http_compat")
DataManager = _load_module("data").DataManager
logger = _load_module("log").logger
manifest = _load_module("manifest").manifest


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
    settings = _settings(context.config)
    if not settings.get("enabled"):
        errors.append("请先在插件配置中开启「启用插件」")
    try:
        available = _cc_site_rows()
    except Exception:
        available = []
    if not available:
        errors.append("请先在 CineCircuit 站点管理中配置至少一个已启用的 PT 站点")
    elif settings.get("site_ids"):
        wanted = {str(item) for item in settings["site_ids"]}
        if not any(str(site.get("id")) in wanted for site in available):
            errors.append("所选站点在 CineCircuit 站点列表中不存在，请重新选择站点")
    return errors
ModuleLoader = _load_module("module_loader").ModuleLoader
_parsing = _load_module("parsing")
sanitize_invitees = _parsing.sanitize_invitees
_site_access = _load_module("site_access")
CF_CHALLENGE_REASON = _site_access.CF_CHALLENGE_REASON
classify_site_response = _site_access.classify
detect_schema = _site_access.detect_schema

NAMESPACE = "nexusinvitee"
PLUGIN_VERSION = str(getattr(manifest, "version", "1.0.7") or "1.0.7")
DEFAULT_CRON = "0 9 * * *"
REFRESH_EVENT = "nexusinvitee.refresh"
REFRESH_STALE_SECONDS = 900
DEFAULT_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
)
M_TEAM_FEATURES = ("m-team", "api.m-team.cc", "api.m-team.io")
M_TEAM_INVITE_PRICE = 80000
FAILURE_INDICATORS = [
    r"访问邀请页面失败",
    r"无法获取用户ID",
    r"获取用户信息失败",
    r"获取用户ID失败",
    r"API认证信息不完整",
    r"解析邀请页面失败",
    r"访问首页失败",
    r"数据获取失败",
    r"找不到当前登录用户",
    r"Cloudflare",
    r"Cookie\s*(?:可能)?已失效",
    r"未登录或Cookie已失效",
    r"HTTP\s*[45]\d\d",
    r"站点返回\s*403",
    r"站点服务异常",
    r"请求失败",
    r"初始化失败",
    r"网络错误",
    r"发生错误",
    r"解析站点.*时发生意外错误",
    r"站点信息不完整",
]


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


def _settings(config: Dict[str, Any]) -> Dict[str, Any]:
    cfg = dict(config or {})
    raw_ids = cfg.get("site_ids")
    if isinstance(raw_ids, str):
        raw_ids = [raw_ids]
    site_ids = [str(item) for item in (raw_ids or []) if str(item or "").strip()]
    cron = str(cfg.get("cron") or DEFAULT_CRON).strip() or DEFAULT_CRON
    return {
        "enabled": _to_bool(cfg.get("enabled"), False),
        "notify": _to_bool(cfg.get("notification_enabled", cfg.get("notify")), False),
        "cron": cron,
        "site_ids": site_ids,
    }


def get_nested_value(data_dict: Any, key_path: List[str], default: Any = None) -> Any:
    if not data_dict or not isinstance(data_dict, dict):
        return default
    if len(key_path) == 1:
        return data_dict.get(key_path[0], default)
    return get_nested_value(data_dict.get(key_path[0], {}), key_path[1:], default)


def get_site_error(cache: Any) -> str:
    """从缓存包装或站点数据中提取刷新失败信息。"""
    if not cache or not isinstance(cache, dict):
        return ""
    candidates = [cache]
    data = cache.get("data", {})
    if isinstance(data, dict):
        candidates.append(data)
        nested = data.get("data", {})
        if isinstance(nested, dict):
            candidates.append(nested)
    for candidate in candidates:
        for key in ("error", "fetch_error"):
            error = candidate.get(key)
            if error:
                return str(error)
        if candidate.get("fetch_failed"):
            invite_status = candidate.get("invite_status", {})
            if isinstance(invite_status, dict):
                reason = invite_status.get("reason")
                if reason:
                    return str(reason)
            return "获取失败"
    return ""


def extract_invitees(site_data: Any) -> List[Dict[str, Any]]:
    if not isinstance(site_data, dict):
        return []
    for path in (["invitees"], ["data", "invitees"], ["data", "data", "invitees"]):
        value = get_nested_value(site_data, path, None)
        if isinstance(value, list):
            return value
    return []


def extract_invite_status(site_data: Any) -> Dict[str, Any]:
    if not isinstance(site_data, dict):
        return {}
    for path in (["invite_status"], ["data", "invite_status"], ["data", "data", "invite_status"]):
        value = get_nested_value(site_data, path, None)
        if isinstance(value, dict):
            return value
    return {}


def _safe_int(value: Any) -> int:
    try:
        return int(float(value or 0))
    except (TypeError, ValueError):
        return 0


def _safe_float(value: Any) -> float:
    try:
        return float(value or 0)
    except (TypeError, ValueError):
        return 0.0


def _format_ts(timestamp: Any) -> str:
    try:
        ts = int(timestamp or 0)
    except (TypeError, ValueError):
        return ""
    if ts <= 0:
        return ""
    return time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(ts))


class Prescription:
    """药单统计：汇总各站点剩余邀请与可购买邀请数量。"""

    def __init__(self) -> None:
        self._cache: Dict[str, Dict[str, Any]] = {}

    def _tag(self, site_name: str, key: str, value: Any) -> None:
        self._cache.setdefault(site_name, {})[key] = value

    def setP(self, site_name: str, value: Any) -> None:
        self._tag(site_name, "p", value)

    def setT(self, site_name: str, value: Any) -> None:
        self._tag(site_name, "t", value)

    def setCBP(self, site_name: str, value: Any) -> None:
        self._tag(site_name, "cbp", value)

    def setCBT(self, site_name: str, value: Any) -> None:
        self._tag(site_name, "cbt", value)

    def setMTBuyable(self, site_name: str, value: Any) -> None:
        self._tag(site_name, "mt_buyable", value)

    def setFailed(self, site_name: str, value: Any) -> None:
        self._tag(site_name, "error", value or "获取失败")

    def _export(self) -> Dict[str, Any]:
        med_list: List[Dict[str, Any]] = []
        failed_list: List[Dict[str, Any]] = []
        total_remain = 0
        total_can_buy = 0
        for site_name, item in self._cache.items():
            site_error = item.get("error")
            if site_error:
                failed_list.append(
                    {"site": site_name, "remain": 0, "can_buy": 0, "error": str(site_error)}
                )
                continue
            site_remain = _safe_int(item.get("p")) + _safe_int(item.get("t"))
            site_can_buy = 0
            if "cbp" in item:
                site_can_buy += _safe_int(item.get("cbp")) + _safe_int(item.get("cbt"))
            if "mt_buyable" in item:
                site_can_buy += _safe_int(item.get("mt_buyable"))
            if site_remain + site_can_buy > 0:
                med_list.append(
                    {"site": site_name, "remain": site_remain, "can_buy": site_can_buy, "error": ""}
                )
                total_remain += site_remain
                total_can_buy += site_can_buy
        return {
            "total": {
                "remain": total_remain,
                "can_buy": total_can_buy,
                "failed": len(failed_list),
            },
            "details": (
                sorted(med_list, key=lambda x: (-x["remain"], -x["can_buy"], x["site"]))
                + sorted(failed_list, key=lambda x: x["site"])
            ),
        }

    def getExportText(self) -> str:
        med_data = self._export()
        lines: List[str] = []
        lines.append(
            f"汇总: 总剩余 {med_data['total']['remain']}，总可购买 {med_data['total']['can_buy']}，失败站点 {med_data['total']['failed']}"
        )
        for site in med_data["details"]:
            if site.get("error"):
                lines.append(f"站点[{site['site']}]: 获取失败[{site['error']}]")
            else:
                lines.append(f"站点[{site['site']}]: 剩余 {site['remain']}，可购买 {site['can_buy']}")
        return "\r\n".join(lines)

    def getComponentData(self) -> Dict[str, Any]:
        return self._export()


def _cc_proxy_url() -> Optional[str]:
    try:
        from app.modules.config.service import ConfigService

        svc = ConfigService()
        value: Any = None
        for name in ("get_proxy_server", "get_proxy"):
            fn = getattr(svc, name, None)
            if callable(fn):
                value = fn()
                if value:
                    break
        if isinstance(value, str) and value.strip():
            text = value.strip()
            return text if "://" in text else "http://" + text
        if isinstance(value, dict):
            host = value.get("host") or value.get("address")
            port = value.get("port")
            if host and port:
                scheme = value.get("scheme") or "http"
                return f"{scheme}://{host}:{port}"
    except Exception:  # noqa: BLE001
        return None
    return None


def _cc_site_rows() -> List[Dict[str, Any]]:
    """读取 CineCircuit 已启用的 PT 站点并转换为处理器可用的 site_info。"""
    try:
        from app.modules.config.service import ConfigService

        rows = ConfigService().get_source_instances(provider="pt", redact=False) or []
    except Exception as err:  # noqa: BLE001
        logger.warning("读取 CineCircuit 站点配置失败: %s", err)
        rows = []
    sites: List[Dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict) or row.get("enabled") is False:
            continue
        cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
        url = str(cfg.get("base_url") or cfg.get("url") or "").strip()
        name = str(row.get("name") or row.get("uid") or "").strip()
        if not name or not url:
            continue
        sites.append(
            {
                "id": str(row.get("uid") or ""),
                "name": name,
                "url": url,
                "cookie": str(cfg.get("cookie") or "").strip(),
                "ua": str(cfg.get("user_agent") or "").strip() or DEFAULT_UA,
                "apikey": str(cfg.get("api_key") or cfg.get("apikey") or "").strip(),
                "token": str(cfg.get("passkey") or cfg.get("token") or "").strip(),
                "use_proxy": _to_bool(cfg.get("use_proxy"), False),
            }
        )
    return sites


class NexusInviteePlugin(PluginBase):
    """后宫管理系统（CineCircuit 版）。"""

    manifest = manifest
    disabled_read_actions = ("page", "dashboard")
    api_action_timeouts = {"page": 30, "dashboard": 20, "refresh": 30}

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    def __init__(self) -> None:
        self._site_handlers: List[Any] = []
        self._refresh_lock: Optional[asyncio.Lock] = None
        self._refresh_lock_loop: Any = None
        self._refresh_inflight: bool = False

    def _get_refresh_lock(self) -> asyncio.Lock:
        loop = asyncio.get_running_loop()
        if self._refresh_lock is None or self._refresh_lock_loop is not loop:
            self._refresh_lock = asyncio.Lock()
            self._refresh_lock_loop = loop
        return self._refresh_lock

    # ------------------------------------------------------------- 基础工具
    @staticmethod
    def _state(context: PluginContext) -> Any:
        return context.state.scoped(NAMESPACE)

    def _get_refresh_state(self, context: PluginContext) -> Dict[str, Any]:
        try:
            value = self._state(context).get("refresh_state", {})
        except Exception:  # noqa: BLE001
            return {}
        return value if isinstance(value, dict) else {}

    def _set_refresh_state(self, context: PluginContext, **fields: Any) -> None:
        try:
            state = dict(self._get_refresh_state(context))
            state.update(fields)
            self._state(context).set("refresh_state", state)
        except Exception as err:  # noqa: BLE001
            logger.warning("更新刷新状态失败: %s", err)

    def _is_refreshing(self, context: PluginContext) -> bool:
        state = self._get_refresh_state(context)
        if not state.get("running"):
            return False
        try:
            started = float(state.get("started_at") or 0)
        except (TypeError, ValueError):
            started = 0.0
        if started and (time.time() - started) > REFRESH_STALE_SECONDS:
            return False
        return True

    # ------------------------------------------------------------ 站点抓取
    def _build_session(self, site: Dict[str, Any], is_mteam: bool) -> Any:
        session = requests.Session()
        if site.get("use_proxy"):
            proxy = _cc_proxy_url()
            if proxy:
                session.proxies = {"http": proxy, "https": proxy}
        if is_mteam:
            headers = {
                "Content-Type": "application/json",
                "User-Agent": site.get("ua") or DEFAULT_UA,
                "Accept": "application/json, text/plain, */*",
                "x-api-key": site.get("apikey", ""),
                "Referer": site.get("url", ""),
            }
            if site.get("token"):
                headers["Authorization"] = site.get("token", "")
            session.headers.update(headers)
        else:
            session.headers.update(
                {
                    "User-Agent": site.get("ua") or DEFAULT_UA,
                    "Cookie": site.get("cookie", ""),
                    "Referer": site.get("url", ""),
                    "Accept": "application/json, text/plain, */*",
                    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                    "Cache-Control": "no-cache",
                    "Pragma": "no-cache",
                    "sec-ch-ua": '"Chromium";v="134", "Not:A-Brand";v="24"',
                    "sec-ch-ua-mobile": "?0",
                    "sec-ch-ua-platform": '"Windows"',
                    "sec-fetch-dest": "empty",
                    "sec-fetch-mode": "cors",
                    "sec-fetch-site": "same-origin",
                }
            )
        return session

    @staticmethod
    def _fail_payload(message: str) -> Dict[str, Any]:
        return {
            "error": message,
            "fetch_failed": True,
            "invite_status": {
                "can_invite": False,
                "permanent_count": 0,
                "temporary_count": 0,
                "reason": message,
            },
        }

    def _get_site_invite_data(self, site: Dict[str, Any]) -> Dict[str, Any]:
        """抓取单个站点的邀请数据（同步阻塞调用，适配 CC 站点配置结构）。"""
        site_name = str(site.get("name") or "")
        site_url = str(site.get("url") or "").strip()
        site_cookie = str(site.get("cookie") or "").strip()
        ua = str(site.get("ua") or "").strip()
        url_lower = site_url.lower()

        try:
            is_mteam = any(feature in url_lower for feature in M_TEAM_FEATURES)
            if is_mteam:
                api_key = str(site.get("apikey") or "").strip()
                if not all([site_url, api_key, ua]):
                    missing = []
                    if not site_url:
                        missing.append("站点URL")
                    if not api_key:
                        missing.append("API Key")
                    if not ua:
                        missing.append("User-Agent")
                    msg = f"M-Team API认证信息不完整: {', '.join(missing)}"
                    logger.error("站点 %s %s", site_name, msg)
                    return self._fail_payload(msg)
            elif not all([site_url, site_cookie, ua]):
                missing = []
                if not site_url:
                    missing.append("站点URL")
                if not site_cookie:
                    missing.append("Cookie")
                if not ua:
                    missing.append("User-Agent")
                msg = f"站点信息不完整: {', '.join(missing)}"
                logger.error("站点 %s %s", site_name, msg)
                return self._fail_payload(msg)

            session = self._build_session(site, is_mteam)
            if is_mteam:
                # M-Team 仅走 API 鉴权：首页可能被 Cloudflare 拦截（403/5xx），不能据此判定 API 认证失败
                from .sites.mteam import MTeamHandler

                handler = MTeamHandler()
            else:
                test_response = session.get(site_url, timeout=(10, 30))
                access_reason = classify_site_response(test_response)
                if access_reason == CF_CHALLENGE_REASON:
                    # 部分站点（如 UBits）只对首页/邀请页加 Cloudflare 挑战，控制面板可正常访问；
                    # 改用 usercp.php 探测可用性，避免在进入站点处理器前就整站判失败。
                    try:
                        probe_response = session.get(urljoin(site_url, "usercp.php"), timeout=(10, 30))
                    except Exception:  # noqa: BLE001
                        probe_response = None
                    if probe_response is not None and probe_response.status_code < 400:
                        if not classify_site_response(probe_response):
                            test_response = probe_response
                            access_reason = None
                if access_reason:
                    logger.error("站点 %s 访问验证失败: %s", site_name, access_reason)
                    return self._fail_payload(access_reason)
                schema = detect_schema(test_response.text, site_url)
                handler = ModuleLoader.get_handler_for_schema(schema, self._site_handlers)
                if handler is None:
                    handler = ModuleLoader.get_handler_for_site(site_url, self._site_handlers)
                if handler is None:
                    from .sites.nexusphp import NexusPhpHandler

                    handler = NexusPhpHandler()

            site_data = handler.parse_invite_page(site, session)
            if isinstance(site_data, dict) and isinstance(site_data.get("invitees"), list):
                site_data["invitees"] = sanitize_invitees(site_data["invitees"])
            return site_data
        except Exception as err:  # noqa: BLE001
            logger.error("获取站点 %s 邀请数据失败: %s", site_name, err)
            logger.debug("错误详情: %s", traceback.format_exc())
            return self._fail_payload(f"获取站点邀请数据失败: {err}")

    @staticmethod
    def _judge_success(site_data: Any) -> Tuple[bool, str]:
        if not isinstance(site_data, dict):
            return False, "返回数据格式错误"
        invite_status = site_data.get("invite_status") or {}
        reason = str(invite_status.get("reason") or "")
        # 部分站点（如 UBits）邀请页受 Cloudflare 挑战，已用控制面板/积分商店完成降级抓取：
        # 邀请名额、积分余额、邀请价格等核心数据均已拿到，不应把整个站点判为失败。
        if site_data.get("fetch_fallback"):
            return True, ""
        if site_data.get("fetch_failed"):
            return False, str(site_data.get("error") or reason or "获取失败")
        if "error" in site_data and site_data.get("error"):
            return False, str(site_data.get("error"))
        if "error" in site_data:
            return False, str(reason or "未知错误")
        if reason and any(re.search(ind, reason, re.IGNORECASE) for ind in FAILURE_INDICATORS):
            return False, reason
        return True, ""

    def _refresh_sites_sync(
        self, selected: List[Dict[str, Any]], existing: Dict[str, Dict[str, Any]]
    ) -> Dict[str, Any]:
        self._site_handlers = ModuleLoader.load_site_handlers()
        success = 0
        error = 0
        error_details: List[Dict[str, str]] = []
        updated: Dict[str, Dict[str, Any]] = {}
        for site in selected:
            site_name = str(site.get("name") or "")
            logger.info("开始获取站点 %s 的后宫数据...", site_name)
            site_data = self._get_site_invite_data(site)
            ok, error_msg = self._judge_success(site_data)
            if ok:
                updated[site_name] = site_data
                success += 1
                status = site_data.get("invite_status") or {}
                logger.info(
                    "站点 %s 数据刷新成功，已邀请 %s 人，永久邀请 %s 个，临时邀请 %s 个",
                    site_name,
                    len(site_data.get("invitees") or []),
                    status.get("permanent_count", 0),
                    status.get("temporary_count", 0),
                )
                continue

            error += 1
            error_details.append({"site_name": site_name, "msg": error_msg or "未知原因导致刷新失败"})
            logger.error("站点 %s 数据刷新失败: %s", site_name, error_msg)
            old_data = (existing.get(site_name) or {}).get("data", {})
            old_data = old_data if isinstance(old_data, dict) else {}
            failed_site_data = dict(old_data)
            failed_status = failed_site_data.get("invite_status", {})
            failed_status = dict(failed_status) if isinstance(failed_status, dict) else {}
            failed_status.update({"can_invite": False, "reason": error_msg})
            failed_site_data["invite_status"] = failed_status
            failed_site_data.setdefault("invitees", old_data.get("invitees", []))
            failed_site_data["error"] = error_msg
            failed_site_data["fetch_failed"] = True
            updated[site_name] = failed_site_data
        return {
            "success": success,
            "error": error,
            "error_details": error_details,
            "updated": updated,
        }

    # ------------------------------------------------------------ 刷新入口
    def _selected_sites(self, settings: Dict[str, Any]) -> List[Dict[str, Any]]:
        sites = _cc_site_rows()
        site_ids = settings.get("site_ids") or []
        if not site_ids:
            return sites
        wanted = {str(sid) for sid in site_ids}
        selected = [site for site in sites if str(site.get("id")) in wanted]
        return selected

    def _compute_stats(self, manager: DataManager) -> Dict[str, int]:
        total_invitees = 0
        total_low_ratio = 0
        total_banned = 0
        total_no_data = 0
        for record in manager.load_data().values():
            site_data = record.get("data", {}) if isinstance(record, dict) else {}
            invitees = extract_invitees(site_data)
            total_invitees += len(invitees)
            total_low_ratio += sum(
                1 for i in invitees if i.get("ratio_health") in ("warning", "danger")
            )
            total_banned += sum(
                1 for i in invitees if str(i.get("enabled", "")).lower() == "no"
            )
            total_no_data += sum(
                1 for i in invitees if i.get("ratio_health") == "neutral"
            )
        return {
            "invitees": total_invitees,
            "low_ratio": total_low_ratio,
            "banned": total_banned,
            "no_data": total_no_data,
        }

    async def _notify_result(
        self,
        context: PluginContext,
        success: int,
        error: int,
        error_details: List[Dict[str, str]],
        manager: DataManager,
    ) -> None:
        try:
            stats = self._compute_stats(manager)
            title = "后宫管理系统 - 增量刷新结果"
            text = f"刷新完成: ✅ 成功 {success} 个，❌ 失败 {error} 个站点\n"
            if error_details:
                text += "\n🔻失败详情🔻:\n"
                for item in error_details:
                    text += f"🔻 [{item['site_name']}]: {item['msg']}\n"
                text += "\n"
            text += f"👨‍👩‍👧‍👦 总邀请人数: {stats['invitees']}人\n"
            text += f"⚠️ 分享率低于1.0: {stats['low_ratio']}人\n"
            text += f"🚫 已禁用用户: {stats['banned']}人\n"
            text += f"🔄 无数据用户: {stats['no_data']}人\n\n"
            text += f"🕙 {time.strftime('%Y-%m-%d %H:%M:%S', time.localtime())}"
            gateway = getattr(context, "notifications", None)
            if gateway is not None and hasattr(gateway, "enabled"):
                try:
                    gateway.enabled = True
                except (AttributeError, TypeError):
                    pass
            result = await context.notifications.send(title, text)
            if isinstance(result, dict) and result.get("skipped"):
                logger.warning("后宫管理系统通知未发送：请检查 CineCircuit 系统通知渠道")
            else:
                logger.info("发送通知: %s", title)
        except Exception as err:  # noqa: BLE001
            logger.error("发送通知失败: %s", err)

    async def _perform_refresh(
        self, context: PluginContext, config: Dict[str, Any], trigger: str = "manual"
    ) -> Dict[str, Any]:
        lock = self._get_refresh_lock()
        if self._refresh_inflight or lock.locked():
            logger.info("后宫管理系统刷新已在执行中，跳过重复触发(trigger=%s)", trigger)
            return {
                "status": "skipped",
                "reason": "already_running",
                "success": 0,
                "error": 0,
            }
        async with lock:
            if self._refresh_inflight:
                return {
                    "status": "skipped",
                    "reason": "already_running",
                    "success": 0,
                    "error": 0,
                }
            self._refresh_inflight = True
            settings = _settings(config)
            self._set_refresh_state(
                context, running=True, started_at=int(time.time()), trigger=trigger
            )
            manager = DataManager(self._state(context))
            try:
                selected = self._selected_sites(settings)
                if not selected:
                    logger.warning("后宫管理系统：没有发现可供刷新的站点，请检查站点选择配置")
                    self._set_refresh_state(
                        context, running=False, finished_at=int(time.time()), last_error="no_sites"
                    )
                    return {"status": "skipped", "reason": "no_sites", "success": 0, "error": 0}
                existing = manager.load_data()
                result = await asyncio.to_thread(self._refresh_sites_sync, selected, existing)
                for name, site_data in (result.get("updated") or {}).items():
                    manager.update_site_data(name, site_data)
                if settings["notify"]:
                    await self._notify_result(
                        context,
                        result["success"],
                        result["error"],
                        result.get("error_details") or [],
                        manager,
                    )
                self._set_refresh_state(
                    context,
                    running=False,
                    finished_at=int(time.time()),
                    last_error="",
                    last_success=result["success"],
                    last_error_count=result["error"],
                )
                logger.info(
                    "后宫管理系统增量刷新完成(触发=%s): 成功 %s 个站点, 失败 %s 个站点",
                    trigger, result["success"], result["error"],
                )
                return {
                    "status": "completed",
                    "trigger": trigger,
                    "success": result["success"],
                    "error": result["error"],
                    "error_details": result.get("error_details") or [],
                }
            except Exception as err:  # noqa: BLE001
                logger.error("后宫管理系统刷新失败: %s", err)
                logger.debug("错误详情: %s", traceback.format_exc())
                self._set_refresh_state(
                    context, running=False, finished_at=int(time.time()), last_error=str(err)
                )
                return {"status": "failed", "reason": str(err)}
            finally:
                self._refresh_inflight = False

    # ------------------------------------------------------------ 运行与事件
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        settings = _settings(context.config)
        trigger = str(getattr(context, "trigger", "manual") or "manual")
        if trigger == "scheduled" and not settings["enabled"]:
            return {"status": "skipped", "reason": "disabled"}
        return await self._perform_refresh(context, dict(context.config or {}), trigger)

    async def on_event(self, event: Any, context: PluginContext) -> Dict[str, Any]:
        event_type = str(getattr(event, "type", "") or "")
        if event_type != REFRESH_EVENT:
            return {"status": "skipped", "reason": "unsupported_event"}
        return await self._perform_refresh(context, dict(context.config or {}), "event")

    # ------------------------------------------------------------ 页面数据
    def _site_cards(self, cached: Dict[str, Any], presc: Prescription) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        cards: List[Dict[str, Any]] = []
        try:
            url_by_name = {s["name"]: s["url"] for s in _cc_site_rows()}
        except Exception:  # noqa: BLE001
            url_by_name = {}
        summary = {
            "sites": len(cached),
            "invitees": 0,
            "permanent": 0,
            "temporary": 0,
            "low_ratio": 0,
            "banned": 0,
            "no_data": 0,
        }
        for site_name, cache in cached.items():
            record = cache if isinstance(cache, dict) else {}
            site_data = record.get("data", {}) if isinstance(record.get("data"), dict) else {}
            invitees = sanitize_invitees(extract_invitees(site_data))
            status = extract_invite_status(site_data)
            error = get_site_error(record)
            can_invite = bool(status.get("can_invite", False)) and not error
            reason = str(status.get("reason") or "")
            permanent = _safe_int(status.get("permanent_count"))
            temporary = _safe_int(status.get("temporary_count"))
            bonus = _safe_float(status.get("bonus"))
            perm_price = _safe_float(status.get("permanent_invite_price"))
            temp_price = _safe_float(status.get("temporary_invite_price"))
            url = url_by_name.get(site_name, "")
            is_mteam = any(feature in url.lower() for feature in M_TEAM_FEATURES)
            user_role = ""
            can_buy_perm = 0
            can_buy_temp = 0
            mt_buyable = 0

            if error:
                presc.setFailed(site_name, error)
            else:
                presc.setP(site_name, permanent)
                presc.setT(site_name, temporary)

            if is_mteam:
                role_match = re.search(r"用户等级\(([^)]+)\)", reason)
                if role_match:
                    user_role = role_match.group(1)
                bonus_match = re.search(r"魔力值\(([0-9.]+)\)", reason)
                if bonus_match and not bonus:
                    bonus = _safe_float(bonus_match.group(1))
                if bonus:
                    mt_buyable = int(bonus / M_TEAM_INVITE_PRICE)
                    if not error:
                        presc.setMTBuyable(site_name, mt_buyable)
            elif bonus > 0 and (perm_price > 0 or temp_price > 0):
                if perm_price > 0:
                    can_buy_perm = int(bonus / perm_price)
                if temp_price > 0:
                    can_buy_temp = int(bonus / temp_price)
                if not error:
                    presc.setCBP(site_name, can_buy_perm)
                    presc.setCBT(site_name, can_buy_temp)

            low_ratio = sum(
                1 for i in invitees if i.get("ratio_health") in ("warning", "danger")
            )
            banned = sum(1 for i in invitees if str(i.get("enabled", "")).lower() == "no")
            no_data = sum(1 for i in invitees if i.get("ratio_health") == "neutral")

            summary["invitees"] += len(invitees)
            summary["permanent"] += permanent
            summary["temporary"] += temporary
            summary["low_ratio"] += low_ratio
            summary["banned"] += banned
            summary["no_data"] += no_data

            cards.append(
                {
                    "site": site_name,
                    "url": url,
                    "error": error,
                    "fetch_failed": bool(record.get("fetch_failed") or site_data.get("fetch_failed")),
                    "can_invite": can_invite,
                    "reason": reason,
                    "permanent_count": permanent,
                    "temporary_count": temporary,
                    "bonus": bonus,
                    "permanent_invite_price": perm_price,
                    "temporary_invite_price": temp_price,
                    "can_buy_permanent": can_buy_perm,
                    "can_buy_temporary": can_buy_temp,
                    "mt_buyable": mt_buyable,
                    "is_mteam": is_mteam,
                    "user_role": user_role,
                    "invite_count": len(invitees),
                    "low_ratio": low_ratio,
                    "banned": banned,
                    "no_data": no_data,
                    "last_update": _format_ts(record.get("last_update")),
                    "invitees": invitees,
                }
            )
        cards.sort(key=lambda item: (item["error"] != "", -item["invite_count"], item["site"]))
        return cards, summary

    def _base_payload(self, context: PluginContext) -> Dict[str, Any]:
        manager = DataManager(self._state(context))
        cached = manager.load_data()
        presc = Prescription()
        cards, summary = self._site_cards(cached, presc)
        refresh_state = self._get_refresh_state(context)
        return {
            "refreshing": self._is_refreshing(context),
            "last_update": _format_ts(manager.get_last_update_time()),
            "updated_ts": manager.get_last_update_time(),
            "summary": summary,
            "prescription": presc.getComponentData(),
            "prescription_text": presc.getExportText(),
            "sites": cards,
            "config": _settings(context.config),
            "last_error": str(refresh_state.get("last_error") or ""),
        }

    def _build_page_payload(self, context: PluginContext) -> Dict[str, Any]:
        return self._base_payload(context)

    def _build_dashboard_payload(self, context: PluginContext) -> Dict[str, Any]:
        payload = self._base_payload(context)
        payload.pop("sites", None)
        return payload

    # ------------------------------------------------------------ API
    async def handle_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> Dict[str, Any]:
        action = str(request.action or "").strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        if action == "page":
            return {"success": True, "message": "", "data": self._build_page_payload(context)}
        if action == "dashboard":
            return {"success": True, "message": "", "data": self._build_dashboard_payload(context)}
        if action == "refresh":
            if method != "POST":
                return {
                    "success": False,
                    "message": "刷新操作仅支持 POST 请求",
                    "data": None,
                }
            if self._refresh_inflight or self._is_refreshing(context):
                return {
                    "success": True,
                    "message": "刷新正在进行中，请稍候…",
                    "data": self._build_page_payload(context),
                }
            self._set_refresh_state(
                context, running=True, started_at=int(time.time()), trigger="manual"
            )
            scheduled = False
            try:
                jobs = getattr(context, "jobs", None)
                if jobs is not None and hasattr(jobs, "schedule_event"):
                    scheduled = bool(
                        jobs.schedule_event(
                            REFRESH_EVENT,
                            {"trigger": "manual"},
                            key=f"manual-{int(time.time())}-{context.run_id}",
                            delay_seconds=0,
                            survive_restart=False,
                        )
                    )
            except Exception as err:  # noqa: BLE001
                logger.warning("安排后台刷新失败: %s", err)
            if not scheduled:
                # 未能把刷新事件排入队列：清掉「刷新中」标记并明确报错，避免界面卡在刷新状态
                self._set_refresh_state(
                    context,
                    running=False,
                    finished_at=int(time.time()),
                    last_error="刷新任务调度失败，请稍后重试",
                )
                return {
                    "success": False,
                    "message": "刷新任务调度失败，请稍后重试",
                    "data": self._build_page_payload(context),
                }
            return {
                "success": True,
                "message": "已开始后台刷新，请稍候…",
                "data": self._build_page_payload(context),
            }
        raise KeyError(f"未知操作：{action}")
