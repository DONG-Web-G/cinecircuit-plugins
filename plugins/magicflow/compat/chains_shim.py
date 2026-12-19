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
from .sites_shim import MediaServerOper, SiteOper, _site_id_for, _uid_for_sid, _hostname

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
    return asyncio.run_coroutine_threadsafe(coro, loop).result(timeout=timeout)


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
    dom = str(domain or "").strip().lower()
    if not dom:
        return None
    for row in rt.cc_site_rows():
        cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
        if _hostname(cfg.get("base_url")) == dom or str(row.get("name") or "") == domain:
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
                out.append(types.SimpleNamespace(torrent_info=ti))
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


def _tmdb_search(title: str, limit: int = 10) -> List[Any]:
    from .core_shim import MediaSource, MediaType

    out: List[Any] = []
    want = max(1, int(limit or 10))
    for kind in ("tv", "movie"):
        data = _tmdb_get(f"/search/{kind}", {"query": title, "include_adult": "false", "page": 1})
        for r in (data or {}).get("results") or []:
            if not isinstance(r, dict):
                continue
            if kind == "tv":
                name = r.get("name") or r.get("original_name") or ""
                year = str(r.get("first_air_date") or "")[:4]
                mtype = MediaType.TV
            else:
                name = r.get("title") or r.get("original_title") or ""
                year = str(r.get("release_date") or "")[:4]
                mtype = MediaType.MOVIE
            out.append(types.SimpleNamespace(
                title=str(name or ""), year=year, type=mtype,
                media_id=str(r.get("id") or ""), media_source=MediaSource.TMDB,
                seasons={}, original_title=str(r.get("original_name") or r.get("original_title") or ""),
                rating=r.get("vote_average") or 0,
            ))
            if len(out) >= want:
                return out
    return out


def _tmdb_detail(media_id: str, mtype: Any = None) -> Any:
    from .core_shim import MediaSource, MediaType

    mt = str(getattr(mtype, "value", mtype) or "")
    is_tv = mt in ("电视剧", "TV", "tv", "剧集", "动漫", "动画", "综艺", "纪录片")
    if mt and not is_tv:
        data = _tmdb_get(f"/movie/{media_id}")
        if not data:
            return None
        return types.SimpleNamespace(
            title=str(data.get("title") or ""), year=str(data.get("release_date") or "")[:4],
            type=MediaType.MOVIE, media_id=str(media_id), media_source=MediaSource.TMDB, seasons={},
        )
    data = _tmdb_get(f"/tv/{media_id}")
    if not data and not mt:
        data = _tmdb_get(f"/movie/{media_id}")
        if not data:
            return None
        return types.SimpleNamespace(
            title=str(data.get("title") or ""), year=str(data.get("release_date") or "")[:4],
            type=MediaType.MOVIE, media_id=str(media_id), media_source=MediaSource.TMDB, seasons={},
        )
    if not data:
        return None
    seasons: Dict[int, List[int]] = {}
    for s in data.get("seasons") or []:
        try:
            sn = int(s.get("season_number") or 0)
            ec = int(s.get("episode_count") or 0)
        except (TypeError, ValueError):
            continue
        if ec > 0:
            seasons[sn] = list(range(1, ec + 1))
    return types.SimpleNamespace(
        title=str(data.get("name") or data.get("original_name") or ""),
        year=str(data.get("first_air_date") or "")[:4],
        type=MediaType.TV, media_id=str(media_id), media_source=MediaSource.TMDB, seasons=seasons,
    )


_BGM_UA = "magicflow-cinecircuit/1.0 (CineCircuit plugin)"


def _bangumi_search(title: str, limit: int = 10) -> List[Any]:
    from urllib.parse import quote as _quote

    from .core_shim import MediaSource, MediaType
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
    for it in items[:want]:
        if not isinstance(it, dict):
            continue
        out.append(types.SimpleNamespace(
            title=str(it.get("name_cn") or it.get("name") or ""),
            year=str(it.get("air_date") or "")[:4],
            type=MediaType.TV, media_id=str(it.get("id") or ""),
            media_source=MediaSource.BANGUMI, seasons={},
        ))
    return out


def _bangumi_detail(media_id: str) -> Any:
    from .core_shim import MediaSource, MediaType
    from .net_shim import RequestUtils

    data = RequestUtils(headers={"User-Agent": _BGM_UA}, timeout=15).get_json(
        f"https://api.bgm.tv/v0/subjects/{media_id}"
    )
    if not isinstance(data, dict):
        return None
    try:
        eps = int(data.get("eps") or data.get("total_episodes") or 0)
    except (TypeError, ValueError):
        eps = 0
    seasons = {1: list(range(1, eps + 1))} if eps > 0 else {}
    return types.SimpleNamespace(
        title=str(data.get("name_cn") or data.get("name") or ""),
        year=str(data.get("date") or "")[:4],
        type=MediaType.TV, media_id=str(media_id), media_source=MediaSource.BANGUMI, seasons=seasons,
    )


class MediaChain:
    """多源媒体识别（TMDB / Bangumi，数据源取 CC 的 TMDB 配置；豆瓣源按顺序跳过）。"""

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
        except Exception as err:  # noqa: BLE001
            try:
                LOGGER.debug(f"MediaChain.search({src}) 失败: {err}")
            except Exception:
                pass
        return None, []

    def recognize_media(self, media_source: Any = None, media_id: Any = None, mtype: Any = None,
                        **kwargs: Any) -> Any:
        del kwargs
        src = str(getattr(media_source, "value", media_source) or "").strip().lower()
        mid = str(media_id or "").strip()
        if not mid:
            return None
        try:
            if src in ("themoviedb", "tmdb"):
                return _tmdb_detail(mid, mtype)
            if src == "bangumi":
                return _bangumi_detail(mid)
        except Exception as err:  # noqa: BLE001
            try:
                LOGGER.debug(f"MediaChain.recognize_media({src}) 失败: {err}")
            except Exception:
                pass
        return None

    def recognize_by_meta(self, *args: Any, **kwargs: Any) -> Any:
        del args, kwargs
        return None

    def search_medias(self, *args: Any, **kwargs: Any) -> List[Any]:
        del args, kwargs
        return []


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

    def get_service(self, *args: Any, **kwargs: Any) -> Any:
        del args, kwargs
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
