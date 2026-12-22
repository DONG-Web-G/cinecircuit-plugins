# -*- coding: utf-8 -*-
"""MagicFlow（魔流）MoviePilot 插件移植兼容层。

在 CineCircuit 插件进程里把 ``app.*`` 需要的 MoviePilot 模块注册到 ``sys.modules``，
让原版魔流源码（101k 行、62 个功能 mixin）几乎零改动加载运行。
"""
from __future__ import annotations

import sys
import types
from typing import Any, Dict, Optional

from . import rt
from .rt import SHIM_VERSION, LOGGER, host_state, state_box

_INSTALLED_MARK = "_magicflow_compat_installed"
# 本次 install() 经 _mk 注册/补属性的模块名（插件包每次运行都会重新导入本模块，所以从空表开始）
_REGISTERED: list[str] = []


def _mk(name: str, attrs: Optional[Dict[str, Any]] = None, pkg: bool = False) -> types.ModuleType:
    if name not in _REGISTERED:
        _REGISTERED.append(name)
    mod = sys.modules.get(name)
    if mod is None:
        mod = types.ModuleType(name)
        if pkg:
            mod.__path__ = []  # type: ignore[attr-defined]
        sys.modules[name] = mod
    elif pkg and not hasattr(mod, "__path__"):
        mod.__path__ = []  # type: ignore[attr-defined]
    owners = getattr(mod, "_cc_compat_owners", None)
    if not isinstance(owners, set):
        owners = set()
        setattr(mod, "_cc_compat_owners", owners)
    owners.add("magicflow")
    if attrs:
        for k, v in attrs.items():
            setattr(mod, k, v)
    parent, _, leaf = name.rpartition(".")
    if parent and leaf:
        parent_mod = sys.modules.get(parent)
        if parent_mod is not None:
            try:
                setattr(parent_mod, leaf, mod)
            except Exception:
                pass
    return mod


def _ensure_parent(name: str) -> types.ModuleType:
    """确保父包存在（若 CC 已有同名包则复用，不覆盖）。"""
    parent = name.rpartition(".")[0]
    if not parent:
        return None
    if parent in sys.modules:
        return sys.modules[parent]
    # 尝试导入已存在包（如 app、app.db、app.api、app.core）
    try:
        __import__(parent)
        return sys.modules.get(parent)
    except Exception:
        pass
    return _mk(parent, pkg=True)


def _compat_intact(box: types.ModuleType) -> bool:
    """已注册的伪模块是否仍是本插件安装时的对象。

    所有插件共用同一个扩展进程：其它插件（如订阅助手增强版）同样会向 ``sys.modules``
    写入同名的 ``app.*`` 伪模块，并在自己被停用/卸载时把这些名字整体 ``pop`` 掉。
    一旦发现被替换或移除，install() 必须重新注册，否则后续 ``from app.xxx import ...``
    会直接报 ``No module named 'app.schemas'`` 之类的错误。
    """
    registered = getattr(box, "compat_modules", None)
    if not isinstance(registered, dict) or not registered:
        return False
    return all(sys.modules.get(name) is module for name, module in registered.items())


def install() -> None:
    box = state_box()
    if (
        getattr(box, _INSTALLED_MARK, False)
        and getattr(box, "shim_version", None) == SHIM_VERSION
        and _compat_intact(box)
    ):
        return
    _REGISTERED.clear()

    # 确保 CC 的 app 包已导入（我们要往里面挂子模块）
    try:
        import app  # type: ignore  # noqa: F401
    except Exception:
        pass
    for p in ("app.db", "app.api", "app.core", "app.core.config"):
        try:
            __import__(p)
        except Exception:
            pass

    from . import core_shim, misc_shim, net_shim, sites_shim, downloader_shim, chains_shim
    from .cron import next_fire, validate_crontab
    from .core_shim import (
        Event, EventType, FileItem, MediaInfo, MediaSource, MediaType, MetaInfo,
        Response, Scheduler, _PluginBase, eventmanager,
    )
    from .downloader_shim import DownloaderHelper
    from .sites_shim import (
        DirectoryHelper, DownloadHistoryOper, MediaServerOper, Site, SiteOper,
        SitesHelper, SubscribeOper, TransferHistoryOper,
    )
    from .net_shim import RequestUtils, SiteUtils, StringUtils, get_runtime_setting, settings
    from .chains_shim import (
        DoubanChain, MediaChain, MediaServerChain, MediaServerHelper, OcrHelper,
        PlaywrightHelper, PluginManager, SearchChain, SubscribeChain, TorrentHelper,
        TorrentsChain, TransferChain, decode_source, encode_source, MoviePilotTool,
    )
    from .misc_shim import CronTrigger, FileCache, deserialize, plugin_declarative_base, register_plugin_api, serialize

    # ---- app.schemas ----
    _mk("app.schemas", {"Response": Response}, pkg=True)
    _mk("app.schemas.types", {
        "MediaType": MediaType, "MediaSource": MediaSource, "EventType": EventType,
    })
    _mk("app.schemas.file", {"FileItem": FileItem})
    _mk("app.schemas.context", {"MediaInfo": MediaInfo, "MediaType": MediaType})

    # ---- app.sdk ----
    _mk("app.sdk", pkg=True)
    _mk("app.sdk.logging", {"logger": LOGGER})
    _mk("app.sdk.events", {"Event": Event, "eventmanager": eventmanager})
    _mk("app.sdk.network", {"RequestUtils": RequestUtils, "SitesHelper": SitesHelper})
    _mk("app.sdk.media", {"MetaInfo": MetaInfo})
    _mk("app.sdk.cache", {"FileCache": FileCache})
    _mk("app.sdk.database", {"plugin_declarative_base": plugin_declarative_base})
    _mk("app.sdk.services", {"DownloaderHelper": DownloaderHelper, "MediaServerHelper": MediaServerHelper})
    _mk("app.sdk.plugins", {"PluginManager": PluginManager})

    # ---- app.log ----
    _mk("app.log", {"logger": LOGGER})

    # ---- app.utils ----
    _mk("app.utils", pkg=True)
    _mk("app.utils.string", {"StringUtils": StringUtils})
    _mk("app.utils.http", {"RequestUtils": RequestUtils})
    _mk("app.utils.site", {"SiteUtils": SiteUtils})

    # ---- app.core.config（已存在则补 settings 属性） ----
    try:
        import app.core.config as _cc_core_config  # type: ignore
        if not hasattr(_cc_core_config, "settings"):
            setattr(_cc_core_config, "settings", settings)
    except Exception:
        _mk("app.core", pkg=True)
        _mk("app.core.config", {"settings": settings})

    # ---- app.runtime ----
    _mk("app.runtime", pkg=True)
    _mk("app.runtime.settings", {"get_runtime_setting": get_runtime_setting})
    _mk("app.runtime.events", {"Event": Event})

    # ---- app.db.oper.* / app.db.site_oper ----
    try:
        import app.db  # type: ignore  # noqa: F401
    except Exception:
        _mk("app.db", pkg=True)
    _mk("app.db.oper", pkg=True)
    _mk("app.db.oper.site", {"SiteOper": SiteOper})
    _mk("app.db.oper.subscribe", {"SubscribeOper": SubscribeOper})
    _mk("app.db.oper.transferhistory", {"TransferHistoryOper": TransferHistoryOper})
    _mk("app.db.oper.downloadhistory", {"DownloadHistoryOper": DownloadHistoryOper})
    _mk("app.db.oper.mediaserver", {"MediaServerOper": MediaServerOper})
    _mk("app.db.site_oper", {"SiteOper": SiteOper})
    # SiteOper 别名也挂到 app.db.oper.site_oper（若个别模块这么导入）
    _mk("app.db.oper.site_oper", {"SiteOper": SiteOper})

    # ---- app.chain ----
    _mk("app.chain", {
        "TorrentsChain": TorrentsChain, "SearchChain": SearchChain, "MediaChain": MediaChain,
        "SubscribeChain": SubscribeChain, "TransferChain": TransferChain,
        "MediaServerChain": MediaServerChain, "DoubanChain": DoubanChain,
    }, pkg=True)
    _mk("app.chain.search", {"SearchChain": SearchChain})
    _mk("app.chain.search.manual", {"decode_source": decode_source, "encode_source": encode_source})
    _mk("app.chain.media", {"MediaChain": MediaChain})
    _mk("app.chain.subscribe", {"SubscribeChain": SubscribeChain})
    _mk("app.chain.transfer", {"TransferChain": TransferChain})
    _mk("app.chain.torrents", {"TorrentsChain": TorrentsChain})
    _mk("app.chain.mediaserver", {"MediaServerChain": MediaServerChain})
    _mk("app.chain.douban", {"DoubanChain": DoubanChain})

    # ---- app.helper ----
    _mk("app.helper", pkg=True)
    _mk("app.helper.ocr", {"OcrHelper": OcrHelper})
    _mk("app.helper.browser", {"PlaywrightHelper": PlaywrightHelper})

    # ---- app.application ----
    _mk("app.application", pkg=True)
    _mk("app.application.directory", {"DirectoryHelper": DirectoryHelper})
    _mk("app.application.torrent", pkg=True)
    _mk("app.application.torrent.download", {"TorrentHelper": TorrentHelper})
    _mk("app.application.mediaserver", {"MediaServerHelper": MediaServerHelper})

    # ---- app.plugins ----
    _mk("app.plugins", {"_PluginBase": _PluginBase, "PluginBase": _PluginBase}, pkg=True)

    # ---- app.scheduler ----
    _mk("app.scheduler", {"Scheduler": Scheduler})

    # ---- app.api.endpoints.plugin ----
    try:
        import app.api  # type: ignore  # noqa: F401
    except Exception:
        _mk("app.api", pkg=True)
    _mk("app.api.endpoints", pkg=True)
    _mk("app.api.endpoints.plugin", {"register_plugin_api": register_plugin_api})

    # ---- app.agent.tools.base ----
    _mk("app.agent", pkg=True)
    _mk("app.agent.tools", pkg=True)
    _mk("app.agent.tools.base", {"MoviePilotTool": MoviePilotTool})

    # ---- app.adapters.cache.redis ----
    _mk("app.adapters", pkg=True)
    _mk("app.adapters.cache", pkg=True)
    _mk("app.adapters.cache.redis", {"serialize": serialize, "deserialize": deserialize})

    # ---- apscheduler 触发器的极简替身 ----
    _mk("apscheduler", pkg=True)
    _mk("apscheduler.triggers", pkg=True)
    _mk("apscheduler.triggers.cron", {"CronTrigger": CronTrigger})

    setattr(box, _INSTALLED_MARK, True)
    setattr(box, "shim_version", SHIM_VERSION)
    # 记录本次注册的模块对象，供下次 install() 判断是否被其它插件替换或移除
    setattr(
        box,
        "compat_modules",
        {name: sys.modules[name] for name in _REGISTERED if sys.modules.get(name) is not None},
    )
    try:
        LOGGER.debug("MagicFlow 兼容层已安装")
    except Exception:
        pass


__all__ = ["install", "rt", "LOGGER"]
