"""Local harness for sitedailystatistic plugin."""
from __future__ import annotations

import asyncio
import pathlib
import sys
import time
import types
from datetime import datetime, timedelta

ROOT = pathlib.Path(__file__).resolve().parent.parent
CC = ROOT / "mp-ref" / "cc-ref"
sys.path.insert(0, str(ROOT))


def _pkg(name, path):
    mod = types.ModuleType(name)
    mod.__path__ = [str(path)]
    mod.__package__ = name
    sys.modules[name] = mod
    return mod


_pkg("app", CC)
_pkg("app.modules", CC / "modules")
_pkg("app.modules.plugins", CC / "modules" / "plugins")
_pkg("app.extensions", CC / "extensions")

from app.modules.plugins.contracts import PluginApiRequest  # noqa: E402

import sitedailystatistic.plugin as sd  # noqa: E402
from sitedailystatistic.plugin import SiteDailyStatisticPlugin  # noqa: E402


class FakeStateNS:
    def __init__(self):
        self.data = {}

    def get(self, key):
        return self.data.get(key)

    def set(self, key, value):
        self.data[key] = value

    def delete(self, key):
        self.data.pop(key, None)


class FakeState:
    def __init__(self):
        self.ns = FakeStateNS()

    def scoped(self, ns):
        return self.ns


class FakeLogger:
    def __init__(self):
        self.lines = []

    def info(self, *a, **k):
        self.lines.append(("info", " ".join(str(x) for x in a)))

    def warning(self, *a, **k):
        self.lines.append(("warning", " ".join(str(x) for x in a)))

    def error(self, *a, **k):
        self.lines.append(("error", " ".join(str(x) for x in a)))


class FakeNotifications:
    def __init__(self, skipped=False):
        self.sent = []
        self.skipped = skipped

    async def send(self, title, text=""):
        self.sent.append((title, text))
        if self.skipped:
            return {"skipped": True, "reason": "disabled"}
        return {"results": [{"channel": "web", "success": True}]}


class FakeContext:
    def __init__(self, config=None, notifications=None, trigger="manual"):
        self.config = config or {}
        self.state = FakeState()
        self.logger = FakeLogger()
        self.notifications = notifications or FakeNotifications()
        self.trigger = trigger


class FakeConfigService:
    def __init__(self, rows):
        self.rows = rows

    def get_source_instances(self, *, provider="pt", redact=False):
        assert provider == "pt" and redact is False
        return list(self.rows)


def make_rows(today_ts, upload="183.09 TB", download="9.42 TB", check_ok=True):
    return [
        {"uid": "s1", "name": "馒头", "enabled": True, "config": {
            "base_url": "https://kp.m-team.cc/",
            "last_check": {"ok": check_ok, "checked_at": today_ts, "data": {"uploaded": upload, "downloaded": download, "ratio": "19.429", "bonus": "272990.2"}},
        }},
        {"uid": "s2", "name": "观众", "enabled": True, "config": {
            "base_url": "https://audiences.me/",
            "last_check": {"ok": True, "checked_at": today_ts, "data": {"uploaded": "1.50 TB", "downloaded": "500 GB", "ratio": "3.072", "bonus": "1234.5"}},
        }},
        {"uid": "s3", "name": "已禁用站", "enabled": False, "config": {"base_url": "https://x.example/", "last_check": {"ok": True, "data": {"uploaded": "9 TB"}}}},
    ]


async def main():
    today = datetime.now().date().isoformat()
    yesterday = (datetime.now().date() - timedelta(days=1)).isoformat()
    now_ts = time.time()
    plugin = SiteDailyStatisticPlugin()
    notif = FakeNotifications()
    ctx = FakeContext({"enabled": True, "cron": "59 23 * * *", "notify_type": ""}, notifications=notif)
    sd._config_service = lambda: FakeConfigService(make_rows(now_ts))

    # 1) first run: saves today snapshot, no notify
    res = await plugin.run(ctx)
    assert res["status"] == "completed" and res["sites"] == 2, res
    assert res["upload_total"] == int(183.09 * 1024**4) + int(1.5 * 1024**4), res["upload_total"]
    assert res["notified"] is False and notif.sent == []
    st = ctx.state.ns.data
    assert "day:" + today in st and st.get("days") == [today], st.keys()
    sites = st["day:" + today]["sites"]
    assert sites[0]["site_name"] == "馒头" and sites[0]["domain"] == "kp.m-team.cc", sites[0]
    assert abs(sites[0]["ratio"] - 19.429) < 1e-6 and sites[0]["upload"] == int(183.09 * 1024**4)

    # 2) page API
    res = await plugin.handle_api(PluginApiRequest(action="page", method="GET"), ctx)
    assert res["success"], res
    page = res["data"]
    assert page["has_data"] and page["today"] == today
    assert page["total"]["upload"] == "184.59 TB", page["total"]
    assert page["total"]["download"] == "9.91 TB", page["total"]
    assert len(page["sites"]) == 2 and page["sites"][0]["ratio"] == "19.429"
    # No prior snapshot, so lifetime totals are not daily increments.
    assert page["today_upload"] == page["today_download"] == {"items": [], "total_gb": 0}

    # 3) yesterday snapshot for delta / inc notify
    st["day:" + yesterday] = {"date": yesterday, "saved_at": yesterday + " 23:59:00", "sites": [
        {"site_name": "馒头", "domain": "kp.m-team.cc", "upload": int(180 * 1024**4), "download": int(9 * 1024**4), "ratio": 20.0, "bonus": 1000, "seeding": 10, "seeding_size": 1024**4, "updated_day": yesterday, "username": "u1", "user_level": "Power User"},
        {"site_name": "观众", "domain": "audiences.me", "upload": int(1.5 * 1024**4), "download": int(500 * 1024**3), "ratio": 3.0, "bonus": 10, "seeding": 1, "seeding_size": 1024**3, "updated_day": yesterday, "username": "u2", "user_level": "User"},
    ]}
    st["days"] = [yesterday, today]
    notif2 = FakeNotifications()
    ctx2 = FakeContext({"enabled": True, "notify_type": "inc"}, notifications=notif2)
    ctx2.state = ctx.state
    res = await plugin.run(ctx2)
    assert res["status"] == "completed" and res["notified"] is True, res
    assert len(notif2.sent) == 1 and notif2.sent[0][0] == "站点数据统计", notif2.sent
    text = notif2.sent[0][1]
    print(text)
    assert "【汇总】" in text and "【馒头】" in text and "上传量：3.09 TB" in text, text
    assert "下载量：430.08 GB" in text, text
    page = (await plugin.handle_api(PluginApiRequest(action="page", method="GET"), ctx2))["data"]
    assert page["today_upload"]["items"][0]["name"] == "馒头"
    assert page["today_download"]["total_gb"] == 430.08
    assert "观众" not in text  # no delta for the second site

    # 4) all notify shows full totals including both sites
    notif3 = FakeNotifications()
    ctx3 = FakeContext({"enabled": True, "notify_type": "all"}, notifications=notif3)
    res = await plugin.run(ctx3)
    assert res["notified"] and len(notif3.sent) == 1
    text3 = notif3.sent[0][1]
    assert "【馒头】" in text3 and "【观众】" in text3 and "上传量：183.09 TB" in text3, text3

    # 5) notification gateway skipped
    notif4 = FakeNotifications(skipped=True)
    ctx4 = FakeContext({"enabled": True, "notify_type": "all", "notification_enabled": False}, notifications=notif4)
    res = await plugin.run(ctx4)
    assert res["notified"] is False and res["notify_disabled"] is True and not notif4.sent, res

    # 6) scheduled while disabled -> skipped
    res = await plugin.run(FakeContext({"enabled": False}, trigger="scheduled"))
    assert res["status"] == "skipped" and res["reason"] == "disabled", res

    # 7) empty snapshots -> skipped, page has no data
    sd._config_service = lambda: FakeConfigService([])
    res = await plugin.run(FakeContext({"enabled": True}))
    assert res["status"] == "skipped" and res["reason"] == "no_sites", res
    res = await plugin.handle_api(PluginApiRequest(action="page", method="GET"), FakeContext({"enabled": True}))
    assert res["success"] and res["data"]["has_data"] is False

    # 8) fill missing: site with failed check reuses previous day's values
    sd._config_service = lambda: FakeConfigService(make_rows(now_ts, check_ok=False, upload="0 B", download="0 B"))
    ctx8 = FakeContext({"enabled": True})
    ctx8.state = ctx.state
    res = await plugin.run(ctx8)
    assert res["status"] == "completed"
    today_doc = ctx8.state.ns.data["day:" + today]
    filled = {s["site_name"]: s for s in today_doc["sites"]}["馒头"]
    assert filled["upload"] == int(180 * 1024**4) and filled.get("filled_from") == yesterday, filled

    # 9) refresh API
    sd._config_service = lambda: FakeConfigService(make_rows(now_ts))
    res = await plugin.handle_api(PluginApiRequest(action="refresh", method="POST"), FakeContext({"enabled": True}))
    assert res["success"] and res["data"]["has_data"] and len(res["data"]["sites"]) == 2, res

    # 10) normalization
    cfg = sd._normalize_config({"dashboard_type": "bad", "notify_type": "weird", "cron": ""})
    assert cfg["dashboard_type"] == "today" and cfg["notify_type"] == "" and cfg["cron"] == "0 */6 * * *"
    print("SITEDAILYSTATISTIC OK")


asyncio.run(main())
