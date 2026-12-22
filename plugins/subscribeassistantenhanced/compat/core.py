# -*- coding: utf-8 -*-
"""MoviePilot 数据契约与解析工具的最小同构实现。"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from urllib.parse import urlsplit


class _StrEnum(str, Enum):
    def __str__(self) -> str:
        return str(self.value)


class MediaType(_StrEnum):
    UNKNOWN = "未知"
    MOVIE = "电影"
    TV = "电视剧"
    MUSIC = "音乐"
    ANIME = "动漫"
    SHOW = "综艺"
    DOCUMENTARY = "纪录片"

    @classmethod
    def from_any(cls, value: Any) -> "MediaType":
        if isinstance(value, cls):
            return value
        text = str(getattr(value, "value", value) or "").strip().lower()
        if text in {"movie", "film", "电影"}:
            return cls.MOVIE
        if text in {"tv", "series", "show", "电视剧", "剧集"}:
            return cls.TV
        if text in {"anime", "动漫", "动画"}:
            return cls.ANIME
        if text in {"music", "音乐"}:
            return cls.MUSIC
        if text in {"variety", "综艺"}:
            return cls.SHOW
        if text in {"documentary", "纪录片"}:
            return cls.DOCUMENTARY
        return cls.UNKNOWN

    from_agent = from_any


class MediaSource(_StrEnum):
    UNKNOWN = "未知"
    TMDB = "themoviedb"
    DOUBAN = "douban"
    BANGUMI = "bangumi"
    IMDB = "imdb"
    TVDB = "tvdb"

    @classmethod
    def from_any(cls, value: Any) -> "MediaSource":
        if isinstance(value, cls):
            return value
        text = str(getattr(value, "value", value) or "").strip().lower()
        if text in {"tmdb", "themoviedb"}:
            return cls.TMDB
        if text == "douban":
            return cls.DOUBAN
        if text == "bangumi":
            return cls.BANGUMI
        if text == "imdb":
            return cls.IMDB
        if text == "tvdb":
            return cls.TVDB
        return cls.UNKNOWN

    from_agent = from_any


class EventType(_StrEnum):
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


class ChainEventType(_StrEnum):
    ResourceSelection = "ResourceSelection"
    ResourceDownload = "ResourceDownload"
    ResourceSubmit = "ResourceSubmit"
    TransferIntercept = "TransferIntercept"
    SubscribeCompletionCheck = "SubscribeCompletionCheck"
    SubscribeEpisodesRefresh = "SubscribeEpisodesRefresh"
    PluginDataReset = "PluginDataReset"


class SystemConfigKey(_StrEnum):
    DefaultTvSubscribeConfig = "DefaultTvSubscribeConfig"
    DefaultMovieSubscribeConfig = "DefaultMovieSubscribeConfig"


class NotificationType(_StrEnum):
    Subscribe = "Subscribe"
    Download = "Download"
    Organize = "Organize"
    SiteMessage = "SiteMessage"
    MediaServer = "MediaServer"
    Manual = "Manual"
    Plugin = "Plugin"
    Agent = "Agent"
    Other = "Other"


class Response:
    def __init__(self, success: bool = False, message: str = "", data: Any = None, code: int = 0, **kwargs: Any) -> None:
        self.success = bool(success)
        self.message = str(message or kwargs.get("msg") or "")
        self.data = data
        self.code = code

    def dict(self) -> Dict[str, Any]:
        return {"code": self.code, "success": self.success, "message": self.message, "data": self.data}

    def model_dump(self) -> Dict[str, Any]:
        return self.dict()

    def get(self, key: str, default: Any = None) -> Any:
        return self.dict().get(key, default)

    def __getitem__(self, key: str) -> Any:
        return self.dict()[key]

    @classmethod
    def __class_getitem__(cls, item: Any) -> Any:
        return cls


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
        self.type = str(kwargs.get("type") or "file")
        self.name = str(kwargs.get("name") or "")
        self.size = int(kwargs.get("size") or 0)
        self.extension = str(kwargs.get("extension") or "")
        for key, value in kwargs.items():
            if not hasattr(self, key):
                setattr(self, key, value)

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        return dict(self.__dict__)


def _to_int(value: Any, default: int = 0) -> int:
    try:
        if value is None or value == "":
            return default
        if isinstance(value, bool):
            return int(value)
        if isinstance(value, (int, float)):
            return int(value)
        match = re.search(r"-?\d+", str(value))
        return int(match.group()) if match else default
    except Exception:
        return default


class MetaInfo:
    """片名/种子名解析：标题、年份、季、集范围、类型。"""

    _RE_SXXEXX = re.compile(r"(?i)\bS(\d{1,2})\s*E(\d{1,4})(?:\s*-\s*E?(\d{1,4}))?\b")
    _RE_SEASON = re.compile(r"(?i)(?:\bS(\d{1,2})\b|第\s*(\d{1,2})\s*季|season\s*(\d{1,2}))")
    _RE_EP = re.compile(r"(?i)(?:\bEP?\s*(\d{1,4})(?:\s*-\s*EP?(\d{1,4}))?|第\s*(\d{1,4})\s*[集话話]|\[(\d{1,3})\])")
    _RE_TOTAL = re.compile(r"(?i)(?:全\s*(\d{1,4})\s*集|共\s*(\d{1,4})\s*集|complete\s*(\d{1,4})\s*(?:eps?|episodes?)|(\d{1,4})\s*(?:eps?|episodes?)\s*complete)")
    _RE_YEAR = re.compile(r"(?<![A-Za-z0-9])((?:19|20)\d{2})(?![A-Za-z0-9])")
    _RE_TECH = re.compile(
        r"(?i)\b(?:2160p|1080p|720p|480p|4k|8k|bluray|blu-ray|web-dl|webrip|web|hdtv|dvdrip|"
        r"remux|x264|x265|h264|h265|hevc|avc|aac|ac3|dts|flac|atmos|hdr|hdr10|dv|dovi|"
        r"10bit|8bit|proper|repack|internal|multi|subbed|dubbed|chs|cht|gb|big5)\b"
    )

    def __init__(self, name: Any = "", subtitle: Any = "", **kwargs: Any) -> None:
        raw_name = kwargs.get("title") or kwargs.get("name")
        if not raw_name and isinstance(name, str):
            raw_name = name
        if not raw_name and name is not None and not isinstance(name, str):
            raw_name = getattr(name, "title", "") or str(name)
        self.org_string = str(raw_name or "")
        self.subtitle = str(subtitle or kwargs.get("subtitle") or "")
        text = self.org_string + " " + self.subtitle
        self.season: int = 0
        self.begin_season: Any = None
        self.episode: int = 0
        self.begin_episode: int = 0
        self.end_episode: int = 0
        self.episode_list: List[int] = []
        self.total_episode: int = 0
        self.year: str = ""
        self.title: str = ""
        self.type: Any = MediaType.MOVIE
        self.media_source: Any = MediaSource.UNKNOWN
        self.media_id: Any = None
        self.part: str = ""
        self.custom_words: Any = kwargs.get("custom_words")
        self._parse(self.org_string)
        for key, value in kwargs.items():
            if key not in {"title", "name", "subtitle", "custom_words"}:
                setattr(self, key, value)

    def _parse(self, text: str) -> None:
        source = str(text or "")
        combined = (source + " " + self.subtitle).strip()
        m = self._RE_SXXEXX.search(combined)
        if m:
            self.type = MediaType.TV
            self.season = _to_int(m.group(1))
            begin = _to_int(m.group(2))
            end = _to_int(m.group(3), begin) if m.group(3) else begin
            if end < begin:
                end = begin
            self.begin_episode = begin
            self.end_episode = end
            self.episode = begin
            self.episode_list = list(range(begin, end + 1)) if begin else []
        else:
            sm = self._RE_SEASON.search(combined)
            if sm:
                self.type = MediaType.TV
                self.season = _to_int(sm.group(1) or sm.group(2) or sm.group(3))
            ep = self._RE_EP.search(combined)
            if ep:
                self.type = MediaType.TV
                begin = _to_int(ep.group(1) or ep.group(3) or ep.group(4))
                end = _to_int(ep.group(2), begin) if ep.group(2) else begin
                self.begin_episode = begin
                self.end_episode = end
                self.episode = begin
                self.episode_list = list(range(begin, end + 1)) if begin else []
        total = self._RE_TOTAL.search(combined)
        if total:
            self.type = MediaType.TV
            number = _to_int(next((g for g in total.groups() if g), 0))
            if number:
                self.total_episode = number
                self.end_episode = max(self.end_episode, number)
                if not self.episode_list and not self.begin_episode:
                    self.begin_episode = 1
        year = self._RE_YEAR.search(source) or self._RE_YEAR.search(combined)
        if year:
            self.year = year.group(1)
        if self.season:
            self.begin_season = self.season
        self.title = self._clean_title(source)

    @staticmethod
    def _clean_title(text: str) -> str:
        value = str(text or "")
        value = re.sub(r"[\[【(（][^\]】)）]*[\]】)）]", " ", value)
        value = MetaInfo._RE_TECH.split(value)[0]
        value = re.sub(r"(?i)\s*\bS\d{1,2}\s*E\d{1,4}(?:\s*-\s*E?\d{1,4})?\b.*$", "", value)
        value = re.sub(r"(?i)\s*(?:第\s*\d{1,2}\s*季|season\s*\d{1,2}).*$", "", value)
        value = MetaInfo._RE_YEAR.sub(" ", value)
        value = re.sub(r"[_.]+", " ", value)
        value = re.sub(r"\s+", " ", value).strip(" -–—:：")
        return value

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}


class MediaInfo:
    """影视元数据容器：兼容字段读取、from_dict 与常见展示方法。"""

    def __init__(self, **kwargs: Any) -> None:
        defaults: Dict[str, Any] = {
            "type": MediaType.UNKNOWN,
            "title": "",
            "original_title": "",
            "year": "",
            "media_source": MediaSource.UNKNOWN,
            "media_id": None,
            "tmdb_id": None,
            "douban_id": None,
            "imdb_id": None,
            "season": 0,
            "episode": 0,
            "seasons": [],
            "episodes": {},
            "season_info": [],
            "vote_average": 0.0,
            "rating": 0.0,
            "overview": "",
            "poster_path": "",
            "backdrop_path": "",
            "release_date": "",
            "first_air_date": "",
            "air_date": "",
            "networks": [],
            "category": "",
            "tmdb_info": {},
            "next_episode_to_air": None,
            "last_episode_to_air": None,
            "status": "",
            "genres": [],
            "runtime": 0,
        }
        for key, value in defaults.items():
            setattr(self, key, value)
        self._apply(kwargs)

    def _apply(self, data: Dict[str, Any]) -> None:
        for key, value in (data or {}).items():
            if key in {"type", "media_type"}:
                setattr(self, "type", MediaType.from_any(value))
            elif key in {"media_source", "source_key"}:
                setattr(self, "media_source", MediaSource.from_any(value))
            elif key == "media_id":
                setattr(self, "media_id", value if value not in (None, "") else data.get("source_id"))
            elif key == "source_id":
                if not getattr(self, "media_id", None):
                    setattr(self, "media_id", value)
            elif key == "tmdb_id":
                setattr(self, "tmdb_id", value)
            else:
                try:
                    setattr(self, key, value)
                except Exception:
                    pass

    def from_dict(self, data: Any) -> "MediaInfo":
        if not isinstance(data, dict):
            return self
        self._apply(data)
        if not self.season_info and self.seasons:
            self.season_info = list(self.seasons) if isinstance(self.seasons, list) else []
        if not self.tmdb_id:
            if self.media_source == MediaSource.TMDB and self.media_id:
                self.tmdb_id = _to_int(self.media_id, 0) or None
        return self

    @property
    def title_year(self) -> str:
        title = str(self.title or "")
        return f"{title} ({self.year})" if self.year else title

    def get_message_image(self) -> str:
        for attr in ("backdrop_path", "poster_path", "backdrop", "poster"):
            value = getattr(self, attr, "")
            if isinstance(value, str) and value.strip():
                return value.strip()
        return ""

    def get_poster_image(self) -> str:
        return str(getattr(self, "poster_path", "") or getattr(self, "poster", "") or "")

    def get_backdrop_image(self) -> str:
        return str(getattr(self, "backdrop_path", "") or getattr(self, "backdrop", "") or "")

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        result: Dict[str, Any] = {}
        for key, value in self.__dict__.items():
            if key.startswith("_"):
                continue
            if isinstance(value, Enum):
                result[key] = value.value
            else:
                result[key] = value
        return result

    model_dump = to_dict


class TorrentInfo:
    """下载任务标准化对象（兼容 MoviePilot TorrentInfo 常用属性）。"""

    def __init__(self, **kwargs: Any) -> None:
        defaults: Dict[str, Any] = {
            "hash": "",
            "title": "",
            "name": "",
            "state": "",
            "progress": 0.0,
            "total_size": 0,
            "target_size": 0,
            "downloaded": 0,
            "uploaded": 0,
            "ratio": 0.0,
            "dltime": 0,
            "seeding_time": 0,
            "iatime": 0,
            "avg_upspeed": 0,
            "add_time": "",
            "add_on": 0,
            "tags": [],
            "tracker": "",
            "tracker_responses": [],
            "completed": False,
            "completion_time": 0.0,
            "site": None,
            "site_name": "",
            "enclosure": None,
            "page_url": None,
            "description": "",
            "pri_order": 0,
            "episode_list": [],
        }
        for key, value in defaults.items():
            setattr(self, key, value)
        for key, value in kwargs.items():
            setattr(self, key, value)
        if not self.title:
            self.title = self.name
        if not self.name:
            self.name = self.title

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        return dict(self.__dict__)


def torrent_resource_identity(torrent_info: Any) -> Optional[tuple[str, str]]:
    """从种子链接/站点提取稳定资源身份键；缺失时返回 None。"""
    if torrent_info is None:
        return None
    enclosure = getattr(torrent_info, "enclosure", None) or ""
    page_url = getattr(torrent_info, "page_url", None) or ""
    site = str(getattr(torrent_info, "site", "") or getattr(torrent_info, "site_name", "") or "").strip()
    url = enclosure or page_url
    if url:
        try:
            parsed = urlsplit(str(url))
            host = (parsed.hostname or "").lower()
            identity = parsed.path + ("?" + parsed.query if parsed.query else "")
            # 去掉 passkey/token 参数只保留稳定 path 段
            identity = re.sub(r"(?i)(passkey|torrent_pass|authkey|token)=([^&]+)", r"\1=", identity)
            return (site or host, identity)
        except Exception:
            pass
    torrent_hash = str(getattr(torrent_info, "hash", "") or "").strip().lower()
    if torrent_hash:
        return (site or "hash", torrent_hash)
    return None


class Episode(dict):
    """TMDB 分集对象：同时支持 dict 读取与属性访问（ep.air_date）。"""

    def __getattr__(self, name: str) -> Any:
        try:
            return self[name]
        except KeyError:
            raise AttributeError(name) from None

    def __setattr__(self, name: str, value: Any) -> None:
        self[name] = value


class Event:
    def __init__(self, event_type: Any, event_data: Optional[Any] = None) -> None:
        self.event_type = event_type
        self.event_data = event_data if event_data is not None else {}

    def __repr__(self) -> str:  # pragma: no cover
        return f"Event({self.event_type!r})"


# ---------------------------------------------------------------- 事件数据
@dataclass
class SubscribeEpisodesRefreshEventData:
    subscribe_id: Any = None
    subscribe: Any = None
    mediainfo: Any = None
    media_source: Any = None
    media_id: Any = None
    season: Any = None
    current_total_episode: int = 0
    scene: str = ""
    episodes: Any = None


@dataclass
class SubscribeCompletionCheckEventData:
    subscribe: Any = None
    mediainfo: Any = None
    meta: Any = None
    cancel: bool = False
    source: str = ""
    reason: str = ""


# ---------------------------------------------------------------- 通知结构
class ContentType:
    SubscribeAdded = "SubscribeAdded"
    SubscribeComplete = "SubscribeComplete"
    DownloadAdded = "DownloadAdded"
    Organize = "Organize"
    OrganizeSuccess = "OrganizeSuccess"
    Manual = "Manual"


@dataclass
class NotificationField:
    label: str
    value: Any
    full_width: bool = False


@dataclass
class NotificationLink:
    label: str
    url: str

    def __post_init__(self) -> None:
        if not str(self.url or "").strip():
            raise ValueError("通知链接地址不能为空")


@dataclass
class NotificationBlock:
    text: Optional[str] = None
    title: Optional[str] = None
    collapsed: bool = False


@dataclass
class NotificationContent:
    title: Optional[str] = None
    fields: List[NotificationField] = field(default_factory=list)
    blocks: List[NotificationBlock] = field(default_factory=list)
    links: List[NotificationLink] = field(default_factory=list)
    footer: Optional[str] = None

    def plain_text(self) -> str:
        lines: List[str] = []
        if self.title:
            lines.append(str(self.title))
        for item in self.fields:
            if item.value not in (None, ""):
                lines.append(f"{item.label}：{item.value}")
        for block in self.blocks:
            if block.title and not block.collapsed:
                lines.append(str(block.title))
            if block.text:
                lines.append(str(block.text))
        for link in self.links:
            if link.url:
                lines.append(f"{link.label}：{link.url}")
        if self.footer:
            lines.append(str(self.footer))
        return "\n".join(line for line in lines if str(line).strip())


@dataclass
class PluginNotificationSample:
    title: str = ""
    text: str = ""
    content: Any = None
    variables: Dict[str, Any] = field(default_factory=dict)
    media_scene: Any = None


@dataclass
class PluginNotificationType:
    type: str = ""
    name: str = ""
    description: str = ""
    sample: Any = None
