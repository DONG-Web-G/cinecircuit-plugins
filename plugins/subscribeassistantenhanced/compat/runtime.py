# -*- coding: utf-8 -*-
"""CineCircuit 运行时上下文：配置、状态存储（自动分块）、日志与通知。"""
from __future__ import annotations

import asyncio
import base64
import contextvars
import hashlib
import json
import sys
import threading
import time
from typing import Any, Dict, Optional

_RUNTIME_VAR: contextvars.ContextVar[Optional["Runtime"]] = contextvars.ContextVar(
    "_sae_runtime", default=None
)
_RUNTIME: Optional["Runtime"] = None
_LOCK = threading.RLock()

MAX_STATE_BYTES = 200_000


def read_state_data(ns: Any, key: str, default: Any = None) -> Any:
    """从插件状态命名空间读取数据，自动重组分块记录。"""
    name = str(key)
    try:
        record = ns.get("k:" + name)
    except Exception:
        return default
    if record is None:
        return default
    if isinstance(record, dict) and record.get("__chunked__"):
        try:
            count = int(record.get("count") or 0)
            parts = []
            for i in range(count):
                chunk = ns.get(f"c:{name}:{i}")
                if not isinstance(chunk, str):
                    return default
                parts.append(chunk)
            raw = base64.b64decode("".join(parts)).decode("utf-8")
            return json.loads(raw)
        except Exception:
            return default
    try:
        # 读取后复制一份，避免调用方就地修改污染存储对象（每次读取均为新对象）
        return json.loads(json.dumps(record, ensure_ascii=False, default=str))
    except Exception:
        return record


class Runtime:
    def __init__(self, context: Any, plugin_id: str, config: Dict[str, Any]) -> None:
        self.context = context
        self.plugin_id = plugin_id
        self.config = dict(config or {})
        self.config_service = None
        self.plugin_service = None
        self.session_factory = None
        self.state = None
        self.target_plugin: Any = None
        self.module_cache: Dict[str, Any] = {}
        self._data_scopes: Dict[int, Any] = {}
        self.logger = context.logger if context is not None else None
        try:
            from app.modules.config.service import ConfigService

            self.config_service = ConfigService()
            self.session_factory = self.config_service.session_factory
        except Exception:
            self.config_service = None
        try:
            if context is not None and getattr(context, "state", None) is not None:
                self.state = context.state
        except Exception:
            self.state = None

    # ------------------------------------------------------------------ config
    def update_config(self, config: Dict[str, Any]) -> None:
        self.config = dict(config or {})

    # ------------------------------------------------------------------ data
    def _data_ns(self):
        if self.state is None and self.context is not None:
            self.state = self.context.state
        if self.state is None:
            raise RuntimeError("插件状态存储不可用")
        scope = self._data_scopes.get(id(self.state))
        if scope is None:
            scope = self.state.scoped("data")
            self._data_scopes[id(self.state)] = scope
        return scope

    def get_data(self, key: str, default: Any = None) -> Any:
        try:
            ns = self._data_ns()
        except Exception:
            return default
        return read_state_data(ns, key, default)

    def save_data(self, key: str, value: Any) -> None:
        name = str(key)
        try:
            ns = self._data_ns()
            old = ns.get("k:" + name)
            raw = json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str).encode("utf-8")
            if len(raw) <= MAX_STATE_BYTES:
                ns.set("k:" + name, json.loads(raw.decode("utf-8")))
                # 清理遗留分块
                if isinstance(old, dict) and old.get("__chunked__"):
                    for i in range(int(old.get("count") or 0)):
                        try:
                            ns.delete(f"c:{name}:{i}")
                        except Exception:
                            pass
                return
            encoded = base64.b64encode(raw).decode("ascii")
            chunk_size = 160_000
            chunks = [encoded[i : i + chunk_size] for i in range(0, len(encoded), chunk_size)]
            for i, chunk in enumerate(chunks):
                ns.set(f"c:{name}:{i}", chunk)
            # 清理旧版本多余的尾部分块
            if isinstance(old, dict) and old.get("__chunked__"):
                old_count = int(old.get("count") or 0)
                for i in range(len(chunks), old_count):
                    try:
                        ns.delete(f"c:{name}:{i}")
                    except Exception:
                        pass
            ns.set(
                "k:" + name,
                {
                    "__chunked__": True,
                    "count": len(chunks),
                    "sha": hashlib.sha256(raw).hexdigest(),
                    "size": len(raw),
                    "updated_at": time.time(),
                },
            )
        except Exception as exc:
            log_warning(f"保存插件数据失败 key={name}: {exc}")

    # ------------------------------------------------------------------ helpers
    def log(self, level: str, message: Any, *args: Any, **kwargs: Any) -> None:
        logger = self.logger
        if logger is None:
            return
        text = str(message)
        if args:
            try:
                text = text % args
            except Exception:
                text = " ".join([text, *[str(a) for a in args]])
        if kwargs.get("exc_info"):
            try:
                import traceback

                text = text + "\n" + traceback.format_exc()
            except Exception:
                pass
        try:
            getattr(logger, level, logger.info)(text)
        except Exception:
            pass


def set_runtime(runtime: Runtime) -> Runtime:
    global _RUNTIME
    _RUNTIME_VAR.set(runtime)
    with _LOCK:
        _RUNTIME = runtime
    return runtime


def current_runtime() -> Runtime:
    rt = _RUNTIME_VAR.get()
    if rt is None:
        rt = _RUNTIME
    if rt is None:
        raise RuntimeError("插件运行时尚未初始化")
    return rt


def log_info(message: Any, *args: Any, **kwargs: Any) -> None:
    current_runtime().log("info", message, *args, **kwargs)


def log_warning(message: Any, *args: Any, **kwargs: Any) -> None:
    try:
        current_runtime().log("warning", message, *args, **kwargs)
    except Exception:
        pass


def log_error(message: Any, *args: Any, **kwargs: Any) -> None:
    try:
        current_runtime().log("error", message, *args, **kwargs)
    except Exception:
        pass


def log_debug(message: Any, *args: Any, **kwargs: Any) -> None:
    try:
        current_runtime().log("debug", message, *args, **kwargs)
    except Exception:
        pass


# ------------------------------------------------------------------ 常驻异步循环
_ASYNC_LOCK = threading.Lock()


def _async_box() -> Dict[str, Any]:
    app = sys.modules.get("app")
    box = getattr(app, "_sae_async_box", None) if app is not None else None
    if box is None:
        box = {"loop": None, "thread": None}
        if app is not None:
            setattr(app, "_sae_async_box", box)
    return box


def run_async(coro: Any, timeout: float = 90.0) -> Any:
    """在扩展服务进程内常驻事件循环执行协程（同步调用方使用）。"""
    try:
        running = asyncio.get_running_loop()
    except RuntimeError:
        running = None
    if running is not None:
        # 已在事件循环线程内（如宿主协程里误调用同步兼容函数）：不能阻塞等待同一循环
        raise RuntimeError("run_async 不能在已运行的事件循环线程中调用")
    with _ASYNC_LOCK:
        box = _async_box()
        loop = box.get("loop")
        if loop is None or loop.is_closed():
            loop = asyncio.new_event_loop()
            box["loop"] = loop

            def _runner() -> None:
                asyncio.set_event_loop(loop)
                loop.run_forever()

            thread = threading.Thread(target=_runner, name="sae-async", daemon=True)
            thread.start()
            box["thread"] = thread
    future = asyncio.run_coroutine_threadsafe(coro, loop)
    try:
        return future.result(timeout=timeout)
    except BaseException:
        # 超时/取消时取消底层任务，避免遗留协程继续占用资源
        future.cancel()
        raise
