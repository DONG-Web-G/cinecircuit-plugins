"""Reliable handoff guard for the 115 CC staging folders."""
from __future__ import annotations

import asyncio
import calendar
import json
import re
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path, PurePosixPath
from typing import Any

from app.modules.plugins.contracts import PluginApiRequest, PluginBase, PluginContext, PluginJobSpec
from .manifest import manifest

STORE_DEFAULT = "storage-c5818f130748"
INBOX_DEFAULT = "3590454921356379774"
OTHER_DEFAULT = "3591254819387474995"
EXTRAS_DEFAULT = "3588954010649887750"
NAMESPACE = "review"
RUN_ONCE_KEY = "run_once"
LAST_SCHEDULED_KEY = "last_scheduled_run"
HISTORY_LIMIT = 100
MAX_ITEMS = 2000
MAX_DEPTH = 12
HISTORY_MOVES = 60
AI_CACHE_LIMIT = 500
AI_BATCH_SIZE = 20
AI_SEARCH_BATCH_SIZE = 5
TRANSFER_QUIET_SECONDS = 90
# 探测节奏：外部客户端直接往 CC转存-其他文件 写入文件不会产生 CC 事件，
# 因此恢复「每分钟轻量探测」——只读目标目录第一页判断是否为空，有文件才进入处理。
AUTO_POLL_CRON = "* * * * *"
# 单轮内最多代为等待的剩余静默秒数（留出充足预算给后续扫描与移动，且避免触发宿主超时）
QUIET_INLINE_WAIT_MAX = 45
API_RUN_BUDGET_SECONDS = 50
SCHEDULED_RUN_BUDGET_SECONDS = 1500
AI_ACTION_FALLBACK = {
    "handoff": "handoff", "transfer": "handoff", "move": "handoff", "转存": "handoff", "交接": "handoff",
    "archive": "archive", "extras": "archive", "extra": "archive", "番外": "archive", "归档": "archive",
    "delete_ad": "delete_ad", "ad": "delete_ad", "delete": "delete_ad", "广告": "delete_ad", "删除广告": "delete_ad",
    "skip": "skip", "keep": "skip", "none": "skip", "ignore": "skip", "跳过": "skip", "不处理": "skip",
}
AI_PROVIDER_DEFAULTS = {
    "openai": {"label": "OpenAI", "base_url": "https://api.openai.com/v1"},
    "deepseek": {"label": "DeepSeek", "base_url": "https://api.deepseek.com/v1"},
    "deepseek-reasoner": {"label": "DeepSeek 推理", "base_url": "https://api.deepseek.com/v1"},
    "moonshot": {"label": "月之暗面 Kimi", "base_url": "https://api.moonshot.cn/v1"},
    "dashscope": {"label": "阿里云百炼（通义千问）", "base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1"},
    "zhipu": {"label": "智谱 GLM", "base_url": "https://open.bigmodel.cn/api/paas/v4"},
    "siliconflow": {"label": "硅基流动 SiliconFlow", "base_url": "https://api.siliconflow.cn/v1"},
    "openrouter": {"label": "OpenRouter", "base_url": "https://openrouter.ai/api/v1"},
    "ollama": {"label": "Ollama（本地）", "base_url": "http://127.0.0.1:11434/v1"},
    "custom": {"label": "自定义（OpenAI 兼容）", "base_url": ""},
}
AI_DEFAULT_PROMPT = """你是影视媒体整理助手。你会收到一组从网盘暂存目录扫描到的文件名（JSON 数组，字段包括 id、name、rule_action、rule_target、rule_failed 等）。
这些文件是整理程序的内置规则（扩展名、集号标记、关键字等）无法确定或无法处理的，需要你独立判断。
请结合文件名中的全部信息（片名、发布组、年份、季集号、清晰度、编码、字幕语言、文件名长度与格式等）自主分析，决定每个文件最合适的处理：
- handoff：正片剧集或电影，交给 CC 转存整理；尽量给出规范化目标文件名（带 SxxEyy 或年份，保留原扩展名）
- archive：字幕、字体、说明、图片、压缩包、其他附件，归档到番外
- delete_ad：广告、推广片、赞助片段、片头片尾广告等，应删除
- skip：确实无法判断时保持不动
不要被 rule_action 束缚，rule_action 只是规则程序的初步猜测；如果规则判断不对，请以你的判断为准并在 reason 里说明。
若输入附带联网搜索结果（search_result 字段），请结合搜索结果判断。
只返回严格 JSON，不要输出解释：{"items":[{"id":"原id","action":"handoff|archive|delete_ad|skip","target_name":"规范化文件名","reason":"简要中文理由"}]}"""


def _ai_provider_defaults(provider: str) -> dict[str, str]:
    return AI_PROVIDER_DEFAULTS.get(str(provider or "custom").strip().casefold(), AI_PROVIDER_DEFAULTS["custom"])
MEDIA_EXTENSIONS = {".mkv", ".mp4", ".avi", ".m4v", ".ts", ".mts", ".m2ts", ".mov", ".webm", ".flv"}
VIDEO_TOKEN = re.compile(
    r"(?ix)(?<![a-z0-9])(?:s\s*\d{1,3}\s*[._ x-]*e(?:p)?\s*\d{1,4}|s\s*\d{1,3}\s*(?:-\s*\d{1,3})?|e(?:p|pisode)?\s*\d{1,4}|第\s*\d{1,4}\s*[集话期]|全\s*\d{1,4}\s*[集话期]|\d{1,4}\s*集|特别篇|番外篇|sp\s*\d{1,3}|ova\s*\d{1,3}|o(?:na|ad)\s*\d{1,3})(?![a-z0-9])"
)
BRACKET_EPISODE = re.compile(r"[\[【(（〔〖]\s*(?:ep?\s*)?\d{1,4}(?:\s*[-~—&]\s*\d{1,4})?\s*[\]】)）〕〗]")
PAIR_EPISODE = re.compile(r"[\[【(（]\s*(\d{1,3})\s*[_-]\s*\d{1,4}\s*[\]】)）]")
GENERIC_VIDEO_NAMES = {"video", "movie", "film", "episode", "untitled", "unknown", "未命名", "视频"}
AD_TOKEN = re.compile(
    r"(?ix)(?:广告|廣告|商业广告|商業廣告|贴片广告|貼片廣告|植入广告|植入廣告|片头广告|片頭廣告|片尾广告|片尾廣告|口播广告|口播廣告|赞助|贊助|赞助商|贊助商|推广片|推廣片|宣传片|宣傳片|宣传视频|宣傳視頻|品牌合作|品牌赞助|品牌贊助|福利片|付费推广|付費推廣|广告片|廣告片|advertisement|commercial|sponsor(?:ed)?|sponsorship|promo(?:tion)?|promotional|brand[ ._-]*(?:deal|sponsor)|product[ ._-]*placement|paid[ ._-]*(?:promotion|partnership)|(?<![a-z])ad(?:vertisement)?(?![a-z]))"
)
SUBTITLE_EXTENSIONS = {".srt", ".ass", ".ssa", ".vtt", ".sub", ".idx", ".sup", ".smi", ".lrc"}
FONT_EXTENSIONS = {".ttf", ".otf", ".ttc", ".woff", ".woff2"}
ARCHIVE_EXTENSIONS = {".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz", ".001"}
LINK_EXTENSIONS = {".url", ".webloc", ".html", ".htm"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".nfo", ".txt"}


def _consume_run_once(context: PluginContext) -> bool:
    """检查并复位一次性「立即运行一次」开关；宿主不支持时返回 False。"""
    try:
        sdk = getattr(context, "sdk", None)
        gateway = sdk.require("configuration") if sdk is not None else None
        if gateway is not None and hasattr(gateway, "consume_switch"):
            return _to_bool(gateway.consume_switch(RUN_ONCE_KEY), False)
    except Exception:  # noqa: BLE001
        pass
    return False


def _cron_field_values(part: str, low: int, high: int, *, sunday: bool = False) -> set[int]:
    """解析 Cron 单字段（与宿主 next_cron_time 的取值规则保持一致）。"""
    result: set[int] = set()
    for raw in str(part or "").split(","):
        item = raw.strip()
        base, slash, step_text = item.partition("/")
        if not base:
            raise ValueError("空 Cron 项")
        step = int(step_text) if slash else 1
        if step <= 0:
            raise ValueError("Cron 步长必须大于 0")
        if base == "*":
            start, end = low, high
        elif "-" in base:
            a, b = base.split("-", 1)
            start, end = int(a), int(b)
        else:
            start = end = int(base)
        if start < low or end > high or start > end:
            raise ValueError("Cron 字段超出范围")
        result.update(range(start, end + 1, step))
    if sunday and 7 in result:
        result.discard(7)
        result.add(0)
    return result


def _cron_sets(expr: str) -> list[set[int]]:
    parts = str(expr or "").strip().split()
    if len(parts) != 5:
        raise ValueError("Cron 表达式必须为 5 段")
    ranges = ((0, 59, False), (0, 23, False), (1, 31, False), (1, 12, False), (0, 7, True))
    return [_cron_field_values(p, lo, hi, sunday=sun) for p, (lo, hi, sun) in zip(parts, ranges)]


def _cron_valid(expr: str) -> bool:
    try:
        _, _, days, months, _ = _cron_sets(expr)
    except Exception:  # noqa: BLE001
        return False
    # 排除 2 月 31 日这类永远不可能命中的日期
    return any(day <= calendar.monthrange(2024, month)[1] for month in months for day in days)


def _cron_timezone(state: Any = None) -> str:
    fallback = "Asia/Shanghai"
    try:
        from app.modules.config.service import ConfigService
        from app.modules.plugins.cron import normalize_cron_timezone
        session_factory = getattr(state, "session_factory", None)
        if session_factory is not None:
            raw = ConfigService(session_factory).get_system_settings().get("timezone")
            return normalize_cron_timezone(raw or fallback)
    except Exception:  # noqa: BLE001
        pass
    return fallback


def _next_cron_time(expr: str, now: datetime | None = None, timezone_name: str = "Asia/Shanghai") -> datetime | None:
    """计算下一次命中 Cron 的本地时间（与宿主调度时区一致）。"""
    if not _cron_valid(expr):
        return None
    try:
        from zoneinfo import ZoneInfo
        from app.modules.plugins.cron import next_cron_time
        after_utc = (now or datetime.now(UTC)).replace(second=0, microsecond=0)
        after_naive_utc = after_utc.astimezone(UTC).replace(tzinfo=None) if after_utc.tzinfo else after_utc
        next_utc = next_cron_time(expr, after_naive_utc, timezone_name=timezone_name)
        return next_utc.replace(tzinfo=UTC).astimezone(ZoneInfo(timezone_name)).replace(tzinfo=None)
    except ImportError:
        pass
    except Exception:  # noqa: BLE001
        return None
    current = (now or datetime.now()).replace(second=0, microsecond=0) + timedelta(minutes=1)
    for _ in range(60 * 24 * 366):
        if _cron_matches_cached(expr, current):
            return current
        current += timedelta(minutes=1)
    return None


def _cron_matches_cached(expr: str, value: datetime) -> bool:
    sets = _cron_sets(expr)
    values = (value.minute, value.hour, value.day, value.month, (value.weekday() + 1) % 7)
    return all(v in s for v, s in zip(values, sets))


def _config(context: PluginContext) -> dict[str, Any]:
    return context.config if isinstance(context.config, dict) else {}


def _poll_cron(config: dict[str, Any]) -> str:
    """读取用户可调的探测 Cron，非法或留空时回退默认每分钟。"""
    raw = str(config.get("poll_cron") or "").strip()
    if raw and _cron_valid(raw):
        return raw
    return AUTO_POLL_CRON


def _cron_interval_seconds(expr: str) -> int:
    """粗略估算 Cron 平均间隔（秒），用于界面展示；解析失败回退 60。"""
    try:
        parts = str(expr or "").strip().split()
        if len(parts) != 5:
            return 60
        minute_part, hour_part, day_part, month_part, _ = parts
        # 每小时的触发次数：* 视为 60，*/n 视为 60/n，其他按枚举的数量
        if minute_part == "*":
            per_hour = 60
        elif minute_part.startswith("*/") and minute_part[2:].isdigit():
            per_hour = max(1, 60 // max(1, int(minute_part[2:])))
        else:
            minutes, _, _, _, _ = _cron_sets(expr)
            per_hour = max(1, len(minutes))
        if hour_part == "*":
            per_day = per_hour * 24
        elif hour_part.startswith("*/") and hour_part[2:].isdigit():
            per_day = per_hour * max(1, 24 // max(1, int(hour_part[2:])))
        else:
            _, hours, _, _, _ = _cron_sets(expr)
            per_day = per_hour * max(1, len(hours))
        if day_part != "*" or month_part != "*":
            _, _, days, months, _ = _cron_sets(expr)
            if month_part != "*":
                per_month = per_day * max(1, len(days)) * max(1, len(months))
                return max(60, int(365 * 24 * 3600 / max(1, per_month)))
            per_month = per_day * max(1, len(days))
            return max(60, int(30 * 24 * 3600 / max(1, per_month)))
        return max(60, int(24 * 3600 / max(1, per_day)))
    except Exception:  # noqa: BLE001
        return 60


_TRUE_TOKENS = frozenset({
    "true", "t", "1", "yes", "y", "on", "enable", "enabled",
    "是", "真", "开", "开启", "启用", "打开",
})
_FALSE_TOKENS = frozenset({
    "false", "f", "0", "no", "n", "off", "disable", "disabled",
    "否", "假", "关", "关闭", "停用", "禁止",
})
_NULL_TOKENS = frozenset({"", "none", "null", "nil", "undefined"})


def _to_bool(value: Any, default: bool = False) -> bool:
    """宽松但可预测的布尔解析：无法识别时回退 default，绝不把非空字符串一律当真。"""
    if isinstance(value, bool):
        return value
    if value is None:
        return bool(default)
    if isinstance(value, (int, float)):
        try:
            number = float(value)
        except (TypeError, ValueError):
            return bool(default)
        return bool(default) if number != number else number != 0
    if isinstance(value, str):
        text = value.strip()
        if len(text) >= 2 and text[0] == text[-1] and text[0] in ("'", '"'):
            text = text[1:-1].strip()
        lowered = text.casefold()
        if lowered in _NULL_TOKENS:
            return bool(default)
        if lowered in _TRUE_TOKENS:
            return True
        if lowered in _FALSE_TOKENS:
            return False
        try:
            number = float(lowered)
        except ValueError:
            return bool(default)
        return bool(default) if number != number else number != 0
    return bool(value)


def _truth(config: dict[str, Any], key: str, default: bool) -> bool:
    if not isinstance(config, dict):
        return bool(default)
    return _to_bool(config.get(key), default)


def _int_between(value: Any, default: int, low: int, high: int) -> int:
    try:
        number = int(float(str(value).strip()))
    except (TypeError, ValueError):
        number = default
    return max(low, min(high, number))


def _id(config: dict[str, Any], key: str, default: str) -> str:
    value = str(config.get(key) or default).strip()
    if not value or not re.fullmatch(r"[0-9A-Za-z_-]{3,128}", value):
        raise ValueError(f"{key} 无效")
    return value


def _is_video_name(name: str) -> bool:
    return PurePosixPath(str(name or "")).suffix.casefold() in MEDIA_EXTENSIONS


def _item_id(item: Any) -> str:
    ref = getattr(item, "ref", None)
    value = getattr(ref, "file_id", None) if ref is not None else None
    if value is None and ref is not None:
        value = getattr(ref, "remote_id", None)
    return str(value or getattr(item, "file_id", ""))


def _row(item: Any) -> list[Any]:
    return [str(getattr(item, "name", "")), int(getattr(item, "size", 0) or 0), bool(getattr(item, "is_directory", False)), str(getattr(item, "checksum", "") or "")]


def _invalidate_folder_cache(client: Any, folder: str) -> None:
    """清理适配器进程内的目录清单缓存，避免探测与回读拿到旧快照；仅操作本地缓存，不额外访问网盘。"""
    folders_rt = getattr(client, "_folders", None)
    invalidate = getattr(folders_rt, "invalidate_directory", None) if folders_rt is not None else None
    if not callable(invalidate):
        return
    storage_id = str(getattr(client, "_cmg_storage_id", "") or getattr(client, "storage_id", "") or getattr(client, "_storage_id", "") or "")
    attempts = [(str(folder), storage_id), (str(folder),)] if storage_id else [(str(folder),), (str(folder), storage_id)]
    for args in attempts:
        try:
            invalidate(*args)
            return
        except TypeError:
            continue
        except Exception:  # noqa: BLE001
            return


async def _listing(client: Any, folder: str) -> tuple[dict[str, list[Any]], list[tuple[str, str]]]:
    _invalidate_folder_cache(client, folder)
    items: dict[str, list[Any]] = {}
    path: list[tuple[str, str]] = []
    cursor: str | None = None
    seen_cursors: set[str] = set()
    total: int | None = None
    while True:
        await asyncio.sleep(0.2)
        page = await client.list_page(folder, cursor=cursor, limit=500)
        if str(page.parent_id) != str(folder):
            raise RuntimeError("目录清单不完整，已跳过本轮")
        if not path:
            path = [(str(getattr(item, "file_id", "")), str(getattr(item, "name", ""))) for item in (getattr(page, "path", None) or ())]
        for item in page.items:
            item_id = _item_id(item)
            if not item_id:
                raise RuntimeError("目录中存在缺少 ID 的项目，已跳过本轮")
            items[item_id] = _row(item)
        total = int(page.total) if getattr(page, "total", None) is not None else len(items)
        next_cursor = getattr(page, "next_cursor", None)
        if not next_cursor:
            break
        next_cursor = str(next_cursor)
        if next_cursor in seen_cursors:
            raise RuntimeError("目录分页游标异常，已跳过本轮")
        seen_cursors.add(next_cursor)
        cursor = next_cursor
        if len(items) > MAX_ITEMS:
            raise RuntimeError("目录项目过多，已跳过本轮")
    if total is not None and total != len(items):
        raise RuntimeError("目录清单不完整，已跳过本轮")
    return items, path


async def _walk(client: Any, folder: str, *, root: str, depth: int = 0, seen: set[str] | None = None, counter: list[int] | None = None, initial_rows: dict[str, list[Any]] | None = None) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    seen = seen if seen is not None else set()
    counter = counter if counter is not None else [0]
    if folder in seen or depth > MAX_DEPTH:
        return [], []
    seen.add(folder)
    if initial_rows is not None and folder == root and depth == 0:
        rows = initial_rows
    else:
        rows, _ = await _listing(client, folder)
    files: list[dict[str, Any]] = []
    dirs: list[dict[str, Any]] = []
    for key, entry in rows.items():
        record = {"id": key, "name": entry[0], "size": int(entry[1] or 0), "directory": bool(entry[2]), "checksum": entry[3], "parent": folder, "root": root, "depth": depth}
        counter[0] += 1
        if counter[0] > MAX_ITEMS:
            raise RuntimeError("暂存目录项目过多，已跳过本轮")
        if entry[2]:
            dirs.append(record)
            child_files, child_dirs = await _walk(client, key, root=root, depth=depth + 1, seen=seen, counter=counter)
            files.extend(child_files)
            dirs.extend(child_dirs)
        else:
            files.append(record)
    return files, dirs


def _meaningful_title(value: str) -> bool:
    text = re.sub(r"[\[【(（].*?[\]】)）]", " ", value).strip(" ._-[]【】()（）")
    text = re.sub(r"(?i)\b(?:s\d{1,3}e\d{1,4}|e\d{1,4}|\d{1,4})\b", " ", text)
    text = re.sub(r"[._ -]+", "", text)
    return len(text) >= 2 and text.casefold() not in GENERIC_VIDEO_NAMES


def _cc_smart_name(name: str) -> str | None:
    stem = PurePosixPath(name).stem
    explicit_episode = bool(VIDEO_TOKEN.search(stem)) or bool(BRACKET_EPISODE.search(stem))
    movie_evidence = bool(re.search(r"(?<!\d)(?:19|20)\d{2}(?!\d)", stem)) and bool(re.search(r"(?i)(?:2160p|1440p|1080p|720p|4k|bluray|blu-ray|web[- .]?dl|hdtv|remux)", stem))
    if not (explicit_episode or movie_evidence) or not _meaningful_title(stem):
        return None
    try:
        from app.modules.organizer.service_identity import OrganizerIdentityMixin
        media = OrganizerIdentityMixin._media_identity(Path(name))
        if str(media.get("media_key")) == "tv" and not str(media.get("episode")):
            return None
        if str(media.get("media_key")) not in {"tv", "movie"}:
            return None
        smart = str(media.get("smart_name") or "").strip()
        if not smart or PurePosixPath(smart).suffix.casefold() not in MEDIA_EXTENSIONS:
            return None
        return smart
    except Exception:
        return None


_UNSET = object()


def _normal_name(name: str, smart: Any = _UNSET) -> tuple[str, str]:
    original = str(name or "")
    clean = re.sub(r'[\x00-\x1f<>:"/\\|?*]', ' ', original)
    clean = re.sub(r"\s+", " ", clean).strip(" .")
    if clean != original:
        return clean, "清理非法字符"
    # CC does not reliably parse release-group episode pairs such as [41_306].
    # When the title also declares a season, make the first number an explicit
    # SxxEyy marker before handing the file to CC.
    pair = PAIR_EPISODE.search(clean)
    season_match = re.search(r"(?ix)\bS\s*(\d{1,3})\b|第\s*(\d{1,3})\s*季", clean)
    if pair and season_match and not re.search(r"(?ix)\bS\s*\d{1,3}\s*E(?:P)?\s*\d{1,4}", clean):
        season = int(season_match.group(1) or season_match.group(2))
        episode = int(pair.group(1))
        marker = f"S{season:02d}E{episode:02d}"
        # 用 SxxEyy 替换集号对并移除旧的独立季号标记，避免出现「S02 S02E41」重复季号。
        spans = sorted(
            [(season_match.start(), season_match.end(), ""), (pair.start(), pair.end(), marker)],
            key=lambda item: item[0],
        )
        parts: list[str] = []
        last = 0
        for start, end, replacement in spans:
            if start < last:
                continue
            parts.append(clean[last:start])
            parts.append(replacement)
            last = end
        parts.append(clean[last:])
        normalized = "".join(parts)
        normalized = re.sub(r"\.{2,}", ".", normalized)
        normalized = re.sub(r"\s+\.", ".", normalized)
        normalized = re.sub(r"\s{2,}", " ", normalized).strip(" .")
        return normalized, "补全 CC 分季分集标记"
    if smart is _UNSET:
        smart = _cc_smart_name(clean)
    if smart and smart.casefold() != clean.casefold():
        return str(smart), "按 CC 规则规范化"
    if BRACKET_EPISODE.search(PurePosixPath(clean).stem) or VIDEO_TOKEN.search(PurePosixPath(clean).stem):
        return clean, "保留 CC 可识别分集标记"
    return clean, "保留原名，交给 CC 整理器识别"


def _is_ad(name: str) -> bool:
    return bool(AD_TOKEN.search(PurePosixPath(name).stem))


def _archive_reason(name: str) -> str:
    suffix = PurePosixPath(name).suffix.casefold()
    if suffix in SUBTITLE_EXTENSIONS:
        return "字幕归档到番外"
    if suffix in FONT_EXTENSIONS:
        return "字体归档到番外"
    if suffix in ARCHIVE_EXTENSIONS:
        return "压缩包归档到番外"
    if suffix in LINK_EXTENSIONS:
        return "链接归档到番外"
    if suffix in IMAGE_EXTENSIONS:
        return "说明或图片归档到番外"
    return "其他附件归档到番外"


def _signature(record: dict[str, Any]) -> list[Any]:
    return [record["id"], record["parent"], record["name"], record["size"], record["checksum"]]


def _compact(text: Any, limit: int = 120) -> str:
    return re.sub(r"\s+", " ", str(text or "")).strip()[:limit]


def rule_action_key(name: str, rule_action: str) -> str:
    """AI 缓存键：只依赖文件名与规则动作。"""
    return str(name) + "\u0000" + str(rule_action)


ATTACHMENT_RULE_EXTENSIONS = SUBTITLE_EXTENSIONS | FONT_EXTENSIONS | ARCHIVE_EXTENSIONS | LINK_EXTENSIONS | IMAGE_EXTENSIONS


def _rule_failure_reason(name: str, is_video: bool, smart: str | None) -> str:
    """规则处理失败时给出可读原因；返回空串表示规则已能处理。"""
    suffix = PurePosixPath(str(name or "")).suffix.casefold()
    if is_video:
        if not suffix or suffix not in MEDIA_EXTENSIONS:
            return "文件缺少视频扩展名，无法判断类型"
        if _is_ad(name):
            return ""
        stem = PurePosixPath(name).stem
        pair_with_season = bool(PAIR_EPISODE.search(stem) and re.search(r"(?ix)\bS\s*\d{1,3}\b|第\s*\d{1,3}\s*季", stem))
        # [xx_yyy] 集号对仅在同时标注季号、可改写为 SxxEyy 时才算内置规则可处理
        has_marker = bool(VIDEO_TOKEN.search(stem) or BRACKET_EPISODE.search(stem) or pair_with_season)
        has_title = _meaningful_title(stem)
        if smart or (has_marker and has_title):
            return ""
        if not has_marker and not has_title:
            return "缺少分集/标题信息，无法识别"
        if not has_marker:
            return "缺少分集标记，无法识别"
        return "标题或集号无法解析"
    if suffix and suffix in ATTACHMENT_RULE_EXTENSIONS:
        return ""
    return "未识别的附件类型，需 AI 判断归档方式" if suffix else "文件缺少扩展名，无法判断类型"


def _rule_handled(name: str, size: int = 1) -> bool:
    """规则能否自行处理这个文件（视频或附件）；返回 False 的可交给 AI 增强识别。"""
    is_video = _is_video_name(name)
    if is_video and int(size or 0) <= 0:
        return False
    return _rule_failure_reason(name, is_video, _cc_smart_name(name) if is_video else None) == ""


def _classify_rule(name: str, size: int) -> dict[str, Any]:
    """统一计算规则动作、目标名与失败原因，供 AI 筛选和主循环共用。"""
    is_video = _is_video_name(name)
    ad = bool(is_video and _is_ad(name))
    rule_action = "delete_ad" if ad else ("handoff" if is_video else "archive")
    smart = _cc_smart_name(name) if is_video and int(size or 0) > 0 else None
    target_name, rename_reason = _normal_name(name, smart) if is_video else (str(name), _archive_reason(name))
    if is_video and int(size or 0) <= 0:
        failed_reason = "文件大小为 0，等待写入完成"
    else:
        failed_reason = _rule_failure_reason(name, is_video, smart)
    return {
        "is_video": is_video,
        "ad": ad,
        "rule_action": rule_action,
        "rule_target": target_name,
        "rename_reason": rename_reason,
        "failed_reason": failed_reason,
    }


def _ai_screen(files: list[dict[str, Any]], cache: dict[str, Any], *, search_enabled: bool = False) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """挑选规则无法处理的文件；返回 (命中 AI 缓存的判定, 需要发给 AI 的待办)。"""
    decisions: list[dict[str, Any]] = []
    pending: list[dict[str, Any]] = []
    for row in files:
        name = str(row["name"])
        size = int(row["size"] or 0)
        if size <= 0:
            continue
        rule = _classify_rule(name, size)
        # 优先采用内置规则；仅规则无法判断时交给 AI 兜底。
        if not rule["failed_reason"]:
            continue
        rule_action = rule["rule_action"]
        key = rule_action_key(name, rule_action)
        cached = cache.get(key)
        if isinstance(cached, dict) and not str(cached.get("state") or "").strip():
            # 后开启联网搜索时，允许此前未搜索直接跳过的文件补做一次搜索判断
            skip_needs_search = cached.get("action") == "skip" and search_enabled and not _to_bool(cached.get("search"), False)
            if not skip_needs_search:
                decisions.append({"id": str(row["id"]), "decision": {**cached, "cached": True}})
                continue
        pending.append({"id": str(row["id"]), "name": name, "rule_action": rule_action, "rule_target": rule["rule_target"],
                        "rule_failed": rule["failed_reason"] or "由 AI 自主判断", "size": size})
    return decisions, pending


def _ai_endpoint(base_url: str) -> str:
    url = str(base_url or "").strip().rstrip("/")
    if not url:
        return ""
    if url.endswith("/chat/completions"):
        return url
    return url + "/chat/completions"


def _ai_call_sync(base_url: str, api_key: str, model: str, messages: list[dict[str, Any]], timeout: float = 40) -> str:
    """同步调用 OpenAI 兼容的 chat/completions（在 asyncio.to_thread 中执行）。"""
    import urllib.error
    import urllib.request

    endpoint = _ai_endpoint(base_url)
    # 不强制 temperature：部分推理模型（o1/o3 等）不支持非默认温度
    payload = json.dumps({"model": model, "messages": messages, "stream": False}, ensure_ascii=False).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if api_key:
        headers["Authorization"] = "Bearer " + api_key
    req = urllib.request.Request(endpoint, data=payload, method="POST", headers=headers)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(req, timeout=max(1.0, float(timeout))) as resp:
            body = resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            detail = exc.read().decode("utf-8", "replace")[:200]
        except Exception:  # noqa: BLE001
            pass
        raise RuntimeError(f"AI 接口返回 HTTP {exc.code}: {detail}") from None
    except urllib.error.URLError as exc:
        raise RuntimeError(f"AI 接口连接失败：{exc.reason}") from None
    except TimeoutError:
        raise RuntimeError(f"AI 接口请求超时（>{int(timeout)} 秒）") from None
    try:
        data = json.loads(body)
        if isinstance(data, dict) and isinstance(data.get("error"), dict):
            raise RuntimeError("AI 接口返回错误：" + _compact(data["error"].get("message"), 160))
        content = data["choices"][0]["message"]["content"]
        if isinstance(content, list):
            content = "".join(str(part.get("text") or "") for part in content if isinstance(part, dict))
    except RuntimeError:
        raise
    except (ValueError, KeyError, IndexError, TypeError):
        raise RuntimeError("AI 接口响应格式异常") from None
    if not isinstance(content, str) or not content.strip():
        raise RuntimeError("AI 模型未返回内容")
    return content.strip()


def _ai_search_call_sync(endpoint: str, api_key: str, query: str, timeout: int = 12) -> str:
    """调用联网搜索接口（支持 Tavily / Brave / Serper / SearXNG / 自定义），返回文本摘要。"""
    import urllib.error
    import urllib.request
    from urllib.parse import urlencode, urlsplit

    url = str(endpoint or "").strip()
    if not url:
        raise RuntimeError("未配置搜索 API 地址")
    parts = urlsplit(url)
    host = (parts.netloc or "").split("@")[-1].split(":")[0].casefold()
    headers = {"Content-Type": "application/json", "Accept": "application/json"}

    def _request(url_value: str, *, method: str = "POST", payload: dict[str, Any] | None = None, extra: dict[str, str] | None = None) -> str:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
        req = urllib.request.Request(url_value, data=data, method=method, headers={**headers, **(extra or {})})
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        try:
            with opener.open(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as exc:
            detail = ""
            try:
                detail = exc.read().decode("utf-8", "replace")[:160]
            except Exception:  # noqa: BLE001
                pass
            raise RuntimeError(f"搜索接口返回 HTTP {exc.code}：{detail}") from None
        except urllib.error.URLError as exc:
            raise RuntimeError(f"搜索接口连接失败：{exc.reason}") from None
        except TimeoutError:
            raise RuntimeError(f"搜索接口请求超时（>{int(timeout)} 秒）") from None

    def _rows(raw: str, keys: tuple[str, ...]) -> list[str]:
        try:
            data = json.loads(raw)
        except ValueError:
            return [raw[:800]]
        rows: list[Any] = []
        for key in keys:
            value = data
            for part in key.split("."):
                value = value.get(part) if isinstance(value, dict) else None
            if isinstance(value, list):
                rows = value
                break
        out = []
        for row in rows[:5]:
            if not isinstance(row, dict):
                continue
            title = str(row.get("title") or row.get("name") or "")[:120]
            body = str(row.get("content") or row.get("description") or row.get("snippet") or row.get("summary") or "")[:220]
            link = str(row.get("url") or row.get("link") or "")[:120]
            out.append(f"- {title}：{body}（{link}）")
        return "\n".join(out)[:1200] if out else raw[:800]

    if "tavily" in host:
        raw = _request(url, payload={"query": query, "max_results": 5, "search_depth": "basic"}, extra={"Authorization": "Bearer " + api_key} if api_key else None)
        return _rows(raw, ("results",))
    if "brave" in host:
        raw = _request(url + ("&" if "?" in url else "?") + urlencode({"q": query, "count": 5}), method="GET", extra={"X-Subscription-Token": api_key} if api_key else None)
        return _rows(raw, ("web.results", "results"))
    if "serper" in host:
        raw = _request(url, payload={"q": query, "num": 5}, extra={"X-API-KEY": api_key} if api_key else None)
        return _rows(raw, ("organic", "results"))
    if "searx" in host:
        raw = _request(url + ("&" if "?" in url else "?") + urlencode({"q": query, "format": "json", "language": "zh-CN", "safesearch": 1}), method="GET")
        return _rows(raw, ("results",))
    # 自定义：优先 POST JSON（可带 api_key 字段），失败则退化为 GET
    try:
        raw = _request(url, payload={"query": query, "q": query, **({"api_key": api_key} if api_key else {})}, extra={"Authorization": "Bearer " + api_key} if api_key else None)
    except RuntimeError:
        sep = "&" if "?" in url else "?"
        params = {"q": query, "query": query, **({"key": api_key} if api_key else {})}
        raw = _request(url + sep + urlencode(params), method="GET", extra={"Authorization": "Bearer " + api_key} if api_key else None)
    return _rows(raw, ("results", "items", "data"))


def _http_get_text(url: str, query: str, timeout: int = 12) -> str:
    """内置搜索共用的 GET 请求（带浏览器 UA 与中文语言头）。"""
    import urllib.error
    import urllib.parse
    import urllib.request

    req = urllib.request.Request(url + ("&" if "?" in url else "?") + urllib.parse.urlencode({"q": query}), method="GET", headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.6",
    })
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"内置搜索返回 HTTP {exc.code}") from None
    except urllib.error.URLError as exc:
        raise RuntimeError(f"内置搜索连接失败：{exc.reason}") from None
    except TimeoutError:
        raise RuntimeError("内置搜索请求超时") from None


def _clean_html(value: str) -> str:
    import html as html_mod
    return re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", value))).strip()


def _ai_search_so360_sync(query: str, timeout: int = 12) -> str:
    """内置免费搜索：解析 360 搜索结果（中文片名效果较好）。"""
    html = _http_get_text("https://www.so.com/s", query, timeout)
    rows = []
    for block in re.findall(r'<li class="res-list.*?</li>', html, re.S)[:5]:
        title_match = re.search(r"<h3[^>]*>(.*?)</h3>", block, re.S)
        title = _clean_html(title_match.group(1))[:120] if title_match else ""
        sn = re.search(r'class="res-desc[^"]*"[^>]*>(.*?)</', block, re.S) or re.search(r'class="res-rich[^"]*"[^>]*>(.*?)</', block, re.S)
        snippet = _clean_html(sn.group(1))[:220] if sn else ""
        if title:
            rows.append(f"- {title}：{snippet}")
    if not rows:
        raise RuntimeError("内置搜索无结果")
    return "\n".join(rows)[:1200]


def _ai_search_bing_sync(query: str, timeout: int = 12) -> str:
    """内置免费搜索：解析 Bing 搜索结果。"""
    html = _http_get_text("https://cn.bing.com/search", query, timeout)
    rows = []
    for block in re.findall(r'<li class="b_algo.*?</li>', html, re.S)[:5]:
        title_match = re.search(r"<h2[^>]*>(.*?)</h2>", block, re.S)
        snippet_match = re.search(r"<p[^>]*>(.*?)</p>", block, re.S)
        link_match = re.search(r'<h2[^>]*>\s*<a[^>]+href="([^"]+)"', block, re.S)
        title = _clean_html(title_match.group(1))[:120] if title_match else ""
        snippet = _clean_html(snippet_match.group(1))[:220] if snippet_match else ""
        link = link_match.group(1)[:120] if link_match else ""
        if title or snippet:
            rows.append(f"- {title}：{snippet}（{link}）")
    if not rows:
        raise RuntimeError("内置搜索无结果")
    return "\n".join(rows)[:1200]


def _ai_search_duckduckgo_sync(query: str, timeout: int = 12) -> str:
    """内置免费搜索：解析 DuckDuckGo HTML 搜索结果。"""
    html = _http_get_text("https://html.duckduckgo.com/html/", query, timeout)
    rows = []
    blocks = re.findall(r'<a[^>]+class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>(.*?)(?=<a[^>]+class="result__a"|\Z)', html, re.S)
    for link, title_html, rest in blocks[:5]:
        title = _clean_html(title_html)[:120]
        snippet_match = re.search(r'class="result__snippet"[^>]*>(.*?)</a>', rest, re.S)
        snippet = _clean_html(snippet_match.group(1))[:220] if snippet_match else ""
        rows.append(f"- {title}：{snippet}（{link[:120]}）")
    if not rows:
        raise RuntimeError("内置搜索无结果")
    return "\n".join(rows)[:1200]


def _ai_search_builtin_sync(query: str, timeout: int = 8) -> str:
    """内置搜索：360 → Bing → DuckDuckGo 依次尝试。"""
    errors = []
    for func in (_ai_search_so360_sync, _ai_search_bing_sync, _ai_search_duckduckgo_sync):
        try:
            return func(query, timeout)
        except Exception as exc:  # noqa: BLE001
            errors.append(str(exc))
    raise RuntimeError("；".join(errors) or "内置搜索不可用")


def _ai_key_base_url(config: dict[str, Any]) -> str:
    provider = str(config.get("ai_provider") or "custom").strip().casefold()
    return str(config.get("ai_api_base") or "").strip() or _ai_provider_defaults(provider).get("base_url", "")


def _ai_key_api_key(config: dict[str, Any]) -> str:
    return str(config.get("ai_api_key") or "").strip()


def _ai_search_query(row: dict[str, Any]) -> str:
    """从文件名提取搜索关键词：去扩展名与常见标签。"""
    name = str(row.get("name") or "")
    stem = PurePosixPath(name).stem
    text = re.sub(r"[\[\(（【].*?[\]\)）】]", " ", stem)
    text = re.sub(r"(?i)(?:2160p|1440p|1080p|720p|4k|bluray|blu-ray|web[- .]?dl|webrip|hdtv|remux|x264|x265|h\.?264|h\.?265|hevc|aac|ac3|dts|10bit|hdr|dv|atmos|dubbed|chs|cht|中字|双语)", " ", text)
    text = re.sub(r"(?i)\bS\d{1,3}\s*E\d{1,4}\b", " ", text)
    text = re.sub(r"[._\-]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:80] or stem[:80]


def _apply_ai_decision(item: dict[str, Any], decision: dict[str, Any]) -> bool:
    """把 AI 判定应用到候选条目；返回动作或目标名是否有改动。"""
    action = AI_ACTION_FALLBACK.get(str(decision.get("action") or "").strip().casefold())
    if not action:
        return False
    changed = False
    ai_reason = str(decision.get("reason") or "").strip()[:80]
    item["ai"] = {
        "action": action,
        "target_name": str(decision.get("target_name") or "")[:200],
        "reason": ai_reason,
        "search": _to_bool(decision.get("search"), False),
        "query": str(decision.get("query") or "")[:80],
        "cached": _to_bool(decision.get("cached"), False),
    }
    if action != item.get("action"):
        item["rule_action"] = item.get("action")
        item["rule_reason"] = item.get("reason")
        item["action"] = action
        changed = True
    if action != "skip" and ai_reason:
        item["reason"] = "AI 判定：" + ai_reason
    elif action == "skip":
        item["reason"] = "AI 建议暂不处理" + ("：" + ai_reason if ai_reason else "")
    target = str(decision.get("target_name") or "").strip()
    if action == "handoff" and target:
        cleaned = re.sub(r'[\x00-\x1f<>:"/\\|?*]', " ", target)
        cleaned = re.sub(r"\s+", " ", cleaned).strip(" .")
        if PurePosixPath(cleaned).suffix.casefold() not in MEDIA_EXTENSIONS:
            cleaned = ""
        if cleaned and cleaned != item.get("target_name"):
            item["rule_target_name"] = item.get("target_name")
            item["target_name"] = cleaned
            item["rename"] = True
            changed = True
    return changed




def _ai_json_object(raw: str) -> dict[str, Any]:
    """解析 AI 返回的 JSON 对象（容忍 ```json 包裹与前后说明文字）。"""
    text = str(raw or "").strip()
    fence = re.search(r"```(?:json)?\s*(.*?)```", text, re.S | re.I)
    if fence:
        text = fence.group(1).strip()
    start, end = text.find("{"), text.rfind("}")
    if start >= 0 and end > start:
        text = text[start:end + 1]
    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("AI 返回不是 JSON 对象")
    return data


def _unique_name(name: str, existing: dict[str, list[Any]], item_id: str) -> str:
    taken = {str(row[0]).casefold() for row in existing.values()}
    if name.casefold() not in taken:
        return name
    path = PurePosixPath(name)
    suffix = path.suffix
    stem = path.stem or "归档文件"
    base = f"{stem}__{item_id[-8:]}{suffix}"
    if base.casefold() not in taken:
        return base
    # 极端情况：同名同尾号，追加序号避免覆盖
    for index in range(2, 100):
        candidate = f"{stem}__{item_id[-8:]}_{index}{suffix}"
        if candidate.casefold() not in taken:
            return candidate
    return f"{stem}__{item_id[-8:]}_{int(time.time())}{suffix}"


class MediaGuardPlugin(PluginBase):
    manifest = manifest
    # 宿主对 API 动作统一硬顶 70 秒，这里设定一致的内部预算，避免任务被中途取消
    api_action_timeouts = {"page": 15, "scan": 65, "apply": 65, "history": 15, "ai_test": 65, "manual": 60}

    async def run_job(self, job: PluginJobSpec, context: PluginContext) -> dict[str, Any]:
        del job
        return await self.run(context)

    async def run(self, context: PluginContext) -> dict[str, Any]:
        config = _config(context)
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        run_once = _consume_run_once(context)
        if trigger == "scheduled" and not _truth(config, "enabled", True) and not run_once:
            # 未启用时定时唤醒返回 idle，宿主不会写入运行记录
            return {"status": "idle", "reason": "disabled"}
        if not _truth(config, "enabled", True) and trigger != "manual" and not run_once:
            return {"status": "skipped", "reason": "disabled"}
        # 外部客户端直接写入 CC转存-其他文件 不经过 CC 事件流，按用户配置的 Cron 定时轻量探测：
        # 宿主每 60 秒唤醒一次，这里按 poll_cron 判断是否命中（留 90 秒窗口，避免宿主唤醒抖动错过分针）。
        # 未命中直接返回，不请求网盘。
        state = context.state.scoped(NAMESPACE)
        cron_expr = _poll_cron(config)
        if trigger == "scheduled" and not run_once:
            tz_name = _cron_timezone(state)
            now_local = self._local_now(state, tz_name)
            hit = any(
                _cron_matches_cached(cron_expr, now_local - timedelta(seconds=offset))
                for offset in (0, 30, 60, 90)
            )
            if not hit:
                return {"status": "skipped", "reason": "cron_not_due"}
        result = await self._guard(context, apply=not _truth(config, "dry_run", True), time_budget=SCHEDULED_RUN_BUDGET_SECONDS)
        try:
            state.set(LAST_SCHEDULED_KEY, int(time.time()))
        except Exception:  # noqa: BLE001
            pass
        return result

    @staticmethod
    def _local_now(state: Any, tz_name: str) -> datetime:
        return MediaGuardPlugin._now_local(tz_name)

    @staticmethod
    def _now_local(tz_name: str = "Asia/Shanghai") -> datetime:
        try:
            from zoneinfo import ZoneInfo
            return datetime.now(UTC).astimezone(ZoneInfo(tz_name or "Asia/Shanghai")).replace(tzinfo=None)
        except Exception:  # noqa: BLE001
            return datetime.now()

    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> dict[str, Any]:
        action = str(request.action or "page").strip().casefold()
        if action == "page":
            return self._page(context)
        if action == "history":
            state = context.state.scoped(NAMESPACE)
            limit = getattr(request, "limit", None)
            history = state.get("history", [])
            if isinstance(limit, int) and limit > 0:
                history = history[:limit]
            return {"history": history, "last_run": state.get("last_run", {})}
        if action == "ai_test":
            config = _config(context)
            payload = getattr(request, "payload", None)
            if isinstance(payload, dict) and isinstance(payload.get("config"), dict):
                merged = dict(config)
                for key, val in payload["config"].items():
                    key_text = str(key)
                    if key_text.startswith("ai_") and not key_text.startswith("ai_test") and not key_text.endswith("_configured"):
                        merged[key_text] = val
                config = merged
            model = str(config.get("ai_model") or "").strip()
            api_key = str(config.get("ai_api_key") or "").strip()
            provider = str(config.get("ai_provider") or "custom").strip().casefold()
            base_url = _ai_key_base_url(config)
            key_missing = not api_key and provider != "ollama"
            if not model or key_missing or not _ai_endpoint(base_url):
                return {"ok": False, "error": "AI 配置不完整：请填写模型名称与 API 地址（Ollama 本地模型可不填 API Key，其余需填写 API Key）"}
            search_on = _truth(config, "ai_search_enabled", False)
            result: dict[str, Any] = {"ok": False, "model": model, "reply": "", "error": "",
                                      "search": {"enabled": search_on, "ok": None, "error": ""}}

            async def _check_model() -> None:
                messages = [{"role": "user", "content": "请只回复两个字：正常"}]
                try:
                    raw = await asyncio.to_thread(_ai_call_sync, base_url, api_key, model, messages, 35)
                    result["ok"] = True
                    result["reply"] = _compact(raw, 60)
                except Exception as exc:  # noqa: BLE001
                    result["error"] = _compact(str(exc) or "AI 调用失败", 220)

            async def _check_search() -> None:
                if not search_on:
                    return
                search_endpoint = str(config.get("ai_search_api_base") or "").strip()
                search_mode = str(config.get("ai_search_mode") or "builtin").strip().casefold()
                use_api = search_mode == "api" and bool(search_endpoint)
                try:
                    if use_api:
                        snippet = await asyncio.to_thread(_ai_search_call_sync, search_endpoint, str(config.get("ai_search_api_key") or "").strip(), "测试 搜索 连接", 12)
                    else:
                        snippet = await asyncio.to_thread(_ai_search_builtin_sync, "测试 搜索 连接", 8)
                    result["search"] = {"enabled": True, "ok": bool(str(snippet or "").strip()), "reply": _compact(snippet, 80), "mode": "api" if use_api else "builtin"}
                except Exception as exc:  # noqa: BLE001
                    result["search"] = {"enabled": True, "ok": False, "mode": "api" if use_api else "builtin", "error": _compact(str(exc) or "搜索失败", 180)}

            # 模型与搜索并发测试，避免串行超过宿主 70 秒的 API 超时上限
            await asyncio.gather(_check_model(), _check_search())
            return result
        if action == "manual":
            payload = getattr(request, "payload", None)
            if not isinstance(payload, dict):
                raise ValueError("缺少手动处理参数")
            file_id = str(payload.get("id") or "").strip()
            manual_action = str(payload.get("action") or "").strip().casefold()
            target_name = str(payload.get("target_name") or "").strip()
            if not file_id or manual_action not in {"handoff", "archive", "delete_ad", "skip"}:
                raise ValueError("手动处理参数无效：需要文件 ID 与动作")
            config = _config(context)
            storage_id = _id(config, "storage_id", STORE_DEFAULT)
            inbox = _id(config, "inbox_id", INBOX_DEFAULT)
            other = _id(config, "other_id", OTHER_DEFAULT)
            extras = _id(config, "extras_id", EXTRAS_DEFAULT)
            from app.integration.p115_provider_adapter import P115ProviderAdapter
            client = P115ProviderAdapter(getattr(context.storage, "config_service", None), storage_id)
            client._cmg_storage_id = storage_id
            try:
                rows, _ = await _listing(client, other)
                row = rows.get(file_id)
                parent = other
                if row is None:
                    sub_files, _ = await _walk(client, other, root=other, initial_rows=rows)
                    found = next((f for f in sub_files if str(f["id"]) == file_id), None)
                    if found is None:
                        raise ValueError("未在 CC 转存-其他文件中找到该文件，可能已被处理")
                    record = found
                    parent = str(found["parent"])
                else:
                    record = {"id": file_id, "name": row[0], "size": row[1], "checksum": row[3], "parent": parent}
                if manual_action == "skip":
                    try:
                        state_m = context.state.scoped(NAMESPACE)
                        handled_m = state_m.get("handled_items", {})
                        if not isinstance(handled_m, dict):
                            handled_m = {}
                        handled_m[file_id] = _signature(record)
                        state_m.set("handled_items", handled_m)
                    except Exception:  # noqa: BLE001
                        pass
                    return {"status": "success", "action": "skip", "message": "已标记保持不动"}
                if manual_action == "delete_ad":
                    await client.delete(file_id)
                    dest_rows, _ = await _listing(client, parent)
                    if file_id in dest_rows:
                        raise RuntimeError("删除后回读源目录仍存在该文件，请稍后重试")
                    result = {"status": "success", "action": manual_action, "id": file_id}
                else:
                    destination = inbox if manual_action == "handoff" else extras
                    desired = target_name or record["name"]
                    cleaned = re.sub(r'[\x00-\x1f<>:"/\\|?*]', " ", desired)
                    cleaned = re.sub(r"\s+", " ", cleaned).strip(" .")
                    if not cleaned:
                        raise ValueError("目标文件名无效")
                    if manual_action == "handoff":
                        original_suffix = PurePosixPath(record["name"]).suffix
                        suffix = PurePosixPath(cleaned).suffix
                        if suffix.casefold() not in MEDIA_EXTENSIONS and original_suffix.casefold() in MEDIA_EXTENSIONS:
                            cleaned = cleaned + original_suffix
                    dest_rows, _ = await _listing(client, destination)
                    if manual_action == "archive":
                        cleaned = _unique_name(cleaned, dest_rows, file_id)
                    elif any(str(entry[0]).casefold() == cleaned.casefold() for entry in dest_rows.values()):
                        raise ValueError("CC 转存目录中已存在同名目标文件，请修改目标文件名")
                    if manual_action == "handoff" and PurePosixPath(cleaned).suffix.casefold() not in MEDIA_EXTENSIONS:
                        raise ValueError("交接文件名必须保留视频扩展名")
                    if cleaned != record["name"]:
                        await client.rename(file_id, cleaned)
                    await client.move(file_id, destination)
                    verify_rows, _ = await _listing(client, destination)
                    if not any(str(entry[0]).casefold() == cleaned.casefold() for entry in verify_rows.values()):
                        raise RuntimeError("移动后回读目标目录未找到该文件，请稍后确认")
                    result = {"status": "success", "action": manual_action, "id": file_id, "target_name": cleaned}
                state = context.state.scoped(NAMESPACE)
                pending = state.get("pending", {})
                if isinstance(pending, dict) and pending.pop(f"item:{file_id}", None) is not None:
                    state.set("pending", pending)
                try:
                    handled_now = state.get("handled_items", {})
                    if isinstance(handled_now, dict) and file_id in handled_now:
                        handled_now.pop(file_id, None)
                        state.set("handled_items", handled_now)
                except Exception:  # noqa: BLE001
                    pass
                if manual_action == "handoff":
                    handoffs = state.get("handoffs", [])
                    handoffs = [item for item in handoffs if isinstance(item, dict)] if isinstance(handoffs, list) else []
                    handoffs.append({"id": file_id, "name": result.get("target_name") or record["name"], "moved_at": int(time.time())})
                    state.set("handoffs", handoffs)
                    if _truth(config, "trigger_cc_organize", True):
                        result["cc_organize"] = await self._trigger_cc_organizer(context, storage_id)
                return result
            finally:
                await client.aclose()
        if action == "scan":
            return await self._guard(context, apply=False, time_budget=API_RUN_BUDGET_SECONDS)
        if action == "apply":
            if _truth(_config(context), "dry_run", True):
                raise ValueError("当前仍是预演模式，请先在配置中关闭「仅预演不修改」")
            return await self._guard(context, apply=True, time_budget=API_RUN_BUDGET_SECONDS)
        raise KeyError(f"未知接口：{action}")

    def _page(self, context: PluginContext) -> dict[str, Any]:
        config = _config(context)
        state = context.state.scoped(NAMESPACE)
        history = state.get("history", [])
        if not isinstance(history, list):
            history = []
        last_run = state.get("last_run", {})
        if not isinstance(last_run, dict):
            last_run = {}
        raw_cron = str(config.get("poll_cron") or "").strip()
        cron = _poll_cron(config)
        cron_ok = _cron_valid(raw_cron) if raw_cron else True
        next_at = None
        if _truth(config, "enabled", True):
            nxt = _next_cron_time(cron, timezone_name=_cron_timezone(state))
            next_at = nxt.strftime("%Y-%m-%d %H:%M") if nxt else None
        totals = {
            "runs": len(history),
            "scanned": sum(int(item.get("scanned") or 0) for item in history if isinstance(item, dict)),
            "videos": sum(int(item.get("videos") or 0) for item in history if isinstance(item, dict)),
            "applied": sum(int(item.get("applied") or 0) for item in history if isinstance(item, dict)),
            "archived": sum(int(item.get("archived") or 0) for item in history if isinstance(item, dict)),
            "deleted_ads": sum(int(item.get("deleted_ads") or 0) for item in history if isinstance(item, dict)),
            "failed": sum(int(item.get("failed") or 0) for item in history if isinstance(item, dict)),
            "deleted_dirs": sum(int(item.get("deleted_dirs") or 0) for item in history if isinstance(item, dict)),
            "ai_fallback": sum(int((item.get("move_counts") or {}).get("ai_fallback") or 0) for item in history if isinstance(item, dict)),
            "ai_skip": sum(int((item.get("move_counts") or {}).get("skip") or 0) for item in history if isinstance(item, dict)),
            "ai_pending": sum(int((item.get("move_counts") or {}).get("ai_pending") or 0) for item in history if isinstance(item, dict)),
        }
        day_buckets: dict[str, dict[str, int]] = {}
        for item in history:
            if not isinstance(item, dict):
                continue
            day = str(item.get("time") or "")[:10]
            if not day:
                continue
            bucket = day_buckets.setdefault(day, {"applied": 0, "archived": 0, "deleted_ads": 0})
            bucket["applied"] += int(item.get("applied") or 0)
            bucket["archived"] += int(item.get("archived") or 0)
            bucket["deleted_ads"] += int(item.get("deleted_ads") or 0)
        # 固定按最近 7 个自然日填充（无处理记录的日期补 0），保证图表坐标轴始终是 7 天；
        # 日期按系统配置的时区计算，与运行记录 time 字段保持一致。
        tz_name = _cron_timezone(state)
        today_local = MediaGuardPlugin._now_local(tz_name).date()
        days = []
        for offset in range(6, -1, -1):
            day = (today_local - timedelta(days=offset)).strftime("%Y-%m-%d")
            bucket = day_buckets.get(day) or {"applied": 0, "archived": 0, "deleted_ads": 0}
            days.append({"day": day, **bucket})
        pending = state.get("pending", {})
        handoffs = state.get("handoffs", [])
        try:
            running = state.get("run-lock") is not None
        except Exception:  # noqa: BLE001
            running = False
        return {
            "enabled": _truth(config, "enabled", True),
            "dashboard_widget_enabled": _truth(config, "dashboard_widget_enabled", True),
            "dry_run": _truth(config, "dry_run", True),
            "trigger_cc_organize": _truth(config, "trigger_cc_organize", True),
            "storage_id": str(config.get("storage_id") or STORE_DEFAULT),
            "inbox_id": str(config.get("inbox_id") or INBOX_DEFAULT),
            "other_id": str(config.get("other_id") or OTHER_DEFAULT),
            "extras_id": str(config.get("extras_id") or EXTRAS_DEFAULT),
            "cleanup_wait_hours": _int_between(config.get("cleanup_wait_hours", 1), 1, 1, 48),
            "notification_enabled": _truth(config, "notification_enabled", False),
            "ai_enabled": _truth(config, "ai_enabled", False),
            "ai_provider": str(config.get("ai_provider") or "custom"),
            "ai_model": str(config.get("ai_model") or ""),
            "ai_api_base": _ai_key_base_url(config),
            "ai_search_enabled": _truth(config, "ai_search_enabled", False),
            "ai_search_api_base": str(config.get("ai_search_api_base") or ""),
            "cron": cron,
            "cron_valid": cron_ok,
            "next_run": next_at,
            "poll_cron": cron,
            "poll_seconds": _cron_interval_seconds(cron),
            "last_run": last_run,
            "history": history[:HISTORY_LIMIT],
            "totals": totals,
            "days": days,
            "pending": {"scan": pending.get("scan")} if isinstance(pending, dict) and pending.get("scan") else {},
            "pending_count": 0,
            "running": running,
            "handoffs": handoffs if isinstance(handoffs, list) else [],
            "server_time": MediaGuardPlugin._now_local(tz_name).strftime("%Y-%m-%d %H:%M:%S"),
        }

    async def _folder_path(self, client: Any, folder: str) -> list[tuple[str, str]]:
        """只取目录首页路径用于身份校验，避免为大目录完整分页。"""
        await asyncio.sleep(0.2)
        page = await client.list_page(folder, cursor=None, limit=1)
        if str(page.parent_id) != str(folder):
            raise RuntimeError("目录身份校验失败")
        return [(str(getattr(item, "file_id", "")), str(getattr(item, "name", ""))) for item in (getattr(page, "path", None) or ())]

    @staticmethod
    async def _execute_move(client: Any, row: dict[str, Any], destination: str, target_name: str) -> None:
        if target_name != row["name"]:
            await client.rename(str(row["id"]), target_name)
        await client.move(str(row["id"]), destination)

    async def _verify_moves(self, client: Any, checks: list[dict[str, Any]], dest_cache: dict[str, dict[str, list[Any]]]) -> dict[str, str]:
        """整批移动完成后统一回读目标目录；仅缺失项追加一次确认。"""
        errors: dict[str, str] = {}
        if not checks:
            return errors
        by_dest: dict[str, list[dict[str, Any]]] = {}
        for check in checks:
            by_dest.setdefault(str(check["destination"]), []).append(check)

        def present(rows: dict[str, list[Any]], check: dict[str, Any]) -> bool:
            return str(check["row"]["id"]) in rows or any(
                str(entry[0]).casefold() == str(check["target_name"]).casefold() for entry in rows.values()
            )

        await asyncio.sleep(0.8)
        for destination, group in by_dest.items():
            rows, _ = await _listing(client, destination)
            dest_cache[destination] = rows
            missing = [check for check in group if not present(rows, check)]
            if missing:
                await asyncio.sleep(0.8)
                rows, _ = await _listing(client, destination)
                dest_cache[destination] = rows
                errors.update({str(check["row"]["id"]): "交接回读失败" for check in missing if not present(rows, check)})
        return errors

    async def _delete_many_checked(self, client: Any, rows: list[dict[str, Any]], *, deadline: float) -> tuple[dict[str, str | None], bool]:
        """按源目录分组批量删除并统一回读；批量接口异常时回退逐个删除。"""
        results: dict[str, str | None] = {}
        by_parent: dict[str, list[dict[str, Any]]] = {}
        for row in rows:
            by_parent.setdefault(str(row["parent"]), []).append(row)
        budget_stopped = False
        stop = False
        delete_many = getattr(client, "delete_many", None)
        for parent, group in by_parent.items():
            for start in range(0, len(group), 50):
                chunk = group[start:start + 50]
                if stop or time.monotonic() > deadline:
                    budget_stopped = True
                    stop = True
                    break
                direct_errors: dict[str, str] = {}
                try:
                    if callable(delete_many):
                        await delete_many([str(row["id"]) for row in chunk])
                    else:
                        raise RuntimeError("批量删除接口不可用")
                except Exception as batch_exc:  # noqa: BLE001
                    context_message = re.sub(r"\s+", " ", str(batch_exc) or "批量删除失败")[:80]
                    for row in chunk:
                        try:
                            await client.delete(str(row["id"]))
                        except Exception as exc:  # noqa: BLE001
                            direct_errors[str(row["id"])] = re.sub(r"\s+", " ", str(exc) or context_message)[:120]
                await asyncio.sleep(0.6)
                try:
                    source_after, _ = await _listing(client, parent)
                    for row in chunk:
                        rid = str(row["id"])
                        results[rid] = None if rid not in source_after else (direct_errors.get(rid) or "删除回读失败")
                except Exception as exc:  # noqa: BLE001
                    message = "删除回读失败：" + re.sub(r"\s+", " ", str(exc) or "")[:80]
                    for row in chunk:
                        rid = str(row["id"])
                        results[rid] = direct_errors.get(rid) or message
            if stop:
                break
        return results, budget_stopped

    @staticmethod
    def _ai_timeout(deadline: float | None, cap: float) -> float:
        if deadline is None:
            return cap
        return max(5.0, min(cap, deadline - time.monotonic() - 3))

    @staticmethod
    def _cache_put(cache: dict[str, Any], key: str, decision: dict[str, Any]) -> None:
        # 移到末尾，使按插入顺序淘汰时近似 LRU
        cache.pop(key, None)
        cache[key] = decision

    async def _ai_decide(self, context: PluginContext, config: dict[str, Any], state: Any, files: list[dict[str, Any]], *, deadline: float | None = None) -> dict[str, Any]:
        """对规则无法处理的文件请求 AI 判定；命中终态缓存不重复请求。decisions 映射 id→判定。"""
        search_enabled = _truth(config, "ai_search_enabled", False)
        summary: dict[str, Any] = {
            "enabled": True, "used": False, "changed": 0, "checked": 0, "failed_total": 0,
            "error": "", "decisions": {},
            "search": {"enabled": search_enabled, "used": False, "count": 0, "error": ""},
        }
        model = str(config.get("ai_model") or "").strip()
        api_key = _ai_key_api_key(config)
        base_url = _ai_key_base_url(config)
        provider = str(config.get("ai_provider") or "custom").strip().casefold()
        if not model or (not api_key and provider != "ollama") or not _ai_endpoint(base_url):
            summary["error"] = "AI 增强未配置完整（模型名称 / API 地址 / API Key，Ollama 本地模型可不填 Key）"
            return summary
        cache = state.get("ai_cache", {}) if state is not None else {}
        if not isinstance(cache, dict):
            cache = {}
        decisions, pending = _ai_screen(files, cache, search_enabled=search_enabled)
        for d in decisions:
            summary["decisions"][d["id"]] = d["decision"]
        summary["failed_total"] = len(decisions) + len(pending)
        prompt = AI_DEFAULT_PROMPT
        for start in range(0, len(pending), AI_BATCH_SIZE):
            if deadline is not None and time.monotonic() > deadline - 18:
                # 剩余预算不足以完成一轮 AI 调用，留到下轮，避免宿主 70 秒强杀
                break
            chunk = pending[start:start + AI_BATCH_SIZE]
            for row in chunk:
                key = rule_action_key(row["name"], row["rule_action"])
                old = cache.get(key)
                if not (isinstance(old, dict) and not str(old.get("state") or "").strip()):
                    self._cache_put(cache, key, {"action": row["rule_action"], "target_name": row["rule_target"], "reason": "等待 AI 识别", "state": "waiting"})
            if state is not None:
                state.set("ai_cache", cache)
            try:
                raw = await asyncio.to_thread(_ai_call_sync, base_url, api_key, model, [
                    {"role": "system", "content": prompt},
                    {"role": "user", "content": "待判断文件（JSON 数组）：\n" + json.dumps(chunk, ensure_ascii=False)},
                ], self._ai_timeout(deadline, 40))
                payload = _ai_json_object(raw)
                items = payload.get("items")
                if not isinstance(items, list):
                    raise ValueError("AI 返回缺少 items 数组")
                summary["used"] = True
                # 只把非 skip 结论直接写入终态缓存；skip 先进入搜索阶段，避免缓存与本轮结论不一致
                non_skip = self._apply_ai_items(items, chunk, cache)
                summary["decisions"].update(non_skip)
                skip_map = self._ai_skip_map(items, chunk)
                need_more = [row for row in chunk if row["id"] not in non_skip and row["id"] in skip_map]
                if need_more and search_enabled:
                    await self._ai_search_and_retry(context, config, cache, need_more, prompt, summary, deadline=deadline)
                # 未开启联网搜索时，首轮 skip 直接作为终态缓存；开启搜索但本轮未完成搜索重判的保持待重试
                if not search_enabled:
                    for row in need_more:
                        rid = row["id"]
                        if rid in summary["decisions"]:
                            continue
                        reason = str(skip_map[rid].get("reason") or "").strip()[:80] or "AI 建议暂不处理"
                        decision = {"action": "skip", "target_name": "", "reason": reason}
                        self._cache_put(cache, rule_action_key(row["name"], row["rule_action"]), decision)
                        summary["decisions"][rid] = decision
                while len(cache) > AI_CACHE_LIMIT:
                    cache.pop(next(iter(cache)))
                if state is not None:
                    state.set("ai_cache", cache)
            except Exception as exc:  # noqa: BLE001
                summary["error"] = re.sub(r"\s+", " ", str(exc) or "AI 调用失败")[:220]
                context.logger.warning("AI 识别增强失败（%d 项待重试）：%s", len(chunk), summary["error"])
        summary["checked"] = len(summary["decisions"])
        if state is not None:
            state.set("ai_cache", cache)
        return summary

    def _ai_skip_map(self, items: list[Any], pending: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
        """第一轮被 AI 判为 skip 的条目（不混入未返回或 action 非法的条目）。"""
        wanted = {row["id"] for row in pending}
        out: dict[str, dict[str, Any]] = {}
        for entry in items:
            if not isinstance(entry, dict):
                continue
            rid = str(entry.get("id") or "")
            if rid not in wanted:
                continue
            action = AI_ACTION_FALLBACK.get(str(entry.get("action") or "").strip().casefold())
            if action == "skip":
                out[rid] = entry
        return out

    def _apply_ai_items(self, items: list[Any], pending: list[dict[str, Any]], cache: dict[str, Any], *, extra: dict[str, Any] | None = None) -> dict[str, dict[str, Any]]:
        answer: dict[str, dict[str, Any]] = {}
        wanted = {row["id"] for row in pending}
        by_id = {row["id"]: row for row in pending}
        for entry in items:
            if not isinstance(entry, dict):
                continue
            rid = str(entry.get("id") or "")
            if rid not in wanted:
                continue
            action = AI_ACTION_FALLBACK.get(str(entry.get("action") or "").strip().casefold())
            if not action or action == "skip":
                continue
            row = by_id[rid]
            decision = {"action": action, "target_name": str(entry.get("target_name") or "").strip()[:200], "reason": str(entry.get("reason") or "")[:80], **(extra or {})}
            self._cache_put(cache, rule_action_key(row["name"], row["rule_action"]), decision)
            answer[rid] = decision
        return answer

    async def _ai_search_and_retry(self, context: PluginContext, config: dict[str, Any], cache: dict[str, Any], unresolved: list[dict[str, Any]], prompt: str, summary: dict[str, Any], *, deadline: float | None = None) -> None:
        """AI 首轮跳过的文件：按每批 5 个并发搜索后交 AI 重判；重判仍 skip 才写入终态 skip 缓存。"""
        endpoint = str(config.get("ai_search_api_base") or "").strip()
        search_key = str(config.get("ai_search_api_key") or "").strip()
        info = summary.setdefault("search", {"enabled": True, "used": False, "count": 0, "error": ""})
        mode = str(config.get("ai_search_mode") or "builtin").strip().casefold()
        use_builtin = mode != "api" or not endpoint

        async def _one_search(row: dict[str, Any]) -> tuple[dict[str, Any], str, str, str]:
            query = _ai_search_query(row)
            try:
                if use_builtin:
                    call = asyncio.to_thread(_ai_search_builtin_sync, query, 6)
                else:
                    call = asyncio.to_thread(self._search_with_fallback, endpoint, search_key, query, 8)
                snippet = await asyncio.wait_for(call, timeout=20)
                return row, query, str(snippet or "").strip()[:900], ""
            except Exception as exc:  # noqa: BLE001
                return row, query, "", re.sub(r"\s+", " ", str(exc) or "搜索失败")[:160]

        for start in range(0, len(unresolved), AI_SEARCH_BATCH_SIZE):
            if deadline is not None and time.monotonic() > deadline - 25:
                # 剩余时间不够搜索+重判，保持 waiting 下轮再试（不写终态缓存）
                break
            batch = unresolved[start:start + AI_SEARCH_BATCH_SIZE]
            results = await asyncio.gather(*(_one_search(row) for row in batch))
            enriched: list[dict[str, Any]] = []
            queries: dict[str, str] = {}
            searched_ok: list[dict[str, Any]] = []
            for row, query, snippet, err in results:
                if err:
                    info["error"] = err
                if snippet and not err:
                    info["count"] += 1
                    enriched.append({**row, "search_query": query, "search_result": snippet})
                    queries[row["id"]] = query
                    searched_ok.append(row)
            if not searched_ok:
                continue
            remaining = (deadline - time.monotonic()) if deadline is not None else 60.0
            if remaining < 10:
                break
            info["used"] = True
            base_prompt = prompt + "\n若给出了联网搜索结果，请结合搜索结果判断；仍无法确定的可返回 skip。"
            try:
                raw = await asyncio.to_thread(_ai_call_sync, _ai_key_base_url(config), _ai_key_api_key(config), str(config.get("ai_model") or "").strip(), [
                    {"role": "system", "content": base_prompt},
                    {"role": "user", "content": "以下文件的初步判断不确定，已附带联网搜索结果，请重新判断（JSON 数组）：\n" + json.dumps(enriched, ensure_ascii=False)},
                ], self._ai_timeout(deadline, 30))
                payload = _ai_json_object(raw)
                items = payload.get("items")
                if not isinstance(items, list):
                    raise ValueError("AI 返回缺少 items 数组")
                by_row_id = {r["id"]: r for r in searched_ok}
                non_skip = self._apply_ai_items(items, searched_ok, cache, extra={"search": True})
                for rid, decision in non_skip.items():
                    row = by_row_id[rid]
                    decision["query"] = queries.get(rid, "")[:80]
                    self._cache_put(cache, rule_action_key(row["name"], row["rule_action"]), decision)
                    summary["decisions"][rid] = decision
                retry_skips = self._ai_skip_map(items, searched_ok)
            except Exception as exc:  # noqa: BLE001
                info["error"] = re.sub(r"\s+", " ", str(exc) or "搜索后判定失败")[:160]
                context.logger.warning("AI 联网搜索后判定失败：%s", info["error"])
                continue
            # 搜索重判明确给出 skip 的写入终态缓存（不带 state，下轮不再重复搜索）；漏答或异常则保留 waiting 待重试
            for row in searched_ok:
                rid = row["id"]
                if rid in non_skip or rid not in retry_skips:
                    continue
                reason = str(retry_skips[rid].get("reason") or "").strip()[:80] or "联网搜索后仍无法判断，保持不动"
                decision = {"action": "skip", "target_name": "", "reason": reason, "search": True, "query": queries.get(rid, "")[:80]}
                self._cache_put(cache, rule_action_key(row["name"], row["rule_action"]), decision)
                summary["decisions"][rid] = decision
            context.logger.info("AI 识别增强：本轮累计联网搜索 %d 项", info["count"])

    @staticmethod
    def _search_with_fallback(endpoint: str, search_key: str, query: str, timeout: int) -> str:
        try:
            return _ai_search_call_sync(endpoint, search_key, query, timeout)
        except Exception:
            return _ai_search_builtin_sync(query, 6)

    async def _cleanup_empty_dirs(self, client: Any, dirs: list[dict[str, Any]], *, apply: bool, remaining_files: list[dict[str, Any]] | None = None) -> dict[str, Any]:
        if not dirs:
            return {"eligible": True, "deleted": 0, "reason": "暂存目录已为空"}
        if not apply:
            return {"eligible": True, "deleted": 0, "reason": "预演，不删除空目录", "would_delete": len(dirs)}
        children: dict[str, list[dict[str, Any]]] = {}
        by_id: dict[str, dict[str, Any]] = {}
        remaining_by_parent: dict[str, int] = {}
        for row in dirs:
            by_id[str(row["id"])] = row
            children.setdefault(str(row.get("parent") or ""), []).append(row)
        for row in (remaining_files or []):
            parent = str(row.get("parent") or "")
            remaining_by_parent[parent] = remaining_by_parent.get(parent, 0) + 1

        deleted = 0
        kept = 0

        async def remove_tree(row: dict[str, Any]) -> bool:
            nonlocal deleted, kept
            did = str(row["id"])
            kids = children.get(did, [])
            kid_results = [await remove_tree(kid) for kid in kids]
            if any(not ok for ok in kid_results) or remaining_by_parent.get(did, 0):
                kept += 1
                return False
            try:
                # 末端空目录仍需回读确认；子目录均成功删除且无残留文件的父目录直接清理。
                if not kids:
                    current, _ = await _listing(client, did)
                    if current:
                        kept += 1
                        return False
                await client.delete(did)
                deleted += 1
                return True
            except Exception:  # noqa: BLE001
                kept += 1
                return False

        roots = [row for row in dirs if str(row.get("parent") or "") not in by_id]
        for row in roots:
            await remove_tree(row)
        return {"eligible": kept == 0, "deleted": deleted, "reason": "已清理暂存空目录" if kept == 0 else "仍有目录未清空", "kept": kept}

    async def _handoffs_still_in_inbox(self, client: Any, inbox: str, handoffs: list[dict[str, Any]], cached: dict[str, list[Any]] | None = None) -> bool:
        """首次优先复用本轮目录结果，再保留一次延时确认。"""
        if not handoffs:
            return False
        for attempt in range(2):
            if attempt == 0 and cached is not None:
                current_inbox = cached
            else:
                current_inbox, _ = await _listing(client, inbox)
            names = {str(value[0]).casefold() for value in current_inbox.values()}
            if any(str(item.get("id")) in current_inbox or str(item.get("name", "")).casefold() in names for item in handoffs):
                return True
            if attempt == 0:
                await asyncio.sleep(1.5)
        return False

    async def _dest_listing(self, client: Any, folder_id: str, cache: dict[str, dict[str, list[Any]]]) -> dict[str, list[Any]]:
        if folder_id not in cache:
            items, _ = await _listing(client, folder_id)
            cache[folder_id] = items
        return cache[folder_id]

    @staticmethod
    async def _trigger_cc_organizer(context: Any, storage_id: str) -> dict[str, str]:
        """通过官方 OrganizerGateway 手动运行一次 CC 网盘整理；已在排队/运行时视为已受理。"""
        try:
            organizer = getattr(context, "organizer", None)
            if organizer is None or not hasattr(organizer, "run"):
                return {"status": "unsupported", "message": "当前宿主不支持插件触发网盘整理"}
            res = await organizer.run(f"organizer:cloud:{storage_id}")
            message = str((res or {}).get("message") or "已加入 CC 网盘整理队列")
            return {"status": "queued", "message": message}
        except Exception as exc:  # noqa: BLE001
            msg = re.sub(r"\s+", " ", str(exc) or type(exc).__name__).strip()[:160]
            if "等待中" in msg or "执行中" in msg or "暂不可手动触发" in msg:
                return {"status": "running", "message": msg}
            return {"status": "failed", "message": msg}

    async def _guard(self, context: PluginContext, *, apply: bool, time_budget: float = SCHEDULED_RUN_BUDGET_SECONDS) -> dict[str, Any]:
        state = context.state.scoped(NAMESPACE)
        lock = None
        try:
            try:
                lock = state.set("run-lock", {"started": int(time.time())}, expected_version=0, ttl_seconds=1800)
            except Exception:
                return {"status": "skipped", "reason": "already_running"}
            config = _config(context)
            storage_id = _id(config, "storage_id", STORE_DEFAULT)
            inbox = _id(config, "inbox_id", INBOX_DEFAULT)
            other = _id(config, "other_id", OTHER_DEFAULT)
            extras = _id(config, "extras_id", EXTRAS_DEFAULT)
            cleanup_hours = _int_between(config.get("cleanup_wait_hours", 1), 1, 1, 48)
            cleanup_wait = cleanup_hours * 3600
            deadline = time.monotonic() + max(10.0, float(time_budget or SCHEDULED_RUN_BUDGET_SECONDS))
            ai_enabled = _truth(config, "ai_enabled", False)
            from app.integration.p115_provider_adapter import P115ProviderAdapter
            config_service = getattr(context.storage, "config_service", None)
            if config_service is None:
                raise RuntimeError("无法取得 CC 存储配置")
            client = P115ProviderAdapter(config_service, storage_id)
            client._cmg_storage_id = storage_id
            try:
                # 仅在转存目录检测到新文件后启动静默窗口；无转存时直接退出，不建立目录树。
                now = int(time.time())
                transfer_probe, other_path = await _listing(client, other)
                last_transfer = int(state.get("last_transfer_at", 0) or 0)
                known_transfer = state.get("transfer_signature", {})
                signature = {str(fid): row for fid, row in transfer_probe.items()}
                # 不再按整批 processed_transfer_signature 跳过：只要暂存目录还有文件就允许继续处理，
                # 避免历史上因预演或稳定等待未移动文件却把整批标记为已处理而永久漏掉。
                if signature != (known_transfer if isinstance(known_transfer, dict) else {}):
                    state.set("transfer_signature", signature)
                    last_transfer = now
                    state.set("last_transfer_at", last_transfer)
                if not transfer_probe:
                    return {"status": "success", "reason": "转存目录为空，不建立目录树", "scanned": 0, "applied": 0, "archived": 0, "deleted_ads": 0, "failed": 0}
                # 90 秒静默窗口：若剩余时间可在一轮内安全完成，则直接等待静默结束后立即处理，不再等下一次调度。
                while True:
                    now = int(time.time())
                    remaining_quiet = TRANSFER_QUIET_SECONDS - (now - last_transfer)
                    if remaining_quiet <= 0:
                        break
                    budget_left = deadline - time.monotonic()
                    if remaining_quiet > QUIET_INLINE_WAIT_MAX or budget_left < remaining_quiet + 20:
                        return {"status": "success", "reason": f"转存仍在静默等待窗口内（剩余约 {remaining_quiet} 秒）", "scanned": 0, "applied": 0, "archived": 0, "deleted_ads": 0, "failed": 0, "quiet_waiting": True}
                    await asyncio.sleep(min(10, remaining_quiet))
                    probe_rows, _ = await _listing(client, other)
                    sig_now = {str(fid): row for fid, row in probe_rows.items()}
                    now = int(time.time())
                    if sig_now != (state.get("transfer_signature") if isinstance(state.get("transfer_signature"), dict) else {}):
                        transfer_probe = probe_rows
                        signature = sig_now
                        state.set("transfer_signature", sig_now)
                        last_transfer = now
                        state.set("last_transfer_at", last_transfer)
                    if not transfer_probe:
                        return {"status": "success", "reason": "静默期间转存目录已清空，不建立目录树", "scanned": 0, "applied": 0, "archived": 0, "deleted_ads": 0, "failed": 0}
                now = int(time.time())
                handoffs = state.get("handoffs", [])
                moved_handoffs = [item for item in handoffs if isinstance(item, dict)] if isinstance(handoffs, list) else []
                pending: dict[str, Any] = {}
                ai_summary: dict[str, Any] = {
                    "enabled": ai_enabled, "used": False, "changed": 0, "checked": 0, "failed_total": 0, "error": "",
                    "search": {"enabled": _truth(config, "ai_search_enabled", False), "used": False, "count": 0, "error": ""},
                }
                other_rows = transfer_probe
                if (other, "CC 转存-其他文件") not in other_path and (other, "CC转存-其他文件") not in other_path:
                    raise RuntimeError("CC 转存-其他文件目录身份已变化，已停止处理")
                identity_key = f"{storage_id}:{inbox}:{other}:{extras}"
                verified_identity = state.get("dir_identity", {})
                if not (isinstance(verified_identity, dict) and verified_identity.get("key") == identity_key):
                    inbox_path = await self._folder_path(client, inbox)
                    extras_path = await self._folder_path(client, extras)
                    if (inbox, "CC转存") not in inbox_path and (inbox, "CC 转存") not in inbox_path:
                        raise RuntimeError("CC 转存目录身份已变化，已停止处理")
                    if not extras_path:
                        raise RuntimeError("番外归档目录身份已变化，已停止处理")
                    state.set("dir_identity", {"key": identity_key})
                files, dirs = await _walk(client, other, root=other, initial_rows=other_rows)
                files_by_id = {str(row["id"]): row for row in files}
                stored_handled = state.get("handled_items", {})
                if not isinstance(stored_handled, dict):
                    stored_handled = {}
                # 仅对「已明确决定保持不动或已确认同名冲突」且签名未变的单个文件去重；未真正处理过的不在此列。
                handled: dict[str, Any] = {
                    fid: sig for fid, sig in stored_handled.items()
                    if fid in files_by_id and sig == _signature(files_by_id[fid])
                }
                pending_files = [row for row in files if str(row["id"]) not in handled]
                videos = [row for row in files if _is_video_name(str(row["name"]))]
                ad_videos = [row for row in videos if _is_ad(str(row["name"]))]
                main_videos = [row for row in videos if not _is_ad(str(row["name"]))]
                archive_files = [row for row in files if not _is_video_name(str(row["name"]))]
                ai_decisions: dict[str, dict[str, Any]] = {}
                if ai_enabled and pending_files:
                    ai_summary = await self._ai_decide(context, config, state, pending_files, deadline=deadline)
                    ai_decisions = ai_summary.pop("decisions", {})

                # 第一阶段：为全部文件建立候选（静默窗口已满即视为可处理，不再额外计时）
                pairs: list[tuple[dict[str, Any], dict[str, Any], str]] = []
                candidates: list[dict[str, Any]] = []
                for row in files:
                    name = str(row["name"])
                    size = int(row["size"] or 0)
                    key = f"item:{row['id']}"
                    if str(row["id"]) in handled:
                        item = {
                            "id": row["id"], "name": name, "target_name": name, "parent": row["parent"],
                            "kind": "video" if _is_video_name(name) else "attachment",
                            "action": "skip", "ready": False, "rename": False, "reason": "已按既有结论处理", "handled_done": True,
                        }
                        candidates.append(item)
                        pairs.append((row, item, key))
                        continue
                    rule = _classify_rule(name, size)
                    failed_reason = rule["failed_reason"]
                    key = f"item:{row['id']}"
                    ready = size > 0
                    item = {
                        "id": row["id"],
                        "name": name,
                        "target_name": rule["rule_target"],
                        "parent": row["parent"],
                        "kind": "video" if rule["is_video"] else "attachment",
                        "action": rule["rule_action"],
                        "ready": ready,
                        "rename": rule["rule_target"] != name,
                        "reason": ("广告删除" if rule["ad"] else rule["rename_reason"]) if not (ai_enabled and failed_reason) else failed_reason,
                    }
                    if failed_reason:
                        item["rule_failed"] = failed_reason
                    decision = ai_decisions.get(str(row["id"]))
                    if decision:
                        item["ai_reviewed"] = True
                        if _apply_ai_decision(item, decision):
                            ai_summary["changed"] = int(ai_summary.get("changed", 0)) + 1
                    elif failed_reason and ai_enabled and size > 0:
                        # 仅 AI 开启时拦截规则失败文件等待 AI；AI 关闭时按规则兜底处理
                        item["ai_pending"] = True
                        item["ready"] = False
                    candidates.append(item)
                    pairs.append((row, item, key))

                # 第二阶段：执行或预演
                remaining_ids = {str(row["id"]) for row in files}
                dest_cache: dict[str, dict[str, list[Any]]] = {}
                moves: list[dict[str, Any]] = []
                moves_total = 0
                move_counts = {"handoff": 0, "archive": 0, "delete_ad": 0, "conflict": 0, "failed": 0, "would": 0, "skip": 0, "ai_fallback": 0, "ai_pending": 0}
                budget_stopped = False

                def record_move(entry: dict[str, Any], item: dict[str, Any]) -> None:
                    nonlocal moves_total
                    if item.get("id"):
                        entry.setdefault("id", str(item["id"]))
                    moves_total += 1
                    if item.get("ai_reviewed") and (item.get("ai") or {}).get("reason"):
                        entry["ai"] = item["ai"]["reason"]
                    if item.get("ai_reviewed") and (item.get("ai") or {}).get("search"):
                        entry["search"] = True
                        entry["query"] = item["ai"].get("query", "")
                    if len(moves) < HISTORY_MOVES:
                        moves.append(entry)

                removed_ids: set[str] = set()
                move_checks: list[dict[str, Any]] = []
                delete_results: dict[str, str | None] = {}
                if apply:
                    delete_ready = [
                        row for row, item, _ in pairs
                        if item.get("ready") and not item.get("ai_pending") and item.get("action") == "delete_ad"
                    ]
                    if delete_ready:
                        delete_results, delete_budget_stopped = await self._delete_many_checked(client, delete_ready, deadline=deadline)
                        budget_stopped = budget_stopped or delete_budget_stopped

                for row, item, key in pairs:
                    rid = str(row["id"])
                    name = item["name"]
                    action = str(item.get("action") or "handoff")
                    target_name = str(item.get("target_name") or name)
                    if item.get("handled_done"):
                        continue
                    if action == "skip":
                        if apply:
                            handled[rid] = _signature(row)
                        remaining_ids.discard(rid)
                        pending.pop(key, None)
                        move_counts["skip"] += 1
                        # 仅新产生的跳过结论写一次明细，避免缓存命中时每轮重复刷屏
                        if not (item.get("ai") or {}).get("cached"):
                            record_move({"action": "skip", "status": "ok", "from": name, "to": "保持不动", "source": item.get("reason", "")}, item)
                        continue
                    if item.get("ai_pending"):
                        move_counts["ai_pending"] += 1
                        continue
                    if not item.get("ready"):
                        continue
                    if not apply:
                        move_counts["would"] += 1
                        if item.get("ai_reviewed") and item.get("rule_failed"):
                            move_counts["ai_fallback"] += 1
                        remaining_ids.discard(rid)
                        record_move({"action": action, "status": "would", "from": name, "to": target_name}, item)
                        continue
                    if action == "delete_ad":
                        if rid not in delete_results:
                            continue
                        error = delete_results[rid]
                        if error:
                            item["status"] = "failed"
                            item["error"] = error[:240]
                            move_counts["failed"] += 1
                            record_move({"action": action, "status": "failed", "from": name, "to": target_name, "source": error[:120]}, item)
                        else:
                            item["status"] = "deleted_ad"
                            move_counts["delete_ad"] += 1
                            record_move({"action": "delete_ad", "status": "ok", "from": name, "to": "已删除"}, item)
                            removed_ids.add(rid)
                            remaining_ids.discard(rid)
                            pending.pop(key, None)
                            if item.get("ai_reviewed") and item.get("rule_failed"):
                                move_counts["ai_fallback"] += 1
                        continue
                    if time.monotonic() > deadline:
                        budget_stopped = True
                        break
                    try:
                        if action == "archive":
                            dest = await self._dest_listing(client, extras, dest_cache)
                            target_name = _unique_name(name, dest, str(row["id"]))
                            item["target_name"] = target_name
                            await self._execute_move(client, row, extras, target_name)
                            dest[str(row["id"])] = [target_name, row.get("size", 0), False, row.get("checksum", "")]
                            move_checks.append({"row": row, "item": item, "key": key, "destination": extras, "target_name": target_name, "action": "archive", "status": "archived"})
                        else:
                            dest = await self._dest_listing(client, inbox, dest_cache)
                            if any(str(entry[0]).casefold() == target_name.casefold() for entry in dest.values()):
                                item["status"] = "conflict"
                                move_counts["conflict"] += 1
                                record_move({"action": "handoff", "status": "conflict", "from": name, "to": target_name, "source": "CC 转存已有同名目标"}, item)
                                handled[rid] = _signature(row)
                                continue
                            await self._execute_move(client, row, inbox, target_name)
                            dest[str(row["id"])] = [target_name, row.get("size", 0), False, row.get("checksum", "")]
                            move_checks.append({"row": row, "item": item, "key": key, "destination": inbox, "target_name": target_name, "action": "handoff", "status": "applied"})
                    except Exception as exc:
                        item["status"] = "failed"
                        item["error"] = str(exc)[:240]
                        move_counts["failed"] += 1
                        record_move({"action": action, "status": "failed", "from": name, "to": target_name, "source": str(exc)[:120]}, item)

                if move_checks:
                    try:
                        verify_errors = await self._verify_moves(client, move_checks, dest_cache)
                    except Exception as exc:  # noqa: BLE001
                        verify_errors = {str(check["row"]["id"]): "交接回读失败：" + str(exc)[:80] for check in move_checks}
                    for check in move_checks:
                        row, item, key = check["row"], check["item"], check["key"]
                        rid, action, target_name = str(row["id"]), check["action"], check["target_name"]
                        error = verify_errors.get(rid)
                        if error:
                            item["status"] = "failed"
                            item["error"] = error[:240]
                            move_counts["failed"] += 1
                            record_move({"action": action, "status": "failed", "from": item["name"], "to": target_name, "source": error[:120]}, item)
                            continue
                        item["status"] = check["status"]
                        move_counts["handoff" if action == "handoff" else "archive"] += 1
                        record_move({"action": action, "status": "ok", "from": item["name"], "to": target_name}, item)
                        if action == "handoff":
                            moved_handoffs.append({"id": row["id"], "name": target_name, "moved_at": now})
                        if item.get("ai_reviewed") and item.get("rule_failed"):
                            move_counts["ai_fallback"] += 1
                        removed_ids.add(rid)
                        remaining_ids.discard(rid)
                        pending.pop(key, None)

                cleanup = {"eligible": False, "deleted": 0, "reason": "仍有文件未完成处理"}
                if budget_stopped:
                    cleanup = {"eligible": False, "deleted": 0, "reason": "本轮达到执行时限，剩余文件下轮继续"}
                elif not remaining_ids:
                    try:
                        if moved_handoffs and any(now - int(item.get("moved_at", now) or now) < cleanup_wait for item in moved_handoffs):
                            cleanup = {"eligible": False, "deleted": 0, "reason": "交接仍在等待 CC 整理"}
                        elif await self._handoffs_still_in_inbox(client, inbox, moved_handoffs, dest_cache.get(inbox)):
                            cleanup = {"eligible": False, "deleted": 0, "reason": "仍有视频留在 CC 转存"}
                        else:
                            remaining_files = [row for row in files if str(row["id"]) not in removed_ids]
                            cleanup = await self._cleanup_empty_dirs(client, dirs, apply=apply, remaining_files=remaining_files)
                        if apply and cleanup.get("eligible"):
                            moved_handoffs = []
                    except Exception as exc:  # noqa: BLE001
                        cleanup = {"eligible": False, "deleted": 0, "reason": "空目录检查失败：" + str(exc)[:80]}
            finally:
                await client.aclose()
            cleanup_moves = []
            if cleanup.get("deleted"):
                cleanup_moves.append({"action": "cleanup", "status": "ok", "from": "暂存空目录", "to": "已删除 " + str(cleanup.get("deleted")) + " 个目录"})
            archived = sum(1 for item in candidates if item.get("status") == "archived")
            deleted_ads = sum(1 for item in candidates if item.get("status") == "deleted_ad")
            applied = sum(1 for item in candidates if item.get("status") == "applied")
            failed = sum(1 for item in candidates if item.get("status") in {"failed", "conflict"})
            action_summary = {key: sum(1 for item in candidates if item.get("action") == key) for key in ("handoff", "archive", "delete_ad")}
            ai_public = {
                "enabled": bool(ai_summary.get("enabled")),
                "used": bool(ai_summary.get("used")),
                "checked": int(ai_summary.get("checked") or 0),
                "changed": int(ai_summary.get("changed") or 0),
                "failed_total": int(ai_summary.get("failed_total") or 0),
                "skipped": int(move_counts["skip"]),
                "pending": int(move_counts["ai_pending"]),
                "handled": int(move_counts["ai_fallback"]),
                "error": ai_summary.get("error") or "",
                "search": dict(ai_summary.get("search") or {}),
            }
            cc_organize = {"status": "not_needed", "message": ""}
            if apply and applied > 0 and _truth(config, "trigger_cc_organize", True):
                cc_organize = await self._trigger_cc_organizer(context, storage_id)
            result = {
                "status": "success" if failed == 0 else "partial",
                "cc_organize": cc_organize,
                "apply": bool(apply),
                "dry_run": _truth(config, "dry_run", True),
                "scanned": len(files),
                "videos": len(videos),
                "main_videos": len(main_videos),
                "ad_videos": len(ad_videos),
                "attachments": len(archive_files),
                "candidates": candidates[:20],
                "candidate_count": len(candidates),
                "candidate_truncated": len(candidates) > 20,
                "action_summary": action_summary,
                "ready_count": sum(1 for item in candidates if item.get("ready")),
                "applied": applied,
                "archived": archived,
                "deleted_ads": deleted_ads,
                "failed": failed,
                "cleanup": cleanup,
                "budget_stopped": budget_stopped,
                "pending_count": sum(1 for k in pending if k != "scan"),
                "ai": ai_public,
            }
            state.set("pending", {})
            if apply:
                clean_handled = {rid: sig for rid, sig in handled.items() if rid in files_by_id and rid not in removed_ids}
                state.set("handled_items", clean_handled)
            state.set("handoffs", moved_handoffs)
            history = state.get("history", [])
            if not isinstance(history, list):
                history = []
            # 清掉 0.3 之前的旧记录（当时页面展示过废弃的 unrecognized 桶）
            history = [item for item in history if not (isinstance(item, dict) and "unrecognized" in item)]
            record = {
                "time": MediaGuardPlugin._now_local(_cron_timezone(state)).strftime("%Y-%m-%d %H:%M:%S"),
                "cc_organize": cc_organize,
                "apply": bool(apply),
                "scanned": len(files),
                "videos": len(videos),
                "main_videos": len(main_videos),
                "ad_videos": len(ad_videos),
                "attachments": len(archive_files),
                "applied": applied,
                "archived": archived,
                "deleted_ads": deleted_ads,
                "failed": failed,
                "deleted_dirs": int(cleanup.get("deleted", 0)),
                "moves": moves[:HISTORY_MOVES],
                "move_counts": dict(move_counts, cleanup=len(cleanup_moves)),
                "cleanup_moves": cleanup_moves,
                "cleanup_reason": cleanup.get("reason", ""),
                "budget_stopped": budget_stopped,
                "truncated": moves_total > len(moves),
                "hidden_moves": max(0, moves_total - len(moves)),
                "ai": ai_public,
            }
            state.set("last_run", record)
            merged_history = [record]
            for item in history:
                if not isinstance(item, dict):
                    continue
                enriched = dict(item)
                if not isinstance(enriched.get("moves"), list):
                    enriched["moves"] = []
                enriched.setdefault("truncated", False)
                enriched.setdefault("move_counts", {})
                merged_history.append(enriched)
            state.set("history", merged_history[:HISTORY_LIMIT])
            context.logger.info("媒体整理守护完成，扫描 %d 项，视频 %d 项，交接 %d 项，番外 %d 项，广告删除 %d 项，失败 %d 项", len(files), len(videos), applied, archived, deleted_ads, failed)
            if _truth(config, "notification_enabled", False) and candidates and apply:
                try:
                    await context.notifications.send("媒体整理守护", f"扫描 {len(files)} 项，视频交接 {applied} 个，番外归档 {archived} 个，广告删除 {deleted_ads} 个，失败 {failed} 个")
                except Exception:
                    context.logger.warning("整理完成，但通知发送失败")
            return result
        finally:
            if lock:
                try:
                    state.delete("run-lock", expected_version=lock["version"])
                except Exception:
                    pass
