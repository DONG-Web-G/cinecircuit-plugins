"""Local harness for ptdepilermp plugin."""
from __future__ import annotations

import asyncio
import json
import pathlib
import sys
import time
import types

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

from app.modules.plugins.contracts import PluginApiRequest  # noqa: E402

from ptdepilermp.plugin import PtDepilerPlugin  # noqa: E402


SAMPLE = [
    {
        "uid": "s1",
        "name": "馒头",
        "enabled": True,
        "config": {
            "base_url": "https://kp.m-team.cc/",
            "last_check": {
                "ok": True,
                "checked_at": time.time(),
                "data": {"uploaded": "183.09 TB", "downloaded": "9.42 TB", "ratio": "19.429", "bonus": "272990.2"},
            },
        },
    },
    {
        "uid": "s2",
        "name": "观众",
        "enabled": True,
        "config": {"base_url": "https://audiences.me/", "last_check": {"ok": False, "message": "cookie expired"}},
    },
    {"uid": "s3", "name": "disabled-site", "enabled": False, "config": {}},
]


class FakeConfigService:
    def get_source_instances(self, provider="pt", redact=False):
        return SAMPLE


mod = types.ModuleType("app.modules.config")
mod.__path__ = []
pkg_config = types.ModuleType("app.modules.config.service")
pkg_config.ConfigService = FakeConfigService
sys.modules["app.modules.config"] = mod
sys.modules["app.modules.config.service"] = pkg_config


class FakeLogger:
    def info(self, *a, **k):
        pass

    def warning(self, *a, **k):
        pass

    def error(self, *a, **k):
        pass

    def debug(self, *a, **k):
        pass


class FakeStateNS:
    def __init__(self):
        self.data = {}

    def set(self, key, value):
        self.data[key] = value

    def get(self, key):
        return self.data.get(key)


class FakeState:
    def scoped(self, ns):
        return FakeStateNS()


class FakeContext:
    def __init__(self, config=None, trigger="manual"):
        self.config = config or {}
        self.trigger = trigger
        self.logger = FakeLogger()
        self.state = FakeState()


async def main():
    plugin = PtDepilerPlugin()
    ctx = FakeContext({"cron": "", "donor_sites": "观众\n"})
    req = PluginApiRequest(action="page", method="GET")
    res = await plugin.handle_api(req, ctx)
    data = res["data"]
    print(json.dumps(data["summary"], ensure_ascii=False))
    for row in data["rows"]:
        print(row["site_name"], row["status"], row["current_level"], row["retained_level"], row["summary"], len(row["levels"]))
    assert data["summary"]["all"] == 2
    assert data["rows"][1]["status"] == "retained"  # donor site
    assert data["rows"][0]["stale"] is False
    run = await plugin.run(ctx)
    print("run:", run["status"], run["site_count"])
    skipped = await plugin.run(FakeContext({"cron": ""}, trigger="scheduled"))
    assert skipped["status"] == "skipped"
    print("OK")


asyncio.run(main())
