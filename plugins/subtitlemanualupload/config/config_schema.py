from __future__ import annotations

import re
from collections.abc import Iterable
from typing import Any, Dict, List, Optional

from ..matching.subtitle_language import (
    DEFAULT_AUTO_FORMAT_PRIORITY,
    DEFAULT_AUTO_LANGUAGE_PRIORITY,
    normalize_auto_format_priority,
    normalize_auto_language_priority,
)
from ..online.online_subtitle import (
    DEFAULT_ASSRT_API_URL,
    DEFAULT_ENGINE,
    DEFAULT_OPENSUBTITLES_API_URL,
    DEFAULT_PROVIDER_ROOTS,
    normalize_online_engine,
    normalize_provider_roots,
)
from ..online_subtitles.catalog import (
    AVAILABLE_ONLINE_PROVIDER_IDS,
    DEFAULT_ONLINE_PROVIDER_IDS,
)

DEFAULT_RAR_TOOL_PATH = "/usr/bin/unar"
RAR_DEPENDENCY_MODES = {"none", "container_install", "mapped_binary"}
AUTO_TRANSFER_SUBTITLE_STRATEGIES = {"online_then_ai_source", "online_source_only", "ai_source_only"}
AUTO_MULTI_SUBTITLE_MODES = {"best", "chinese_all", "all"}
AUTO_TRANSFER_SUBTITLE_STRATEGY_ALIASES = {
    "search_first": "online_then_ai_source",
    "search_only": "online_source_only",
    "ai_only": "ai_source_only",
    "ai_first": "ai_source_only",
}
TIMELINE_VAD_MODES = {"webrtc", "rms"}

DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": False,
    "show_sidebar_nav": True,
    "rar_dependency_mode": "none",
    "rar_tool_path": DEFAULT_RAR_TOOL_PATH,
    "traditional_to_simplified": False,
    "auto_default_subtitle": False,
    "emby_refresh_after_subtitle_write": False,
    "auto_search_on_transfer": False,
    "auto_transfer_retry_enabled": False,
    "auto_transfer_retry_interval_hours": 24,
    "auto_transfer_retry_max_attempts": 3,
    "auto_skip_chinese_media_on_transfer": True,
    "auto_transfer_subtitle_strategy": "online_then_ai_source",
    "trust_transfer_history_paths": False,
    "manual_strm_enabled": False,
    "manual_strm_paths": [],
    "auto_search_on_manual_strm": False,
    "auto_multi_subtitle_mode": "best",
    "auto_subtitle_language_priority": list(DEFAULT_AUTO_LANGUAGE_PRIORITY),
    "auto_subtitle_language_strict": False,
    "auto_subtitle_language_fallback": False,
    "auto_subtitle_format_priority": list(DEFAULT_AUTO_FORMAT_PRIORITY),
    "auto_ass_to_srt_for_ai": True,
    "timeline_max_offset_seconds": 120,
    "timeline_min_offset_seconds": 0.2,
    "timeline_vad_mode": "webrtc",
    "timeline_allow_risky_offset": False,
    "online_providers": list(DEFAULT_ONLINE_PROVIDER_IDS),
    "online_engine": DEFAULT_ENGINE,
    "online_use_proxy": False,
    "subhd_url": DEFAULT_PROVIDER_ROOTS["subhd"],
    "subtitlecat_include_translations": False,
    "subdl_api_key": "",
    "assrt_url": DEFAULT_PROVIDER_ROOTS["assrt"],
    "assrt_api_key": "",
    "assrt_api_url": DEFAULT_ASSRT_API_URL,
    "opensubtitles_url": DEFAULT_PROVIDER_ROOTS["opensubtitles"],
    "opensubtitles_api_key": "",
    "opensubtitles_api_url": DEFAULT_OPENSUBTITLES_API_URL,
    "opensubtitles_username": "",
    "opensubtitles_password": "",
    "ai_link_enabled": True,
}


def normalize_text(value: Any) -> str:
    return str(value or "").strip()


def safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except Exception:
        return default


def normalize_root_url(value: Any, default: str) -> str:
    url = normalize_text(value).rstrip("/")
    if re.match(r"^https?://", url, flags=re.I):
        return url
    return default


def host_from_url(value: Any) -> str:
    match = re.match(r"^https?://([^/?#]+)", normalize_text(value), flags=re.I)
    return match.group(1) if match else ""


def normalize_timeline_max_offset(value: Any) -> int:
    seconds = safe_int(value, 120)
    if seconds <= 0:
        return 120
    return min(seconds, 300)


def normalize_timeline_min_offset(value: Any) -> float:
    try:
        seconds = float(value)
    except Exception:
        seconds = 0.2
    if seconds <= 0 or seconds > 1:
        return 0.2
    return seconds


def normalize_timeline_vad_mode(value: Any) -> str:
    mode = normalize_text(value).lower()
    return mode if mode in TIMELINE_VAD_MODES else "webrtc"


def normalize_auto_multi_subtitle_mode(value: Any) -> str:
    mode = normalize_text(value).lower()
    aliases = {
        "preferred": "best",
        "prefer": "best",
        "best_only": "best",
        "chinese": "chinese_all",
        "chinese_and_bilingual": "chinese_all",
        "all_chinese": "chinese_all",
        "everything": "all",
    }
    mode = aliases.get(mode, mode)
    return mode if mode in AUTO_MULTI_SUBTITLE_MODES else "best"


def normalize_rar_dependency_mode(value: Any) -> str:
    mode = normalize_text(value).lower()
    if mode in RAR_DEPENDENCY_MODES:
        return mode
    return "none"


def normalize_auto_transfer_subtitle_strategy(value: Any) -> str:
    strategy = normalize_text(value).lower()
    strategy = AUTO_TRANSFER_SUBTITLE_STRATEGY_ALIASES.get(strategy, strategy)
    if strategy in AUTO_TRANSFER_SUBTITLE_STRATEGIES:
        return strategy
    return "online_then_ai_source"


def normalize_provider_ids(
    value: Any,
    *,
    available_provider_ids: Optional[Iterable[str]] = None,
    default_provider_ids: Optional[Iterable[str]] = None,
) -> List[str]:
    allowed = set(available_provider_ids or AVAILABLE_ONLINE_PROVIDER_IDS)
    defaults = list(default_provider_ids or DEFAULT_ONLINE_PROVIDER_IDS)
    if isinstance(value, list):
        raw_items = value
    elif isinstance(value, str):
        raw_items = re.split(r"[,，\s]+", value)
    else:
        raw_items = defaults
    providers = []
    for item in raw_items:
        provider_id = normalize_text(item).lower()
        if provider_id in allowed and provider_id not in providers:
            providers.append(provider_id)
    # Explicit empty selections (including retired-only sources) remain disabled.
    return providers


def normalize_online_site_urls(config: Dict[str, Any]) -> Dict[str, str]:
    raw = config.get("online_site_urls") if isinstance(config.get("online_site_urls"), dict) else {}
    roots = {provider_id: raw.get(provider_id) or config.get(f"{provider_id}_url")
             for provider_id in AVAILABLE_ONLINE_PROVIDER_IDS}
    return normalize_provider_roots(roots)


def build_default_config(
    *,
    default_auto_language_priority: Optional[Iterable[str]] = None,
    default_auto_format_priority: Optional[Iterable[str]] = None,
    default_online_provider_ids: Optional[Iterable[str]] = None,
) -> Dict[str, Any]:
    config = dict(DEFAULT_CONFIG)
    config["auto_subtitle_language_priority"] = list(
        default_auto_language_priority or DEFAULT_AUTO_LANGUAGE_PRIORITY
    )
    config["auto_subtitle_format_priority"] = list(default_auto_format_priority or DEFAULT_AUTO_FORMAT_PRIORITY)
    config["online_providers"] = list(default_online_provider_ids or DEFAULT_ONLINE_PROVIDER_IDS)
    return config


def normalize_plugin_config(
    config: Optional[Dict[str, Any]],
    *,
    subtitle_exts: Optional[Iterable[str]] = None,
    default_auto_language_priority: Optional[Iterable[str]] = None,
    default_auto_format_priority: Optional[Iterable[str]] = None,
    available_provider_ids: Optional[Iterable[str]] = None,
    default_provider_ids: Optional[Iterable[str]] = None,
) -> Dict[str, Any]:
    raw_config = config or {}
    assrt_api_key = normalize_text(raw_config.get("assrt_api_key"))
    opensubtitles_api_key = normalize_text(raw_config.get("opensubtitles_api_key"))
    opensubtitles_username = normalize_text(raw_config.get("opensubtitles_username"))
    if "@" in opensubtitles_username:
        opensubtitles_username = ""

    available_provider_list = list(available_provider_ids or AVAILABLE_ONLINE_PROVIDER_IDS)
    default_provider_list = list(default_provider_ids or DEFAULT_ONLINE_PROVIDER_IDS)
    online_provider_ids = normalize_provider_ids(
        raw_config.get("online_providers"),
        available_provider_ids=available_provider_list,
        default_provider_ids=default_provider_list,
    )
    legacy_proxy_default = "online_proxy_migrated" not in raw_config and raw_config.get("online_use_proxy") is True
    language_priority = normalize_auto_language_priority(
        raw_config.get("auto_subtitle_language_priority"),
        list(default_auto_language_priority or DEFAULT_AUTO_LANGUAGE_PRIORITY),
    )
    language_strict = bool(raw_config.get("auto_subtitle_language_strict", False))
    if language_strict and not language_priority:
        raise ValueError("仅接受所选语言时至少选择一种语言")

    return {
        "enabled": bool(raw_config.get("enabled")),
        "show_sidebar_nav": bool(raw_config.get("show_sidebar_nav", True)),
        "rar_dependency_mode": normalize_rar_dependency_mode(raw_config.get("rar_dependency_mode")),
        "rar_tool_path": normalize_text(raw_config.get("rar_tool_path")) or DEFAULT_RAR_TOOL_PATH,
        "online_providers": online_provider_ids,
        "online_engine": normalize_online_engine(raw_config.get("online_engine")),
        "online_use_proxy": False if legacy_proxy_default else bool(raw_config.get("online_use_proxy", False)),
        "online_site_urls": normalize_online_site_urls(raw_config),
        "subdl_api_key": normalize_text(raw_config.get("subdl_api_key")),
        "subtitlecat_include_translations": bool(raw_config.get("subtitlecat_include_translations", False)),
        "assrt_api_key": assrt_api_key,
        "assrt_api_url": normalize_root_url(raw_config.get("assrt_api_url"), DEFAULT_ASSRT_API_URL),
        "opensubtitles_api_key": opensubtitles_api_key,
        "opensubtitles_api_url": normalize_root_url(
            raw_config.get("opensubtitles_api_url"),
            DEFAULT_OPENSUBTITLES_API_URL,
        ),
        "opensubtitles_username": opensubtitles_username,
        "opensubtitles_password": normalize_text(raw_config.get("opensubtitles_password")),
        "ai_link_enabled": bool(raw_config.get("ai_link_enabled", True)),
        "traditional_to_simplified": bool(raw_config.get("traditional_to_simplified", False)),
        "auto_default_subtitle": raw_config.get("auto_default_subtitle") is True,
        "emby_refresh_after_subtitle_write": bool(raw_config.get("emby_refresh_after_subtitle_write", False)),
        "auto_search_on_transfer": bool(raw_config.get("auto_search_on_transfer", False)),
        "auto_transfer_retry_enabled": bool(raw_config.get("auto_transfer_retry_enabled", False)),
        "auto_transfer_retry_interval_hours": normalize_retry_integer(raw_config, "auto_transfer_retry_interval_hours", 24, 720),
        "auto_transfer_retry_max_attempts": normalize_retry_integer(raw_config, "auto_transfer_retry_max_attempts", 3, 10),
        "auto_skip_chinese_media_on_transfer": bool(raw_config.get("auto_skip_chinese_media_on_transfer", True)),
        "auto_transfer_subtitle_strategy": normalize_auto_transfer_subtitle_strategy(
            raw_config.get("auto_transfer_subtitle_strategy")
        ),
        "trust_transfer_history_paths": bool(raw_config.get("trust_transfer_history_paths", False)),
        "manual_strm_enabled": bool(raw_config.get("manual_strm_enabled", False)),
        "manual_strm_paths": normalize_manual_strm_paths(raw_config.get("manual_strm_paths")),
        "auto_search_on_manual_strm": bool(raw_config.get("auto_search_on_manual_strm", False)),
        "auto_multi_subtitle_mode": normalize_auto_multi_subtitle_mode(raw_config.get("auto_multi_subtitle_mode")),
        "auto_subtitle_language_priority": language_priority,
        "auto_subtitle_language_strict": language_strict,
        "auto_subtitle_language_fallback": bool(raw_config.get("auto_subtitle_language_fallback", False)),
        "auto_subtitle_format_priority": normalize_auto_format_priority(
            raw_config.get("auto_subtitle_format_priority"),
            subtitle_exts or DEFAULT_AUTO_FORMAT_PRIORITY,
            list(default_auto_format_priority or DEFAULT_AUTO_FORMAT_PRIORITY),
        ),
        "auto_ass_to_srt_for_ai": bool(raw_config.get("auto_ass_to_srt_for_ai", True)),
        "timeline_max_offset_seconds": normalize_timeline_max_offset(raw_config.get("timeline_max_offset_seconds")),
        "timeline_min_offset_seconds": normalize_timeline_min_offset(raw_config.get("timeline_min_offset_seconds")),
        "timeline_vad_mode": normalize_timeline_vad_mode(raw_config.get("timeline_vad_mode")),
        "timeline_allow_risky_offset": bool(raw_config.get("timeline_allow_risky_offset", False)),
    }


def normalize_retry_integer(config: Dict[str, Any], field: str, default: int, maximum: int) -> int:
    value = config.get(field, default)
    try:
        number = int(value)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError(f"{field} 必须为 1 到 {maximum} 的整数") from exc
    if isinstance(value, bool) or str(value).strip() != str(number) or not 1 <= number <= maximum:
        raise ValueError(f"{field} 必须为 1 到 {maximum} 的整数")
    return number


def normalize_manual_strm_paths(value: Any) -> List[str]:
    """规范化本地 STRM 根目录，多行保存并去除父子重复目录。"""
    raw_items = value if isinstance(value, list) else str(value or "").splitlines()
    paths: List[str] = []
    for item in raw_items:
        text = normalize_text(item).strip().rstrip("/\\")
        if not text or not re.match(r"^[A-Za-z]:[\\/]", text) and not text.startswith("/"):
            continue
        if text not in paths:
            paths.append(text)
    result: List[str] = []
    for path in sorted(paths, key=lambda item: (len(item), item.lower())):
        normalized = path.replace("\\", "/").rstrip("/")
        if any(normalized == parent or normalized.startswith(parent + "/") for parent in result):
            continue
        result.append(path)
    return result
