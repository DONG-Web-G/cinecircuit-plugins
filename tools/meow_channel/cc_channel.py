"""CineCircuit notification channel adapter for MeoW.

Register MeoW as a *notification channel* so it receives **every** notification
type the CC host broadcasts (download / organize / subscribe / transfer /
scrape / system / plugin / ...), not just the three plugin events the
``event_consumer`` path subscribes to.

This module is imported by ``plugin.py`` at enable time and calls
``register_notification_channel`` / ``unregister_notification_channel`` from
the CC notifications registry. The channel sender independently instantiates
``MeoWMsgSelf`` with the channel instance config, so channel delivery does not
depend on the process-wide plugin singleton state.
"""

from __future__ import annotations

from typing import Any

from app.modules.notifications.registry import (
    NotificationChannelDefinition,
    NotificationFieldDefinition,
)

from . import compat
from .meow_core import MeoWMsgSelf

DEFAULT_SERVER = "https://api.chuckfang.com"

# Map CC notification_type -> MeoW MessageType name (see compat.MessageType).
_CC_TYPE_TO_MEOW: dict[str, str] = {
    "download": "Download",
    "organize": "Organize",
    "scrape": "Organize",
    "subscribe": "Subscribe",
    "transfer": "Download",
    "sync": "Organize",
    "system": "Other",
    "plugin": "Plugin",
    "site": "SiteMessage",
    "media_server": "MediaServer",
    "manual": "Manual",
    "agent": "Agent",
}


def _meow_type(notification_type: str) -> str:
    key = str(notification_type or "").strip().lower()
    return _CC_TYPE_TO_MEOW.get(key, "Other")


class MeowChannelSender:
    """Turn a CC ``NotificationMessage`` into a MeoW notice and deliver it."""

    def __init__(self, config: dict[str, Any]) -> None:
        self.config = dict(config or {})
        self._core = MeoWMsgSelf()
        # The channel instance owns its own server/nickname; msgtypes is left
        # empty so CC's own notification_types filter is the single source of
        # truth for which categories reach MeoW.
        self.config.setdefault("msgtypes", [])
        self.config.setdefault("render_mode", "rich")
        self._core.init_plugin(self.config)

    async def send(self, message: Any, *, target: str = "") -> None:
        core = self._core
        if not core.get_state():
            raise RuntimeError("MeoW 未就绪，请检查服务器地址和昵称")
        image = str(getattr(message, "image_url", "") or "").strip()
        data: dict[str, Any] = {
            "title": str(getattr(message, "title", "") or "")[:256],
            "text": str(getattr(message, "text", "") or "")[:8000],
            "rich_message": "",
            "rich_message_format": "html",
            "poster": image,
            "image": image,
            "link": str(getattr(message, "detail_url", "") or "").strip(),
            "type": _meow_type(getattr(message, "notification_type", "")),
        }
        # Fall back to plain_text() when text is empty (title-only notices).
        if not data["text"]:
            try:
                data["text"] = str(message.plain_text() or "")[:8000]
            except Exception:
                pass
        event = compat.Event(compat.EventType.NoticeMessage, data)
        result = core.send(event)
        if not getattr(result, "success", False):
            raise RuntimeError(
                str(getattr(result, "message", "") or "") or "MeoW 发送失败"
            )


def _normalize_meow(item: dict[str, Any], validate: bool) -> None:
    for field in ("server", "nickname"):
        item[field] = str(item.get(field) or "").strip()
    if not item.get("server"):
        item["server"] = DEFAULT_SERVER
    if validate and item.get("enabled") and not item.get("nickname"):
        raise ValueError("MeoW 启用前请填写昵称")


def _sender_factory(config: dict[str, Any], service: Any, transport: Any) -> MeowChannelSender:
    return MeowChannelSender(config)


CHANNEL = NotificationChannelDefinition(
    key="meow",
    label="MeoW 消息通知",
    icon="mdi-cellphone-message",
    tone="purple",
    order=50,
    fields=(
        NotificationFieldDefinition(
            "server",
            "MeoW 服务器地址",
            icon="mdi-server-network",
            input_type="url",
            default=DEFAULT_SERVER,
            placeholder="https://api.chuckfang.com",
        ),
        NotificationFieldDefinition(
            "nickname",
            "MeoW 昵称",
            icon="mdi-account-outline",
            required_when_enabled=True,
            placeholder="填写 MeoW App 绑定昵称",
        ),
    ),
    sender_factory=_sender_factory,
    normalize=_normalize_meow,
)
