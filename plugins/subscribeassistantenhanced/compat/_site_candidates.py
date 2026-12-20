# -*- coding: utf-8 -*-
"""读取 CineCircuit 订阅来源缓存并归一为 MP 站点候选上下文（只读，供站点证据扫描使用）。"""
from __future__ import annotations

import gzip
import json
import re
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Dict, List, Optional

from .core import MediaType, MetaInfo, TorrentInfo
from .runtime import current_runtime, log_warning


_CACHE_ROOT_CANDIDATES = (
    "/config/cache/subscription-sources",
    "/cache/subscription-sources",
)


def _cache_roots() -> List[Path]:
    roots: List[Path] = []
    try:
        from app.core.config import get_settings

        config_dir = Path(get_settings().config_dir)
        roots.append(config_dir / "cache" / "subscription-sources")
    except Exception:
        pass
    env_dir = Path("/config")
    roots.append(env_dir / "cache" / "subscription-sources")
    for item in _CACHE_ROOT_CANDIDATES:
        roots.append(Path(item))
    seen = set()
    out: List[Path] = []
    for root in roots:
        key = str(root)
        if key in seen:
            continue
        seen.add(key)
        if root.exists():
            out.append(root)
    return out


_CACHE_MEMO: Dict[str, Any] = {"at": 0.0, "items": []}
_CACHE_MEMO_TTL = 30.0


def _file_signature(path: Path) -> tuple:
    try:
        st = path.stat()
        return (str(path), int(st.st_mtime), int(st.st_size))
    except OSError:
        return (str(path), 0, 0)


def _load_cache_items(ttl_seconds: int = 7 * 24 * 3600) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    paths: List[Path] = []
    for root in _cache_roots():
        paths.extend(sorted(root.glob("*.json.gz")))
    signature = tuple(_file_signature(path) for path in paths)
    now = time.time()
    memo = _CACHE_MEMO
    if memo.get("signature") == signature and now - float(memo.get("at") or 0) < _CACHE_MEMO_TTL:
        return list(memo.get("items") or [])
    for path in paths:
        try:
            with gzip.open(path, "rt", encoding="utf-8") as handle:
                payload = json.load(handle)
        except (OSError, ValueError, TypeError):
            continue
        if not isinstance(payload, dict):
            continue
        saved_at = int(payload.get("saved_at") or 0)
        if saved_at and now - saved_at > ttl_seconds:
            continue
        source_kind = str(payload.get("source_kind") or "")
        source_id = str(payload.get("source_id") or "")
        rows = payload.get("items")
        if not isinstance(rows, list):
            continue
        for row in rows:
            if isinstance(row, dict):
                row.setdefault("_source_kind", source_kind)
                row.setdefault("_source_id", source_id)
                items.append(row)
    memo.update({"at": now, "signature": signature, "items": items})
    return list(items)


def _build_target(subscribe: Any) -> Dict[str, Any]:
    def _s(value: Any) -> str:
        return str(value or "").strip()

    aliases = [
        _s(subscribe.title),
        _s(subscribe.original_title),
        _s(getattr(subscribe, "custom_words", "")),
    ]
    aliases = [a for a in aliases if a]
    try:
        season_text = str(subscribe.season or "")
        sm = re.search(r"\d+", season_text)
        season = int(sm.group()) if sm else None
    except Exception:
        season = None
    return {
        "title": _s(subscribe.title) or _s(subscribe.name),
        "original_title": _s(subscribe.original_title),
        "year": _s(subscribe.year),
        "media_type": "tv" if str(subscribe.type or "").startswith("电视剧") else "movie",
        "season": season,
        "aliases": aliases,
        "source_key": _s(subscribe.media_source),
        "source_id": _s(subscribe.media_id),
        "total_episode": int(subscribe.total_episode or 0),
        "episode_group_id": _s(subscribe.episode_group) or None,
    }


def _entry_context(subscribe: Any, entry: Dict[str, Any], target: Dict[str, Any]) -> Any:
    title = str(entry.get("title") or "").strip()
    subtitle = str(entry.get("subtitle") or "").strip()
    description = str(entry.get("description") or "").strip()
    meta_info = MetaInfo(title=title, subtitle=description or subtitle)
    torrent_info = TorrentInfo(
        hash=str(entry.get("torrent_hash") or entry.get("download_url") or ""),
        title=title,
        name=title,
        description=description,
        enclosure=str(entry.get("download_url") or entry.get("magnet") or ""),
        page_url=str(entry.get("detail_url") or ""),
        site_name=str(entry.get("site_name") or ""),
    )
    media_info = SimpleNamespace(
        media_source=target.get("source_key") or None,
        media_id=target.get("source_id") or None,
        season=getattr(meta_info, "season", None),
    )
    return SimpleNamespace(
        meta_info=meta_info,
        torrent_info=torrent_info,
        media_info=media_info,
        match_source="identity",
        resource_source=str(entry.get("site_name") or entry.get("source_name") or entry.get("_source_kind") or "unknown"),
    )


def _entry_episodes(entry: Dict[str, Any]) -> List[int]:
    text = " ".join(
        str(entry.get(key) or "")
        for key in ("title", "subtitle", "description")
    )
    meta = MetaInfo(title=text)
    episodes: List[int] = []
    if meta.episode_list:
        episodes.extend(int(ep) for ep in meta.episode_list if ep)
    elif meta.begin_episode:
        episodes.append(int(meta.begin_episode))
    return episodes


def collect_subscribe_cache_candidates(subscribe: Any, **kwargs: Any) -> List[Any]:
    """返回与订阅身份匹配的缓存候选上下文列表。"""
    if subscribe is None:
        return []
    target = _build_target(subscribe)
    try:
        from app.modules.explore.resource_matching import match_resource
        from app.modules.subscriptions.resource_matcher import subscription_resource_matcher as helpers
    except Exception:
        match_resource = None
        helpers = None
    items = _load_cache_items()
    if not items:
        return []
    contexts: List[Any] = []
    limit = 300
    for entry in items:
        title = str(entry.get("title") or "").strip()
        if not title:
            continue
        matched: Optional[Dict[str, Any]] = None
        if match_resource is not None and helpers is not None:
            try:
                matched = match_resource(
                    dict(entry),
                    dict(target),
                    helpers=helpers,
                )
            except Exception:
                matched = None
        if not matched:
            continue
        # 只保留有季号与集数/总集数信息的候选，便于站点证据归一
        context = _entry_context(subscribe, entry, target)
        episodes = _entry_episodes(entry)
        if not episodes and not getattr(context.meta_info, "total_episode", 0):
            continue
        context.episodes = episodes
        contexts.append(context)
        if len(contexts) >= limit:
            break
    return contexts
