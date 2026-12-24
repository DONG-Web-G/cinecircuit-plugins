"""CC v2 contract and filesystem regressions. All media and credentials are synthetic."""

import asyncio
import base64
import io
import json
import os
import tempfile
import unittest
import zipfile
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

from tools.test_plugin_regressions import Request, plugin

SRT = "1\n00:00:01,000 --> 00:00:02,000\n這是繁體字幕\n".encode()


class SubtitleTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.video = self.folder / "海拉鲁.S01E03.mkv"
        self.video.touch()
        self.row = dict(
            title="海拉鲁", year="2026", media_type="tv", path=str(self.video)
        )
        self.context = NS(
            config={"traditional_to_simplified": True, "assrt_api_key": "test-secret"},
            trigger="manual",
            logger=Mock(),
            media=NS(),
            media_files=NS(
                recorded_catalog=AsyncMock(
                    return_value={"items": [self.row], "total": 1}
                )
            ),
        )
        self.module = plugin("subtitlemanualupload")
        with patch.dict(os.environ, CC_HYRULE_DATA_DIR=str(self.folder / "data")):
            self.runtime = self.module.runtime()
        import sys

        host = sys.modules[
            self.runtime.__class__.__module__.rsplit(".", 1)[0] + ".host"
        ]
        self.enterContext(patch.object(host, "DATA_ROOT", self.folder / "data"))
        self.addCleanup(self.runtime.stop)

    async def call(self, action, *, query=None, payload=None, ok=True):
        result = await self.module.Plugin().handle_api(
            Request(
                action=action,
                method="GET" if payload is None else "POST",
                query=query or {},
                payload=payload or {},
            ),
            self.context,
        )
        self.assertEqual(
            result["success"], ok, (action, result, self.context.logger.mock_calls)
        )
        return result["data"] if ok else result["message"]

    async def target(self):
        data = await self.call("search", query={"keyword": "海拉鲁"})
        self.assertEqual(data["total"], 1)
        result = await self.call(
            "targets",
            query={
                "media_type": "tv",
                "title": "海拉鲁",
                "year": "2026",
                "season": "all",
            },
        )
        item = result["targets"][0]
        self.assertEqual((item["season"], item["episode"]), (1, 3))
        return item["id"]

    async def prepare(self, target, content=SRT, name="E03.cht.srt"):
        preview = await self.call(
            "prepare_upload",
            payload={
                "target_ids": json.dumps([target]),
                "files": [
                    {"name": name, "content": base64.b64encode(content).decode()}
                ],
            },
        )
        self.assertEqual(preview["items"][0]["target_id"], target)
        return {
            "session_id": preview["session_id"],
            "items": [dict(preview["items"][0], language_suffix="chi.default")],
        }

    async def test_real_session_and_backup(self):
        target = await self.target()
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as archive:
            archive.writestr("Season/E03.cht.srt", SRT)
        other = self.video.with_suffix(".eng.forced.srt")
        other.write_bytes(SRT)
        sibling = self.video.with_suffix(".eng.srt")
        sibling.write_bytes(b"original")
        payload = await self.prepare(target, buf.getvalue(), "season.zip")
        result = await self.call("apply_upload", payload=payload)
        self.assertEqual(result["count"], 1)
        dest = self.video.with_suffix(".chi.default.srt")
        self.assertIn("这是繁体字幕", dest.read_text())
        await self.call("apply_upload", payload=payload, ok=False)
        # A worker restart restores the local media cache and persisted preview.
        payload = await self.prepare(target, SRT.replace("繁體".encode(), b"CC"))
        self.runtime.stop()
        await self.call("apply_upload", payload=payload)
        self.assertIn("CC", dest.read_text())
        select = {"target_id": target, "subtitle_name": dest.name}
        await self.call("restore_subtitle_backup", payload=select)
        self.assertIn("这是繁体字幕", dest.read_text())
        await self.call(
            "delete_subtitle",
            payload={**select, "locked_target_ids": [target]},
            ok=False,
        )
        await self.call(
            "delete_subtitle",
            payload={**select, "subtitle_name": self.video.name},
            ok=False,
        )
        self.assertTrue(dest.exists())
        await self.call("delete_subtitle", payload=select)
        self.assertFalse(dest.exists())
        self.assertEqual(other.read_bytes(), SRT)
        self.assertEqual(sibling.read_bytes(), b"original")
        self.assertTrue(self.video.exists())

    async def test_config_routes_and_automation(self):
        model = (await self.call("config"))["model"]
        self.assertTrue(model["assrt_api_key_configured"])
        self.assertNotIn("test-secret", json.dumps(model))
        self.assertTrue(
            (await self.call("status"))["online_search"]["assrt_api_configured"]
        )
        self.assertEqual(len(self.runtime.engine.routes), 25)
        for action in ("online_status", "auto_transfer_queue", "match_history"):
            await self.call(action)
        await self.call("status", payload={}, ok=False)
        await self.call("apply_upload", ok=False)
        target = await self.target()
        data = await self.call(
            "automation",
            payload={"action": "online_match", "args": {"target_ids": [target]}},
        )
        self.assertTrue(data["dry_run"])
        await self.call(
            "automation",
            payload={"action": "online_match", "args": {"confirm_write": "false"}},
            ok=False,
        )
        self.assertFalse(list(self.folder.glob("*.srt")))

    async def test_file_boundaries(self):
        target = await self.target()
        payload = await self.prepare(target)
        await self.call(
            "apply_upload", payload={**payload, "session_id": "../data"}, ok=False
        )
        payload["items"][0]["ext"] = ".exe"
        await self.call("apply_upload", payload=payload, ok=False)
        payload["items"][0]["ext"] = ".srt"
        dest = self.video.with_suffix(".chi.default.srt")
        dest.symlink_to(self.video)
        await self.call("apply_upload", payload=payload, ok=False)
        self.assertEqual(self.video.read_bytes(), b"")
        self.assertTrue(dest.is_symlink())

    async def test_event_and_pagination(self):
        second = self.folder / "海拉鲁.S01E04.strm"
        second.write_text("https://example.invalid/unused")
        rows = [self.row, dict(self.row, path=str(second))]
        catalog = self.context.media_files.recorded_catalog
        catalog.side_effect = lambda **kw: {"items": [rows[kw["offset"]]], "total": 2}
        data = await self.call(
            "automation", payload={"action": "refresh_index", "args": {"sync": True}}
        )
        self.assertEqual(data["entry_count"], 2)
        self.assertEqual([i.kwargs["offset"] for i in catalog.await_args_list], [0, 1])
        event = NS(
            type="organizer.completed",
            data={"items": [self.row, self.row, {"path": "relative.mkv"}]},
        )
        engine = self.runtime.engine
        result = await self.module.Plugin().on_event(event, self.context)
        self.assertEqual(result, {"indexed": 1, "queued": 0, "skipped": 0})
        self.assertIs(self.runtime.engine, engine)
        await self.module.Plugin().on_lifecycle("disable", self.context)
        self.assertIsNone(self.runtime.engine)

    async def test_upload_chunks(self):
        target = await self.target()
        first = await self.call(
            "upload_chunk",
            payload={"offset": 0, "content": base64.b64encode(SRT[:10]).decode()},
        )
        part = {
            "upload": first["upload"],
            "offset": 10,
            "content": base64.b64encode(SRT[10:]).decode(),
        }
        await self.call("upload_chunk", payload={**part, "offset": 11}, ok=False)
        await self.call("upload_chunk", payload=part)
        body = {
            "target_ids": json.dumps([target]),
            "files": [{"name": "E03.srt", "upload": first["upload"], "size": len(SRT)}],
        }
        preview = await self.call("prepare_upload", payload=body)
        self.assertEqual(preview["items"][0]["target_id"], target)
        await self.call("prepare_upload", payload=body, ok=False)

    async def test_relative_event_resolves_only_unambiguous_media(self):
        event = NS(
            type="organizer.completed",
            data={"items": [{"relative_media_path": self.video.name}]},
        )
        instance = self.module.Plugin()
        self.assertEqual((await instance.on_event(event, self.context))["indexed"], 1)
        duplicate = dict(self.row, path=str(self.folder / "other" / self.video.name))
        self.context.media_files.recorded_catalog.return_value = {
            "items": [self.row, duplicate],
            "total": 2,
        }
        engine = self.runtime.engine
        result = await asyncio.to_thread(
            lambda: list(engine.gateways.event_rows(event.data["items"]))
        )
        self.assertFalse(result)

    async def test_emby_connection_and_tracks(self):
        import sys

        module = sys.modules[
            self.runtime.__class__.__module__.rsplit(".", 1)[0]
            + ".integrations.emby_refresh"
        ]
        server = {
            "provider": "emby",
            "name": "Test",
            "config": {
                "api_key": "test-token",
                "base_url": "https://emby.invalid/emby",
            },
        }
        service = Mock()
        service.return_value.get_media_servers.return_value = {
            "items": [server, dict(server, enabled=False)]
        }
        response = Mock(status_code=200)
        response.json.return_value = [
            {"Key": "ScanExternalTrackTask", "State": "Idle", "Id": "xyz"}
        ]
        with (
            patch.dict(
                sys.modules, {"app.modules.config.service": NS(ConfigService=service)}
            ),
            patch.object(module.httpx, "request", return_value=response) as client,
        ):
            self.assertTrue(
                module.EmbyRefreshService(Mock()).refresh_for_videos([self.row])
            )
            self.assertEqual(client.call_count, 2)
            self.assertEqual(
                client.call_args.args,
                ("POST", "https://emby.invalid/emby/ScheduledTasks/Running/xyz"),
            )
            self.assertEqual(
                client.call_args.kwargs["headers"]["X-Emby-Token"], "test-token"
            )
            self.assertNotIn("api_key", client.call_args.kwargs["params"])

    async def test_api_deferred_status_and_stale_cursor(self):
        self.context.owner_user_id = 1
        target = await self.target()
        self.context.media_files.recorded_catalog.return_value = {
            "items": [self.row],
            "total": 10,
        }
        error = await self.call(
            "automation",
            payload={
                "_cc_defer": True,
                "action": "refresh_index",
                "args": {"sync": True},
            },
            ok=False,
        )
        self.assertIn("分页未前进", error)
        self.assertEqual(await self.target(), target)
        await self.call("operation_result", payload={"operation": "missing"}, ok=False)
        for key in ("confirm_submit", "confirm_fix", "allow_risky_offset"):
            await self.call(
                "automation",
                payload={"action": "timeline_fix", "args": {key: "false"}},
                ok=False,
            )
