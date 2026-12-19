"""验证 seedcleaner adapter 直采路径：tracker/content_path 字段正确喂给 engine.normalize_torrent。"""
from __future__ import annotations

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

from seedcleaner.engine import CleanEngine  # noqa: E402
from seedcleaner.plugin import _tr_state  # noqa: E402


def build_engine():
    cfg = {
        "enabled": True,
        "cron": "*/30 * * * *",
        "notify": True,
        "protect_tags": ["保种"],
        "global_exclude_regex": "",
        "only_completed": True,
        "rules": [
            {
                "id": "tracker_rule",
                "name": "注销红种",
                "enabled": True,
                "tracker_msg_regex": "unregistered|not registered|已删除",
                "states": ["seeding", "error"],
                "require_transferred": False,
                "allow_incomplete": True,
                "delete_files": True,
            }
        ],
        "disk_guard": {},
    }
    return CleanEngine(cfg)


def test_qb_tracker_and_content_path():
    engine = build_engine()
    # 模拟 qBittorrent /api/v2/torrents/info 原始行
    raw = {
        "hash": "a" * 40,
        "name": "Movie.2024",
        "save_path": "/downloads",
        "content_path": "/downloads/Movie.2024",
        "size": 100 * 1024 ** 3,
        "ratio": 1.0,
        "added_on": 1700000000,
        "completion_on": 1700000100,
        "state": "uploading",
        "tracker": "https://tracker.example.com/announce",
        "tracker_msg": "unregistered torrent",
        "category": "",
        "tags": "保种",
        "progress": 1.0,
        "upspeed": 0,
        "dlspeed": 0,
        "error": "",
    }
    t = engine.normalize_torrent(raw, "qb")
    assert t.tracker == "https://tracker.example.com/announce", t.tracker
    assert "unregistered" in t.tracker_msg, t.tracker_msg
    assert t.content_path == "/downloads/Movie.2024", t.content_path
    assert t.state == "seeding", t.state
    print("qb tracker:", t.tracker, "| msg:", t.tracker_msg, "| content:", t.content_path)


def test_qb_trackerstats_message():
    engine = build_engine()
    # tracker 消息来自 trackerStats 的 lastAnnounceResult
    raw = {
        "hash": "b" * 40,
        "name": "Dead.Torrent",
        "save_path": "/downloads",
        "content_path": "/downloads/Dead.Torrent",
        "size": 50 * 1024 ** 3,
        "ratio": 0.5,
        "added_on": 1700000000,
        "completion_on": 1700000100,
        "state": "error",
        "tracker": "",
        "trackerStats": [
            {"host": "tracker.example.com", "lastAnnounceResult": "unregistered torrent"}
        ],
        "category": "",
        "tags": "",
        "progress": 1.0,
        "upspeed": 0,
        "dlspeed": 0,
    }
    t = engine.normalize_torrent(raw, "qb")
    assert t.tracker == "https://tracker.example.com", t.tracker
    assert "unregistered" in t.tracker_msg, t.tracker_msg
    # 命中 tracker_msg_regex 规则
    plan = engine.plan({"qb": {"torrents": [t], "free_space": 100 * 1024 ** 3}})
    assert plan.to_dict()["candidate_count"] == 1, plan.to_dict()
    print("trackerStats msg matched:", t.tracker_msg, "| candidates:", plan.to_dict()["candidate_count"])


def test_tr_status_mapping():
    # Transmission status 数字码映射
    assert _tr_state({"status": 0}) == "stopped"
    assert _tr_state({"status": 6}) == "seeding"
    assert _tr_state({"status": 4}) == "downloading"
    assert _tr_state({"status": 1}) == "checkingdl"
    # engine 归一化
    engine = build_engine()
    raw = {
        "hashString": "c" * 40,
        "name": "TV.Show",
        "downloadDir": "/tr",
        "status": 6,
        "percentDone": 1.0,
        "totalSize": 10 * 1024 ** 3,
        "addedDate": 1700000000,
        "doneDate": 1700000100,
        "labels": ["保种"],
        "trackerStats": [{"announce": "https://tr.example.com/announce"}],
        "uploadRatio": 2.0,
        "rateUpload": 0,
        "rateDownload": 0,
        "error": 0,
        "errorString": "",
    }
    raw["state"] = _tr_state(raw)  # 模拟 _prepare
    t = engine.normalize_torrent(raw, "tr")
    assert t.state == "seeding", t.state
    assert t.tracker == "https://tr.example.com/announce", t.tracker
    assert t.tags == ["保种"], t.tags
    print("tr state:", t.state, "| tracker:", t.tracker, "| tags:", t.tags)


if __name__ == "__main__":
    test_qb_tracker_and_content_path()
    test_qb_trackerstats_message()
    test_tr_status_mapping()
    print("ALL TRACKER TESTS OK")
