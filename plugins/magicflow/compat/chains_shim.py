# -*- coding: utf-8 -*-
"""MoviePilot 各类 Chain / Helper 兼容实现（多数能力由 CC 的 PT 搜索引擎直接提供）。"""
from __future__ import annotations

import asyncio
import base64
import json
import threading
import time
import types
from typing import Any, AsyncIterator, Dict, List, Optional, Tuple
from urllib.parse import urlparse

from . import rt
from .rt import LOGGER, host_state
from .sites_shim import MediaServerOper, SiteOper, _site_id_for, _uid_for_sid, _hostname, _normalize_domain

# ------------------------------------------------------------------ 专用事件循环
_LOOP_LOCK = threading.Lock()


def _loop_box() -> Dict[str, Any]:
    st = host_state()
    box = getattr(st, "async_box", None)
    if box is None:
        box = {"loop": None, "thread": None}
        st.async_box = box
    return box


def run_async(coro: Any, timeout: float = 90.0) -> Any:
    """在常驻后台事件循环里执行协程（同步调用方用）。"""
    with _LOOP_LOCK:
        box = _loop_box()
        loop = box.get("loop")
        if loop is None or loop.is_closed():
            loop = asyncio.new_event_loop()

            def _runner():
                asyncio.set_event_loop(loop)
                loop.run_forever()

            t = threading.Thread(target=_runner, name="magicflow-async", daemon=True)
            t.start()
            box["loop"] = loop
            box["thread"] = t
    future = asyncio.run_coroutine_threadsafe(coro, loop)
    try:
        return future.result(timeout=timeout)
    except BaseException:
        future.cancel()
        raise


def _explore_ctx() -> Any:
    from app.modules.explore.acquisition_service import AcquisitionExploreService

    return AcquisitionExploreService(rt.config_service())


def _flat_site(site: Dict[str, Any]) -> Dict[str, Any]:
    cfg = site.get("config") if isinstance(site.get("config"), dict) else {}
    flat = {**site, **cfg}
    flat["id"] = str(site.get("uid") or "") or str(flat.get("id") or "")
    flat["uid"] = str(site.get("uid") or "")
    flat["name"] = str(site.get("name") or flat.get("name") or "")
    flat.setdefault("enabled", bool(site.get("enabled", True)))
    return flat


def _cc_site_by_sid(sid: int) -> Optional[Dict[str, Any]]:
    uid = _uid_for_sid(int(sid))
    if not uid:
        return None
    return rt.get_cc_site(uid)


def _cc_site_by_domain(domain: str) -> Optional[Dict[str, Any]]:
    dom = _normalize_domain(domain)
    if not dom:
        return None
    for row in rt.cc_site_rows():
        cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
        row_dom = _normalize_domain(_hostname(cfg.get("base_url")) or row.get("domain") or "")
        if row_dom == dom or str(row.get("name") or "") == domain:
            return row
    return None


# ------------------------------------------------------------------ 条目转换
def _promo_factors(item: Dict[str, Any]) -> Tuple[float, float]:
    promotion = str(item.get("promotion") or "").upper()
    free = bool(item.get("free")) or "FREE" in promotion
    dv = 0.0 if free else 1.0
    uv = 1.0
    if not free:
        p = promotion.replace(" ", "")
        if p in ("50%", "50"):
            dv = 0.5
        elif p in ("30%", "30"):
            dv = 0.3
        elif "70%" in p:
            dv = 0.3
        elif "50%" in p:
            dv = 0.5
        elif "30%" in p:
            dv = 0.3
        if "2X" in p or "2x" in promotion:
            uv = 2.0
    else:
        if "2X" in promotion or "2x" in promotion:
            uv = 2.0
    return dv, uv


def _item_to_ti(item: Dict[str, Any], site_row: Dict[str, Any]) -> Dict[str, Any]:
    cfg = site_row.get("config") if isinstance(site_row.get("config"), dict) else {}
    base_url = str(cfg.get("base_url") or "").strip()
    try:
        sid = _site_id_for(str(site_row.get("uid") or ""))
    except Exception:
        sid = 0
    dv, uv = _promo_factors(item)
    title = str(item.get("title") or "")
    size = int(item.get("size_bytes") or 0)
    if not size:
        # 尝试解析 size 字符串（如 "1.21 GB"）
        size = _parse_size_text(str(item.get("size") or ""))
    return {
        "title": title,
        "description": str(item.get("subtitle") or ""),
        "size": float(size),
        "seeders": int(item.get("seeders") or 0),
        "peers": int(item.get("leechers") or 0),
        "site": int(sid or 0),
        "site_name": str(site_row.get("name") or item.get("site_name") or ""),
        "downloadvolumefactor": dv,
        "uploadvolumefactor": uv,
        "hit_and_run": bool(item.get("hit_and_run")),
        "enclosure": str(item.get("download_url") or item.get("detail_url") or ""),
        "page_url": str(item.get("detail_url") or ""),
        "site_cookie": cfg.get("cookie") or None,
        "site_ua": cfg.get("user_agent") or None,
        "site_proxy": bool(cfg.get("use_proxy")),
        "freedate": str(item.get("promotion_expires_at") or ""),
        "promotion": str(item.get("promotion") or ""),
        "category": str(item.get("category") or ""),
        "labels": list(item.get("site_tags") or []),
        "grabs": int(item.get("completed") or 0),
        "volume_factor": str(item.get("promotion") or ""),
        "date_elapsed": str(item.get("publish_time") or ""),
        "pubdate": str(item.get("publish_time") or ""),
        "hash": str(item.get("torrent_id") or ""),
        "torrent_id": str(item.get("torrent_id") or ""),
    }


def _parse_size_text(text: str) -> int:
    import re

    m = re.search(r"([\d.]+)\s*([KMGT]?i?B)", str(text or ""), re.I)
    if not m:
        return 0
    try:
        val = float(m.group(1))
    except ValueError:
        return 0
    unit = m.group(2).upper().replace("I", "")
    mult = {"B": 1, "KB": 1024, "MB": 1024 ** 2, "GB": 1024 ** 3, "TB": 1024 ** 4}.get(unit, 1)
    return int(val * mult)


def _ti_ns(ti: Dict[str, Any]) -> types.SimpleNamespace:
    return types.SimpleNamespace(**ti)


def _encode_source(site_id: int, keyword: str, search_id: str = "") -> str:
    raw = json.dumps([int(site_id), str(keyword or ""), str(search_id or ""), int(time.time())],
                     ensure_ascii=False)
    return base64.urlsafe_b64encode(raw.encode("utf-8")).decode("ascii")


def encode_source(site_id: int, keyword: str, search_id: str = "") -> str:
    return _encode_source(site_id, keyword, search_id)


def decode_source(source: str) -> Tuple[Any, str, str]:
    """MP 续页令牌解码（本环境用 base64(JSON 数组)）。"""
    try:
        raw = base64.urlsafe_b64decode(str(source or "").encode("ascii"))
        data = json.loads(raw.decode("utf-8"))
        if isinstance(data, (list, tuple)) and len(data) >= 2:
            return data[0], str(data[1] or ""), str(data[2] if len(data) > 2 else "")
    except Exception:
        pass
    return 0, "", ""


# ------------------------------------------------------------------ 搜索引擎调用
async def _engine_search_page(site_row: Dict[str, Any], keyword: str, page: int) -> Tuple[List[Dict[str, Any]], bool]:
    from app.modules.explore.pt_search.runtime import PtSiteRuntime

    flat = _flat_site(site_row)
    ctx = _explore_ctx()
    items, has_more = await PtSiteRuntime().search_page(ctx, flat, keyword, int(page or 0))
    return list(items or []), bool(has_more)


async def _engine_latest(site_row: Dict[str, Any]) -> List[Dict[str, Any]]:
    from app.modules.explore.pt_search.runtime import PtSiteRuntime

    flat = _flat_site(site_row)
    ctx = _explore_ctx()
    items = await PtSiteRuntime().refresh_latest(ctx, flat)
    return list(items or [])


def _search_site(site_row: Dict[str, Any], keyword: str, page: int = 0) -> Tuple[List[Dict[str, Any]], bool, Optional[str]]:
    try:
        items, has_more = run_async(_engine_search_page(site_row, keyword, page), timeout=45.0)
        return items, has_more, None
    except Exception as err:
        return [], False, str(err)


# ------------------------------------------------------------------ TorrentsChain
class TorrentsChain:
    def browse(self, domain: str = "", site_domain: str = "", page: int = 0,
               cat: Any = None, keyword: Any = None, **kwargs: Any) -> List[Any]:
        del cat, kwargs
        dom = domain or site_domain
        row = _cc_site_by_domain(dom)
        if row is None:
            return []
        try:
            items = run_async(_engine_latest(row), timeout=60.0)
        except Exception as err:
            try:
                LOGGER.warning(f"TorrentsChain.browse 失败({dom}): {err}")
            except Exception:
                pass
            return []
        # refresh_latest 无分页；page>0 返回空（让调用方停翻）
        if int(page or 0) > 0:
            return []
        keyword_l = str(keyword or "").strip().lower()
        out = []
        for it in items:
            if keyword_l and keyword_l not in str(it.get("title") or "").lower():
                continue
            ti = _item_to_ti(it, row)
            if not ti.get("enclosure"):
                continue
            out.append(_ti_ns(ti))
        return out

    def rss(self, domain: str = "", **kwargs: Any) -> List[Any]:
        del kwargs
        return self.browse(domain=domain)

    def search(self, *args: Any, **kwargs: Any) -> List[Any]:
        return []


# ------------------------------------------------------------------ SearchChain
class SearchChain:
    def search_by_title(self, keyword: str = "", sites: Any = None, mtype: Any = None,
                        page: int = 0, rule_groups: Any = None, cache_local: Any = None,
                        **kwargs: Any) -> List[Any]:
        del mtype, rule_groups, cache_local, kwargs
        try:
            site_ids = [int(s) for s in (sites or [])]
        except Exception:
            site_ids = []
        if not site_ids:
            return []
        out: List[Any] = []
        for sid in site_ids:
            row = _cc_site_by_sid(sid)
            if row is None:
                continue
            items, _more, err = _search_site(row, str(keyword or ""), int(page or 0))
            if err:
                continue
            for it in items:
                ti = _item_to_ti(it, row)
                if not ti.get("enclosure"):
                    continue
                out.append(types.SimpleNamespace(torrent_info=_ti_ns(ti)))
        return out

    async def search_page_events(self, params: Optional[Dict[str, Any]] = None) -> AsyncIterator[Dict[str, Any]]:
        params = dict(params or {})
        keyword = str(params.get("keyword") or "")
        page = int(params.get("page") or 0)
        source = str(params.get("source") or "")
        site_ids: List[int] = []
        if source:
            sid, kw, _search_id = decode_source(source)
            try:
                sid_int = int(sid or 0)
            except (TypeError, ValueError):
                sid_int = 0
            if sid_int:
                site_ids = [sid_int]
            if kw:
                keyword = kw
        else:
            raw_sites = params.get("sites") or []
            for s in raw_sites:
                try:
                    site_ids.append(int(s))
                except (TypeError, ValueError):
                    continue
        search_id = str(time.time())
        all_items: List[Dict[str, Any]] = []
        sources: List[Dict[str, Any]] = []
        loop = asyncio.get_running_loop()
        for sid in site_ids:
            row = _cc_site_by_sid(sid)
            if row is None:
                sources.append({
                    "source": _encode_source(sid, keyword, search_id),
                    "site_name": "",
                    "page": page, "can_continue": False,
                    "error": "站点不存在",
                })
                continue
            items, has_more, err = await loop.run_in_executor(
                None, _search_site, row, keyword, page
            )
            token = _encode_source(sid, keyword, search_id)
            sources.append({
                "source": token,
                "site_name": str(row.get("name") or ""),
                "page": page,
                "can_continue": bool(has_more),
                "error": err,
            })
            if err:
                continue
            for it in items:
                ti = _item_to_ti(it, row)
                if not ti.get("enclosure"):
                    continue
                all_items.append({"torrent_info": ti, "site_name": str(row.get("name") or "")})
        yield {
            "type": "replace",
            "sources": sources,
            "items": all_items,
            "total_items": len(all_items),
            "candidate_items": len(all_items),
        }
        yield {"type": "done", "sources": sources}


# ------------------------------------------------------------------ 媒体元数据（TMDB / Bangumi）
def _media_title_norm(value: Any) -> str:
    import re as _re

    return _re.sub(r"[\s·._\-:：/\\\[\]【】()（）]+", "", str(value or "")).casefold()


def _tmdb_media_info(data: Dict[str, Any], kind: str, media_id: str = "") -> Any:
    from .core_shim import MediaInfo, MediaSource, MediaType

    is_tv = str(kind or "").lower() == "tv"
    seasons: Dict[int, List[int]] = {}
    if is_tv:
        title = str(data.get("name") or data.get("original_name") or "")
        original = str(data.get("original_name") or title)
        year = str(data.get("first_air_date") or "")[:4]
        mtype = MediaType.TV
        for season in data.get("seasons") or []:
            if not isinstance(season, dict):
                continue
            try:
                sn = int(season.get("season_number") or 0)
                ec = int(season.get("episode_count") or 0)
            except (TypeError, ValueError):
                continue
            if ec > 0:
                seasons[sn] = list(range(1, ec + 1))
    else:
        title = str(data.get("title") or data.get("original_title") or "")
        original = str(data.get("original_title") or title)
        year = str(data.get("release_date") or "")[:4]
        mtype = MediaType.MOVIE
    poster = str(data.get("poster_path") or "")
    if poster and not poster.startswith(("http://", "https://")):
        poster = "https://image.tmdb.org/t/p/w500" + poster
    backdrop = str(data.get("backdrop_path") or "")
    if backdrop and not backdrop.startswith(("http://", "https://")):
        backdrop = "https://image.tmdb.org/t/p/w780" + backdrop
    tmdb_id = str(data.get("id") or media_id or "")
    external = data.get("external_ids") if isinstance(data.get("external_ids"), dict) else {}
    imdb_id = str(data.get("imdb_id") or external.get("imdb_id") or "")
    try:
        rating = float(data.get("vote_average") or 0.0)
    except (TypeError, ValueError):
        rating = 0.0
    try:
        popularity = float(data.get("popularity") or 0.0)
    except (TypeError, ValueError):
        popularity = 0.0
    return MediaInfo(
        type=mtype,
        title=title,
        original_title=original,
        year=year,
        media_source=MediaSource.TMDB,
        media_id=tmdb_id,
        tmdb_id=tmdb_id,
        imdb_id=imdb_id,
        vote_average=rating,
        rating=rating,
        overview=str(data.get("overview") or ""),
        poster_path=poster,
        backdrop_path=backdrop,
        seasons=seasons,
        popularity=popularity,
    )


def _tmdb_get(path: str, params: Optional[Dict[str, Any]] = None, timeout: float = 15.0) -> Optional[Dict[str, Any]]:
    from . import ccdata
    from .net_shim import RequestUtils

    cfg = ccdata.tmdb_config()
    if not cfg:
        return None
    q = {str(k): v for k, v in (params or {}).items() if v is not None}
    q["api_key"] = cfg["api_key"]
    q.setdefault("language", cfg["language"])
    url = f"https://{cfg['api_host']}/3{path}"
    proxies = {"http": cfg["proxy"], "https": cfg["proxy"]} if cfg.get("proxy") else None
    try:
        data = RequestUtils(timeout=timeout, proxies=proxies).get_json(url, params=q)
        return data if isinstance(data, dict) else None
    except Exception as err:  # noqa: BLE001
        try:
            LOGGER.debug(f"TMDB 请求失败 {path}: {err}")
        except Exception:
            pass
        return None


def _candidate_score(info: Any, title_norm: str, year: str, kind: str) -> float:
    """候选与查询的匹配打分。标题完全不匹配返回负数（调用方直接丢弃）。"""

    cand_title = _media_title_norm(getattr(info, "title", ""))
    cand_original = _media_title_norm(getattr(info, "original_title", ""))
    names = {name for name in (cand_title, cand_original) if name}
    match = 0.0
    if title_norm and title_norm in names:
        match = 6.0
    elif title_norm and any(title_norm in name or name in title_norm for name in names):
        match = 2.0
    if match <= 0:
        return -999.0
    score = match
    cand_year = str(getattr(info, "year", "") or "")[:4]
    if year and cand_year:
        score += 3.0 if year == cand_year else -2.0
    mtype = str(getattr(getattr(info, "type", None), "value", None) or getattr(info, "type", "") or "")
    if kind == "tv":
        score += 2.0 if mtype in ("电视剧", "TV", "tv", "动漫", "综艺", "纪录片") else -1.5
    elif kind == "movie":
        score += 2.0 if mtype in ("电影", "Movie", "movie") else -1.5
    if getattr(info, "media_id", None):
        score += 1.0
    try:
        score += min(1.0, max(0.0, float(getattr(info, "popularity", 0.0) or 0.0)) / 1000.0)
    except (TypeError, ValueError):
        pass
    return score


def _tmdb_search(
    title: str,
    limit: int = 10,
    *,
    year: Any = None,
    kind: str = "",
) -> List[Any]:
    want = max(1, int(limit or 10))
    year_text = str(year or "").strip()[:4]
    kinds = [kind] if kind in ("tv", "movie") else ["tv", "movie"]
    out: List[Any] = []
    for current in kinds:
        data = _tmdb_get(
            f"/search/{current}",
            {"query": title, "include_adult": "false", "page": 1},
        )
        for row in (data or {}).get("results") or []:
            if not isinstance(row, dict):
                continue
            info = _tmdb_media_info(row, current)
            if getattr(info, "title", ""):
                out.append(info)
    title_norm = _media_title_norm(title)
    out.sort(key=lambda info: -_candidate_score(info, title_norm, year_text, kind))
    return out[:want]


def _tmdb_detail(media_id: str, mtype: Any = None) -> Any:
    from .core_shim import MediaType

    mt = str(getattr(mtype, "value", mtype) or "").strip()
    low = mt.casefold()
    want = ""
    if mt in (MediaType.TV.value, "TV", "tv", "剧集", "动漫", "动画", "综艺", "纪录片") or low in (
        "tv", "series", "show", "anime", "documentary", "电视剧"
    ):
        want = "tv"
    elif mt in (MediaType.MOVIE.value, "Movie", "movie", "电影") or low in ("movie", "film", "电影"):
        want = "movie"
    attempts = [want] if want else ["tv", "movie"]
    for kind in attempts:
        data = _tmdb_get(f"/{kind}/{media_id}", {"append_to_response": "external_ids"})
        if not data or data.get("success") is False:
            continue
        if kind == "tv" and not (data.get("name") or data.get("original_name")):
            continue
        if kind == "movie" and not (data.get("title") or data.get("original_title")):
            continue
        return _tmdb_media_info(data, kind, str(media_id))
    return None


_BGM_UA = "magicflow-cinecircuit/1.0 (CineCircuit plugin)"


def _bangumi_media_info(data: Dict[str, Any], media_id: str = "") -> Any:
    from .core_shim import MediaInfo, MediaSource, MediaType

    images = data.get("images") if isinstance(data.get("images"), dict) else {}
    poster = str(images.get("large") or images.get("common") or images.get("medium") or "")
    rating_obj = data.get("rating") if isinstance(data.get("rating"), dict) else {}
    try:
        rating = float(rating_obj.get("score") or data.get("score") or 0.0)
    except (TypeError, ValueError):
        rating = 0.0
    try:
        eps = int(data.get("eps") or data.get("total_episodes") or 0)
    except (TypeError, ValueError):
        eps = 0
    seasons = {1: list(range(1, eps + 1))} if eps > 0 else {}
    return MediaInfo(
        type=MediaType.TV,
        title=str(data.get("name_cn") or data.get("name") or ""),
        original_title=str(data.get("name") or ""),
        year=str(data.get("date") or data.get("air_date") or "")[:4],
        media_source=MediaSource.BANGUMI,
        media_id=str(data.get("id") or media_id or ""),
        bangumi_id=str(data.get("id") or media_id or ""),
        vote_average=rating,
        rating=rating,
        overview=str(data.get("summary") or data.get("short_summary") or ""),
        poster_path=poster,
        seasons=seasons,
    )


def _bangumi_search(title: str, limit: int = 10) -> List[Any]:
    from urllib.parse import quote as _quote

    from .net_shim import RequestUtils

    want = max(1, int(limit or 10))
    url = "https://api.bgm.tv/search/subject/" + _quote(str(title or ""))
    data = RequestUtils(headers={"User-Agent": _BGM_UA}, timeout=15).get_json(
        url, params={"type": 2, "responseGroup": "medium", "max_results": want}
    )
    items: List[Any] = []
    if isinstance(data, dict):
        items = data.get("list") or []
    elif isinstance(data, list):
        items = data
    out: List[Any] = []
    title_norm = _media_title_norm(title)
    for it in items:
        if not isinstance(it, dict):
            continue
        info = _bangumi_media_info(it, str(it.get("id") or ""))
        if info.title:
            out.append(info)
    out.sort(key=lambda info: -_candidate_score(info, title_norm, "", "tv"))
    return out[:want]


def _bangumi_detail(media_id: str) -> Any:
    from .net_shim import RequestUtils

    data = RequestUtils(headers={"User-Agent": _BGM_UA}, timeout=15).get_json(
        f"https://api.bgm.tv/v0/subjects/{media_id}"
    )
    if not isinstance(data, dict):
        return None
    return _bangumi_media_info(data, str(media_id))


_DOUBAN_HEADERS = {
    "Referer": "https://movie.douban.com/",
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
    ),
}


def _douban_proxies() -> Optional[Dict[str, str]]:
    try:
        proxy = rt.cc_proxy_url()
    except Exception:
        proxy = ""
    return {"http": proxy, "https": proxy} if proxy else None


def _douban_search(title: str, limit: int = 10) -> List[Any]:
    from .core_shim import MediaInfo, MediaSource, MediaType
    from .net_shim import RequestUtils

    want = max(1, int(limit or 10))
    data = RequestUtils(
        headers=_DOUBAN_HEADERS, timeout=10, proxies=_douban_proxies()
    ).get_json("https://movie.douban.com/j/subject_suggest", params={"q": str(title or "")})
    out: List[Any] = []
    for row in data if isinstance(data, list) else []:
        if not isinstance(row, dict):
            continue
        sid = str(row.get("id") or "").strip()
        name = str(row.get("title") or row.get("sub_title") or "").strip()
        if not sid or not name:
            continue
        is_tv = str(row.get("type") or "").casefold() in ("tv", "series", "show")
        out.append(MediaInfo(
            type=MediaType.TV if is_tv else MediaType.MOVIE,
            title=name,
            original_title=str(row.get("sub_title") or name),
            year=str(row.get("year") or "")[:4],
            media_source=MediaSource.DOUBAN,
            media_id=sid,
            douban_id=sid,
            poster_path=str(row.get("img") or ""),
            seasons={},
        ))
        if len(out) >= want:
            break
    return out


def _douban_detail(media_id: str, mtype: Any = None) -> Any:
    from .core_shim import MediaInfo, MediaSource, MediaType
    from .net_shim import RequestUtils

    mid = str(media_id or "").strip()
    if not mid:
        return None
    mt = str(getattr(mtype, "value", mtype) or "").casefold()
    kinds = []
    if mt in ("电视剧", "tv", "series", "动漫", "综艺", "纪录片"):
        kinds = ["tv", "movie"]
    elif mt in ("电影", "movie", "film"):
        kinds = ["movie", "tv"]
    else:
        kinds = ["movie", "tv"]
    for kind in kinds:
        data = RequestUtils(
            headers=_DOUBAN_HEADERS, timeout=10, proxies=_douban_proxies()
        ).get_json(
            f"https://m.douban.com/rexxar/api/v2/{kind}/{mid}",
            params={"ck": "", "for_mobile": "1"},
        )
        if not isinstance(data, dict) or not data.get("title"):
            continue
        rating_obj = data.get("rating") if isinstance(data.get("rating"), dict) else {}
        try:
            rating = float(rating_obj.get("value") or 0.0)
        except (TypeError, ValueError):
            rating = 0.0
        pic = data.get("pic") if isinstance(data.get("pic"), dict) else {}
        poster = str(pic.get("large") or pic.get("normal") or "")
        seasons: Dict[int, List[int]] = {}
        try:
            episodes = int(data.get("episodes_count") or 0)
        except (TypeError, ValueError):
            episodes = 0
        if kind == "tv" and episodes > 0:
            seasons = {1: list(range(1, episodes + 1))}
        return MediaInfo(
            type=MediaType.TV if kind == "tv" else MediaType.MOVIE,
            title=str(data.get("title") or ""),
            original_title=str(data.get("original_title") or data.get("title") or ""),
            year=str(data.get("year") or "")[:4],
            media_source=MediaSource.DOUBAN,
            media_id=mid,
            douban_id=mid,
            vote_average=rating,
            rating=rating,
            overview=str(data.get("intro") or ""),
            poster_path=poster,
            seasons=seasons,
        )
    return None


def _meta_fields(meta: Any) -> Dict[str, str]:
    from .core_shim import MetaInfo

    title = ""
    year = ""
    season = 0
    episode = 0
    kind = ""
    source = ""
    media_id = ""
    if isinstance(meta, str):
        parsed = MetaInfo(meta)
        return _meta_fields(parsed)
    if isinstance(meta, dict):
        title = str(meta.get("title") or meta.get("name") or "").strip()
        year = str(meta.get("year") or "")[:4]
        try:
            season = int(meta.get("season") or 0)
            episode = int(meta.get("episode") or 0)
        except (TypeError, ValueError):
            season = episode = 0
        source = str(meta.get("media_source") or "").strip().lower()
        media_id = str(meta.get("media_id") or "").strip()
        kind = str(meta.get("kind") or "").strip().lower()
    elif meta is not None:
        title = str(getattr(meta, "title", "") or getattr(meta, "name", "") or "").strip()
        year = str(getattr(meta, "year", "") or "")[:4]
        try:
            season = int(getattr(meta, "season", 0) or 0)
            episode = int(getattr(meta, "episode", 0) or 0)
        except (TypeError, ValueError):
            season = episode = 0
        source_value = getattr(meta, "media_source", None)
        source = str(getattr(source_value, "value", source_value) or "").strip().lower()
        media_id = str(getattr(meta, "media_id", "") or "").strip()
        mtype = getattr(meta, "type", None)
        mtext = str(getattr(mtype, "value", mtype) or "").strip().casefold()
        if season or episode or mtext in ("电视剧", "tv", "series", "剧集", "动漫", "综艺", "纪录片"):
            kind = "tv"
        elif mtext in ("电影", "movie", "film"):
            kind = "movie" if not getattr(meta, "org_string", "") else ""
        if not title:
            org = str(getattr(meta, "org_string", "") or "")
            if org:
                parsed = MetaInfo(org)
                title = parsed.title
                year = year or str(parsed.year or "")
                if parsed.season or parsed.episode:
                    kind = "tv"
    return {
        "title": title,
        "year": year,
        "season": str(season),
        "episode": str(episode),
        "kind": kind,
        "source": source,
        "media_id": media_id,
    }


def _best_media_candidate(results: List[Any], title: str, year: str = "", kind: str = "") -> Any:
    title_norm = _media_title_norm(title)
    best = None
    best_score = -1e9
    for info in results or []:
        score = _candidate_score(info, title_norm, str(year or "")[:4], kind)
        if score > best_score:
            best, best_score = info, score
    return best if best_score >= 4.0 else None


def _sort_media_infos(results: List[Any]) -> List[Any]:
    return sorted(
        results or [],
        key=lambda info: -float(getattr(info, "popularity", 0.0) or 0.0),
    )


class MediaChain:
    """多源媒体识别（TMDB / Bangumi，数据源取 CC 的 TMDB 配置）。"""

    def search(self, title: str = "", media_source: Any = None, limit: int = 10,
               **kwargs: Any) -> Tuple[Any, List[Any]]:
        del kwargs
        src = str(getattr(media_source, "value", media_source) or "").strip().lower()
        name = str(title or "").strip()
        if not name:
            return None, []
        try:
            if src in ("themoviedb", "tmdb"):
                return None, _tmdb_search(name, limit)
            if src == "bangumi":
                return None, _bangumi_search(name, limit)
            if src == "douban":
                return None, _douban_search(name, limit)
        except Exception as err:  # noqa: BLE001
            try:
                LOGGER.debug(f"MediaChain.search({src}) 失败: {err}")
            except Exception:
                pass
        return None, []

    def recognize_media(self, media_source: Any = None, media_id: Any = None,
                        mtype: Any = None, meta: Any = None, **kwargs: Any) -> Any:
        src = str(getattr(media_source, "value", media_source) or "").strip().lower()
        mid = str(media_id or "").strip()
        if meta is not None and not mid:
            fields = _meta_fields(meta)
            title = fields["title"]
            if not title:
                return None
            if not src or src in ("themoviedb", "tmdb"):
                return self.recognize_by_meta(meta)
            if src == "bangumi":
                return _best_media_candidate(
                    _bangumi_search(title, 10), title, fields["year"], "tv"
                )
            if src == "douban":
                return _best_media_candidate(
                    _douban_search(title, 10), title, fields["year"], fields["kind"]
                )
            return None
        if mid:
            if src in ("themoviedb", "tmdb"):
                return _tmdb_detail(mid, mtype)
            if src == "bangumi":
                return _bangumi_detail(mid)
            if src == "douban":
                return _douban_detail(mid, mtype)
            return None
        tmdb_id = str(
            kwargs.get("tmdbid") or kwargs.get("tmdb_id") or kwargs.get("themoviedb_id") or ""
        ).strip()
        imdb_id = str(kwargs.get("imdbid") or kwargs.get("imdb_id") or "").strip()
        bangumi_id = str(kwargs.get("bangumi_id") or kwargs.get("bangumiid") or "").strip()
        douban_id = str(kwargs.get("doubanid") or kwargs.get("douban_id") or "").strip()
        if tmdb_id:
            return _tmdb_detail(tmdb_id, mtype)
        if douban_id:
            return _douban_detail(douban_id, mtype)
        if imdb_id:
            data = _tmdb_get(f"/find/{imdb_id}", {"external_source": "imdb_id"})
            if data:
                tv_rows = [row for row in (data.get("tv_results") or []) if isinstance(row, dict)]
                movie_rows = [row for row in (data.get("movie_results") or []) if isinstance(row, dict)]
                mt = str(getattr(mtype, "value", mtype) or "").casefold()
                prefer_tv = mt in ("电视剧", "tv", "series", "anime")
                groups = [("tv", tv_rows), ("movie", movie_rows)]
                if not prefer_tv:
                    groups = [("movie", movie_rows), ("tv", tv_rows)]
                for kind, rows in groups:
                    if rows:
                        return _tmdb_media_info(rows[0], kind)
            return None
        if bangumi_id:
            return _bangumi_detail(bangumi_id)
        return None

    def recognize_by_meta(self, meta: Any = None, **kwargs: Any) -> Any:
        del kwargs
        if meta is None:
            return None
        fields = _meta_fields(meta)
        title = fields["title"]
        if not title:
            return None
        if fields["source"] in ("themoviedb", "tmdb", "bangumi") and fields["media_id"]:
            direct = self.recognize_media(
                media_source=fields["source"], media_id=fields["media_id"], mtype=meta.get("type") if isinstance(meta, dict) else getattr(meta, "type", None)
            )
            if direct is not None:
                return direct
        results = _tmdb_search(title, 10, year=fields["year"] or None, kind=fields["kind"])
        return _best_media_candidate(results, title, fields["year"], fields["kind"])

    def search_medias(self, meta: Any = None, **kwargs: Any) -> List[Any]:
        fields = _meta_fields(meta if meta is not None else kwargs.get("title") or "")
        title = fields["title"]
        if not title and meta is not None:
            title = str(meta or "").strip()
        if not title:
            return []
        results = _tmdb_search(title, 20, year=fields["year"] or None, kind=fields["kind"])
        return _sort_media_infos(results)


class TransferChain:
    def manual_transfer(self, **kwargs: Any) -> Tuple[bool, str]:
        del kwargs
        return False, "当前 CineCircuit 环境未启用 MoviePilot 整理链（整理请在 CineCircuit 媒体库完成）"


# ------------------------------------------------------------------ CC 订阅写入桥接
def _cc_subscribe(payload: Dict[str, Any], uid: int, username: str) -> Dict[str, Any]:
    """在 CC 中创建订阅（走 CC 官方 upsert 服务：自动识别 TMDB 身份并写库）。"""
    from app.integration.subscription_upsert import create_subscription_upsert_service
    from app.modules.explore.discover_service import DiscoverMediaService

    cs = rt.config_service()
    discover = DiscoverMediaService(cs)
    service = create_subscription_upsert_service(cs, discover)

    async def _run() -> Dict[str, Any]:
        saved = await service.upsert(
            payload,
            current_user={"id": int(uid), "username": str(username or "admin")},
            owner_user_id=int(uid),
        )
        return saved if isinstance(saved, dict) else {}

    return run_async(_run(), timeout=90.0)


def _cc_delete_subscription(sub_uuid: str) -> bool:
    """删除 CC 订阅（ConfigService.delete_subscription）。"""
    from app.modules.config.service import ConfigService

    async def _run() -> bool:
        return bool(ConfigService().delete_subscription(str(sub_uuid)))

    try:
        return bool(run_async(_run(), timeout=30.0))
    except Exception as err:  # noqa: BLE001
        try:
            LOGGER.warning(f"删除 CC 订阅失败: {err}")
        except Exception:
            pass
        return False


class SubscribeChain:
    """CC 订阅桥接：add → ConfigService upsert（自动识别）；_delete_subscription → 删除订阅。"""

    def add(self, title: str = "", year: Any = "", mtype: Any = None, season: Any = None,
            **kwargs: Any) -> Tuple[int, str]:
        del kwargs
        from . import ccdata

        name = str(title or "").strip()
        if not name:
            return 0, "无标题"
        code = ccdata.media_type_code(mtype) or "tv"
        try:
            season_no = int(season) if season is not None and str(season).strip().isdigit() else 1
        except (TypeError, ValueError):
            season_no = 1
        try:
            for sub in ccdata.subscriptions():
                if (str(sub.get("title") or "").strip() == name
                        and ccdata.subscription_season_number(sub.get("season")) == season_no
                        and str(sub.get("media_type") or code) == code):
                    return ccdata.subscription_numeric_id(sub.get("id")), "订阅已存在"
        except Exception:
            pass
        try:
            uid, username = ccdata.owner_user()
            payload: Dict[str, Any] = {
                "title": name,
                "year": str(year or "").strip(),
                "media_type": code,
                "owner_user_id": uid,
                "username": username,
            }
            if code == "tv":
                payload["season"] = season_no
            saved = _cc_subscribe(payload, uid, username)
            sub_id = str(saved.get("id") or "")
            if not sub_id:
                return 0, "CC 未返回订阅 id"
            try:
                ccdata._SUB_CACHE["ts"] = 0.0
            except Exception:
                pass
            return ccdata.subscription_numeric_id(sub_id), "订阅成功"
        except Exception as err:  # noqa: BLE001
            return 0, str(err)

    def _delete_subscription(self, sid: Any) -> bool:
        from . import ccdata

        key = str(sid or "").strip()
        if not key:
            return False
        target = ""
        try:
            for sub in ccdata.subscriptions():
                if (str(sub.get("id") or "") == key
                        or str(ccdata.subscription_numeric_id(sub.get("id"))) == key):
                    target = str(sub.get("id") or "")
                    break
        except Exception:
            target = ""
        if not target and not key.isdigit():
            target = key
        if not target:
            return False
        ok = _cc_delete_subscription(target)
        try:
            ccdata._SUB_CACHE["ts"] = 0.0
        except Exception:
            pass
        return ok


class MediaServerChain:
    def media_exists(self, *args: Any, **kwargs: Any) -> bool:
        mi = args[0] if args else kwargs.get("mediainfo")
        if mi is None:
            return False
        try:
            return bool(
                MediaServerOper().exists(
                    mtype=getattr(mi, "type", None),
                    title=getattr(mi, "title", None),
                    year=getattr(mi, "year", None),
                )
            )
        except Exception:  # noqa: BLE001
            return False


# ------------------ 豆瓣榜单（推荐甄别「榜单/热映」排除）
_DOUBAN_CHARTS: Dict[str, Any] = {"down_until": 0.0}


def _douban_chart(kind: str, tag: str, limit: int = 50) -> List[Any]:
    if time.time() < float(_DOUBAN_CHARTS.get("down_until") or 0.0):
        return []
    from .core_shim import MediaSource
    from .net_shim import RequestUtils

    key = "chart:" + kind + ":" + tag
    st = host_state()
    cache = getattr(st, "douban_chart_cache", None)
    if cache is None:
        cache = st.douban_chart_cache = {}
    hit = cache.get(key)
    if hit and time.time() - float(hit[0]) < 600.0:
        return list(hit[1])
    proxies = None
    try:
        p = rt.cc_proxy_url()
        if p:
            proxies = {"http": p, "https": p}
    except Exception:
        proxies = None
    out: List[Any] = []
    try:
        data = RequestUtils(
            headers={"Referer": "https://movie.douban.com/"}, timeout=8, proxies=proxies
        ).get_json(
            "https://movie.douban.com/j/search_subjects",
            params={"type": kind, "tag": tag, "sort": "recommend",
                    "page_limit": max(1, int(limit or 50)), "page_start": 0},
        )
        for it in (data or {}).get("subjects") or []:
            if not isinstance(it, dict):
                continue
            try:
                rating = float(it.get("rate") or 0)
            except (TypeError, ValueError):
                rating = 0.0
            out.append(types.SimpleNamespace(
                douban_id=str(it.get("id") or ""),
                title=str(it.get("title") or ""),
                year="",
                rating=rating,
                media_source=MediaSource.DOUBAN,
                media_id=str(it.get("id") or ""),
            ))
    except Exception as err:  # noqa: BLE001
        try:
            LOGGER.debug(f"豆瓣榜单抓取失败 {kind}/{tag}: {err}")
        except Exception:
            pass
    if out:
        cache[key] = (time.time(), out)
    else:
        # 失败/空结果：短时间熔断，避免每次推荐轮询都卡 8 秒超时 × 6 个榜单
        _DOUBAN_CHARTS["down_until"] = time.time() + 300.0
    return out


class DoubanChain:
    """豆瓣榜单（推荐甄别用「是否在榜单/热映」）。"""

    def movie_top250(self, *args: Any, **kwargs: Any) -> List[Any]:
        return _douban_chart("movie", "豆瓣Top250", 100)

    def movie_showing(self, *args: Any, **kwargs: Any) -> List[Any]:
        return _douban_chart("movie", "正在热映", 30)

    def movie_hot(self, *args: Any, **kwargs: Any) -> List[Any]:
        return _douban_chart("movie", "热门", 50)

    def tv_hot(self, *args: Any, **kwargs: Any) -> List[Any]:
        return _douban_chart("tv", "热门", 50)

    def tv_weekly_chinese(self, *args: Any, **kwargs: Any) -> List[Any]:
        return _douban_chart("tv", "国产剧", 50)

    def tv_weekly_global(self, *args: Any, **kwargs: Any) -> List[Any]:
        return _douban_chart("tv", "欧美剧", 50)

    def __getattr__(self, name: str) -> Any:
        def _empty(*args: Any, **kwargs: Any) -> List[Any]:
            return []

        return _empty


# ------------------------------------------------------------------ 其它 Helper
class TorrentHelper:
    def download_torrent(self, url: str = "", cookie: Any = None, ua: Any = None,
                         referer: Any = None, proxy: bool = False,
                         cache_invalid: bool = False, **kwargs: Any):
        del proxy, cache_invalid, kwargs
        from .net_shim import RequestUtils

        try:
            req = RequestUtils(cookies=cookie, ua=ua, referer=referer, timeout=40)
            res = req.get_res(url)
            if res is None:
                return None, None, "", [], "请求失败"
            if res.status_code != 200:
                return None, res.content, "", [], f"HTTP {res.status_code}"
            return None, res.content, "", [], None
        except Exception as err:
            return None, None, "", [], str(err)


def _cc_refresh_media_server(uid: str) -> bool:
    """触发 CC 的媒体服务器库刷新（MediaServerService.refresh_library）。"""
    try:
        from app.modules.media.media_server_service import MediaServerService

        svc = MediaServerService(rt.config_service())
        run_async(svc.refresh_library(str(uid), None), timeout=90.0)
        return True
    except Exception as err:  # noqa: BLE001
        try:
            LOGGER.warning(f"刷新 CC 媒体服务器失败({uid}): {err}")
        except Exception:
            pass
        return False


class MediaServerHelper:
    """CC 媒体服务器（Emby / 飞牛影视等）适配：refresh_root_library 走 CC 的刷新逻辑。"""

    def get_services(self, *args: Any, **kwargs: Any) -> Dict[str, Any]:
        del args, kwargs
        out: Dict[str, Any] = {}
        try:
            from . import ccdata

            for it in ccdata.media_servers():
                uid = str(it.get("uid") or it.get("name") or "")
                name = str(it.get("name") or uid)
                provider = str(it.get("provider") or "")
                inst = types.SimpleNamespace(
                    refresh_root_library=(lambda *a, _uid=uid, **k: _cc_refresh_media_server(_uid)),
                )
                out[name] = types.SimpleNamespace(
                    name=name, type=provider, instance=inst, config=it.get("config") or {},
                )
        except Exception:  # noqa: BLE001
            pass
        return out

    def get_service(self, name: Any = None, **kwargs: Any) -> Any:
        del kwargs
        services = self.get_services()
        if not services:
            return None
        if not name:
            return next(iter(services.values()))
        target = str(name).strip()
        if target in services:
            return services[target]
        lowered = target.lower()
        for svc in services.values():
            if (
                str(getattr(svc, "name", "") or "").lower() == lowered
                or str(getattr(svc, "type", "") or "").lower() == lowered
            ):
                return svc
        return None


class OcrHelper:
    """验证码 OCR：下载图片后交给与宿主同口径的 OCR 服务（OCR_HOST/captcha/image）。"""

    def get_captcha_text(self, image_url: str = "", cookie: Any = None, ua: Any = None,
                         **kwargs: Any) -> Optional[str]:
        del kwargs
        if not image_url:
            return None
        try:
            from .net_shim import RequestUtils
            try:
                from app.runtime.settings import get_runtime_setting  # noqa: WPS433
                host = str(get_runtime_setting("OCR_HOST") or "")
            except Exception:
                try:
                    from .net_shim import get_runtime_setting  # noqa: WPS433
                    host = str(get_runtime_setting("OCR_HOST") or "")
                except Exception:
                    host = ""
            host = (host or "https://movie-pilot.org").rstrip("/")
            img_res = RequestUtils(cookies=cookie, ua=ua, timeout=25).get_res(image_url)
            if img_res is None or getattr(img_res, "status_code", 0) != 200 or not getattr(img_res, "content", None):
                return None
            ocr_res = RequestUtils(ua=ua or "", timeout=30).post_res(
                host + "/captcha/image", data=img_res.content,
                headers={"Content-Type": "application/octet-stream"},
            )
            if ocr_res is None or getattr(ocr_res, "status_code", 0) != 200:
                return None
            try:
                payload = ocr_res.json()
            except Exception:
                payload = json.loads(getattr(ocr_res, "text", "{}") or "{}")
            text = str((payload or {}).get("result") or "").strip()
            return text or None
        except Exception:  # noqa: BLE001
            return None


class PlaywrightHelper:
    def get_page_source(self, url: str = "", cookies: Any = None, ua: Any = None,
                        proxies: Any = None, timeout: Any = None, **kwargs: Any):
        del kwargs
        from .net_shim import RequestUtils

        try:
            res = RequestUtils(cookies=cookies, ua=ua, timeout=timeout or 30).get_res(url)
            if res is None:
                return ""
            return res.text or ""
        except Exception:
            return ""


class PluginManager:
    @property
    def running_plugins(self) -> Dict[str, Any]:
        mf = host_state().mf
        return {"MagicFlow": mf} if mf is not None else {}


class _ToolBase:
    """``app.agent.tools.base.MoviePilotTool`` 的占位基类。"""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self.args = args
        self.kwargs = kwargs


MoviePilotTool = _ToolBase
