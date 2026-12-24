"""CineCircuit notification channel adapted from jxxghp/BarkMsg 1.4."""

from __future__ import annotations

import asyncio
import json
from collections.abc import Mapping
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit

import httpx
from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
    PluginManifest,
)

_MANIFEST = PluginManifest.from_dict(
    json.loads(Path(__file__).with_name("manifest.json").read_text(encoding="utf-8"))
)
_TYPES = {
    "download": "Download",
    "transfer": "Download",
    "organize": "Organize",
    "sync": "Organize",
    "scrape": "Organize",
    "subscribe": "Subscribe",
    "site": "SiteMessage",
    "sitemessage": "SiteMessage",
    "media_server": "MediaServer",
    "mediaserver": "MediaServer",
    "manual": "Manual",
    "plugin": "Plugin",
    "agent": "Agent",
    "system": "Other",
}
_TEST_TITLE = "Bark消息测试通知"
_TEST_BODY = "Bark消息通知插件已启用"


class BarkError(RuntimeError):
    """Only safe, locally generated details may be shown in the CC log or UI."""


def _endpoint(server: str) -> str:
    server = server.strip().rstrip("/")
    try:
        parts = urlsplit(server)
        if (
            parts.scheme in ("http", "https")
            and parts.hostname
            and parts.username is None
            and parts.port != 0
            and not any(c in server for c in "?#\\")
            and not any(c.isspace() for c in server)
        ):
            return server + "/push"
    except ValueError:
        pass
    raise BarkError("请填写有效的 HTTP(S) 服务器地址")


def _selected_types(value: Any) -> list[str]:
    """Normalize ``msgtypes`` to a list of option values.

    CC normally stores it as a list of strings, but older or hand-edited configs
    may hold a single string; treating a string as an iterable would turn the
    membership test into a substring match, so wrap it explicitly.
    """
    if isinstance(value, str):
        value = [value]
    if not isinstance(value, (list, tuple, set, frozenset)):
        return []
    return [str(item).strip() for item in value if str(item).strip()]


def _accept(message: Mapping[str, Any], config: Mapping[str, Any]) -> bool:
    # ``channel``/``target`` are not produced by CC's envelope (kept from the
    # MoviePilot port as a guard against accidentally forwarding targeted
    # messages that another channel already owns).
    if not config.get("enabled") or message.get("channel") or message.get("target"):
        return False
    kind = message.get("notification_type") or message.get("type")
    name = str(getattr(kind, "name", kind) or "").strip().casefold()
    selected = _selected_types(config.get("msgtypes"))
    return not name or not selected or _TYPES.get(name, "Other") in selected


async def _post(client: httpx.AsyncClient, url: str, data: dict[str, str]) -> str:
    try:
        response = await client.post(url, data=data)
        if response.status_code != 200:
            return f"HTTP {response.status_code}"
        result = response.json()
    except httpx.TimeoutException:
        return "请求超时"
    except (httpx.HTTPError, httpx.InvalidURL):
        return "网络请求失败"
    except ValueError:
        return "响应格式无效"
    if not isinstance(result, dict) or type(result.get("code")) is not int:
        return "响应格式无效"
    return "" if result["code"] == 200 else f"Bark 错误码 {result['code']}"


async def _send(context: PluginContext, title: str, body: str) -> int:
    config = context.config
    server, apikey, params = (
        config.get(k) or "" for k in ("server", "apikey", "params")
    )
    if not all(isinstance(value, str) for value in (server, apikey, params)):
        raise BarkError("服务器、密钥和附加参数必须是文本")
    keys = list(dict.fromkeys(apikey.split()))
    if not keys:
        raise BarkError("请填写 Bark 密钥")
    url = _endpoint(server)
    data = {k: v[0] for k, v in parse_qs(params).items()}
    data.update(title=title, body=body)

    # Workers consume the same iterator on one event loop. Keep task count bounded
    # and finish before CC cancels channel delivery at 15 seconds.
    pending = enumerate(keys, 1)

    async def worker(client: httpx.AsyncClient) -> int:
        successes = 0
        for index, key in pending:
            error = await _post(client, url, {**data, "device_key": key})
            if error:
                context.logger.warning("Bark 第 %d 个设备发送失败：%s", index, error)
            else:
                successes += 1
        return successes

    try:
        async with (
            asyncio.timeout(13),
            httpx.AsyncClient(timeout=5, follow_redirects=False) as client,
        ):
            counts = await asyncio.gather(
                *(worker(client) for _ in range(min(len(keys), 8)))
            )
    except TimeoutError:
        raise BarkError("Bark 投递超时，部分设备可能已收到消息") from None
    except (httpx.HTTPError, httpx.InvalidURL, ValueError, OSError):
        raise BarkError("Bark 请求失败，请查看插件日志") from None
    count = sum(counts)
    if count != len(keys):
        raise BarkError(f"Bark 消息发送失败，成功 {count}/{len(keys)}，请查看插件日志")
    context.logger.info("Bark消息发送成功，共 %d 个设备", count)
    return count


class BarkMsg(PluginBase):
    manifest = _MANIFEST

    async def deliver_notification(
        self, message: Mapping[str, Any], context: PluginContext
    ) -> None:
        if not message or not _accept(message, context.config):
            return
        title, body = message.get("title") or "", message.get("text") or ""
        if not title and not body:
            context.logger.warning("标题和内容不能同时为空")
            return
        try:
            await _send(context, title, body)
        except BarkError as error:
            context.logger.warning("%s", error)
            raise

    async def run(self, context: PluginContext) -> dict[str, Any]:
        if context.trigger != "manual":
            return {"status": "skipped", "reason": "仅手动测试"}
        try:
            count = await _send(context, _TEST_TITLE, _TEST_BODY)
        except BarkError as error:
            return {"status": "failed", "reason": str(error)}
        return {
            "status": "completed",
            "message": f"Bark 测试通知已发送至 {count} 个设备",
        }

    async def handle_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().casefold()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        if action != "test":
            # CC maps KeyError to 404, distinguishing unknown actions from
            # malformed calls to a known action.
            raise KeyError("未知的 Bark 操作")
        if method != "POST":
            raise ValueError("测试操作仅支持 POST 请求")
        result = await self.run(context)
        return {
            "success": result["status"] == "completed",
            "message": result.get("message") or result.get("reason") or "",
        }
