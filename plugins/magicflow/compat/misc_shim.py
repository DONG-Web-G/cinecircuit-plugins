# -*- coding: utf-8 -*-
"""零散兼容实现：FileCache / plugin_declarative_base / 序列化 / CronTrigger / 插件 API 注册。"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import pickle
import threading
import time
from pathlib import Path
from typing import Any, Dict, Optional

from . import cron as _cron
from .rt import host_state


class FileCache:
    """MP ``FileCache`` 同构（内存 + 文件冷层；非 Redis，供插件缓存/Dtier 使用）。"""

    def __init__(self, base: Any = None, ttl: int = 0, **kwargs: Any) -> None:
        del kwargs
        self.ttl = int(ttl or 0)
        if base is None:
            base = host_state().ensure_dirs() / "cache"
        self.base = Path(str(base))
        self._mem: Dict[str, Any] = {}
        self._lock = threading.RLock()
        try:
            self.base.mkdir(parents=True, exist_ok=True)
        except Exception:
            pass

    # ---- 后端探测（让 MpHotStore 判定为“无 Redis”，自然退化为文件/JSON） ----
    def is_redis(self) -> bool:
        return False

    @property
    def redis_helper(self) -> None:
        return None

    def _path(self, key: str, region: str = "default") -> Path:
        digest = hashlib.sha1(f"{region}:{key}".encode("utf-8")).hexdigest()
        return self.base / digest

    @staticmethod
    def _region(region: Any) -> str:
        if region is None:
            return "default"
        return str(getattr(region, "value", region) or "default")

    def get(self, key: str, region: Any = "default", default: Any = None, **kwargs: Any) -> Any:
        del kwargs
        reg = self._region(region)
        cache_key = f"{reg}:{key}"
        now = time.time()
        with self._lock:
            if cache_key in self._mem:
                entry = self._mem[cache_key]
                if isinstance(entry, dict) and "ts" in entry and "v" in entry:
                    eff_ttl = float(entry.get("ttl") or 0) or float(self.ttl or 0)
                    ts = float(entry.get("ts") or 0)
                    if eff_ttl > 0 and now > ts + eff_ttl:
                        self._mem.pop(cache_key, None)
                        try:
                            self._path(key, reg).unlink(missing_ok=True)
                        except Exception:
                            pass
                        return default
                    return entry["v"]
                return entry
        p = self._path(key, reg)
        try:
            if p.is_file():
                raw = p.read_bytes()
                ts = 0.0
                entry_ttl = 0.0
                try:
                    env = pickle.loads(raw)
                    if isinstance(env, dict) and "v" in env:
                        value = env.get("v")
                        ts = float(env.get("ts") or 0)
                        entry_ttl = float(env.get("ttl") or 0)
                    else:
                        value = env
                except Exception:
                    value = raw
                eff_ttl = entry_ttl or float(self.ttl or 0)
                if eff_ttl > 0 and ts > 0 and now > ts + eff_ttl:
                    try:
                        p.unlink(missing_ok=True)
                    except Exception:
                        pass
                    return default
                with self._lock:
                    self._mem[cache_key] = {"ts": ts or now, "ttl": entry_ttl, "v": value}
                return value
        except Exception:
            pass
        return default

    def set(self, key: str, value: Any, region: Any = "default", ttl: Any = None, **kwargs: Any) -> None:
        del kwargs
        reg = self._region(region)
        cache_key = f"{reg}:{key}"
        try:
            eff_ttl = float(ttl) if ttl is not None else float(self.ttl or 0)
        except (TypeError, ValueError):
            eff_ttl = float(self.ttl or 0)
        entry = {"ts": time.time(), "ttl": eff_ttl, "v": value}
        with self._lock:
            self._mem[cache_key] = entry
        try:
            p = self._path(key, reg)
            p.parent.mkdir(parents=True, exist_ok=True)
            tmp = p.with_suffix(".tmp")
            tmp.write_bytes(pickle.dumps(entry))
            os.replace(tmp, p)
        except Exception:
            pass

    def delete(self, key: str, region: Any = "default", **kwargs: Any) -> None:
        del kwargs
        cache_key = f"{self._region(region)}:{key}"
        with self._lock:
            self._mem.pop(cache_key, None)
        try:
            self._path(key, self._region(region)).unlink(missing_ok=True)
        except Exception:
            pass

    def clear(self, region: Any = None) -> None:
        with self._lock:
            if region is None:
                self._mem.clear()
            else:
                prefix = f"{self._region(region)}:"
                for k in list(self._mem):
                    if k.startswith(prefix):
                        self._mem.pop(k, None)

    def exists(self, key: str, region: Any = "default") -> bool:
        return self.get(key, region=region, default=None) is not None

    def keys(self, region: Any = "default") -> list:
        prefix = f"{self._region(region)}:"
        with self._lock:
            return [k[len(prefix):] for k in self._mem if k.startswith(prefix)]

    def stats(self, *args: Any, **kwargs: Any) -> Dict[str, Any]:
        return {"backend": "file", "size": len(self._mem)}


def plugin_declarative_base():
    """返回全新的 SQLAlchemy DeclarativeBase 子类（独立 MetaData）。"""
    from sqlalchemy.orm import DeclarativeBase

    class _MFPluginBase(DeclarativeBase):
        pass

    return _MFPluginBase


def serialize(value: Any) -> Any:
    try:
        if isinstance(value, (str, bytes, int, float, bool)) or value is None:
            return value
        return json.dumps(value, ensure_ascii=False, default=str)
    except Exception:
        try:
            return pickle.dumps(value)
        except Exception:
            return str(value)


def deserialize(value: Any) -> Any:
    if isinstance(value, (bytes, bytearray)):
        try:
            return json.loads(bytes(value).decode("utf-8"))
        except Exception:
            try:
                return pickle.loads(bytes(value))
            except Exception:
                return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except Exception:
            return value
    return value


# ------------------------------------------------------------------ CronTrigger（apscheduler 兼容）
class CronTrigger:
    def __init__(self, expression: str = "") -> None:
        self.expression = str(expression or "").strip()
        if self.expression and not _cron.validate_crontab(self.expression):
            raise ValueError(f"无效的 cron 表达式: {self.expression}")

    @classmethod
    def from_crontab(cls, expr: str) -> "CronTrigger":
        fields = str(expr or "").split()
        if len(fields) != 5 or not _cron.validate_crontab(expr):
            raise ValueError(f"Invalid crontab expression: {expr!r}")
        return cls(" ".join(fields))

    def next_fire(self, after: Any = None) -> Any:
        return _cron.next_fire(self.expression, after)

    def __str__(self) -> str:
        return f"cron[{self.expression}]"


# ------------------------------------------------------------------ 插件动态 API 注册（占位）
def register_plugin_api(plugin_id: str = "", **kwargs: Any) -> None:
    del kwargs
    try:
        from .rt import LOGGER

        LOGGER.debug(f"register_plugin_api({plugin_id}): 由 CineCircuit 插件桥接分发，无需动态注册")
    except Exception:
        pass
