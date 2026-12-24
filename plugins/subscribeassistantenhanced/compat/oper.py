# -*- coding: utf-8 -*-
"""MoviePilot 订阅仓储/历史数据操作到 CineCircuit 内部服务的适配。"""
from __future__ import annotations

import json
import os
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Iterable, List, Optional, Tuple

from .core import MediaSource, MediaType
from .runtime import current_runtime, log_warning

_LOCAL_TZ = timezone(timedelta(hours=8))


def _int(value: Any, default: int = 0) -> int:
    try:
        if value is None or value == "":
            return default
        return int(float(value))
    except (TypeError, ValueError):
        return default


def _bool(value: Any) -> bool:
    if isinstance(value, str):
        return value.strip().lower() in {"1", "true", "yes", "on"}
    return bool(value)


def mp_source(value: Any) -> str:
    source = MediaSource.from_any(value)
    if source == MediaSource.TMDB:
        return "themoviedb"
    if source == MediaSource.DOUBAN:
        return "douban"
    if source == MediaSource.BANGUMI:
        return "bangumi"
    if source == MediaSource.IMDB:
        return "imdb"
    if source == MediaSource.TVDB:
        return "tvdb"
    return str(value or "")


def cc_source(value: Any) -> str:
    text = str(getattr(value, "value", value) or "").strip().lower()
    if text in {"tmdb", "themoviedb"}:
        return "tmdb"
    if text in {"douban"}:
        return "douban"
    if text in {"bangumi"}:
        return "bangumi"
    if text in {"imdb"}:
        return "imdb"
    if text in {"tvdb"}:
        return "tvdb"
    return text


def mp_media_type(value: Any) -> str:
    mtype = MediaType.from_any(value)
    if mtype == MediaType.MOVIE:
        return "电影"
    if mtype == MediaType.TV:
        return "电视剧"
    return str(getattr(value, "value", value) or "")


def cc_media_type(value: Any) -> str:
    text = str(getattr(value, "value", value) or "").strip().lower()
    if text in {"movie", "film", "电影"}:
        return "movie"
    if text in {"tv", "series", "电视剧", "剧集"}:
        return "tv"
    return text


def _format_local(epoch: Any) -> str:
    try:
        value = float(epoch or 0)
    except (TypeError, ValueError):
        value = 0.0
    if value <= 0:
        return ""
    return datetime.fromtimestamp(value, tz=_LOCAL_TZ).strftime("%Y-%m-%d %H:%M:%S")


def _parse_iso_local(value: Any) -> str:
    text = str(value or "").strip()
    if not text:
        return ""
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(_LOCAL_TZ).strftime("%Y-%m-%d %H:%M:%S")
    except ValueError:
        return text.replace("T", " ")[:19]


# ------------------------------------------------------------------ 插件扩展数据
def _cc_task_tag() -> str:
    try:
        return str(current_runtime().config_service.get_download_task_tag() or "")
    except Exception:
        return ""


def is_subscription_download_task(task: Any) -> bool:
    """判断 CC 下载任务是否属于订阅下载（带订阅归属或订阅任务标签）。"""
    if not isinstance(task, dict):
        return False
    media = task.get("media") if isinstance(task.get("media"), dict) else {}
    if str(media.get("subscription_id") or "").strip():
        return True
    meta = task.get("metadata") if isinstance(task.get("metadata"), dict) else {}
    if str(meta.get("subscription_id") or "").strip():
        return True
    tag = _cc_task_tag()
    if tag:
        tags = task.get("tags")
        if isinstance(tags, str):
            tags = [part.strip() for part in tags.replace("，", ",").split(",") if part.strip()]
        if isinstance(tags, (list, tuple, set)) and tag in {str(item) for item in tags}:
            return True
    return False


def resolve_subscription_for_task(task: Any, oper: Optional["SubscribeOper"] = None) -> Tuple[Optional["Subscribe"], str]:
    """按 CC 下载任务的媒体归属/标题解析关联订阅，返回 (订阅, 订阅ID)。"""
    if not isinstance(task, dict):
        return None, ""
    oper = oper or SubscribeOper()
    media = task.get("media") if isinstance(task.get("media"), dict) else {}
    meta = task.get("metadata") if isinstance(task.get("metadata"), dict) else {}
    sub_id = str(media.get("subscription_id") or meta.get("subscription_id") or "").strip()
    if sub_id:
        subscribe = oper.get(sub_id)
        if subscribe is not None:
            return subscribe, sub_id
    # 回退：按 source_key/source_id + season + media_type 精确匹配
    source_key = str(media.get("source_key") or meta.get("source_key") or "").strip().lower()
    source_id = str(media.get("source_id") or meta.get("source_id") or "").strip()
    title = str(media.get("title") or "").strip()
    season_raw = str(media.get("season_episode") or media.get("season") or "").strip()
    season_val: Optional[int] = None
    try:
        sm = re.search(r"S(\d{1,2})", season_raw, re.I)
        if sm:
            season_val = int(sm.group(1))
        elif season_raw.isdigit():
            season_val = int(season_raw)
    except Exception:
        season_val = None
    if source_key and source_id:
        try:
            rows = current_runtime().config_service.get_subscriptions() or []
        except Exception:
            rows = []
        for row in rows:
            if not isinstance(row, dict):
                continue
            if str(row.get("source_key") or "").lower() != source_key:
                continue
            if str(row.get("source_id") or "") != source_id:
                continue
            if season_val is not None:
                row_season = str(row.get("season") or "").lstrip("Ss")
                if row_season.isdigit() and int(row_season) != season_val:
                    continue
            try:
                item = Subscribe(oper, row)
                return item, str(row.get("id") or "")
            except Exception:
                continue
    if title:
        try:
            for item in oper.list():
                if item.state in {"N", "R", "P"} and str(item.name or "").strip() == title:
                    # 剧集按季号过滤，避免误归属到其他季
                    if season_val is not None:
                        item_season = str(getattr(item, "season", "") or "").lstrip("Ss")
                        if item_season.isdigit() and int(item_season) != season_val:
                            continue
                    return item, str(item.id)
        except Exception:
            pass
    return None, ""


def _extras() -> Dict[str, Dict[str, Any]]:
    value = current_runtime().get_data("sub_extra", {})
    return value if isinstance(value, dict) else {}


def _get_extra(sid: str) -> Dict[str, Any]:
    value = _extras().get(str(sid))
    return dict(value) if isinstance(value, dict) else {}


def _update_extra(sid: str, updates: Dict[str, Any]) -> None:
    data = _extras()
    item = dict(data.get(str(sid)) or {})
    for key, value in (updates or {}).items():
        if value is None:
            item.pop(key, None)
        else:
            item[key] = value
    data[str(sid)] = item
    current_runtime().save_data("sub_extra", data)


def _drop_extra(sid: str) -> None:
    data = _extras()
    if str(sid) in data:
        data.pop(str(sid), None)
        current_runtime().save_data("sub_extra", data)


class Subscribe:
    """把 CineCircuit 订阅 dict 包装成 MoviePilot 订阅对象语义。"""

    def __init__(self, oper: "SubscribeOper", data: Dict[str, Any]) -> None:
        object.__setattr__(self, "_oper", oper)
        object.__setattr__(self, "_data", dict(data or {}))
        object.__setattr__(self, "_extra", _get_extra(str(data.get("id") or "")))
        object.__setattr__(self, "_overrides", {})
        object.__setattr__(self, "_initial_state", self._compute_state())

    # -------------------------------------------------------------- helpers
    def _val(self, key: str, default: Any = None) -> Any:
        overrides = object.__getattribute__(self, "_overrides")
        if key in overrides:
            return overrides[key]
        data = object.__getattribute__(self, "_data")
        extra = object.__getattribute__(self, "_extra")
        if key in extra and key not in data:
            return extra[key]
        if key in data and data[key] not in (None, ""):
            return data[key]
        if key in extra:
            return extra[key]
        return data.get(key, default)

    def __getattr__(self, name: str) -> Any:
        overrides = object.__getattribute__(self, "_overrides")
        if name in overrides:
            return overrides[name]
        raise AttributeError(name)

    def __setattr__(self, name: str, value: Any) -> None:
        object.__getattribute__(self, "_overrides")[name] = value

    def get(self, key: str, default: Any = None) -> Any:
        try:
            return getattr(self, key)
        except AttributeError:
            return default

    # -------------------------------------------------------------- identity
    @property
    def id(self) -> str:
        return str(self._data.get("id") or "")

    @property
    def name(self) -> str:
        return str(self._val("name", self._data.get("title") or ""))

    @property
    def title(self) -> str:
        return str(self._val("title", self._data.get("title") or ""))

    @property
    def type(self) -> str:
        override = self._overrides.get("type")
        if override is not None:
            return str(getattr(override, "value", override))
        return "电影" if cc_media_type(self._data.get("media_type")) == "movie" else "电视剧"

    @property
    def media_type(self) -> str:
        return cc_media_type(self._data.get("media_type"))

    @property
    def media_source(self) -> str:
        override = self._overrides.get("media_source")
        if override is not None:
            return mp_source(override)
        source = self._extra.get("media_source") or self._data.get("source_key")
        return mp_source(source)

    @property
    def media_id(self) -> str:
        override = self._overrides.get("media_id")
        if override is not None:
            return str(override)
        value = self._extra.get("media_id") or self._data.get("source_id")
        return str(value or "")

    @property
    def original_title(self) -> str:
        return str(self._data.get("original_title") or self._data.get("en_title") or "")

    @property
    def aliases(self) -> List[str]:
        value = self._data.get("aliases")
        return [str(item) for item in value] if isinstance(value, (list, tuple)) else []

    @property
    def year(self) -> str:
        return str(self._val("year", self._data.get("year") or ""))

    @property
    def season(self) -> Optional[int]:
        value = self._overrides.get("season", self._data.get("season"))
        if value in (None, ""):
            return None
        try:
            return int(str(value).lstrip("Ss"))
        except (TypeError, ValueError):
            return None

    @property
    def episode_group(self) -> Optional[str]:
        value = self._extra.get("episode_group") or self._data.get("episode_group_id")
        return str(value) if value else None

    @property
    def total_episode(self) -> int:
        return _int(self._val("total_episode", self._data.get("total_episode")), 0)

    @property
    def start_episode(self) -> int:
        return _int(self._val("start_episode", self._data.get("start_episode")), 0)

    @property
    def lack_episode(self) -> int:
        return _int(self._val("lack_episode", self._data.get("lack_episode")), 0)

    @property
    def completed_episode(self) -> Any:
        return self._val("completed_episode", self._data.get("completed_episode"))

    @property
    def username(self) -> str:
        return str(self._val("username", self._data.get("username") or ""))

    def _compute_state(self) -> str:
        cc_state = str(self._data.get("state") or "N").upper()
        if cc_state == "S" and not self._data.get("enabled", True):
            extra = object.__getattribute__(self, "_extra")
            try:
                tasks = current_runtime().get_data("subscribes", {}) or {}
                task = tasks.get(str(self.id)) or {}
                sources = task.get("pending_sources")
                active = bool(sources) if isinstance(sources, dict) else task.get("state") == "P"
                lifecycle = _int(self._data.get("lifecycle_version"), 1)
                pending_lifecycle = extra.get("_pending_cc_lifecycle")
                if active and pending_lifecycle is not None and _int(pending_lifecycle, -1) == lifecycle:
                    return "P"
            except Exception:
                pass
            return "S"
        return cc_state

    @property
    def state(self) -> str:
        override = self._overrides.get("state")
        if override is not None:
            return str(override)
        return str(object.__getattribute__(self, "_initial_state"))

    @property
    def enabled(self) -> bool:
        return bool(self._data.get("enabled", True))

    @property
    def best_version(self) -> int:
        # MoviePilot 中 best_version 为 0/1 整数档位；CC 为布尔字段
        return 1 if _bool(self._val("best_version", self._data.get("best_version"))) else 0

    @property
    def best_version_full(self) -> int:
        return 1 if _bool(self._val("best_version_full", self._data.get("best_version_full"))) else 0

    @property
    def episode_priority(self) -> Dict[str, Any]:
        value = self._val("episode_priority", self._extra.get("episode_priority") or {})
        return dict(value) if isinstance(value, dict) else {}

    @property
    def current_priority(self) -> int:
        return _int(self._val("current_priority", self._extra.get("current_priority")), 0)

    @property
    def note(self) -> List[Any]:
        value = self._val("note", self._extra.get("note") or [])
        return list(value) if isinstance(value, (list, tuple)) else []

    @property
    def manual_total_episode(self) -> bool:
        override = self._overrides.get("manual_total_episode")
        if override is not None:
            return _bool(override)
        if "manual_total_episode" in self._extra:
            return _bool(self._extra.get("manual_total_episode"))
        return str(self._data.get("episode_count_mode") or "auto") == "manual"

    @property
    def date(self) -> str:
        return _format_local(self._data.get("created_at"))

    @property
    def last_update(self) -> str:
        return _format_local(self._data.get("last_update") or self._data.get("created_at"))

    @property
    def poster(self) -> str:
        return str(self._data.get("poster") or "")

    @property
    def backdrop(self) -> str:
        return str(self._data.get("backdrop") or "")

    @property
    def save_path(self) -> str:
        return str(self._val("save_path", self._data.get("save_path") or ""))

    @property
    def sites(self) -> List[Any]:
        value = self._val("sites")
        if value:
            return list(value) if isinstance(value, (list, tuple)) else [value]
        return list(self._data.get("sources") or [])

    @property
    def filter(self) -> str:
        return str(self._val("filter", ""))

    @property
    def filter_groups(self) -> List[Any]:
        value = self._val("filter_groups", self._data.get("filter_groups") or [])
        return list(value) if isinstance(value, (list, tuple)) else []

    @property
    def custom_words(self) -> str:
        return str(self._val("custom_words", self._data.get("custom_words") or ""))

    @property
    def quality(self) -> str:
        return str(self._val("quality", self._data.get("quality") or ""))

    @property
    def resolution(self) -> str:
        return str(self._val("resolution", self._data.get("resolution") or ""))

    @property
    def effect(self) -> str:
        return str(self._val("effect", self._data.get("effect") or ""))

    @property
    def keyword(self) -> str:
        return str(self._val("keyword", self._data.get("keyword") or ""))

    @property
    def include(self) -> str:
        return str(self._val("include", self._data.get("include") or ""))

    @property
    def exclude(self) -> str:
        return str(self._val("exclude", self._data.get("exclude") or ""))

    @property
    def downloader(self) -> str:
        return str(self._val("downloader", self._data.get("downloader") or ""))

    @property
    def media_category(self) -> str:
        return str(self._val("media_category", self._data.get("media_category") or ""))

    @property
    def search_imdbid(self) -> bool:
        return _bool(self._val("search_imdbid", self._data.get("search_imdbid")))

    @property
    def sites_text(self) -> str:
        return ",".join(str(item) for item in self.sites)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "title": self.title,
            "type": self.type,
            "media_type": self.media_type,
            "year": self.year,
            "season": self.season,
            "episode_group": self.episode_group,
            "media_source": self.media_source,
            "media_id": self.media_id,
            "total_episode": self.total_episode,
            "start_episode": self.start_episode,
            "lack_episode": self.lack_episode,
            "best_version": self.best_version,
            "best_version_full": self.best_version_full,
            "state": self.state,
            "enabled": self.enabled,
            "username": self.username,
            "note": self.note,
            "episode_priority": self.episode_priority,
            "current_priority": self.current_priority,
            "manual_total_episode": self.manual_total_episode,
            "save_path": self.save_path,
            "sites": self.sites,
            "filter": self.filter,
            "filter_groups": self.filter_groups,
            "custom_words": self.custom_words,
            "quality": self.quality,
            "resolution": self.resolution,
            "effect": self.effect,
            "keyword": self.keyword,
            "include": self.include,
            "exclude": self.exclude,
            "downloader": self.downloader,
            "media_category": self.media_category,
            "search_imdbid": self.search_imdbid,
            "date": self.date,
            "last_update": self.last_update,
            "poster": self.poster,
            "backdrop": self.backdrop,
            "source_key": self._data.get("source_key"),
            "source_id": self._data.get("source_id"),
        }

    def __repr__(self) -> str:  # pragma: no cover
        return f"Subscribe(id={self.id!r}, name={self.name!r}, state={self.state!r})"


class SubscribeOper:
    """MoviePilot SubscribeOper 兼容实现（CineCircuit ConfigService 适配）。"""

    def __init__(self, config_service: Any = None, plugin_id: str = "") -> None:
        self._config_service = config_service or current_runtime().config_service

    @property
    def config_service(self) -> Any:
        return self._config_service

    def get(self, subscribe_id: Any) -> Optional[Subscribe]:
        try:
            raw = self._config_service.get_subscription(str(subscribe_id))
        except Exception:
            return None
        if not isinstance(raw, dict):
            return None
        return Subscribe(self, raw)

    def list(self, state: Any = None) -> List[Subscribe]:
        try:
            rows = self._config_service.get_subscriptions() or []
        except Exception:
            rows = []
        items = [Subscribe(self, row) for row in rows if isinstance(row, dict)]
        if state:
            wanted = {
                str(item).strip().upper()
                for item in str(state).split(",")
                if str(item).strip()
            }
            items = [item for item in items if item.state.upper() in wanted]
        return items

    def update(self, subscribe_id: Any, payload: Dict[str, Any]) -> Optional[Subscribe]:
        sid = str(subscribe_id)
        current = self.get(sid)
        if current is None:
            return None
        payload = dict(payload or {})
        extra_updates: Dict[str, Any] = {}
        cc_payload: Dict[str, Any] = {"id": sid}

        def _move_extra(name: str) -> None:
            if name in payload:
                extra_updates[name] = payload.pop(name)

        for key in (
            "note",
            "episode_priority",
            "current_priority",
            "episode_group",
            "manual_total_episode",
            "filter",
            "filter_string",
        ):
            _move_extra(key)
        if "manual_total_episode" in extra_updates:
            cc_payload["episode_count_mode"] = "manual" if _bool(extra_updates["manual_total_episode"]) else "auto"

        desired_state = payload.pop("state", None)
        enabled = payload.pop("enabled", None)
        mapping = {
            "name": "title",
            "year": "year",
            "season": "season",
            "total_episode": "total_episode",
            "start_episode": "start_episode",
            "quality": "quality",
            "resolution": "resolution",
            "effect": "effect",
            "include": "include",
            "exclude": "exclude",
            "keyword": "keyword",
            "custom_words": "custom_words",
            "save_path": "save_path",
            "downloader": "downloader",
            "filter_groups": "filter_groups",
            "media_category": "media_category",
            "username": "username",
        }
        for src_key, dst_key in mapping.items():
            if src_key in payload:
                cc_payload[dst_key] = payload.pop(src_key)
        # MoviePilot 规则别名：sites→sources、quality_style 等；CC 只接收合法来源 uid
        if "sites" in payload:
            sites_value = payload.pop("sites")
            extra_updates["sites"] = list(sites_value) if isinstance(sites_value, (list, tuple)) else sites_value
            if isinstance(sites_value, (list, tuple)):
                try:
                    from app.modules.config.source_instance_config import source_instances

                    valid_ids = {
                        str(item.get("uid"))
                        for item in source_instances(self._config_service._load())
                        if isinstance(item, dict) and item.get("uid")
                    }
                except Exception:
                    valid_ids = set()
                selected = [str(item) for item in sites_value if not valid_ids or str(item) in valid_ids]
                if selected:
                    cc_payload["sources"] = selected
        if "type" in payload:
            cc_payload["media_type"] = cc_media_type(payload.pop("type"))
        if "media_type" in payload:
            cc_payload["media_type"] = cc_media_type(payload.pop("media_type"))
        if "media_source" in payload:
            cc_payload["source_key"] = cc_source(payload.pop("media_source"))
        if "media_id" in payload:
            cc_payload["source_id"] = str(payload.pop("media_id"))
        # MP state 允许在 payload 里以 state 字段形式出现（已经单独 pop 处理）；其余只读派生字段入扩展数据
        for flag in ("best_version", "best_version_full", "search_imdbid", "prefer_complete_season"):
            if flag in payload:
                cc_payload[flag] = _bool(payload.pop(flag))
        if payload:
            extra_updates.update(payload)

        try:
            if enabled is not None:
                current_enabled = bool(current.enabled)
                if _bool(enabled) != current_enabled:
                    cc_payload["enabled"] = _bool(enabled)
            if desired_state is not None:
                desired = str(desired_state).upper()
                if desired in {"S", "P"}:
                    if current.enabled:
                        cc_payload["enabled"] = False
                elif desired in {"R", "N"}:
                    if not current.enabled:
                        cc_payload["enabled"] = True
                elif desired == "C":
                    completed = self._config_service.complete_subscription(sid, "plugin")
                    if completed is not None:
                        return Subscribe(self, completed)

            updated = None
            if len(cc_payload) > 1:
                try:
                    updated = self._config_service.upsert_subscription(cc_payload)
                except Exception as exc:
                    log_warning(f"订阅更新失败 id={sid}: {exc}")
                    updated = None
            if updated is None:
                updated = self._config_service.get_subscription(sid)
            if updated is None:
                return None

            if desired_state is not None:
                desired = str(desired_state).upper()
                if desired == "P":
                    extra_updates["_pending_cc_lifecycle"] = _int(updated.get("lifecycle_version"), 1)
                    # 兜底：若底层仍为启用状态，再强制停用一次避免 CC 调度器提前完成待定订阅
                    if updated.get("enabled", True):
                        updated = self._config_service.upsert_subscription({"id": sid, "enabled": False}) or updated
                        extra_updates["_pending_cc_lifecycle"] = _int(updated.get("lifecycle_version"), 1)
                elif desired in {"R", "N"}:
                    extra_updates["_pending_cc_lifecycle"] = None
                    if updated.get("state") != desired:
                        try:
                            from app.modules.config.subscription_runtime import SubscriptionRuntimeUpdate

                            updated = self._config_service.record_subscription_runtime(
                                sid, SubscriptionRuntimeUpdate(state=desired)
                            ) or updated
                        except Exception as exc:
                            log_warning(f"订阅状态写入失败 id={sid} state={desired}: {exc}")
                elif desired == "S":
                    extra_updates["_pending_cc_lifecycle"] = None

            if extra_updates:
                _update_extra(sid, extra_updates)
            return Subscribe(self, updated)
        except Exception as exc:
            log_warning(f"订阅更新异常 id={sid}: {exc}")
            return None

    def delete(self, subscribe_id: Any) -> bool:
        sid = str(subscribe_id)
        try:
            result = bool(self._config_service.delete_subscription(sid))
        except Exception as exc:
            log_warning(f"订阅删除失败 id={sid}: {exc}")
            result = False
        _drop_extra(sid)
        return result


class SubscribeHistoryOper:
    """订阅历史写入兼容：CC 在 complete_subscription 时自动归档，这里保留插件侧备份。"""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def add(self, subscribe: Any) -> Any:
        try:
            payload = subscribe if isinstance(subscribe, dict) else (
                subscribe.to_dict() if hasattr(subscribe, "to_dict") else {}
            )
            history = current_runtime().get_data("sub_history", {}) or {}
            if not isinstance(history, dict):
                history = {}
            key = str(payload.get("id") or f"anon-{time.time()}")
            history[key] = {
                "id": payload.get("id"),
                "name": payload.get("name") or payload.get("title"),
                "payload": payload,
                "archived_at": time.time(),
            }
            if len(history) > 200:
                for stale in sorted(history, key=lambda k: history[k].get("archived_at", 0))[: len(history) - 200]:
                    history.pop(stale, None)
            current_runtime().save_data("sub_history", history)
            return payload
        except Exception:
            return None


# ------------------------------------------------------------------ 历史记录
class HistoryRecord:
    def __init__(self, **kwargs: Any) -> None:
        for key, value in kwargs.items():
            setattr(self, key, value)

    def get(self, key: str, default: Any = None) -> Any:
        return getattr(self, key, default)

    def to_dict(self) -> Dict[str, Any]:
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}

    def __repr__(self) -> str:  # pragma: no cover
        return f"HistoryRecord(id={getattr(self, 'id', None)!r}, item={getattr(self, 'item_name', '')!r})"


def _decode_summary(raw: Any) -> Dict[str, Any]:
    if isinstance(raw, dict):
        return raw
    text = str(raw or "").strip()
    if not text:
        return {}
    try:
        value = json.loads(text)
        return value if isinstance(value, dict) else {}
    except (TypeError, ValueError):
        return {}


def _from_organizer_row(row: Any) -> HistoryRecord:
    summary = _decode_summary(getattr(row, "media_summary", "{}"))
    source_key = cc_source(summary.get("source_key") or "")
    source_id = str(summary.get("source_id") or "")
    media_type_cc = str(summary.get("media_type") or getattr(row, "media_type", "") or "").lower()
    media_type_mp = "电视剧" if media_type_cc in {"tv", "电视剧", "剧集"} else "电影"
    season_raw = str(summary.get("season") or "").strip()
    season_int = _int(season_raw, 0) if season_raw else None
    episode_raw = str(summary.get("episode") or "").strip()
    episode_int = _int(episode_raw, 0) if episode_raw else None
    episode_group = str(summary.get("episode_group_id") or "") or None
    src = str(getattr(row, "source", "") or "")
    dest = str(getattr(row, "destination", "") or "")
    info_hash = str(getattr(row, "info_hash", "") or "")
    downloader = str(getattr(row, "downloader_id", "") or "")
    created_at = getattr(row, "created_at", None)
    date_text = ""
    if isinstance(created_at, datetime):
        base = created_at if created_at.tzinfo else created_at.replace(tzinfo=timezone.utc)
        date_text = base.astimezone(_LOCAL_TZ).strftime("%Y-%m-%d %H:%M:%S")
    elif created_at:
        date_text = _parse_iso_local(created_at)
    episodes_text = ""
    if episode_int:
        episodes_text = f"E{episode_int:02d}"
    elif summary.get("season_episode"):
        episodes_text = str(summary.get("season_episode"))
    sub_id = str(getattr(row, "subscription_id", "") or "")
    note: Dict[str, Any] = {}
    if sub_id:
        source_info = {
            "id": sub_id,
            "name": str(getattr(row, "item_name", "") or ""),
            "media_source": mp_source(source_key),
            "media_id": source_id,
            "year": str(summary.get("year") or ""),
            "season": season_int,
            "episode_group": episode_group,
        }
        note = {"source": "Subscribe|" + json.dumps(source_info, ensure_ascii=False)}
    src_item = (
        {
            "path": src,
            "storage": "local",
            "type": "file",
            "name": os.path.basename(src) if src else "",
        }
        if src
        else None
    )
    dest_item = (
        {
            "path": dest,
            "storage": "local",
            "type": "file",
            "name": os.path.basename(dest) if dest else "",
        }
        if dest
        else None
    )
    return HistoryRecord(
        id=int(getattr(row, "id", 0) or 0),
        item_name=str(getattr(row, "item_name", "") or ""),
        title=str(getattr(row, "item_name", "") or ""),
        source=src,
        destination=dest,
        src=src,
        dest=dest,
        src_fileitem=src_item,
        dest_fileitem=dest_item,
        download_hash=info_hash,
        info_hash=info_hash,
        downloader=downloader,
        downloader_id=downloader,
        media_source=mp_source(source_key),
        source_key=source_key,
        media_id=source_id,
        source_id=source_id,
        type=media_type_mp,
        media_type=media_type_cc,
        season=season_int,
        episode=episode_int,
        episode_group=episode_group,
        episodes=episodes_text,
        note=note,
        torrent_name=str(getattr(row, "item_name", "") or ""),
        torrent_description="",
        date=date_text,
        created_at=date_text,
        subscription_id=sub_id,
        storage_name=str(getattr(row, "storage_name", "") or ""),
        status=str(getattr(row, "status", "") or ""),
        media_summary=summary,
    )


def _query_success_histories(limit: int = 2000) -> List[Any]:
    try:
        from sqlalchemy import select

        from app.persistence.organizer_models import OrganizerHistory

        runtime = current_runtime()
        with runtime.session_factory() as session:
            statement = (
                select(OrganizerHistory)
                .where(OrganizerHistory.status == "success")
                .order_by(OrganizerHistory.created_at.desc(), OrganizerHistory.id.desc())
                .limit(limit)
            )
            return list(session.scalars(statement))
    except Exception as exc:
        log_warning(f"读取整理历史失败: {exc}")
        return []


class TransferHistoryOper:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def get_by(
        self,
        media_source: Any = None,
        media_id: Any = None,
        mtype: Any = None,
        season: Any = None,
        episode: Any = None,
        match_all_versions: bool = False,
        **kwargs: Any,
    ) -> List[HistoryRecord]:
        want_source = cc_source(media_source) if media_source else ""
        want_id = str(media_id or "")
        want_type = cc_media_type(mtype) if mtype else ""
        want_season = None
        if season is not None and str(season).strip() != "":
            match = re.search(r"\d+", str(season))
            want_season = int(match.group()) if match else None
        want_episodes: Optional[set] = None
        if episode is not None and str(episode).strip() != "":
            if isinstance(episode, (list, tuple, set)):
                want_episodes = {_int(item) for item in episode if _int(item) > 0}
            else:
                numbers = [int(value) for value in re.findall(r"\d+", str(episode))]
                want_episodes = set(numbers) if numbers else None
        results: List[HistoryRecord] = []
        for row in _query_success_histories():
            record = _from_organizer_row(row)
            if want_source and record.source_key != want_source:
                continue
            if want_id and record.source_id != want_id:
                continue
            if want_type and cc_media_type(record.type) != want_type:
                continue
            if want_season is not None:
                record_season = record.season
                if record_season is None or int(record_season) != want_season:
                    continue
            elif not match_all_versions and want_type == "tv" and season is None:
                # 未指定季号时交给调用方显式 match_all_versions，避免电影/剧集范围扩大；保持宽匹配供调用方复核
                pass
            if want_episodes is not None:
                record_ep = record.episode
                if record_ep is None or int(record_ep) not in want_episodes:
                    continue
            results.append(record)
        return results

    def delete(self, history_id: Any) -> bool:
        if history_id is None or not str(history_id).strip():
            return False
        try:
            from app.modules.organizer.history_service import OrganizerHistoryService

            return bool(OrganizerHistoryService(current_runtime().session_factory).delete(int(history_id)))
        except Exception as exc:
            log_warning(f"删除整理记录失败 id={history_id}: {exc}")
            return False

    def get_by_hash(self, download_hash: str) -> Optional[HistoryRecord]:
        target = str(download_hash or "").strip().lower()
        if not target:
            return None
        for row in _query_success_histories(500):
            if str(getattr(row, "info_hash", "") or "").strip().lower() == target:
                return _from_organizer_row(row)
        return None


class DownloadHistoryOper:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        pass

    def get_last_by(
        self,
        mtype: Any = None,
        title: Any = None,
        year: Any = None,
        season: Any = None,
        episode_group: Any = None,
        media_source: Any = None,
        media_id: Any = None,
        limit: int = 50,
        **kwargs: Any,
    ) -> List[HistoryRecord]:
        want_source = cc_source(media_source) if media_source else ""
        want_id = str(media_id or "")
        want_title = str(title or "").strip().casefold()
        want_year = str(year or "").strip()
        want_type = cc_media_type(mtype) if mtype else ""
        want_season = None
        if season is not None and str(season).strip() != "":
            match = re.search(r"\d+", str(season))
            want_season = int(match.group()) if match else None
        results: List[HistoryRecord] = []
        for row in _query_success_histories(1500):
            record = _from_organizer_row(row)
            if want_source and record.source_key != want_source:
                continue
            if want_id:
                if record.source_id != want_id:
                    continue
            else:
                if want_title and record.item_name.strip().casefold() != want_title:
                    # 标题匹配放宽为包含，覆盖中文标题与文件名的差异
                    if want_title not in record.item_name.casefold():
                        continue
                if want_year and str(record.media_summary.get("year") or "") != want_year:
                    continue
            if want_type and cc_media_type(record.type) != want_type:
                continue
            if want_season is not None and record.season != want_season:
                continue
            if episode_group and record.episode_group != episode_group:
                continue
            results.append(record)
            if len(results) >= limit:
                break
        return results
