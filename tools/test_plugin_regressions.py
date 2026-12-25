"""Offline regressions for CC plugins. Run with python -m unittest tools.test_plugin_regressions."""

import asyncio
import importlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import ModuleType
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).resolve().parents[1]


class Manifest(NS):
    @classmethod
    def from_dict(cls, raw):
        return cls(**{**raw, "jobs": [NS(**job) for job in raw.get("jobs", [])]})

    def configuration_fields(self):
        return [NS(**{"required": False, **field}) for field in self.config_schema.get("fields", [])]


class Request(NS):
    def __init__(self, **kwargs):
        super().__init__(**{"payload": {}, "query": {}, "headers": {}, "content": b"", **kwargs})


class Response(NS):
    def __init__(self, body, status_code=200, **kwargs):
        super().__init__(body=body, status_code=status_code, **kwargs)


def host_modules():
    contracts = NS(
        PluginBase=object,
        PluginContext=NS,
        PluginEvent=NS,
        PluginManifest=Manifest,
        PluginApiRequest=Request,
        PluginHttpResponse=Response,
        PluginJobSpec=NS,
    )
    return {
        "app.modules.plugins.contracts": contracts,
        "app.modules.plugins.runtime_services": NS(http_client=Mock(), split_series_title=Mock()),
    }


def plugin(name):
    with patch.dict(sys.modules, host_modules()):
        return importlib.import_module(f"plugins.{name}.plugin")


class PluginRegression(unittest.IsolatedAsyncioTestCase):
    def test_entrypoints(self):
        for entry in json.loads((ROOT / "plugins.json").read_text())["plugins"]:
            manifest = entry["manifest"]
            name = manifest["id"]
            if name == "embyusermanager":
                continue
            with self.subTest(plugin=name):
                cls = getattr(plugin(name), manifest["entrypoint"].split(":")[1])
                self.assertEqual(cls.manifest.id, name)
                self.assertEqual(cls.manifest.version, manifest["version"])

    async def test_disabled_cleanup_and_incomplete_file_list(self):
        q = plugin("qb-upload-cleanup")
        instance = q.QbUploadCleanupPlugin()
        context = NS(config={"enabled": False})
        self.assertEqual((await instance.run(context))["reason"], "disabled")
        result = await instance.handle_api(Request(action="cleanup", method="POST"), context)
        self.assertFalse(result["success"])
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "present").touch()
            for files in (None, [], ["missing", "present"], ["../outside"], ["/absolute"]):
                self.assertFalse(q._missing_files(folder, files, None))
            self.assertTrue(q._missing_files(folder, ["missing"], [folder]))
            self.assertFalse(q._missing_files(str(root / "offline"), ["file"], None))
            with patch.object(q.os, "lstat", side_effect=PermissionError):
                self.assertFalse(q._missing_files(folder, ["missing"], None))
            sdk = NS(inspect=AsyncMock(return_value={"files": [{"name": "missing"}, {}]}))
            self.assertIsNone(await q._inspect_files(sdk, "qb", {}))

    def test_disk_guard_separates_disks_and_shares_target(self):
        module = plugin("seedcleaner")
        gb = module.GIB
        engine = module.CleanEngine(
            {
                "disk_guard": {
                    "enabled": True,
                    "free_space_threshold_gb": 5,
                    "target_free_space_gb": 10,
                }
            }
        )

        def task(name, path, age):
            return engine.normalize_torrent(
                {
                    "hash": name,
                    "name": name,
                    "progress": 1,
                    "size": 10 * gb,
                    "save_path": path,
                    "seeding_time": age,
                    "tags": "已整理",
                },
                name,
            )

        spaces = {"/low": (1, gb, 100 * gb), "/full": (2, 80 * gb, 100 * gb)}
        plan = engine.plan(
            {
                "a": {
                    "disk_spaces": spaces,
                    "torrents": [
                        task("a", "/full", 50),
                        task("a", "/unknown", 40),
                        task("a", "/low", 10),
                    ],
                },
                "b": {"disk_spaces": spaces, "torrents": [task("b", "/low", 30)]},
            }
        )
        self.assertEqual([c.hash for c in plan.candidates], ["b"])

    async def test_replaced_task_cannot_delete_files(self):
        cleaner = plugin("seedcleaner").SeedCleanerPlugin()
        inspect = AsyncMock(return_value={"added_on": 22, "hash": "a"})
        context = NS(sdk=Mock(), downloads=NS(delete=AsyncMock()))
        context.sdk.require.return_value = NS(inspect=inspect)
        instances = {"qb": {"id": "qb", "added_on": {"a": 11}}}
        with self.assertRaises(ValueError):
            await cleaner._delete_one(context, instances, "qb", "a", True)
        context.downloads.delete.assert_not_awaited()
        inspect.return_value["added_on"] = 11
        self.assertTrue(await cleaner._delete_one(context, instances, "qb", "a", True))
        context.downloads.delete.assert_awaited_once_with("qb", "a", delete_files=True)

    def test_move_paths_and_preview(self):
        move = plugin("seed-upload-after-seed")
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            seed, upload = root / "seed", root / "upload"
            seed.mkdir()
            upload.mkdir()
            source = seed / "show" / "one.mkv"
            source.parent.mkdir()
            source.write_text("test")
            unrelated = root / "other.mkv"
            unrelated.touch()

            def run(path, preview=False):
                return move._move_task_files(str(path), str(seed), str(upload), dry_run=preview)[0]

            self.assertFalse(run(unrelated))
            self.assertFalse(run(seed))
            (seed / "link").symlink_to(root)
            self.assertFalse(run(seed / "link" / "other.mkv"))
            (upload / "show").symlink_to(root)
            self.assertFalse(run(source))
            (upload / "show").unlink()
            self.assertTrue(run(source, True))
            self.assertTrue(source.exists())
            self.assertTrue(run(source))
            self.assertFalse(source.exists())
            self.assertEqual((upload / "show" / "one.mkv").read_text(), "test")

    async def test_partial_inventory_preserves_state(self):
        move = plugin("seed-upload-after-seed")
        inventory = AsyncMock(
            side_effect=[
                {"items": [{"hash": "a"}], "total": 2},
                {"items": [], "total": 2},
            ]
        )
        context = NS(sdk=Mock())
        context.sdk.require.return_value = NS(inventory=inventory)
        with self.assertRaises(ValueError):
            await move._list_downloader_tasks(context, "qb")

    async def test_preview_cannot_be_overridden_by_request(self):
        move = plugin("seed-upload-after-seed")
        with (
            patch.object(move, "_restore_config_if_empty", return_value={"dry_run": True}),
            patch.object(move, "_load_processed", return_value={}),
            patch.object(move, "_cleanup_and_mark", return_value=({}, {})) as cleanup,
        ):
            await move.SeedUploadAfterSeedPlugin().handle_api(
                Request(action="cleanup_history", method="POST", payload={"dry_run": False}),
                NS(config={}),
            )
        self.assertTrue(cleanup.call_args.kwargs["dry_run"])

    async def test_refresh_recovery(self):
        mod = plugin("media-server-refresh")
        store = {mod.PENDING_KEY: ["/one", "/two"]}
        context = NS(
            config={"mediaservers": ["a", "name"]},
            logger=Mock(),
            jobs=Mock(),
            state=Mock(),
            media_servers=NS(configurations=AsyncMock(), refresh=AsyncMock()),
        )
        context.state.scoped.return_value = NS(get=store.get, set=store.__setitem__)
        servers = context.media_servers
        instance = mod.MediaServerRefreshPlugin()
        servers.configurations.side_effect = asyncio.CancelledError
        with self.assertRaises(asyncio.CancelledError):
            await instance._drain(context)
        self.assertEqual(store[mod.PENDING_KEY], ["/one", "/two"])
        servers.configurations.side_effect = RuntimeError("offline")
        self.assertEqual((await instance._drain(context))["retried_paths"], 2)
        servers.configurations.side_effect = None
        servers.configurations.return_value = {"items": [{"id": "a", "name": "name"}]}
        servers.refresh.side_effect = [False, True, True]
        await instance._drain(context)
        self.assertEqual(store[mod.PENDING_KEY], ["/one"])
        await instance._drain(context)
        self.assertEqual(store[mod.PENDING_KEY], [])
        self.assertEqual(servers.refresh.await_count, 3)

    def test_free_expiry_and_merge(self):
        from plugins.magicflow.collect_rows import (
            SiteCandidateTorrent,
            free_time_ok,
            merge_free_candidates,
        )

        def row(name, **kwargs):
            return SiteCandidateTorrent(name, name, 1024, **kwargs)

        rows = [row("a"), row("b")]
        extras = [row("a", free_remaining_sec=0), row("b", free_remaining_sec=5000), row("c")]
        self.assertEqual(merge_free_candidates(rows, extras), (1, 2))
        self.assertEqual([free_time_ok(r)[0] for r in rows], [False, True, True])
        rows[1].free_until = "2001-01-01 00:00:00"
        self.assertFalse(free_time_ok(rows[1])[0])
        self.assertEqual(merge_free_candidates(rows, []), (0, 0))

    def test_probe_replacement(self):
        prefix = "plugins.subscribeassistantenhanced.sae"
        package = ModuleType(prefix)
        package.__path__ = [str(ROOT / "plugins/subscribeassistantenhanced/sae")]
        with patch.dict(
            sys.modules,
            {
                prefix: package,
                "app.sdk.logging": NS(logger=Mock()),
                "app.sdk.media": NS(MetaInfo=Mock()),
                "app.schemas.types": NS(MediaType=Mock(), MediaSource=Mock()),
            },
        ):
            module = importlib.import_module(prefix + ".pause.probe")
        probe = module.PausedProbeCoordinator(
            NS(),
            Mock(),
            Mock(),
            Mock(),
            Mock(),
            Mock(),
            timer_factory=lambda delay, fn: NS(start=Mock(), cancel=Mock(), fire=fn),
        )
        sub = NS(id=1, name="one", season=1)
        probe._schedule(sub, "a", 100)
        old = probe._timers["1"]
        probe._schedule(sub, "b", 110)
        new = probe._timers["1"]
        old.fire()
        self.assertIs(probe._timers["1"], new)
        probe.stop()
        new.fire()
        probe._subscribe_oper.get.assert_not_called()
        probe._pause_manager.clear_probe_schedule.assert_not_called()

    def test_scan_single_file(self):
        scan = plugin("media-library-scraper")._scan_target
        with tempfile.TemporaryDirectory() as folder:
            film = Path(folder) / "one.MKV"
            film.touch()
            self.assertEqual(scan(film, {"mkv"}, [film.parent])[-1], [])
            self.assertEqual(scan(film, {"mp4"}, [])[-1], [])
            self.assertEqual(scan(film, {"mkv"}, [])[-1], [film])

    async def test_emby_flags_and_failure(self):
        mod = plugin("emby-meta-refresh")
        instance = mod.EmbyMetaRefreshPlugin()
        ctx = NS(
            config={"ReplaceAllMetadata": False, "ReplaceAllImages": False, "api_key": "test"},
            state=Mock(),
            logger=Mock(),
        )
        instance._user_id = AsyncMock(return_value="user")

        async def refresh(state, days):
            self.assertEqual((state["replace_meta"], state["replace_images"]), ("false", "false"))
            state["summary"]["failed"] += 1

        instance._refresh_history = refresh
        self.assertEqual((await instance.run(ctx))["status"], "failed")

    async def test_retry_rounding_and_disable(self):
        mod = plugin("hdhavensignin")
        instance = mod.HdhavenSigninPlugin()
        state = {"retry": {"next_at": 104.5}}
        context = NS(config={"enabled": False}, jobs=Mock(), state=Mock())
        context.state.scoped.return_value = state
        with patch.object(mod, "epoch", return_value=100):
            instance._ensure_tick(context, {"enabled": True}, state)
        self.assertEqual(context.jobs.schedule_event.call_args.kwargs["delay_seconds"], 5)
        result = await instance.on_event(NS(type="hdhavensignin.retry"), context)
        self.assertEqual(result["reason"], "disabled")

    def test_cron_steps_and_sunday(self):
        from datetime import datetime

        sr = plugin("subscribereminder")
        now = datetime(2026, 12, 20, 10, 5)
        self.assertEqual(sr._next_cron_time("5/15 * * * 7", now), now.replace(minute=20))
        self.assertIsNone(sr._next_cron_time("*/0 * * * *", now))
        for name in ("hdhavensignin", "fengchaosignin"):
            with patch.dict(sys.modules, host_modules()):
                common = importlib.import_module(f"plugins.{name}.common")
                self.assertEqual(common._cron_values("5/15", 0, 59), {5, 20, 35, 50})

    def test_long_notifications(self):
        meow = plugin("meow-notify")
        meow._remember_delivery("same", "a" * 500 + "1")
        self.assertTrue(meow._is_recent_duplicate("same", "a" * 500 + "1"))
        self.assertFalse(meow._is_recent_duplicate("same", "a" * 500 + "2"))

    def test_event_dedup_persistent(self):
        meow = plugin("meow-notify")
        first = {
            "completion_id": "batch:organizer-sync:v2:abc",
            "event_id": "e1",
            "provider_key": "115",
        }
        replay = {**first, "event_id": "e2"}
        page = {
            "completion_id": "batch:organizer-sync:v2:abc:page:0:part:2",
            "event_id": "e3",
            "provider_key": "115",
        }
        key = meow._event_dedup_key("metadata.scrape.completed", first)
        self.assertEqual(key, meow._event_dedup_key("metadata.scrape.completed", replay))
        self.assertNotEqual(key, meow._event_dedup_key("metadata.scrape.completed", page))
        # 无稳定标识的事件（无 completion_id）不去重
        self.assertEqual(meow._event_dedup_key("metadata.scrape.completed", {}), "")
        self.assertEqual(
            meow._event_dedup_key(
                "organizer.completed", {"organizer_history_id": 984, "event_id": "e4"}
            ),
            meow._event_dedup_key(
                "organizer.completed", {"organizer_history_id": 984, "event_id": "e5"}
            ),
        )
        store = {}
        ctx = NS(state=NS(scoped=Mock(return_value=NS(get=store.get, set=store.__setitem__))))
        self.assertFalse(meow._event_seen_recently(ctx, key))
        meow._remember_event_seen(ctx, key)
        self.assertTrue(meow._event_seen_recently(ctx, key))
        self.assertIn(meow._EVENT_SEEN_STATE_KEY, store)
        # 过期记录会被清理
        store[meow._EVENT_SEEN_STATE_KEY] = {key: meow.time.time() - meow._EVENT_SEEN_TTL_SECONDS - 1}
        self.assertFalse(meow._event_seen_recently(ctx, key))

    def test_daily_ties(self):
        sd = plugin("sitedailystatistic")
        sites = [{"site_name": name, "upload": 2**48} for name in ("one", "two")]
        _, message = sd.SiteDailyStatisticPlugin._build_notify(sites, [], "", "all")
        self.assertIn("one", message)
        self.assertIn("two", message)

    def test_bili_cache(self):
        bili = plugin("bilibili-explore")
        ctx = NS(state={"bad": [], "bili-buvid:v1": {"time": bili.time.time(), "data": "sample"}})
        self.assertEqual(bili._cached(ctx, "bad"), {})
        self.assertEqual(bili._buvid_id(ctx), "sample")

    async def test_savept_fallback(self):
        instance = plugin("savept").SaveptPlugin()
        instance._load_snapshot = Mock(return_value={"warning": "offline", "sites": ["cached"]})
        response = await instance.handle_api(Request(action="refresh", method="POST"), NS(config={}))
        self.assertFalse(response["success"])
        self.assertEqual(response["data"]["sites"], ["cached"])

    async def test_bad_inventory_never_clears_qb_tags(self):
        instance = plugin("downloadsitetag").DownloadSiteTagPlugin()
        for data in (None, {}, [{"hash": "one"}], [None], []):
            with self.subTest(data=data):
                instance._qb_request = AsyncMock(return_value=NS(json=Mock(return_value=data)))
                if data == []:
                    self.assertEqual(await instance._del_unused_qb(None), 0)
                else:
                    with self.assertRaises(ValueError):
                        await instance._del_unused_qb(None)
                instance._qb_request.assert_awaited_once_with(None, "GET", "/api/v2/torrents/info")

    def test_magicflow_dry_run_skips_download_side_effects(self):
        with patch.dict(sys.modules):
            from plugins.magicflow.compat import install

            install()
            from plugins.magicflow.features.brush import BrushMixin

            service = Mock()
            service._get_task_config.return_value = NS(
                id="a",
                name="test",
                enabled=True,
                downloader="qb",
                save_path="/seed",
                active_time_range="",
                max_download_concurrent=1,
                brush_tag="test",
                site_id=1,
                disk_size_gb=10,
                crossseed_enabled=True,
                refill_when_empty=False,
            )
            service._exam_download_state.return_value = {}
            service._task_managed_torrents.return_value = []
            service._build_magic_policy.return_value = NS(max_keep_torrents=1, min_bonus_per_hour=0)
            result = BrushMixin._brush_impl(service, "a", dry=True)
            self.assertEqual(result["status"], "noop")
            service._cleanup_round.assert_not_called()
            service._adopt_same_site.assert_not_called()
            service._rss_candidates.assert_not_called()
            service._get_downloader.return_value.add_torrent.assert_not_called()

    async def test_person_metadata_failure_even_with_broken_logger(self):
        mod = plugin("person-meta")
        instance = mod.PersonMetaPlugin()
        state = NS(failures=0)
        logger = Mock()
        logger.warning.side_effect = RuntimeError("logger unavailable")
        with patch.object(mod, "process_checkpoint", AsyncMock(side_effect=ValueError("bad item"))):
            await instance._checkpoint_safely(NS(logger=logger), state, "s", {"id": "m"})
        self.assertEqual(state.failures, 1)

    def test_gazelle_skips_unrelated_table(self):
        from bs4 import BeautifulSoup

        with patch.dict(sys.modules, host_modules()):
            from plugins.nexusinvitee.sites.gazelle import GazelleHandler

            soup = BeautifulSoup(
                "<table><tr><th>Info</th></tr><tr><td>skip</td></tr></table>"
                "<table><tr><th>User</th><th>Ratio</th></tr>"
                "<tr><td>A</td><td>2.3</td></tr><tr><td>B</td></tr></table>",
                "html.parser",
            )
            rows = GazelleHandler._invitees(soup)
            self.assertEqual(
                [(row["username"], row["ratio"]) for row in rows], [("A", "2.3"), ("B", "")]
            )
