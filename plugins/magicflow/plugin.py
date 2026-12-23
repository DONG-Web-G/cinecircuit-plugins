# -*- coding: utf-8 -*-
"""魔流 · CineCircuit 插件入口（完整移植自 MoviePilot-Plugins 魔流 19.17.69）。

架构：
- ``compat/``：MoviePilot 运行环境兼容层（把 ``app.*`` 需要的模块注入 sys.modules）
- ``mf_entry.py`` 及同目录其余源码：原版魔流代码（101k 行 / 62 个功能 mixin），几乎零改动
- 本文件：CineCircuit ``PluginBase`` 包装器
    · 生命周期（enable/disable/upgrade/install）
    · API 桥接（前端把 MP 的 ``plugin/MagicFlow/<path>`` 请求转成一次 rpc 调用）
    · 调度器（按 ``MagicFlow.get_service()`` 注册的 interval/cron 服务在后台线程执行）
    · 事件桥接（CC 事件 → MP EventType → 原版事件处理器）
"""
from __future__ import annotations

import asyncio
import contextlib
import importlib.machinery
import inspect
import json
import re
import sqlite3
import sys
import threading
import time
import traceback
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
    PluginJobSpec,
)

from .compat import install as _install_compat
from .compat import rt
from .manifest import manifest


def _required_field_errors(config: object) -> list[str]:
    values = config if isinstance(config, dict) else {}
    errors: list[str] = []
    for field in manifest.configuration_fields():
        if not field.required:
            continue
        value = values.get(field.key)
        if value is None or (isinstance(value, str) and not value.strip()) or (
            isinstance(value, (list, tuple, set, dict)) and not value
        ):
            if field.input_type in {"resource_select", "resource_multi_select", "select"}:
                errors.append(f"请选择「{field.label or field.key}」")
            else:
                errors.append(f"请填写「{field.label or field.key}」")
    return errors


def _enable_config_errors(context: PluginContext) -> list[str]:
    return _required_field_errors(context.config)

_install_compat()  # 必须在导入原版源码之前

from .compat.rt import LOGGER, host_state  # noqa: E402

PLUGIN_ID = "magicflow"
STALE_INIT_SECONDS = 30.0

# 前端资源白名单：name -> 插件目录内相对路径
_ASSET_FILES = {
    "vue": "vendor/vue.global.prod.js",
    "vuetify": "vendor/vuetify.min.js",
    "vuetify_css": "vendor/vuetify.css",
    "css0": "dist/assets/__federation_shared_vuetify/styles-C3WY-SaI.css",
    "css1": "dist/assets/index-B68brdIH.css",
    "css2": "dist/assets/__federation_expose_Dashboard-CRpyBNau.css",
    "__federation_fn_import-E6wRZccp.js": "dist/assets/__federation_fn_import-E6wRZccp.js",
    "utils-jgrpHksQ.js": "dist/assets/utils-jgrpHksQ.js",
    "index-BlCBG7hd.js": "dist/assets/index-BlCBG7hd.js",
    "__federation_expose_Page-C1UbTe0R.js": "dist/assets/__federation_expose_Page-C1UbTe0R.js",
    "__federation_expose_Config-Biy02Uuj.js": "dist/assets/__federation_expose_Config-Biy02Uuj.js",
    "__federation_expose_Dashboard-VNd_zlT7.js": "dist/assets/__federation_expose_Dashboard-VNd_zlT7.js",
    "__federation_expose_AppPage-Di16w9nx.js": "dist/assets/__federation_expose_AppPage-Di16w9nx.js",
}


def _load_asset_b64(name: str) -> Tuple[bool, str]:
    import base64

    rel = _ASSET_FILES.get(str(name or ""))
    if not rel:
        return False, "未知资源"
    st = host_state()
    cache = getattr(st, "asset_cache", None)
    if cache is None:
        cache = {}
        st.asset_cache = cache
    if rel in cache:
        return True, cache[rel]
    try:
        raw = (Path(__file__).resolve().parent / rel).read_bytes()
        b64 = base64.b64encode(raw).decode("ascii")
        cache[rel] = b64
        return True, b64
    except Exception as err:
        return False, f"读取资源失败: {err}"


# =====================================================================
# CC 配置持久化 / 通知
# =====================================================================
def _cc_db_path() -> str:
    import os

    base = os.environ.get("CINECIRCUIT_CONFIG_DIR") or "/config"
    return str(Path(base) / "cc.db")


_CC_SCHEMA_KEYS = tuple(
    str(f.get("key"))
    for f in ((manifest.config_schema or {}).get("fields") or [])
    if isinstance(f, dict) and f.get("key")
)


def _full_config_path() -> Path:
    return host_state().ensure_dirs() / "cc_full_config.json"


def _read_full_config_file() -> Optional[Dict[str, Any]]:
    try:
        path = _full_config_path()
        if not path.exists():
            return None
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def _write_full_config_file(config: Dict[str, Any]) -> None:
    try:
        path = _full_config_path()
        tmp = path.with_name(path.name + ".tmp")
        tmp.write_text(json.dumps(dict(config or {}), ensure_ascii=False, default=str), encoding="utf-8")
        tmp.replace(path)
    except Exception:
        pass


def _is_full_config(config: Any) -> bool:
    """当前配置是否仍是魔流完整配置（而非 CC 配置弹窗提交的 schema 字段子集）。"""
    if not isinstance(config, dict):
        return False
    return any(k in config for k in ("tasks", "defaults", "schema_version"))


def _compose_runtime_config(context: PluginContext) -> Dict[str, Any]:
    """把 CC 配置弹窗提交的精简配置与本地保存的完整配置合并，避免丢失任务等数据。"""
    incoming = dict(getattr(context, "config", None) or {})
    stored = _read_full_config_file()
    if _is_full_config(incoming):
        return incoming
    merged = dict(stored or {})
    for key, value in incoming.items():
        if key in _CC_SCHEMA_KEYS:
            merged[key] = value
    if not merged:
        merged = incoming
    return merged


# =====================================================================
# CC 模块清理防护：CC 每次调用插件前会清掉 cc_runtime_plugin_magicflow.* 的
# sys.modules 条目（见 app/modules/plugins/registry.py）。后台线程 / 延迟补跑线程
# 若在清理之后再次 import 子模块，会重新加载模块并触发 SQLAlchemy 注解解析失败
# （Could not interpret annotation Mapped[str] / KeyError 'cc_runtime_plugin_magicflow.*'）。
# 这里在初始化/每次请求时记录模块快照，后台任务执行期间临时恢复，避免重新 import。
# =====================================================================
def _runtime_package() -> str:
    pkg = str(__package__ or "").strip()
    if pkg:
        return pkg.split(".")[0]
    name = str(__name__ or "")
    return name.split(".")[0] if "." in name else "cc_runtime_plugin_magicflow"


def _update_module_snapshot(reset: bool = False) -> None:
    try:
        st = host_state()
        pkg = _runtime_package()
        snap = getattr(st, "module_snapshot", None)
        if reset or not isinstance(snap, dict):
            snap = {}
            st.module_snapshot = snap
        for name, mod in list(sys.modules.items()):
            if name == pkg or name.startswith(pkg + "."):
                snap[name] = mod
        if reset:
            # 代际标识：插件重建/升级后，旧线程持有的模块快照查找器自动失效，避免拦截新版本模块加载
            st.module_snapshot_gen = f"{getattr(st, 'mf_version', '')}#{time.time()}"
            st.module_snapshot_version = str(getattr(st, "mf_version", "") or "")
            try:
                st.module_snapshot_root = str(Path(__file__).resolve().parent)
            except Exception:
                st.module_snapshot_root = ""
    except Exception:
        pass


class _ExistingModuleLoader:
    def __init__(self, module: Any) -> None:
        self.module = module

    def create_module(self, spec: Any) -> Any:
        return self.module

    def exec_module(self, module: Any) -> None:
        return None


class _SnapshotFinder:
    def __init__(
        self,
        snapshot: Dict[str, Any],
        gen: str = "",
        st: Any = None,
        version: str = "",
        root: str = "",
    ) -> None:
        self.snapshot = snapshot
        self.gen = gen
        self.st = st
        self.version = str(version or "")
        self.root = str(root or "")

    def _disk_version_matches(self) -> bool:
        """快照对应的代码版本是否仍与磁盘上安装的插件一致。

        升级/重装会先替换磁盘上的文件，随后才触发新版本初始化；在这个窗口内旧快照
        查找器若仍命中，会把旧版本的 manifest/子模块喂给 CC 的新版本加载流程，导致
        「插件运行时代码清单与安装记录不一致」。这里比对 manifest.json 版本即可避免。
        """
        if not self.version or not self.root:
            return True
        try:
            raw = json.loads((Path(self.root) / "manifest.json").read_text(encoding="utf-8"))
            disk_version = str(raw.get("version") or "")
        except Exception:
            return False
        return not disk_version or disk_version == self.version

    def find_spec(self, fullname: str, path: Any = None, target: Any = None) -> Any:
        if self.st is not None:
            cur = str(getattr(self.st, "module_snapshot_gen", "") or "")
            if cur != self.gen:
                return None
            cur_ver = str(getattr(self.st, "module_snapshot_version", "") or "")
            if self.version and cur_ver and cur_ver != self.version:
                return None
        if not self._disk_version_matches():
            return None
        mod = self.snapshot.get(fullname)
        if mod is None:
            return None
        try:
            spec = importlib.machinery.ModuleSpec(
                fullname, _ExistingModuleLoader(mod), is_package=hasattr(mod, "__path__")
            )
            spec.submodule_search_locations = getattr(mod, "__path__", None)
            return spec
        except Exception:
            return None


@contextlib.contextmanager
def _module_restore():
    """后台任务执行期间临时恢复插件模块快照（退出时还原，不影响 CC 正常清理/升级）。

    只补齐 sys.modules 中缺失的模块，绝不覆盖已经加载的新版本模块；退出时也只清理
    自己补进去且仍指向快照对象的条目，避免误删 CC 正在加载的新版本模块。
    """
    st = host_state()
    snap = dict(getattr(st, "module_snapshot", None) or {})
    gen = str(getattr(st, "module_snapshot_gen", "") or "")
    version = str(getattr(st, "module_snapshot_version", "") or "")
    root = str(getattr(st, "module_snapshot_root", "") or "")
    inserted: List[str] = []
    finder = None
    if snap:
        for name, mod in snap.items():
            if name in sys.modules:
                continue
            sys.modules[name] = mod
            inserted.append(name)
        try:
            finder = _SnapshotFinder(snap, gen, st, version=version, root=root)
            sys.meta_path.insert(0, finder)
        except Exception:
            finder = None
    try:
        yield
    finally:
        if finder is not None:
            try:
                sys.meta_path.remove(finder)
            except Exception:
                pass
        for name in inserted:
            if sys.modules.get(name) is snap.get(name):
                sys.modules.pop(name, None)


@contextlib.contextmanager
def _thread_restore_guard():
    """init 期间启动的后台线程（延迟补跑等）：执行目标时恢复模块快照。"""
    orig_init = threading.Thread.__init__

    def _patched_init(self, group=None, target=None, name=None, args=(), kwargs=None, *, daemon=None):
        # 只包装一次性后台补跑线程（mf-* / *boot* / *resume*）；常驻线程（magicflow-async / scheduler 等）绝不包装，
        # 否则线程永不退出会长期持有旧模块快照并拦截升级后的新模块加载。
        wrap = bool(name) and (
            str(name).startswith("mf-") or "boot" in str(name) or "resume" in str(name)
        ) and "async" not in str(name) and "scheduler" not in str(name)
        if target is not None and wrap:
            _orig_target = target

            def _wrapped(*a, **k):
                with _module_restore():
                    return _orig_target(*a, **k)

            target = _wrapped
        return orig_init(self, group=group, target=target, name=name, args=args, kwargs=kwargs, daemon=daemon)

    threading.Thread.__init__ = _patched_init
    try:
        yield
    finally:
        threading.Thread.__init__ = orig_init


def _sync_cc_schema_settings(context: PluginContext, st: Any) -> None:
    """把 CC 插件配置弹窗修改的常用开关同步到已运行的魔流实例，并恢复完整配置。"""
    mf = getattr(st, "mf", None)
    if mf is None or not getattr(st, "mf_ready", False):
        return
    incoming = dict(getattr(context, "config", None) or {})
    if not incoming:
        return
    full = _is_full_config(incoming)
    if full:
        merged = incoming
    else:
        merged = dict(_read_full_config_file() or {})
        for key, value in incoming.items():
            if key in _CC_SCHEMA_KEYS:
                merged[key] = value
    seen = dict(getattr(st, "cc_schema_seen", None) or {})
    changed: Dict[str, Any] = {}
    for key in _CC_SCHEMA_KEYS:
        if key in merged and (key not in seen or seen.get(key) != merged.get(key)):
            changed[key] = merged.get(key)
    applied = True
    if changed:
        try:
            # 直接按变更键更新已运行的魔流实例属性，避免经全量默认值覆盖其余高级配置段
            for key, value in changed.items():
                if key in ("debug_log", "compact_mode", "notify_enabled", "notify_task_fail", "notify_daily"):
                    setattr(mf, "_" + key, bool(value))
                elif key == "notify_daily_hour":
                    try:
                        mf._notify_daily_hour = max(0, min(23, int(value if value is not None else 9)))
                    except (TypeError, ValueError):
                        mf._notify_daily_hour = 9
                elif key == "request_interval":
                    try:
                        mf._request_interval = max(0.0, float(value or 0.0))
                    except (TypeError, ValueError):
                        mf._request_interval = 0.0
                elif key in ("notify_hr_hours", "notify_capacity_pct", "notify_drop_pct"):
                    try:
                        setattr(mf, "_" + key, max(0.0, float(value if value is not None else 0.0)))
                    except (TypeError, ValueError):
                        setattr(mf, "_" + key, 0.0)
                else:
                    setattr(mf, "_" + key, value)
            mf._save_config()
            if hasattr(mf, "_apply_runtime_settings"):
                mf._apply_runtime_settings()
            if hasattr(mf, "_refresh_scheduler"):
                mf._refresh_scheduler()
        except Exception as err:  # noqa: BLE001
            applied = False
            try:
                LOGGER.warning(f"同步 CC 插件配置失败: {err}")
            except Exception:
                pass
    else:
        # 旧版/异常情况下 DB 里可能残留完整配置（含未知密钥字段）或本地完整配置缺失：
        # 重写一次，把 DB 配置收口为 schema 字段，避免 CC 配置弹窗保存报 Unknown extension config fields。
        try:
            legacy_extra = any(key not in _CC_SCHEMA_KEYS for key in incoming)
            if legacy_extra or _read_full_config_file() is None:
                _save_config_to_cc(mf._current_config())
        except Exception:
            pass
    try:
        if applied:
            st.cc_schema_seen = {
                key: merged.get(key) for key in _CC_SCHEMA_KEYS if key in merged
            }
        else:
            # 保留旧签名：下次调用仍会检测到这次变更并重试同步
            st.cc_schema_seen = {
                key: seen.get(key) for key in _CC_SCHEMA_KEYS if key in seen
            }
    except Exception:
        pass


def _cc_schema_config(config: Dict[str, Any]) -> Dict[str, Any]:
    """只保留 CC 插件配置弹窗声明的字段，避免把隐藏密钥等写入 CC 主配置。"""
    cfg = dict(config or {})
    out: Dict[str, Any] = {}
    for field in ((manifest.config_schema or {}).get("fields") or []):
        if not isinstance(field, dict) or not field.get("key"):
            continue
        key = str(field["key"])
        out[key] = cfg.get(key, field.get("default"))
    return out


def _save_config_to_cc(config: Dict[str, Any]) -> None:
    """把魔流完整配置存本地，并把 CC 配置弹窗字段写回 plugin_installations.config_json。"""
    _write_full_config_file(dict(config or {}))
    try:
        payload = json.dumps(_cc_schema_config(config), ensure_ascii=False, default=str)
        conn = sqlite3.connect(_cc_db_path(), timeout=10)
        cur = conn.execute(
            "UPDATE plugin_installations SET config_json=?, updated_at=? WHERE id=?",
            (payload, time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime()), PLUGIN_ID),
        )
        conn.commit()
        saved = int(getattr(cur, "rowcount", 0) or 0) > 0
        conn.close()
        if saved:
            # 记录“已生效配置”签名：后续调用拿到的 context.config 与之一致时不再重复 init_plugin
            try:
                host_state()._cfg_str = json.dumps(config or {}, sort_keys=True, ensure_ascii=False, default=str)
            except Exception:
                pass
    except Exception as err:
        try:
            LOGGER.warning(f"保存插件配置到 CC 失败: {err}")
        except Exception:
            pass


def _make_notify_sink(context: PluginContext):
    def _send(title: str = "", text: str = "", image: Any = None) -> Any:
        del image
        gw = getattr(context, "notifications", None)
        if gw is None:
            try:
                LOGGER.info(f"[通知] {title}: {text}")
            except Exception:
                pass
            return None
        try:
            # CC 通知网关按固定键 notification_enabled 判定开关；魔流配置键为 notify_enabled，
            # 这里在已确认插件启用且通知功能开启的情况下放行网关，避免通知被宿主误判为关闭。
            if hasattr(gw, "enabled"):
                gw.enabled = True
            from .compat.chains_shim import run_async

            return run_async(gw.send(title=str(title or ""), text=str(text or "")), timeout=20.0)
        except Exception as err:
            try:
                LOGGER.warning(f"通过 CC 发送通知失败: {err}")
            except Exception:
                pass
            return None

    return _send


# =====================================================================
# 后台服务调度器（替代 MP 的 APScheduler 注册服务）
# =====================================================================
class _ServiceScheduler:
    def __init__(self) -> None:
        self._stop = threading.Event()
        self._wake = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._lock = threading.RLock()
        self._jobs: Dict[str, Dict[str, Any]] = {}  # id -> {sig, next_ts, running, func, func_kwargs, name}
        self._last_refresh = 0.0

    def start(self) -> None:
        with self._lock:
            if self._thread is not None and self._thread.is_alive():
                return
            self._stop.clear()
            t = threading.Thread(target=self._run, name="magicflow-scheduler", daemon=True)
            self._thread = t
            t.start()

    def stop(self) -> None:
        self._stop.set()
        self._wake.set()

    def wake(self) -> None:
        self._wake.set()

    def _refresh_jobs(self) -> None:
        st = host_state()
        mf = st.mf
        if mf is None:
            return
        now = time.time()
        with self._lock:
            if now - self._last_refresh < 20.0:
                return
            self._last_refresh = now
        try:
            services = mf.get_service() or []
        except Exception as err:
            try:
                LOGGER.warning(f"读取魔流调度服务失败: {err}")
            except Exception:
                pass
            return
        seen: set = set()
        with self._lock:
            for svc in services:
                try:
                    jid = str(svc.get("id") or "")
                    if not jid:
                        continue
                    seen.add(jid)
                    func = svc.get("func")
                    if not callable(func):
                        continue
                    trigger = svc.get("trigger")
                    kwargs = dict(svc.get("kwargs") or {})
                    func_kwargs = dict(svc.get("func_kwargs") or {})
                    cron_expr = ""
                    interval_sec = 0.0
                    if isinstance(trigger, str):
                        if trigger == "cron":
                            cron_expr = str(kwargs.get("crontab") or kwargs.get("cron") or "")
                            try:
                                interval_sec = float(kwargs.get("seconds") or 0) or 3600.0
                            except Exception:
                                interval_sec = 3600.0
                        else:
                            try:
                                interval_sec = max(60.0, float(kwargs.get("minutes") or 30) * 60.0)
                            except Exception:
                                interval_sec = 1800.0
                    else:
                        # CronTrigger 对象（我们的 CronTrigger 有 .expression）
                        cron_expr = str(getattr(trigger, "expression", "") or "")
                        if not cron_expr:
                            try:
                                interval_sec = max(60.0, float(kwargs.get("minutes") or 30) * 60.0)
                            except Exception:
                                interval_sec = 1800.0
                    sig = (cron_expr, round(interval_sec, 1), getattr(func, "__name__", ""))
                    job = self._jobs.get(jid)
                    if job is None or job["sig"] != sig:
                        next_ts = self._next_fire(cron_expr, interval_sec)
                        self._jobs[jid] = {
                            "sig": sig, "next_ts": next_ts, "running": False,
                            "func": func, "func_kwargs": func_kwargs,
                            "name": str(svc.get("name") or jid),
                            "cron": cron_expr, "interval": interval_sec,
                        }
                except Exception:
                    continue
            # 移除不再注册的服务
            for jid in list(self._jobs):
                if jid not in seen:
                    self._jobs.pop(jid, None)

    @staticmethod
    def _next_fire(cron_expr: str, interval_sec: float) -> float:
        now = time.time()
        if cron_expr:
            try:
                from .compat.cron import next_fire
                from datetime import datetime

                nxt = next_fire(cron_expr, datetime.now())
                if nxt is not None:
                    return nxt.timestamp()
            except Exception:
                pass
        return now + max(60.0, interval_sec or 1800.0)

    def _run(self) -> None:
        while not self._stop.is_set():
            try:
                self._refresh_jobs()
                self._dispatch_due()
            except Exception as err:
                try:
                    LOGGER.error(f"魔流调度循环异常: {err}")
                except Exception:
                    pass
            self._wake.wait(timeout=15.0)
            self._wake.clear()

    def _dispatch_due(self) -> None:
        now = time.time()
        due: List[Tuple[str, Dict[str, Any]]] = []
        with self._lock:
            for jid, job in self._jobs.items():
                if job.get("running"):
                    continue
                if float(job.get("next_ts") or 0) <= now:
                    job["running"] = True
                    if job.get("cron"):
                        job["next_ts"] = self._next_fire(job.get("cron") or "", 0.0)
                    else:
                        job["next_ts"] = now + max(60.0, float(job.get("interval") or 1800.0))
                    due.append((jid, dict(job)))
        for jid, job in due:
            t = threading.Thread(
                target=self._run_one, args=(jid, job), name=f"mf-job-{jid[:24]}", daemon=True
            )
            t.start()

    def _run_one(self, jid: str, job: Dict[str, Any]) -> None:
        try:
            fn = job["func"]
            func_kwargs = dict(job.get("func_kwargs") or {})
            with _module_restore():
                fn(**func_kwargs)
        except Exception as err:
            try:
                LOGGER.warning(f"魔流服务 {job.get('name') or jid} 执行失败: {err}")
                LOGGER.debug(traceback.format_exc())
            except Exception:
                pass
        finally:
            with self._lock:
                cur = self._jobs.get(jid)
                if cur is not None:
                    cur["running"] = False

    def snapshot(self) -> List[Dict[str, Any]]:
        with self._lock:
            return [
                {
                    "id": jid, "name": j.get("name"), "cron": j.get("cron"),
                    "interval": j.get("interval"), "next_ts": j.get("next_ts"),
                    "running": bool(j.get("running")),
                }
                for jid, j in self._jobs.items()
            ]


_SCHED_LOCK = threading.Lock()


def _get_scheduler() -> _ServiceScheduler:
    st = host_state()
    sched = getattr(st, "scheduler", None)
    if sched is None:
        with _SCHED_LOCK:
            sched = getattr(st, "scheduler", None)
            if sched is None:
                sched = _ServiceScheduler()
                st.scheduler = sched
    return sched


def _wake_scheduler(plugin_id: str = "") -> None:
    del plugin_id
    try:
        sched = getattr(host_state(), "scheduler", None)
        if sched is not None:
            sched._last_refresh = 0.0
            sched.wake()
    except Exception:
        pass


# =====================================================================
# 运行时初始化
# =====================================================================
def _ensure_runtime(context: PluginContext, force: bool = False) -> Any:
    st = host_state()
    # 数据目录 / 日志
    data_dir = st.ensure_dirs()
    try:
        jobs_file = data_dir / "jobs.json"
        if not jobs_file.exists():
            jobs_file.write_text("[]", encoding="utf-8")
    except Exception:
        pass
    try:
        if getattr(context, "logger", None) is not None:
            LOGGER.set_context_logger(context.logger)
    except Exception:
        pass
    st.last_context = context

    raw_config = _compose_runtime_config(context)
    cfg = dict(raw_config)
    cfg["enabled"] = True  # CC 只有启用后的插件才会被调用
    # 首次初始化时把魔流自己的配置结构放进去（避免 config 为空导致很多开关取不到默认值）
    version = str(getattr(manifest, "version", "") or "")
    try:
        cfg_str = json.dumps(cfg, sort_keys=True, ensure_ascii=False, default=str)
    except Exception:
        cfg_str = repr(cfg)

    with st.init_lock:
        # 只要运行时已就绪且版本未变，就直接复用：魔流配置由插件自身 update_settings 在内存中维护并落库，
        # CC 每次调用传入的 context.config 仅作初始化快照；反复 init_plugin 会重建实例/线程、拖慢每次接口调用。
        if (
            not force
            and st.mf is not None
            and st.mf_version == version
            and getattr(st, "mf_ready", False)
        ):
            try:
                _update_module_snapshot()
                _sync_cc_schema_settings(context, st)
            except Exception as err:  # noqa: BLE001
                try:
                    LOGGER.warning(f"同步 CC 配置失败: {err}")
                except Exception:
                    pass
            return st.mf
        # 已有实例但配置变了 / 强制：停掉旧的服务再重建（保留数据）
        if st.mf is not None:
            try:
                st.mf.stop_service()
            except Exception:
                pass
        # 延迟导入原版魔流（101k 行 / 62 个 mixin）：CC 每次调用都会重载插件入口模块，
        # 把大模块导入推迟到首次初始化，之后复用进程内实例即可让接口秒开。
        from . import mf_entry as _mf_entry

        mf = _mf_entry.MagicFlow()
        st.mf = mf
        st.mf_version = version
        st.config = cfg
        st.save_config_cb = _save_config_to_cc
        st.notify_sink = _make_notify_sink(context)
        st.scheduler_reload_cb = _wake_scheduler
        try:
            with _thread_restore_guard():
                mf.init_plugin(cfg)
            st.mf_ready = True
            st.init_error = ""
            _update_module_snapshot(reset=True)
            try:
                full_now = mf._current_config()
                _write_full_config_file(full_now)
                st.cc_schema_seen = {
                    key: full_now.get(key) for key in _CC_SCHEMA_KEYS if key in full_now
                }
                _save_config_to_cc(full_now)
            except Exception:
                pass
        except Exception as err:  # noqa: BLE001
            st.mf_ready = False
            st.init_error = f"{type(err).__name__}: {err}"
            try:
                LOGGER.error("MagicFlow init_plugin 失败: " + traceback.format_exc())
            except Exception:
                pass
        # 归一化后的配置可能被 _save_config 写回
        try:
            st._cfg_str = json.dumps(dict(st.config or {}), sort_keys=True, ensure_ascii=False, default=str)
        except Exception:
            st._cfg_str = cfg_str
    # 调度器
    try:
        sched = _get_scheduler()
        sched.start()
        sched._last_refresh = 0.0
        sched.wake()
    except Exception as err:
        try:
            LOGGER.warning(f"启动魔流调度器失败: {err}")
        except Exception:
            pass
    return mf


# =====================================================================
# 路由表 & 调用适配
# =====================================================================
def _compile_route_path(path: str) -> re.Pattern:
    parts = []
    for seg in str(path or "").strip("/").split("/"):
        if seg.startswith("{") and seg.endswith("}"):
            parts.append(r"(?P<%s>[^/]+)" % seg[1:-1])
        else:
            parts.append(re.escape(seg))
    return re.compile("^/" + "/".join(parts) + "$")


def _routes_for(mf: Any) -> List[Dict[str, Any]]:
    st = host_state()
    version = getattr(st, "mf_version", "")
    cached = getattr(st, "_route_cache", None)
    if cached is not None and cached[0] == id(mf) and cached[1] == version:
        return cached[2]
    routes: List[Dict[str, Any]] = []
    try:
        raw = mf.get_api() or []
    except Exception as err:
        try:
            LOGGER.warning(f"读取魔流路由表失败: {err}")
        except Exception:
            pass
        raw = []
    for r in raw:
        try:
            if not isinstance(r, dict):
                continue
            path = str(r.get("path") or "")
            endpoint = r.get("endpoint")
            if not path or not callable(endpoint):
                continue
            methods = {str(m).upper() for m in (r.get("methods") or ["GET"])}
            routes.append({
                "path": path,
                "regex": _compile_route_path(path),
                "endpoint": endpoint,
                "methods": methods,
                "summary": r.get("summary") or "",
            })
        except Exception:
            continue
    st._route_cache = (id(mf), version, routes)
    return routes


def _is_pydantic_model(annotation: Any) -> bool:
    try:
        from pydantic import BaseModel

        return isinstance(annotation, type) and issubclass(annotation, BaseModel)
    except Exception:
        return False


def _coerce(value: Any, annotation: Any) -> Any:
    if value is None:
        return None
    target = annotation
    try:
        import typing

        origin = typing.get_origin(annotation)
        args = typing.get_args(annotation)
        if origin is not None and args:
            if str(origin) in ("<class 'types.UnionType'>", "typing.Union") or origin is typing.Union:
                for item in args:
                    if item is not type(None):
                        target = item
                        break
            elif str(origin).endswith("Union"):
                for item in args:
                    if item is not type(None):
                        target = item
                        break
    except Exception:
        target = annotation
    try:
        if target is int:
            return int(str(value).strip()) if isinstance(value, str) else int(value)
        if target is float:
            return float(str(value).strip()) if isinstance(value, str) else float(value)
        if target is bool:
            if isinstance(value, bool):
                return value
            return str(value).strip().lower() in ("1", "true", "yes", "on", "y")
    except Exception:
        return value
    return value


def _to_jsonable(obj: Any, depth: int = 0) -> Any:
    if depth > 12:
        return str(obj)
    try:
        from enum import Enum

        if isinstance(obj, Enum):
            return obj.value
    except Exception:
        pass
    if obj is None or isinstance(obj, (bool, int, float, str)):
        return obj
    if isinstance(obj, dict):
        return {str(k): _to_jsonable(v, depth + 1) for k, v in obj.items()}
    if isinstance(obj, (list, tuple, set)):
        return [_to_jsonable(v, depth + 1) for v in obj]
    # Response / pydantic / dataclass
    for name in ("dict", "model_dump", "to_dict"):
        fn = getattr(obj, name, None)
        if callable(fn):
            try:
                return _to_jsonable(fn(), depth + 1)
            except Exception:
                pass
    try:
        import dataclasses

        if dataclasses.is_dataclass(obj):
            return _to_jsonable(dataclasses.asdict(obj), depth + 1)
    except Exception:
        pass
    if hasattr(obj, "__dict__"):
        try:
            return _to_jsonable({k: v for k, v in vars(obj).items() if not k.startswith("_")}, depth + 1)
        except Exception:
            pass
    return str(obj)


def _error_response(message: str, success: bool = False) -> Dict[str, Any]:
    return {"code": 0, "success": success, "message": str(message or ""), "data": None}


def _dispatch_rpc(mf: Any, method: str, path: str, query: Dict[str, Any],
                  body: Any) -> Dict[str, Any]:
    method = str(method or "GET").upper()
    path = "/" + str(path or "").strip("/")
    routes = _routes_for(mf)
    matched_route = None
    path_params: Dict[str, str] = {}
    for r in routes:
        m = r["regex"].match(path)
        if m and method in r["methods"]:
            matched_route = r
            path_params = {k: v for k, v in m.groupdict().items()}
            break
    if matched_route is None:
        # 路径存在但方法不对 → 405 提示；路径不存在 → 404
        for r in routes:
            if r["regex"].match(path):
                return _error_response(
                    f"方法不允许: {method} {path}（允许: {', '.join(sorted(r['methods']))}）"
                )
        return _error_response(f"接口不存在: {method} {path}")
    fn = matched_route["endpoint"]
    body_dict = body if isinstance(body, dict) else {}
    q = {str(k): v for k, v in dict(query or {}).items()}
    kwargs: Dict[str, Any] = {}
    try:
        sig = inspect.signature(fn)
    except Exception:
        sig = None
    if sig is not None:
        for name, param in sig.parameters.items():
            if name in ("self", "cls"):
                continue
            ann = param.annotation
            if name in path_params:
                kwargs[name] = _coerce(path_params[name], ann)
                continue
            if _is_pydantic_model(ann):
                raw_payload = body_dict
                # 兼容前端把模型塞在 payload 字段里的写法
                if name in body_dict and isinstance(body_dict[name], dict) and len(body_dict) == 1:
                    raw_payload = body_dict[name]
                try:
                    kwargs[name] = ann.model_validate(raw_payload)
                except Exception as err:
                    return _error_response(f"参数校验失败({name}): {err}")
                continue
            if name in q and method == "GET":
                kwargs[name] = _coerce(q[name], ann)
                continue
            if name in body_dict:
                kwargs[name] = _coerce(body_dict[name], ann)
                continue
            if name in q:
                kwargs[name] = _coerce(q[name], ann)
                continue
            # 没给值：有默认值让 Python 自己处理；必填又缺 → None 交给业务层校验
            if param.default is inspect.Parameter.empty:
                kwargs[name] = None
    try:
        result = fn(**kwargs)
        if inspect.isawaitable(result):
            from .compat.chains_shim import run_async

            result = run_async(result, timeout=70.0)
        return _to_jsonable(result)
    except Exception as err:  # noqa: BLE001
        try:
            LOGGER.error(f"魔流接口 {method} {path} 执行失败: {traceback.format_exc()}")
        except Exception:
            pass
        return _error_response(f"{type(err).__name__}: {err}")


# =====================================================================
# 事件映射
# =====================================================================
_CC_EVENT_MAP = {
    "organizer.completed": "TransferComplete",
    "sync.completed": "SyncCompleted",
    "subscription.created": "SubscribeAdded",
    "metadata.scrape.completed": "MetadataScraped",
    "storage.acquired": "StorageAurora",
}


# =====================================================================
# CC 插件类
# =====================================================================
class MagicFlowPlugin(PluginBase):
    manifest = manifest
    disabled_read_actions = ("asset", "bootstrap")

    # ------------------------------------------------------------ 生命周期
    async def on_lifecycle(self, event: str, context: PluginContext, previous_version: str = "") -> None:
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))
        del previous_version
        try:
            if event in ("install", "enable", "upgrade"):
                try:
                    host_state().asset_cache = {}
                except Exception:
                    pass
                await asyncio.to_thread(_ensure_runtime, context, True)
            elif event in ("disable", "uninstall"):
                st = host_state()
                try:
                    sched = getattr(st, "scheduler", None)
                    if sched is not None:
                        sched.stop()
                except Exception:
                    pass
                mf = st.mf
                if mf is not None:
                    try:
                        await asyncio.to_thread(mf.stop_service)
                    except Exception:
                        pass
                st.mf_ready = False
        except Exception as err:
            try:
                LOGGER.warning(f"MagicFlow 生命周期 {event} 处理失败: {err}")
                LOGGER.debug(traceback.format_exc())
            except Exception:
                pass

    # ------------------------------------------------------------ 定时作业
    async def run_job(self, job: PluginJobSpec, context: PluginContext) -> Dict[str, Any]:
        mf = await asyncio.to_thread(_ensure_runtime, context)
        sched = _get_scheduler()
        try:
            sched.start()
        except Exception:
            pass
        snap = sched.snapshot()
        ready = bool(host_state().mf_ready)
        return {
            "status": "completed" if ready else "failed",
            "plugin": "magicflow",
            "version": str(getattr(manifest, "version", "")),
            "ready": ready,
            "jobs": len(snap),
            "init_error": host_state().init_error or "",
        }

    async def run(self, context: PluginContext) -> Dict[str, Any]:
        await asyncio.to_thread(_ensure_runtime, context)
        ready = bool(host_state().mf_ready)
        return {
            "status": "completed" if ready else "failed",
            "plugin": "magicflow",
            "ready": ready,
            "init_error": host_state().init_error or "",
        }

    # ------------------------------------------------------------ 事件
    async def on_event(self, event: Any, context: PluginContext) -> Dict[str, Any]:
        try:
            await asyncio.to_thread(_ensure_runtime, context)
        except Exception:
            pass
        etype = str(getattr(event, "type", "") or "")
        data = dict(getattr(event, "data", None) or {})
        mapped = _CC_EVENT_MAP.get(etype)
        if not mapped:
            return {"status": "skipped", "reason": "unsupported_event", "type": etype}
        try:
            from .compat.core_shim import dispatch_event
            from .compat.chains_shim import run_async

            # 转换 CC 载荷 → MP transfer.complete 期望结构（尽量兼容）
            payload = _cc_event_payload_to_mp(mapped, data)
            count = await asyncio.to_thread(dispatch_event, mapped, payload)
            return {"status": "completed", "event": mapped, "handled": count}
        except Exception as err:
            try:
                LOGGER.warning(f"处理事件 {etype} 失败: {err}")
            except Exception:
                pass
            return {"status": "failed", "message": str(err)}

    # ------------------------------------------------------------ API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        payload = dict(getattr(request, "payload", None) or {})
        query = dict(getattr(request, "query", None) or {})

        if action in ("", "bootstrap", "ping"):
            try:
                mf = await asyncio.to_thread(_ensure_runtime, context)
            except Exception as err:
                return _error_response(f"初始化失败: {err}")
            st = host_state()
            sched = getattr(st, "scheduler", None)
            raw_cfg = getattr(mf, "_current_config", lambda: {})() if st.mf_ready else {}
            try:
                from .common import redact_secrets

                safe_cfg = redact_secrets(raw_cfg) if isinstance(raw_cfg, dict) else {}
            except Exception:
                safe_cfg = {}
            return {
                "success": True,
                "message": "",
                "data": {
                    "plugin": "MagicFlow",
                    "version": str(getattr(manifest, "version", "")),
                    "ready": bool(st.mf_ready),
                    "init_error": st.init_error or "",
                    "config": _to_jsonable(safe_cfg),
                    "services": sched.snapshot() if sched is not None else [],
                },
            }

        if action == "asset":
            name = str(payload.get("name") or query.get("name") or "")
            ok, data = _load_asset_b64(name)
            if not ok:
                return {"success": False, "message": data, "data": None}
            # CC 会把插件 API 响应里的普通长字符串截断到 4000 字符（内联图片 data URL 例外），
            # 这里用 data:image/png;base64, 前缀包裹资源，前端再剥掉前缀解码。
            return {"success": True, "message": "", "data": {"name": name, "b64": "data:image/png;base64," + data}}

        if action == "logs":
            st = host_state()
            limit = 200
            try:
                limit = max(1, min(2000, int(payload.get("limit") or query.get("limit") or 200)))
            except Exception:
                limit = 200
            return {"success": True, "message": "", "data": {"lines": list(st.log_buffer[-limit:])}}

        if action == "rpc":
            method = str(payload.get("method") or request.method or "GET").upper()
            path = str(payload.get("path") or payload.get("url") or "")
            q = payload.get("query") if isinstance(payload.get("query"), dict) else query
            body = payload.get("body")
            if body is None and "payload" in payload and isinstance(payload["payload"], dict) \
                    and "body" not in payload:
                body = payload.get("payload")
            # 某些前端请求把 query 放在 path 里：plugin/MagicFlow/xxx?a=1
            if "?" in path:
                path, _, qs = path.partition("?")
                from urllib.parse import parse_qsl

                merged = dict(q or {})
                for k, v in parse_qsl(qs, keep_blank_values=True):
                    merged.setdefault(k, v)
                q = merged
            try:
                mf = await asyncio.to_thread(_ensure_runtime, context)
            except Exception as err:
                return _error_response(f"初始化失败: {err}")
            if not host_state().mf_ready:
                return _error_response(
                    f"魔流初始化失败: {host_state().init_error or '未知错误'}"
                )
            result = await asyncio.to_thread(_dispatch_rpc, mf, method, path, q or {}, body)
            return result

        if action == "restart":
            try:
                await asyncio.to_thread(_ensure_runtime, context, True)
            except Exception as err:
                return _error_response(f"重载失败: {err}")
            return {"success": True, "message": "已重新初始化", "data": None}

        # 其它 action 当作路径直接走 rpc，方便调试
        try:
            mf = await asyncio.to_thread(_ensure_runtime, context)
            if not host_state().mf_ready:
                return _error_response(f"魔流初始化失败: {host_state().init_error or '未知错误'}")
            result = await asyncio.to_thread(
                _dispatch_rpc, mf, request.method or "GET", "/" + action, query, payload
            )
            return result
        except Exception as err:
            return _error_response(str(err))


# =====================================================================
# CC 事件载荷 → MP 事件载荷
# =====================================================================
class _AttrPayload(dict):
    """同时支持 dict 取值与属性访问的事件载荷（原版事件处理器按 MP 模型对象写 getattr）。"""

    def __getattr__(self, key: str) -> Any:
        try:
            return self[key]
        except KeyError:
            raise AttributeError(key) from None


def _cc_event_payload_to_mp(mapped: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if mapped == "TransferComplete":
        src = dict(data or {})
        # CC 的 organizer.completed 常见字段：download_hash / hash / path / destination ...
        h = str(
            src.get("download_hash") or src.get("hash") or src.get("info_hash")
            or src.get("torrent_hash") or src.get("ed2k_md4") or ""
        ).lower()
        target = (
            src.get("target_path") or src.get("target") or src.get("destination")
            or src.get("path") or src.get("media_path") or ""
        )
        source_path = (
            src.get("source_path") or src.get("source") or src.get("download_path")
            or src.get("original_path") or ""
        )
        out = {
            "download_hash": h,
            "transferinfo": _AttrPayload(
                success=bool(src.get("success", True)),
                transfer_type=str(src.get("transfer_type") or src.get("organize_action") or ""),
                target_diritem=_AttrPayload(path=str(target or "")),
                target_item=_AttrPayload(path=str(target or "")),
            ),
            "fileitem": _AttrPayload(path=str(source_path or target or "")),
            "mediainfo": _AttrPayload(
                tmdb_id=str(src.get("tmdb_id") or src.get("media_id") or ""),
                title=str(src.get("title") or src.get("item_name") or ""),
                year=str(src.get("year") or ""),
            ),
        }
        return out
    return dict(data or {})
