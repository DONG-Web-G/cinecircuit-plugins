"""Local harness for the fengchaosignin CC plugin (stubs for host gateways)."""
from __future__ import annotations

import asyncio
import json
import pathlib
import sys
import types
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
CC = ROOT / "mp-ref" / "cc-ref"
sys.path.insert(0, str(ROOT))


def _pkg(name: str, path: pathlib.Path):
    mod = types.ModuleType(name)
    mod.__path__ = [str(path)]
    mod.__package__ = name
    sys.modules[name] = mod
    return mod


_pkg("app", CC)
_pkg("app.modules", CC / "modules")
_pkg("app.modules.plugins", CC / "modules" / "plugins")
_pkg("app.extensions", CC / "extensions")

from app.modules.plugins.contracts import PluginApiRequest, PluginHttpResponse  # noqa: E402

from fengchaosignin import plugin as plugin_mod  # noqa: E402
from fengchaosignin.common import epoch, utc_now  # noqa: E402
from fengchaosignin.plugin import FengchaoSigninPlugin  # noqa: E402


class FakeLogger:
    def __init__(self):
        self.lines = []

    def _log(self, level, msg, *args, **kw):
        text = msg % args if args else msg
        self.lines.append((level, text))

    def info(self, msg, *args, **kw):
        self._log("INFO", msg, *args)

    def warning(self, msg, *args, **kw):
        self._log("WARN", msg, *args)

    def error(self, msg, *args, **kw):
        self._log("ERROR", msg, *args)

    def debug(self, msg, *args, **kw):
        self._log("DEBUG", msg, *args)


class FakeState:
    def __init__(self, data=None):
        self.data = dict(data or {})

    def scoped(self, ns):
        return self

    def get(self, key, default=None):
        if key not in self.data:
            return default
        return json.loads(json.dumps(self.data[key]))

    def set(self, key, value, **kw):
        encoded = json.dumps(value, ensure_ascii=False)
        assert len(encoded.encode("utf-8")) <= 256 * 1024, "state value too large"
        self.data[key] = json.loads(encoded)


class FakeJobs:
    def __init__(self):
        self.events = []
        self.pending = {}

    def schedule_event(self, event_type, data, *, key, delay_seconds=0, survive_restart=False):
        if key in self.pending:
            return False
        self.pending[key] = True
        self.events.append((event_type, data, key, delay_seconds, survive_restart))
        return True


class FakeNotifications:
    def __init__(self, skipped=False):
        self.sent = []
        self.skipped = skipped

    async def send(self, title, text="", **kw):
        if self.skipped:
            return {"results": [], "skipped": True, "reason": "disabled"}
        self.sent.append((title, text))
        return {"results": [{"channel": "test", "success": True}]}


class FakeConfiguration:
    def __init__(self, config):
        self.config = config
        self.consumed = []

    def consume_switch(self, key):
        if self.config.get(key) is True:
            self.config[key] = False
            self.consumed.append(key)
            return True
        return False


class FakeSdk:
    def __init__(self, configuration):
        self._configuration = configuration

    def require(self, name, **kw):
        if name == "configuration":
            return self._configuration
        raise KeyError(name)


class FakeSites:
    def __init__(self, items):
        self.items = items

    async def configurations(self):
        return {"items": self.items}


class FakeContext:
    def __init__(self, config, state, trigger="scheduled", sites=None, notifications=None):
        self.config = dict(config)
        self.state = state
        self.trigger = trigger
        self.logger = FakeLogger()
        self.jobs = FakeJobs()
        self.notifications = notifications or FakeNotifications()
        self.configuration = FakeConfiguration(self.config)
        self.sdk = FakeSdk(self.configuration)
        self.sites = FakeSites(sites or [])


def base_config(**overrides):
    config = {
        "enabled": True,
        "mp_push_enabled": True,
        "notification_enabled": True,
        "onlyonce": False,
        "update_info_now": False,
        "run_once": False,
        "api_key": "fc-test-key",
        "webhook_enabled": False,
        "webhook_system_notification": True,
        "webhook_reply_notification": True,
        "webhook_private_message": True,
        "webhook_test_now": False,
        "webhook_public_url": "",
        "webhook_mp_api_key": "",
        "cron": "30 8 * * *",
        "timed_update_cron": "0 3 * * *",
        "mp_push_interval": 1,
        "timed_update_enabled": True,
        "retry_count": 1,
        "retry_interval": 2,
        "timed_update_retry_count": 1,
        "timed_update_retry_interval": 2,
        "history_days": 30,
        "use_proxy": False,
        "force_refresh": False,
    }
    config.update(overrides)
    return config


# ---------------------------------------------------------------- fake forum API
class FakeForum:
    def __init__(self):
        self.calls = []
        self.checkin_response = {
            "alreadyCheckedIn": False,
            "checkIn": {"todayReward": 12},
            "currentStreak": 5,
            "reward": 12,
            "date": "2026-12-18",
        }
        self.status_response = {
            "ptCircle": True,
            "qualifications": [],
            "qualificationRules": [],
            "account": {
                "uid": 1001,
                "username": "tester",
                "displayName": "Tester",
                "level": 3,
                "levelName": "Lv3",
                "points": 100,
                "postCount": 1,
                "commentCount": 2,
                "favoriteCount": 3,
                "likeReceivedCount": 4,
                "followerCount": 5,
                "radar": [{"key": "a", "label": "活跃", "score": 8, "displayScore": 8}],
                "badges": [{"id": "b1", "name": "徽章", "category": "社区成就"}],
                "recentCheckIns": [{"date": "2026-12-18", "reward": 12, "isMakeUp": False}],
            },
            "checkIn": {"currentStreak": 5},
            "connected": True,
            "active": True,
            "state": "ACTIVE",
            "lastSeenAt": "2026-12-18T00:00:00Z",
            "lastSnapshotAt": "2026-12-18T00:00:00Z",
        }
        self.snapshot_response = {
            "siteCount": 2,
            "totalUpload": 123456789,
            "totalDownload": 9876543,
            "ratio": "12.5",
            "totalSeeding": 3,
            "totalSeedingSize": 555555,
        }
        self.fail_checkin = None

    async def __call__(self, method, path, payload=None):
        self.calls.append((method, path, payload))
        if path == "/api/integrations/moviepilot/v1/me":
            return {"userId": 1001, "status": self.status_response}
        if path == "/api/integrations/moviepilot/v1/check-in":
            if self.fail_checkin:
                raise RuntimeError(self.fail_checkin)
            return self.checkin_response
        if path == "/api/integrations/moviepilot/v1/status":
            return self.status_response
        if path == "/api/integrations/moviepilot/v1/pt-life/snapshot":
            return self.snapshot_response
        if path == "/api/integrations/moviepilot/v1/notification-webhook":
            return {"configured": True}
        raise AssertionError(f"unexpected call {method} {path}")


def install_forum(fake: FakeForum):
    async def _api_request(self, context, cfg, state, method, path, payload=None):
        return await fake(method, path, payload)

    FengchaoSigninPlugin._api_request = _api_request


PT_SITES = [
    {"id": "uid-1", "name": "站点A", "enabled": True},
    {"id": "uid-2", "name": "站点B", "enabled": True},
]
PT_INSTANCES = [
    {
        "uid": "uid-1",
        "name": "站点A",
        "enabled": True,
        "config": {
            "base_url": "https://a.example/",
            "resource_id": "sitea",
            "last_check": {"data": {"uploaded": "109.043 TB", "downloaded": "1.5 TB", "ratio": "72.7", "bonus": "18,822.7"}},
        },
    },
    {
        "uid": "uid-2",
        "name": "站点B",
        "enabled": True,
        "config": {
            "base_url": "https://b.example/",
            "resource_id": "siteb",
            "last_check": {"data": {"uploaded": "2 TB", "downloaded": "1 TB", "ratio": "2.0", "bonus": "10"}},
        },
    },
]


async def main():
    # 1. manifest validation via real PluginManifest
    from fengchaosignin.manifest import manifest

    assert manifest.id == "fengchaosignin"
    assert manifest.version == plugin_mod.PLUGIN_VERSION
    assert manifest.api_version == 2
    fields = manifest.configuration_fields()
    keys = [f.key for f in fields]
    assert "notification_enabled" in keys and "run_once" in keys
    assert manifest.jobs[0].name == "tick" and manifest.jobs[0].interval_seconds == 3600
    print("manifest ok; fields:", len(fields))

    FengchaoSigninPlugin._load_pt_instances = staticmethod(lambda: PT_INSTANCES)
    fake = FakeForum()
    install_forum(fake)

    # 2. first legacy scheduled run at cron time -> schedules jittered tick
    state = FakeState()
    cfg = base_config()
    ctx = FakeContext(cfg, state, trigger="scheduled", sites=PT_SITES)
    p = FengchaoSigninPlugin()
    # freeze "now" to 08:30:10 local? Use real now and compute occurrence via cron minute matching.
    res = await p.run(ctx)
    sched = state.get("sched")
    print("first scheduled run:", res["status"], "signin_at offset:", sched["signin_at"] - epoch(utc_now()))
    assert res["status"] == "idle"
    assert "instance_id" in state.data and "api_key_fingerprint" in state.data
    # A tick must be scheduled only if the deadline is within 1h; daily cron may be farther away.
    print("jobs scheduled:", ctx.jobs.events)

    # 3. Force a due signin by setting sched.signin_at in the past, dispatch via event tick
    state.data["sched"]["signin_at"] = epoch(utc_now()) - 5
    state.data["sched"]["sync_at"] = epoch(utc_now()) + 3600 * 20
    ctx2 = FakeContext(cfg, state, trigger="event", sites=PT_SITES)
    p2 = FengchaoSigninPlugin()
    res = await p2.on_event(types.SimpleNamespace(type="fengchaosignin.tick", data={}), ctx2)
    print("signin dispatch:", res)
    assert res["status"] == "completed" and res["record_status"] == "ok" and "signin" in res["executed"]
    print("notifications:", [t for t, _ in ctx2.notifications.sent])
    assert any("蜂巢签到成功" in t for t, _ in ctx2.notifications.sent)
    history = state.get("history")
    assert history and history[-1]["status"] == "签到成功"
    # snapshot upload happened with 2 sites
    snap_calls = [c for c in fake.calls if c[1].endswith("/pt-life/snapshot")]
    assert snap_calls and len(snap_calls[0][2]["sites"]) == 2
    site0 = snap_calls[0][2]["sites"][0]
    print("snapshot site0:", {k: site0[k] for k in ("name", "domain", "mpSiteId", "upload", "download", "bonus")})
    assert site0["name"] == "站点A" and site0["domain"] == "https://a.example/" and site0["mpSiteId"] == "sitea"
    assert site0["upload"] > 0 and site0["bonus"] == "18822.7"
    # next signin scheduled in future
    sched = state.get("sched")
    assert sched["signin_at"] > epoch(utc_now())
    assert state.get("last_push_time") and state.get("last_push_result")["siteCount"] == 2

    # 4. checkin failure schedules retry (2h) and sends failure notification with retry info
    state2 = FakeState()
    fake.fail_checkin = "论坛维护中"
    cfg_fail = base_config()
    ctxf = FakeContext(cfg_fail, state2, trigger="scheduled", sites=PT_SITES)
    state2.data["sched"] = {"enabled": True, "signin_cron": "30 8 * * *", "signin_at": epoch(utc_now()) - 1, "signin_occurrence": 0, "signin_last": 0, "sync_cron": "0 3 * * *", "sync_at": epoch(utc_now()) + 86400, "timed_enabled": True}
    pf = FengchaoSigninPlugin()
    res = await pf.run(ctxf)
    retry = state2.get("retry")
    print("failure dispatch:", res["executed"], "retry:", retry)
    assert retry["signin_at"] > epoch(utc_now()) + 3600 and retry["signin_current"] == 1
    fail_titles = [t for t, _ in ctxf.notifications.sent]
    assert "【❌ 蜂巢签到失败】" in fail_titles
    fail_text = [txt for t, txt in ctxf.notifications.sent if "失败" in t][0]
    assert "重试进度：1/1" in fail_text and "下次重试" in fail_text
    assert state2.get("history")[-1]["status"] == "签到失败"

    # retry succeeds -> retry cleared, history success overrides failure
    fake.fail_checkin = None
    state2.data["retry"]["signin_at"] = epoch(utc_now()) - 1
    ctxr = FakeContext(cfg_fail, state2, trigger="event", sites=PT_SITES)
    pr = FengchaoSigninPlugin()
    res = await pr.on_event(types.SimpleNamespace(type="fengchaosignin.tick", data={}), ctxr)
    print("retry dispatch:", res["executed"])
    assert "signin_retry" in res["executed"]
    assert state2.get("retry")["signin_at"] == 0 and state2.get("retry")["signin_current"] == 0
    hist = state2.get("history")
    assert len(hist) == 1 and hist[0]["status"] == "签到成功"

    # 5. one-shot switches: onlyonce + update_info_now consumed -> pending +3s tick -> manual tasks
    state3 = FakeState()
    cfg3 = base_config(onlyonce=True, update_info_now=True)
    ctx3 = FakeContext(cfg3, state3, trigger="scheduled", sites=PT_SITES)
    p3 = FengchaoSigninPlugin()
    res = await p3.run(ctx3)
    print("one-shot run:", res["status"], "consumed:", ctx3.configuration.consumed, "pending:", state3.get("pending"))
    assert set(ctx3.configuration.consumed) == {"onlyonce", "update_info_now"}
    pending = state3.get("pending")
    assert pending["manual_due"] > epoch(utc_now()) and pending["manual_sync"] and pending["manual_signin"]
    assert ctx3.jobs.events and ctx3.jobs.events[-1][3] in (3, 4)
    # fire the manual tick (consume_switch persisted the switches as False in DB)
    cfg3["onlyonce"] = False
    cfg3["update_info_now"] = False
    state3.data["pending"]["manual_due"] = epoch(utc_now()) - 1
    ctx3b = FakeContext(cfg3, state3, trigger="event", sites=PT_SITES)
    p3b = FengchaoSigninPlugin()
    res = await p3b.on_event(types.SimpleNamespace(type="fengchaosignin.tick", data={}), ctx3b)
    print("manual tick:", res)
    assert res["executed"] == ["manual"]
    assert any("蜂巢签到成功" in t for t, _ in ctx3b.notifications.sent)
    assert any("蜂巢 PT 人生同步成功" in t for t, _ in ctx3b.notifications.sent)
    # sync runs before signin (serial order like MP)
    assert state3.get("last_push_result", {}).get("siteCount") == 2

    # 6. local stats not ready -> 30s local retry scheduled, no failure notification
    state4 = FakeState()
    cfg4 = base_config()
    ctx4 = FakeContext(cfg4, state4, trigger="scheduled", sites=[])
    p4 = FengchaoSigninPlugin()
    state4.data["sched"] = {"enabled": True, "signin_cron": "30 8 * * *", "signin_at": 0, "signin_occurrence": 0, "signin_last": 0, "sync_cron": "0 3 * * *", "sync_at": epoch(utc_now()) - 1, "timed_enabled": True}
    res = await p4.run(ctx4)
    retry4 = state4.get("retry")
    print("local retry:", retry4)
    assert retry4["local_at"] > epoch(utc_now()) and retry4["local_attempt"] == 1
    assert not any("失败" in t for t, _ in ctx4.notifications.sent)

    # 7. webhook registration + verification + receive
    state5 = FakeState()
    cfg5 = base_config(
        webhook_enabled=True,
        webhook_public_url="https://cc.example.com:8443/base/",
        webhook_mp_api_key="0123456789abcdef-secret",
    )
    ctx5 = FakeContext(cfg5, state5, trigger="manual", sites=PT_SITES)
    p5 = FengchaoSigninPlugin()
    p5._prepare_identity(ctx5, p5._settings(ctx5), state5)
    ok = await p5._sync_notification_webhook(ctx5, p5._settings(ctx5), state5, send_test=True)
    assert ok, "webhook sync failed"
    wh_status = state5.get("webhook_status")
    print("webhook status:", {k: wh_status[k] for k in ("enabled", "verified", "configured")})
    assert state5.get("webhook_registered") is True and state5.get("webhook_forum_user_id") == 1001
    instance_id = state5.get("instance_id")
    token = p5._webhook_token(p5._settings(ctx5), state5)
    # wrong token -> 401
    req_bad = PluginApiRequest(action="fengchao_webhook", method="POST", query={"instance": instance_id, "token": "0" * 64}, content=json.dumps({"event": "integration.webhook.test"}).encode())
    resp = await p5.handle_public_api(req_bad, FakeContext(cfg5, state5, trigger="manual"))
    print("bad token:", resp.status_code, resp.body)
    assert resp.status_code == 401
    # valid test event
    payload = {
        "event": "integration.webhook.test",
        "recipient": {"userId": 1001},
        "notification": {"id": "evt-1", "createdAt": "2026-12-18T10:00:00Z"},
    }
    ctx5b = FakeContext(cfg5, state5, trigger="manual")
    req_ok = PluginApiRequest(action="fengchao_webhook", method="POST", query={"instance": instance_id, "token": token}, content=json.dumps(payload).encode())
    resp = await p5.handle_public_api(req_ok, ctx5b)
    print("webhook test event:", resp.status_code, resp.body, ctx5b.notifications.sent)
    assert resp.status_code == 200 and resp.body["message"] == "通知已提交"
    assert ctx5b.notifications.sent[0][0] == "✅ 蜂巢论坛通知已连通"
    # duplicate -> 通知已处理
    ctx5c = FakeContext(cfg5, state5, trigger="manual")
    resp = await p5.handle_public_api(PluginApiRequest(action="fengchao_webhook", method="POST", query={"instance": instance_id, "token": token}, content=json.dumps(payload).encode()), ctx5c)
    assert resp.status_code == 200 and resp.body["message"] == "通知已处理"
    assert not ctx5c.notifications.sent
    # system notification event
    payload2 = {
        "event": "system.notification.created",
        "recipient": {"userId": 1001},
        "notification": {"id": "evt-2", "title": "标题", "content": "正文", "createdAt": "2026-12-18T10:01:00Z", "inboxUrl": "https://fengchao.chat/inbox/1"},
    }
    ctx5d = FakeContext(cfg5, state5, trigger="manual")
    resp = await p5.handle_public_api(PluginApiRequest(action="fengchao_webhook", method="POST", query={"instance": instance_id, "token": token}, content=json.dumps(payload2).encode()), ctx5d)
    print("system notification:", resp.status_code, resp.body, ctx5d.notifications.sent)
    assert resp.status_code == 200 and ctx5d.notifications.sent[0][0] == "🔔 蜂巢论坛 · 系统通知"
    assert "https://fengchao.chat/inbox/1" in ctx5d.notifications.sent[0][1]
    # wrong recipient -> 403
    payload3 = {"event": "system.notification.created", "recipient": {"userId": 9999}, "notification": {"id": "evt-3"}}
    ctx5e = FakeContext(cfg5, state5, trigger="manual")
    resp = await p5.handle_public_api(PluginApiRequest(action="fengchao_webhook", method="POST", query={"instance": instance_id, "token": token}, content=json.dumps(payload3).encode()), ctx5e)
    assert resp.status_code == 403 and resp.body["detail"] == "Webhook 接收账号与论坛绑定不一致"

    # 8. page API + status API + test API
    ctx6 = FakeContext(cfg5, state5, trigger="manual", sites=PT_SITES)
    p6 = FengchaoSigninPlugin()
    page = await p6.handle_api(PluginApiRequest(action="page", method="GET"), ctx6)
    assert page["success"] and page["data"]["mpPushEnabled"] is True
    status_res = await p6.handle_api(PluginApiRequest(action="fengchao_status", method="GET"), ctx6)
    assert status_res["success"] and set(status_res["data"].keys()) == {"lastSync", "history", "runs", "status", "webhook"}
    ctx6b = FakeContext(cfg5, state5, trigger="manual", sites=PT_SITES)
    test_res = await p6.handle_api(PluginApiRequest(action="fengchao_test", method="POST"), ctx6b)
    assert test_res["success"] and test_res["data"]["connected"] is True
    ctx6c = FakeContext(cfg5, state5, trigger="manual", sites=PT_SITES)
    chk = await p6.handle_api(PluginApiRequest(action="fengchao_checkin", method="POST"), ctx6c)
    assert chk["success"] and isinstance(chk["data"]["history"], list)
    ctx6d = FakeContext(cfg5, state5, trigger="manual", sites=PT_SITES)
    syn = await p6.handle_api(PluginApiRequest(action="fengchao_sync", method="POST"), ctx6d)
    print("sync api:", syn)
    assert syn["success"] and syn["data"]["siteCount"] == 2

    # 9. status transition notification (ptCircle false -> true)
    state7 = FakeState({"last_status": {"ptCircle": False, "qualifications": [{"ruleId": "r1", "state": "OK"}], "account": None}})
    ctx7 = FakeContext(base_config(), state7, trigger="manual")
    p7 = FengchaoSigninPlugin()
    await p7._notify_status_transition(ctx7, p7._settings(ctx7), state7, {
        "ptCircle": True,
        "qualifications": [{"ruleId": "r1", "state": "GRACE"}],
        "qualificationRules": [{"ruleId": "r1", "name": "分享率规则"}],
        "account": fake.status_response["account"],
    })
    titles = [t for t, _ in ctx7.notifications.sent]
    print("transition titles:", titles)
    assert "【✅ 蜂巢 PT 圈子认证通过】" in titles and "【⚠️ 蜂巢 PT 认证状态变化】" in titles
    saved = state7.get("last_status")
    assert saved["ptCircle"] is True and saved["account"]["uid"] == 1001 and saved["identityRefreshedAt"]

    # 10. large state packing
    big = {"history": [{"date": "2026-12-18 08:30:00", "status": "签到成功", "pad": "x" * 200} for _ in range(2000)]}
    packed = plugin_mod._pack_state(big)
    assert isinstance(packed, dict) and "__fengchao_z__" in packed
    assert plugin_mod._unpack_state(packed) == big
    print("state packing ok:", len(json.dumps(packed)))

    print("ALL TESTS PASSED")


if __name__ == "__main__":
    asyncio.run(main())
