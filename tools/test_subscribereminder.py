"""Local harness for subscribereminder plugin."""
from __future__ import annotations

import asyncio
import pathlib
import sys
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

import subscribereminder.plugin as sr  # noqa: E402
from subscribereminder.plugin import SubscribeReminderPlugin  # noqa: E402


class FakeStateNS:
    def __init__(self):
        self.data = {}

    def get(self, key):
        return self.data.get(key)

    def set(self, key, value):
        self.data[key] = value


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


class FakeMedia:
    def __init__(self, mapping):
        self.mapping = mapping
        self.calls = []

    async def detail(self, source, payload):
        self.calls.append((source, dict(payload)))
        return self.mapping.get((source, str(payload.get("source_id"))), {})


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
    def __init__(self, config=None, media=None, notifications=None, trigger="manual"):
        self.config = config or {}
        self.state = FakeState()
        self.logger = FakeLogger()
        self.media = media or FakeMedia({})
        self.notifications = notifications or FakeNotifications()
        self.trigger = trigger


class FakeConfigService:
    def __init__(self, subs):
        self.subs = subs

    def get_subscriptions(self, owner_user_id=None):
        return list(self.subs)


async def main():
    today = datetime.now().date().isoformat()
    tomorrow = (datetime.now().date() + timedelta(days=1)).isoformat()
    subs = [
        {"title": "雪中悍刀行", "year": 2026, "season": 1, "media_type": "tv", "source_key": "tmdb", "source_id": "297921", "poster": "p.jpg", "backdrop": "b.jpg"},
        {"title": "流浪地球", "year": 2019, "media_type": "movie", "source_key": "tmdb", "source_id": "535167", "poster": "p2.jpg"},
        {"title": "明天才播", "year": 2025, "season": 2, "media_type": "tv", "source_key": "tmdb", "source_id": "888", "poster": ""},
        {"title": "未上映电影", "year": 2027, "media_type": "movie", "source_key": "tmdb", "source_id": "999"},
    ]
    media = FakeMedia({
        ("tmdb", "297921"): {"seasons": [
            {"season_number": 1, "episodes": [
                {"episode_number": 4, "air_date": today},
                {"episode_number": 3, "air_date": today},
                {"episode_number": 5, "air_date": tomorrow},
            ]},
        ]},
        ("tmdb", "888"): {"episodes": [{"season_number": 2, "episode_number": 1, "air_date": tomorrow}]},
        ("tmdb", "535167"): {"release_date": today},
        ("tmdb", "999"): {"release_date": tomorrow},
    })
    notif = FakeNotifications()
    ctx = FakeContext({
        "enabled": True, "cron": "0 9 * * *", "subtype": ["movie", "tv"],
        "msgtype": "Plugin", "notification_enabled": True,
    }, media=media, notifications=notif)
    sr._config_service = lambda: FakeConfigService(subs)
    plugin = SubscribeReminderPlugin()

    res = await plugin.run(ctx)
    assert res["status"] == "completed", res
    assert res["tv_count"] == 1 and res["movie_count"] == 1, res
    assert res["subscriptions"] == 4, res
    assert notif.sent == [
        ("电视剧更新", "📺︎雪中悍刀行 (2026) S01E03-E04\n"),
        ("电影更新", "📽︎流浪地球 (2019)\n"),
    ], notif.sent
    # media payload checks
    tv_call = [c for c in media.calls if c[1]["source_id"] == "297921"][0]
    assert tv_call[0] == "tmdb" and tv_call[1]["media_type"] == "tv" and tv_call[1]["include_seasons"] is True
    mv_call = [c for c in media.calls if c[1]["source_id"] == "535167"][0]
    assert mv_call[1]["media_type"] == "movie"
    last = ctx.state.scoped("subscribereminder").get("last_run")
    assert last and last["today"] == today and last["sent"] == 2, last

    # status API
    res = await plugin.handle_api(PluginApiRequest(action="status", method="GET"), ctx)
    assert res["success"] and res["data"]["config"]["cron"] == "0 9 * * *", res
    assert res["data"]["last_run"]["movie_count"] == 1
    assert res["data"]["subscription_count"] == 4

    # scheduled with plugin disabled -> idle
    ctx_off = FakeContext({"enabled": False}, media=media, notifications=FakeNotifications(), trigger="scheduled")
    res = await plugin.run(ctx_off)
    assert res["status"] == "idle" and res["reason"] == "disabled", res

    # scheduled with plugin enabled -> runs
    ctx_on = FakeContext({"enabled": True, "subtype": "tv"}, media=media, notifications=FakeNotifications(), trigger="scheduled")
    res = await plugin.run(ctx_on)
    assert res["status"] == "completed" and res["tv_count"] == 1 and res["movie_count"] == 0, res

    # subtype filter only movie
    ctx_movie = FakeContext({"enabled": True, "subtype": ["movie"]}, media=media, notifications=FakeNotifications())
    res = await plugin.run(ctx_movie)
    assert res["movie_count"] == 1 and res["tv_count"] == 0, res

    # notification disabled returns skipped flag from gateway
    notif_skip = FakeNotifications(skipped=True)
    ctx_skip = FakeContext({"enabled": True, "notification_enabled": False}, media=media, notifications=notif_skip)
    res = await plugin.run(ctx_skip)
    assert res["sent"] == 0 and res["notify_disabled"] and not notif_skip.sent, res
    ctx_skip.config["notification_enabled"] = True
    res = await plugin.run(ctx_skip)
    assert res["sent"] == 0 and res["skipped"] == 2, res

    # batching: 9 tv items -> 2 batches (8 + 1)
    many = [{"title": f"剧集{i}", "year": 2026, "season": 1, "media_type": "tv", "source_key": "tmdb", "source_id": str(1000 + i)} for i in range(9)]
    mapping = {("tmdb", str(1000 + i)): {"seasons": [{"season_number": 1, "episodes": [{"episode_number": 1, "air_date": today}]}]} for i in range(9)}
    notif2 = FakeNotifications()
    ctx_many = FakeContext({"enabled": True, "subtype": ["tv"]}, media=FakeMedia(mapping), notifications=notif2)
    sr._config_service = lambda: FakeConfigService(many)
    res = await plugin.run(ctx_many)
    assert res["tv_count"] == 9 and res["sent"] == 2 and len(notif2.sent) == 2, res
    assert notif2.sent[0][1].count("\n") == 8 and notif2.sent[1][1].count("\n") == 1

    # defaults when config empty
    cfg = sr._normalize_config({})
    assert cfg["enabled"] is False and cfg["subtype"] == ["movie", "tv"] and cfg["cron"] == "0 9 * * *" and cfg["notification_enabled"] is True
    print("SUBSCRIBEREMINDER OK")


asyncio.run(main())
