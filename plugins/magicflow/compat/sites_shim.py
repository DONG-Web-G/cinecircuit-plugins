# -*- coding: utf-8 -*-
"""站点/媒体库等运维类兼容实现：Site / SiteOper / SitesHelper / DirectoryHelper 等。"""
from __future__ import annotations

import json
import sqlite3
import threading
import time
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from . import rt
from .rt import LOGGER, cc_site_rows, get_cc_site, host_state, kv_store

DEFAULT_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
)

_SITE_ID_LOCK = threading.RLock()


def _site_table_conn():
    base = host_state().ensure_dirs()
    conn = sqlite3.connect(str(base / "kv.db"), timeout=20, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS mp_site_ids (uid TEXT PRIMARY KEY, sid INTEGER UNIQUE)"
    )
    return conn


def _site_id_for(uid: str) -> int:
    uid = str(uid or "")
    if not uid:
        return 0
    with _SITE_ID_LOCK:
        try:
            conn = _site_table_conn()
            row = conn.execute("SELECT sid FROM mp_site_ids WHERE uid=?", (uid,)).fetchone()
            if row:
                conn.close()
                return int(row[0])
            cur = conn.execute("SELECT COALESCE(MAX(sid), 0) FROM mp_site_ids")
            nxt = int(cur.fetchone()[0] or 0) + 1
            conn.execute("INSERT INTO mp_site_ids(uid, sid) VALUES(?,?)", (uid, nxt))
            conn.commit()
            conn.close()
            return nxt
        except Exception:
            # 极端情况下退化为稳定散列整数
            return (abs(hash(uid)) % 900000000) + 1000000000


def _uid_for_sid(sid: int) -> Optional[str]:
    try:
        conn = _site_table_conn()
        row = conn.execute("SELECT uid FROM mp_site_ids WHERE sid=?", (int(sid),)).fetchone()
        conn.close()
        return str(row[0]) if row else None
    except Exception:
        return None


def _hostname(url: Any) -> str:
    try:
        u = str(url or "").strip()
        if not u:
            return ""
        if "://" not in u:
            u = "http://" + u
        return (urlparse(u).hostname or "").lower()
    except Exception:
        return ""


def _normalize_domain(domain: Any) -> str:
    """站点域名归一（如 kp.m-team.cc / *.m-team.io → m-team.cc）。"""
    dom = str(domain or "").strip().lower()
    if not dom:
        return ""
    if "://" in dom:
        dom = _hostname(dom)
    if dom == "m-team.io" or dom.endswith(".m-team.io") or dom == "m-team.cc" or dom.endswith(".m-team.cc"):
        return "m-team.cc"
    return dom


class Site:
    """MP 站点对象（由 CC 的站点实例适配而来）。"""

    def __init__(self, **kwargs: Any) -> None:
        self.id: int = int(kwargs.get("id") or 0)
        self.uid: str = str(kwargs.get("uid") or "")
        self.name: str = str(kwargs.get("name") or "")
        self.domain: str = str(kwargs.get("domain") or "")
        self.url: str = str(kwargs.get("url") or "")
        self.cookie: str = str(kwargs.get("cookie") or "")
        self.apikey: str = str(kwargs.get("apikey") or "")
        self.passkey: str = str(kwargs.get("passkey") or "")
        self.rss: str = str(kwargs.get("rss") or "")
        self.ua: str = str(kwargs.get("ua") or "")
        self.timeout: float = float(kwargs.get("timeout") or 15)
        self.proxy: bool = bool(kwargs.get("proxy"))
        self.enabled: bool = bool(kwargs.get("enabled", True))
        self.is_active: bool = bool(kwargs.get("enabled", True))
        self.provider: str = str(kwargs.get("provider") or "pt")

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def __repr__(self) -> str:  # pragma: no cover
        return f"Site(id={self.id}, name={self.name!r}, domain={self.domain!r})"


def _row_to_site(row: Dict[str, Any]) -> Site:
    cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
    uid = str(row.get("uid") or "")
    base_url = str(cfg.get("base_url") or "").strip()
    domain = _normalize_domain(_hostname(base_url) or row.get("domain") or "")
    return Site(
        id=_site_id_for(uid),
        uid=uid,
        name=str(row.get("name") or domain or uid),
        domain=domain,
        url=base_url,
        cookie=str(cfg.get("cookie") or ""),
        apikey=str(cfg.get("api_key") or ""),
        passkey=str(cfg.get("passkey") or ""),
        rss=str(cfg.get("rss") or ""),
        ua=str(cfg.get("user_agent") or ""),
        timeout=cfg.get("timeout") or 15,
        proxy=bool(cfg.get("use_proxy")),
        enabled=bool(row.get("enabled", True)),
        provider=str(row.get("provider") or "pt"),
    )


class SiteOper:
    """MP ``SiteOper`` 同构：数据源是 CC 的 PT 站点实例配置。"""

    def list(self) -> List[Site]:
        out: List[Site] = []
        for row in cc_site_rows():
            try:
                out.append(_row_to_site(row))
            except Exception:
                continue
        return out

    def get(self, site_id: Any) -> Optional[Site]:
        try:
            sid = int(site_id or 0)
        except (TypeError, ValueError):
            return None
        uid = _uid_for_sid(sid)
        if uid:
            row = get_cc_site(uid)
            if row is not None:
                return _row_to_site(row)
        for site in self.list():
            if site.id == sid:
                return site
        return None

    def get_by_domain(self, domain: str) -> Optional[Site]:
        dom = _normalize_domain(domain)
        if not dom:
            return None
        for site in self.list():
            if site.domain == dom or (site.domain and site.domain.endswith("." + dom)) or (
                dom.endswith("." + site.domain) if site.domain else False
            ):
                return site
        return None

    # ---- 写操作：回写到 CC 站点实例配置（尽力而为） ----
    def update(self, site_id: Any, payload: Dict[str, Any]) -> Optional[Site]:
        try:
            sid = int(site_id or 0)
        except (TypeError, ValueError):
            return None
        uid = _uid_for_sid(sid)
        if not uid:
            return None
        row = get_cc_site(uid)
        if row is None:
            return None
        cfg = dict(row.get("config") or {})
        changed = False
        mapping = {
            "cookie": "cookie",
            "ua": "user_agent",
            "user_agent": "user_agent",
            "apikey": "api_key",
            "api_key": "api_key",
            "passkey": "passkey",
            "rss": "rss",
            "timeout": "timeout",
            "proxy": "use_proxy",
        }
        for k, v in dict(payload or {}).items():
            ck = mapping.get(k)
            if ck:
                cfg[ck] = v
                changed = True
        if not changed:
            return self.get(sid)
        saved = _update_cc_site(uid, cfg)
        if saved:
            rt.site_cache_clear()
            return self.get(sid)
        return None

    def get_userdata_latest(self) -> List[Dict[str, Any]]:
        """由 CC 站点 last_check 快照构造「站点最新用户数据」行列表。"""
        rows: List[Dict[str, Any]] = []
        for row in cc_site_rows():
            cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
            lc = cfg.get("last_check") if isinstance(cfg.get("last_check"), dict) else {}
            data = lc.get("data") if isinstance(lc.get("data"), dict) else {}
            acct_obj = lc.get("account_statistics") if isinstance(lc.get("account_statistics"), dict) else {}
            acct = acct_obj.get("values") if isinstance(acct_obj.get("values"), dict) else acct_obj
            acct = acct if isinstance(acct, dict) else {}

            def pick(*names: str) -> Any:
                for src in (acct, data):
                    for nm in names:
                        v = src.get(nm)
                        if v not in (None, ""):
                            return v
                return None

            checked_at = lc.get("checked_at") or acct_obj.get("attempted_at") or 0
            try:
                updated_time = time.strftime(
                    "%Y-%m-%d %H:%M:%S", time.localtime(float(checked_at))
                ) if checked_at else ""
                updated_day = time.strftime("%Y-%m-%d", time.localtime(float(checked_at))) if checked_at else ""
            except Exception:
                updated_time = updated_day = ""
            base_url = str(cfg.get("base_url") or "")
            rows.append({
                "domain": _normalize_domain(_hostname(base_url) or row.get("domain") or ""),
                "name": str(row.get("name") or ""),
                "username": pick("username", "user_name") or "",
                "userid": pick("user_id", "uid") or "",
                "user_level": pick("user_level", "level", "user_class") or "",
                "join_at": pick("join_at", "joined_at") or "",
                "seeding": pick("seeding_count", "seeding") or 0,
                "seeding_info": acct.get("seeding_info") or data.get("seeding_info") or [],
                "uploaded": pick("uploaded") or 0,
                "downloaded": pick("downloaded") or 0,
                "ratio": pick("ratio") or 0,
                "bonus": pick("bonus") if pick("bonus") is not None else 0,
                "updated_day": updated_day,
                "updated_time": updated_time,
            })
        return rows

    def success(self, domain: str = "", seconds: int = 0, **kwargs: Any) -> bool:
        del domain, seconds, kwargs
        return True

    def update_userdata(self, *args: Any, **kwargs: Any) -> Any:
        return None


def _update_cc_site(uid: str, new_cfg: Dict[str, Any]) -> bool:
    """把修改后的站点 config 写回 CC。

    CC 的站点实例存在应用配置 JSON 里；优先尝试 ConfigService 的公开写入方法，
    没有再走底层配置存储（直接修改 application_config 的 main 负载）。
    """
    try:
        cs = rt.config_service()
        for name in ("upsert_source_instance", "update_source_instance", "save_source_instance"):
            fn = getattr(cs, name, None)
            if not callable(fn):
                continue
            try:
                fn(uid, {"config": new_cfg})
                return True
            except TypeError:
                try:
                    fn(provider="pt", uid=uid, config=new_cfg)
                    return True
                except Exception:
                    continue
            except Exception:
                continue
    except Exception:
        pass
    # 底层直改 application_config.main
    try:
        import os

        db_path = os.path.join(os.environ.get("CINECIRCUIT_CONFIG_DIR") or "/config", "cc.db")
        conn = sqlite3.connect(db_path, timeout=10)
        row = conn.execute("SELECT payload FROM application_config WHERE key='main'").fetchone()
        if not row:
            conn.close()
            return False
        payload = json.loads(row[0])
        changed = False

        def _walk(obj: Any) -> None:
            nonlocal changed
            if isinstance(obj, dict):
                if str(obj.get("uid")) == uid and isinstance(obj.get("config"), dict):
                    obj["config"].update(new_cfg)
                    changed = True
                    return
                for v in obj.values():
                    _walk(v)
            elif isinstance(obj, list):
                for v in obj:
                    _walk(v)

        _walk(payload)
        if changed:
            conn.execute(
                "UPDATE application_config SET payload=? WHERE key='main'",
                (json.dumps(payload, ensure_ascii=False),),
            )
            conn.commit()
        conn.close()
        return changed
    except Exception as err:
        try:
            LOGGER.warning(f"写回站点配置失败: {err}")
        except Exception:
            pass
        return False


class SitesHelper:
    def get_indexers(self) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        for site in SiteOper().list():
            if not site.enabled:
                continue
            out.append({
                "id": site.id,
                "name": site.name,
                "domain": site.domain,
                "url": site.url,
                "media_type": {"movie": "movie", "tv": "tv"},
                "category": {"movie": [], "tv": [], "music": []},
            })
        return out

    def get_sites(self) -> List[Dict[str, Any]]:
        return self.get_indexers()


# ------------------------------------------------------------------ 目录 / 媒体库
class _DirObj:
    def __init__(self, **kwargs: Any) -> None:
        self.__dict__.update(kwargs)

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)


def _cc_download_dirs() -> List[_DirObj]:
    """从 CC 本地存储的整理映射里推导下载目录候选。"""
    out: List[_DirObj] = []
    try:
        storages = rt.config_service().get_local_storages(redact=False) or {}
        items = storages.get("items") if isinstance(storages, dict) else storages
        seen = set()
        for st in items or []:
            cfg = st.get("config") if isinstance(st, dict) else {}
            local_org = cfg.get("local_organizer") if isinstance(cfg, dict) else None
            mappings = (local_org or {}).get("mappings") or []
            for mp in mappings:
                src = str(mp.get("source_dir") or "").strip()
                if src and src not in seen:
                    seen.add(src)
                    out.append(_DirObj(
                        name=str(st.get("name") or "") + "下载",
                        download_path=src.lstrip("/"),
                        save_path=src,
                        path=src,
                        container_path=src,
                        download_dir=src,
                    ))
    except Exception as err:
        try:
            LOGGER.debug(f"读取 CC 下载目录失败: {err}")
        except Exception:
            pass
    return out


def _cc_library_dirs() -> List[_DirObj]:
    out: List[_DirObj] = []
    try:
        storages = rt.config_service().get_local_storages(redact=False) or {}
        items = storages.get("items") if isinstance(storages, dict) else storages
        seen = set()
        for st in items or []:
            cfg = st.get("config") if isinstance(st, dict) else {}
            root = str((cfg or {}).get("root_path") or "").strip()
            if root and root not in seen:
                seen.add(root)
                out.append(_DirObj(
                    name=str(st.get("name") or ""),
                    library_path=root,
                    path=root,
                    storage="local",
                    type="movie",
                ))
    except Exception:
        pass
    return out


class DirectoryHelper:
    def get_download_dirs(self) -> List[_DirObj]:
        return _cc_download_dirs()

    def get_dirs(self, *args: Any, **kwargs: Any) -> List[_DirObj]:
        return _cc_library_dirs()

    def get_library_dirs(self) -> List[_DirObj]:
        return _cc_library_dirs()


class _OperBase:
    def list(self, *args: Any, **kwargs: Any) -> List[Any]:
        return []


def _sub_dto(sub: Dict[str, Any]) -> _DirObj:
    """CC 订阅 dict → 魔流期望的订阅对象（带 tmdb/douban/imdb 标识与季号）。"""
    from . import ccdata

    source_key = str(sub.get("source_key") or "").strip().lower()
    source_id = str(sub.get("source_id") or "").strip()
    return _DirObj(
        id=ccdata.subscription_numeric_id(sub.get("id")),
        sub_id=str(sub.get("id") or ""),
        name=str(sub.get("title") or sub.get("name") or ""),
        title=str(sub.get("title") or sub.get("name") or ""),
        year=str(sub.get("year") or ""),
        season=ccdata.subscription_season_number(sub.get("season")),
        tmdbid=source_id if source_key in ("tmdb", "themoviedb") else "",
        tmdb_id=source_id if source_key in ("tmdb", "themoviedb") else "",
        douban_id=source_id if source_key == "douban" else "",
        imdb_id=str(sub.get("imdb_id") or ""),
        media_source=source_key,
        media_id=source_id,
        media_type=str(sub.get("media_type") or ""),
        state=str(sub.get("state") or ""),
        enabled=bool(sub.get("enabled", True)),
        total_episode=int(sub.get("total_episode") or 0),
        raw=sub,
    )


class SubscribeOper(_OperBase):
    """CineCircuit 订阅表适配（读 CC 的 subscriptions，退订走 ConfigService）。"""

    def list(self, *args: Any, **kwargs: Any) -> List[Any]:
        out: List[Any] = []
        try:
            from . import ccdata

            for sub in ccdata.subscriptions():
                if not isinstance(sub, dict):
                    continue
                out.append(_sub_dto(sub))
        except Exception as err:  # noqa: BLE001
            try:
                LOGGER.debug(f"读取 CC 订阅失败: {err}")
            except Exception:
                pass
        return out

    def get(self, sid: Any) -> Optional[Any]:
        key = str(sid or "")
        if not key:
            return None
        for item in self.list():
            if str(getattr(item, "id", "")) == key or str(getattr(item, "sub_id", "")) == key:
                return item
        return None

    def delete(self, sid: Any) -> bool:
        item = self.get(sid)
        sub_uuid = str(getattr(item, "sub_id", "") or "") if item is not None else ""
        if not sub_uuid and sid and not str(sid).isdigit():
            sub_uuid = str(sid)
        if not sub_uuid:
            return False
        try:
            from .chains_shim import _cc_delete_subscription

            return bool(_cc_delete_subscription(sub_uuid))
        except Exception:  # noqa: BLE001
            return False


class TransferHistoryOper(_OperBase):
    """整理历史适配（CC ``organizer_history``，按 info_hash 查）。"""

    def _row_dto(self, row: Dict[str, Any]) -> _DirObj:
        status_text = str(row.get("status") or "").strip().lower()
        ok = status_text in ("success", "done", "completed", "ok", "finished")
        dest = str(row.get("destination") or "")
        name = str(row.get("item_name") or "")
        return _DirObj(
            hash=str(row.get("info_hash") or ""),
            info_hash=str(row.get("info_hash") or ""),
            status=ok,
            dest=dest,
            destination=dest,
            title=name,
            file_name=name,
            source=str(row.get("source") or ""),
            media_type=str(row.get("media_type") or ""),
            created_at=str(row.get("created_at") or ""),
            detail=str(row.get("detail") or ""),
        )

    def list_by_hash(self, hash_string: str) -> List[Any]:
        try:
            from . import ccdata

            return [self._row_dto(r) for r in ccdata.organizer_history_by_hash(hash_string)]
        except Exception as err:  # noqa: BLE001
            try:
                LOGGER.debug(f"读取整理历史失败: {err}")
            except Exception:
                pass
            return []

    def get_by_hash(self, hash_string: str) -> Optional[Any]:
        rows = self.list_by_hash(hash_string)
        return rows[-1] if rows else None

    def list(self, *args: Any, **kwargs: Any) -> List[Any]:
        try:
            from . import ccdata

            return [self._row_dto(r) for r in ccdata.organizer_history_recent(200)]
        except Exception:  # noqa: BLE001
            return []


class DownloadHistoryOper(_OperBase):
    """下载历史适配（CC 整理历史 info_hash + 下载任务元数据 resource_key 里的 hash）。"""

    def get_by_hashes(self, hashes: Any) -> Dict[str, Any]:
        out: Dict[str, Any] = {}
        try:
            from . import ccdata

            for h in ccdata.download_history_hashes(hashes or []):
                out[h] = _DirObj(
                    download_hash=h,
                    hash=h,
                    info_hash=h,
                    status="completed",
                    source="cinecircuit",
                )
        except Exception as err:  # noqa: BLE001
            try:
                LOGGER.debug(f"读取下载历史失败: {err}")
            except Exception:
                pass
        return out

    def list_by_hash(self, hash_string: str) -> List[Any]:
        h = str(hash_string or "").strip().lower()
        if not h:
            return []
        rec = self.get_by_hashes([h]).get(h)
        return [rec] if rec is not None else []


class MediaServerOper(_OperBase):
    """媒体库存在性判断（CC 已同步的媒体库快照：movie / series 条目）。"""

    def exists(self, *args: Any, **kwargs: Any) -> Optional[Any]:
        title = kwargs.get("title")
        if not title and args:
            for value in args:
                if isinstance(value, str) and value.strip():
                    title = value
                    break
        try:
            from . import ccdata

            return ccdata.library_exists(
                title=title,
                year=kwargs.get("year"),
                mtype=kwargs.get("mtype") or kwargs.get("media_type"),
            )
        except Exception:  # noqa: BLE001
            return None
