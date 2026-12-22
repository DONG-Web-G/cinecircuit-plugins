# -*- coding: utf-8 -*-
"""下载器兼容实现：DownloaderHelper / qBittorrent 客户端 / Transmission 客户端。"""
from __future__ import annotations

import base64
import json
import threading
import time
from typing import Any, Dict, List, Optional, Tuple

from . import rt
from .rt import LOGGER


class _Conf:
    def __init__(self, **kwargs: Any) -> None:
        self.__dict__.update(kwargs)

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)


class _AttrDict(dict):
    """qB 行字典：同时兼容 ``row.get(...)`` 与 ``row.state`` 属性访问。"""

    def __getattr__(self, key: str) -> Any:
        try:
            return self[key]
        except KeyError:
            raise AttributeError(key) from None


def _flatten_hashes(*values: Any) -> List[str]:
    out: List[str] = []
    for value in values:
        if value is None:
            continue
        if isinstance(value, (list, tuple, set)):
            out.extend(_flatten_hashes(*value))
        else:
            for part in str(value).split("|"):
                s = part.strip()
                if s:
                    out.append(s)
    return list(dict.fromkeys(out))


def _normalize_tags(tags: Any) -> List[str]:
    if tags is None:
        return []
    if isinstance(tags, (list, tuple, set)):
        out: List[str] = []
        for item in tags:
            out.extend(_normalize_tags(item))
        return list(dict.fromkeys(out))
    return [t.strip() for t in str(tags).split(",") if t.strip()]


def _join_hashes(value: Any) -> str:
    return "|".join(_flatten_hashes(value))


class _AddTorrentResult(tuple):
    """兼容 (ok, [hash]) 二元组解包与 .hashString 属性访问。"""

    def __new__(
        cls,
        ok: bool,
        hashes: List[str],
        *,
        hash_string: str = "",
        tid: Any = None,
        name: Any = None,
    ) -> "_AddTorrentResult":
        clean_hashes = [str(h) for h in (hashes or []) if str(h or "").strip()]
        obj = super().__new__(cls, (bool(ok), clean_hashes))
        obj.hashString = str(hash_string or (clean_hashes[0] if clean_hashes else ""))
        obj.id = tid
        obj.name = name
        return obj

    def __bool__(self) -> bool:
        return bool(self[0])


def _cc_downloaders() -> List[Dict[str, Any]]:
    try:
        data = rt.config_service().get_downloaders(redact=False) or {}
        items = data.get("items") if isinstance(data, dict) else data
        return [dict(it) for it in (items or []) if isinstance(it, dict)]
    except Exception as err:
        try:
            LOGGER.warning(f"读取 CC 下载器配置失败: {err}")
        except Exception:
            pass
        return []


def _cc_downloader_by_name(name: str) -> Optional[Dict[str, Any]]:
    items = _cc_downloaders()
    for it in items:
        if str(it.get("name") or "") == str(name or ""):
            return it
    return None


# ------------------------------------------------------------------ qBittorrent
class QbLikeClient:
    """qbittorrentapi.Client 的最小子集（走 qB WebAPI v2）。"""

    def __init__(self, base_url: str, username: str, password: str) -> None:
        self.base_url = str(base_url or "").rstrip("/")
        self.username = str(username or "")
        self.password = str(password or "")
        self._cookies: Dict[str, str] = {}
        self._lock = threading.RLock()
        self._last_login = 0.0
        self.auth()

    def _http(self):
        return __import__("httpx")

    def auth(self) -> None:
        self._cookies = {}
        try:
            httpx = self._http()
            with httpx.Client(timeout=15, follow_redirects=True, trust_env=False, verify=False) as c:
                r = c.post(
                    self.base_url + "/api/v2/auth/login",
                    data={"username": self.username, "password": self.password},
                    headers={"User-Agent": "MagicFlow-CC"},
                )
                if r.status_code == 200 and "ok" in (r.text or "").lower():
                    for k, v in r.cookies.items():
                        self._cookies[k] = v
                    # 有的版本 SID 在 set-cookie 头里
                    sc = r.headers.get("set-cookie") or ""
                    for part in sc.split(";"):
                        if "=" in part:
                            k, _, v = part.strip().partition("=")
                            if k:
                                self._cookies.setdefault(k, v)
                self._last_login = time.time()
        except Exception as err:
            try:
                LOGGER.warning(f"qB 登录失败({self.base_url}): {err}")
            except Exception:
                pass

    def _request(self, method: str, path: str, **kwargs: Any) -> Any:
        httpx = self._http()
        url = self.base_url + path
        headers = dict(kwargs.pop("headers", {}) or {})
        headers.setdefault("User-Agent", "MagicFlow-CC")
        try:
            with httpx.Client(
                timeout=kwargs.pop("timeout", 30), follow_redirects=True,
                trust_env=False, verify=False, cookies=self._cookies or None,
            ) as c:
                r = c.request(method, url, headers=headers, **kwargs)
                if r.status_code in (401, 403):
                    self.auth()
                    with httpx.Client(
                        timeout=30, follow_redirects=True, trust_env=False, verify=False,
                        cookies=self._cookies or None,
                    ) as c2:
                        r = c2.request(method, url, headers=headers, **kwargs)
                return r
        except Exception as err:
            raise RuntimeError(f"qB 请求失败 {path}: {err}") from err

    @staticmethod
    def _json_or_none(r: Any) -> Any:
        if r is None:
            return None
        try:
            if r.status_code >= 400:
                return None
            return r.json()
        except Exception:
            return None

    # ---- qbittorrentapi 风格方法 ----
    def torrents_info(self, **kwargs: Any) -> List[Dict[str, Any]]:
        params: Dict[str, Any] = {}
        hashes = kwargs.pop("hashes", None) or kwargs.pop("torrent_hashes", None)
        if hashes:
            params["hashes"] = _join_hashes(hashes)
        tags = kwargs.pop("tags", None) or kwargs.pop("tag", None)
        wanted_tags: List[str] = []
        if tags:
            if isinstance(tags, (list, tuple, set)):
                wanted_tags = [str(t).strip() for t in tags if str(t or "").strip()]
            else:
                wanted_tags = [t.strip() for t in str(tags).split(",") if t.strip()]
        for src, dst in (("category", "category"), ("filter", "filter"), ("sort", "sort"),
                         ("limit", "limit"), ("offset", "offset"), ("reverse", "reverse")):
            v = kwargs.pop(src, None)
            if v is not None:
                params[dst] = v
        r = self._request("GET", "/api/v2/torrents/info", params=params)
        rows = list(self._json_or_none(r) or [])
        # 本地按标签过滤：qB 的 /torrents/info 只接受单个 tag，传逗号/多标签在部分版本无效
        if wanted_tags:
            filtered = []
            for row in rows:
                if not isinstance(row, dict):
                    continue
                raw_tags = row.get("tags") or ""
                if isinstance(raw_tags, str):
                    row_tags = {t.strip() for t in raw_tags.split(",") if t.strip()}
                elif isinstance(raw_tags, (list, tuple, set)):
                    row_tags = {str(t).strip() for t in raw_tags if str(t).strip()}
                else:
                    row_tags = set()
                if any(tag in row_tags for tag in wanted_tags):
                    filtered.append(row)
            rows = filtered
        return [_AttrDict(row) if isinstance(row, dict) else row for row in rows]

    def torrents_files(self, torrent_hash: str = "", hashes: Any = None) -> List[Dict[str, Any]]:
        h = torrent_hash or hashes
        if isinstance(h, (list, tuple)):
            h = "|".join(str(x) for x in h)
        r = self._request("GET", "/api/v2/torrents/files", params={"hash": str(h or "")})
        return list(self._json_or_none(r) or [])

    def torrents_trackers(self, torrent_hash: str = "", hashes: Any = None) -> List[Dict[str, Any]]:
        h = torrent_hash or hashes
        if isinstance(h, (list, tuple)):
            h = "|".join(str(x) for x in h)
        r = self._request("GET", "/api/v2/torrents/trackers", params={"hash": str(h or "")})
        return list(self._json_or_none(r) or [])

    def torrents_add_tags(self, tags: Any = "", hashes: Any = "", torrent_hashes: Any = "",
                          torrent_hash: Any = "", **kwargs: Any) -> None:
        del kwargs
        if isinstance(tags, (list, tuple, set)):
            tags = ",".join(str(t) for t in tags)
        target = hashes or torrent_hashes or torrent_hash or ""
        self._create_tags(tags)
        self._request("POST", "/api/v2/torrents/addTags", data={"hashes": _join_hashes(target), "tags": str(tags or "")})

    def torrents_remove_tags(self, tags: Any = "", hashes: Any = "", torrent_hashes: Any = "",
                             torrent_hash: Any = "", **kwargs: Any) -> None:
        del kwargs
        if isinstance(tags, (list, tuple, set)):
            tags = ",".join(str(t) for t in tags)
        target = hashes or torrent_hashes or torrent_hash or ""
        self._request("POST", "/api/v2/torrents/removeTags", data={"hashes": _join_hashes(target), "tags": str(tags or "")})

    def _create_tags(self, tags: Any) -> None:
        try:
            if isinstance(tags, (list, tuple, set)):
                tags = ",".join(str(t) for t in tags)
            if tags:
                self._request("POST", "/api/v2/torrents/createTags", data={"tags": str(tags)})
        except Exception:
            pass

    def torrents_set_force_start(self, enable: bool = True, hashes: Any = "",
                                 torrent_hashes: Any = "", torrent_hash: Any = "",
                                 **kwargs: Any) -> None:
        target = hashes or torrent_hashes or torrent_hash or kwargs.get("hash") or ""
        self._request(
            "POST",
            "/api/v2/torrents/setForceStart",
            data={"hashes": _join_hashes(target), "value": "true" if enable else "false"},
        )

    def torrents_set_upload_limit(self, limit: int = 0, torrent_hashes: Any = "", hashes: Any = "") -> None:
        h = torrent_hashes or hashes
        if isinstance(h, (list, tuple, set)):
            h = "|".join(str(x) for x in h)
        self._request("POST", "/api/v2/torrents/setUploadLimit", data={"hashes": str(h or ""), "limit": str(int(limit or 0))})

    def torrents_set_download_limit(self, limit: int = 0, torrent_hashes: Any = "", hashes: Any = "") -> None:
        h = torrent_hashes or hashes
        if isinstance(h, (list, tuple, set)):
            h = "|".join(str(x) for x in h)
        self._request("POST", "/api/v2/torrents/setDownloadLimit", data={"hashes": str(h or ""), "limit": str(int(limit or 0))})

    def torrents_pause(self, hashes: Any = "", **kwargs: Any) -> None:
        if isinstance(hashes, (list, tuple, set)):
            hashes = "|".join(str(h) for h in hashes)
        self._request("POST", "/api/v2/torrents/pause", data={"hashes": str(hashes or "")})

    def torrents_resume(self, hashes: Any = "", **kwargs: Any) -> None:
        if isinstance(hashes, (list, tuple, set)):
            hashes = "|".join(str(h) for h in hashes)
        self._request("POST", "/api/v2/torrents/resume", data={"hashes": str(hashes or "")})

    def torrents_recheck(self, hashes: Any = "", **kwargs: Any) -> None:
        del kwargs
        self._request("POST", "/api/v2/torrents/recheck", data={"hashes": _join_hashes(hashes)})

    def torrents_reannounce(self, torrent_hashes: Any = None, hashes: Any = None, **kwargs: Any) -> None:
        del kwargs
        target = torrent_hashes if torrent_hashes is not None else hashes
        hs = _join_hashes(target) if target is not None else "all"
        self._request("POST", "/api/v2/torrents/reannounce", data={"hashes": hs or "all"})

    def torrents_delete(self, delete_files: bool = False, hashes: Any = "", **kwargs: Any) -> None:
        if isinstance(hashes, (list, tuple, set)):
            hashes = "|".join(str(h) for h in hashes)
        self._request(
            "POST", "/api/v2/torrents/delete",
            data={"hashes": str(hashes or ""), "deleteFiles": "true" if delete_files else "false"},
        )

    def torrents_set_auto_management(self, hashes: Any = "", enable: bool = True,
                                     torrent_hashes: Any = "", **kwargs: Any) -> None:
        target = hashes or torrent_hashes or kwargs.get("torrent_hash") or ""
        self._request(
            "POST", "/api/v2/torrents/setAutoManagement",
            data={"hashes": _join_hashes(target), "enable": "true" if enable else "false"},
        )

    def app_preferences(self) -> Dict[str, Any]:
        r = self._request("GET", "/api/v2/app/preferences")
        return dict(self._json_or_none(r) or {})

    def app_set_preferences(self, prefs: Dict[str, Any]) -> None:
        self._request("POST", "/api/v2/app/setPreferences", data={"json": json.dumps(prefs or {})})

    def torrents_categories(self) -> Dict[str, Any]:
        r = self._request("GET", "/api/v2/torrents/categories")
        return dict(self._json_or_none(r) or {})

    def torrents_tags(self) -> List[str]:
        r = self._request("GET", "/api/v2/torrents/tags")
        return list(self._json_or_none(r) or [])

    def sync_maindata(self, rid: int = 0) -> Dict[str, Any]:
        try:
            rid_value = int(rid or 0)
        except (TypeError, ValueError):
            rid_value = 0
        r = self._request("GET", "/api/v2/sync/maindata", params={"rid": rid_value})
        return dict(self._json_or_none(r) or {})

    def torrents_add(self, urls: Any = None, torrent_files: Any = None, save_path: str = "",
                     paused: bool = True, tags: Any = None, category: str = "", **kwargs: Any) -> str:
        data: Dict[str, Any] = {
            "savepath": str(save_path or ""),
            "paused": "true" if paused else "false",
            "autoTMM": "false",
        }
        if tags:
            if isinstance(tags, (list, tuple, set)):
                tags = ",".join(str(t) for t in tags)
            data["tags"] = str(tags)
        if category:
            data["category"] = str(category)
        files = None
        if torrent_files is not None:
            if isinstance(torrent_files, (bytes, bytearray)):
                files = {"torrents": ("upload.torrent", bytes(torrent_files), "application/x-bittorrent")}
            else:
                files = {"torrents": ("upload.torrent", bytes(torrent_files), "application/x-bittorrent")}
        elif urls:
            if isinstance(urls, (list, tuple)):
                urls = "\n".join(str(u) for u in urls)
            data["urls"] = str(urls)
        r = self._request("POST", "/api/v2/torrents/add", data=data, files=files)
        return r.text or ""


# ------------------------------------------------------------------ Transmission
class TransmissionClient:
    """Transmission RPC 的最小子集。"""

    def __init__(self, base_url: str, username: str = "", password: str = "") -> None:
        self.rpc_url = str(base_url or "").rstrip("/") + "/transmission/rpc"
        self.username = username
        self.password = password
        self._session_id = ""
        self._lock = threading.RLock()

    def _post(self, payload: Dict[str, Any]) -> Any:
        import httpx

        headers = {"Content-Type": "application/json"}
        if self._session_id:
            headers["X-Transmission-Session-Id"] = self._session_id
        auth = (self.username, self.password) if self.username else None
        for _ in range(2):
            with httpx.Client(timeout=30, trust_env=False, verify=False, auth=auth) as c:
                r = c.post(self.rpc_url, json=payload, headers=headers)
                if r.status_code == 409:
                    self._session_id = r.headers.get("X-Transmission-Session-Id") or ""
                    headers["X-Transmission-Session-Id"] = self._session_id
                    continue
                return r.json()
        return {}

    def call(self, method: str, arguments: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        res = self._post({"method": method, "arguments": arguments or {}})
        if isinstance(res, dict) and res.get("result") == "success":
            return res.get("arguments") or {}
        return {}

    def get_torrents(self, ids: Any = None, tags: Any = None) -> Tuple[List[Dict[str, Any]], Optional[str]]:
        wanted_ids = {h.lower() for h in _flatten_hashes(ids)} if ids is not None else set()
        wanted_tags = set(_normalize_tags(tags)) if tags is not None else set()
        try:
            args = self.call("torrent-get", {"fields": [
                "id", "hashString", "name", "totalSize", "percentDone", "status", "uploadRatio",
                "uploadedEver", "downloadedEver", "addedDate", "doneDate", "secondsSeeding",
                "rateUpload", "rateDownload", "peersConnected", "trackers", "downloadDir", "labels",
                "error", "errorString", "leftUntilDone", "eta", "activityDate", "queuePosition",
            ]})
            rows = []
            for t in args.get("torrents") or []:
                h = str(t.get("hashString") or "").lower()
                if wanted_ids and h not in wanted_ids:
                    continue
                labels = [str(lb).strip() for lb in (t.get("labels") or []) if str(lb or "").strip()]
                if wanted_tags and not any(tag in labels for tag in wanted_tags):
                    continue
                rows.append({
                    "hash": h,
                    "hash_string": h,
                    "name": t.get("name") or "",
                    "size": t.get("totalSize") or 0,
                    "progress": t.get("percentDone") or 0,
                    "state": str(t.get("status") or ""),
                    "status": t.get("status"),
                    "ratio": t.get("uploadRatio") or 0,
                    "uploaded": t.get("uploadedEver") or 0,
                    "downloaded": t.get("downloadedEver") or 0,
                    "added_on": t.get("addedDate") or 0,
                    "completion_on": t.get("doneDate") or 0,
                    "seeding_time": t.get("secondsSeeding") or 0,
                    "upspeed": t.get("rateUpload") or 0,
                    "dlspeed": t.get("rateDownload") or 0,
                    "num_seeds": t.get("peersConnected") or 0,
                    "tracker": (t.get("trackers") or [{}])[0].get("announce") or "" if t.get("trackers") else "",
                    "save_path": t.get("downloadDir") or "",
                    "tags": ",".join(labels),
                    "left_until_done": t.get("leftUntilDone") or 0,
                    "eta": t.get("eta"),
                    "error": t.get("error"),
                    "error_string": t.get("errorString") or "",
                    "download_dir": t.get("downloadDir") or "",
                    "amount_left": t.get("leftUntilDone") or 0,
                })
            return rows, None
        except Exception as err:
            return [], str(err)

    def get_torrent(self, hash_string: str) -> Optional[Dict[str, Any]]:
        rows, _ = self.get_torrents()
        for r in rows:
            if r.get("hash") == str(hash_string or "").lower():
                return r
        return None

    def get_files(self, hash_string: str) -> List[Dict[str, Any]]:
        try:
            args = self.call("torrent-get", {"ids": [hash_string], "fields": ["id", "hashString", "files"]})
            out = []
            for t in args.get("torrents") or []:
                for f in t.get("files") or []:
                    out.append({"name": f.get("name") or "", "size": f.get("length") or 0})
            return out
        except Exception:
            return []

    def add_torrent(self, content: Any = None, download_dir: str = "", labels: Any = None,
                    is_paused: bool = True, category: str = "", tag: Any = None,
                    upload_limit: Any = None, download_limit: Any = None,
                    ignore_category_check: bool = False, **kwargs: Any) -> Any:
        del category, ignore_category_check, kwargs
        try:
            args: Dict[str, Any] = {"paused": bool(is_paused)}
            dl_dir = str(download_dir or "").strip()
            if dl_dir:
                args["download-dir"] = dl_dir
            effective_labels = tag if tag is not None else labels
            labels_list = _normalize_tags(effective_labels)
            if labels_list:
                args["labels"] = labels_list
            if isinstance(content, str) and content.startswith("magnet:"):
                args["filename"] = content
            else:
                raw = content if isinstance(content, (bytes, bytearray)) else str(content).encode("utf-8")
                args["metainfo"] = base64.b64encode(bytes(raw)).decode("ascii")
            res = self.call("torrent-add", args)
            added = res.get("torrent-added") or res.get("torrent-duplicate") or {}
            if not added:
                return None
            hash_str = str(added.get("hashString") or "").lower()
            if hash_str and (upload_limit is not None or download_limit is not None):
                try:
                    self.change_torrent(
                        hash_string=hash_str,
                        upload_limit=upload_limit,
                        download_limit=download_limit,
                    )
                except Exception:
                    pass
            return _AddTorrentResult(
                True,
                [hash_str] if hash_str else [],
                hash_string=hash_str,
                tid=added.get("id"),
                name=added.get("name"),
            )
        except Exception:
            return None

    def _modify(self, method: str, ids: Any, **fields: Any) -> bool:
        try:
            hash_list = _flatten_hashes(ids)
            if not hash_list:
                return False
            self.call(method, {"ids": hash_list, **fields})
            return True
        except Exception:
            return False

    def delete_torrents(self, ids: Any = None, delete_file: bool = False, hashes: Any = None, **kwargs: Any) -> bool:
        del kwargs
        target = ids if ids is not None else hashes
        return self._modify("torrent-remove", target, **{"delete-local-data": bool(delete_file)})

    def start_torrents(self, ids: Any = None, hashes: Any = None, **kwargs: Any) -> bool:
        del kwargs
        return self._modify("torrent-start", ids if ids is not None else hashes)

    def stop_torrents(self, ids: Any = None, hashes: Any = None, **kwargs: Any) -> bool:
        del kwargs
        return self._modify("torrent-stop", ids if ids is not None else hashes)

    def recheck_torrents(self, ids: Any = None, hashes: Any = None, **kwargs: Any) -> bool:
        del kwargs
        return self._modify("torrent-verify", ids if ids is not None else hashes)

    def set_torrents_tag(self, ids: Any = None, tags: Any = None, hashes: Any = None, **kwargs: Any) -> bool:
        """追加语义：保留种子原有 labels 并合并新标签（与 MoviePilot replace_torrent_tags 契约一致）。"""
        del kwargs
        target = _flatten_hashes(ids if ids is not None else hashes)
        if not target:
            return False
        new_tags = _normalize_tags(tags)
        if not new_tags:
            return True
        ok = True
        for h in target:
            cur = self.get_torrent(h) or {}
            old = _normalize_tags(cur.get("tags") or "")
            merged = list(dict.fromkeys(old + new_tags))
            if not self._modify("torrent-set", [h], labels=merged):
                ok = False
        return ok

    def add_torrent_tag(self, hash_string: str, tags: Any) -> bool:
        return self.set_torrents_tag(ids=[hash_string], tags=tags)

    def change_torrent(self, hash_string: str = "", upload_limit: Any = None,
                       download_limit: Any = None, **kwargs: Any) -> bool:
        del kwargs
        fields: Dict[str, Any] = {}
        if upload_limit is not None:
            try:
                val = int(float(upload_limit))
                if val > 0:
                    fields["uploadLimit"] = val
                    fields["uploadLimited"] = True
                else:
                    fields["uploadLimited"] = False
            except Exception:
                pass
        if download_limit is not None:
            try:
                val = int(float(download_limit))
                if val > 0:
                    fields["downloadLimit"] = val
                    fields["downloadLimited"] = True
                else:
                    fields["downloadLimited"] = False
            except Exception:
                pass
        if not fields:
            return True
        return self._modify("torrent-set", hash_string, **fields)


class _ServiceInfo:
    def __init__(self, name: str, type_: str, instance: Any, config: _Conf) -> None:
        self.name = name
        self.type = type_
        self.instance = instance
        self.display_name = name
        self.config = config


class _DownloaderExecutorWrapper:
    """MP ``DownloaderHelper().get_service().instance`` 期望的高层接口。"""

    def __init__(self, service: _ServiceInfo) -> None:
        self._svc = service
        self.type = service.type
        self.name = service.name
        self.qbc = service.instance if service.type == "qbittorrent" else None

    def reconnect(self) -> None:
        inst = self._svc.instance
        try:
            if hasattr(inst, "auth"):
                inst.auth()
            self.qbc = inst if self._svc.type == "qbittorrent" else None
        except Exception:
            self.qbc = None

    # 高层接口（与插件 downloader_ops 的调用一致）
    def get_torrents(self, ids: Any = None, tags: Any = None, **kwargs: Any) -> Tuple[List[Any], Optional[str]]:
        del kwargs
        try:
            inst = self._svc.instance
            if self._svc.type == "qbittorrent":
                return inst.torrents_info(hashes=ids, tags=tags), None
            rows, err = inst.get_torrents(ids=ids, tags=tags)
            return [_AttrDict(row) if isinstance(row, dict) else row for row in (rows or [])], err
        except Exception as err:
            return [], str(err)

    def get_torrent(self, hash_string: str) -> Any:
        inst = self._svc.instance
        if self._svc.type == "qbittorrent":
            rows = inst.torrents_info(hashes=hash_string)
            return rows[0] if rows else None
        row = inst.get_torrent(hash_string)
        return _AttrDict(row) if isinstance(row, dict) else row

    def get_files(self, hash_string: str) -> List[Dict[str, Any]]:
        inst = self._svc.instance
        if self._svc.type == "qbittorrent":
            return inst.torrents_files(torrent_hash=hash_string)
        return inst.get_files(hash_string)

    def add_torrent(self, content: Any = None, download_dir: str = "", is_paused: bool = True,
                    tag: Any = None, category: str = "", upload_limit: Any = None,
                    download_limit: Any = None, cookie: Any = None, user_agent: Any = None,
                    proxies: Any = None, ignore_category_check: bool = False, **kwargs: Any) -> Any:
        del cookie, user_agent, proxies
        inst = self._svc.instance
        labels = tag if tag is not None else kwargs.get("labels")
        if self._svc.type == "qbittorrent":
            tags = labels
            files = None
            data: Dict[str, Any] = {
                "savepath": str(download_dir or ""),
                "paused": "true" if is_paused else "false",
                "autoTMM": "false",
            }
            if tags:
                tags_list = _normalize_tags(tags)
                if tags_list:
                    data["tags"] = ",".join(tags_list)
            if category and not ignore_category_check:
                data["category"] = str(category)
            if isinstance(content, str) and (content.startswith("magnet:") or content.startswith("http")):
                data["urls"] = content
            else:
                raw = content if isinstance(content, (bytes, bytearray)) else str(content).encode("utf-8")
                files = {"torrents": ("upload.torrent", bytes(raw), "application/x-bittorrent")}
            try:
                r = inst._request("POST", "/api/v2/torrents/add", data=data, files=files)
                ok = "fail" not in (r.text or "").lower()
                if not ok:
                    return _AddTorrentResult(False, [])
                # 解析新种 infohash：magnet 直接取 xt，种子字节本地算 info hash
                hash_string = ""
                if isinstance(content, str) and content.startswith("magnet:"):
                    try:
                        import re as _re
                        from urllib.parse import unquote as _unquote

                        m = _re.search(r"xt=urn:btih:([0-9A-Za-z]+)", _unquote(content))
                        if m:
                            value = m.group(1)
                            if len(value) == 32:
                                import base64 as _b64

                                value = _b64.b32decode(value.upper()).hex()
                            if len(value) == 40:
                                hash_string = value.lower()
                    except Exception:
                        hash_string = ""
                elif isinstance(content, (bytes, bytearray)):
                    try:
                        from ..fingerprint import info_hash as _info_hash

                        hash_string = str(_info_hash(bytes(content)) or "").lower()
                    except Exception:
                        hash_string = ""
                if hash_string and (upload_limit or download_limit):
                    try:
                        if upload_limit:
                            inst.torrents_set_upload_limit(
                                limit=int(float(upload_limit) * 1024),
                                torrent_hashes=hash_string,
                            )
                        if download_limit:
                            inst.torrents_set_download_limit(
                                limit=int(float(download_limit) * 1024),
                                torrent_hashes=hash_string,
                            )
                    except Exception:
                        pass
                return _AddTorrentResult(True, [hash_string] if hash_string else [], hash_string=hash_string)
            except Exception:
                return _AddTorrentResult(False, [])
        res = inst.add_torrent(
            content=content,
            download_dir=download_dir,
            labels=labels,
            is_paused=is_paused,
            category=category,
            upload_limit=upload_limit,
            download_limit=download_limit,
        )
        if not res:
            return _AddTorrentResult(False, [])
        hash_str = str(getattr(res, "hashString", "") or "")
        return _AddTorrentResult(
            True,
            [hash_str] if hash_str else [],
            hash_string=hash_str,
            tid=getattr(res, "id", None),
            name=getattr(res, "name", None),
        )

    def start_torrents(self, *hashes: Any, ids: Any = None) -> bool:
        inst = self._svc.instance
        hash_list = _flatten_hashes(*hashes, ids)
        if not hash_list:
            return False
        try:
            if self._svc.type == "qbittorrent":
                inst.torrents_resume(hashes="|".join(hash_list))
                return True
            return bool(inst.start_torrents(ids=hash_list))
        except Exception:
            return False

    def stop_torrents(self, *hashes: Any, ids: Any = None) -> bool:
        inst = self._svc.instance
        hash_list = _flatten_hashes(*hashes, ids)
        if not hash_list:
            return False
        try:
            if self._svc.type == "qbittorrent":
                inst.torrents_pause(hashes="|".join(hash_list))
                return True
            return bool(inst.stop_torrents(ids=hash_list))
        except Exception:
            return False

    def recheck_torrents(self, *hashes: Any, ids: Any = None) -> bool:
        inst = self._svc.instance
        hash_list = _flatten_hashes(*hashes, ids)
        if not hash_list:
            return False
        try:
            if self._svc.type == "qbittorrent":
                inst.torrents_recheck(hashes="|".join(hash_list))
                return True
            return bool(inst.recheck_torrents(ids=hash_list))
        except Exception:
            return False

    def delete_torrents(self, ids: Any = None, delete_file: bool = False, **kwargs: Any) -> bool:
        del kwargs
        inst = self._svc.instance
        if ids is None:
            return False
        if self._svc.type == "qbittorrent":
            try:
                inst.torrents_delete(delete_files=bool(delete_file), hashes=ids)
                return True
            except Exception:
                return False
        return bool(inst.delete_torrents(ids=ids, delete_file=bool(delete_file)))

    def set_torrents_tag(self, ids: Any = None, tags: Any = None, **kwargs: Any) -> bool:
        """追加语义：与 MoviePilot set_torrents_tag / replace_torrent_tags 契约对齐，不删既有标签。"""
        del kwargs
        inst = self._svc.instance
        if self._svc.type == "qbittorrent":
            try:
                if tags:
                    inst.torrents_add_tags(tags=tags, hashes=ids)
                return True
            except Exception:
                return False
        return bool(inst.set_torrents_tag(ids=ids, tags=tags))

    def add_torrent_tag(self, hash_string: str, tags: Any) -> bool:
        inst = self._svc.instance
        if self._svc.type == "qbittorrent":
            try:
                inst.torrents_add_tags(tags=tags, hashes=hash_string)
                return True
            except Exception:
                return False
        return bool(inst.add_torrent_tag(hash_string, tags))

    def change_torrent(self, **kwargs: Any) -> Any:
        inst = self._svc.instance
        h = str(kwargs.get("hash_string") or kwargs.get("hash") or "")
        if self._svc.type == "qbittorrent":
            if kwargs.get("upload_limit") is not None:
                val = float(kwargs.get("upload_limit") or 0)
                inst.torrents_set_upload_limit(
                    limit=int(val * 1024) if val > 0 else 0,
                    torrent_hashes=h,
                )
            if kwargs.get("download_limit") is not None:
                val = float(kwargs.get("download_limit") or 0)
                inst.torrents_set_download_limit(
                    limit=int(val * 1024) if val > 0 else 0,
                    torrent_hashes=h,
                )
            return True
        return inst.change_torrent(hash_string=h, upload_limit=kwargs.get("upload_limit"),
                                   download_limit=kwargs.get("download_limit"))


class DownloaderHelper:
    """MP v3 ``app.sdk.services.DownloaderHelper`` 同构（数据源：CC 下载器配置）。"""

    def _build_service(self, item: Dict[str, Any]) -> Optional[_ServiceInfo]:
        name = str(item.get("name") or item.get("uid") or "")
        type_ = str(item.get("type") or "").strip().lower()
        if type_ in ("qbittorrent", "qb"):
            type_ = "qbittorrent"
        elif type_ in ("transmission", "tr"):
            type_ = "transmission"
        cfg = dict(item.get("config") or {})
        conf = _Conf(
            name=name,
            type=type_,
            enabled=bool(item.get("enabled", True)),
            path_mapping=cfg.get("path_mapping") or [],
            base_url=cfg.get("base_url") or "",
            username=cfg.get("username") or "",
            password=cfg.get("password") or "",
            download_dir=cfg.get("download_dir") or "",
            config=cfg,
        )
        if not name or not conf.enabled:
            return None
        try:
            if type_ == "qbittorrent":
                inst = QbLikeClient(conf.base_url, conf.username, conf.password)
                service = _ServiceInfo(name, type_, inst, conf)
                return service
            if type_ == "transmission":
                inst = TransmissionClient(conf.base_url, conf.username, conf.password)
                service = _ServiceInfo(name, type_, inst, conf)
                return service
        except Exception as err:
            try:
                LOGGER.warning(f"构建下载器 {name} 失败: {err}")
            except Exception:
                pass
        return None

    def get_configs(self, include_disabled: bool = False) -> Dict[str, _Conf]:
        out: Dict[str, _Conf] = {}
        for it in _cc_downloaders():
            if not include_disabled and not bool(it.get("enabled", True)):
                continue
            name = str(it.get("name") or it.get("uid") or "")
            if not name:
                continue
            cfg = dict(it.get("config") or {})
            out[name] = _Conf(
                name=name,
                type=str(it.get("type") or ""),
                enabled=bool(it.get("enabled", True)),
                path_mapping=cfg.get("path_mapping") or [],
                base_url=cfg.get("base_url") or "",
                download_dir=cfg.get("download_dir") or "",
                config=cfg,
            )
        return out

    def get_config(self, name: str = "") -> Optional[_Conf]:
        confs = self.get_configs(include_disabled=True)
        if name and name in confs:
            return confs[name]
        return None

    @staticmethod
    def _wrap(svc: _ServiceInfo) -> _ServiceInfo:
        """把底层客户端包成插件期望的高层接口对象（.instance = 执行包装器）。"""
        wrapper = _DownloaderExecutorWrapper(svc)
        return _ServiceInfo(svc.name, svc.type, wrapper, svc.config)

    def get_service(self, name: str = "", type: str = "") -> Optional[_ServiceInfo]:
        items = _cc_downloaders()
        # 先按配置名匹配
        for it in items:
            if name and str(it.get("name") or "") == name:
                svc = self._build_service(it)
                if svc is not None:
                    return self._wrap(svc)
        # 再按类型匹配
        want = str(type or name or "").lower()
        for it in items:
            t = str(it.get("type") or "").lower()
            if (want and (t == want or want in t or t in want)):
                svc = self._build_service(it)
                if svc is not None:
                    return self._wrap(svc)
        return None

    def get_services(self, type_filter: str = "") -> Dict[str, Any]:
        """返回 {配置名: 执行包装器}（插件 DownloaderAdapter 会取 .instance / .type / .name）。"""
        out: Dict[str, Any] = {}
        want = str(type_filter or "").strip().lower()
        for it in _cc_downloaders():
            if not bool(it.get("enabled", True)):
                continue
            t = str(it.get("type") or "").strip().lower()
            if want and not (t == want or want in t or t in want):
                continue
            svc = self._build_service(it)
            if svc is None:
                continue
            name = svc.name
            wrapper = _DownloaderExecutorWrapper(svc)
            out[name] = _ServiceInfo(name, svc.type, wrapper, svc.config)
            out[name].display_name = name
        return out
