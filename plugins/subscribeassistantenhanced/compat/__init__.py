# -*- coding: utf-8 -*-
"""MoviePilot V3 插件 API 兼容层：把源插件导入的 app.* 模块映射到 CineCircuit 适配实现。"""
from __future__ import annotations

import sys
import types
from typing import Any, Dict, List

from . import base, chain, core, oper, runtime
from .runtime import Runtime, current_runtime, run_async, set_runtime

__all__ = [
    "install",
    "uninstall",
    "Runtime",
    "set_runtime",
    "current_runtime",
    "run_async",
    "runtime",
    "core",
    "oper",
    "chain",
    "base",
]


def _module(name: str, **attrs: Any) -> types.ModuleType:
    mod = types.ModuleType(name)
    mod.__dict__.update(attrs)
    return mod


class _CronTrigger:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self.args = args
        self.kwargs = kwargs

    @classmethod
    def from_crontab(cls, expr: str, *args: Any, **kwargs: Any) -> "_CronTrigger":
        return cls(expr, *args, **kwargs)

    def __repr__(self) -> str:  # pragma: no cover
        return f"CronTrigger({self.args!r})"


class _YAML:
    """ruamel.yaml 最小替代：使用 PyYAML safe_load。"""

    def __init__(self, typ: str = "rt", **kwargs: Any) -> None:
        self.typ = typ

    def load(self, text: str) -> Any:
        import yaml

        return yaml.safe_load(text)

    def dump(self, data: Any, stream: Any = None) -> Any:
        import yaml

        text = yaml.safe_dump(data, allow_unicode=True, sort_keys=False)
        if stream is not None:
            stream.write(text)
            return None
        return text


def _add_subscribe(mediainfo: Any = None, subscribe_oper: Any = None, **payload: Any) -> tuple:
    """MoviePilot app.application.subscription.write.add_subscribe 兼容。"""
    from .core import MediaType

    del subscribe_oper
    data = dict(payload or {})
    mtype = None
    if mediainfo is not None:
        media_type = getattr(mediainfo, "type", None)
        mtype = "tv" if str(getattr(media_type, "value", media_type)) in {"电视剧", "tv"} else "movie"
        data.setdefault("title", str(getattr(mediainfo, "title", "") or ""))
        data.setdefault("year", str(getattr(mediainfo, "year", "") or ""))
        source = getattr(mediainfo, "media_source", None)
        source_value = getattr(source, "value", source)
        if source_value:
            data.setdefault("media_source", source_value)
        media_id = getattr(mediainfo, "media_id", None)
        if media_id:
            data.setdefault("media_id", str(media_id))
    data.setdefault("mtype", mtype or data.get("mtype") or "tv")
    title = data.pop("title", "") or data.pop("name", "")
    year = data.pop("year", None)
    media_source = data.pop("media_source", None) or data.pop("source_key", None)
    media_id = data.pop("media_id", None) or data.pop("source_id", None)
    season = data.pop("season", None)
    episode_group = data.pop("episode_group", None) or data.pop("episode_group_id", None)
    username = data.pop("username", "")
    try:
        return chain.SubscribeChain().add(
            title=title,
            year=year,
            mtype=data.pop("mtype", "tv"),
            media_source=media_source,
            media_id=media_id,
            season=season,
            episode_group=episode_group,
            username=username,
            exist_ok=True,
            **data,
        )
    except Exception as exc:
        return None, str(exc)


class _SubscriptionActor:
    def __init__(self, name: str = "", is_superuser: bool = False, **kwargs: Any) -> None:
        self.name = name
        self.is_superuser = is_superuser
        for key, value in kwargs.items():
            setattr(self, key, value)


def _own_fake_modules() -> Dict[str, types.ModuleType]:
    """本插件上次注册的伪模块（name -> 模块对象）。"""
    import app as app_pkg

    previous = getattr(app_pkg, "_sae_fake_modules", None)
    return dict(previous) if isinstance(previous, dict) else {}


def _drop_own_fake_modules() -> None:
    """只移除仍然是「本插件注册的那个对象」的伪模块。

    所有插件共用同一个扩展进程，其它插件（如魔流）也会注册同名 ``app.*`` 伪模块。
    如果某名字此刻已被别的插件替换，就不能 pop，否则会把对方的模块整体删掉，
    导致对方随后 ``from app.xxx import ...`` 报 ``No module named``。
    """
    for name, module in _own_fake_modules().items():
        if sys.modules.get(name) is module:
            sys.modules.pop(name, None)


def install() -> None:
    """注册 MoviePilot app.* 兼容模块到 sys.modules（每次插件加载重新绑定当前 compat 实现）。"""
    import app as app_pkg

    previous = _own_fake_modules()
    _drop_own_fake_modules()
    for attr in ("plugins", "sdk", "schemas", "chain", "application"):
        value = getattr(app_pkg, attr, None)
        # 仅清理本兼容层上次注册的伪模块属性，不触碰真实宿主包或其它插件的伪模块
        if isinstance(value, types.ModuleType) and previous.get("app." + attr) is value:
            try:
                delattr(app_pkg, attr)
            except Exception:
                pass
    try:
        import app.db as app_db

        if getattr(app_db, "oper", None) is previous.get("app.db.oper"):
            delattr(app_db, "oper")
    except Exception:
        pass

    installed: Dict[str, types.ModuleType] = {}

    def register(name: str, mod: types.ModuleType, parent: types.ModuleType | None = None, attr: str = "") -> None:
        sys.modules[name] = mod
        installed[name] = mod
        if parent is not None:
            setattr(parent, attr or name.rsplit(".", 1)[-1], mod)

    # app.plugins
    plugins = _module("app.plugins", _PluginBase=base._PluginBase)
    register("app.plugins", plugins, app_pkg, "plugins")

    # app.sdk
    sdk = _module("app.sdk")
    sdk.__path__ = []  # type: ignore[attr-defined]
    register("app.sdk", sdk, app_pkg, "sdk")
    register("app.sdk.config", _module("app.sdk.config", settings=base.settings), sdk, "config")
    register("app.sdk.events", _module("app.sdk.events", eventmanager=base.eventmanager), sdk, "events")
    register("app.sdk.logging", _module("app.sdk.logging", logger=base.logger), sdk, "logging")
    register(
        "app.sdk.media",
        _module(
            "app.sdk.media",
            MediaInfo=core.MediaInfo,
            MetaInfo=core.MetaInfo,
            TorrentInfo=core.TorrentInfo,
            torrent_resource_identity=core.torrent_resource_identity,
        ),
        sdk,
        "media",
    )
    register("app.sdk.services", _module("app.sdk.services", DownloaderHelper=chain.DownloaderHelper), sdk, "services")
    register("app.sdk.utilities", _module("app.sdk.utilities", StringUtils=base.StringUtils), sdk, "utilities")
    register(
        "app.sdk.notification",
        _module(
            "app.sdk.notification",
            ContentType=core.ContentType,
            NotificationBlock=core.NotificationBlock,
            NotificationContent=core.NotificationContent,
            NotificationField=core.NotificationField,
            NotificationLink=core.NotificationLink,
            PluginNotificationSample=core.PluginNotificationSample,
            PluginNotificationType=core.PluginNotificationType,
        ),
        sdk,
        "notification",
    )

    # app.schemas
    schemas = _module(
        "app.schemas",
        NotificationType=core.NotificationType,
        Response=core.Response,
        FileItem=core.FileItem,
    )
    schemas.__path__ = []  # type: ignore[attr-defined]
    register("app.schemas", schemas, app_pkg, "schemas")
    schemas_types = _module(
        "app.schemas.types",
        MediaType=core.MediaType,
        MediaSource=core.MediaSource,
        EventType=core.EventType,
        ChainEventType=core.ChainEventType,
        SystemConfigKey=core.SystemConfigKey,
        NotificationType=core.NotificationType,
    )
    register("app.schemas.types", schemas_types, schemas, "types")
    schemas_event = _module(
        "app.schemas.event",
        SubscribeEpisodesRefreshEventData=core.SubscribeEpisodesRefreshEventData,
        SubscribeCompletionCheckEventData=core.SubscribeCompletionCheckEventData,
    )
    register("app.schemas.event", schemas_event, schemas, "event")

    # app.chain
    app_chain = _module("app.chain")
    app_chain.__path__ = []  # type: ignore[attr-defined]
    register("app.chain", app_chain, app_pkg, "chain")
    register("app.chain.storage", _module("app.chain.storage", StorageChain=chain.StorageChain), app_chain, "storage")
    register("app.chain.subscribe", _module("app.chain.subscribe", SubscribeChain=chain.SubscribeChain), app_chain, "subscribe")
    register("app.chain.tmdb", _module("app.chain.tmdb", TmdbChain=chain.TmdbChain), app_chain, "tmdb")
    register("app.chain.torrents", _module("app.chain.torrents", TorrentsChain=chain.TorrentsChain), app_chain, "torrents")
    register("app.chain.download", _module("app.chain.download", DownloadChain=chain.DownloadChain), app_chain, "download")

    # app.db.oper
    try:
        import app.db as app_db

        db_oper = _module("app.db.oper")
        db_oper.__path__ = []  # type: ignore[attr-defined]
        register("app.db.oper", db_oper, app_db, "oper")
        register(
            "app.db.oper.subscribe",
            _module("app.db.oper.subscribe", SubscribeOper=oper.SubscribeOper),
            db_oper,
            "subscribe",
        )
        register(
            "app.db.oper.subscribehistory",
            _module("app.db.oper.subscribehistory", SubscribeHistoryOper=oper.SubscribeHistoryOper),
            db_oper,
            "subscribehistory",
        )
        register(
            "app.db.oper.downloadhistory",
            _module("app.db.oper.downloadhistory", DownloadHistoryOper=oper.DownloadHistoryOper),
            db_oper,
            "downloadhistory",
        )
        register(
            "app.db.oper.transferhistory",
            _module("app.db.oper.transferhistory", TransferHistoryOper=oper.TransferHistoryOper),
            db_oper,
            "transferhistory",
        )
    except Exception:
        pass

    # app.application
    application = _module("app.application")
    application.__path__ = []  # type: ignore[attr-defined]
    register("app.application", application, app_pkg, "application")
    app_subscription = _module("app.application.subscription")
    app_subscription.__path__ = []  # type: ignore[attr-defined]
    register("app.application.subscription", app_subscription, application, "subscription")
    register(
        "app.application.subscription.write",
        _module("app.application.subscription.write", add_subscribe=_add_subscribe),
        app_subscription,
        "write",
    )
    register(
        "app.application.subscription.mutation",
        _module("app.application.subscription.mutation", SubscriptionActor=_SubscriptionActor),
        app_subscription,
        "mutation",
    )

    # 第三方依赖垫片
    apscheduler = _module("apscheduler")
    apscheduler.__path__ = []  # type: ignore[attr-defined]
    register("apscheduler", apscheduler)
    triggers = _module("apscheduler.triggers")
    triggers.__path__ = []  # type: ignore[attr-defined]
    register("apscheduler.triggers", triggers, apscheduler, "triggers")
    register("apscheduler.triggers.cron", _module("apscheduler.triggers.cron", CronTrigger=_CronTrigger), triggers, "cron")
    ruamel = _module("ruamel")
    ruamel.__path__ = []  # type: ignore[attr-defined]
    register("ruamel", ruamel)
    register("ruamel.yaml", _module("ruamel.yaml", YAML=_YAML), ruamel, "yaml")

    setattr(app_pkg, "_sae_fake_modules", installed)


def uninstall() -> None:
    """卸载/停用时移除本插件注册的伪模块；已被其它插件替换的同名模块保持不动。"""
    import app as app_pkg

    _drop_own_fake_modules()
    setattr(app_pkg, "_sae_fake_modules", {})
