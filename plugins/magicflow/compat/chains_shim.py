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
from .sites_shim import SiteOper, _site_id_for, _uid_for_sid, _hostname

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


# ------------------------------------------------------------------ 媒体链（兼容占位）
class MediaChain:
    def recognize_media(self, *args: Any, **kwargs: Any) -> Any:
        return None

    def recognize_by_meta(self, *args: Any, **kwargs: Any) -> Any:
        return None

    def search(self, *args: Any, **kwargs: Any) -> Tuple[Any, List[Any]]:
        return None, []

    def search_medias(self, *args: Any, **kwargs: Any) -> List[Any]:
        return []


class TransferChain:
    def manual_transfer(self, **kwargs: Any) -> Tuple[bool, str]:
        del kwargs
        return False, "当前 CineCircuit 环境未启用 MoviePilot 整理链（整理请在 CineCircuit 媒体库完成）"


class SubscribeChain:
    def add(self, *args: Any, **kwargs: Any) -> Tuple[int, str]:
        del args, kwargs
        return 0, "当前 CineCircuit 环境未启用 MoviePilot 订阅链（请在 CineCircuit 订阅页订阅）"

    def _delete_subscription(self, sid: Any) -> bool:
        del sid
        return False


class MediaServerChain:
    def media_exists(self, *args: Any, **kwargs: Any) -> bool:
        return False


class DoubanChain:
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


class MediaServerHelper:
    def get_services(self, *args: Any, **kwargs: Any) -> Dict[str, Any]:
        out: Dict[str, Any] = {}
        try:
            data = rt.config_service().get_media_servers(redact=False) or {}
            items = data.get("items") if isinstance(data, dict) else data
            for it in items or []:
                if not isinstance(it, dict) or not it.get("enabled", True):
                    continue
                name = str(it.get("name") or it.get("uid") or "")
                inst = types.SimpleNamespace(
                    refresh_root_library=lambda *a, **k: True,
                )
                out[name] = types.SimpleNamespace(
                    name=name, type=str(it.get("provider") or ""),
                    instance=inst, config=it.get("config") or {},
                )
        except Exception:
            pass
        return out

    def get_service(self, *args: Any, **kwargs: Any) -> Any:
        return None


class OcrHelper:
    def get_captcha_text(self, image_url: str = "", cookie: Any = None, ua: Any = None,
                         **kwargs: Any) -> Optional[str]:
        del image_url, cookie, ua, kwargs
        return None


class PlaywrightHelper:
    def get_page_source(self, url: str = "", cookies: Any = None, ua: Any = None,
                        proxies: Any = None, timeout: Any = None, **kwargs: Any):
        del proxies, timeout, kwargs
        from .net_shim import RequestUtils

        try:
            res = RequestUtils(cookies=cookies, ua=ua, timeout=30).get_res(url)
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
