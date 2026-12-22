# -*- coding: utf-8 -*-
"""MoviePilot 核心契约兼容实现：Response / 枚举 / 模型 / 事件 / 调度 / 插件基类。"""
from __future__ import annotations

import re
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any, Callable, Dict, List, Optional

from . import cron as _cron
from .rt import LOGGER, PluginDatabase, host_state, kv_store


# ------------------------------------------------------------------ Response
class Response:
    """MP ``Response`` 最小同构实现。"""

    def __init__(self, success: bool = False, message: str = "", data: Any = None,
                 code: int = 0, **kwargs: Any) -> None:
        if "msg" in kwargs and not message:
            message = kwargs.get("msg") or ""
        self.success = bool(success)
        self.message = str(message or "")
        self.data = data
        self.code = code

    def dict(self) -> Dict[str, Any]:
        return {"code": self.code, "success": self.success, "message": self.message, "data": self.data}

    def model_dump(self) -> Dict[str, Any]:
        return self.dict()

    def json(self) -> str:
        import json

        return json.dumps(self.dict(), ensure_ascii=False, default=str)

    def __getitem__(self, key: str) -> Any:
        return self.dict()[key]

    def get(self, key: str, default: Any = None) -> Any:
        return self.dict().get(key, default)

    def __repr__(self) -> str:  # pragma: no cover
        return f"Response(success={self.success}, message={self.message!r})"


# ------------------------------------------------------------------ 枚举
class MediaType(str, Enum):
    def __str__(self) -> str:
        return str(self.value)

    UNKNOWN = "未知"
    MOVIE = "电影"
    TV = "电视剧"
    MUSIC = "音乐"
    ANIME = "动漫"
    SHOW = "综艺"
    DOCUMENTARY = "纪录片"

    @classmethod
    def from_agent(cls, value: Any) -> "MediaType":
        text = str(getattr(value, "value", value) or "").strip().lower()
        mapping = {
            "movie": cls.MOVIE, "film": cls.MOVIE, "电影": cls.MOVIE,
            "tv": cls.TV, "series": cls.TV, "show": cls.TV, "电视剧": cls.TV, "剧集": cls.TV,
            "anime": cls.ANIME, "动漫": cls.ANIME, "动画": cls.ANIME,
            "music": cls.MUSIC, "音乐": cls.MUSIC,
            "documentary": cls.DOCUMENTARY, "纪录片": cls.DOCUMENTARY,
            "variety": cls.SHOW, "综艺": cls.SHOW,
        }
        return mapping.get(text, cls.UNKNOWN)

    from_any = from_agent


class MediaSource(str, Enum):
    def __str__(self) -> str:
        return str(self.value)

    UNKNOWN = "未知"
    TMDB = "themoviedb"
    DOUBAN = "douban"
    BANGUMI = "bangumi"
    IMDB = "imdb"
    TVDB = "tvdb"

    @classmethod
    def from_agent(cls, value: Any) -> "MediaSource":
        text = str(getattr(value, "value", value) or "").strip().lower()
        mapping = {
            "tmdb": cls.TMDB, "themoviedb": cls.TMDB,
            "douban": cls.DOUBAN,
            "bangumi": cls.BANGUMI,
            "imdb": cls.IMDB,
            "tvdb": cls.TVDB,
        }
        return mapping.get(text, cls.UNKNOWN)

    from_any = from_agent


class EventType(str, Enum):
    def __str__(self) -> str:
        return str(self.value)

    TransferComplete = "TransferComplete"
    PluginAction = "PluginAction"
    PluginReload = "PluginReload"
    SiteUpdated = "SiteUpdated"
    SiteDeleted = "SiteDeleted"
    SiteRefreshed = "SiteRefreshed"
    DownloadAdded = "DownloadAdded"
    DownloadComplete = "DownloadComplete"
    DownloadFileDeleted = "DownloadFileDeleted"
    SubscribeAdded = "SubscribeAdded"
    SubscribeDeleted = "SubscribeDeleted"
    SubscribeModified = "SubscribeModified"
    SubscribeComplete = "SubscribeComplete"
    PluginDataReset = "PluginDataReset"
    StorageAurora = "StorageAurora"
    OrganizerCompleted = "OrganizerCompleted"
    MetadataScraped = "MetadataScraped"
    SyncCompleted = "SyncCompleted"


# ------------------------------------------------------------------ FileItem / MediaInfo / MetaInfo
@dataclass
class FileItem:
    path: str = ""
    storage: str = "local"
    type: str = "file"
    name: str = ""
    size: int = 0
    extension: str = ""

    def __init__(self, **kwargs: Any) -> None:
        self.path = str(kwargs.get("path") or "")
        self.storage = str(kwargs.get("storage") or "local")
        self.type = str(kwargs.get("type") or ("dir" if str(self.path).endswith("/") else "file"))
        self.name = str(kwargs.get("name") or "")
        self.size = int(kwargs.get("size") or 0)
        self.extension = str(kwargs.get("extension") or "")
        for k, v in kwargs.items():
            if not hasattr(self, k):
                setattr(self, k, v)

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)


class MediaInfo:
    """影视元数据对象（宽松属性容器，支持常见字段与 get()/model_dump()）。"""

    def __init__(self, **kwargs: Any) -> None:
        defaults = {
            "type": None, "title": "", "original_title": "", "year": "",
            "media_source": None, "media_id": None, "tmdb_id": None, "douban_id": None,
            "imdb_id": None, "tvdb_id": None, "bangumi_id": None,
            "season": 0, "episode": 0, "seasons": {}, "episodes": {},
            "vote_average": 0.0, "rating": 0.0, "overview": "", "poster_path": "",
            "backdrop_path": "", "category": "",
        }
        for k, v in defaults.items():
            setattr(self, k, v)
        for k, v in kwargs.items():
            setattr(self, k, v)

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}

    model_dump = to_dict

    def get_poster_image(self) -> str:
        url = str(getattr(self, "poster_path", "") or "")
        return url if url.startswith(("http://", "https://")) else ""

    def get_backdrop_image(self) -> str:
        url = str(getattr(self, "backdrop_path", "") or "")
        return url if url.startswith(("http://", "https://")) else ""


def _to_int(v: Any, default: int = 0) -> int:
    try:
        if v is None:
            return default
        if isinstance(v, (int, float)):
            return int(v)
        m = re.search(r"\d+", str(v))
        return int(m.group()) if m else default
    except Exception:
        return default


class MetaInfo:
    """种子/片名解析的最小实现：标题、年份、季、集、类型。"""

    _RE_SEASON_EP = re.compile(r"(?i)(?:S(\d{1,2})\s*E(\d{1,4})(?:\s*-\s*E?(\d{1,4}))?|S(\d{1,2})\b|第\s*(\d{1,2})\s*季|EP?\s*(\d{1,4})(?:\s*-\s*EP?(\d{1,4}))?)")

    def __init__(self, name: Any = "", **kwargs: Any) -> None:
        self.org_string = str(name or "")
        text = self.org_string
        self.season: int = 0
        self.episode: int = 0
        self.begin_episode: int = 0
        self.end_episode: int = 0
        self.type: Any = MediaType.MOVIE
        self.title: str = ""
        self.year: str = ""
        self.part: str = ""
        self.media_source: Any = None
        self.media_id: Any = None
        try:
            m = self._RE_SEASON_EP.search(text)
            if m:
                self.type = MediaType.TV
                s = m.group(1) or m.group(4) or m.group(5)
                self.season = _to_int(s, 0)
                e1 = m.group(2) or m.group(6)
                e2 = m.group(3) or m.group(7)
                self.begin_episode = _to_int(e1, 0)
                self.end_episode = _to_int(e2, self.begin_episode) if e2 else self.begin_episode
                self.episode = self.begin_episode
            y = re.search(r"[\(\[\s.]((?:19|20)\d{2})[\)\]\s.]", " " + text + " ")
            if y:
                self.year = y.group(1)
        except Exception:
            pass
        self.title = self._clean_title(text)
        for k, v in kwargs.items():
            setattr(self, k, v)

    @staticmethod
    def _clean_title(text: str) -> str:
        t = str(text or "")
        t = re.sub(r"[\[【][^\]】]*[\]】]", " ", t)
        t = re.split(
            r"(?i)\b(?:1080p|2160p|720p|480p|4k|bluray|blu-ray|web-dl|webrip|hdtv|remux|"
            r"x264|x265|hevc|h\.264|h\.265|aac|dts|flac|hdr|dolby|atmos|proper|repack)\b",
            t,
        )[0]
        cleaned = re.sub(r"[_./]+", " ", t)
        # 季集标记（S02E13 / S02E13-E14）不属于标题
        cleaned = re.sub(r"(?i)\s*\bS\d{1,2}\s*E\d{1,4}(?:\s*-\s*E?\d{1,4})?\b.*$", "", cleaned)
        # 片名后的年份（2023 / (2023) / [2023]）不属于标题
        without_year = re.sub(
            r"(?<![A-Za-z0-9])\(?\[?\s*(?:19|20)\d{2}\s*[\])）】]?(?![A-Za-z0-9])",
            " ",
            cleaned,
        )
        without_year = re.sub(r"\s+", " ", without_year).strip(" -–—:：")
        cleaned = re.sub(r"\s+", " ", cleaned).strip(" -–—:：")
        if without_year:
            cleaned = without_year
        return cleaned.strip()

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}


# ------------------------------------------------------------------ 事件
class Event:
    def __init__(self, event_type: Any, event_data: Optional[Dict[str, Any]] = None) -> None:
        self.event_type = event_type
        self.event_data = dict(event_data or {})

    def __repr__(self) -> str:  # pragma: no cover
        return f"Event({self.event_type!r}, {self.event_data!r})"


class _EventManager:
    def __init__(self) -> None:
        # CC 每次调用都会清空插件包模块并重新导入 compat/core_shim；
        # 事件处理器必须挂在跨重载的 host_state 上，否则重载后 eventmanager 变成空表，
        # 插件 on_event 收到 CC 事件后会派发给 0 个处理器。
        st = host_state()
        lock = getattr(st, "_event_lock", None)
        if lock is None:
            lock = threading.RLock()
            st._event_lock = lock
        handlers = getattr(st, "event_handlers", None)
        if not isinstance(handlers, dict):
            handlers = {}
            st.event_handlers = handlers
        self._lock = lock
        self._handlers: Dict[str, List[Callable]] = handlers

    @staticmethod
    def _key(event_type: Any) -> str:
        return str(getattr(event_type, "value", event_type) or "")

    def register(self, event_type: Any):
        key = self._key(event_type)

        def _deco(fn: Callable) -> Callable:
            with self._lock:
                bucket = self._handlers.setdefault(key, [])
                # 热重载会重复执行类体并重新注册同名处理器：按函数名去重（后注册的替换旧的）
                fname = getattr(fn, "__name__", "")
                bucket[:] = [h for h in bucket if getattr(h, "__name__", "") != fname]
                bucket.append(fn)
            return fn

        return _deco

    def handlers(self, event_type: Any) -> List[Callable]:
        with self._lock:
            return list(self._handlers.get(self._key(event_type), []))

    def clear(self) -> None:
        with self._lock:
            self._handlers.clear()

    def send_event(self, event_type: Any, event_data: Optional[Dict[str, Any]] = None) -> int:
        ev = Event(event_type, event_data or {})
        return dispatch_event(ev.event_type, ev.event_data, event=ev)


def dispatch_event(event_type: Any, event_data: Optional[Dict[str, Any]] = None,
                   event: Optional[Event] = None) -> int:
    """把事件派发给已注册的处理器（优先绑定当前活跃插件实例）。"""
    st = host_state()
    ev = event or Event(event_type, event_data or {})
    key = _EventManager._key(event_type)
    handlers = eventmanager.handlers(key)
    inst = st.mf
    count = 0
    for fn in handlers:
        try:
            if inst is not None:
                try:
                    fn(inst, ev)
                    count += 1
                    continue
                except TypeError:
                    pass
            fn(ev)
            count += 1
        except Exception as err:
            try:
                LOGGER.warning(f"事件处理器执行失败 {key}: {err}")
            except Exception:
                pass
    return count


eventmanager = _EventManager()


# ------------------------------------------------------------------ 调度
class Scheduler:
    """MP 调度器门面：update_plugin_job 触发宿主重新拉取 get_service()。"""

    def update_plugin_job(self, plugin_id: str) -> None:
        fn = getattr(host_state(), "scheduler_reload_cb", None)
        if callable(fn):
            try:
                fn(plugin_id)
            except Exception:
                pass


# ------------------------------------------------------------------ 插件基类
class _PluginBase:
    """MoviePilot ``_PluginBase`` 最小同构实现。"""

    _config: Dict[str, Any] = {}

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self._config = {}

    # ---- 数据 / 配置 ----
    def get_data(self, key: str, plugin_id: Optional[str] = None, default: Any = None) -> Any:
        del plugin_id
        try:
            return kv_store().get(str(key), default)
        except Exception:
            return default

    def save_data(self, key: str, value: Any, plugin_id: Optional[str] = None) -> None:
        del plugin_id
        try:
            kv_store().set(str(key), value)
        except Exception:
            pass

    def del_data(self, key: str, plugin_id: Optional[str] = None) -> None:
        del plugin_id
        try:
            kv_store().delete(str(key))
        except Exception:
            pass

    def update_config(self, config: Dict[str, Any]) -> None:
        st = host_state()
        st.config = dict(config or {})
        cb = getattr(st, "save_config_cb", None)
        if callable(cb):
            try:
                cb(st.config)
            except Exception as err:
                LOGGER.warning(f"保存配置失败: {err}")

    def get_data_path(self) -> Any:
        return host_state().ensure_dirs()

    def get_database(self) -> PluginDatabase:
        return PluginDatabase()

    # ---- 通知 ----
    def post_message(self, title: str = "", text: str = "", image: Any = None,
                     **kwargs: Any) -> Any:
        st = host_state()
        sink = getattr(st, "notify_sink", None)
        if callable(sink):
            try:
                return sink(title=str(title or ""), text=str(text or ""), image=image)
            except Exception as err:
                LOGGER.warning(f"发送通知失败: {err}")
        LOGGER.info(f"[通知] {title}: {text}")
        return None

    def get_state(self) -> bool:
        return False

    def stop_service(self) -> None:
        return None
