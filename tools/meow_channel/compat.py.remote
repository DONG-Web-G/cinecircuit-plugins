"""CineCircuit host compatibility layer for the ported MeoW plugin.

The rendering modules (notice.py / richtext.py / dashboard.py) and the core
plugin logic (meow_core.py) are copied from the local MeoW plugin
`meowmsgself` v1.2.6. This module provides the small subset of the
CineCircuit SDK they import (settings / RequestUtils / SecurityUtils /
Response / Event / logger / scheduler / _PluginBase) on top of CineCircuit
host facilities, without changing any MeoW feature logic.
"""

from __future__ import annotations

import json
import logging
import os
import socket
import sqlite3
import threading
import time
import uuid
from contextlib import contextmanager
from dataclasses import dataclass
from enum import Enum
from ipaddress import ip_address
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import httpx
from pydantic import BaseModel, ConfigDict


class Response(BaseModel):
    """Same shape as CineCircuit app.schemas.Response used by meow_core."""

    model_config = ConfigDict(extra="allow")

    success: bool = True
    message: str = ""
    data: Any = None


class EventType(str, Enum):
    NoticeMessage = "NoticeMessage"


class MessageType(str, Enum):
    """CineCircuit V3 MessageType names and Chinese labels."""

    Download = "资源下载"
    Organize = "整理入库"
    Scrape = "刮削"
    Storage = "存储获取"
    Subscribe = "订阅"
    SiteMessage = "站点"
    MediaServer = "媒体服务器"
    Manual = "手动处理"
    Plugin = "插件"
    Agent = "智能体"
    Other = "其它"


@dataclass
class Event:
    event_type: Any = ""
    event_data: Any = None


@dataclass
class ActionContext:
    """Only used by inactive workflow helpers kept for source parity."""

    medias: list[Any] | None = None
    content: str = ""
    execute_history: list[Any] | None = None


class _EventManager:
    def register(self, *args: Any, **kwargs: Any):
        def decorator(func):
            return func

        return decorator


eventmanager = _EventManager()


class _Scheduler:
    def add_plugin_once_job(self, *args: Any, **kwargs: Any) -> bool:
        return False

    def remove_plugin_once_job(self, *args: Any, **kwargs: Any) -> None:
        return None


scheduler = _Scheduler()


_py_logger = logging.getLogger("cinecircuit.plugins.meow-notify")


class _CompatLogger:
    def __init__(self) -> None:
        self._target: Any = None
        self._lock = threading.Lock()

    def bind(self, target: Any) -> None:
        with self._lock:
            self._target = target

    def _emit(self, level: str, msg: Any, *args: Any) -> None:
        try:
            text = str(msg) % args if args else str(msg)
        except Exception:
            text = str(msg)
        with self._lock:
            target = self._target
        try:
            if target is not None:
                getattr(target, level)(text)
            else:
                getattr(_py_logger, level)(text)
        except Exception:
            pass

    def info(self, msg: Any, *args: Any) -> None:
        self._emit("info", msg, *args)

    def warning(self, msg: Any, *args: Any) -> None:
        self._emit("warning", msg, *args)

    def error(self, msg: Any, *args: Any) -> None:
        self._emit("error", msg, *args)

    def debug(self, msg: Any, *args: Any) -> None:
        self._emit("debug", msg, *args)


logger = _CompatLogger()


_CONFIG_TTL = 30.0
_config_cache: dict[str, Any] = {"at": 0.0, "system": {}}
_config_lock = threading.Lock()


def _config_db_path() -> Path | None:
    config_dir = os.getenv("CONFIG_DIR") or "/config"
    path = Path(config_dir) / "cc.db"
    try:
        if path.is_file():
            return path
    except OSError:
        pass
    return None


def _load_system_config() -> dict[str, Any]:
    now = time.monotonic()
    with _config_lock:
        if now - float(_config_cache.get("at") or 0) < _CONFIG_TTL:
            return dict(_config_cache.get("system") or {})
    system: dict[str, Any] = {}
    path = _config_db_path()
    if path is not None:
        try:
            con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
            try:
                row = con.execute(
                    "select payload from application_config where key='main'"
                ).fetchone()
            finally:
                con.close()
            if row and row[0]:
                payload = json.loads(row[0])
                if isinstance(payload, dict) and isinstance(payload.get("system"), dict):
                    system = dict(payload["system"])
        except Exception:
            system = {}
    with _config_lock:
        _config_cache["at"] = now
        _config_cache["system"] = system
    return dict(system)


def cc_api_token() -> str:
    token = os.getenv("CINECIRCUIT_API_TOKEN") or os.getenv("API_TOKEN") or ""
    if token.strip():
        return token.strip()
    return str(_load_system_config().get("api_token") or "").strip()


def cc_base_url() -> str:
    port = os.getenv("PORT") or "8000"
    return f"http://127.0.0.1:{port}"


def cc_public_url() -> str:
    url = str(_load_system_config().get("public_url") or "").strip().rstrip("/")
    if url.startswith(("http://", "https://")):
        return url
    return ""


# CineCircuit 入库/同步事件只带媒体身份字段（tmdb_id 等），不带图片 URL。
# 发送前按 source_id 调宿主详情接口补查海报/背景，结果缓存避免重复请求。
_MEDIA_POSTER_CACHE: dict[str, tuple[float, str, str]] = {}
_MEDIA_POSTER_LOCK = threading.Lock()
_MEDIA_POSTER_TTL = 7 * 24 * 3600


def cc_media_poster(
    source_key: str,
    source_id: str,
    *,
    title: str = "",
    media_type: str = "",
    year: str = "",
) -> tuple[str, str]:
    """按媒体源 ID 从宿主 media-detail 补查海报与背景，失败静默返回空。

    只接受 tmdb/douban 等已知源和纯数字/短 ID；返回值是宿主拼好的完整
    ``https://image.tmdb.org/...`` 地址，交由 meow_core 的镜像逻辑统一替换。
    """
    key = f"{str(source_key or '').strip().lower()}|{str(source_id or '').strip()}"
    if not source_id or not key.strip("|"):
        return "", ""
    now = time.time()
    with _MEDIA_POSTER_LOCK:
        cached = _MEDIA_POSTER_CACHE.get(key)
        if cached and cached[0] > now:
            return cached[1], cached[2]
    poster = backdrop = ""
    # 区分「查询失败」和「确认无图」：失败不应长时间缓存，否则一次超时会让
    # 该媒体 7 天内都拿不到图；用短 TTL 让下次事件可重试。
    failed = False
    try:
        source = str(source_key or "tmdb").strip().lower() or "tmdb"
        payload: dict[str, Any] = {
            "source_key": source,
            "source_id": str(source_id).strip(),
            "include_extensions": False,
            "include_credits": False,
            "include_recommendations": False,
            "include_seasons": False,
        }
        if title:
            payload["title"] = str(title).strip()
        kind = str(media_type or "").strip().lower()
        if kind in ("tv", "电视剧", "剧集", "series", "show"):
            payload["media_type"] = "tv"
        elif kind in ("movie", "电影", "film", "影片"):
            payload["media_type"] = "movie"
        if year:
            payload["year"] = str(year).strip()
        response = RequestUtils(timeout=8, content_type="application/json").post_res(
            f"{cc_base_url()}/explore/media-detail",
            json=payload,
            headers={"Authorization": f"Bearer {cc_api_token()}"},
        )
        if response is not None and 200 <= response.status_code < 300:
            data = response.json()
            if isinstance(data, dict):
                poster = str(data.get("poster") or "").strip()
                backdrop = str(data.get("backdrop") or "").strip()
        else:
            # HTTP 失败视为「未确认」，用短 TTL 允许下一次事件重试补图
            failed = True
    except Exception:
        poster = backdrop = ""
        failed = True
    # 只有明确拿到的图片才长缓存（7 天）；空结果/失败只缓存 5 分钟，
    # 避免一次超时让该媒体长期无图。
    ttl = 5 * 60 if (failed or (not poster and not backdrop)) else _MEDIA_POSTER_TTL
    with _MEDIA_POSTER_LOCK:
        _MEDIA_POSTER_CACHE[key] = (now + ttl, poster, backdrop)
        if len(_MEDIA_POSTER_CACHE) > 512:
            for old in [k for k, v in _MEDIA_POSTER_CACHE.items() if v[0] <= now][:256]:
                _MEDIA_POSTER_CACHE.pop(old, None)
    return poster, backdrop


_IMAGE_DOMAINS = (
    "image.tmdb.org",
    "tmdb.melonhu.cn",
    "api.themoviedb.org",
    "tmdb.org",
    "doubanio.com",
    "douban.com",
    "lain.bgm.tv",
    "bgm.tv",
    "anilist.co",
    "s4.anilist.co",
    "githubusercontent.com",
    "github.com",
    "wsrv.nl",
)


class _Settings:
    SUPERUSER = "admin"
    PROXY = None
    NGINX_PORT = int(os.getenv("PORT") or "8000")
    TMDB_IMAGE_DOMAIN = "image.tmdb.org"
    BANGUMI_IMAGE_DOMAIN = "lain.bgm.tv"
    BANGUMI_PROXY_ENABLE = False
    IMAGE_PROXY_ALLOWED_PRIVATE_RANGES: tuple[str, ...] = ()
    SECURITY_IMAGE_DOMAINS = frozenset(_IMAGE_DOMAINS)

    def CC_DOMAIN(self, url: Any) -> str:
        text = url.strip() if isinstance(url, str) else ""
        if not text:
            return ""
        if text.startswith(("http://", "https://")):
            return text
        base = cc_public_url()
        if not base or "\\" in text or any(ord(c) < 32 for c in text):
            return ""
        if text.startswith(("/", "?", "#")):
            return base + "/" + text.lstrip("/")
        return ""

    @property
    def AI_AGENT_ENABLE(self) -> bool:
        """对应 CC「设置 → AI 服务 → 应用场景 → AI 对话助手」的实际开关。"""
        system = _load_system_config()
        ai = system.get("ai") if isinstance(system.get("ai"), dict) else {}
        assistant = ai.get("assistant") if isinstance(ai.get("assistant"), dict) else {}
        return bool(assistant.get("enabled"))


settings = _Settings()


class SecurityUtils:
    @staticmethod
    def is_safe_url(
        url: Any,
        domains: Any = None,
        *,
        block_private: bool = True,
        allowed_private_ranges: Any = None,
    ) -> bool:
        try:
            parts = urlsplit(str(url or ""))
        except ValueError:
            return False
        if parts.scheme not in ("http", "https") or not parts.hostname:
            return False
        host = parts.hostname.lower().rstrip(".")
        normalized: set[str] = set()
        for item in domains or ():
            value = str(item or "").strip().lower()
            if "://" in value:
                try:
                    value = urlsplit(value).hostname or ""
                except ValueError:
                    value = ""
            value = value.rstrip(".")
            if value:
                normalized.add(value)
        if host in normalized:
            return True
        try:
            infos = socket.getaddrinfo(host, None)
        except OSError:
            return False
        if not infos:
            return False
        for info in infos:
            try:
                address = ip_address(info[4][0])
            except ValueError:
                return False
            if not address.is_global:
                if block_private:
                    return False
        return True


class _CompatResponse:
    def __init__(self, response: httpx.Response, content: bytes | None = None) -> None:
        self.status_code = response.status_code
        self.headers = response.headers
        self._response = response
        self._content = content

    @property
    def content(self) -> bytes:
        if self._content is None:
            try:
                self._content = self._response.content
            except Exception:
                self._content = b""
        return self._content

    @property
    def text(self) -> str:
        return self.content.decode("utf-8", "replace")

    def json(self) -> Any:
        return json.loads(self.text or "{}")

    def iter_content(self, chunk_size: int = 8192):
        if self._content is not None:
            for offset in range(0, len(self._content), chunk_size):
                yield self._content[offset : offset + chunk_size]
            return
        for chunk in self._response.iter_bytes(chunk_size):
            yield chunk


class RequestUtils:
    def __init__(
        self,
        timeout: Any = 10,
        verify: Any = True,
        proxies: Any = None,
        headers: dict[str, Any] | None = None,
        content_type: str | None = None,
        **kwargs: Any,
    ) -> None:
        self.timeout = timeout if timeout else 10
        self.verify = verify
        self.proxies = proxies
        self.headers = {str(k): str(v) for k, v in (headers or {}).items() if v is not None}
        if content_type and "Content-Type" not in self.headers:
            self.headers["Content-Type"] = content_type

    def _merged_headers(self, headers: dict[str, Any] | None = None) -> dict[str, str]:
        merged = dict(self.headers)
        if headers:
            merged.update({str(k): str(v) for k, v in headers.items() if v is not None})
        return merged

    def post_res(
        self,
        url: str,
        *,
        json: Any = None,
        headers: dict[str, Any] | None = None,
        params: Any = None,
        allow_redirects: bool = False,
        raise_exception: bool = False,
        **kwargs: Any,
    ) -> _CompatResponse:
        with httpx.Client(timeout=self.timeout, verify=self.verify) as client:
            response = client.post(
                str(url),
                json=json,
                headers=self._merged_headers(headers),
                params=params,
                follow_redirects=allow_redirects,
            )
        return _CompatResponse(response, content=response.content)

    @contextmanager
    def get_stream(
        self,
        url: str,
        *,
        allow_redirects: bool = False,
        headers: dict[str, Any] | None = None,
        **kwargs: Any,
    ):
        with httpx.Client(timeout=self.timeout, verify=self.verify) as client:
            with client.stream(
                "GET",
                str(url),
                headers=self._merged_headers(headers),
                follow_redirects=allow_redirects,
            ) as response:
                yield _CompatResponse(response)


_AGENT_THREAD_KEY = "agent_threads"
_agent_lock = threading.Lock()


def _assistant_headers(token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def _create_assistant_thread(client: httpx.Client, base: str, headers: dict[str, str]) -> str:
    response = client.post(f"{base}/assistant/threads", headers=headers)
    if response.status_code >= 400:
        raise RuntimeError(f"CineCircuit 助手创建会话失败：HTTP {response.status_code}")
    data = response.json()
    thread_id = str((data or {}).get("id") or "")
    if not thread_id:
        raise RuntimeError("CineCircuit 助手未返回会话 ID")
    return thread_id


def run_cc_agent(session_id: str, prompt: str, get_data, save_data) -> str:
    """Ask the CineCircuit assistant in a saved thread (ported from the upstream plugin)."""

    token = cc_api_token()
    if not token:
        raise RuntimeError("未找到 CineCircuit API 令牌，无法调用助手")
    base = cc_base_url()
    headers = _assistant_headers(token)
    stored = get_data(_AGENT_THREAD_KEY)
    threads = dict(stored) if isinstance(stored, dict) else {}
    with _agent_lock:
        thread_id = str(threads.get(session_id) or "")

    def remember(new_id: str) -> None:
        with _agent_lock:
            latest = get_data(_AGENT_THREAD_KEY)
            mapping = dict(latest) if isinstance(latest, dict) else {}
            mapping[session_id] = new_id
            save_data(_AGENT_THREAD_KEY, mapping)

    with httpx.Client(timeout=300.0) as client:
        if not thread_id:
            thread_id = _create_assistant_thread(client, base, headers)
            remember(thread_id)
        payload = {"text": str(prompt or "")[:3900], "request_id": uuid.uuid4().hex}
        response = client.post(
            f"{base}/assistant/threads/{thread_id}/messages",
            headers=headers,
            json=payload,
        )
        if response.status_code == 404:
            thread_id = _create_assistant_thread(client, base, headers)
            remember(thread_id)
            response = client.post(
                f"{base}/assistant/threads/{thread_id}/messages",
                headers=headers,
                json=payload,
            )
        if response.status_code == 409:
            time.sleep(2.0)
            response = client.post(
                f"{base}/assistant/threads/{thread_id}/messages",
                headers=headers,
                json=payload,
            )
        if response.status_code >= 400:
            detail = ""
            try:
                body = response.json()
                detail = str((body or {}).get("detail") or "")[:200]
            except Exception:
                detail = response.text[:200]
            raise RuntimeError(
                f"CineCircuit 助手返回 HTTP {response.status_code} {detail}".strip()
            )
        data = response.json()
        return str((data or {}).get("text") or "").strip()


class _PluginBase:
    """Minimal CC _PluginBase surface: plugin data lives in CC scoped state."""

    _state_store: Any = None

    def bind_store(self, store: Any) -> None:
        self._state_store = store

    def get_data(self, key: str, default: Any = None) -> Any:
        store = self._state_store
        if store is None:
            return default
        try:
            value = store.get(key)
        except Exception:
            return default
        return default if value is None else value

    def save_data(self, key: str, value: Any) -> None:
        store = self._state_store
        if store is not None:
            store.set(key, value)

    def del_data(self, key: str) -> None:
        store = self._state_store
        if store is not None:
            try:
                store.delete(key)
            except Exception:
                pass

    def update_config(self, config: dict[str, Any]) -> bool:
        # CineCircuit persists config itself and resets run_once before calling run().
        return True
