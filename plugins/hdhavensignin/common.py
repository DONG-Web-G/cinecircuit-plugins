"""Shared constants and pure helpers for the HDHaven (栖影) sign-in plugin."""
from __future__ import annotations

import logging
import math
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
from urllib.parse import urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

LOGGER = logging.getLogger("cinecircuit.plugins.hdhavensignin")

PLUGIN_VERSION = "1.4.3"
PLUGIN_ID = "hdhavensignin"
DEFAULT_BASE_URL = "https://hdhaven.com"
DEFAULT_CRON = "30 8 * * *"
DEFAULT_TIMEZONE = "Asia/Shanghai"
STATE_NAMESPACE = PLUGIN_ID

# 运行记录 / 历史记录上限
RUN_RECORDS_LIMIT = 100
RUN_RECORDS_MAX_AGE_DAYS = 30
HISTORY_LIMIT = 120

# HTTP 常量
REQUEST_TIMEOUT_SECONDS = 20
DEFAULT_HEADERS: Dict[str, str] = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36"
    ),
    "Accept": "*/*",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "sec-ch-ua": '"Chromium";v="128", "Not(A:Brand";v="24", "Google Chrome";v="128"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-origin",
    "cache-control": "no-cache",
    "pragma": "no-cache",
}

# 已签到接口响应中可能出现的提示关键字
ALREADY_CHECKED_IN_HINTS = ("今日已签到", "已经签到", "已签到", "今日已签到过")


def has_cf_clearance_cookie(cookie_text: Any) -> bool:
    """判断 Cookie 字符串里是否存在**非空**的 cf_clearance 值。

    注意：``Set-Cookie: cf_clearance=; Max-Age=0``（删除）或空值不是有效 clearance，
    不能用 ``"cf_clearance=" in cookie`` 简单判断。
    """
    for part in str(cookie_text or "").split(";"):
        if "=" not in part:
            continue
        key, value = part.split("=", 1)
        if key.strip().lower() == "cf_clearance" and value.strip():
            return True
    return False


# ------------------------------------------------------------------ 基础类型转换
def safe_bool(value: Any, default: bool = False) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in {"1", "true", "yes", "on", "启用"}


def safe_int(value: Any, default: int = 0, minimum: Optional[int] = None, maximum: Optional[int] = None) -> int:
    try:
        result = int(float(str(value).strip()))
    except (TypeError, ValueError):
        result = default
    if minimum is not None:
        result = max(minimum, result)
    if maximum is not None:
        result = min(maximum, result)
    return result


def safe_nonnegative_int(value: Any) -> int:
    try:
        parsed = float(value or 0)
        if not math.isfinite(parsed):
            return 0
        return max(0, int(parsed))
    except (TypeError, ValueError, OverflowError):
        return 0


def safe_str(value: Any, default: str = "") -> str:
    if value is None:
        return default
    return str(value).strip()


# ------------------------------------------------------------------ 时间
def resolve_timezone_name() -> str:
    try:
        from app.modules.config.service import ConfigService  # type: ignore

        settings = ConfigService().get_system_settings() or {}
        candidate = str(settings.get("timezone") or "").strip()
        if candidate:
            try:
                ZoneInfo(candidate)
                return candidate
            except Exception:
                pass
    except Exception:
        pass
    return DEFAULT_TIMEZONE


def local_timezone():
    try:
        return ZoneInfo(resolve_timezone_name())
    except (ZoneInfoNotFoundError, Exception):
        return timezone(timedelta(hours=8))


def local_now() -> datetime:
    return datetime.now(local_timezone())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def epoch(value: datetime) -> float:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.timestamp()


def format_local_time(value: Any) -> str:
    if not value:
        return "未安排"
    if isinstance(value, (int, float)):
        try:
            value = datetime.fromtimestamp(float(value), tz=timezone.utc)
        except (TypeError, ValueError, OverflowError, OSError):
            return "未安排"
    if not isinstance(value, datetime):
        return str(value)
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(local_timezone()).strftime("%Y-%m-%d %H:%M:%S")


# ------------------------------------------------------------------ Cron 解析（5 字段）
def _cron_values(field: str, minimum: int, maximum: int) -> set:
    values = set()
    for part in str(field or "").split(","):
        part = part.strip()
        if not part:
            raise ValueError(f"cron 字段为空：{field}")
        step = 1
        base = part
        if "/" in part:
            base, step_text = part.split("/", 1)
            step = int(step_text)
            if step <= 0:
                raise ValueError(f"cron 步长无效：{field}")
        if base == "*":
            start, end = minimum, maximum
        elif "-" in base:
            start_text, end_text = base.split("-", 1)
            start, end = int(start_text), int(end_text)
        else:
            start = int(base)
            end = maximum if "/" in part else start
        if start < minimum or end > maximum or start > end:
            raise ValueError(f"cron 字段超出范围：{field}")
        for value in range(start, end + 1, step):
            values.add(value)
    if not values:
        raise ValueError(f"cron 字段无有效值：{field}")
    return values


def parse_cron(expression: Any) -> Optional[Dict[str, set]]:
    text = safe_str(expression)
    parts = text.split()
    if len(parts) != 5:
        return None
    try:
        minute = _cron_values(parts[0], 0, 59)
        hour = _cron_values(parts[1], 0, 23)
        day = _cron_values(parts[2], 1, 31)
        month = _cron_values(parts[3], 1, 12)
        weekday = {v % 7 for v in _cron_values(parts[4], 0, 7)}
    except Exception:
        return None
    if not (minute and hour and day and month and weekday):
        return None
    return {"minute": minute, "hour": hour, "day": day, "month": month, "weekday": weekday}


def next_cron_time(expression: Any, after: Optional[datetime] = None) -> Optional[datetime]:
    cron = parse_cron(expression)
    if cron is None:
        return None
    current = after or utc_now()
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    tz = local_timezone()
    # 从「当前分钟」开始找（cron 按本地墙钟时间定义）
    local = current.astimezone(tz).replace(second=0, microsecond=0) + timedelta(minutes=1)
    for _ in range(60 * 24 * 366 * 2):
        weekday = (local.weekday() + 1) % 7  # cron: 0=Sunday, 1=Monday
        if (
            local.minute in cron["minute"]
            and local.hour in cron["hour"]
            and local.day in cron["day"]
            and local.month in cron["month"]
            and weekday in cron["weekday"]
        ):
            return local.astimezone(timezone.utc)
        local += timedelta(minutes=1)
    return None


def prev_cron_time(expression: Any, before: Optional[datetime] = None) -> Optional[datetime]:
    cron = parse_cron(expression)
    if cron is None:
        return None
    current = before or utc_now()
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    tz = local_timezone()
    local = current.astimezone(tz).replace(second=59, microsecond=0)
    for _ in range(60 * 24 * 366 * 2):
        weekday = (local.weekday() + 1) % 7
        if (
            local.minute in cron["minute"]
            and local.hour in cron["hour"]
            and local.day in cron["day"]
            and local.month in cron["month"]
            and weekday in cron["weekday"]
        ):
            local = local.replace(second=0, microsecond=0)
            return local.astimezone(timezone.utc)
        local -= timedelta(minutes=1)
    return None


def safe_cron(value: Any, default: str) -> str:
    candidate = safe_str(value)
    if parse_cron(candidate) is None:
        return default
    return candidate


def get_system_proxy() -> Optional[str]:
    try:
        from app.modules.config.service import ConfigService  # type: ignore

        settings = ConfigService().get_system_settings() or {}
        proxy = str(settings.get("proxy_server") or "").strip()
        if proxy:
            return proxy
    except Exception:
        pass
    return None


def cc_version() -> str:
    try:
        from app.core.config import settings as cc_settings  # type: ignore

        for attr in ("VERSION_FLAG", "VERSION", "APP_VERSION"):
            value = getattr(cc_settings, attr, "")
            if value:
                return str(value)
    except Exception:
        pass
    return ""


# ------------------------------------------------------------------ 轻量 PNG 解析（网页验证需要）
def resolve_base_url(value: Any) -> str:
    candidate = safe_str(value) or DEFAULT_BASE_URL
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return DEFAULT_BASE_URL
    return candidate.rstrip("/")
