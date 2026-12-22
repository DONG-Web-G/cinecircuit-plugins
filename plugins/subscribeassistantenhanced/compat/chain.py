# -*- coding: utf-8 -*-
"""MoviePilot Chain/Helper 到 CineCircuit 内部能力的适配。"""
from __future__ import annotations

import asyncio
import json
import os
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, Iterable, List, Optional, Tuple
from types import SimpleNamespace

from .core import MediaInfo, MediaSource, MediaType, MetaInfo, TorrentInfo
from .runtime import current_runtime, log_warning, run_async


def _run(coro: Any, timeout: float = 60.0) -> Any:
    """在同步上下文运行异步宿主服务（插件源逻辑在工作线程中执行）。"""
    return run_async(coro, timeout=timeout)


def _source_context():
    from app.modules.config.media_library import MediaLibraryLookupService
    from app.modules.metadata.source_support.builtin_explore_context import BuiltinExploreSourceContext

    runtime = current_runtime()
    return BuiltinExploreSourceContext(
        runtime.config_service,
        media_library_lookup_type=MediaLibraryLookupService,
    )


def _cc_source(value: Any) -> str:
    text = str(value or "").strip().lower()
    if text == "":
        return ""
    if text in {"tmdb", "themoviedb"}:
        return "tmdb"
    if text == "douban":
        return "douban"
    if text == "bangumi":
        return "bangumi"
    return text


def _norm_title(value: Any) -> str:
    return re.sub(r"[\s\W_]+", "", str(value or "").casefold())


# ------------------------------------------------------------------ TMDB 分集
def _tmdb_episodes_sync(tmdbid: Any, season: Any, episode_group: Optional[str] = None) -> List[Dict[str, Any]]:
    try:
        tmdb_id = int(str(tmdbid).strip())
    except (TypeError, ValueError):
        return []
    try:
        season_number = int(season)
    except (TypeError, ValueError):
        return []
    runtime = current_runtime()
    cache_key = f"tmdb_eps:{tmdb_id}:{season_number}:{episode_group or ''}"
    cached = runtime.module_cache.get(cache_key)
    if cached and time.time() - cached[0] < 600:
        from .core import Episode

        return [Episode(item) for item in cached[1]]

    async def load() -> List[Dict[str, Any]]:
        ctx = _source_context()
        rt = ctx._tmdb_runtime()
        adapter = ctx._tmdb_adapter(rt)
        if not adapter.configured:
            return []
        params = {"language": rt["tmdb_metadata_language"]}
        if episode_group:
            from app.modules.metadata.source_support.tmdb_episode_orders import selected_order

            order = await selected_order(adapter, str(tmdb_id), str(episode_group), params)
            row = next(
                (item for item in order.get("seasons") or [] if int(item.get("season_number") or 0) == season_number),
                None,
            )
            episodes = list(row.get("episodes") or []) if row else []
        else:
            try:
                data = await adapter.get_json(f"/3/tv/{tmdb_id}/season/{season_number}", params=params)
            except Exception as exc:
                # TMDB 404（特别季不存在/未上映）按空集表处理
                log_warning(f"TMDB 分集查询失败 tmdb={tmdb_id} S{season_number}: {exc}")
                return []
            episodes = list((data or {}).get("episodes") or [])
            if not episodes:
                # 部分 TMDB 特别季/未开播季 season 接口返回空集表；回退到剧集详情下一集/上一集字段
                try:
                    detail = await adapter.get_json(f"/3/tv/{tmdb_id}", params=params)
                    season_row = next(
                        (item for item in (detail or {}).get("seasons") or [] if int(item.get("season_number") or 0) == season_number),
                        None,
                    )
                    last_ep = (detail or {}).get("last_episode_to_air") or {}
                    if season_row and last_ep.get("season_number") == season_number and int(last_ep.get("episode_number") or 0) > 0:
                        episodes = [last_ep]
                except Exception:
                    pass
        result = []
        for item in episodes:
            if not isinstance(item, dict):
                continue
            from .core import Episode

            row = Episode(item)
            row.setdefault("season_number", season_number)
            try:
                row["episode_number"] = int(row.get("episode_number") or 0)
            except (TypeError, ValueError):
                row["episode_number"] = 0
            result.append(row)
        result.sort(key=lambda item: int(item.get("episode_number") or 0))
        return result

    try:
        episodes = _run(load(), timeout=45)
    except Exception as exc:
        log_warning(f"TMDB 分集查询异常 tmdb={tmdbid} season={season}: {exc}")
        episodes = []
    runtime.module_cache[cache_key] = (time.time(), episodes)
    from .core import Episode

    return [Episode(item) for item in episodes]


class TmdbChain:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def tmdb_episodes(self, tmdbid: int, season: int, episode_group: str = None) -> List[Dict[str, Any]]:
        return _tmdb_episodes_sync(tmdbid, season, episode_group)


# ------------------------------------------------------------------ 媒体识别
def _pick(detail: Dict[str, Any], *keys: Any, default: Any = None) -> Any:
    for key in keys:
        if isinstance(key, (tuple, list)):
            value = detail
            for part in key:
                value = value.get(part) if isinstance(value, dict) else None
            if value not in (None, "", []):
                return value
        else:
            value = detail.get(key)
            if value not in (None, "", []):
                return value
    return default


def _detail_to_mediainfo(detail: Dict[str, Any], meta: Optional[MetaInfo], media_type: MediaType, season: Any = None) -> MediaInfo:
    info = MediaInfo()
    source = _cc_source(detail.get("source_key") or detail.get("media_source") or "")
    source_id = str(detail.get("source_id") or detail.get("media_id") or detail.get("id") or "")
    title = str(detail.get("title") or detail.get("name") or (meta.title if meta else "") or "")
    year = str(detail.get("year") or "")
    if not year:
        for key in ("first_air_date", "release_date", "air_date"):
            value = str(detail.get(key) or "")
            if value[:4].isdigit():
                year = value[:4]
                break
    if not year and meta is not None:
        year = str(meta.year or "")
    info.title = title
    info.original_title = str(detail.get("original_title") or title)
    info.year = year
    info.type = media_type
    info.media_source = MediaSource.from_any(source)
    info.media_id = source_id
    info.tmdb_id = int(source_id) if source == "tmdb" and source_id.isdigit() else None
    info.vote_average = float(detail.get("vote_average") or detail.get("rating") or 0)
    info.rating = info.vote_average
    info.overview = str(detail.get("overview") or "")
    info.poster_path = str(detail.get("poster") or detail.get("poster_path") or "")
    info.backdrop_path = str(detail.get("backdrop") or detail.get("backdrop_path") or "")
    date_text = str(detail.get("date") or detail.get("air_date") or detail.get("release_date") or detail.get("first_air_date") or "")
    if media_type == MediaType.MOVIE:
        info.release_date = str(detail.get("release_date") or date_text)
    else:
        info.first_air_date = str(detail.get("first_air_date") or date_text)
        info.air_date = str(detail.get("air_date") or date_text)
        if not info.first_air_date and detail.get("seasons"):
            first_season = detail["seasons"][0] if isinstance(detail["seasons"][0], dict) else {}
            info.first_air_date = str(first_season.get("air_date") or "")
            if not info.air_date:
                info.air_date = info.first_air_date
    raw_status = str(detail.get("status") or "")
    status_map = {
        "播出中": "Returning Series",
        "连载中": "Returning Series",
        "更新中": "Returning Series",
        "已完结": "Ended",
        "完结": "Ended",
        "已取消": "Canceled",
        "取消": "Canceled",
        "未播出": "Planned",
    }
    info.status = status_map.get(raw_status, raw_status)
    info.networks = list(detail.get("networks") or detail.get("platforms") or [])
    genre_value = detail.get("genres") or detail.get("genre") or []
    info.genres = list(genre_value) if isinstance(genre_value, (list, tuple)) else ([str(genre_value)] if genre_value else [])
    seasons = detail.get("seasons") or detail.get("season_info") or []
    info.seasons = seasons if isinstance(seasons, list) else []
    info.season_info = []
    for row in info.seasons:
        if not isinstance(row, dict):
            continue
        normalized = dict(row)
        if "season_number" not in normalized and "order" in normalized:
            normalized["season_number"] = normalized.get("order")
        if isinstance(normalized.get("episodes"), list):
            normalized["episodes"] = [
                {**ep, "season_number": ep.get("season_number", normalized.get("season_number"))}
                for ep in normalized["episodes"]
                if isinstance(ep, dict)
            ]
        info.season_info.append(normalized)
    info.next_episode_to_air = detail.get("next_episode_to_air")
    info.last_episode_to_air = detail.get("last_episode_to_air")
    info.tmdb_info = {
        "status": info.status,
        "seasons": info.seasons,
        "last_episode_to_air": detail.get("last_episode_to_air"),
        "next_episode_to_air": detail.get("next_episode_to_air"),
        "episode_groups": detail.get("episode_groups"),
    }
    if season is not None:
        info.season = int(season) if str(season).lstrip("Ss").isdigit() else 0
    return info


def _recognize_via_cc(
    meta: Optional[MetaInfo],
    media_type: MediaType,
    media_source: Any = None,
    media_id: Any = None,
    episode_group: Optional[str] = None,
) -> Optional[MediaInfo]:
    source = _cc_source(media_source or getattr(meta, "media_source", "") or "")
    source_id = str(media_id or getattr(meta, "media_id", "") or "").strip()
    title = str(getattr(meta, "title", "") or "").strip() if meta else ""
    year = str(getattr(meta, "year", "") or "").strip() if meta else ""
    season = getattr(meta, "begin_season", None) or getattr(meta, "season", None) if meta else None
    media_type_cc = "tv" if media_type == MediaType.TV else "movie"

    async def load() -> Optional[Dict[str, Any]]:
        ctx = _source_context()
        resolved_source = source
        if not resolved_source:
            resolved_source = _cc_source(ctx.recognition_source_key()) or "tmdb"
        if not source_id:
            identity = await ctx.resolve_identity(
                resolved_source,
                title=title,
                media_type=media_type_cc,
                year=year,
            )
            if not identity:
                return None
            source_id_local = str(identity.get("source_id") or "")
            if not source_id_local:
                return None
        else:
            source_id_local = source_id
        payload: Dict[str, Any] = {
            "source_key": resolved_source,
            "source_id": source_id_local,
            "media_type": media_type_cc,
            "include_library": False,
            "include_subscription": False,
            "include_seasons": media_type_cc == "tv",
            "include_extensions": True,
        }
        if season is not None and str(season).strip() != "":
            try:
                payload["season"] = int(season)
            except (TypeError, ValueError):
                pass
        if episode_group:
            payload["episode_group_id"] = episode_group
        try:
            detail = await ctx.get_media_detail(payload)
        except Exception as exc:
            log_warning(f"媒体详情查询失败 {source}:{source_id_local}: {exc}")
            return None
        if not isinstance(detail, dict):
            return None
        detail.setdefault("source_key", resolved_source)
        detail.setdefault("source_id", source_id_local)
        return detail

    try:
        detail = _run(load(), timeout=40)
    except Exception as exc:
        log_warning(f"媒体识别失败: {exc}")
        detail = None
    if not isinstance(detail, dict):
        if media_type == MediaType.UNKNOWN:
            return None
        fallback = MediaInfo()
        fallback.title = title
        fallback.year = year
        fallback.type = media_type
        if source:
            fallback.media_source = MediaSource.from_any(source)
        fallback.media_id = source_id or None
        fallback.tmdb_id = int(source_id) if source == "tmdb" and source_id.isdigit() else None
        return fallback
    return _detail_to_mediainfo(detail, meta, media_type, season=season)


class _PluginChain:
    """插件基类 self.chain 的兼容实现：主要提供 recognize_media。"""

    def recognize_media(
        self,
        meta: Any = None,
        mtype: Any = None,
        media_source: Any = None,
        media_id: Any = None,
        episode_group: Any = None,
        cache: bool = False,
        **kwargs: Any,
    ) -> Optional[MediaInfo]:
        if isinstance(mtype, MediaType):
            media_type = mtype
        elif mtype is not None:
            media_type = MediaType.from_any(mtype)
        elif meta is not None and getattr(meta, "type", None) is not None:
            media_type = MediaType.from_any(getattr(meta, "type"))
        else:
            media_type = MediaType.UNKNOWN
        source = media_source or (getattr(meta, "media_source", None) if meta else None)
        mid = media_id or (getattr(meta, "media_id", None) if meta else None)
        if media_type == MediaType.UNKNOWN and meta is not None and not getattr(meta, "episode_list", None):
            media_type = MediaType.MOVIE
        return _recognize_via_cc(meta, media_type, source, mid, episode_group)


# ------------------------------------------------------------------ 订阅链
@dataclass
class _Mutation:
    sid: str
    payload: Dict[str, Any]

    def update(self, subscribe_id: Any, payload: Dict[str, Any], actor: Any = None, scene: str = "") -> Optional[Dict[str, Any]]:
        from .oper import SubscribeOper

        del actor, scene
        oper = SubscribeOper()
        data = dict(payload or {})
        # MP 语义：mutation.update 写入 mp 字段；state=N 的待定/启用由 update 状态映射处理
        updated = oper.update(str(subscribe_id), data)
        return updated.to_dict() if updated is not None else None


class _MutationScope:
    def __init__(self, chain: "SubscribeChain") -> None:
        self._chain = chain

    def __enter__(self) -> _Mutation:
        return _Mutation("", {})

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> bool:
        return False


class _SubscriptionRepository:
    """subscribe_chain.subscription_repository 兼容：只读返回 dict 快照，写入走兼容链。"""

    def get(self, subscribe_id: Any) -> Optional[Dict[str, Any]]:
        try:
            raw = current_runtime().config_service.get_subscription(str(subscribe_id))
        except Exception:
            raw = None
        return dict(raw) if isinstance(raw, dict) else None

    def add(self, payload: Dict[str, Any]) -> Optional[str]:
        return SubscribeChain().add_from_payload(payload)


class SubscribeChain:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        runtime = current_runtime()
        self._runtime = runtime
        self.subscription_repository = _SubscriptionRepository()
        self._mutation_scope = _MutationScope(self)

    # -------------------------------------------------------------- 基础
    @property
    def config_service(self) -> Any:
        return self._runtime.config_service

    def sync_subscription_mutation_scope(self) -> _MutationScope:
        return self._mutation_scope

    def _find_by_identity(
        self,
        media_source: Any,
        media_id: Any,
        season: Any = None,
        episode_group: Any = None,
        username: Any = None,
    ) -> Optional[Dict[str, Any]]:
        source = _cc_source(media_source)
        mid = str(media_id or "")
        season_norm = None
        if season is not None and str(season).strip() != "":
            match = re.search(r"\d+", str(season))
            season_norm = int(match.group()) if match else None
        rows = self.config_service.get_subscriptions() or []
        for row in rows:
            if not isinstance(row, dict):
                continue
            if str(row.get("source_key") or "") != source:
                continue
            if str(row.get("source_id") or "") != mid:
                continue
            row_season = row.get("season")
            if season_norm is not None:
                try:
                    if int(str(row_season).lstrip("Ss")) != season_norm:
                        continue
                except (TypeError, ValueError):
                    continue
            if episode_group and str(row.get("episode_group_id") or "") != str(episode_group):
                continue
            return row
        return None

    def add(
        self,
        title: str = "",
        year: Any = None,
        mtype: Any = None,
        media_source: Any = None,
        media_id: Any = None,
        season: Any = None,
        episode_group: Any = None,
        username: str = "",
        message: bool = False,
        exist_ok: bool = True,
        **kwargs: Any,
    ) -> Tuple[Optional[str], str]:
        media_type = MediaType.from_any(mtype)
        cc_type = "tv" if media_type == MediaType.TV else "movie"
        source = _cc_source(media_source)
        source_id = str(media_id or "")
        if not source or not source_id:
            # 通过 CC 元数据解析身份
            meta = MetaInfo(title=title) if title else None
            if meta is not None:
                meta.year = str(year or "")
                if media_type == MediaType.TV:
                    meta.type = MediaType.TV
                resolved = _recognize_via_cc(meta, media_type, media_source, media_id)
                if resolved is not None:
                    source = _cc_source(resolved.media_source.value if hasattr(resolved.media_source, "value") else resolved.media_source)
                    source_id = str(resolved.media_id or "")
        if not source or not source_id:
            return None, "无法识别订阅媒体身份"

        season_norm = season
        if season_norm is not None and str(season_norm).strip() != "":
            match = re.search(r"\d+", str(season_norm))
            season_norm = int(match.group()) if match else None
        if cc_type == "tv" and (season_norm is None or season_norm == ""):
            season_norm = 1

        existing = None if kwargs.get("force_new") else self._find_by_identity(
            source, source_id, season_norm, episode_group
        )
        if existing is not None and exist_ok:
            return str(existing.get("id")), ""

        payload: Dict[str, Any] = {
            "title": str(title or "").strip(),
            "media_type": cc_type,
            "year": str(year or "").strip(),
            "source_key": source,
            "source_id": source_id,
            "season": season_norm if cc_type == "tv" else None,
            "username": str(username or ""),
            "enabled": True,
        }
        mapping = {
            "total_episode": "total_episode",
            "start_episode": "start_episode",
            "quality": "quality",
            "resolution": "resolution",
            "effect": "effect",
            "save_path": "save_path",
            "include": "include",
            "exclude": "exclude",
            "keyword": "keyword",
            "custom_words": "custom_words",
            "filter_groups": "filter_groups",
            "media_category": "media_category",
            "downloader": "downloader",
            "search_imdbid": "search_imdbid",
            "prefer_complete_season": "prefer_complete_season",
        }
        for src_key, dst_key in mapping.items():
            if src_key in kwargs and kwargs[src_key] not in (None, ""):
                payload[dst_key] = kwargs[src_key]
        for flag in ("best_version", "best_version_full"):
            if flag in kwargs and kwargs[flag] is not None:
                payload[flag] = bool(kwargs[flag])
        if "manual_total_episode" in kwargs:
            payload["episode_count_mode"] = "manual" if bool(kwargs["manual_total_episode"]) else "auto"
        if "sites" in kwargs and isinstance(kwargs["sites"], list) and kwargs["sites"]:
            # 兼容层 Subscribe.sites 直接透传 CC sources uid；仅传递 CC 中真实存在的来源，保留洗版订阅的站点选择
            try:
                from app.modules.config.source_instance_config import source_instances

                valid_ids = {
                    str(item.get("uid"))
                    for item in source_instances(self.config_service._load())
                    if isinstance(item, dict) and item.get("uid")
                }
            except Exception:
                valid_ids = set()
            selected = [str(item) for item in kwargs["sites"] if not valid_ids or str(item) in valid_ids]
            if selected:
                payload["sources"] = selected
        extra = {}
        if episode_group:
            extra["episode_group"] = str(episode_group)
        if "current_priority" in kwargs:
            extra["current_priority"] = int(kwargs.get("current_priority") or 0)
        if title and not payload.get("title"):
            payload["title"] = str(title)
        if not payload.get("title"):
            # CC 要求标题；从媒体详情补全
            meta = MetaInfo(title=str(title or ""))
            if media_type == MediaType.TV:
                meta.type = MediaType.TV
            resolved = _recognize_via_cc(meta, media_type, source, source_id, episode_group)
            if resolved is not None:
                payload["title"] = resolved.title or str(title or source_id)
        try:
            saved = self.config_service.upsert_subscription(payload)
        except Exception as exc:
            return None, str(exc)
        sid = str(saved.get("id") or "")
        if sid and extra:
            from .oper import _update_extra

            _update_extra(sid, extra)
        return sid, ""

    def add_from_payload(self, payload: Dict[str, Any]) -> Optional[str]:
        data = dict(payload or {})
        title = data.pop("name", "") or data.pop("title", "")
        year = data.pop("year", None)
        mtype = data.pop("type", None) or data.pop("media_type", None)
        media_source = data.pop("media_source", None) or data.pop("source_key", None)
        media_id = data.pop("media_id", None) or data.pop("source_id", None)
        season = data.pop("season", None)
        episode_group = data.pop("episode_group", None) or data.pop("episode_group_id", None)
        username = data.pop("username", "")
        try:
            sid, _err = self.add(
                title=title,
                year=year,
                mtype=mtype,
                media_source=media_source,
                media_id=media_id,
                season=season,
                episode_group=episode_group,
                username=username,
                exist_ok=True,
                **data,
            )
            return sid
        except Exception:
            return None

    def search(self, sid: Any = None, **kwargs: Any) -> Any:
        """触发 CC 单订阅手动搜索（异步任务）。"""
        if not sid:
            return None
        raw = None
        try:
            raw = self.config_service.get_subscription(str(sid))
        except Exception:
            raw = None
        if not raw:
            return None
        async def trigger() -> Any:
            from app.modules.subscriptions.runner import SubscriptionSearchRunner

            runner = SubscriptionSearchRunner(self.config_service)
            return await runner.run_subscription_now(raw, allow_paused=True)

        try:
            return _run(trigger(), timeout=200)
        except Exception as exc:
            log_warning(f"订阅搜索触发失败 id={sid}: {exc}")
            return None

    def resolve_subscribe_missing(
        self,
        subscribe: Any,
        meta: Any = None,
        mediainfo: Any = None,
        best_version_accept_downloaded: bool = False,
    ) -> Tuple[bool, Dict[str, Any]]:
        raw = self._raw_subscription(subscribe)
        if not raw:
            return False, {}
        availability = _evaluate_availability(raw)
        if availability is None:
            return False, {}
        missing = sorted({int(item) for item in (availability.get("missing_episodes") or []) if str(item).isdigit()})
        if not missing:
            return True, {}
        season = raw.get("season") or 1
        try:
            season_num = int(str(season).lstrip("Ss"))
        except (TypeError, ValueError):
            season_num = 1
        info = SimpleNamespace(episodes=missing)
        return False, {str(season_num): {season_num: info}}

    def backfill_existing_episodes(self, snapshot: Any, episodes: Iterable[Any], priority: Any = 100, scene: str = "") -> Dict[str, Any]:
        """CC 无 MP 的集优先级字段；把已在库集写回插件 note 扩展数据并刷新进度。"""
        raw = self._raw_subscription(snapshot)
        if not raw:
            return {"updated": 0}
        sid = str(raw.get("id") or "")
        numbers = sorted({int(item) for item in episodes or [] if str(item).isdigit()})
        if not sid or not numbers:
            return {"updated": 0}
        from .oper import _get_extra, _update_extra

        extra = _get_extra(sid)
        note = list(extra.get("note") or [])
        updated = 0
        for number in numbers:
            if number not in note:
                note.append(number)
                updated += 1
        episode_priority = dict(extra.get("episode_priority") or {})
        for number in numbers:
            try:
                if float(episode_priority.get(str(number), 0)) < float(priority or 0):
                    episode_priority[str(number)] = priority
                    updated += 1
            except (TypeError, ValueError):
                episode_priority[str(number)] = priority
        _update_extra(sid, {"note": sorted(note), "episode_priority": episode_priority})
        return {"updated": updated}

    def refresh_subscribe_progress(self, snapshot: Any, scene: str = "") -> None:
        """CC 进度由自身维护，这里只刷新 last_update 时间戳以保证观察锚点更新。"""
        raw = self._raw_subscription(snapshot)
        if not raw:
            return
        sid = str(raw.get("id") or "")
        if not sid:
            return
        try:
            from app.modules.config.subscription_runtime import SubscriptionRuntimeUpdate

            self.config_service.record_subscription_runtime(
                sid,
                SubscriptionRuntimeUpdate(expected_lifecycle_version=int(raw.get("lifecycle_version") or 1)),
            )
        except Exception:
            pass

    @staticmethod
    def get_episode_priority(subscribe: Any) -> Dict[str, Any]:
        try:
            value = getattr(subscribe, "episode_priority", {}) or {}
            return dict(value) if isinstance(value, dict) else {}
        except Exception:
            return {}

    @staticmethod
    def _raw_subscription(subscribe: Any) -> Optional[Dict[str, Any]]:
        if subscribe is None:
            return None
        if isinstance(subscribe, dict):
            if "id" in subscribe and "source_key" in subscribe:
                return subscribe
            sid = subscribe.get("id")
        else:
            sid = getattr(subscribe, "id", None)
        if not sid:
            return None
        try:
            return current_runtime().config_service.get_subscription(str(sid))
        except Exception:
            return None


def _evaluate_availability(raw: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    from app.modules.subscriptions.availability import SubscriptionAvailabilityService

    try:
        result = _run(
            SubscriptionAvailabilityService(current_runtime().config_service).evaluate(
                {**raw, "_allow_paused_acquisition": True},
                reconcile_acquisitions=False,
            ),
            timeout=50,
        )
        return result if isinstance(result, dict) else None
    except Exception as exc:
        log_warning(f"订阅可用性评估失败 id={raw.get('id')}: {exc}")
        return None


class DownloadChain:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def get_no_exists_info(self, meta: Any = None, mediainfo: Any = None, totals: Any = None) -> Tuple[bool, Dict[str, Any]]:
        """MoviePilot 缺集查询适配：查找匹配订阅并复用 CC availability 评估。"""
        source = _cc_source(getattr(meta, "media_source", None) or getattr(mediainfo, "media_source", None) or "")
        media_id = str(
            getattr(meta, "media_id", None)
            or getattr(mediainfo, "media_id", None)
            or ""
        )
        season = getattr(meta, "begin_season", None)
        if season is None:
            season = getattr(meta, "season", None)
        if season is None and isinstance(totals, dict) and totals:
            try:
                season = int(next(iter(totals.keys())))
            except Exception:
                season = None
        rows = current_runtime().config_service.get_subscriptions() or []
        raw = None
        for row in rows:
            if not isinstance(row, dict):
                continue
            if source and str(row.get("source_key") or "") != source:
                continue
            if media_id and str(row.get("source_id") or "") != media_id:
                continue
            if season is not None:
                try:
                    if int(str(row.get("season")).lstrip("Ss")) != int(season):
                        continue
                except Exception:
                    continue
            raw = row
            break
        if raw is None:
            return False, {}
        availability = _evaluate_availability(raw)
        if availability is None:
            return False, {}
        missing = sorted({int(item) for item in (availability.get("missing_episodes") or []) if str(item).isdigit()})
        if not missing:
            return True, {}
        season_num = int(str(raw.get("season") or season or 1).lstrip("Ss") or 1)
        info = SimpleNamespace(episodes=missing)
        return False, {str(season_num): {season_num: info}}


class TorrentsChain:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def get_subscribe_cache_candidates(self, subscribe: Any = None, **kwargs: Any) -> List[Any]:
        """读取 CineCircuit 订阅来源缓存（/config/cache/subscription-sources）中与订阅匹配的候选。

        仅做只读扫描；候选上下文带上订阅的规范媒体身份，供站点证据扫描归一为 S 信号快照。
        """
        if subscribe is None:
            return []
        try:
            from ._site_candidates import collect_subscribe_cache_candidates

            return collect_subscribe_cache_candidates(subscribe, **kwargs)
        except Exception as exc:
            log_warning(f"读取站点缓存候选失败：{exc}")
            return []


class StorageChain:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def delete_media_file(self, fileitem: Any) -> bool:
        """删除本地媒体文件；仅支持本机挂载路径，拒绝空路径与非本地存储。"""
        path = ""
        storage = "local"
        if isinstance(fileitem, dict):
            path = str(fileitem.get("path") or "")
            storage = str(fileitem.get("storage") or fileitem.get("type") or "local")
        else:
            path = str(getattr(fileitem, "path", "") or "")
            storage = str(getattr(fileitem, "storage", "") or getattr(fileitem, "type", "") or "local")
        if not path or storage not in {"local", "", "LocalStorage"}:
            return False
        try:
            if not os.path.isfile(path):
                return False
            os.remove(path)
            return True
        except Exception as exc:
            log_warning(f"删除媒体文件失败 path={path}: {exc}")
            return False


# ------------------------------------------------------------------ 下载器
_QBT_COMPLETE_STATES = {
    "uploading",
    "stalledUP",
    "checkingUP",
    "pausedUP",
    "stoppedUP",
    "queuedUP",
    "forcedUP",
}


def _task_to_qb_like(task: Dict[str, Any]) -> Dict[str, Any]:
    """把 CC 标准化下载任务映射为 TorrentAdapter.from_qb 可解析的字典。"""
    progress = float(task.get("progress") or 0)
    cc_state = str(task.get("state") or "")
    lowered = cc_state.lower()
    completed = progress >= 99.999 or bool(task.get("completed")) or "seed" in lowered and "pending" not in lowered
    if task.get("errored"):
        qb_state = "error"
        tr_status = "stopped"
    elif completed:
        qb_state = "uploading"
        tr_status = "seeding"
    elif task.get("paused") or "paused" in lowered or "stopped" in lowered:
        qb_state = "pausedDL"
        tr_status = "stopped"
    elif "queued" in lowered or "pending" in lowered:
        qb_state = "queueddl"
        tr_status = "download pending"
    else:
        qb_state = "downloading"
        tr_status = "downloading"
    size = int(task.get("size") or 0)
    downloaded = int(task.get("downloaded") or 0)
    if downloaded <= 0 and progress > 0 and size > 0:
        downloaded = int(size * progress / 100)
    completed_on = int(task.get("completed_on") or 0) if completed else 0
    seeding_time = max(0, int(time.time()) - completed_on) if completed_on > 0 else 0
    dltime = int(task.get("dltime") or 0)
    tags = task.get("tags") or ""
    if isinstance(tags, (list, tuple, set)):
        tags = ",".join(str(item) for item in tags)
    uploaded = int(task.get("uploaded") or 0)
    ratio = float(task.get("ratio") or 0)
    added_on = int(task.get("added_on") or 0)
    raw = {
        "hash": str(task.get("hash") or ""),
        "name": str(task.get("name") or ""),
        "state": qb_state,
        "size": size,
        "total_size": size,
        "downloaded": downloaded,
        "uploaded": uploaded,
        "ratio": ratio,
        "dltime": dltime,
        "completion_on": completed_on,
        "seeding_time": seeding_time,
        "added_on": added_on,
        "added_on_str": "",
        "tags": tags,
        "tracker": str(task.get("tracker_url") or ""),
        "trackers": [],
        "tracker_stats": [],
        "_cc_state": cc_state,
        "progress": progress,
        # Transmission SDK 兼容字段（from_tr 使用）
        "hashString": str(task.get("hash") or ""),
        "totalSize": size,
        "sizeWhenDone": size,
        "downloadedEver": downloaded,
        "uploadedEver": uploaded,
        "uploadRatio": ratio,
        "leftUntilDone": max(0, size - downloaded),
        "percentDone": progress / 100.0,
        "status": tr_status,
        "seconds_seeding": seeding_time,
        "secondsSeeding": seeding_time,
        "seconds_downloading": dltime,
        "secondsDownloading": dltime,
        "error": 1 if task.get("errored") else 0,
        "rateDownload": int(task.get("download_speed") or 0),
        "rateUpload": int(task.get("upload_speed") or 0),
        "eta": int(task.get("eta") or 0),
        "addedDate": added_on,
        "doneDate": completed_on,
        "downloadDir": str(task.get("save_path") or ""),
        "labels": [item.strip() for item in str(tags).split(",") if item.strip()],
        "fields": {"size_when_done": size},
    }
    if task.get("tracker_responses"):
        responses = [str(item) for item in (task.get("tracker_responses") or [])]
        raw["trackers"] = [{"tier": 0, "msg": msg} for msg in responses]
        raw["tracker_stats"] = [{"tier": 0, "last_announce_result": msg} for msg in responses]
    return raw


def _organizer_completed_task(torrent_hash: str) -> Optional[Dict[str, Any]]:
    """下载器任务已消失但整理历史已成功时，返回完成态种子，避免被误判为手动删种。"""
    target = str(torrent_hash or "").strip().lower()
    if not target:
        return None
    try:
        from sqlalchemy import select

        from app.persistence.organizer_models import OrganizerHistory

        with current_runtime().session_factory() as session:
            row = session.scalar(
                select(OrganizerHistory)
                .where(
                    OrganizerHistory.info_hash == target,
                    OrganizerHistory.status == "success",
                )
                .order_by(OrganizerHistory.id.desc())
                .limit(1)
            )
            if row is None:
                return None
            name = str(getattr(row, "item_name", "") or "")
            return _task_to_qb_like(
                {
                    "hash": target,
                    "name": name,
                    "size": int(getattr(row, "size", 0) or 0),
                    "downloaded": int(getattr(row, "size", 0) or 0),
                    "progress": 100.0,
                    "state": "uploading",
                    "completed": True,
                    "added_on": 0,
                    "tags": "",
                    "tracker_url": "",
                }
            )
    except Exception:
        return None


class _ExecutedTorrents:
    """MoviePilot Downloader.instance.get_torrents 返回的列表支持 for/all/delete 等便捷方法。"""

    def __init__(self, rows: List[Dict[str, Any]]) -> None:
        self._rows = list(rows or [])

    def __iter__(self):
        return iter(self._rows)

    def __len__(self) -> int:
        return len(self._rows)

    def __getitem__(self, index: Any) -> Any:
        return self._rows[index]

    def __bool__(self) -> bool:
        return bool(self._rows)

    def all(self) -> "_ExecutedTorrents":
        return self

    def first(self) -> Optional[Dict[str, Any]]:
        return self._rows[0] if self._rows else None

    def completed(self) -> "_ExecutedTorrents":
        return _ExecutedTorrents([row for row in self._rows if _torrent_completed(row)])

    def downloading(self) -> "_ExecutedTorrents":
        return _ExecutedTorrents([row for row in self._rows if not _torrent_completed(row)])

    def paused(self) -> "_ExecutedTorrents":
        return _ExecutedTorrents([
            row for row in self._rows
            if str(row.get("state") or "").lower() in {"pauseddl", "pausedup", "stoppeddl", "stoppedup"}
        ])


def _torrent_completed(row: Dict[str, Any]) -> bool:
    state = str(row.get("state") or "").lower()
    if state in {"uploading", "stalledup", "checkingup", "pausedup", "stoppedup", "queuedup", "forcedup", "seeding"}:
        return True
    try:
        progress = float(row.get("progress") if row.get("progress") is not None else 0)
    except (TypeError, ValueError):
        progress = 0.0
    # CC 标准任务 progress 为 0~100；部分适配器偶见 0~1 小数，兼容判断
    if 0 < progress <= 1:
        progress *= 100
    return progress >= 99.999 or bool(row.get("completed"))


class _DownloaderInstanceProxy:
    def __init__(self, helper: "DownloaderHelper", downloader: Dict[str, Any]) -> None:
        self._helper = helper
        self._downloader = dict(downloader)
        self._uid = str(downloader.get("uid") or "")

    def _adapter(self):
        from app.modules.downloads.adapters.factory import downloader_adapter

        return downloader_adapter(self._downloader, timeout=20)

    def get_torrents(self, ids: Any = None, **kwargs: Any) -> Tuple[List[Dict[str, Any]], Any]:
        hashes: List[str] = []
        if isinstance(ids, (list, tuple, set)):
            hashes = [str(item) for item in ids if str(item).strip()]
        elif ids:
            hashes = [str(ids)]

        async def load() -> List[Dict[str, Any]]:
            adapter = self._adapter()
            rows: List[Dict[str, Any]] = []
            if hashes:
                for torrent_hash in hashes:
                    task = await adapter.find_task(torrent_hash)
                    if not task:
                        completed = _organizer_completed_task(torrent_hash)
                        if completed:
                            rows.append(completed)
                            continue
                        task = await adapter.find_task(torrent_hash.lower())
                    if task:
                        rows.append(_task_to_qb_like(task))
            else:
                tag = current_runtime().config_service.get_download_task_tag()
                tasks = await adapter.list_tasks(tag, include_completed=True, limit=500)
                rows = [_task_to_qb_like(task) for task in tasks or []]
            return rows

        try:
            rows = _run(load(), timeout=30)
            return _ExecutedTorrents(rows), None
        except Exception as exc:
            return _ExecutedTorrents([]), str(exc)

    def delete_torrents(self, delete_file: bool = True, ids: Any = None) -> bool:
        hashes = ids if isinstance(ids, (list, tuple, set)) else [ids]
        hashes = [str(item) for item in hashes if item]

        async def remove() -> None:
            adapter = self._adapter()
            for torrent_hash in hashes:
                await adapter.delete(torrent_hash, delete_files=bool(delete_file))

        try:
            _run(remove(), timeout=30)
            return True
        except Exception as exc:
            log_warning(f"删除下载任务失败 hash={hashes}: {exc}")
            return False

    def pause_torrents(self, ids: Any = None) -> bool:
        hashes = ids if isinstance(ids, (list, tuple, set)) else [ids]
        hashes = [str(item) for item in hashes if item]

        async def pause() -> None:
            adapter = self._adapter()
            for torrent_hash in hashes:
                await adapter.operate(torrent_hash, "pause")

        try:
            _run(pause(), timeout=30)
            return True
        except Exception as exc:
            log_warning(f"暂停下载任务失败 hash={hashes}: {exc}")
            return False

    def resume_torrents(self, ids: Any = None) -> bool:
        hashes = ids if isinstance(ids, (list, tuple, set)) else [ids]
        hashes = [str(item) for item in hashes if item]

        async def resume() -> None:
            adapter = self._adapter()
            for torrent_hash in hashes:
                await adapter.operate(torrent_hash, "resume")

        try:
            _run(resume(), timeout=30)
            return True
        except Exception as exc:
            log_warning(f"恢复下载任务失败 hash={hashes}: {exc}")
            return False

    def has_torrent(self, torrent_hash: str) -> Optional[bool]:
        """探测种子是否存在于该下载器；查询失败返回 None。"""
        target = str(torrent_hash or "").strip()
        if not target:
            return None
        hashes, error = self.get_torrents(ids=[target])
        if error:
            return None
        return bool(hashes)


class _DownloaderServiceProxy:
    def __init__(self, helper: "DownloaderHelper", downloader: Dict[str, Any]) -> None:
        self._helper = helper
        self._downloader = dict(downloader)
        self.type = str(downloader.get("type") or "qbittorrent")
        self.name = str(downloader.get("name") or downloader.get("type") or "下载器")
        self.instance = _DownloaderInstanceProxy(helper, downloader)
        self.id = str(downloader.get("uid") or "")


class DownloaderHelper:
    """MoviePilot DownloaderHelper 兼容：按名称/UID 枚举并操作 CC 已配置下载器。"""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self._runtime = current_runtime()

    def _downloaders(self) -> List[Dict[str, Any]]:
        try:
            data = self._runtime.config_service.get_downloaders(redact=False) or {}
        except Exception:
            return []
        try:
            from app.modules.downloads.plugin_registry import downloader_plugin_registry
        except Exception:
            downloader_plugin_registry = None
        items = []
        for item in data.get("items", []) or []:
            if not isinstance(item, dict):
                continue
            if not item.get("enabled", True):
                continue
            if downloader_plugin_registry is not None and not downloader_plugin_registry.is_registered(item.get("type")):
                continue
            config = item.get("config") if isinstance(item.get("config"), dict) else item
            base_url = str(config.get("base_url") or item.get("base_url") or "").strip()
            if not base_url:
                continue
            items.append(item)
        return items

    def get_services(self) -> Dict[str, _DownloaderServiceProxy]:
        result: Dict[str, _DownloaderServiceProxy] = {}
        for item in self._downloaders():
            proxy = _DownloaderServiceProxy(self, item)
            key = str(item.get("uid") or item.get("name") or "")
            if key:
                result[key] = proxy
        return result

    def get_service(self, name: Any = None, **kwargs: Any) -> Optional[_DownloaderServiceProxy]:
        if not name:
            return None
        services = self.get_services()
        target = str(name)
        if target in services:
            return services[target]
        for item in self._downloaders():
            if str(item.get("uid") or "") == target or str(item.get("name") or "") == target:
                return _DownloaderServiceProxy(self, item)
        # 未指定下载器或名称未命中（CC 任务可能只带 uid/类型）时回退首个可用下载器
        if target.lower() in {"default", "unknown", "none"}:
            items = self._downloaders()
            if items:
                return _DownloaderServiceProxy(self, items[0])
        for item in self._downloaders():
            if str(item.get("type") or "").lower() == target.lower():
                return _DownloaderServiceProxy(self, item)
        return None

    def list_tasks(self, limit: int = 200) -> List[Dict[str, Any]]:
        """列出全部下载器任务（带 media 订阅归属信息），供事件同步与下载待定巡检。"""
        try:
            from app.modules.downloads.downloader_service import DownloaderService

            service = DownloaderService(self._runtime.config_service)
        except Exception as exc:
            log_warning(f"初始化下载器服务失败: {exc}")
            return []
        items: List[Dict[str, Any]] = []
        offset = 0
        page = min(max(int(limit), 1), 200)
        while offset < max(int(limit), 1):
            try:
                result = _run(service.list_tasks(offset=offset, limit=page), timeout=60)
            except Exception as exc:
                log_warning(f"读取下载任务失败: {exc}")
                break
            batch = list((result or {}).get("items") or [])
            items.extend(batch)
            if len(batch) < page:
                break
            offset += page
            if len(items) >= 2000:
                break
        return items
