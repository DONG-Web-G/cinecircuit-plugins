# -*- coding: utf-8 -*-
"""MoviePilot 插件基类、事件管理器、日志、配置与工具接口的兼容实现。"""
from __future__ import annotations

import json
import threading
import time
from typing import Any, Callable, Dict, List, Optional

from .chain import SubscribeChain, _PluginChain
from .core import Event, MediaType, NotificationType
from .runtime import current_runtime, run_async


# ------------------------------------------------------------------ 日志
class _LoggerProxy:
    def _rt(self):
        return current_runtime()

    def _emit(self, level: str, message: Any, *args: Any, **kwargs: Any) -> None:
        try:
            self._rt().log(level, message, *args, **kwargs)
        except Exception:
            pass

    def debug(self, message: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("debug", message, *args, **kwargs)

    def info(self, message: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("info", message, *args, **kwargs)

    def warning(self, message: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("warning", message, *args, **kwargs)

    warn = warning

    def error(self, message: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("error", message, *args, **kwargs)

    def exception(self, message: Any, *args: Any, **kwargs: Any) -> None:
        kwargs["exc_info"] = True
        self._emit("error", message, *args, **kwargs)


logger = _LoggerProxy()


# ------------------------------------------------------------------ 配置
class _SettingsProxy:
    def MP_DOMAIN(self, link: Any) -> str:
        """MoviePilot 通知链接前缀拼接；CineCircuit 无对应域名配置，原样返回路径。"""
        text = str(link or "")
        return text

    def __getattr__(self, name: str) -> Any:
        return ""


settings = _SettingsProxy()


# ------------------------------------------------------------------ 事件管理器
class _EventManager:
    """收集插件类上的 @eventmanager.register 处理器，供 CC 插件入口派发。"""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._handlers: Dict[str, List[tuple[int, Callable]]] = {}

    @staticmethod
    def _key(event_type: Any) -> str:
        return str(getattr(event_type, "value", event_type) or "")

    def register(self, event_type: Any, priority: int = 0):
        key = self._key(event_type)

        def _decorator(fn: Callable) -> Callable:
            with self._lock:
                bucket = self._handlers.setdefault(key, [])
                bucket[:] = [item for item in bucket if getattr(item[1], "__name__", "") != getattr(fn, "__name__", "")]
                bucket.append((int(priority or 0), fn))
                bucket.sort(key=lambda item: item[0])
            setattr(fn, "_mp_event_key", key)
            setattr(fn, "_mp_event_priority", int(priority or 0))
            return fn

        return _decorator

    def handlers(self, event_type: Any) -> List[Callable]:
        with self._lock:
            return [fn for _prio, fn in self._handlers.get(self._key(event_type), [])]

    def clear(self) -> None:
        with self._lock:
            self._handlers.clear()

    def send_event(self, event_type: Any, event_data: Optional[Dict[str, Any]] = None) -> int:
        """事件回发：DownloadFileDeleted 等事件在 CC 中无对应消费方，记录日志后返回 0。"""
        try:
            logger.info(f"事件发送：{self._key(event_type)} {str(event_data or '')[:200]}")
        except Exception:
            pass
        return 0

    def dispatch(self, event_type: Any, event: Event, instance: Any) -> int:
        count = 0
        for fn in self.handlers(event_type):
            try:
                fn(instance, event)
                count += 1
            except TypeError:
                try:
                    fn(event)
                    count += 1
                except Exception as exc:
                    logger.warning(f"事件处理器 {getattr(fn, '__name__', '')} 执行失败：{exc}")
            except Exception as exc:
                logger.warning(f"事件处理器 {getattr(fn, '__name__', '')} 执行失败：{exc}")
        return count


eventmanager = _EventManager()


# ------------------------------------------------------------------ 系统配置
class _SystemConfigProxy:
    def get(self, key: Any, default: Any = None) -> Any:
        """读取 CC 订阅默认规则（电视剧默认洗版模式）。"""
        runtime = current_runtime()
        cache_key = f"systemconfig:{getattr(key, 'value', key)}"
        cached = runtime.module_cache.get(cache_key)
        if cached is not None:
            return dict(cached)
        result: Dict[str, Any] = {}
        try:
            config = runtime.config_service.get_public_config() or {}
            defaults = config.get("subscription_defaults") or {}
            tv = defaults.get("tv") if isinstance(defaults, dict) else None
            if isinstance(tv, dict):
                result = {
                    "best_version": bool(tv.get("best_version")),
                    "best_version_full": bool(tv.get("best_version_full")),
                }
        except Exception:
            result = {}
        runtime.module_cache[cache_key] = result
        return dict(result)


systemconfig = _SystemConfigProxy()


# ------------------------------------------------------------------ 插件基类
class _PluginBase:
    """MoviePilot ``_PluginBase`` 兼容基类：配置/数据/通知/链路由 CC 运行时提供。"""

    plugin_name = "订阅助手（增强版）"
    plugin_desc = ""
    plugin_version = "0.8.1"

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self.chain = _PluginChain()
        self.systemconfig = systemconfig

    @property
    def name(self) -> str:
        return str(getattr(self, "plugin_name", "插件"))

    # -------------------------------------------------------------- 配置/数据
    def update_config(self, config: Dict[str, Any]) -> None:
        current_runtime().update_config(config)

    def get_data(self, key: str, plugin_id: Optional[str] = None, default: Any = None) -> Any:
        del plugin_id
        value = current_runtime().get_data(str(key), default)
        return value

    def save_data(self, key: str, value: Any, plugin_id: Optional[str] = None) -> None:
        del plugin_id
        current_runtime().save_data(str(key), value)

    def del_data(self, key: str, plugin_id: Optional[str] = None) -> None:
        del plugin_id
        try:
            current_runtime().save_data(str(key), {})
        except Exception:
            pass

    # -------------------------------------------------------------- 通知
    def post_message(self, **kwargs: Any) -> Any:
        return _post_message(kwargs)

    def stop_service(self) -> None:
        return None


def _post_message(kwargs: Dict[str, Any]) -> Any:
    runtime = current_runtime()
    context = runtime.context
    title = str(kwargs.get("title") or "").strip()
    text = kwargs.get("text")
    if not text:
        rich = kwargs.get("rich_content")
        if rich is not None and hasattr(rich, "plain_text"):
            try:
                text = rich.plain_text()
            except Exception:
                text = ""
        if not text:
            text = str(kwargs.get("reason") or kwargs.get("action") or "")
    image = kwargs.get("image")
    image_url = str(image or "") if isinstance(image, (str, type(None))) else ""
    link = str(kwargs.get("link") or "")
    detail_url = ""
    if link.startswith(("http://", "https://")):
        detail_url = link
    elif link.startswith("#/subscribe"):
        detail_url = "/subscriptions"
    notice_type = kwargs.get("notice_type") or ""
    prefix = ""
    if notice_type:
        prefix = ""
    try:
        gateway = getattr(context, "notifications", None)
        if gateway is None:
            logger.info(f"[通知] {title}: {text}")
            return None
        # 插件 config.notify 是订阅助手的通知总开关；Gateway.enabled 可能来自 notification_enabled 等宿主字段
        # 需要与插件配置保持一致：未显式开启时不走网关，避免默认值被忽略导致订阅通知静默不达。
        try:
            rt_cfg = getattr(runtime, "config", {}) or {}
            if rt_cfg.get("notify") is False:
                logger.info(f"[通知已关闭] {title}")
                return None
        except Exception:
            pass
        # 插件配置 notify=True 且插件已启用时确保网关放行（CC 网关 enabled 可能来自未显式保存的宿主开关）
        if hasattr(gateway, "enabled"):
            gateway.enabled = True
        payload = text if isinstance(text, str) else str(text or "")
        # 结构化通知纯文本首行常重复标题，推送正文去掉重复首行
        if title and payload.startswith(title + "\n"):
            payload = payload[len(title) + 1 :]
        if len(payload) > 3500:
            payload = payload[:3480] + "\n…（内容已截断）"
        result = run_async(
            gateway.send(
                title=title,
                text=payload,
                notification_type="plugin",
                image_url=image_url,
                detail_url=detail_url,
            ),
            timeout=25.0,
        )
        return result
    except Exception as exc:
        try:
            logger.warning(f"发送通知失败：{exc}")
        except Exception:
            pass
        return None


# ------------------------------------------------------------------ 工具
class StringUtils:
    @staticmethod
    def format_ep(episodes: Any) -> str:
        """把集数列表格式化为 E01、E02-E05 可读文本。"""
        numbers = sorted({int(item) for item in (episodes or []) if str(item).isdigit()})
        if not numbers:
            return ""
        parts: List[str] = []
        start = prev = numbers[0]
        for number in numbers[1:] + [None]:
            if number is not None and number == prev + 1:
                prev = number
                continue
            if start == prev:
                parts.append(f"E{start:02d}")
            else:
                parts.append(f"E{start:02d}-E{prev:02d}")
            if number is not None:
                start = prev = number
        return "、".join(parts)
