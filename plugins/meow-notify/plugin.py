"""CineCircuit wrapper around the MeoW plugin core (meow_core.py).

All notification rendering, delivery, statistics, history, reply worker and
plugin API logic live in meow_core.py / notice.py / richtext.py / dashboard.py,
copied from the upstream plugin `meowmsgself` v1.2.6. This wrapper only
bridges CineCircuit plugin hooks (events, run, handle_api, lifecycle) to that
code and configures the CineCircuit-specific host adapters in compat.py.
"""

from __future__ import annotations

import asyncio
import json
import posixpath
import re
import sys
import threading
import time
import types
from html import escape as html_escape
from pathlib import Path
from typing import Any

from app.modules.plugins.contracts import PluginBase, PluginContext, PluginEvent

_MODULE_CACHE_NAME = "_cc_meow_notify_module_cache_v1"
_module_cache = sys.modules.get(_MODULE_CACHE_NAME)
if _module_cache is None:
    _module_cache = types.ModuleType(_MODULE_CACHE_NAME)
    _module_cache.entries = {}
    sys.modules[_MODULE_CACHE_NAME] = _module_cache


def _module_key(name: str) -> tuple:
    path = Path(__file__).with_name(f"{name}.py")
    return (str(path.resolve()), path.stat().st_mtime_ns, path.stat().st_size)


def _restore_module(name: str):
    module = _module_cache.entries.get(_module_key(name))
    if module is not None:
        sys.modules[f"{__package__}.{name}"] = module
    return module


def _remember_module(name: str, module) -> None:
    _module_cache.entries[_module_key(name)] = module


compat = _restore_module("compat")
if compat is None:
    from . import compat

    _remember_module("compat", compat)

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
    if not bool(config.get("enabled", False)):
        errors.append("请先在插件配置中开启「启用插件」")
    server = str(config.get("server") or "").strip() or DEFAULT_SERVER
    nickname = str(config.get("nickname") or "").strip()
    if nickname and not endpoint(server, nickname):
        if not server.startswith(("http://", "https://")):
            errors.append("「MeoW 服务器地址」需为有效的 http(s) 地址")
        else:
            errors.append(
                "「MeoW 昵称」格式无效：不能包含 / 或 \\，也不能是 . / .. 或不可见字符"
            )
    return errors
meow_core = _restore_module("meow_core")
if meow_core is None:
    from . import meow_core

    _remember_module("meow_core", meow_core)

dashboard = _restore_module("dashboard")
if dashboard is None:
    from . import dashboard

    _remember_module("dashboard", dashboard)

DEFAULT_SERVER = meow_core.DEFAULT_SERVER
EMPTY_STATS = meow_core.EMPTY_STATS
HISTORY_CONFIRM_TTL_SECONDS = meow_core.HISTORY_CONFIRM_TTL_SECONDS
HISTORY_LIMIT = meow_core.HISTORY_LIMIT
MeoWMsgSelf = meow_core.MeoWMsgSelf
MeoWSendRequest = meow_core.MeoWSendRequest
endpoint = meow_core.endpoint
day_count = dashboard.day_count

_VIDEO_EXTENSIONS = {
    ".mkv", ".mp4", ".avi", ".mov", ".wmv", ".flv", ".ts", ".m2ts", ".mts",
    ".webm", ".rmvb", ".mpg", ".mpeg", ".iso", ".strm",
}

_lock = threading.RLock()
_core: MeoWMsgSelf | None = None
_core_signature: str | None = None
_FIELD_KEYS = tuple(field.key for field in manifest.configuration_fields())


def _signature(config: dict[str, Any]) -> str:
    filtered = {key: config.get(key) for key in _FIELD_KEYS}
    try:
        return json.dumps(filtered, sort_keys=True, ensure_ascii=False, default=str)
    except Exception:
        return repr(sorted(filtered.items(), key=lambda pair: str(pair[0])))


def _bind(
    context: PluginContext, *, force: bool = False, read_only: bool = False
) -> MeoWMsgSelf:
    """Return the process-wide MeoW core, applying config changes safely."""
    global _core, _core_signature
    with _lock:
        if _core is None:
            _core = MeoWMsgSelf()
        try:
            _core.bind_store(context.state.scoped("meow-notify"))
        except Exception:
            pass
        try:
            compat.logger.bind(context.logger)
        except Exception:
            pass
        if read_only:
            return _core
        config = dict(getattr(context, "config", None) or {})
        signature = _signature(config)
        if force or signature != _core_signature:
            _core.init_plugin(config)
            _core_signature = signature
        return _core


def _stop_core(context: PluginContext | None = None) -> None:
    global _core_signature
    with _lock:
        if _core is not None:
            try:
                _core.stop_service()
            except Exception:
                pass
        _core_signature = None


# ---------------------------------------------------------------------------
# CineCircuit event -> NoticeMessage-like data mapping
# ---------------------------------------------------------------------------
def _text(value: Any) -> str:
    if value is None or isinstance(value, (dict, list, tuple, set)):
        return ""
    return str(value).strip()


def _first_text(*values: Any) -> str:
    for value in values:
        text = str(value or "").strip()
        if text:
            return text
    return ""


def _human_size(value: Any) -> str:
    try:
        size = float(value)
    except (TypeError, ValueError):
        return ""
    if size <= 0:
        return ""
    units = ("B", "KB", "MB", "GB", "TB", "PB")
    index = 0
    while size >= 1024 and index < len(units) - 1:
        size /= 1024.0
        index += 1
    return f"{int(size)} B" if index == 0 else f"{size:.2f} {units[index]}"


def _strip_media_name(name: str) -> str:
    cleaned = (name or "").strip()
    if not cleaned:
        return ""
    base = posixpath.basename(cleaned.replace("\\", "/"))
    stem, ext = posixpath.splitext(base)
    if ext.lower() in _VIDEO_EXTENSIONS and stem:
        return stem
    return cleaned


def _media_kind(media_type: str) -> str:
    value = (media_type or "").strip().lower()
    if value in {"movie", "film"}:
        return "电影"
    if value in {"tv", "series", "show", "episode", "season", "电视剧", "剧集"}:
        return "剧集"
    return media_type or ""


def _int_or_none(value: Any, *, allow_zero: bool = False) -> int | None:
    if value is None or isinstance(value, bool) or (isinstance(value, str) and not value.strip()):
        return None
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None
    if allow_zero:
        return number if number >= 0 else None
    return number if number > 0 else None


def _episode_label(media: dict[str, Any], data: dict[str, Any]) -> str:
    season = _int_or_none(
        media.get("season") if "season" in media else data.get("season"),
        allow_zero=True,
    )
    episode = _int_or_none(media.get("episode") if "episode" in media else data.get("episode"))
    if season is not None and episode is not None:
        return f"S{season:02d}E{episode:02d}"
    if season is not None:
        return f"S{season:02d}" if season == 0 else f"第 {season} 季"
    if episode is not None:
        return f"第 {episode} 集"
    return ""


def _quality_text(media: dict[str, Any]) -> str:
    parts: list[str] = []
    for key in ("video_format", "release_type", "quality_tags", "site_tags"):
        value = media.get(key)
        if isinstance(value, (list, tuple)):
            text = " / ".join(str(item).strip() for item in value if str(item).strip())
        else:
            text = _text(value)
        if text and text not in parts:
            parts.append(text)
    return " · ".join(parts[:2])


def _table_html(rows: list[tuple[str, str]]) -> str:
    body = "".join(
        f"<tr><th>{html_escape(label)}</th><td>{html_escape(value)}</td></tr>"
        for label, value in rows
        if label and value
    )
    if not body:
        return ""
    return f"<table bordered striped compact>{body}</table>"


def _plain_lines(rows: list[tuple[str, str]]) -> str:
    return "\n".join(f"{label}：{value}" for label, value in rows if label and value)


def _event_image(data: dict[str, Any], media: dict[str, Any]) -> tuple[str, str]:
    for container in (data, media):
        poster = _first_text(
            container.get("poster"), container.get("poster_url"), container.get("poster_path")
        )
        image = _first_text(
            container.get("image"),
            container.get("image_url"),
            container.get("backdrop"),
            container.get("backdrop_url"),
            container.get("backdrop_path"),
        )
        if poster or image:
            return poster, image
    return "", ""


def _event_link(data: dict[str, Any]) -> str:
    for key in ("url", "link", "detail_url", "web_url"):
        value = _text(data.get(key))
        if value.startswith(("http://", "https://")):
            return value
    return ""


def _organize_notice(data: dict[str, Any]) -> dict[str, Any]:
    media = data.get("media") if isinstance(data.get("media"), dict) else {}
    items = data.get("items") if isinstance(data.get("items"), list) else []
    name = _first_text(
        media.get("title"),
        media.get("original_title"),
        _strip_media_name(_text(data.get("item_name"))),
        _strip_media_name(_text(data.get("uploaded_name"))),
        "整理入库",
    )
    kind = _media_kind(_first_text(media.get("media_type"), data.get("media_type")))
    episode = _episode_label(media, data)
    year = _text(media.get("year"))
    category = " · ".join(part for part in (kind, year) if part)
    quality = _quality_text(media)
    size_text = _human_size(data.get("size"))
    file_count = len(items) or 1
    volume = " · ".join(
        part for part in (size_text, f"{file_count} 个文件" if size_text else "") if part
    )
    storage = _text(data.get("storage_name"))
    destination = _text(data.get("destination"))
    source = _text(data.get("source"))
    item_name = _text(data.get("item_name"))
    title = _first_text(f"入库完成 · {name}", name)
    heading = " · ".join(part for part in ("✅ 入库完成", episode) if part)
    rows = [
        ("类别", category),
        ("规格", quality),
        ("体量", volume),
        ("存储", storage),
    ]
    table = _table_html(rows)
    detail_parts: list[str] = []
    if item_name and item_name != name:
        detail_parts.append(f"<p>文件：{html_escape(item_name)}</p>")
    if destination:
        detail_parts.append(f"<p>路径：<code>{html_escape(destination)}</code></p>")
    if source and source != storage:
        detail_parts.append(f"<p>来源：{html_escape(source)}</p>")
    for item in items[:8]:
        if not isinstance(item, dict):
            continue
        path = _first_text(item.get("relative_media_path"), item.get("media_path"))
        if path:
            detail_parts.append(f"<p>{html_escape(path)}</p>")
    rich = f"<p><b>{html_escape(heading)}</b></p>{table}"
    if detail_parts:
        rich += "<details><summary>查看详情</summary>" + "".join(detail_parts) + "</details>"
    plain = _plain_lines(rows[:1] + [("规格", quality), ("体量", volume), ("存储", storage)])
    lines = [plain] if plain else []
    if item_name and item_name != name:
        lines.append(f"文件：{item_name}")
    if destination:
        lines.append(f"路径：{destination}")
    poster, image = _event_image(data, media)
    return {
        "title": title,
        "text": "\n".join(line for line in lines if line),
        "rich_message": rich,
        "rich_message_format": "html",
        "poster": poster,
        "image": image,
        "link": _event_link(data),
        "type": "Organize",
    }


def _sync_notice(data: dict[str, Any]) -> dict[str, Any]:
    storage = _text(data.get("storage_name"))
    provider = _text(data.get("provider_key"))
    name = storage or provider or "媒体库"
    mode = _text(data.get("mode"))
    processed = _text(data.get("processed")) or "0"
    media_count = _text(data.get("media_count")) or "0"
    metadata_count = _text(data.get("metadata_count")) or "0"
    metadata_failed = _text(data.get("metadata_failed")) or "0"
    strm_count = _text(data.get("generated_strm_count")) or "0"
    items = data.get("items") if isinstance(data.get("items"), list) else []
    title = f"同步完成 · {name}"
    rows = [
        ("存储", storage),
        ("模式", mode),
        ("处理", processed),
        ("媒体", media_count),
        ("元数据", f"{metadata_count}（失败 {metadata_failed}）" if metadata_failed != "0" else metadata_count),
        ("生成 STRM", strm_count),
    ]
    table = _table_html(rows)
    detail: list[str] = []
    for item in items[:10]:
        if isinstance(item, dict):
            path = _first_text(
                item.get("relative_media_path"), item.get("media_path"), item.get("path")
            )
        else:
            path = _text(item)
        if path:
            detail.append(f"<p><code>{html_escape(path)}</code></p>")
    if len(items) > 10:
        detail.append(f"<p>等共 {len(items)} 项</p>")
    rich = f"<p><b>🔄 同步完成</b></p>{table}"
    if detail:
        rich += "<details><summary>查看文件</summary>" + "".join(detail) + "</details>"
    poster, image = _event_image(data, {})
    return {
        "title": title,
        "text": _plain_lines(rows) or title,
        "rich_message": rich,
        "rich_message_format": "html",
        "poster": poster,
        "image": image,
        "link": _event_link(data),
        "type": "Download",
    }


def _subscription_notice(data: dict[str, Any]) -> dict[str, Any]:
    name = _first_text(data.get("title"), "新订阅")
    kind = _media_kind(_text(data.get("media_type")))
    season = _int_or_none(data.get("season"), allow_zero=True)
    total = _int_or_none(data.get("total_episode"))
    start = _int_or_none(data.get("start_episode"))
    source_key = _text(data.get("source_key"))
    source_id = _text(data.get("source_id"))
    external = data.get("external_ids") if isinstance(data.get("external_ids"), dict) else {}
    ids_text = " · ".join(
        f"{key}:{_text(value)}" for key, value in external.items() if _text(value)
    )
    season_text = f"第 {season} 季" if season is not None else ""
    episode_text = ""
    if total and start:
        episode_text = f"共 {total} 集 · 从第 {start} 集开始"
    elif total:
        episode_text = f"共 {total} 集"
    elif start:
        episode_text = f"从第 {start} 集开始"
    source_text = " / ".join(part for part in (source_key, source_id) if part)
    title = f"添加订阅 · {name}"
    rows = [
        ("类别", " · ".join(part for part in (kind, season_text) if part)),
        ("集数", episode_text),
        ("来源", source_text),
        ("外部 ID", ids_text),
    ]
    table = _table_html(rows)
    rich = f"<p><b>📺 已添加订阅</b></p>{table}"
    poster, image = _event_image(data, {})
    return {
        "title": title,
        "text": _plain_lines([("订阅", name)] + rows) or title,
        "rich_message": rich,
        "rich_message_format": "html",
        "poster": poster,
        "image": image,
        "link": _event_link(data),
        "type": "Subscribe",
    }


def _scrape_notice(data: dict[str, Any]) -> dict[str, Any]:
    """刮削完成（metadata.scrape.completed）通知。

    数据来源 publish_metadata_scraped：completion_id / provider_key /
    generated_files / items（含 identity）/ page（可选批次汇总）。
    """
    provider = _text(data.get("provider_key"))
    generated = _text(data.get("generated_files")) or "0"
    page = data.get("page") if isinstance(data.get("page"), dict) else {}
    total = _text(page.get("total")) or _text(data.get("total"))
    completed = _text(page.get("completed")) or _text(data.get("completed"))
    unchanged = _text(page.get("unchanged")) or _text(data.get("unchanged"))
    failed = _text(page.get("failed")) or _text(data.get("failed"))
    items = data.get("items") if isinstance(data.get("items"), list) else []
    provider_label = provider or "刮削"
    title = f"刮削完成 · {provider_label}" if provider else "刮削完成"
    rows: list[tuple[str, str]] = []
    if provider:
        rows.append(("来源", provider))
    if total:
        rows.append(("总数", total))
    if completed:
        rows.append(("完成", completed))
    if generated:
        rows.append(("生成文件", generated))
    if unchanged:
        rows.append(("未变化", unchanged))
    if failed:
        rows.append(("失败", failed))
    if not rows:
        rows.append(("生成文件", generated))
    table = _table_html(rows)
    detail: list[str] = []
    for item in items[:10]:
        if not isinstance(item, dict):
            continue
        identity = item.get("identity") if isinstance(item.get("identity"), dict) else {}
        name = _first_text(identity.get("title"), identity.get("original_title"))
        year = _text(identity.get("year"))
        path = _first_text(item.get("relative_media_path"), item.get("media_path"))
        label = " · ".join(part for part in (name, year) if part)
        if path:
            label = label or path
        if label:
            detail.append(f"<p>{html_escape(label)}</p>")
    if len(items) > 10:
        detail.append(f"<p>等共 {len(items)} 项</p>")
    rich = f"<p><b>🔍 刮削完成</b></p>{table}"
    if detail:
        rich += "<details><summary>查看条目</summary>" + "".join(detail) + "</details>"
    poster, image = _event_image(data, {})
    return {
        "title": title,
        "text": _plain_lines(rows) or title,
        "rich_message": rich,
        "rich_message_format": "html",
        "poster": poster,
        "image": image,
        "link": _event_link(data),
        "type": "Scrape",
    }


def _storage_notice(data: dict[str, Any]) -> dict[str, Any]:
    """存储获取（storage.acquired）通知。

    数据来源 publish_storage_acquired：provider_key / storage_uid / batch_id /
    received_folder_id。
    """
    provider = _text(data.get("provider_key"))
    storage_uid = _text(data.get("storage_uid"))
    batch_id = _text(data.get("batch_id"))
    root_id = _text(data.get("received_folder_id"))
    name = provider or "存储"
    title = f"存储就绪 · {name}" if provider else "存储就绪"
    rows = [
        ("存储", storage_uid),
        ("批次", batch_id),
        ("接收目录", root_id),
    ]
    table = _table_html(rows)
    rich = f"<p><b>📦 存储就绪</b></p>{table}"
    poster, image = _event_image(data, {})
    return {
        "title": title,
        "text": _plain_lines(rows) or title,
        "rich_message": rich,
        "rich_message_format": "html",
        "poster": poster,
        "image": image,
        "link": _event_link(data),
        "type": "Storage",
    }


def _fill_event_image(notice: dict[str, Any], data: dict[str, Any]) -> None:
    """事件本身不带图片 URL，按媒体身份字段从宿主详情补查海报/背景。

    仅当适配层没抠到图时补；失败保持原样，不影响通知正文。补回的地址是
    ``image.tmdb.org`` 完整 URL，后续由 meow_core 的镜像逻辑统一替换。
    """
    if notice.get("poster") or notice.get("image"):
        return
    media = data.get("media") if isinstance(data.get("media"), dict) else {}
    items = data.get("items") if isinstance(data.get("items"), list) else []
    identity = media
    if not identity.get("source_id") and items:
        first = items[0] if isinstance(items[0], dict) else {}
        candidate = first.get("identity") if isinstance(first.get("identity"), dict) else first
        if candidate.get("source_id"):
            identity = candidate
    source_key = _first_text(identity.get("source_key"), data.get("source_key"))
    source_id = _first_text(identity.get("source_id"), identity.get("tmdb_id"), data.get("source_id"))
    if not source_id:
        return
    title = _first_text(
        identity.get("title"), identity.get("original_title"), notice.get("title"), data.get("title")
    )
    media_type = _first_text(identity.get("media_type"), data.get("media_type"))
    year = _first_text(identity.get("year"), data.get("year"))
    poster, backdrop = compat.cc_media_poster(
        source_key, source_id, title=title, media_type=media_type, year=year
    )
    if poster:
        notice["poster"] = poster
    if backdrop:
        notice["image"] = backdrop


def _notice_for_event(event_type: str, data: dict[str, Any]) -> dict[str, Any]:
    if event_type == "organizer.completed":
        notice = _organize_notice(data)
    elif event_type == "sync.completed":
        notice = _sync_notice(data)
    elif event_type == "subscription.created":
        notice = _subscription_notice(data)
    elif event_type == "metadata.scrape.completed":
        notice = _scrape_notice(data)
    elif event_type == "storage.acquired":
        notice = _storage_notice(data)
    else:
        return {
            "title": f"CineCircuit 通知 · {event_type}",
            "text": json.dumps(data, ensure_ascii=False, default=str)[:1500],
            "type": "Other",
        }
    _fill_event_image(notice, data)
    return notice


# ---------------------------------------------------------------------------
# CineCircuit native notification-channel path
# ---------------------------------------------------------------------------
# 宿主的 plugin_event 只覆盖 organizer/sync/subscription/scrape/storage 等完成类事件，
# 而「开始下载」「资源转存」「系统」「插件」等通知只有系统通知广播、没有 plugin_event。
# 注册为宿主通知渠道后，这些通知才能真实到达插件；上面的事件路径继续负责它已有的类型，
# 这里按通知类型去重，避免同一条通知被推两次。
_CHANNEL_TYPE_TO_MEOW: dict[str, str] = {
    "download": "Download",
    "transfer": "Download",
    "organize": "Organize",
    "sync": "Download",
    "subscribe": "Subscribe",
    "scrape": "Scrape",
    "storage": "Storage",
    "plugin": "Plugin",
    "system": "Other",
    "site": "SiteMessage",
    "media_server": "MediaServer",
    "manual": "Manual",
    "agent": "Agent",
}
_DEDUP_TTL_SECONDS = 15.0
_RECENT_DELIVERIES: dict[tuple[str, str], float] = {}
_DEDUP_LOCK = threading.Lock()


def _dedup_key(title: str, text: str) -> tuple[str, str]:
    return (
        re.sub(r"\s+", " ", str(title or "").strip()),
        re.sub(r"\s+", " ", str(text or "").strip()),
    )


def _remember_delivery(title: str, text: str) -> None:
    now = time.monotonic()
    key = _dedup_key(title, text)
    with _DEDUP_LOCK:
        expired = [k for k, ts in _RECENT_DELIVERIES.items() if now - ts > _DEDUP_TTL_SECONDS]
        for k in expired:
            _RECENT_DELIVERIES.pop(k, None)
        _RECENT_DELIVERIES[key] = now


def _is_recent_duplicate(title: str, text: str) -> bool:
    now = time.monotonic()
    key = _dedup_key(title, text)
    with _DEDUP_LOCK:
        expired = [k for k, ts in _RECENT_DELIVERIES.items() if now - ts > _DEDUP_TTL_SECONDS]
        for k in expired:
            _RECENT_DELIVERIES.pop(k, None)
        ts = _RECENT_DELIVERIES.get(key)
        return ts is not None and (now - ts) <= _DEDUP_TTL_SECONDS


# ---------------------------------------------------------------------------
# Persistent cross-replay event dedup
# ---------------------------------------------------------------------------
# 宿主在异常路径下可能重复发布同一个业务事件（例如刮削批次通知状态停在 sending，
# 15 分钟租约过期后重新 claim 并再次 publish_metadata_scraped：每次 event_id 都是
# 新生成的，但 completion_id 不变）。上面的内存 TTL 只覆盖通知渠道路径且不持久化，
# 这里把事件的稳定业务标识落到插件状态里，命中后直接跳过，避免同一批次反复推送。
_EVENT_SEEN_STATE_KEY = "event_seen"
_EVENT_SEEN_TTL_SECONDS = 7 * 24 * 3600
_EVENT_SEEN_LIMIT = 500
_EVENT_SEEN_LOCK = threading.Lock()


def _event_identity(event_type: str, data: dict[str, Any]) -> str:
    """返回事件在宿主重放前后保持不变的业务标识；无稳定标识时返回空串（不去重）。"""
    if event_type in {"metadata.scrape.completed", "sync.completed"}:
        return _first_text(data.get("completion_id"))
    if event_type == "organizer.completed":
        history = _first_text(data.get("organizer_history_id"))
        if history:
            return f"history:{history}"
        return "|".join(
            part
            for part in (
                _text(data.get("operation_id")),
                _text(data.get("destination")),
                _text(data.get("item_name")),
            )
            if part
        )
    if event_type == "subscription.created":
        return _first_text(data.get("subscription_id"))
    if event_type == "storage.acquired":
        return ":".join(
            part
            for part in (
                _text(data.get("provider_key")),
                _text(data.get("storage_uid")),
                _text(data.get("batch_id")),
            )
            if part
        )
    return ""


def _event_dedup_key(event_type: str, data: dict[str, Any]) -> str:
    identity = _event_identity(event_type, data)
    if not identity:
        return ""
    provider = _text(data.get("provider_key"))
    return f"{event_type}:{provider}:{identity}" if provider else f"{event_type}:{identity}"


def _load_event_seen(context: PluginContext) -> dict[str, float]:
    try:
        raw = context.state.scoped("meow-notify").get(_EVENT_SEEN_STATE_KEY)
    except Exception:
        return {}
    if not isinstance(raw, dict):
        return {}
    now = time.time()
    seen: dict[str, float] = {}
    for key, stamp in raw.items():
        try:
            value = float(stamp)
        except (TypeError, ValueError):
            continue
        if now - value <= _EVENT_SEEN_TTL_SECONDS:
            seen[str(key)] = value
    return seen


def _save_event_seen(context: PluginContext, seen: dict[str, float]) -> None:
    if len(seen) > _EVENT_SEEN_LIMIT:
        seen = dict(sorted(seen.items(), key=lambda pair: pair[1])[-_EVENT_SEEN_LIMIT:])
    try:
        context.state.scoped("meow-notify").set(_EVENT_SEEN_STATE_KEY, seen)
    except Exception:
        pass


def _event_seen_recently(context: PluginContext, key: str) -> bool:
    if not key:
        return False
    with _EVENT_SEEN_LOCK:
        return key in _load_event_seen(context)


def _remember_event_seen(context: PluginContext, key: str) -> None:
    if not key:
        return
    with _EVENT_SEEN_LOCK:
        seen = _load_event_seen(context)
        seen[key] = time.time()
        _save_event_seen(context, seen)


# ---------------------------------------------------------------------------
# Page snapshot for the CineCircuit frontend extension
# ---------------------------------------------------------------------------
def _page_snapshot(core: MeoWMsgSelf) -> dict[str, Any]:
    with core._history_lock:
        stats = core._load_stats()
        history = core._load_history()
        pending = core._load_confirm()
    now = time.strftime("%Y-%m-%d %H:%M:%S")
    today_count, today_partial = day_count(stats, history, now[:10], HISTORY_LIMIT)
    layout_map = {"auto": "智能双布局", "portrait": "左图右文", "landscape": "上图下文"}
    render_labels = {
        "auto": "智能适配",
        "rich": "富文本优先",
        "html": "强制 HTML 卡片",
        "text": "始终纯文本",
    }
    layout_label = render_labels.get(core._render_mode) or layout_map.get(core._layout_mode, "智能双布局")
    server = str(core._server or DEFAULT_SERVER).rstrip("/")
    try:
        from urllib.parse import urlsplit

        host = urlsplit(server).hostname or ""
    except Exception:
        host = ""
    server_label = "官方节点" if server == DEFAULT_SERVER else (host or "自建节点")
    categories: dict[str, int] = {}
    for item in history:
        category = str(item.get("category") or "其它")
        categories[category] = categories.get(category, 0) + 1
    success = int(stats.get("success") or 0)
    failed = int(stats.get("failed") or 0)
    total = success + failed
    try:
        ai_available = bool(core._ai_available())
    except Exception:
        ai_available = False
    return {
        "ready": bool(core.get_state()),
        "enabled": bool(core._enabled),
        "server": core._server,
        "server_label": server_label,
        "nickname": core._nickname,
        "layout": layout_label,
        "render_mode": core._render_mode,
        "layout_mode": core._layout_mode,
        "image_priority": core._image_priority,
        "card_width": core._card_width,
        "rich_width": core._rich_width,
        "body_font_size": core._body_font_size,
        "html_height": core._html_height,
        "stats": {
            "success": success,
            "failed": failed,
            "last_time": stats.get("last_time") or "-",
            "day_count": today_count,
            "day_partial": bool(today_partial),
            "total": total,
        },
        "categories": categories,
        "history": history,
        "pending": pending,
        "confirm_ttl": HISTORY_CONFIRM_TTL_SECONDS,
        "history_limit": HISTORY_LIMIT,
        "agent_enabled": bool(core._agent_enabled),
        "auto_notify": bool(core._auto_notify),
        "ai_available": ai_available,
        "task_active": bool(core._task_id),
        "empty_stats": dict(EMPTY_STATS),
    }


def _response_dict(result: Any) -> dict[str, Any]:
    if hasattr(result, "model_dump"):
        return dict(result.model_dump())
    if isinstance(result, dict):
        return result
    return {"success": False, "message": "未知响应"}


class MeowNotifyPlugin(PluginBase):
    """CineCircuit entry for the ported MeoW notification plugin."""

    manifest = manifest
    disabled_read_actions = ("page", "history")

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))
        if event in {"enable", "install", "upgrade"}:
            await asyncio.to_thread(_bind, context, force=True)
        elif event in {"disable", "uninstall"}:
            await asyncio.to_thread(_stop_core, context)

    async def run(self, context: PluginContext) -> dict[str, Any]:
        config = dict(getattr(context, "config", None) or {})
        if getattr(context, "trigger", "manual") == "scheduled" and not bool(
            config.get("enabled", False)
        ):
            return {"status": "skipped", "reason": "disabled"}
        core = await asyncio.to_thread(_bind, context)

        def _send_test() -> dict[str, Any]:
            if not core.get_state():
                return {
                    "status": "failed",
                    "reason": "MeoW 未就绪，请检查插件启用状态、服务器地址和昵称",
                }
            try:
                result = core._test_notice()
            except Exception as error:
                return {"status": "failed", "reason": str(error)}
            if result is not None and not getattr(result, "success", True):
                return {
                    "status": "failed",
                    "reason": getattr(result, "message", "") or "MeoW 图文排版测试发送失败",
                }
            return {
                "status": "completed",
                "message": getattr(result, "message", "") or "已发送 MeoW 图文排版测试",
                "finished_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            }

        summary = await asyncio.to_thread(_send_test)
        try:
            context.state.scoped("meow-notify").set("last_run", summary)
        except Exception:
            pass
        return summary

    async def on_event(self, event: PluginEvent, context: PluginContext) -> dict[str, Any]:
        if event.type not in self.manifest.events:
            return {"status": "skipped", "reason": "unsupported_event"}
        config = dict(getattr(context, "config", None) or {})
        if not bool(config.get("enabled", False)):
            return {"status": "skipped", "reason": "disabled"}
        core = await asyncio.to_thread(_bind, context)
        if not core.get_state():
            return {"status": "skipped", "reason": "not_ready"}
        data = dict(event.data or {})
        # 宿主重放同一事件时 event_id 会变，但 completion_id / 历史 ID 不变：
        # 用稳定业务标识去重，命中后不再构建通知也不推送。
        dedup_key = (
            _event_dedup_key(event.type, data)
            if bool(config.get("event_dedup", True))
            else ""
        )
        if dedup_key and await asyncio.to_thread(_event_seen_recently, context, dedup_key):
            return {
                "status": "skipped",
                "reason": "duplicate_event",
                "event": event.type,
                "finished_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            }
        notice_data = await asyncio.to_thread(_notice_for_event, event.type, data)

        def _dispatch():
            return core.send(compat.Event(compat.EventType.NoticeMessage, notice_data))

        result = await asyncio.to_thread(_dispatch)
        # 据投递结果判定状态：真正投递失败（网络/鉴权/无接收设备）不能记成成功
        delivered = bool(getattr(result, "success", False))
        if delivered:
            _remember_delivery(
                str(notice_data.get("title") or ""),
                str(notice_data.get("text") or ""),
            )
            if dedup_key:
                await asyncio.to_thread(_remember_event_seen, context, dedup_key)
        summary = {
            "status": "completed" if delivered else "failed",
            "event": event.type,
            "msgtype": notice_data.get("type"),
            "title": notice_data.get("title"),
            "message": getattr(result, "message", "") or "",
            "finished_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        try:
            context.state.scoped("meow-notify").set("last_run", summary)
        except Exception:
            pass
        return summary

    async def deliver_notification(
        self, message: Any, context: PluginContext
    ) -> None:
        """接收宿主 broadcast 的系统通知（含下载/转存/系统/插件等无 plugin_event 的类型）。

        仅跳过明确标记为本插件已订阅精确事件类型的通知，并对短时间窗口内相同
        (title, text) 做去重，避免误丢订阅完成/整理失败/同步失败/刮削失败等通知。
        """
        source_event = str(
            message.get("event_type") or message.get("source_event") or ""
        ).strip()
        if source_event and source_event in self.manifest.events:
            return
        notification_type = str(message.get("notification_type") or "").strip().lower()
        config = dict(getattr(context, "config", None) or {})
        if not bool(config.get("enabled", False)):
            return
        title = str(message.get("title") or "")[:256]
        text = str(message.get("text") or "")[:8000]
        if _is_recent_duplicate(title, text):
            return
        core = await asyncio.to_thread(_bind, context)
        if not core.get_state():
            raise RuntimeError("MeoW 未就绪，请检查插件启用状态、服务器地址和昵称")
        image = str(message.get("image_url") or "").strip()
        rich_text = str(message.get("rich_text") or "").strip()
        rich_format = str(message.get("rich_text_format") or "").strip().lower()
        if not rich_format:
            rich_format = "html" if ("<" in rich_text and ">" in rich_text) else "markdown"
        data: dict[str, Any] = {
            "title": title,
            "text": text,
            "rich_message": rich_text,
            "rich_message_format": rich_format,
            "poster": image,
            "image": image,
            "link": str(message.get("detail_url") or "").strip(),
            "type": _CHANNEL_TYPE_TO_MEOW.get(notification_type, "Other"),
        }
        event = compat.Event(compat.EventType.NoticeMessage, data)
        result = await asyncio.to_thread(core.send, event)
        if not getattr(result, "success", False):
            raise RuntimeError(
                str(getattr(result, "message", "") or "") or "MeoW 发送失败"
            )
        _remember_delivery(title, text)

    async def handle_api(self, request: Any, context: PluginContext) -> dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        payload = dict(getattr(request, "payload", None) or {})
        is_read_only = method == "GET" and action in {"page", "history"}
        core = await asyncio.to_thread(_bind, context, read_only=is_read_only)

        if action == "history" and method == "GET":
            return _response_dict(core.api_history())

        if action == "page" and method == "GET":
            snapshot = await asyncio.to_thread(_page_snapshot, core)
            return {"success": True, "data": snapshot}

        if action == "clear" and method == "POST":
            return _response_dict(await asyncio.to_thread(core.api_clear_history))

        if action == "clear_confirm" and method == "POST":
            return _response_dict(await asyncio.to_thread(core.api_confirm_clear_history))

        if action == "clear_cancel" and method == "POST":
            return _response_dict(await asyncio.to_thread(core.api_cancel_clear_history))

        if action == "send" and method == "POST":
            try:
                body = MeoWSendRequest(**payload)
            except Exception as error:
                return {"success": False, "message": f"请求参数无效：{error}"}
            return _response_dict(await asyncio.to_thread(core.api_send, body))

        if action == "test" and method == "POST":
            if not core.get_state():
                return {"success": False, "message": "MeoW 插件未启用或未配置有效昵称"}
            try:
                result = await asyncio.to_thread(core._test_notice)
            except Exception as error:
                return {"success": False, "message": str(error)}
            if result is not None:
                return _response_dict(result)
            return {"success": True, "message": "已发送 MeoW 图文排版测试"}

        if action == "ai_test" and method == "POST":
            return _response_dict(await asyncio.to_thread(core.api_ai_test))

        if action == "agent_test" and method == "POST":
            return _response_dict(await asyncio.to_thread(core.api_agent_test))

        raise KeyError("未知的 MeoW 插件接口")
