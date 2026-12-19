"""Shared constants and pure helpers for the Fengchao sign-in plugin (CC port)."""
from __future__ import annotations

import logging
import math
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any, Dict, Optional, Tuple
from urllib.parse import urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

LOGGER = logging.getLogger("cinecircuit.plugins.fengchaosignin")

# 论坛正式 API 地址固定内置（与 MoviePilot 版一致）
MOVIEPILOT_API_BASE = "https://fengchao.chat"
MOVIEPILOT_API_BASE_OVERRIDE = os.getenv("FENGCHAO_API_BASE", "").strip()
FORUM_NOTIFICATION_CARD_IMAGE = "https://cdn.fengchao.chat/site-logo/site-logo-7d1d31b822cddca4.jpg"
LOCAL_STATS_RETRY_DELAYS_SECONDS = (30, 90, 180)
API_CONNECT_TIMEOUT_SECONDS = 8
API_READ_TIMEOUT_SECONDS = 20
API_TRANSPORT_RETRY_DELAYS_SECONDS = (1.0, 3.0)
API_RETRYABLE_STATUS_CODES = frozenset({408, 425, 429, 500, 502, 503, 504, 520, 521, 522, 523, 524})

PLUGIN_VERSION = "1.0.5"
PLUGIN_ID = "fengchaosignin"
DEFAULT_CRON = "30 8 * * *"
DEFAULT_TIMED_UPDATE_CRON = "0 3 * * *"
DEFAULT_TIMEZONE = "Asia/Shanghai"

TICK_INTERVAL_SECONDS = 3600
SIGNIN_JITTER_SECONDS = 1800
SYNC_JITTER_SECONDS = 7200


class MoviePilotStatsNotReady(RuntimeError):
    """Local site statistics are not populated yet (mirrors MP's _MoviePilotStatsNotReady)."""


# ------------------------------------------------------------------ 基础工具
def safe_config_int(value: Any, default: int, minimum: int = 0, maximum: Optional[int] = None) -> int:
    try:
        parsed = int(value)
    except (TypeError, ValueError, OverflowError):
        parsed = default
    if parsed < minimum:
        return minimum
    if maximum is not None and parsed > maximum:
        return maximum
    return parsed


def safe_config_bool(value: Any, default: bool) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"1", "true", "yes", "on"}:
            return True
        if normalized in {"0", "false", "no", "off"}:
            return False
    if value is None:
        return default
    if isinstance(value, (int, float)):
        return bool(value)
    return default


def safe_cron(value: Any, default: str) -> str:
    candidate = str(value or "").strip()
    if candidate and validate_cron(candidate):
        return candidate
    if candidate:
        LOGGER.warning("无效的 cron 配置 %r，回退到 %s", value, default)
    return default


def safe_nonnegative_int(value: Any) -> int:
    """把异常数值（NaN/Infinity/负数）安全归一化。"""
    try:
        parsed = float(value or 0)
        if not math.isfinite(parsed):
            return 0
        return max(0, int(parsed))
    except (TypeError, ValueError, OverflowError):
        return 0


def safe_positive_int(value: Any) -> int:
    """Strict identifier parsing for webhook account binding."""
    if isinstance(value, bool):
        return 0
    if isinstance(value, int):
        return value if value > 0 else 0
    if isinstance(value, str) and re.fullmatch(r"[1-9]\d*", value.strip()):
        try:
            return int(value.strip())
        except (TypeError, ValueError, OverflowError):
            return 0
    return 0


def safe_uuid4(value: Any) -> str:
    try:
        parsed = uuid.UUID(str(value or "").strip())
        return str(parsed) if parsed.version == 4 else ""
    except (AttributeError, TypeError, ValueError):
        return ""


def resolve_instance_id(configured_instance_id: str, persisted_instance_id: str, key_changed: bool) -> str:
    """Keep the Key-bound data copy authoritative across plugin reloads."""
    if key_changed:
        return str(uuid.uuid4())
    return persisted_instance_id or configured_instance_id or str(uuid.uuid4())


def safe_bonus(value: Any) -> str:
    """将魔力值限制为论坛 Decimal(38,4) 可接受的非负有限数。"""
    try:
        text = str(value if value is not None else "").strip().replace(",", "")
        if not text:
            return "0"
        if not re.fullmatch(r"\d{1,34}(\.\d+)?", text):
            return "0"
        number = Decimal(text)
        if not number.is_finite() or number < 0:
            return "0"
        quantized = number.quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
        if quantized >= Decimal("1" + "0" * 34):
            return "0"
        text_out = format(quantized.normalize(), "f")
        if "." in text_out:
            text_out = text_out.rstrip("0").rstrip(".") or "0"
        if not re.fullmatch(r"\d{1,34}(\.\d{1,4})?", text_out):
            return "0"
        return text_out
    except (InvalidOperation, ValueError, TypeError, OverflowError):
        return "0"


_SIZE_UNITS = {
    "B": 1,
    "KB": 1024,
    "KIB": 1024,
    "MB": 1024 ** 2,
    "MIB": 1024 ** 2,
    "GB": 1024 ** 3,
    "GIB": 1024 ** 3,
    "TB": 1024 ** 4,
    "TIB": 1024 ** 4,
    "PB": 1024 ** 5,
    "PIB": 1024 ** 5,
    "EB": 1024 ** 6,
    "EIB": 1024 ** 6,
}
_SIZE_PATTERN = re.compile(r"^\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?|[0-9]+(?:\.[0-9]+)?)\s*([KMGTPE]?I?B)\s*$", re.I)


def parse_size_bytes(value: Any) -> Optional[int]:
    """Parse CC's last_check size strings such as ``109.043 TB`` into bytes."""
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    matched = _SIZE_PATTERN.match(text)
    if not matched:
        try:
            number = float(text.replace(",", ""))
            return max(0, int(number)) if math.isfinite(number) else None
        except (TypeError, ValueError):
            return None
    unit = matched.group(2).upper()
    try:
        number = float(matched.group(1).replace(",", ""))
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    return max(0, int(number * _SIZE_UNITS.get(unit, 1)))


def parse_bonus_value(value: Any) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    cleaned = text.replace(",", "")
    if not re.fullmatch(r"\d+(?:\.\d+)?", cleaned):
        return None
    return safe_bonus(cleaned)


# ------------------------------------------------------------------ 时间 / 时区
def resolve_timezone_name() -> str:
    try:
        from app.modules.config.service import ConfigService

        settings = ConfigService().get_system_settings() or {}
        candidate = str(settings.get("timezone") or "").strip()
        if candidate:
            try:
                ZoneInfo(candidate)
                return candidate
            except ZoneInfoNotFoundError:
                pass
    except Exception:
        pass
    env_tz = str(os.getenv("TZ") or "").strip()
    if env_tz:
        try:
            ZoneInfo(env_tz)
            return env_tz
        except ZoneInfoNotFoundError:
            pass
    return DEFAULT_TIMEZONE


def local_timezone() -> ZoneInfo:
    try:
        return ZoneInfo(resolve_timezone_name())
    except ZoneInfoNotFoundError:
        return ZoneInfo(DEFAULT_TIMEZONE)


def local_now() -> datetime:
    return datetime.now(local_timezone())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def format_local_time(value: Any) -> str:
    """Format scheduler timestamps consistently for logs."""
    if not value:
        return "未安排"
    if isinstance(value, (int, float)):
        try:
            value = datetime.fromtimestamp(float(value), tz=timezone.utc)
        except (TypeError, ValueError, OverflowError, OSError):
            return "未安排"
    zone = local_timezone()
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=zone)
        return value.astimezone(zone).strftime("%Y-%m-%d %H:%M:%S")
    return str(value)


def parse_iso_datetime(value: Any) -> Optional[datetime]:
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except (TypeError, ValueError, OverflowError):
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed


def epoch(value: datetime) -> float:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.timestamp()


# ------------------------------------------------------------------ Cron 解析
def _cron_values(field: str, minimum: int, maximum: int, *, sunday: bool = False) -> set:
    result: set = set()
    for part in field.split(","):
        base, slash, step_text = part.partition("/")
        step = int(step_text) if slash else 1
        if step <= 0:
            raise ValueError("cron 步长必须大于 0")
        if base == "*":
            start, end = minimum, maximum
        elif "-" in base:
            start_text, end_text = base.split("-", 1)
            start, end = int(start_text), int(end_text)
        else:
            start = end = int(base)
        if start < minimum or end > maximum or start > end:
            raise ValueError(f"cron 字段超出范围：{field}")
        result.update(range(start, end + 1, step))
    if sunday and 7 in result:
        result.discard(7)
        result.add(0)
    return result


def _cron_fields(expression: str) -> Tuple[set, set, set, set, set]:
    fields = str(expression or "").split()
    if len(fields) != 5:
        raise ValueError("cron 表达式必须包含 5 个字段")
    minute, hour, day, month, weekday = (
        _cron_values(fields[0], 0, 59),
        _cron_values(fields[1], 0, 23),
        _cron_values(fields[2], 1, 31),
        _cron_values(fields[3], 1, 12),
        _cron_values(fields[4], 0, 7, sunday=True),
    )
    return minute, hour, day, month, weekday


def validate_cron(expression: str) -> bool:
    try:
        _cron_fields(expression)
        return True
    except (ValueError, TypeError):
        return False


def _cron_matches(fields: Tuple[set, set, set, set, set], local_dt: datetime) -> bool:
    minute, hour, day, month, weekday = fields
    cron_weekday = (local_dt.weekday() + 1) % 7
    return (
        local_dt.minute in minute
        and local_dt.hour in hour
        and local_dt.day in day
        and local_dt.month in month
        and cron_weekday in weekday
    )


def next_cron_time(expression: str, after: datetime, tz_name: Optional[str] = None) -> datetime:
    """Return the next matching instant strictly after ``after`` as aware UTC datetime."""
    fields = _cron_fields(expression)
    zone = ZoneInfo(tz_name or resolve_timezone_name())
    after_utc = after.replace(tzinfo=timezone.utc) if after.tzinfo is None else after.astimezone(timezone.utc)
    candidate = after_utc.replace(second=0, microsecond=0) + timedelta(minutes=1)
    limit = 60 * 24 * 366 * 2
    for _ in range(limit):
        if _cron_matches(fields, candidate.astimezone(zone)):
            return candidate
        candidate += timedelta(minutes=1)
    raise ValueError("cron 表达式在两年内没有可执行时间")


def prev_cron_time(expression: str, before: datetime, tz_name: Optional[str] = None) -> Optional[datetime]:
    """Return the most recent matching instant at or before ``before`` as aware UTC datetime."""
    try:
        fields = _cron_fields(expression)
    except (ValueError, TypeError):
        return None
    zone = ZoneInfo(tz_name or resolve_timezone_name())
    before_utc = before.replace(tzinfo=timezone.utc) if before.tzinfo is None else before.astimezone(timezone.utc)
    candidate = before_utc.replace(second=0, microsecond=0)
    limit = 60 * 24 * 366 * 2
    for _ in range(limit):
        if _cron_matches(fields, candidate.astimezone(zone)):
            return candidate
        candidate -= timedelta(minutes=1)
    return None


# ------------------------------------------------------------------ 展示格式
def format_reward(value: Any) -> str:
    """格式化论坛签到奖励。"""
    if value is None:
        return "—"
    try:
        num = float(value)
        if num == int(num):
            return str(int(num))
        return f"{round(num, 3):g}"
    except (ValueError, TypeError):
        return str(value)


def format_bytes(value: Any) -> str:
    """Format forum byte counters without losing precision."""
    try:
        number = int(str(value))
    except (TypeError, ValueError):
        return "—"
    if number < 0:
        return "—"
    units = ("B", "KiB", "MiB", "GiB", "TiB", "PiB")
    amount = float(number)
    unit = 0
    while amount >= 1024 and unit < len(units) - 1:
        amount /= 1024
        unit += 1
    return f"{amount:.2f}".rstrip("0").rstrip(".") + f" {units[unit]}"


# ------------------------------------------------------------------ API 基础
def api_request_is_retryable(method: str, path: str) -> bool:
    """Only replay requests whose server contract is explicitly idempotent."""
    normalized_method = str(method or "").upper()
    return normalized_method in {"GET", "PUT"} or (
        normalized_method == "POST" and path == "/api/integrations/moviepilot/v1/check-in"
    )


def api_retry_delay_seconds(response: Any, attempt: int) -> float:
    """Use a bounded Retry-After value, otherwise a short local backoff."""
    retry_after = ""
    try:
        if response is not None:
            retry_after = str(response.headers.get("retry-after") or "").strip()
    except Exception:
        retry_after = ""
    if retry_after.isdigit():
        return float(min(10, max(1, int(retry_after))))
    index = min(max(0, int(attempt)), len(API_TRANSPORT_RETRY_DELAYS_SECONDS) - 1)
    return API_TRANSPORT_RETRY_DELAYS_SECONDS[index]


def resolve_api_base() -> str:
    """允许 HTTPS 或显式配置的 HTTP 端点（仅限临时直连测试）；仍拒绝带账号/路径等可疑地址。"""
    candidate = (MOVIEPILOT_API_BASE_OVERRIDE or MOVIEPILOT_API_BASE).rstrip("/")
    parsed = urlparse(candidate)
    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.netloc
        or parsed.username
        or parsed.password
        or parsed.fragment
        or parsed.query
        or parsed.path not in {"", "/"}
    ):
        LOGGER.warning("蜂巢 API 地址不是受信任端点，回退到内置地址")
        return MOVIEPILOT_API_BASE.rstrip("/")
    if parsed.scheme != "https":
        LOGGER.warning("蜂巢 API 使用明文 HTTP（IP 直连测试）；正式环境应使用 HTTPS")
    return candidate


def cc_version() -> str:
    """Best-effort host version string (mirrors MP's settings.VERSION_FLAG)."""
    try:
        from app.core.config import settings as cc_settings  # type: ignore

        for attr in ("VERSION_FLAG", "VERSION", "APP_VERSION"):
            value = getattr(cc_settings, attr, "")
            if value:
                return str(value)
    except Exception:
        pass
    try:
        import app as app_module  # type: ignore

        value = getattr(app_module, "__version__", "")
        if value:
            return str(value)
    except Exception:
        pass
    return ""


def get_system_proxy() -> Optional[str]:
    try:
        from app.modules.config.service import ConfigService

        settings = ConfigService().get_system_settings() or {}
        proxy = str(settings.get("proxy_server") or "").strip()
        if proxy:
            return proxy
    except Exception:
        pass
    return None
