"""Shared constants and pure helpers for the HDHaven (栖影) sign-in plugin."""
from __future__ import annotations

import logging
import math
import struct
import zlib
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
from urllib.parse import urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

LOGGER = logging.getLogger("cinecircuit.plugins.hdhavensignin")

PLUGIN_VERSION = "1.0.1"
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


def parse_iso_datetime(value: Any) -> Optional[datetime]:
    if not value:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    try:
        parsed = datetime.fromisoformat(str(value).strip().replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except Exception:
        return None


# ------------------------------------------------------------------ Cron 解析（5 字段）
def _cron_values(field: str, minimum: int, maximum: int) -> set:
    values = set()
    for part in str(field or "").split(","):
        part = part.strip()
        if not part:
            continue
        step = 1
        base = part
        if "/" in part:
            base, step_text = part.split("/", 1)
            step = max(1, int(step_text))
        if base == "*":
            start, end = minimum, maximum
        elif "-" in base:
            start_text, end_text = base.split("-", 1)
            start, end = int(start_text), int(end_text)
        else:
            start = end = int(base)
        start = max(minimum, start)
        end = min(maximum, end)
        for value in range(start, end + 1, step):
            values.add(value)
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
def _png_chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


def png_pixel(data: bytes, x: int, y: int) -> Optional[bytes]:
    """从 PNG 字节中读取指定像素的 RGB/A（用于校验页面返回的登录背景图是否为合法 PNG）。"""
    if not data or data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    try:
        pos = 8
        width = height = 0
        bit_depth = color_type = 0
        idat = bytearray()
        while pos + 8 <= len(data):
            length = struct.unpack(">I", data[pos:pos + 4])[0]
            kind = data[pos + 4:pos + 8]
            chunk_data = data[pos + 8:pos + 8 + length]
            pos += 12 + length
            if kind == b"IHDR":
                width, height, bit_depth, color_type = struct.unpack(">IIBB", chunk_data[:10])
            elif kind == b"IDAT":
                idat.extend(chunk_data)
            elif kind == b"IEND":
                break
        if not width or not height or bit_depth != 8:
            return None
        channels = {0: 1, 2: 3, 4: 2, 6: 4}.get(color_type)
        if not channels:
            return None
        raw = zlib.decompress(bytes(idat))
        stride = width * channels
        rows = []
        prev = bytearray(stride)
        pos = 0
        for _ in range(height):
            filter_type = raw[pos]
            pos += 1
            line = bytearray(raw[pos:pos + stride])
            pos += stride
            if filter_type == 1:
                for i in range(channels, stride):
                    line[i] = (line[i] + line[i - channels]) & 0xFF
            elif filter_type == 2:
                for i in range(stride):
                    line[i] = (line[i] + prev[i]) & 0xFF
            elif filter_type == 3:
                for i in range(stride):
                    left = line[i - channels] if i >= channels else 0
                    line[i] = (line[i] + ((left + prev[i]) >> 1)) & 0xFF
            elif filter_type == 4:
                for i in range(stride):
                    a = line[i - channels] if i >= channels else 0
                    b = prev[i]
                    c = prev[i - channels] if i >= channels else 0
                    p = a + b - c
                    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                    pred = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                    line[i] = (line[i] + pred) & 0xFF
            rows.append(line)
            prev = line
        if y < 0 or y >= len(rows) or x < 0 or x * channels >= len(rows[y]):
            return None
        return bytes(rows[y][x * channels:x * channels + channels])
    except Exception:
        return None


def resolve_base_url(value: Any) -> str:
    candidate = safe_str(value) or DEFAULT_BASE_URL
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return DEFAULT_BASE_URL
    return candidate.rstrip("/")
