"""站点后宫数据存储（CineCircuit：使用插件 state 代替 MoviePilot 数据目录文件）。"""
from __future__ import annotations

import time
from typing import Any, Dict, List, Optional

from .log import logger

INDEX_KEY = "site_names"
SITE_PREFIX = "site:"


class DataManager:
    """以插件 state 存储各站点后宫数据。

    每个站点数据单独存一个 key（避免单值超过宿主 256KiB 上限），
    另用 IndexKey 记录已保存的站点名列表。
    """

    def __init__(self, store: Any) -> None:
        self.store = store

    # ------------------------------------------------------------------ 索引
    def _load_index(self) -> List[str]:
        try:
            names = self.store.get(INDEX_KEY, [])
        except Exception:  # noqa: BLE001
            return []
        if not isinstance(names, list):
            return []
        return [str(name) for name in names if str(name or "").strip()]

    def _save_index(self, names: List[str]) -> None:
        try:
            self.store.set(INDEX_KEY, sorted(set(str(n) for n in names)))
        except Exception as err:  # noqa: BLE001
            logger.error(f"保存站点索引失败: {err}")

    # ------------------------------------------------------------------ 读写
    def load_data(self) -> Dict[str, Any]:
        data: Dict[str, Any] = {}
        for name in self._load_index():
            try:
                value = self.store.get(SITE_PREFIX + name, None)
            except Exception as err:  # noqa: BLE001
                logger.error(f"读取站点数据失败[{name}]: {err}")
                continue
            if isinstance(value, dict):
                data[name] = value
        return data

    def save_data(self, data: Dict[str, Any]) -> bool:
        try:
            names = list(data.keys())
            existing = self._load_index()
            for old in existing:
                if old not in names:
                    try:
                        self.store.delete(SITE_PREFIX + old)
                    except Exception:  # noqa: BLE001
                        pass
            for name in names:
                self.store.set(SITE_PREFIX + name, data[name])
            self._save_index(names)
            return True
        except Exception as err:  # noqa: BLE001
            logger.error(f"保存站点数据失败: {err}")
            return False

    def update_site_data(self, site_name: str, site_data: Dict[str, Any]) -> bool:
        record = {"data": site_data, "last_update": int(time.time())}
        try:
            self.store.set(SITE_PREFIX + site_name, record)
        except Exception as err:  # noqa: BLE001
            logger.error(f"保存站点 {site_name} 数据失败（数据可能过大）: {err}")
            return False
        names = self._load_index()
        if site_name not in names:
            names.append(site_name)
            self._save_index(names)
        return True

    def get_site_data(self, site_name: Optional[str] = None) -> Dict[str, Any]:
        if site_name:
            try:
                value = self.store.get(SITE_PREFIX + site_name, {})
            except Exception:  # noqa: BLE001
                return {}
            return value if isinstance(value, dict) else {}
        return self.load_data()

    def get_last_update_time(self) -> int:
        times = []
        for record in self.load_data().values():
            if isinstance(record, dict) and record.get("last_update"):
                try:
                    times.append(int(record["last_update"]))
                except (TypeError, ValueError):
                    pass
        return max(times) if times else 0

    def clear_all_site_data(self) -> bool:
        try:
            for name in self._load_index():
                try:
                    self.store.delete(SITE_PREFIX + name)
                except Exception:  # noqa: BLE001
                    pass
            self._save_index([])
            return True
        except Exception as err:  # noqa: BLE001
            logger.error(f"清空站点数据失败: {err}")
            return False
