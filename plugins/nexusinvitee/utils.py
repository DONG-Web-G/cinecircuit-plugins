"""工具类模块（CineCircuit 移植版）。"""
from __future__ import annotations

import time
from datetime import datetime
from typing import Optional, Any

from .log import logger


class NotificationHelper:
    """通知助手类（保留接口；实际通知由 plugin 上下文发送）。"""

    def __init__(self, plugin: Any) -> None:
        self.plugin = plugin

    def send_notification(
        self,
        title: str,
        text: str,
        notify_switch: bool = True,
        channel: Optional[str] = None,
        image: Optional[str] = None,
        force: bool = False,
    ) -> None:
        if not notify_switch and not force:
            return
        try:
            logger.info(f"发送通知: {title}")
            logger.debug(f"通知内容: {text}")
        except Exception as exc:  # noqa: BLE001
            logger.error(f"发送通知失败: {exc}")


class SiteHelper:
    """站点助手类。"""

    @staticmethod
    def format_timestamp(timestamp: int) -> str:
        if not timestamp:
            return ""
        try:
            return datetime.fromtimestamp(timestamp).strftime("%Y-%m-%d %H:%M:%S")
        except Exception as exc:  # noqa: BLE001
            logger.error(f"格式化时间戳失败: {exc}")
            return str(timestamp)

    @staticmethod
    def is_cache_valid(last_update: int, cache_ttl: int = 21600) -> bool:
        if not last_update:
            return False
        return (int(time.time()) - last_update) < cache_ttl

    @staticmethod
    def format_size(size_bytes: int) -> str:
        try:
            for unit in ["B", "KB", "MB", "GB", "TB"]:
                if size_bytes < 1024.0:
                    return f"{size_bytes:.2f} {unit}"
                size_bytes /= 1024.0
            return f"{size_bytes:.2f} PB"
        except Exception:  # noqa: BLE001
            return "0 B"

    @staticmethod
    def is_nexusphp(site_url: str) -> bool:
        return "php" in str(site_url or "").lower()
