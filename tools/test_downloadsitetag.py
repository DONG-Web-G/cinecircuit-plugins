"""Local harness for downloadsitetag plugin."""
from __future__ import annotations

import asyncio
import json
import pathlib
import sys
import types
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CC = ROOT / "mp-ref" / "cc-ref"
sys.path.insert(0, str(ROOT / "plugins"))


def _pkg(name, path=None):
    mod = types.ModuleType(name)
    if path is not None:
        mod.__path__ = [str(path)]
    mod.__package__ = name
    sys.modules[name] = mod
    return mod


_pkg("app", CC)
_pkg("app.modules", CC / "modules")
_pkg("app.modules.plugins", CC / "modules" / "plugins")
_pkg("app.extensions", CC / "extensions")
_pkg("app.modules.downloads")
_pkg("app.modules.downloads.adapters")

if not (CC / "modules/plugins/contracts.py").exists():
    contracts = _pkg("app.modules.plugins.contracts")
    contracts.PluginBase = object
    contracts.PluginApiRequest = contracts.PluginContext = contracts.PluginEvent = types.SimpleNamespace
    contracts.PluginManifest = types.SimpleNamespace(
        from_dict=lambda data: types.SimpleNamespace(**data, configuration_fields=lambda: [])
    )

from app.modules.plugins.contracts import PluginApiRequest  # noqa: E402

import downloadsitetag.plugin as dst  # noqa: E402
from downloadsitetag.plugin import DownloadSiteTagPlugin  # noqa: E402


class FakeStateNS:
    def __init__(self):
        self.data = {}

    def get(self, key):
        return self.data.get(key)

    def list(self, *, prefix, limit, after):
        keys = sorted(k for k in self.data if k.startswith(prefix) and k > after)
        return [{"key": k, "value": self.data[k]} for k in keys[:limit]]

    def set(self, key, value, ttl_seconds=None):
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


class FakeContext:
    def __init__(self, config=None, trigger="manual"):
        self.config = config or {}
        self.state = FakeState()
        self.logger = FakeLogger()
        self.trigger = trigger


class FakeResp:
    def __init__(self, status_code=200, payload=None):
        self.status_code = status_code
        self._payload = payload

    def json(self):
        return self._payload


class FakeQbClient:
    def __init__(self, state):
        self.state = state

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    async def get(self, path, params=None):
        if path == "/api/v2/torrents/info":
            return FakeResp(200, self.state["torrents"])
        if path == "/api/v2/torrents/trackers":
            return FakeResp(200, self.state.get("trackers", {}).get((params or {}).get("hash"), []))
        if path == "/api/v2/torrents/tags":
            return FakeResp(200, list(self.state.get("tags", [])))
        raise AssertionError("unexpected GET " + path)

    async def post(self, path, data=None):
        data = dict(data or {})
        self.state.setdefault("posts", []).append((path, data))
        target = next((t for t in self.state["torrents"] if t.get("hash") == data.get("hashes")), None)
        if path == "/api/v2/torrents/addTags" and target is not None:
            existing = [x for x in str(target.get("tags") or "").split(",") if x]
            for tag in str(data.get("tags") or "").split(","):
                if tag and tag not in existing:
                    existing.append(tag)
            target["tags"] = ",".join(existing)
        if path == "/api/v2/torrents/removeTags" and target is not None:
            drop = set(str(data.get("tags") or "").split(","))
            target["tags"] = ",".join(x for x in str(target.get("tags") or "").split(",") if x and x not in drop)
        if path == "/api/v2/torrents/setCategory":
            missing = self.state.setdefault("missing_categories", set())
            if data.get("category") in missing:
                return FakeResp(400, None)
            if target is not None:
                target["category"] = data.get("category")
            return FakeResp(200, None)
        if path == "/api/v2/torrents/createCategory":
            self.state.setdefault("missing_categories", set()).discard(data.get("category"))
            return FakeResp(200, None)
        return FakeResp(200, None)


class FakeQbittorrentAdapter:
    def __init__(self, downloader, timeout=20, **kw):
        self.state = downloader["_state"]

    def client(self):
        return FakeQbClient(self.state)

    async def authenticate(self, client):
        self.state["authed"] = True


class FakeTrClient:
    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False


class FakeTransmissionAdapter:
    def __init__(self, downloader, timeout=20, **kw):
        self.state = downloader["_state"]

    def client(self):
        return FakeTrClient()

    async def rpc(self, client, payload):
        self.state.setdefault("rpcs", []).append(payload)
        if payload["method"] == "torrent-get":
            return {"torrents": self.state["torrents"]}
        if payload["method"] == "torrent-set":
            return {}
        raise AssertionError("unexpected rpc " + payload["method"])


qb_mod = _pkg("app.modules.downloads.adapters.qbittorrent")
qb_mod.QbittorrentAdapter = FakeQbittorrentAdapter
tr_mod = _pkg("app.modules.downloads.adapters.transmission")
tr_mod.TransmissionAdapter = FakeTransmissionAdapter


class FakeConfigService:
    def __init__(self, downloaders, sites):
        self.downloaders = downloaders
        self.sites = sites

    def get_downloaders(self, redact=False):
        assert redact is False
        return {"active_id": "d1", "items": self.downloaders}

    def get_source_instances(self, *, provider="pt", redact=False):
        assert provider == "pt" and redact is False
        return self.sites


SITES = [
    {"uid": "s1", "name": "馒头", "enabled": True, "config": {"base_url": "https://kp.m-team.cc/"}},
    {"uid": "s2", "name": "观众", "enabled": True, "config": {"base_url": "https://audiences.me/"}},
    {"uid": "s3", "name": "AGS", "enabled": True, "config": {"base_url": "https://agsvpt.com/"}},
]


async def main():
    plugin = DownloadSiteTagPlugin()

    # 1) tracker mapping parsing
    maps = dst._parse_tracker_mappings("chdbits.xyz -> ptchdbits.co\n# comment\nfoo.com: bar.net\nbaz.org → qux.io\nx.y z.w\n")
    assert maps == {"chdbits.xyz": "ptchdbits.co", "foo.com": "bar.net", "baz.org": "qux.io", "x.y": "z.w"}, maps
    assert dst._tracker_matches("https://tracker.cinefiles.info/announce", "tracker.cinefiles.info")
    assert not dst._tracker_matches("https://nottracker.cinefiles.info.evil/announce", "tracker.cinefiles.info")

    # 2) prefix tag cleanup
    remove = plugin._get_tags_to_remove_for_prefix("馒头", "", ["馒头", "旧-馒头", "超级馒头", "其他"], ["超级馒头"])
    assert remove == ["旧-馒头"], remove
    remove2 = plugin._get_tags_to_remove_for_prefix("馒头", "站-", ["馒头", "站-馒头", "旧-馒头", "超级馒头"], ["超级馒头"])
    assert remove2 == ["馒头", "旧-馒头"], remove2

    # 3) decode history payload (CCWJ compressed)
    raw = json.dumps({"title": "冰剑的魔术师将要统一世界", "media_type": "tv", "year": "2023", "source_key": "tmdb", "source_id": "200777", "site_name": "馒头", "_organizer_classification": {"genre_refs": [{"source_key": "tmdb", "source_id": "16", "name": "动画"}, {"source_key": "tmdb", "source_id": "18"}]}}, ensure_ascii=False).encode("utf-8")
    packed = b"CCWJ\x01" + len(raw).to_bytes(8, "big") + zlib.compress(raw)
    decoded = dst._decode_history_payload(packed)
    assert decoded and decoded["title"] == "冰剑的魔术师将要统一世界"
    media = dst._media_from_payload(decoded)
    assert media == {"title": "冰剑的魔术师将要统一世界", "media_type": "tv", "tmdbid": 200777, "genre_ids": [16, 18], "site_name": "馒头"}, media
    assert dst._decode_history_payload("{bad") is None

    # 4) build_tag_changes
    cfg = dst._normalize_config({"enabled": True, "enabled_tag": True, "enabled_media_tag": True, "enabled_category": True, "site_prefix": "站-", "media_prefix": "剧-"})
    tags, cat, rem = plugin._build_tag_changes(cfg, site_name="馒头", title="三体", mtype="tv", genre_ids=[16], torrent_tags=["剧-旧三体", "站-旧馒头"], dl_type="qbittorrent", protected_names=["超级馒头"])
    assert tags == ["站-馒头", "剧-三体"] and cat == "动漫" and set(rem) == {"剧-旧三体", "站-旧馒头"}, (tags, cat, rem)
    tags, cat, rem = plugin._build_tag_changes(cfg, site_name="馒头", title="某剧", mtype="tv", genre_ids=[18], dl_type="qbittorrent")
    assert cat == "电视" and tags == ["站-馒头", "剧-某剧"] and rem == []
    tags, cat, rem = plugin._build_tag_changes(cfg, site_name="馒头", title="流浪地球", mtype="movie", dl_type="qbittorrent")
    assert cat == "电影"
    tags, cat, rem = plugin._build_tag_changes(cfg, site_name="馒头", title="流浪地球", mtype="movie", torrent_cat="已有分类", dl_type="qbittorrent")
    assert cat is None
    tags, cat, rem = plugin._build_tag_changes(cfg, site_name="馒头", title="流浪地球", mtype="movie", dl_type="transmission")
    assert cat is None and tags == ["站-馒头", "剧-流浪地球"]

    # 5) full qB + TR run
    qb_state = {
        "torrents": [
            {"hash": "h1", "name": "冰剑 S02E11", "size": 1000, "added_on": 1, "tags": "", "category": ""},
            {"hash": "h2", "name": "冷门资源", "size": 2000, "added_on": 2, "tags": "", "category": "已有分类"},
            {"hash": "h3", "name": "已有站点标签", "size": 3000, "added_on": 3, "tags": "馒头", "category": ""},
            {"hash": "h4", "name": "三体 S01", "size": 4000, "added_on": 4, "tags": "旧-馒头", "category": ""},
            {"hash": "h5", "name": "自定义规则命中", "size": 5000, "added_on": 5, "tags": "", "category": ""},
        ],
        "trackers": {"h2": [{"tier": 0, "url": "https://tracker.cinefiles.info/announce"}]},
        "tags": ["馒头", "观众", "旧-馒头", "未用标签"],
        "missing_categories": {"新电影分类"},
    }
    tr_state = {
        "torrents": [
            {"id": 7, "hashString": "tr1", "name": "流浪地球", "totalSize": 9000, "addedDate": 1, "labels": ["旧标签"], "trackers": [{"tier": 0, "announce": "https://agsvpt.trackers.work/announce"}]},
            {"id": 8, "hashString": "tr2", "name": "无信息种子", "totalSize": 9001, "addedDate": 2, "labels": [], "trackers": [{"tier": 0, "announce": "https://unknown.example.org/announce"}]},
        ],
    }
    downloaders = [
        {"uid": "d1", "name": "qBittorrent", "type": "qbittorrent", "enabled": True, "config": {"base_url": "http://127.0.0.1:8989", "username": "admin", "password": "x", "_state": qb_state}},
        {"uid": "d2", "name": "Transmission1", "type": "transmission", "enabled": True, "config": {"base_url": "http://127.0.0.1:9113", "username": "admin", "password": "x", "_state": tr_state}},
        {"uid": "d3", "name": "禁用下载器", "type": "qbittorrent", "enabled": False, "config": {"base_url": "http://x"}},
    ]
    dst._config_service = lambda: FakeConfigService(downloaders, SITES)
    history = {
        "h1": {"title": "冰剑的魔术师将要统一世界", "media_type": "tv", "tmdbid": 200777, "genre_ids": [16], "site_name": "馒头"},
        "h4": {"title": "三体", "media_type": "tv", "tmdbid": 123, "genre_ids": [18], "site_name": "馒头"},
        "h5": {"title": "流浪地球", "media_type": "movie", "tmdbid": 535167, "genre_ids": [], "site_name": "观众"},
        "tr1": {"title": "流浪地球", "media_type": "movie", "tmdbid": 535167, "genre_ids": [], "site_name": None},
    }
    plugin._load_history = lambda: {("d2" if k.startswith("tr") else "d1", k): v for k, v in history.items()}
    cfg = {
        "enabled": True, "enabled_tag": True, "enabled_media_tag": True, "enabled_category": True,
        "enabled_del_tags": True, "site_prefix": "", "media_prefix": "", "downloaders": [],
        "category_movie": "新电影分类", "category_tv": "电视", "category_anime": "动漫",
        "cron": "5 4 * * *", "use_default_mappings": True,
        "tracker_mappings_str": "custom.tracker.org -> audiences.me",
    }
    ctx = FakeContext(cfg)
    res = await plugin.run(ctx)
    assert res["status"] == "completed" and res["downloaders"] == 2, res
    print("run result:", {k: res[k] for k in ("torrents", "tagged", "tags_added", "categories_set", "tags_removed", "unused_tags_removed")}, res["errors"])
    posts = qb_state["posts"]
    by_hash = {}
    for path, data in posts:
        if "hashes" in data:
            by_hash.setdefault(data["hashes"], []).append((path, data))
    # h1: add site + media tags, set category anime
    assert ("/api/v2/torrents/addTags", {"hashes": "h1", "tags": "馒头,冰剑的魔术师将要统一世界"}) in by_hash["h1"], by_hash
    assert ("/api/v2/torrents/setCategory", {"hashes": "h1", "category": "动漫"}) in by_hash["h1"]
    # h2: tracker mapping -> 观众 site tag; category exists so no setCategory
    assert ("/api/v2/torrents/addTags", {"hashes": "h2", "tags": "观众"}) in by_hash["h2"]
    assert not any(p == "/api/v2/torrents/setCategory" for p, _ in by_hash["h2"])
    # h3: already has known site tag 馒头, no metadata/title -> skipped entirely
    assert "h3" not in by_hash, by_hash.get("h3")
    # h4: remove old prefix tag, add site tag, set category tv
    assert ("/api/v2/torrents/removeTags", {"hashes": "h4", "tags": "旧-馒头"}) in by_hash["h4"]
    assert ("/api/v2/torrents/addTags", {"hashes": "h4", "tags": "馒头,三体"}) in by_hash["h4"]
    assert ("/api/v2/torrents/setCategory", {"hashes": "h4", "category": "电视"}) in by_hash["h4"]
    # h5: category_movie doesn't exist -> createCategory then setCategory
    assert ("/api/v2/torrents/createCategory", {"category": "新电影分类"}) in posts
    assert ("/api/v2/torrents/setCategory", {"hashes": "h5", "category": "新电影分类"}) in by_hash["h5"]
    assert by_hash["h5"].count(("/api/v2/torrents/setCategory", {"hashes": "h5", "category": "新电影分类"})) == 2
    # custom mapping takes effect (override defaults)
    assert ("/api/v2/torrents/deleteTags", {"tags": "旧-馒头,未用标签"}) in posts, posts
    # TR: tr1 labels merged with site tag from mapping + media tag
    tr_sets = [r for r in tr_state["rpcs"] if r["method"] == "torrent-set"]
    assert len(tr_sets) == 1 and tr_sets[0]["arguments"]["ids"] == [7], tr_sets
    assert tr_sets[0]["arguments"]["labels"] == ["旧标签", "AGS", "流浪地球"], tr_sets[0]
    # tr2: unknown tracker, no metadata -> skipped
    stats_rows = {row["name"]: row for row in ctx.state.ns.data["last_run"]["downloaders"]}
    assert stats_rows["qBittorrent"]["tagged"] == 4 and stats_rows["qBittorrent"]["unused_tags_removed"] == 2, stats_rows
    assert stats_rows["Transmission1"]["tagged"] == 1 and stats_rows["Transmission1"]["torrents"] == 2, stats_rows
    last = ctx.state.ns.data["last_run"]
    assert last["tagged"] == 5 and last["tags_removed"] == 1, last

    # 6) scheduled gating
    res = await plugin.run(FakeContext({"enabled": False}, trigger="scheduled"))
    assert res["status"] == "idle" and res["reason"] == "disabled", res
    res = await plugin.run(FakeContext({"enabled": True, "cron": ""}, trigger="scheduled"))
    assert res["status"] == "idle" and res["reason"] == "no_schedule", res

    # 7) downloader filter by name
    ctx_f = FakeContext({"enabled": True, "downloaders": ["Transmission1"], "enabled_media_tag": False, "enabled_tag": True})
    tr_state["rpcs"].clear()
    tr_state["torrents"] = tr_state["torrents"][:1]
    res = await plugin.run(ctx_f)
    assert res["downloaders"] == 1 and res["torrents"] == 1, res

    # 8) status API
    res = await plugin.handle_api(PluginApiRequest(action="status", method="GET"), ctx)
    assert res["success"] and res["data"]["config"]["cron"] == "5 4 * * *", res
    assert res["data"]["last_run"]["tagged"] == 5, res["data"]["last_run"]
    assert res["data"]["available_downloaders"] == ["qBittorrent", "Transmission1"], res["data"]

    # 9) normalize config edge cases
    c = dst._normalize_config({"cron": "", "tracker_mappings_str": "a -> b", "downloaders": "qB", "use_default_mappings": "false"})
    assert c["cron"] == "" and c["downloaders"] == ["qB"] and c["tracker_mappings_str"] == "a -> b" and c["use_default_mappings"] is False
    c = dst._normalize_config({})
    assert c["cron"] == "5 4 * * *" and c["category_movie"] == "电影" and c["enabled_tag"] is True
    await test_events(plugin, qb_state, cfg)
    print("DOWNLOADSITETAG OK")


class FakeJobs:
    def __init__(self):
        self.queue = {}

    def schedule_event(self, event_type, data, *, key, delay_seconds, survive_restart):
        assert survive_restart
        if key in self.queue:
            return False
        self.queue[key] = (delay_seconds, dst.PluginEvent(type=event_type, data=data))
        return True

    def pop(self, expected_delay):
        delay, event = self.queue.pop(next(iter(self.queue)))
        assert delay == expected_delay, delay
        return event


async def test_events(plugin, qb, cfg):
    from unittest.mock import patch
    ctx = FakeContext({**cfg, "downloaders": ["d1"], "event_delay_seconds": 5}, "event")
    ctx.jobs = FakeJobs()
    plugin._load_history = lambda: {("d2", "a"): {"site_name": "错误站点"}}
    qb.update(torrents=[], posts=[], trackers={})

    def submit(identity, **extra):
        data = dict(downloader_id="d1", info_hash=identity, title="资源名", **extra)
        return dst.PluginEvent(type="download.added", data=data)

    def torrent(identity, added=1):
        return dict(hash=identity, tags="我的标签", category="", added_on=added)

    # 同批第二个种子还不可见，CC 的下载元数据已被清理。
    with patch.object(dst.time, "time", return_value=1000000):
        await plugin.on_event(submit("A", site_name="观众", media_title="甲"), ctx)
        await plugin.on_event(submit("B", site_name="馒头", media_title="乙"), ctx)
    assert len(ctx.jobs.queue) == 1
    a, b, c = torrent("a"), torrent("b"), torrent("c")
    qb["torrents"] = [a, c]
    r = await plugin.on_event(ctx.jobs.pop(5), ctx)
    assert r["tags_added"] == 2 and r["unresolved"] == 1 and a["tags"] == "我的标签,观众,甲", r
    qb["torrents"].append(b)
    r = await DownloadSiteTagPlugin().on_event(ctx.jobs.pop(15), ctx)
    assert r["unresolved"] == 0 and b["tags"] == "我的标签,馒头,乙", r
    r = await plugin.on_event(ctx.jobs.pop(60), ctx)
    assert not ctx.jobs.queue and not r["tags_added"]
    assert len(qb["posts"]) == 2 and c["tags"] == "我的标签"

    # Tracker 请求失败不阻断剧名。复查时只补缺失的站点。
    await plugin.on_event(submit("c", media_title="丙"), ctx)
    with patch.object(plugin, "_qb_trackers", side_effect=RuntimeError("timeout")):
        r = await plugin.on_event(ctx.jobs.pop(5), ctx)
    assert r["unresolved"] == 1 and c["tags"] == "我的标签,丙", r
    qb["trackers"]["c"] = [{"tier": 0, "url": "https://tracker.cinefiles.info/announce"}]
    r = await plugin.on_event(ctx.jobs.pop(15), ctx)
    assert c["tags"] == "我的标签,丙,观众", r
    await plugin.on_event(ctx.jobs.pop(60), ctx)
    assert not ctx.jobs.queue

    # 永久缺失最多重试两次。禁用、未选择的下载器不入队。
    await plugin.on_event(submit("not-visible"), ctx)
    for delay in (5, 15, 60):
        r = await plugin.on_event(ctx.jobs.pop(delay), ctx)
        assert r["unresolved"] == 1
    assert not ctx.jobs.queue
    event = submit("a")
    event.data["downloader_id"] = "d2"
    assert (await plugin.on_event(event, ctx))["reason"] == "downloader_not_selected"
    assert (await plugin.on_event(submit("a"), FakeContext()))["reason"] == "disabled"

    # 没有收到新增事件时，完成通知和重新启用均可补漏，不改分类或清理全局标签。
    ctx.config["enabled_media_tag"] = False
    d, e = torrent("d"), torrent("e", dst.time.time() - 60)
    qb["torrents"] = [d, e]
    qb["trackers"]["d"] = qb["trackers"]["e"] = qb["trackers"]["c"]
    qb["posts"].clear()
    await plugin.on_lifecycle("enable", ctx)
    r = await plugin.on_event(ctx.jobs.pop(10), ctx)
    assert e["tags"] == "我的标签,观众" and d["tags"] == "我的标签", r
    await plugin.on_event(dst.PluginEvent(type="download.completed", data=submit("d").data), ctx)
    await plugin.on_event(ctx.jobs.pop(5), ctx)
    await plugin.on_event(ctx.jobs.pop(15), ctx)
    assert not ctx.jobs.queue and d["tags"] == "我的标签,观众"
    assert len(qb["posts"]) == 2 and all(p.endswith("/addTags") for p, _ in qb["posts"])


    # 宿主无法排队时不能把它当作已合并。写入回执成功但未生效时再次补标签。
    f = torrent("f")
    qb["torrents"].append(f)
    with patch.object(ctx.jobs, "schedule_event", return_value=False):
        r = await plugin.on_event(submit("f", site_name="观众"), ctx)
    assert r["tags_added"] == 1 and f["tags"] == "我的标签,观众"
    f["tags"] = "我的标签"
    await plugin.on_event(submit("f", site_name="观众"), ctx)
    await plugin.on_event(ctx.jobs.pop(5), ctx)
    f["tags"] = "我的标签"
    await plugin.on_event(ctx.jobs.pop(15), ctx)
    assert f["tags"] == "我的标签,观众"
    await plugin.on_event(ctx.jobs.pop(60), ctx)
    assert not ctx.jobs.queue


if __name__ == "__main__":
    asyncio.run(main())
