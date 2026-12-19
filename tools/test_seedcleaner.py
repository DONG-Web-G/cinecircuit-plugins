"""Local harness for seedcleaner plugin."""
from __future__ import annotations

import asyncio
import pathlib
import sys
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

from seedcleaner.engine import CleanEngine  # noqa: E402
from seedcleaner.plugin import SeedCleanerPlugin, _effective_config, _task_to_raw, _config_payload  # noqa: E402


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
    def info(self, *a, **k):
        pass

    def warning(self, *a, **k):
        pass

    def error(self, *a, **k):
        pass


class FakeContext:
    def __init__(self, config=None):
        self.config = config or {}
        self.state = FakeState()
        self.logger = FakeLogger()


async def main():
    plugin = SeedCleanerPlugin()
    ctx = FakeContext({"enabled": True, "cron": "*/30 * * * *"})
    # templates
    res = await plugin.handle_api(PluginApiRequest(action="templates", method="GET"), ctx)
    assert len(res["data"]) == 4
    res = await plugin.handle_api(PluginApiRequest(action="templates_import", method="POST", payload={"ids": ["ratio_or_time"]}), ctx)
    assert res["success"] and len(res["data"]["rules"]) == 1, res
    cfg = _effective_config(ctx)
    print("rules:", [r["name"] for r in cfg["rules"]])
    # regex test
    res = await plugin.handle_api(PluginApiRequest(action="regex_test", method="POST", payload={"pattern": "-(HDArea|EPiC)$", "text": "Movie.2024-HDArea"}), ctx)
    assert res["data"]["valid"] and res["data"]["matched"], res
    # engine plan with sample torrents
    engine = CleanEngine(cfg)
    raw1 = _task_to_raw({"hash": "a" * 40, "name": "Movie.2024-HDArea", "save_path": "/downloads", "size": 100 * 1024**3, "ratio": 2.5, "seed_hours": 80, "added_on": 0, "upload_speed": 0, "progress": 100, "state": "uploading", "tags": ""}, "qbittorrent", 0)
    raw1["tags"] = "已整理"
    raw2 = _task_to_raw({"hash": "b" * 40, "name": "Keep.Me", "save_path": "/downloads", "size": 50 * 1024**3, "ratio": 3, "seed_hours": 100, "added_on": 0, "upload_speed": 0, "progress": 100, "state": "uploading", "tags": "保种"}, "qbittorrent", 0)
    t1 = engine.normalize_torrent(raw1, "qb")
    t2 = engine.normalize_torrent(raw2, "qb")
    plan = engine.plan({"qb": {"torrents": [t1, t2], "free_space": 500 * 1024**3}})
    print("plan:", plan.to_dict()["candidate_count"], plan.errors)
    assert plan.to_dict()["candidate_count"] == 1
    # config save roundtrip
    payload = _config_payload(cfg)
    res = await plugin.handle_api(PluginApiRequest(action="config", method="POST", payload=payload), ctx)
    assert res["success"] and len(res["data"]["rules"]) == 1
    res = await plugin.handle_api(PluginApiRequest(action="history", method="GET"), ctx)
    assert res["data"] == []
    print("OK")


asyncio.run(main())
