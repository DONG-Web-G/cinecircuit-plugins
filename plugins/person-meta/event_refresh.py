from __future__ import annotations

import re
from hashlib import sha256

from app.modules.plugins.contracts import PluginContext, PluginEvent


SOURCE_EVENTS = (
    "metadata.scrape.completed",
    "organizer.completed",
    "sync.completed",
)
REFRESH_EVENT = "cast-profile.media-refresh"

_NORMALIZE_RE = re.compile(r"[\s·._\-:：/\\\[\]【】()（）]+")
_YEAR_RE = re.compile(r"(?:19|20)\d{2}")
_EPISODE_RE = re.compile(r"(?i)S\d{1,2}E\d{1,3}")
_SEASON_DIR_RE = re.compile(r"(?i)^(?:season\s*\d+|specials?|s\d{1,2}|第\s*\d+\s*季)$")


def _normalize_title(value: object) -> str:
    return _NORMALIZE_RE.sub("", str(value or "")).casefold()


def _identity_from_path(value: object) -> tuple[str, str]:
    parts = [part for part in str(value or "").replace("\\", "/").split("/") if part]
    if not parts:
        return "", ""
    stem = re.sub(r"\.[^.]+$", "", parts[-1])
    if _EPISODE_RE.search(stem):
        parents = [p for p in reversed(parts[:-1]) if not _SEASON_DIR_RE.fullmatch(p.strip())]
        stem = parents[0] if parents else stem
    elif len(parts) > 1 and _YEAR_RE.search(parts[-2]):
        stem = parts[-2]
    year_match = _YEAR_RE.search(stem)
    year = year_match.group(0) if year_match else ""
    title = _YEAR_RE.sub("", stem).strip(" -_[]【】()（）")
    return title, year


def _item_media_key(item: object) -> str:
    """提取作品级标识（忽略季/集差异），用于把同一部剧的多集事件合并为一次刷新。"""

    if not isinstance(item, dict):
        return ""
    identity = item.get("identity") if isinstance(item.get("identity"), dict) else {}
    title = _normalize_title(identity.get("title") or identity.get("original_title"))
    year = str(identity.get("year") or "").strip()[:4]
    if not title:
        path_title, path_year = _identity_from_path(
            item.get("relative_media_path") or item.get("media_path")
        )
        title = _normalize_title(path_title)
        year = year or path_year
    if title:
        return f"title:{title}|{year}"
    external_ids = (
        identity.get("external_ids") if isinstance(identity.get("external_ids"), dict) else {}
    )
    ids = {
        str(key).casefold(): str(value).strip()
        for key, value in external_ids.items()
        if str(value).strip()
    }
    if identity.get("tmdb_id"):
        ids.setdefault("tmdb", str(identity["tmdb_id"]).strip())
    if identity.get("source_key") and identity.get("source_id"):
        ids.setdefault(
            str(identity["source_key"]).casefold(), str(identity["source_id"]).strip()
        )
    if ids:
        return "ext:" + "&".join(f"{key}={ids[key]}" for key in sorted(ids))
    return ""


def _media_identity(data: dict) -> str:
    items = data.get("items") if isinstance(data, dict) else None
    keys = sorted({key for key in (_item_media_key(item) for item in (items or [])) if key})
    return "|".join(keys) if keys else ""


def schedule_refresh(context: PluginContext, event: PluginEvent) -> dict[str, object]:
    """Persist a deduplicated delayed refresh without blocking the event producer."""

    completion_id = str(
        event.data.get("completion_id")
        or event.data.get("operation_id")
        or event.data.get("job_id")
        or event.data.get("event_id")
        or event.data.get("completed_at")
        or ""
    )
    if not completion_id:
        return {"status": "skipped", "reason": "missing_completion_id"}
    # 同一部剧的逐集入库/同步/刮削事件会各自触发一次延迟刷新；
    # 以「作品身份」而不是「完成批次」作为去重键，避免同一部剧被重复处理几十次。
    media_identity = _media_identity(event.data)
    if media_identity:
        dedupe_source = f"media:{media_identity}"
    else:
        dedupe_source = (
            f"{event.type}:{event.data.get('provider_key', '')}:{completion_id}"
        )
    dedupe_key = sha256(dedupe_source.encode()).hexdigest()
    raw_delay = context.config.get("scrape_delay")
    if raw_delay is None or (isinstance(raw_delay, str) and not raw_delay.strip()):
        delay = 60
    else:
        try:
            delay = max(0, min(3600, int(raw_delay)))
        except (TypeError, ValueError):
            delay = 60
    payload = {**event.data, "_source_event": event.type}
    scheduled = context.jobs.schedule_event(
        REFRESH_EVENT,
        payload,
        key=f"media:{dedupe_key}",
        delay_seconds=delay,
        survive_restart=True,
    )
    if not scheduled:
        return {"status": "skipped", "reason": "duplicate_media_completion"}
    return {"status": "pending", "delay_seconds": delay}
