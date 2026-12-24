# -*- coding: utf-8 -*-
"""B站探索插件（CineCircuit 探索源扩展）。

参考 CineCircuit 内置 explore-menu 的探索源协议实现：
在「探索」中新增「哔哩哔哩」来源，浏览番剧/国创/电影/电视剧/纪录片/综艺片库，
并通过 TMDB 匹配作品身份以便订阅等后续操作。
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

import httpx

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)
from app.modules.plugins.runtime_services import http_client

from .identity import resolve as resolve_identity
from .manifest import manifest
from .titles import annotate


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
    return _required_field_errors(context.config)


SOURCES = {"bilibili": "哔哩哔哩"}

SEASON_TYPES = {
    "anime": 1,      # 番剧
    "movie": 2,      # 电影
    "documentary": 3,  # 纪录片
    "guochuang": 4,  # 国创
    "tv": 5,         # 电视剧
    "variety": 7,    # 综艺
}
CATEGORIES = {
    "anime": "番剧",
    "guochuang": "国创",
    "movie": "电影",
    "tv": "电视剧",
    "documentary": "纪录片",
    "variety": "综艺",
}
SEARCH_TYPES = {
    "anime": "media_bangumi",
    "guochuang": "media_bangumi",
    "movie": "media_ft",
    "tv": "media_ft",
    "documentary": "media_ft",
    "variety": "media_ft",
}
PAGE_SIZE = 20
CATALOG_URL = "https://api.bilibili.com/pgc/season/index/result"
SEARCH_URL = "https://api.bilibili.com/x/web-interface/search/type"

BILI_HOME = "https://www.bilibili.com/"


def _buvid_id(context: PluginContext) -> str:
    """获取（缓存）buvid3 cookie：B 站搜索接口在无 buvid 时高频请求容易返回 412。"""
    key = "bili-buvid:v1"
    cached = _cached(context, key)
    value = str((cached or {}).get("data") or "") if isinstance(cached, dict) else ""
    if value and time.time() - float((cached or {}).get("time") or 0) < 3 * 86400:
        return value
    return ""


def _remember_buvid(context: PluginContext, value: str) -> None:
    if value:
        _remember(context, "bili-buvid:v1", {"time": time.time(), "data": value}, 3 * 86400)


async def _fetch_with_buvid(context: PluginContext, url: str, params: dict[str, Any], headers: dict[str, str]) -> "httpx.Response":
    """请求 B 站接口：带 buvid3 Cookie，若仍遇到 412 则以新 buvid 重试一次。"""
    buvid = _buvid_id(context)
    headers_with_cookie = dict(headers)
    async with http_client(timeout=12, follow_redirects=True) as client:
        if not buvid:
            try:
                home = await client.get(BILI_HOME, headers=headers)
                buvid = home.cookies.get("buvid3") or ""
                _remember_buvid(context, buvid)
            except Exception:  # noqa: BLE001
                buvid = ""
        if buvid:
            headers_with_cookie["Cookie"] = f"buvid3={buvid}"
        for attempt in range(2):
            resp = await client.get(url, params=params, headers=headers_with_cookie)
            if resp.status_code == 412 and attempt == 0:
                # 412 风控：清掉旧 buvid 重新匿名获取后重试一次
                try:
                    home = await client.get(BILI_HOME, headers=headers)
                    buvid = home.cookies.get("buvid3") or buvid
                    _remember_buvid(context, buvid)
                    headers_with_cookie["Cookie"] = f"buvid3={buvid}"
                except Exception:  # noqa: BLE001
                    pass
                await asyncio.sleep(1.2)
                continue
            resp.raise_for_status()
            return resp
    return resp


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36"
    ),
    "Referer": "https://www.bilibili.com/",
    "Origin": "https://www.bilibili.com",
    "Accept": "application/json, text/plain, */*",
}
SORT_OPTIONS = [
    {"label": "追番人数", "value": "3"},
    {"label": "播放数量", "value": "2"},
    {"label": "最高评分", "value": "4"},
    {"label": "更新时间", "value": "1"},
]


def _definition(label: str, options: List[Dict[str, str]], default: str = "") -> Dict[str, Any]:
    return {"label": label, "default": default, "options": options}


def _https(url: Any) -> str:
    text = str(url or "")
    if text.startswith("//"):
        return "https:" + text
    return text.replace("http://", "https://", 1) if text.startswith("http://") else text


def _rating(value: Any) -> float:
    try:
        return float(str(value or "0").strip() or 0)
    except (TypeError, ValueError):
        return 0.0


def _remember(context: PluginContext, key: str, value: Any, ttl: int) -> None:
    def _set_with_ttl() -> None:
        try:
            context.state.set(key, value, ttl_seconds=ttl)
        except TypeError:
            context.state.set(key, value)

    try:
        write = getattr(context.state, "set_cache", None)
        if callable(write):
            write(
                key,
                value,
                prefix=key.split(":")[0] + ":",
                max_entries=256,
                max_bytes=8 * 1024**2,
                ttl_seconds=ttl,
            )
        else:
            _set_with_ttl()
    except Exception:  # noqa: BLE001
        try:
            _set_with_ttl()
        except Exception:  # noqa: BLE001
            pass


def _cached(context: PluginContext, key: str) -> Any:
    try:
        entry = context.state.get(key, {})
        expected = str if key == "bili-buvid:v1" else dict
        if not isinstance(entry, dict) or not isinstance(entry.get("data"), expected):
            return {}
        timestamp = float(entry.get("time") or 0)
        if not 0 < timestamp <= time.time():
            return {}
        return {"time": timestamp, "data": entry["data"]}
    except Exception:  # noqa: BLE001
        return {}


def response(items: List[Dict[str, Any]], page: int, message: str, *, mode: str = "live", data: Dict[str, Any] | None = None) -> Dict[str, Any]:
    data = data or {}
    return {
        "items": items,
        "page": page,
        "count": len(items),
        "total": int(data.get("total") or len(items)),
        "has_more": bool(data.get("has_more")),
        "options": {"catalog_filters": data["filters"]} if "filters" in data else {},
        "source_status": {"mode": mode, "message": message},
    }


class BilibiliExplorePlugin(PluginBase):
    """B站探索：在探索页中浏览哔哩哔哩片库。"""

    api_action_timeouts = {"explore": 58}
    manifest = manifest

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    async def run(self, context: PluginContext) -> Dict[str, Any]:
        return {"status": "completed", "message": "请在探索页面选择哔哩哔哩浏览，无需定时执行"}

    # ------------------------------------------------------------ API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        if request.action != "explore" or request.method != "POST":
            raise KeyError("不支持的探索操作")
        payload = request.payload if isinstance(request.payload, dict) else {}
        source = str(payload.get("source") or "")
        if source not in SOURCES or context.config.get(source + "_visible", True) is not True:
            raise ValueError("该来源已隐藏或不存在")
        kind = str(payload.get("media_type") or "anime")
        if kind not in CATEGORIES:
            raise ValueError("请选择有效的片库频道")
        if payload.get("operation") == "resolve":
            return await self._resolve(payload, context, kind)
        try:
            page = max(1, min(500, int(payload.get("page") or 1)))
        except (TypeError, ValueError, OverflowError) as error:
            raise ValueError("页码无效") from error
        filters = payload.get("filters") or {}
        if not isinstance(filters, dict) or len(filters) > 24:
            raise ValueError("筛选条件无效")
        if any(
            not re.fullmatch(r"[A-Za-z_0-9]{1,64}", str(k)) or not isinstance(v, str) or len(v) > 128
            for k, v in filters.items()
        ):
            raise ValueError("筛选条件无效")
        keyword = str(payload.get("keyword") or "").strip()[:80]
        try:
            async with asyncio.timeout(26):
                if keyword:
                    data = await self._search(context, kind, page, keyword)
                else:
                    sort_value = str(filters.get("sort") or payload.get("sort") or "3")
                    data = await self._catalog(context, kind, page, sort_value)
            rows: List[Dict[str, Any]] = []
            identity = f"plugin:{self.manifest.id}:{source}"
            for original in data["items"]:
                row = annotate(original)
                row.update(
                    id=identity + ":" + row["platform_id"],
                    source_key=identity,
                    source_id=row["platform_id"],
                    catalog_source=identity,
                    source_label=SOURCES[source],
                    media_identity={"source": identity, "id": row["platform_id"]},
                    media_type="movie" if kind == "movie" else "tv",
                    catalog_type=kind,
                    type_label=CATEGORIES[kind],
                    identity_pending=True,
                )
                rows.append(row)
            return response(rows, page, "哔哩哔哩片库，筛选和排序由平台处理", data=data)
        except (ValueError, RuntimeError, TimeoutError, OSError, httpx.HTTPError, TypeError, KeyError):
            return response([], page, "哔哩哔哩片库暂不可用，请稍后重试", mode="error")

    # ------------------------------------------------------------ 片库
    async def _catalog(self, context: PluginContext, kind: str, page: int, sort_value: str) -> Dict[str, Any]:
        if sort_value not in {"1", "2", "3", "4"}:
            sort_value = "3"
        signature = hashlib.sha256(json.dumps([kind, sort_value], sort_keys=True).encode()).hexdigest()
        cache_key = "bili-catalog:v1:" + signature + ":" + str(page)
        cached = _cached(context, cache_key)
        if cached and time.time() - cached.get("time", 0) < 600:
            return cached["data"]
        season_type = SEASON_TYPES[kind]
        params = {
            "season_type": season_type,
            "st": season_type,
            "type": 1,
            "page": page,
            "size": PAGE_SIZE,
            "order": int(sort_value),
            "sort": 0,
        }
        resp = await _fetch_with_buvid(context, CATALOG_URL, params, HEADERS)
        payload = resp.json()
        if payload.get("code") != 0:
            raise ValueError(f"哔哩哔哩片库请求失败: {payload.get('message') or payload.get('code')}")
        data = payload.get("data") or {}
        rows: List[Dict[str, Any]] = []
        for item in data.get("list") or []:
            if not isinstance(item, dict):
                continue
            pid = item.get("season_id") or item.get("media_id")
            if not pid:
                continue
            cover = _https(item.get("cover") or "")
            overview_parts = []
            if item.get("subTitle"):
                overview_parts.append(str(item["subTitle"]))
            if item.get("index_show"):
                overview_parts.append(f"状态：{item['index_show']}")
            if item.get("badge"):
                overview_parts.append(f"标识：{item['badge']}")
            rows.append(
                {
                    "platform_id": str(pid),
                    "title": str(item.get("title") or "").strip(),
                    "poster": cover,
                    "year": "",
                    "overview": "；".join(overview_parts),
                    "platform_url": str(item.get("link") or ""),
                    "rating": _rating(item.get("score")),
                }
            )
        has_more = bool(data.get("has_next"))
        total = page * PAGE_SIZE + 1 if has_more else (page - 1) * PAGE_SIZE + len(rows)
        result = {
            "items": rows,
            "has_more": has_more,
            "total": total,
            "filters": {"sort": _definition("排序", SORT_OPTIONS, "3")},
        }
        _remember(context, cache_key, {"time": time.time(), "data": result}, 600)
        return result

    # ------------------------------------------------------------ 搜索
    async def _search(self, context: PluginContext, kind: str, page: int, keyword: str) -> Dict[str, Any]:
        cache_key = "bili-search:v1:" + hashlib.sha256(
            json.dumps([kind, keyword, page], ensure_ascii=False).encode()
        ).hexdigest()
        cached = _cached(context, cache_key)
        if cached and time.time() - cached.get("time", 0) < 300:
            return cached["data"]
        params = {
            "search_type": SEARCH_TYPES[kind],
            "keyword": keyword,
            "page": page,
            "page_size": PAGE_SIZE,
        }
        resp = await _fetch_with_buvid(context, SEARCH_URL, params, HEADERS)
        payload = resp.json()
        if payload.get("code") != 0:
            raise ValueError("哔哩哔哩搜索接口暂时不可用，请清空关键词后浏览片库")
        data = payload.get("data") or {}
        raw_items = data.get("result") or []
        rows: List[Dict[str, Any]] = []
        for item in raw_items:
            if not isinstance(item, dict):
                continue
            pid = item.get("season_id") or item.get("media_id")
            if not pid:
                continue
            title = re.sub(r"<[^>]+>", "", str(item.get("title") or "")).strip()
            cover = _https(item.get("cover") or "")
            org_title = re.sub(r"<[^>]+>", "", str(item.get("org_title") or "")).strip()
            desc = re.sub(r"<[^>]+>", "", str(item.get("desc") or "")).strip()
            pub_year = ""
            pub_display = ""
            raw_pubtime = item.get("pubtime")
            if raw_pubtime not in (None, ""):
                pub_text = str(raw_pubtime).strip()
                if re.fullmatch(r"(?:19|20)\d{2}(?:-\d{1,2}(?:-\d{1,2})?)?", pub_text):
                    pub_year = pub_text[:4]
                    pub_display = pub_text
                else:
                    try:
                        ts = int(raw_pubtime)
                        if ts > 0:
                            dt = datetime.fromtimestamp(ts, tz=timezone(timedelta(hours=8)))
                            pub_year = dt.strftime("%Y")
                            pub_display = dt.strftime("%Y-%m-%d")
                    except (TypeError, ValueError, OSError, OverflowError):
                        if re.match(r"^(?:19|20)\d{2}", pub_text):
                            pub_year = pub_text[:4]
                            pub_display = pub_text
            desc_parts = []
            if org_title:
                desc_parts.append(org_title)
            if desc:
                desc_parts.append(desc)
            if pub_display:
                desc_parts.append(f"发行：{pub_display}")
            if item.get("areas"):
                desc_parts.append(f"地区：{item['areas']}")
            rows.append(
                {
                    "platform_id": str(pid),
                    "title": title,
                    "poster": cover,
                    "year": pub_year,
                    "overview": "；".join(desc_parts),
                    "platform_url": str(item.get("url") or item.get("goto_url") or ""),
                    "rating": _rating(
                        (item.get("media_score") or {}).get("score")
                        if isinstance(item.get("media_score"), dict)
                        else item.get("media_score")
                    ),
                }
            )
        has_more = page < int(data.get("numPages") or 0)
        total = int(data.get("numResults") or len(rows))
        result = {
            "items": rows,
            "has_more": has_more,
            "total": total,
            "filters": {"sort": _definition("排序", SORT_OPTIONS, "3")},
        }
        _remember(context, cache_key, {"time": time.time(), "data": result}, 300)
        return result

    # ------------------------------------------------------------ 身份解析
    async def _resolve(self, payload: Dict[str, Any], context: PluginContext, kind: str) -> Dict[str, Any]:
        item = payload.get("item")
        if not isinstance(item, dict) or item.get("source_key") != f"plugin:{self.manifest.id}:bilibili":
            raise ValueError("媒体来源无效")
        matched = await self._resolve_cached(context, item, kind)
        if not matched:
            return response([], 1, "未能唯一匹配 TMDB 作品，请在媒体搜索中确认后订阅", mode="unmatched")
        resolved = {
            key: value
            for key, value in {**item, **matched}.items()
            if not key.startswith(("include_", "_include_"))
        }
        for key in ("poster", "overview", "rating"):
            if item.get(key):
                resolved[key] = item[key]
        resolved["catalog_title"] = item.get("catalog_title") or item.get("title")
        resolved["catalog_year"] = item.get("catalog_year") or item.get("year")
        if matched.get("season_identity"):
            resolved["season_year"] = matched["season_identity"].get("year") or ""
        if resolved.get("requested_season") and resolved.get("media_type") == "tv":
            resolved["series_title"] = matched.get("title") or resolved["title"]
        if matched.get("season_identity") and not matched["season_identity"].get("year"):
            resolved["identity_warnings"] = ["目标季缺少完整播出年份，已按唯一作品及真实季集资料选中，请确认。"]
        resolved["identity_pending"] = False
        resolved["media_identity"] = {"source": matched["source_key"], "id": matched["source_id"]}
        return response([resolved], 1, "已匹配 TMDB 媒体身份")

    @staticmethod
    async def _resolve_cached(context: PluginContext, item: Dict[str, Any], kind: str) -> Any:
        matched = None
        try:
            async with asyncio.timeout(54):
                key = "bili-match:v1:" + hashlib.sha256(
                    json.dumps([kind, item], sort_keys=True, default=str).encode()
                ).hexdigest()
                saved = _cached(context, key) or {}
                if isinstance(saved, dict) and time.time() - float(saved.get("time") or 0) < 3600:
                    matched = saved.get("data")
                if not matched:
                    matched = await resolve_identity(context, item, kind)
                    if (
                        matched
                        and not matched.get("identity_warnings")
                        and matched.get("resolution_method") == "catalog_metadata_match"
                    ):
                        _remember(context, key, {"time": time.time(), "data": matched}, 3600)
        except TimeoutError:
            matched = None
        return matched
