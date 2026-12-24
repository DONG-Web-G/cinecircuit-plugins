"""Bark channel regressions. No external network, account or device is needed."""

import asyncio
import unittest
from types import SimpleNamespace as NS
from unittest.mock import Mock, patch
from urllib.parse import parse_qs

import httpx

from tools.test_plugin_regressions import plugin

bark = plugin("barkmsg")


class BarkTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.channel = bark.BarkMsg()
        self.sent = []
        self.ctx = NS(
            trigger="manual",
            logger=Mock(),
            config={
                "server": "https://bark.invalid/proxy/",
                "enabled": True,
                "apikey": "test-key-a\n test-key-b",
                "msgtypes": [],
            },
        )
        self.response = lambda key: httpx.Response(200, json={"code": 200})
        client = httpx.AsyncClient

        async def serve(request):
            data = {
                k: v[0]
                for k, v in parse_qs(
                    request.content.decode(), keep_blank_values=True
                ).items()
            }
            self.sent.append((request, data))
            return self.response(data["device_key"])

        self.enterContext(
            patch.object(
                bark.httpx,
                "AsyncClient",
                side_effect=lambda **kw: client(
                    transport=httpx.MockTransport(serve), **kw
                ),
            )
        )

    async def deliver(self, **message):
        await self.channel.deliver_notification(message, self.ctx)

    async def test_form_and_protected_fields(self):
        self.ctx.config["params"] = (
            "group=CC+通知&group=ignored&url=https%3A%2F%2Fexample.com%2F%3Fa%3D1%26b%3D2"
            "&device_key=wrong&title=wrong&body=wrong&empty="
        )
        await self.deliver(title="测试 & 1", text="第一行\n第二行")
        self.assertCountEqual(
            [d["device_key"] for _, d in self.sent], ["test-key-a", "test-key-b"]
        )
        for request, data in self.sent:
            self.assertEqual(request.method, "POST")
            self.assertEqual(str(request.url), "https://bark.invalid/proxy/push")
            self.assertEqual(
                request.headers["content-type"], "application/x-www-form-urlencoded"
            )
            self.assertEqual(data["title"], "测试 & 1")
            self.assertEqual(data["body"], "第一行\n第二行")
            self.assertEqual(data["group"], "CC 通知")
            self.assertEqual(data["url"], "https://example.com/?a=1&b=2")
            self.assertNotIn("empty", data)

    async def test_empty_directed_disabled_and_filtered(self):
        await self.deliver()
        await self.deliver(title="", text="")
        await self.deliver(title="定向", channel="telegram")
        await self.deliver(title="私聊", target="user")
        self.ctx.config["enabled"] = False
        await self.deliver(title="关")
        self.ctx.config.update(enabled=True, msgtypes=["Subscribe"])
        await self.deliver(title="过滤", notification_type="download")
        self.assertFalse(self.sent)
        await self.deliver(text="无类型")
        await self.deliver(title="只有标题", type=NS(name="Subscribe"))
        self.assertEqual(len(self.sent), 4)
        self.assertEqual(self.sent[0][1]["title"], "")
        self.assertEqual(self.sent[-1][1]["body"], "")

    async def test_message_types(self):
        for key, types in {
            "Download": ["download", "transfer"],
            "Organize": ["organize", "scrape", "sync"],
            "Subscribe": ["subscribe"],
            "Plugin": ["plugin"],
            "Other": ["system", "unknown"],
            "Manual": ["manual"],
            "SiteMessage": ["site"],
            "MediaServer": ["media_server"],
            "Agent": ["agent"],
        }.items():
            self.ctx.config.update(apikey="test-key-a", msgtypes=[key])
            for kind in types:
                with self.subTest(kind=kind):
                    self.sent.clear()
                    await self.deliver(notification_type=kind, title="通知")
                    self.assertEqual(len(self.sent), 1)

    async def test_explicit_test_only(self):
        self.ctx.config.update(enabled=False, msgtypes=["Other"], run_once=True)
        request = NS(action="test", method="POST")
        result = await self.channel.handle_api(request, self.ctx)
        self.assertTrue(result["success"])
        self.assertEqual(self.sent[0][1]["title"], "Bark消息测试通知")
        self.assertEqual(self.sent[0][1]["body"], "Bark消息通知插件已启用")
        request.method = "GET"
        with self.assertRaisesRegex(ValueError, "POST"):
            await self.channel.handle_api(request, self.ctx)
        request.action = "unknown"
        with self.assertRaises(KeyError):
            await self.channel.handle_api(request, self.ctx)
        self.ctx.trigger = "scheduled"
        self.assertEqual((await self.channel.run(self.ctx))["status"], "skipped")
        self.assertEqual(len(self.sent), 2)

    async def test_bad_configuration(self):
        for server in (
            "",
            "ftp://bad",
            "https://x/?key=secret",
            "https://u:p@host",
            "http://[",
        ):
            self.ctx.config["server"] = server
            self.assertEqual((await self.channel.run(self.ctx))["status"], "failed")
        self.ctx.config.update(server="https://bark.invalid", apikey="   ")
        self.assertEqual((await self.channel.run(self.ctx))["status"], "failed")
        self.assertFalse(self.sent)

    async def test_one_bad_device_isolated_and_redacted(self):
        for error in (
            httpx.Response(200, json={"code": 400, "message": "test-key-a"}),
            httpx.Response(302, headers={"location": "https://other.invalid/"}),
            httpx.Response(503),
            httpx.Response(200, text="test-key-a"),
            httpx.Response(200, json=[]),
            httpx.ReadTimeout("test-key-a"),
            httpx.ConnectError("test-key-a"),
        ):

            def respond(key, error=error):
                if key == "test-key-b":
                    return httpx.Response(200, json={"code": 200})
                if isinstance(error, Exception):
                    raise error
                return error

            self.sent.clear()
            self.response = respond
            with self.assertRaisesRegex(bark.BarkError, "1/2"):
                await self.deliver(title="test")
            self.assertEqual(len(self.sent), 2)
            self.assertNotIn("test-key-", str(self.ctx.logger.mock_calls))

    async def test_many_devices_each_receive_one_request(self):
        keys = [f"fake-{i}" for i in range(25)]
        self.ctx.config["apikey"] = "\n".join(keys)
        await self.deliver(title="一条消息")
        self.assertCountEqual([d["device_key"] for _, d in self.sent], keys)

    async def test_cancellation_propagates(self):
        self.response = Mock(side_effect=asyncio.CancelledError)
        with self.assertRaises(asyncio.CancelledError):
            await self.deliver(title="test")
