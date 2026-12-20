# -*- coding: utf-8 -*-
"""CineCircuit 本地数据桥接（供 MP 兼容层读取 CC 的订阅 / 媒体库 / 整理历史 / TMDB 配置）。

魔流移植版与 CineCircuit 同进程运行，可直接访问 ``cc.db``（SQLite）与 CC 的 ``ConfigService``。
本模块集中封装这些访问，避免 CC 兼容桩返回空导致魔流的「媒体库识别 / 已订阅判断 /
整理历史 / 下载历史 / 多源元数据」等功能退化。
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import time
import zlib
from typing import Any, Dict, Iterable, List, Optional, Tuple

from . import rt
from .rt import LOGGER

_LIB_CACHE: Dict[str, Any] = {"ts": 0.0, "rows": []}
_MAIN_CACHE: Dict[str, Any] = {"ts": 0.0, "data": {}}
_SUB_CACHE: Dict[str, Any] = {"ts": 0.0, "rows": []}


# ------------------------------------------------------------------ 基础 SQLite 访问
def db_path() -> str:
    base = os.environ.get("CINECIRCUIT_CONFIG_DIR") or "/config"
    return os.path.join(base, "cc.db")


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(db_path(), timeout=5)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout=5000")
    return conn


def query(sql: str, params: Iterable[Any] = ()) -> List[Dict[str, Any]]:
    try:
        conn = _connect()
        try:
            return [dict(row) for row in conn.execute(sql, tuple(params)).fetchall()]
        finally:
            conn.close()
    except Exception as err:  # noqa: BLE001
        try:
            LOGGER.debug(f"读取 cc.db 失败: {err}")
        except Exception:
            pass
        return []


def _main_config() -> Dict[str, Any]:
    now = time.time()
    if _MAIN_CACHE["data"] and now - float(_MAIN_CACHE["ts"]) < 60.0:
        return _MAIN_CACHE["data"]
    data: Dict[str, Any] = {}
    rows = query("select payload from application_config where key='main'")
    if rows:
        try:
            loaded = json.loads(rows[0].get("payload") or "{}")
            if isinstance(loaded, dict):
                data = loaded
        except Exception:
            data = {}
    _MAIN_CACHE.update(ts=now, data=data)
    return data


def tmdb_config() -> Dict[str, str]:
    """读取 CC 的 TMDB 配置（api_key / api_host / language / proxy）。未配置返回空 dict。"""
    system = _main_config().get("system") or {}
    sources = system.get("sources") or {}
    tmdb = sources.get("tmdb") or {}
    if not isinstance(tmdb, dict) or not tmdb.get("enabled", True):
        return {}
    cfg = tmdb.get("config") if isinstance(tmdb.get("config"), dict) else {}
    api_key = str(cfg.get("api_key") or "").strip()
    if not api_key:
        return {}
    return {
        "api_key": api_key,
        "api_host": str(cfg.get("api_host") or "api.tmdb.org").strip() or "api.tmdb.org",
        "language": str(cfg.get("language") or "zh-CN").strip() or "zh-CN",
        "proxy": str(system.get("proxy_server") or "").strip(),
    }


# ------------------------------------------------------------------ 名称 / 类型归一
def _norm_name(value: Any) -> str:
    text = str(value or "").strip().lower()
    if not text:
        return ""
    return re.sub(r"[\s\.\-_:：·,，、!！?？'\"“”‘’()（）\[\]【】]+", "", text)


def media_type_code(value: Any) -> str:
    text = str(getattr(value, "value", value) or "").strip().lower()
    if text in ("tv", "series", "show", "电视剧", "剧集", "动漫", "动画", "综艺", "纪录片"):
        return "tv"
    if text in ("movie", "film", "电影"):
        return "movie"
    if text in ("music", "音乐"):
        return "music"
    return text or ""


# ------------------------------------------------------------------ 媒体库（CC 已同步的库快照）
def _library_rows() -> List[Dict[str, Any]]:
    now = time.time()
    if _LIB_CACHE["rows"] and now - float(_LIB_CACHE["ts"]) < 120.0:
        return _LIB_CACHE["rows"]
    rows = query(
        "select name, normalized_name, item_type, production_year, season_number, media_server_id "
        "from media_server_library_items where item_type in ('movie','series')"
    )
    _LIB_CACHE.update(ts=now, rows=rows)
    return rows


def library_exists(title: Any = "", year: Any = "", mtype: Any = "") -> Optional[Dict[str, Any]]:
    """在 CC 媒体库同步快照中查找同名条目（电影 / 剧集）；命中返回条目 dict，否则 None。"""
    target = _norm_name(title)
    if not target:
        return None
    want = media_type_code(mtype)
    want_item = "series" if want == "tv" else ("movie" if want == "movie" else "")
    year_s = str(year or "").strip()
    best: Optional[Dict[str, Any]] = None
    best_score = -1
    for row in _library_rows():
        item_type = str(row.get("item_type") or "")
        if want_item and item_type != want_item:
            continue
        name_n = _norm_name(row.get("name"))
        norm_n = _norm_name(row.get("normalized_name"))
        if not name_n and not norm_n:
            continue
        exact = target == name_n or target == norm_n
        contain = bool(
            (name_n and (target in name_n or name_n in target))
            or (norm_n and (target in norm_n or norm_n in target))
        )
        if not exact and not contain:
            continue
        ry = str(row.get("production_year") or "").strip()
        # 同名但年份明确不一致 → 不是同一部作品（避免"流浪地球"误命中"流浪地球2/不同年份"）
        if year_s and ry and year_s != ry:
            continue
        score = 4 if exact else 2
        if year_s and ry:
            score += 3
        if score > best_score:
            best_score = score
            best = row
    # 命中门槛：精确同名（4），或包含匹配且年份一致（2+3）
    if best is not None and best_score >= 4:
        return best
    return None


# ------------------------------------------------------------------ 订阅（CC subscriptions）
def subscriptions() -> List[Dict[str, Any]]:
    now = time.time()
    if _SUB_CACHE["rows"] and now - float(_SUB_CACHE["ts"]) < 10.0:
        return _SUB_CACHE["rows"]
    rows: List[Dict[str, Any]] = []
    try:
        from app.modules.config.service import ConfigService

        loaded = ConfigService().get_subscriptions() or []
        rows = [r for r in loaded if isinstance(r, dict)]
    except Exception:
        rows = []
    if not rows:
        for r in query("select * from subscriptions order by position, created_at"):
            try:
                payload = json.loads(r.get("user_payload") or "{}")
            except Exception:
                payload = {}
            if not isinstance(payload, dict):
                payload = {}
            payload.update(
                {
                    "id": str(r.get("id") or ""),
                    "enabled": bool(r.get("enabled")),
                    "state": str(r.get("state") or ""),
                    "lifecycle_version": int(r.get("lifecycle_version") or 1),
                }
            )
            rows.append(payload)
    _SUB_CACHE.update(ts=now, rows=rows)
    return rows


def subscription_numeric_id(sub_id: Any) -> int:
    """CC 订阅 id 是 UUID 字符串；魔流的接口契约是 int id，这里做稳定数值映射。"""
    text = str(sub_id or "").strip()
    if not text:
        return 0
    if text.isdigit():
        return int(text)
    return int(zlib.crc32(text.encode("utf-8")) & 0x7FFFFFFF) or 1


def subscription_season_number(value: Any) -> int:
    if isinstance(value, int):
        return value
    m = re.search(r"\d+", str(value or ""))
    return int(m.group(0)) if m else 0


def owner_user() -> Tuple[int, str]:
    """CC 当前订阅/插件归属的用户（默认取订阅或 users 表第一条）。"""
    try:
        from app.modules.config.service import ConfigService

        for s in ConfigService().get_subscriptions() or []:
            if isinstance(s, dict):
                uid = int(s.get("owner_user_id") or 0)
                if uid:
                    return uid, str(s.get("username") or "admin")
    except Exception:
        pass
    rows = query("select id, username from users order by id limit 1")
    if rows:
        return int(rows[0].get("id") or 1), str(rows[0].get("username") or "admin")
    return 1, "admin"


# ------------------------------------------------------------------ 整理历史（organizer_history）
def organizer_history_by_hash(info_hash: Any) -> List[Dict[str, Any]]:
    h = str(info_hash or "").strip().lower()
    if not h:
        return []
    return query(
        "select id, info_hash, status, destination, item_name, source, media_type, created_at, "
        "source_id, detail from organizer_history where lower(info_hash)=? order by id",
        (h,),
    )


def organizer_history_recent(limit: int = 200) -> List[Dict[str, Any]]:
    try:
        n = max(1, min(1000, int(limit or 200)))
    except (TypeError, ValueError):
        n = 200
    return query(
        "select id, info_hash, status, destination, item_name, source, media_type, created_at, "
        f"source_id, detail from organizer_history where info_hash is not null and info_hash != '' "
        f"order by id desc limit {n}"
    )


# ------------------------------------------------------------------ 下载历史（整理历史 + 下载任务元数据）
def download_history_hashes(hashes: Iterable[Any]) -> List[str]:
    wanted = {str(h or "").strip().lower() for h in (hashes or []) if str(h or "").strip()}
    if not wanted:
        return []
    found = set()
    try:
        marks = ",".join("?" for _ in wanted)
        for row in query(
            f"select lower(info_hash) as h from organizer_history where lower(info_hash) in ({marks})",
            list(wanted),
        ):
            h = row.get("h")
            if h:
                found.add(str(h).lower())
    except Exception:
        pass
    try:
        for row in query("select resource_key from download_task_metadata"):
            rk = str(row.get("resource_key") or "")
            m = re.search(r":([0-9a-fA-F]{40})$", rk)
            if m:
                h = m.group(1).lower()
                if h in wanted:
                    found.add(h)
    except Exception:
        pass
    return sorted(found)


# ------------------------------------------------------------------ 媒体服务器配置
def media_servers() -> List[Dict[str, Any]]:
    try:
        data = rt.config_service().get_media_servers(redact=False) or {}
    except Exception:
        data = {}
    items = data.get("items") if isinstance(data, dict) else data
    out: List[Dict[str, Any]] = []
    for item in items or []:
        if isinstance(item, dict) and item.get("enabled", True):
            out.append(item)
    return out
