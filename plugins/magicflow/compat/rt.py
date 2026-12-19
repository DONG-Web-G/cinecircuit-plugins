# -*- coding: utf-8 -*-
"""MagicFlow 移植层运行时状态（兼容层内部使用）。

持久化在本进程的 ``sys.modules["_magicflow_host"]`` 模块对象上：
CC 每次调用插件都会清掉 ``cc_runtime_plugin_magicflow.*`` 模块并重新加载，
所以跨调用需要保留的运行态（插件实例 / 调度器 / 事件表 / 数据目录 / 引擎）
必须挂在一个不会被清理的模块上。
"""
from __future__ import annotations

import json
import logging
import os
import sys
import threading
import time
import types
from pathlib import Path
from typing import Any, Dict, List, Optional

SHIM_VERSION = "2"

# MagicFlow 的 MP 插件名（MP 里插件 ID 取类名）
MP_PLUGIN_NAME = "MagicFlow"
# CC 里的插件 ID
CC_PLUGIN_ID = "magicflow"


def state_box() -> types.ModuleType:
    """取/建跨热重载的宿主状态模块（模块对象不会被 CC 运行时清理）。"""
    box = sys.modules.get("_magicflow_host")
    if box is None:
        box = types.ModuleType("_magicflow_host")
        box.shim_version = None
        box.state = HostState()
        sys.modules["_magicflow_host"] = box
    elif not hasattr(box, "state"):
        box.shim_version = None
        box.state = HostState()
    return box


def host_state() -> "HostState":
    return state_box().state


class HostState:
    def __init__(self) -> None:
        self.data_dir: Optional[Path] = None
        self.db_path: Optional[Path] = None
        self.db_engine: Any = None
        self.db_lock = threading.RLock()
        self.config: Dict[str, Any] = {}
        self.mf: Any = None
        self.mf_version: str = ""
        self.mf_ready: bool = False
        self.init_error: str = ""
        self.init_lock = threading.RLock()
        # 事件
        self.event_handlers: Dict[str, List[Any]] = {}
        self._event_lock = threading.RLock()
        # 调度
        self.scheduler: Any = None
        self.svc_fingerprint: Tuple = ()
        # 日志
        self.log_buffer: List[Dict[str, Any]] = []
        self.log_lock = threading.Lock()
        self.log_sink: Optional[Any] = None
        # 通知
        self.notify_sink: Optional[Any] = None
        # 最近一次 CC 插件上下文（网关等）
        self.last_context: Any = None
        # 插件配置保存回调
        self.save_config_cb: Optional[Any] = None
        # 路由注册表
        self.routes: List[Dict[str, Any]] = []
        # 站点映射表已在 kv.db 中持久化，这里缓存
        self.site_cache: Dict[str, Any] = {}
        self.site_cache_ts: float = 0.0
        self.site_lock = threading.RLock()
        # 正在由 run_job / handle_api 主动触发的标记
        self.busy_api: int = 0

    # ------------------------------------------------------------ 数据目录
    def ensure_dirs(self) -> Path:
        if self.data_dir is None:
            override = os.environ.get("MAGICFLOW_DATA_DIR")
            if override:
                data_dir = Path(override)
            else:
                base = os.environ.get("CINECIRCUIT_CONFIG_DIR") or "/config"
                data_dir = Path(base) / "plugin_data" / "magicflow"
            try:
                data_dir.mkdir(parents=True, exist_ok=True)
            except Exception:
                data_dir = Path("/tmp") / "magicflow_plugin_data"
                data_dir.mkdir(parents=True, exist_ok=True)
            self.data_dir = data_dir
        return self.data_dir

    # ------------------------------------------------------------ 日志
    def log(self, level: str, message: str) -> None:
        lvl = str(level or "info").lower()
        if lvl in ("warn", "warning"):
            lvl = "warning"
        if lvl not in ("debug", "info", "warning", "error", "critical"):
            lvl = "info"
        text = time.strftime("%Y-%m-%d %H:%M:%S") + " " + str(message)
        with self.log_lock:
            self.log_buffer.append({"ts": time.time(), "level": lvl, "text": str(message)})
            if len(self.log_buffer) > 2000:
                del self.log_buffer[: len(self.log_buffer) - 2000]
        try:
            logging.getLogger("cinecircuit.plugins.magicflow").log(
                getattr(logging, lvl.upper(), logging.INFO), message
            )
        except Exception:
            pass
        sink = self.log_sink
        if callable(sink):
            try:
                sink(lvl, str(message))
            except Exception:
                pass


# ------------------------------------------------------------------ logger 适配
class MpLogger:
    """兼容 MoviePilot logger 接口（info(msg, *args)）。

    额外支持 ``set_plugin_context`` 以便把日志写进当前 CC 插件运行日志。
    """

    def __init__(self, name: str = "magicflow") -> None:
        self.name = name
        self._ctx_logger: Any = None

    def set_context_logger(self, lg: Any) -> None:
        self._ctx_logger = lg

    def _emit(self, level: str, msg: Any, *args: Any) -> None:
        try:
            text = str(msg)
            if args:
                try:
                    text = text % args
                except Exception:
                    text = " ".join([text] + [str(a) for a in args])
        except Exception:
            text = repr(msg)
        host_state().log(level, text)
        lg = self._ctx_logger
        if lg is not None:
            try:
                fn = getattr(lg, level if hasattr(lg, level) else "info", None)
                if callable(fn):
                    fn(text)
            except Exception:
                pass

    def debug(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("debug", msg, *args)

    def info(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("info", msg, *args)

    def warning(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("warning", msg, *args)

    def warn(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("warning", msg, *args)

    def error(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("error", msg, *args)

    def exception(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("error", msg, *args)

    def critical(self, msg: Any, *args: Any, **kwargs: Any) -> None:
        self._emit("error", msg, *args)


LOGGER = MpLogger("magicflow")


# ------------------------------------------------------------------ KV（get_data / save_data）
class KvStore:
    """插件键值存储（替代 MP 的 PluginData 表）：独立 sqlite 文件，值按 JSON 存。"""

    def __init__(self, path: Path) -> None:
        self.path = Path(path)
        self._local = threading.local()
        self._ensure()

    def _conn(self):
        conn = getattr(self._local, "conn", None)
        if conn is None:
            import sqlite3

            conn = sqlite3.connect(str(self.path), timeout=20, check_same_thread=False)
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA busy_timeout=20000")
            self._local.conn = conn
        return conn

    def _ensure(self) -> None:
        try:
            c = self._conn()
            c.execute("CREATE TABLE IF NOT EXISTS mp_kv (key TEXT PRIMARY KEY, value TEXT, updated REAL)")
            c.commit()
        except Exception:
            pass

    def get(self, key: str, default: Any = None) -> Any:
        try:
            row = self._conn().execute("SELECT value FROM mp_kv WHERE key=?", (str(key),)).fetchone()
            if row is None:
                return default
            return json.loads(row[0])
        except Exception:
            return default

    def set(self, key: str, value: Any) -> None:
        import sqlite3

        payload = json.dumps(value, ensure_ascii=False, default=str)
        for _ in range(5):
            try:
                c = self._conn()
                c.execute(
                    "INSERT INTO mp_kv(key,value,updated) VALUES(?,?,?) "
                    "ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated",
                    (str(key), payload, time.time()),
                )
                c.commit()
                return
            except sqlite3.OperationalError:
                time.sleep(0.2)
            except Exception:
                return

    def delete(self, key: str) -> None:
        try:
            c = self._conn()
            c.execute("DELETE FROM mp_kv WHERE key=?", (str(key),))
            c.commit()
        except Exception:
            pass

    def keys(self) -> List[str]:
        try:
            return [r[0] for r in self._conn().execute("SELECT key FROM mp_kv")]
        except Exception:
            return []


_KV: Optional[KvStore] = None
_KV_LOCK = threading.Lock()


def kv_store() -> KvStore:
    global _KV
    with _KV_LOCK:
        if _KV is None:
            base = host_state().ensure_dirs()
            _KV = KvStore(base / "kv.db")
        return _KV


# ------------------------------------------------------------------ 插件数据库
def ensure_engine() -> Any:
    """建立插件自有 SQLite 引擎（独立于 cc.db）。"""
    st = host_state()
    with st.db_lock:
        if st.db_engine is not None:
            return st.db_engine
        from sqlalchemy import create_engine

        base = st.ensure_dirs()
        db_path = base / "magicflow.db"
        st.db_path = db_path
        engine = create_engine(
            f"sqlite:///{db_path.as_posix()}",
            future=True,
            connect_args={"check_same_thread": False, "timeout": 30},
            pool_pre_ping=True,
        )
        try:
            with engine.connect() as conn:
                conn.exec_driver_sql("PRAGMA journal_mode=WAL")
                conn.exec_driver_sql("PRAGMA busy_timeout=30000")
                conn.commit()
        except Exception:
            pass
        st.db_engine = engine
        return engine


class SqlSession:
    """兼容占位（保留旧名）。"""


class PluginDatabase:
    """MP 的 ``PluginDatabase`` 的同构实现（engine + session()）。"""

    def __init__(self) -> None:
        self.engine = ensure_engine()

    def session(self):
        from sqlalchemy.orm import Session

        class _AutoCommitSession(Session):
            def __exit__(self, exc_type, exc, tb):
                try:
                    if exc_type is None:
                        try:
                            self.commit()
                        except Exception:
                            try:
                                self.rollback()
                            except Exception:
                                pass
                    else:
                        try:
                            self.rollback()
                        except Exception:
                            pass
                finally:
                    try:
                        self.close()
                    except Exception:
                        pass
                return False

        return _AutoCommitSession(self.engine, expire_on_commit=False)


# ------------------------------------------------------------------ CC 访问助手
def config_service():
    from app.modules.config.service import ConfigService

    return ConfigService()


def cc_site_rows(refresh: bool = False) -> List[Dict[str, Any]]:
    """读取 CC 的 PT 站点实例（带 10s 进程内缓存）。"""
    st = host_state()
    now = time.time()
    with st.site_lock:
        if not refresh and st.site_cache and (now - st.site_cache_ts) < 10.0:
            return list(st.site_cache.values())
        try:
            rows = config_service().get_source_instances(provider="pt", redact=False) or []
        except Exception as err:
            try:
                LOGGER.debug(f"读取 CC 站点失败: {err}")
            except Exception:
                pass
            rows = []
        mapping: Dict[str, Dict[str, Any]] = {}
        for row in rows:
            if not isinstance(row, dict):
                continue
            uid = str(row.get("uid") or "")
            if not uid:
                continue
            mapping[uid] = row
        st.site_cache = mapping
        st.site_cache_ts = now
        return list(mapping.values())


def site_cache_clear() -> None:
    st = host_state()
    with st.site_lock:
        st.site_cache = {}
        st.site_cache_ts = 0.0


def get_cc_site(uid: str) -> Optional[Dict[str, Any]]:
    if not uid:
        return None
    for row in cc_site_rows():
        if str(row.get("uid")) == str(uid):
            return row
    # 强制刷新一次
    for row in cc_site_rows(refresh=True):
        if str(row.get("uid")) == str(uid):
            return row
    return None


def cc_system_settings() -> Dict[str, Any]:
    try:
        return config_service().get_system_settings() or {}
    except Exception:
        return {}


def cc_proxy_url() -> str:
    try:
        s = cc_system_settings()
        return str(s.get("proxy_server") or "").strip()
    except Exception:
        return ""


def active_mp_instance() -> Any:
    return host_state().mf


def plugin_name() -> str:
    return MP_PLUGIN_NAME
