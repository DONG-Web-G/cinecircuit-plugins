"""Offline regression tests. No host, Telegram account or live Emby connection required."""

import asyncio
import json
import unittest
from copy import deepcopy
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

from plugins.embyusermanager.accounts import Accounts, access, normalize, subscription
from plugins.embyusermanager.approvals import Approvals, enqueue
from plugins.embyusermanager.emby import Emby, Problem, changes, servers


class Store:
    def __init__(self):
        self.rows = {}

    def set(self, key, value, expected_version=None, **kw):
        version = self.rows.get(key, {}).get("version", 0)
        if expected_version is not None and expected_version != version:
            raise ValueError("state conflict")
        self.rows[key] = {"key": key, "value": deepcopy(value), "version": version + 1}
        return self.get_record(key)

    def get_record(self, key):
        return deepcopy(self.rows.get(key))

    def get(self, key, default=None):
        return deepcopy(self.rows.get(key, {}).get("value", default))

    def list(self, prefix="", limit=100, after=""):
        return [
            self.get_record(k)
            for k in sorted(self.rows)
            if k.startswith(prefix) and k > after
        ][:limit]

    def delete(self, key, expected_version):
        if self.rows[key]["version"] != expected_version:
            raise ValueError("state conflict")
        del self.rows[key]


class TestAccounts(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.a = Accounts.__new__(Accounts)
        self.a.config = normalize({"subscribe_approval_enabled": True})
        self.a.store = Store()
        self.a.revision = 0
        self.a.context = NS(
            config={},
            owner_user_id=1,
            logger=Mock(),
            media=NS(
                detail=AsyncMock(
                    return_value={
                        "title": "Example",
                        "seasons": [{"season_number": 1}, {"season_number": 2}],
                    }
                )
            ),
        )
        self.a.options = {"manage_cc": True, "manage_emby": True}
        self.a.cc = Mock()
        self.a.cc.get_subscriptions.return_value = []
        self.a.auth = Mock()
        self.a.auth.list_users.return_value = [
            {
                "id": 1,
                "username": "Admin",
                "enabled": True,
                "is_admin": True,
                "telegram_user_id": "125",
            },
            {"id": 2, "username": "Alice", "enabled": True, "is_admin": False},
        ]
        self.client = Emby("A", "http://invalid.test", "not-a-real-key")
        self.a.connections = lambda: {"A": self.client}
        self.user = {
            "Name": "Alice",
            "Id": "u2",
            "Policy": {"IsHidden": True, "Unrelated": 42},
            "HasPassword": True,
        }
        self.client.users = AsyncMock(return_value=[self.user])
        self.client.folders = AsyncMock(return_value=[])
        self.q = Approvals(self.a)
        self.job = {
            "owner": 2,
            "media_type": "tv",
            "season": 1,
            "source_id": "42",
            "created_at": "2026-01-01",
        }

    def test_normalize_and_deny(self):
        result = normalize(
            {"whitelist": " Alice, Bob\nAlice", "allow_mode": "whitelist"}
        )
        self.assertEqual(result["whitelist"], ["Alice", "Bob"])
        acc = {"server": "A", "is_admin": False, "is_disabled": False}
        self.assertEqual(access(result, "Alice", True, [acc])[0], "allowed")
        self.assertEqual(access(result, "Eve", True, [acc])[0], "blocked")
        result.update(allow_mode="blacklist", blacklist=["Alice"])
        self.assertEqual(access(result, "Alice", True, [acc])[0], "blocked")
        self.assertEqual(access(result, "Alice", False, [acc])[0], "disabled")
        result.update(allow_mode="all", allowed_servers=["B"], allow_emby_admin=False)
        self.assertEqual(
            access(result, "Alice", True, [acc, dict(acc, server="B", is_admin=True)])[
                0
            ],
            "blocked",
        )
        with self.assertRaises(Problem):
            normalize({"enabled": "false"})

    def test_policy_list_separators(self):
        for key in (
            "allowed_servers",
            "whitelist",
            "blacklist",
            "approval_bypass_users",
        ):
            raw = " 甲，乙, 甲\r\n丙\r丁 , "
            self.assertEqual(normalize({key: raw})[key], ["甲", "乙", "丙", "丁"])
            self.assertEqual(normalize({key: ["甲，乙"]})[key], ["甲，乙"])

    def test_policy_validation(self):
        self.assertEqual(
            changes({"enabled_folders": ["a", "a"], "simultaneous_stream_limit": 3}),
            {"EnabledFolders": ["a"], "SimultaneousStreamLimit": 3},
        )
        for data in (
            {"is_admin": "false"},
            {"simultaneous_stream_limit": -1},
            {"is_disabled": 1},
            {"enabled_folders": "1"},
        ):
            with self.assertRaises(Problem):
                changes(data)

    def test_server_resolution(self):
        row = {
            "provider": "emby",
            "name": "First",
            "config": {"base_url": "https://media.invalid/p/emby/", "api_key": "key"},
        }
        self.assertEqual(servers([row])["First"].url, "https://media.invalid/p/emby")
        self.assertFalse(servers([dict(row, enabled=False)]))
        with self.assertRaises(Problem):
            servers([row, row])

    def test_config_only_reports_whether_bot_is_configured(self):
        self.a.options["telegram_bot_token"] = "private-value"
        self.a.options["unrelated"] = "private-value"
        public = self.a.editor_options()
        self.assertTrue(public["telegram_bot_token_configured"])
        self.assertNotIn("private-value", json.dumps(public))

    def test_settings_cannot_overwrite_newer_list_changes(self):
        old = self.a.policy_snapshot()
        self.a.change_list(
            {"username": "Alice", "list_type": "whitelist", "action": "add"}
        )
        with self.assertRaisesRegex(Problem, "重新打开"):
            self.a.save(old)
        self.assertEqual(self.a.store.get("policy")["whitelist"], ["Alice"])
        self.assertEqual(self.a.policy_snapshot()["revision"], 1)
        self.assertNotIn("revision", self.a.store.get("policy"))

    async def test_create_copy_policy_and_password(self):
        self.client.users.return_value = []
        self.client.request = AsyncMock(
            side_effect=[
                self.user,
                dict(self.user, Id="u3", Name="New"),
                None,
                dict(self.user, Id="u3", Name="New"),
                None,
            ]
        )
        result = await self.a.create(
            {
                "server": "A",
                "username": "New",
                "password": "demo",
                "copy_from_user_id": "u2",
                "add_to_whitelist": True,
            }
        )
        self.assertNotIn("password", result)
        self.assertEqual(self.a.config["whitelist"], ["New"])
        calls = self.client.request.await_args_list
        self.assertEqual(calls[1].args[2], {"Name": "New"})
        self.assertEqual(calls[2].args[2]["NewPw"], "demo")
        self.assertEqual(calls[-1].args[2]["Unrelated"], 42)

    async def test_create_policy_failure_rolls_back(self):
        self.client.users.return_value = []
        self.client.request = AsyncMock(
            side_effect=[self.user, None, self.user, Problem("fail"), self.user, None]
        )
        with self.assertRaises(Problem):
            await self.a.create(
                {
                    "server": "A",
                    "username": "Alice",
                    "password": "demo",
                    "add_to_whitelist": True,
                }
            )
        self.client.request.assert_awaited_with("DELETE", "/Users/u2")
        self.assertEqual(self.a.config["whitelist"], [])

    async def test_last_admin_guard(self):
        self.user["Policy"]["IsAdministrator"] = True
        for update in (None, {"IsDisabled": True}, {"IsAdministrator": False}):
            with self.assertRaises(Problem):
                await self.client.protect_admin(self.user, update)

    async def test_update_keeps_unknown_policy(self):
        self.client.request = AsyncMock()
        await self.client.update(
            self.user,
            "Alice",
            {"is_hidden": False, "change_password": True, "new_password": ""},
        )
        calls = self.client.request.await_args_list
        self.assertEqual(calls[0].args[2], {"IsHidden": False, "Unrelated": 42})
        self.assertTrue(calls[1].args[2]["ResetPassword"])

    async def test_refuse_ambiguous_or_stale_delete(self):
        self.client.request = AsyncMock(return_value=self.user)
        for data in (
            {"username": "Admin", "delete_cc_user": True, "cc_user_id": 1},
            {"username": "Alice", "delete_cc_user": True, "cc_user_id": 55},
            {"username": "Alice", "delete_from_emby": True},
            {
                "username": "Alice",
                "delete_from_emby": True,
                "emby_accounts": {"A": "../x"},
            },
            {
                "username": "Other",
                "delete_from_emby": True,
                "emby_accounts": {"A": "u2"},
            },
        ):
            with self.assertRaises(Problem):
                await self.a.delete(data, self.q)
        self.a.auth.delete_user.assert_not_called()
        self.assertTrue(
            all(c.args[0] == "GET" for c in self.client.request.await_args_list)
        )

    async def test_delete_scope(self):
        self.a.cc.get_subscriptions.return_value = [{"owner_user_id": 2, "id": "s1"}]
        await self.a.delete(
            {"username": "Alice", "delete_subscribes": True, "cc_user_id": 2}, self.q
        )
        self.a.cc.delete_subscription.assert_called_once_with("s1", owner_user_id=2)
        self.a.auth.delete_user.assert_not_called()

    async def test_read_only_by_default(self):
        self.a.options = {}
        with self.assertRaises(Problem):
            await self.a.create({"username": "New"})
        with self.assertRaises(Problem):
            self.a.set_active(self.a.local("Alice"), False)
        with self.assertRaises(Problem):
            self.a.local("ADMIN")

    async def test_widget_opt_in(self):
        self.assertFalse(self.a.editor_options()["dashboard_widget"])
        with self.assertRaises(Problem):
            await self.a.overview([], summary_only=True)
        self.client.users.assert_not_awaited()
        self.a.options["dashboard_widget"] = True
        self.assertTrue(self.a.editor_options()["dashboard_widget"])

    async def test_widget_summary_matches_overview_without_private_data(self):
        self.a.options["dashboard_widget"] = True
        self.client.users.return_value = [
            self.user,
            {"Name": "Sam", "Id": "s", "Policy": {"IsDisabled": True}},
        ]
        self.a.cc.get_subscriptions.return_value = [
            {"owner_user_id": 2, "media_type": "movie"},
            {"owner_user_id": 1, "media_type": "tv"},
        ]
        approvals = [{"username": "Bob", "status": "pending"}]
        summary = await self.a.overview(approvals, summary_only=True)
        self.client.folders.assert_not_awaited()
        self.assertEqual(
            summary,
            {
                "total": 3,
                "allowed": 1,
                "blocked": 1,
                "disabled": 1,
                "registered": 1,
                "subscriptions": 1,
                "pending": 1,
                "available": 1,
                "servers": 1,
            },
        )
        detail = await self.a.overview(approvals)
        self.assertEqual(summary["total"], len(detail["users"]))
        self.assertEqual(
            summary["subscriptions"], detail["stats"]["total_subscribe_count"]
        )
        self.assertEqual(summary["pending"], detail["stats"]["pending_approval_count"])

    async def test_widget_deduplicates_names_and_reports_partial_data(self):
        self.a.options["dashboard_widget"] = True
        other = NS(users=AsyncMock(return_value=[self.user]))
        failed = NS(users=AsyncMock(side_effect=Problem("server unavailable")))
        self.a.connections = lambda: {"A": self.client, "B": other, "C": failed}
        summary = await self.a.overview([], summary_only=True)
        self.assertEqual((summary["available"], summary["servers"]), (2, 3))
        self.assertEqual(summary["total"], 1)

    async def test_overview_owner_mapping(self):
        self.a.cc.get_subscriptions.return_value = [
            {"owner_user_id": 2, "username": "wrong", "media_type": "movie"}
        ]
        result = await self.a.overview([])
        self.assertEqual(len(result["users"]), 1)
        self.assertEqual(result["users"][0]["movie_sub_count"], 1)
        self.assertNotIn("not-a-real-key", json.dumps(result))

    async def test_command_and_duplicates(self):
        self.assertIn("用法", enqueue(self.a.store, {"id": 2}, "tv 42"))
        self.assertIn("排队", enqueue(self.a.store, {"id": 2}, "tv 42 1"))
        self.assertIn("重复", enqueue(self.a.store, {"id": 2}, "tv 42 1"))
        self.assertEqual((await self.q.run())["pending"], 1)
        self.assertEqual(await self.q.receive(self.job), "duplicate")
        self.assertEqual(await self.q.receive(dict(self.job, season=2)), "pending")

    async def test_cc_native_seasons_and_legacy_records(self):
        sub = dict(self.job, owner_user_id=2, source_key="tmdb", id="s")
        for value in ("S01", 1, "01", "s1", "", None):
            self.a.cc.get_subscriptions.return_value = [dict(sub, season=value)]
            self.assertEqual(await self.q.receive(self.job), "duplicate")
        self.a.context.media.detail.assert_not_awaited()
        for value in ("S01", 1, "01", "s1"):
            self.assertEqual(subscription(dict(sub, season=value))["season"], "S01")
        self.a.cc.get_subscriptions.return_value = [dict(sub, season="S02")]
        self.assertEqual(await self.q.receive(self.job), "pending")
        self.assertNotIn("season_checked", self.q.public()[0])

    async def test_unlisted_season_never_reaches_approval_or_bypass(self):
        self.q.submit = AsyncMock()
        for bypass in (False, True):
            self.q.cfg["subscribe_approval_enabled"] = not bypass
            with self.assertRaisesRegex(Problem, "未收录"):
                await self.q.receive(dict(self.job, season=9999))
        self.assertEqual(self.q.public(), [])
        self.q.submit.assert_not_awaited()
        self.a.context.media.detail.return_value = {"title": "Partial"}
        with self.assertRaisesRegex(Problem, "季列表"):
            await self.q.receive(self.job)
        self.assertEqual(
            await self.q.receive(dict(self.job, media_type="movie", season=None)),
            "subscribed",
        )

    async def test_existing_pending_season_rechecked_on_upgrade(self):
        await self.q.receive(self.job)
        record = self.q.records()[0]
        row = record["value"]
        row.pop("season_checked")
        row["season"] = 9999
        self.a.store.set(record["key"], row)
        with self.assertRaisesRegex(Problem, "未收录"):
            await self.q.act(row["id"], "approve", "Admin")
        self.assertEqual(self.q.public()[0]["status"], "pending")

    async def test_manual_and_clear_preserve_pending(self):
        await self.q.receive(self.job)
        rid = self.q.public()[0]["id"]
        await self.q.act(rid, "manual", "admin")
        self.assertEqual(self.q.public()[0]["status"], "manual")
        await self.q.receive(dict(self.job, season=2))
        self.q.prune(0)
        self.assertEqual([r["status"] for r in self.q.public()], ["pending"])

    async def test_concurrent_approval(self):
        await self.q.receive(self.job)
        rid = self.q.public()[0]["id"]
        self.q.submit = AsyncMock(return_value="s1")
        results = await asyncio.gather(
            *(self.q.act(rid, "approve", "admin") for _ in range(2)),
            return_exceptions=True,
        )
        self.assertEqual(sum(isinstance(r, Problem) for r in results), 1)
        self.q.submit.assert_awaited_once()
        self.assertEqual(self.q.public()[0]["subscribe_id"], "s1")

    async def test_failed_approval_retry(self):
        await self.q.receive(self.job)
        rid = self.q.public()[0]["id"]
        self.q.submit = AsyncMock(side_effect=Problem("error"))
        with self.assertRaises(Problem):
            await self.q.act(rid, "approve", "admin")
        self.assertEqual(self.q.public()[0]["status"], "pending")
        await self.q.act(rid, "reject", "admin")
        await self.q.act(rid, "delete", "admin")
        self.assertEqual(self.q.public(), [])

    async def test_bypass_and_owner(self):
        self.q.cfg["approval_bypass_users"] = ["Alice"]
        submit = AsyncMock(return_value={"id": "ok"})
        service = NS(create_subscription_upsert_service=lambda _: NS(upsert=submit))
        with patch.dict(
            "sys.modules",
            {
                "app.integration.subscription_upsert": service,
                "app.modules.config.errors": NS(DuplicateSubscriptionError=ValueError),
            },
        ):
            self.assertEqual(await self.q.receive(self.job), "subscribed")
        self.assertEqual(submit.await_args.kwargs["owner_user_id"], 2)
        self.assertEqual(submit.await_args.args[0]["season"], "S01")
        self.assertEqual(submit.await_args.kwargs["current_user"]["username"], "Alice")

    async def test_card_binding(self):
        await self.q.receive(self.job)
        rid = self.q.public()[0]["id"]
        self.q.telegram = AsyncMock(return_value={"chat": {"id": 125}, "message_id": 9})
        await self.q.sync_card(self.q.records()[0])
        cb = {
            "from": {"id": 125},
            "message": {"chat": {"id": 125}, "message_id": 9},
            "data": f"eum:reject:{rid}",
        }
        self.assertFalse(await self.q.callback({**cb, "from": {"id": 11}}))
        self.assertFalse(
            await self.q.callback(
                {**cb, "message": {"chat": {"id": 125}, "message_id": 22}}
            )
        )
        self.assertTrue(await self.q.callback(cb))
        self.assertEqual(self.q.public()[0]["status"], "rejected")
        await self.q.sync_card(self.q.records()[0])
        self.assertEqual(self.q.telegram.await_args.args[0], "editMessageText")


if __name__ == "__main__":
    unittest.main()
