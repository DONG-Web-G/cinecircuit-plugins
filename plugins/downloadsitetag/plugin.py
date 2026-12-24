"""CineCircuit 下载任务分类与标签（移植自 cikezhu/MoviePilot-Plugins downloadsitetag v2.9）。

读取 CineCircuit 已保存的下载任务与下载元数据，为 qBittorrent / Transmission 任务：
- 打站点标签（可加前缀，可清理旧前缀标签）
- 打剧名标签（可加前缀）
- 为 qBittorrent 设置电影/电视/动漫分类（TV 按 TMDB genre 16 判断动漫）
- 清理 qBittorrent 中未被任何任务使用的标签
- 通过内置默认规则与自定义规则做 Tracker 域名到站点的映射
"""

from __future__ import annotations

import ast
import hashlib
import json
import time
import zlib
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
    PluginEvent,
)

from .manifest import manifest


def _required_field_errors(config: object) -> list[str]:
    values = config if isinstance(config, dict) else {}
    errors: list[str] = []
    for field in manifest.configuration_fields():
        if not field.required:
            continue
        value = values.get(field.key)
        if value is None or (isinstance(value, str) and not value.strip()) or (
            isinstance(value, (list, tuple, set, dict)) and not value
        ):
            if field.input_type in {"resource_select", "resource_multi_select", "select"}:
                errors.append(f"请选择「{field.label or field.key}」")
            else:
                errors.append(f"请填写「{field.label or field.key}」")
    return errors


def _enable_config_errors(context: PluginContext) -> list[str]:
    errors = _required_field_errors(getattr(context, "config", None))
    cfg = _normalize_config(dict(context.config or {}))
    if not cfg.get("enabled"):
        errors.append("请先在插件配置中开启「启用插件」")
    return errors

NAMESPACE = "downloadsitetag"
PLUGIN_VERSION = str(getattr(manifest, "version", "1.0.0") or "1.0.0")
LAST_RUN_KEY = "last_run"
# 任务入库后立即补打标签，不再等下一次每日定时任务。
DOWNLOAD_ADDED_EVENT = "download.added"
RUN_EVENT = "downloadsitetag.run"
DOWNLOAD_COMPLETED_EVENT = "download.completed"
RECHECK_DELAYS = (15, 60)
RECOVERY_WINDOW = 72 * 3600
CCWJ_MAGIC = b"CCWJ\x01"

DEFAULT_TRACKER_MAPPINGS_STR = "\n".join([
    "chdbits.xyz -> ptchdbits.co",
    "agsvpt.trackers.work -> agsvpt.com",
    "tracker.cinefiles.info -> audiences.me",
    "# 格式说明：tracker域名 -> 映射域名",
    "# 使用 -> 作为分隔符",
    "# 每行一个映射规则，空行和以#开头的行会被忽略",
    "# 站点管理中必须存在对应的域名才能生效",
])

DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": False,
    "run_once": False,
    "onlyonce": False,
    "enabled_tag": True,
    "enabled_media_tag": False,
    "enabled_media_recognize": False,
    "enabled_category": False,
    "enabled_del_tags": False,
    "event_delay_seconds": 15,
    "category_movie": "电影",
    "category_tv": "电视",
    "category_anime": "动漫",
    "downloaders": [],
    "cron": "5 4 * * *",
    "interval": "计划任务",
    "interval_cron": "5 4 * * *",
    "interval_time": "6",
    "interval_unit": "小时",
    "use_default_mappings": True,
    "tracker_mappings_str": DEFAULT_TRACKER_MAPPINGS_STR,
    "site_prefix": "",
    "media_prefix": "",
}

ANIME_GENRE_IDS = {16}


def _to_bool(value: Any, default: bool = False) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        text = value.strip().lower()
        if text in {"1", "true", "yes", "on", "y"}:
            return True
        if text in {"0", "false", "no", "off", "n", ""}:
            return False
    return default


def _string_list(value: Any) -> List[str]:
    if isinstance(value, str):
        items = [value]
    elif isinstance(value, (list, tuple, set)):
        items = list(value)
    else:
        items = []
    result: List[str] = []
    for item in items:
        text = str(item or "").strip()
        if text and text not in result:
            result.append(text)
    return result


def _normalize_config(raw: Any) -> Dict[str, Any]:
    cfg = dict(DEFAULT_CONFIG)
    if not isinstance(raw, dict):
        return cfg
    for key in ("enabled", "run_once", "onlyonce", "enabled_tag", "enabled_media_tag",
                "enabled_media_recognize", "enabled_category", "enabled_del_tags"):
        cfg[key] = _to_bool(raw.get(key), bool(DEFAULT_CONFIG[key]))
    for key in ("category_movie", "category_tv", "category_anime", "site_prefix", "media_prefix",
                "interval", "interval_cron", "interval_time", "interval_unit"):
        cfg[key] = str(raw.get(key) if raw.get(key) is not None else DEFAULT_CONFIG[key]).strip()
    if not cfg["category_movie"]:
        cfg["category_movie"] = "电影"
    if not cfg["category_tv"]:
        cfg["category_tv"] = "电视"
    if not cfg["category_anime"]:
        cfg["category_anime"] = "动漫"
    cfg["downloaders"] = _string_list(raw.get("downloaders"))
    try:
        delay = int(raw.get("event_delay_seconds", DEFAULT_CONFIG["event_delay_seconds"]))
    except (TypeError, ValueError):
        delay = int(DEFAULT_CONFIG["event_delay_seconds"])
    cfg["event_delay_seconds"] = max(0, min(300, delay))
    if "cron" in raw:
        cfg["cron"] = str(raw.get("cron") or "").strip()
    else:
        cfg["cron"] = DEFAULT_CONFIG["cron"]
    cfg["use_default_mappings"] = _to_bool(raw.get("use_default_mappings"), True)
    if "tracker_mappings_str" in raw and raw.get("tracker_mappings_str") is not None:
        cfg["tracker_mappings_str"] = str(raw.get("tracker_mappings_str") or "")
    return cfg


def _config_service() -> Any:
    from app.modules.config.service import ConfigService

    return ConfigService()


def _state(context: PluginContext) -> Any:
    return context.state.scoped(NAMESPACE)


# ------------------------------------------------------------------ tracker helpers
def _parse_tracker_mappings(mapping_str: str) -> Dict[str, str]:
    """解析 tracker 映射规则字符串：每行 `tracker域名 -> 映射域名`，支持 ->, →, :, ：, 空格。"""
    mappings: Dict[str, str] = {}
    if not mapping_str:
        return mappings
    for raw_line in str(mapping_str).splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        separator = None
        for sep in ("->", "→", ":", "："):
            if sep in line:
                separator = sep
                break
        if separator:
            parts = line.split(separator, 1)
            if len(parts) == 2:
                key, value = parts[0].strip(), parts[1].strip()
                if key and value:
                    mappings[key] = value
            continue
        parts = line.split()
        if len(parts) >= 2:
            mappings[parts[0].strip()] = parts[1].strip()
    return mappings


def _tracker_host(value: str) -> str:
    if not value:
        return ""
    host = str(value).strip()
    if "://" in host:
        host = host.split("://", 1)[1]
    host = host.split("/", 1)[0].split("?", 1)[0].split("#", 1)[0]
    if "@" in host:
        host = host.rsplit("@", 1)[1]
    if host.count(":") == 1:
        host = host.split(":", 1)[0]
    return host.lower().rstrip(".")


def _tracker_matches(tracker: str, rule_key: str) -> bool:
    tracker_host = _tracker_host(tracker)
    rule_host = _tracker_host(rule_key)
    if not tracker_host or not rule_host:
        return False
    return tracker_host == rule_host or tracker_host.endswith("." + rule_host)


def _decode_history_payload(payload: Any) -> Optional[Dict[str, Any]]:
    if payload is None:
        return None
    if isinstance(payload, str):
        text = payload
        # 兼容以 Python bytes 字面量（如 "b'...'"）形式存储的历史数据，
        # 需用 ast.literal_eval 还原为真实 bytes，而不是简单 encode（否则会保留 b' 前缀）。
        if text.startswith("b'") or text.startswith('b"'):
            try:
                payload = ast.literal_eval(text)
            except (ValueError, SyntaxError):
                return None
            if not isinstance(payload, (bytes, bytearray)):
                return None
    if isinstance(payload, (bytes, bytearray, memoryview)):
        raw = bytes(payload)
        try:
            if raw.startswith(CCWJ_MAGIC):
                raw = zlib.decompress(raw[len(CCWJ_MAGIC) + 8:])
            text = raw.decode("utf-8")
        except Exception:  # noqa: BLE001
            return None
    else:
        text = str(payload)
    try:
        data = json.loads(text)
    except Exception:  # noqa: BLE001
        return None
    return data if isinstance(data, dict) else None


def _media_from_payload(data: Dict[str, Any]) -> Dict[str, Any]:
    title = str(data.get("title") or data.get("name") or data.get("zh_title") or "").strip()
    media_type = str(data.get("media_type") or data.get("type") or "").strip().lower()
    if media_type not in {"movie", "tv"}:
        media_type = ""
    source_key = str(data.get("source_key") or "").strip().lower()
    source_id = str(data.get("source_id") or "").strip()
    tmdbid: Optional[int] = None
    if source_key in {"tmdb", "themoviedb"} and source_id.isdigit():
        tmdbid = int(source_id)
    elif str(data.get("tmdbid") or "").strip().isdigit():
        tmdbid = int(str(data.get("tmdbid")).strip())
    genre_ids: List[int] = []
    classification = data.get("_organizer_classification")
    refs = classification.get("genre_refs") if isinstance(classification, dict) else None
    if isinstance(refs, list):
        for ref in refs:
            if not isinstance(ref, dict):
                continue
            ref_source = str(ref.get("source_key") or "").strip().lower()
            ref_id = str(ref.get("source_id") or "").strip()
            if ref_source in {"tmdb", "themoviedb"} and ref_id.isdigit():
                value = int(ref_id)
                if value not in genre_ids:
                    genre_ids.append(value)
    if not genre_ids and isinstance(data.get("genre_ids"), list):
        for item in data.get("genre_ids"):
            try:
                genre_ids.append(int(item))
            except (TypeError, ValueError):
                continue
    site_name = str(data.get("site_name") or "").strip() or None
    return {
        "title": title,
        "media_type": media_type,
        "tmdbid": tmdbid,
        "genre_ids": genre_ids,
        "site_name": site_name,
    }


def _uid(downloader: dict) -> str:
    return str(downloader.get("uid") or downloader.get("name") or "").strip().casefold()


class _EventScope:
    """定向复查不修改无关任务，也不能用局部清单判断全局标签是否闲置。"""

    def __init__(self, targets: dict, since: int, add_only: bool):
        self.targets = targets
        self.since = since
        self.add_only = add_only
        self.missing = set(targets)
        self.unresolved = 0

    def includes(self, key: tuple, added: Any) -> bool:
        if self.since:
            return float(added or 0) >= self.since
        return key in self.targets

    def resolved(self, key: tuple, cfg: dict, site: bool, title: Optional[str]) -> None:
        self.missing.discard(key)
        if (cfg["enabled_tag"] and not site) or (cfg["enabled_media_tag"] and not title):
            self.unresolved += 1


class DownloadSiteTagPlugin(PluginBase):
    manifest = manifest
    disabled_read_actions = ("status",)
    api_action_timeouts = {"status": 15}

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

            # 停用期间宿主不会派发事件。恢复时仅补近期标签，不清理标签或变更分类。
            cfg = _normalize_config(dict(context.config or {}))
            jobs = getattr(context, "jobs", None)
            if jobs and (cfg["enabled_tag"] or cfg["enabled_media_tag"]):
                jobs.schedule_event(
                    RUN_EVENT, {"source": "enable", "since": int(time.time()) - RECOVERY_WINDOW},
                    key="recover-on-enable", delay_seconds=10, survive_restart=True,
                )

    async def on_event(self, event: PluginEvent, context: PluginContext) -> dict[str, Any]:
        cfg = _normalize_config(dict(context.config or {}))
        if not cfg["enabled"]:
            return {"status": "skipped", "reason": "disabled"}
        if not (cfg["enabled_tag"] or cfg["enabled_media_tag"] or cfg["enabled_category"]):
            return {"status": "skipped", "reason": "no_action_enabled"}
        data = event.data or {}
        if event.type == RUN_EVENT:
            return await self._run_batch(context, data)
        if event.type not in (DOWNLOAD_ADDED_EVENT, DOWNLOAD_COMPLETED_EVENT):
            return {"status": "skipped", "reason": "unsupported_event"}

        active = self._active_downloaders(cfg)
        if not active:
            return {"status": "skipped", "reason": "no_downloader"}
        requested = str(data.get("downloader_id") or data.get("downloader_name") or "").strip().casefold()
        matches = [d for d in active if not requested or requested in (_uid(d), d["name"].casefold())]
        if not matches:
            return {"status": "skipped", "reason": "downloader_not_selected"}

        delay = cfg["event_delay_seconds"]
        now = int(time.time())
        identity = str(data.get("info_hash") or data.get("hash") or data.get("task_id") or "").strip().lower()
        # 同一时间窗共享一次唤醒，每个任务单独保存，避免宿主去重丢掉后到的回执。
        window = now // min(delay, 15) if delay else time.time_ns()
        batch = f"{event.type}:{window}"
        payload = {"source": event.type, "batch": batch}
        if identity and len(matches) == 1:
            uid = _uid(matches[0])
            token = hashlib.sha256(json.dumps([uid, identity]).encode()).hexdigest()
            # title 是种子名，只有 media_title 才能作为剧名。
            receipt = {
                "uid": uid, "hash": identity,
                "site_name": str(data.get("site_name") or "").strip(),
                "title": str(data.get("media_title") or "").strip(),
            }
            try:
                _state(context).set(f"batch:{batch}:{token}", receipt, ttl_seconds=7200)
            except Exception as error:  # noqa: BLE001
                context.logger.warning("推送回执暂存失败，使用独立事件：%s", type(error).__name__)
                payload.update(batch=f"{batch}:{token}", receipt=receipt)
        else:
            # 旧版宿主或磁力任务可能暂时没有哈希，不能把回执套到其他种子上。
            payload.update(batch=f"{batch}:recent", since=now - 900)
        jobs = getattr(context, "jobs", None)
        if not jobs or not hasattr(jobs, "schedule_event"):
            return await self._run_batch(context, payload)
        scheduled = jobs.schedule_event(
            RUN_EVENT, payload, key=payload["batch"], delay_seconds=delay, survive_restart=True,
        )
        # CC 对重复键和队列已满均返回 False。只合并到已确认入队的批次。
        if not payload.get("receipt"):
            marker = f"queued:{payload['batch']}"
            try:
                if scheduled:
                    _state(context).set(marker, True, ttl_seconds=delay + 60)
                elif _state(context).get(marker):
                    return {"status": "pending", "reason": "merged"}
            except Exception as error:  # noqa: BLE001
                context.logger.warning("无法确认批次状态：%s", type(error).__name__)
        if not scheduled:
            context.logger.warning("延迟队列未接受事件，立即检查推送任务")
            return await self._run_batch(context, payload)
        return {"status": "pending", "reason": event.type, "delay_seconds": delay}

    async def _run_batch(self, context: PluginContext, data: dict) -> dict:
        batch = data.get("batch")
        since = int(data.get("since") or 0)
        if not batch and not since:  # 旧版本已经排队的事件
            return await self.run(context)
        if batch and not data.get("attempt") and not data.get("receipt"):
            try:
                _state(context).delete(f"queued:{batch}")
            except Exception as error:  # noqa: BLE001
                context.logger.warning("清除入队标记失败：%s", type(error).__name__)
        targets = {}
        if not since:
            if data.get("receipt"):
                values = [data["receipt"]]
            else:
                store = _state(context)
                values = []
                after = ""
                while True:
                    rows = store.list(prefix=f"batch:{batch}:", limit=200, after=after)
                    values.extend(row["value"] for row in rows)
                    if len(rows) < 200:
                        break
                    after = rows[-1]["key"]
            targets = {(r["uid"], r["hash"]): r for r in values}
            if not targets:
                return {"status": "skipped", "reason": "expired_batch"}

        attempt = int(data.get("attempt") or 0)
        scope = _EventScope(targets, since, data.get("source") != DOWNLOAD_ADDED_EVENT or bool(since))
        result = await self.run(context, scope=scope)
        # 初次写入后读回复核。未出现、Tracker 未就绪或写入失败均有界重试。
        pending = len(scope.missing) + scope.unresolved
        result["unresolved"] = pending
        jobs = getattr(context, "jobs", None)
        if batch and hasattr(jobs, "schedule_event") and attempt < len(RECHECK_DELAYS) and (
            pending or result.get("errors") or result.get("tags_added") or since
        ):
            delay = RECHECK_DELAYS[attempt]
            if jobs.schedule_event(
                RUN_EVENT, {**data, "attempt": attempt + 1}, key=f"{batch}:check:{attempt}",
                delay_seconds=delay, survive_restart=True,
            ):
                result["recheck_seconds"] = delay
        if pending and not result.get("recheck_seconds"):
            if result.get("status") == "completed":
                result["status"] = "partial"
            context.logger.warning("仍有 %d 个任务未找到或标签信息不足，等待后续补全", pending)
        return result

    # ------------------------------------------------------------ config helpers
    @staticmethod
    def _generate_prefixed_tag(name: str, prefix: str) -> str:
        if not name:
            return ""
        return f"{prefix}{name}" if prefix else name

    def _generate_site_tag(self, site_name: str, cfg: Dict[str, Any]) -> str:
        return self._generate_prefixed_tag(site_name, str(cfg.get("site_prefix") or ""))

    def _generate_media_tag(self, media_title: str, cfg: Dict[str, Any]) -> str:
        return self._generate_prefixed_tag(media_title, str(cfg.get("media_prefix") or ""))

    @staticmethod
    def _get_tags_to_remove_for_prefix(
        base_name: str, prefix: str, existing_tags: List[str], protected_names: Optional[List[str]] = None
    ) -> List[str]:
        """根据前缀策略，识别需要移除的旧标签（与原版一致，最长实体名优先保护）。"""
        to_remove: List[str] = []
        if not base_name or not existing_tags:
            return to_remove
        current_tag = f"{prefix}{base_name}" if prefix else base_name
        base_len = len(base_name)
        protected = [name for name in (protected_names or []) if name and name != base_name and len(name) > base_len]
        for tag in existing_tags:
            if not tag or tag == current_tag:
                continue
            if tag == base_name:
                if prefix:
                    to_remove.append(tag)
                continue
            if not tag.endswith(base_name):
                continue
            if any(tag.endswith(name) for name in protected):
                continue
            to_remove.append(tag)
        return to_remove

    def _build_tag_changes(
        self,
        cfg: Dict[str, Any],
        *,
        site_name: Optional[str] = None,
        title: Optional[str] = None,
        mtype: Optional[str] = None,
        tmdbid: Any = None,
        genre_ids: Optional[List[int]] = None,
        torrent_tags: Optional[List[str]] = None,
        torrent_cat: Optional[str] = None,
        dl_type: str = "",
        protected_names: Optional[List[str]] = None,
    ) -> Tuple[List[str], Optional[str], List[str]]:
        torrent_tags = list(torrent_tags or [])
        _tags: List[str] = []
        if cfg.get("enabled_tag") and site_name:
            _tags.append(self._generate_site_tag(site_name, cfg))
        if cfg.get("enabled_media_tag") and title:
            _tags.append(self._generate_media_tag(title, cfg))

        _cat: Optional[str] = None
        if dl_type == "qbittorrent" and cfg.get("enabled_category") and not torrent_cat and mtype:
            if mtype == "movie":
                _cat = cfg.get("category_movie") or "电影"
            elif mtype == "tv":
                genres = set(int(g) for g in (genre_ids or []) if str(g).lstrip("-").isdigit())
                if genres & ANIME_GENRE_IDS:
                    _cat = cfg.get("category_anime") or "动漫"
                else:
                    _cat = cfg.get("category_tv") or "电视"

        tags_to_remove: List[str] = []
        if torrent_tags:
            protected = list(protected_names or [])
            if site_name:
                protected.append(site_name)
            if title:
                protected.append(title)
            if cfg.get("enabled_tag") and site_name:
                tags_to_remove.extend(self._get_tags_to_remove_for_prefix(
                    site_name, str(cfg.get("site_prefix") or ""), torrent_tags, protected))
            if cfg.get("enabled_media_tag") and title:
                tags_to_remove.extend(self._get_tags_to_remove_for_prefix(
                    title, str(cfg.get("media_prefix") or ""), torrent_tags, protected))
            tags_to_remove = list(dict.fromkeys(t for t in tags_to_remove if t and t not in _tags))

        if _tags:
            existing = set(torrent_tags)
            _tags = [tag for tag in dict.fromkeys(_tags) if tag not in existing]
        return _tags, _cat, tags_to_remove

    # ------------------------------------------------------------ data sources
    def _load_sites(self) -> Tuple[List[str], Dict[str, str]]:
        names: List[str] = []
        host_map: Dict[str, str] = {}
        try:
            rows = _config_service().get_source_instances(provider="pt", redact=False)
        except Exception:  # noqa: BLE001
            rows = []
        for row in rows if isinstance(rows, list) else []:
            if not isinstance(row, dict):
                continue
            name = str(row.get("name") or "").strip()
            if not name:
                continue
            if name not in names:
                names.append(name)
            cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
            base_url = str(cfg.get("base_url") or "").strip()
            host = _tracker_host(base_url)
            if host:
                host_map[host] = name
                if host.startswith("www."):
                    host_map[host[4:]] = name
        host_map.setdefault("jackettindexers", "JackettIndexers")
        return names, host_map

    # ------------------------------------------------------------ 无历史种子识别剧名（upstream 3.3.0/3.3.1）
    @staticmethod
    def _parse_name_for_search(torrent_name: str) -> Tuple[str, str, str]:
        """从种子资源名粗略解析 (标题, 年份, 猜测类型)；解析不到标题返回空三元组。"""
        import re

        text = str(torrent_name or "").strip()
        if not text:
            return "", "", ""
        # 去掉扩展名/文件大小等后缀
        text = re.sub(r"\.(mkv|mp4|avi|ts|m2ts|iso|rmvb|webm)$", "", text, flags=re.I)
        # 常见资源命名：标题 SxxExx 或 标题.2024.1080p...
        season_episode = re.search(r"(?i)(?:^|[ ._\-\[\]])(?:S\d{1,2}(?:E\d{1,3})?|E\d{1,3})(?:$|[ ._\-\[\]])", text)
        year_match = re.search(r"(?<!\d)((?:19|20)\d{2})(?!\d)", text)
        quality_match = re.search(
            r"(?i)\b(?:2160p|1080p|720p|480p|BluRay|Blu-ray|WEB[- .]?DL|HDTV|REMUX|H\.?264|H\.?265|HEVC|x264|x265)\b",
            text,
        )
        # 年份/季集标记若出现在位置 0，往往是标题本身的一部分（如「2001太空漫游」「1984」），
        # 不能当作分隔符把标题切空。此时跳过该标记、在后面的文本里找真正的年份。
        def _is_title_part(match) -> bool:
            return match is not None and match.start() == 0

        season_pos = season_episode.start() if (season_episode and not _is_title_part(season_episode)) else None
        year_pos = year_match.start() if (year_match and not _is_title_part(year_match)) else None
        quality_pos = quality_match.start() if (quality_match and not _is_title_part(quality_match)) else None
        if year_pos is None and year_match is not None and _is_title_part(year_match):
            # 位置 0 的年份是标题的一部分：在它之后继续找真正的年份（如 2001太空漫游.1968）
            tail = year_match.end()
            more = re.search(r"(?<!\d)((?:19|20)\d{2})(?!\d)", text[tail:])
            if more:
                year_pos = tail + more.start()
                year_match = more
            else:
                year_match = None
        positions = [p for p in (season_pos, year_pos, quality_pos) if p is not None]
        cut = min(positions) if positions else None
        title = text[:cut] if cut is not None else text
        title = re.sub(r"[._]+", " ", title).strip(" -_[]【】()（）·")
        if not title:
            return "", "", ""
        year = year_match.group(1) if (year_match and year_pos is not None) else ""
        media_type = "tv" if season_pos is not None else ("movie" if year else "")
        return title, year, media_type

    async def _recognize_media_title(
        self,
        context: PluginContext,
        cfg: Dict[str, Any],
        torrent_name: str,
        torrent_tags: Optional[List[str]] = None,
    ) -> Optional[str]:
        """从种子资源名识别媒体标题（对齐 upstream 3.3.0/3.3.1）。

        识别结果按 (标题, 年份, 类型) 持久缓存（失败不缓存），后续同名资源直接复用。
        若种子已有该媒体其它语言/别名标签则沿用既有标签，避免打多语言重复标签。
        """
        title_text, year, mtype = self._parse_name_for_search(torrent_name)
        if not title_text:
            return None
        cache_key = "media-title:" + hashlib.sha256(
            json.dumps([title_text, year, mtype], ensure_ascii=False).encode("utf-8")
        ).hexdigest()[:32]
        store = None
        try:
            store = _state(context)
        except Exception:  # noqa: BLE001
            store = None
        entry = None
        if store is not None:
            try:
                entry = store.get(cache_key)
            except Exception:  # noqa: BLE001
                entry = None
        if not isinstance(entry, dict):
            entry = None
        if entry is None:
            resolved: Dict[str, Any] = {}
            try:
                # CC 的 tmdb 搜索是 /3/search/multi（电影+电视剧一起返回）。
                # 种子名能解析出类型就按类型过滤；解析不出来（mtype 为空）时不过滤类型，
                # 否则会把真正的 tv/movie 条目过滤掉。
                query_type = mtype
                result = await context.media.search(title_text, source="tmdb", count=5)
                rows = []
                if isinstance(result, dict):
                    rows = result.get("items") or result.get("results") or result.get("resources") or []
                chosen = None
                for row in rows:
                    if not isinstance(row, dict):
                        continue
                    row_type = str(row.get("media_type") or row.get("type") or "").casefold()
                    row_year = str(row.get("year") or "").strip()[:4]
                    row_title = str(row.get("title") or "").strip()
                    if not row_title:
                        continue
                    if query_type == "tv" and row_type and row_type not in ("tv", "series", "电视剧"):
                        continue
                    if query_type == "movie" and row_type and row_type not in ("movie", "电影"):
                        continue
                    if year and row_year and row_year != year:
                        continue
                    chosen = row
                    break
                if chosen:
                    # CC 的 tmdb 搜索条目（tmdb_mapping.normalize_item）没有 aliases/names 字段，
                    # 原名在 original_title 里；一并收集去重（title 自身不需要重复收录）。
                    title_value = str(chosen.get("title") or "").strip()
                    alias_candidates: List[str] = []
                    for field in ("original_title", "original_name", "aliases", "names"):
                        value = chosen.get(field)
                        if isinstance(value, (list, tuple)):
                            alias_candidates.extend(str(x).strip() for x in value if str(x).strip())
                        elif value:
                            alias_candidates.append(str(value).strip())
                    names: List[str] = []
                    for name in alias_candidates:
                        if name and name != title_value and name not in names:
                            names.append(name)
                    resolved = {"title": title_value, "names": names}
            except Exception as error:  # noqa: BLE001
                context.logger.debug("无历史种子识别剧名失败：%s - %s", torrent_name[:60], error)
                return None
            if not resolved.get("title"):
                return None
            # 一条缓存一个 state key，使用宿主 set_cache 的总量预算（避免单值 256KiB 上限），
            # 宿主不支持 set_cache 时退化为普通 set（单条很小，不会超限）。
            if store is not None:
                try:
                    write_cache = getattr(store, "set_cache", None)
                    if callable(write_cache):
                        write_cache(
                            cache_key,
                            resolved,
                            prefix="media-title:",
                            max_entries=2000,
                            max_bytes=4 * 1024 * 1024,
                            ttl_seconds=30 * 86400,
                        )
                    else:
                        store.set(cache_key, resolved, ttl_seconds=30 * 86400)
                except Exception:  # noqa: BLE001
                    pass
            entry = resolved
        if not isinstance(entry, dict) or not entry.get("title"):
            return None
        title = str(entry["title"])
        existing = set(torrent_tags or [])
        for alias in [title, *entry.get("names", [])]:
            if alias in existing or self._generate_media_tag(alias, cfg) in existing:
                return alias
        return title

    def _load_history(self) -> dict[tuple[str, str], dict]:
        history = {}
        try:
            from sqlalchemy import text

            with _config_service().session_factory() as session:
                rows = session.execute(text(
                    "SELECT external_id, downloader_id, payload FROM download_task_metadata"
                )).mappings().all()
        except Exception:  # noqa: BLE001
            return history
        for row in rows:
            hash_value = str(row.get("external_id") or "").strip().lower()
            if not hash_value:
                continue
            data = _decode_history_payload(row.get("payload"))
            if not data:
                continue
            try:
                uid = str(row.get("downloader_id") or "").strip().casefold()
                history[uid, hash_value] = _media_from_payload(data)
            except Exception:  # noqa: BLE001
                continue
        return history

    def _active_downloaders(self, cfg: Dict[str, Any]) -> List[Dict[str, Any]]:
        try:
            rows = _config_service().get_downloaders(redact=False)
        except Exception:  # noqa: BLE001
            return []
        items = rows.get("items") if isinstance(rows, dict) else rows
        selected = {name.casefold() for name in cfg.get("downloaders") or []}
        result: List[Dict[str, Any]] = []
        for item in items if isinstance(items, list) else []:
            if not isinstance(item, dict) or item.get("enabled") is False:
                continue
            dtype = str(item.get("type") or "").strip().lower()
            if dtype not in {"qbittorrent", "transmission"}:
                continue
            conf = item.get("config") if isinstance(item.get("config"), dict) else {}
            base_url = str(conf.get("base_url") or "").strip()
            if not base_url:
                continue
            name = str(item.get("name") or item.get("uid") or "").strip()
            uid = str(item.get("uid") or "").strip()
            if selected and name.casefold() not in selected and uid.casefold() not in selected:
                continue
            merged = dict(item)
            merged.update(conf)
            merged["name"] = name
            merged["type"] = dtype
            result.append(merged)
        return result

    def _build_mappings(self, cfg: Dict[str, Any]) -> Dict[str, str]:
        mappings: Dict[str, str] = {}
        if cfg.get("use_default_mappings", True):
            mappings.update(_parse_tracker_mappings(DEFAULT_TRACKER_MAPPINGS_STR))
        custom = str(cfg.get("tracker_mappings_str") or "")
        if custom.strip() and custom.strip() != DEFAULT_TRACKER_MAPPINGS_STR.strip():
            mappings.update(_parse_tracker_mappings(custom))
        return mappings

    @staticmethod
    def _match_site(domain: str, host_map: Dict[str, str]) -> Optional[str]:
        host = _tracker_host(domain)
        if not host:
            return None
        if host in host_map:
            return host_map[host]
        for site_host, site_name in host_map.items():
            if host == site_host or host.endswith("." + site_host) or site_host.endswith("." + host):
                return site_name
        # 注册域级回退：仅当共享同一注册域（最后两段）的候选唯一时才返回，
        # 避免多个站点共用注册域时误打标签。
        tail = ".".join(host.split(".")[-2:])
        if tail.count(".") == 1:
            matches = [
                site_name
                for site_host, site_name in host_map.items()
                if ".".join(site_host.split(".")[-2:]) == tail
            ]
            if len(set(matches)) == 1:
                return matches[0]
        return None

    def _site_from_trackers(self, trackers: List[str], mappings: Dict[str, str], host_map: Dict[str, str]) -> Optional[str]:
        for tracker in trackers:
            if not tracker:
                continue
            domain = ""
            for key, mapped in mappings.items():
                if _tracker_matches(tracker, key):
                    domain = mapped
                    break
            if not domain:
                domain = _tracker_host(tracker)
            site_name = self._match_site(domain, host_map)
            if site_name:
                return site_name
        return None

    # ------------------------------------------------------------ qBittorrent
    @staticmethod
    async def _qb_request(client: Any, method: str, path: str, *, data: Optional[Dict[str, Any]] = None, params: Optional[Dict[str, Any]] = None) -> Any:
        if method == "GET":
            response = await client.get(path, params=params)
        else:
            response = await client.post(path, data=data or {})
        if response.status_code >= 400:
            raise RuntimeError(f"{path} 返回 HTTP {response.status_code}")
        return response

    async def _qb_trackers(self, client: Any, torrent_hash: str) -> List[str]:
        response = await self._qb_request(client, "GET", "/api/v2/torrents/trackers", params={"hash": torrent_hash})
        try:
            rows = response.json()
        except Exception:  # noqa: BLE001
            return []
        urls: List[str] = []
        for item in rows or []:
            if not isinstance(item, dict) or not item.get("url"):
                continue
            try:
                tier = int(item.get("tier", -1))
            except (TypeError, ValueError):
                tier = -1
            if tier >= 0:
                urls.append(str(item.get("url")))
        return urls

    async def _apply_qb(
        self,
        client: Any,
        torrent_hash: str,
        tags: List[str],
        category: Optional[str],
        tags_to_remove: List[str],
        stats: Dict[str, Any],
        created_categories: set,
    ) -> None:
        if tags:
            await self._qb_request(client, "POST", "/api/v2/torrents/addTags", data={
                "hashes": torrent_hash, "tags": ",".join(tags),
            })
            stats["tags_added"] += len(tags)
        if tags_to_remove:
            await self._qb_request(client, "POST", "/api/v2/torrents/removeTags", data={
                "hashes": torrent_hash, "tags": ",".join(tags_to_remove),
            })
            stats["tags_removed"] += len(tags_to_remove)
        if category:
            try:
                await self._qb_request(client, "POST", "/api/v2/torrents/setCategory", data={
                    "hashes": torrent_hash, "category": category,
                })
            except Exception:
                if category not in created_categories:
                    await self._qb_request(client, "POST", "/api/v2/torrents/createCategory", data={"category": category})
                    created_categories.add(category)
                await self._qb_request(client, "POST", "/api/v2/torrents/setCategory", data={
                    "hashes": torrent_hash, "category": category,
                })
            stats["categories_set"] += 1

    async def _del_unused_qb(self, client: Any, torrents: Optional[List[Dict[str, Any]]] = None) -> int:
        if torrents is None:
            response = await self._qb_request(client, "GET", "/api/v2/torrents/info")
            torrents = response.json()
        # 不完整的清单无法证明任何标签未被使用，尤其不能把请求失败当成空下载器。
        if not isinstance(torrents, list) or any(
            not isinstance(item, dict) or not isinstance(item.get("tags"), str) for item in torrents
        ):
            raise ValueError("qB 任务标签清单不完整，已取消清理")
        if not torrents:
            return 0
        response = await self._qb_request(client, "GET", "/api/v2/torrents/tags")
        all_tags = response.json()
        if not isinstance(all_tags, list) or not all(
            isinstance(tag, str) and tag.strip() and "," not in tag for tag in all_tags
        ):
            raise ValueError("qB 标签列表无效，已取消清理")
        used: set = set()
        for torrent in torrents:
            raw = str(torrent.get("tags") or "")
            for tag in raw.split(","):
                tag = tag.strip()
                if tag:
                    used.add(tag)
        unused = [str(tag) for tag in all_tags if str(tag) not in used]
        if not unused:
            return 0
        await self._qb_request(client, "POST", "/api/v2/torrents/deleteTags", data={"tags": ",".join(unused)})
        return len(unused)

    async def _process_qb(
        self, context: PluginContext, cfg: Dict[str, Any], downloader: Dict[str, Any], history: dict[tuple[str, str], dict],
        site_names: List[str], host_map: Dict[str, str], mappings: Dict[str, str],
        errors: List[str], scope: Optional[_EventScope] = None,
    ) -> Dict[str, Any]:
        from app.modules.downloads.adapters.qbittorrent import QbittorrentAdapter

        stats: Dict[str, Any] = {
            "name": downloader.get("name"), "type": "qbittorrent", "torrents": 0, "tagged": 0,
            "tags_added": 0, "categories_set": 0, "tags_removed": 0, "unused_tags_removed": 0,
            "errors": [],
        }
        adapter = QbittorrentAdapter(downloader, timeout=20)
        async with adapter.client() as client:
            await adapter.authenticate(client)
            response = await self._qb_request(client, "GET", "/api/v2/torrents/info")
            torrents = response.json()
            if not isinstance(torrents, list) or not all(isinstance(t, dict) for t in torrents):
                raise ValueError("qB 任务列表无效")
            torrents.sort(key=lambda t: float(t.get("added_on") or 0))
            uid = _uid(downloader)
            indexers = {self._generate_site_tag(name, cfg) for name in site_names} | {"JackettIndexers"}
            dispose_history: Dict[Tuple[Any, Any], Dict[str, Any]] = {}
            created_categories: set = set()
            for torrent in torrents:
                try:
                    torrent_hash = str(torrent.get("hash") or "").strip()
                    if not torrent_hash:
                        continue
                    size = torrent.get("size")
                    name = torrent.get("name")
                    key = (size, name) if size and name else None
                    tags = [tag.strip() for tag in str(torrent.get("tags") or "").split(",") if tag.strip()]
                    category = str(torrent.get("category") or "").strip()
                    identity = (uid, torrent_hash.lower())
                    media = history.get(identity) or history.get(("", identity[1]))
                    if media:
                        if key:
                            dispose_history[key] = media
                    elif key and key in dispose_history:
                        media = dict(dispose_history[key])
                        media["site_name"] = None
                    else:
                        media = {}
                    if scope and not scope.includes(identity, torrent.get("added_on")):
                        continue
                    stats["torrents"] += 1
                    site_name = media.get("site_name") or None
                    has_site = bool(indexers.intersection(tags))
                    if has_site or not cfg["enabled_tag"]:
                        site_name = None
                    elif not site_name:
                        try:
                            trackers = await self._qb_trackers(client, torrent_hash)
                            site_name = self._site_from_trackers(trackers, mappings, host_map)
                        except Exception as error:  # noqa: BLE001
                            # Tracker 暂不可用时仍要独立处理剧名与分类。
                            message = f"读取 Tracker 失败：{type(error).__name__}"
                            if len(errors) < 20:
                                errors.append(message)
                            if len(stats["errors"]) < 20:
                                stats["errors"].append(message)
                    media_title = media.get("title")
                    if not media_title and cfg.get("enabled_media_tag") and cfg.get("enabled_media_recognize"):
                        media_title = await self._recognize_media_title(context, cfg, str(name or ""), tags)
                        if media_title:
                            media = dict(media or {})
                            media["title"] = media_title
                    _tags, _cat, tags_to_remove = self._build_tag_changes(
                        cfg, site_name=site_name, title=media_title, mtype=media.get("media_type"),
                        tmdbid=media.get("tmdbid"), genre_ids=media.get("genre_ids"),
                        torrent_tags=tags, torrent_cat=category or None, dl_type="qbittorrent",
                        protected_names=site_names,
                    )
                    if scope:
                        # 旧前缀迁移只在完整扫描中执行，避免复查时误删已有标签。
                        tags_to_remove = []
                        scope.resolved(identity, cfg, has_site or bool(site_name), media_title)
                    if not _cat and not _tags and not tags_to_remove:
                        continue
                    await self._apply_qb(client, torrent_hash, _tags, _cat, tags_to_remove, stats, created_categories)
                    stats["tagged"] += 1
                except Exception as error:  # noqa: BLE001
                    message = f"{downloader.get('name')} / {str(torrent.get('name') or '')[:60]}：{error}"
                    if len(errors) < 20:
                        errors.append(message)
                    if len(stats["errors"]) < 20:
                        stats["errors"].append(message)
            if not scope and cfg.get("enabled_del_tags"):
                try:
                    stats["unused_tags_removed"] = await self._del_unused_qb(client)
                except Exception as error:  # noqa: BLE001
                    message = f"{downloader.get('name')} 清理未使用标签失败：{error}"
                    if len(errors) < 20:
                        errors.append(message)
                    stats["errors"].append(message)
        return stats

    # ------------------------------------------------------------ Transmission
    @staticmethod
    def _tr_label_list(labels: Any) -> List[str]:
        if isinstance(labels, str):
            return [item.strip() for item in labels.split(",") if item.strip()]
        if isinstance(labels, (list, tuple)):
            return [str(item).strip() for item in labels if str(item).strip()]
        return []

    @staticmethod
    def _tr_trackers(torrent: Dict[str, Any]) -> List[str]:
        result = []
        for tracker in torrent.get("trackers") or []:
            if not isinstance(tracker, dict):
                continue
            try:
                tier = int(tracker.get("tier", 0) or 0)
            except (TypeError, ValueError):
                tier = 0
            announce = str(tracker.get("announce") or "").strip()
            if tier >= 0 and announce:
                result.append(announce)
        return result

    async def _process_tr(
        self, context: PluginContext, cfg: Dict[str, Any], downloader: Dict[str, Any], history: dict[tuple[str, str], dict],
        site_names: List[str], host_map: Dict[str, str], mappings: Dict[str, str],
        errors: List[str], scope: Optional[_EventScope] = None,
    ) -> Dict[str, Any]:
        from app.modules.downloads.adapters.transmission import TransmissionAdapter

        stats: Dict[str, Any] = {
            "name": downloader.get("name"), "type": "transmission", "torrents": 0, "tagged": 0,
            "tags_added": 0, "categories_set": 0, "tags_removed": 0, "unused_tags_removed": 0,
            "errors": [],
        }
        adapter = TransmissionAdapter(downloader, timeout=20)
        async with adapter.client() as client:
            arguments = await adapter.rpc(client, {
                "method": "torrent-get",
                "arguments": {"fields": ["id", "hashString", "name", "totalSize", "addedDate", "labels", "trackers"]},
            })
            torrents = [t for t in (arguments.get("torrents") or []) if isinstance(t, dict)]
            torrents.sort(key=lambda t: float(t.get("addedDate") or 0))
            uid = _uid(downloader)
            indexers = {self._generate_site_tag(name, cfg) for name in site_names} | {"JackettIndexers"}
            dispose_history: Dict[Tuple[Any, Any], Dict[str, Any]] = {}
            for torrent in torrents:
                try:
                    torrent_hash = str(torrent.get("hashString") or "").strip()
                    if not torrent_hash:
                        continue
                    size = torrent.get("totalSize")
                    name = torrent.get("name")
                    key = (size, name) if size and name else None
                    labels = self._tr_label_list(torrent.get("labels"))
                    identity = (uid, torrent_hash.lower())
                    media = history.get(identity) or history.get(("", identity[1]))
                    if media:
                        if key:
                            dispose_history[key] = media
                    elif key and key in dispose_history:
                        media = dict(dispose_history[key])
                        media["site_name"] = None
                    else:
                        media = {}
                    if scope and not scope.includes(identity, torrent.get("addedDate")):
                        continue
                    stats["torrents"] += 1
                    site_name = media.get("site_name") or None
                    has_site = bool(indexers.intersection(labels))
                    if has_site or not cfg["enabled_tag"]:
                        site_name = None
                    elif not site_name:
                        site_name = self._site_from_trackers(self._tr_trackers(torrent), mappings, host_map)
                    media_title = media.get("title")
                    if not media_title and cfg.get("enabled_media_tag") and cfg.get("enabled_media_recognize"):
                        media_title = await self._recognize_media_title(context, cfg, str(name or ""), labels)
                    _tags, _cat, tags_to_remove = self._build_tag_changes(
                        cfg, site_name=site_name, title=media_title, mtype=media.get("media_type"),
                        tmdbid=media.get("tmdbid"), genre_ids=media.get("genre_ids"),
                        torrent_tags=labels, torrent_cat=None, dl_type="transmission",
                        protected_names=site_names,
                    )
                    if scope:
                        # 旧前缀迁移只在完整扫描中执行，避免复查时误删已有标签。
                        tags_to_remove = []
                        scope.resolved(identity, cfg, has_site or bool(site_name), media_title)
                    if not _tags and not tags_to_remove:
                        continue
                    merged_labels = list(dict.fromkeys(labels + _tags))
                    if tags_to_remove:
                        remove_set = set(tags_to_remove)
                        merged_labels = [label for label in merged_labels if label not in remove_set]
                    if merged_labels == labels:
                        continue
                    await adapter.rpc(client, {
                        "method": "torrent-set",
                        "arguments": {"ids": [torrent.get("id")], "labels": merged_labels},
                    })
                    stats["tagged"] += 1
                    stats["tags_added"] += len(_tags)
                    stats["tags_removed"] += len(tags_to_remove)
                except Exception as error:  # noqa: BLE001
                    message = f"{downloader.get('name')} / {str(torrent.get('name') or '')[:60]}：{error}"
                    if len(errors) < 20:
                        errors.append(message)
                    if len(stats["errors"]) < 20:
                        stats["errors"].append(message)
        return stats

    # ------------------------------------------------------------ run
    async def run(self, context: PluginContext, *, scope: Optional[_EventScope] = None) -> Dict[str, Any]:
        cfg = _normalize_config(dict(context.config or {}))
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        if trigger == "scheduled":
            if not cfg["enabled"]:
                # 未启用时定时唤醒返回 idle，宿主不写入运行记录
                return {"status": "idle", "reason": "disabled"}
            # run_once（一次性任务）由宿主以 trigger="scheduled" 触发，
            # 此时不应被 cron 留空（禁用定时）的 no_schedule 门控拦下。
            if not cfg["cron"] and not cfg["run_once"]:
                return {"status": "idle", "reason": "no_schedule"}

        downloaders = self._active_downloaders(cfg)
        if scope and scope.targets:
            uids = {uid for uid, _ in scope.targets}
            downloaders = [d for d in downloaders if _uid(d) in uids]
        if scope and scope.add_only:
            cfg["enabled_category"] = False
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if not downloaders:
            record = {"time": now, "trigger": trigger, "downloaders": [], "tagged": 0, "torrents": 0, "errors": []}
            self._save_last_run(context, record)
            context.logger.warning("下载任务分类与标签：未找到可用的 qBittorrent / Transmission 下载器")
            if trigger == "scheduled":
                return {"status": "idle", "reason": "no_downloader"}
            return {"status": "completed", "downloaders": 0, "torrents": 0, "tagged": 0, "errors": []}

        history = self._load_history()
        if scope:
            for key, receipt in scope.targets.items():
                media = dict(history.get(key) or {})
                for field in ("site_name", "title"):
                    if not media.get(field) and receipt.get(field):
                        media[field] = receipt[field]
                if media:
                    history[key] = media
        site_names, host_map = self._load_sites()
        mappings = self._build_mappings(cfg)
        errors: List[str] = []
        per_downloader: List[Dict[str, Any]] = []
        for downloader in downloaders:
            try:
                if downloader.get("type") == "qbittorrent":
                    stat = await self._process_qb(context, cfg, downloader, history, site_names, host_map, mappings, errors, scope)
                else:
                    stat = await self._process_tr(context, cfg, downloader, history, site_names, host_map, mappings, errors, scope)
            except Exception as error:  # noqa: BLE001
                message = f"{downloader.get('name')}：{error}"
                if len(errors) < 20:
                    errors.append(message)
                context.logger.error(f"下载任务分类与标签处理 {message}")
                stat = {
                    "name": downloader.get("name"), "type": downloader.get("type"), "torrents": 0,
                    "tagged": 0, "tags_added": 0, "categories_set": 0, "tags_removed": 0,
                    "unused_tags_removed": 0, "errors": [message],
                }
            per_downloader.append(stat)
            context.logger.info(
                f"下载任务分类与标签 {stat['name']}：任务 {stat['torrents']}，处理 {stat['tagged']}，"
                f"新增标签 {stat['tags_added']}，设置分类 {stat['categories_set']}，"
                f"移除旧标签 {stat['tags_removed']}，删除未使用标签 {stat['unused_tags_removed']}"
            )
        totals = {
            "tagged": sum(int(s.get("tagged") or 0) for s in per_downloader),
            "torrents": sum(int(s.get("torrents") or 0) for s in per_downloader),
            "tags_added": sum(int(s.get("tags_added") or 0) for s in per_downloader),
            "categories_set": sum(int(s.get("categories_set") or 0) for s in per_downloader),
            "tags_removed": sum(int(s.get("tags_removed") or 0) for s in per_downloader),
            "unused_tags_removed": sum(int(s.get("unused_tags_removed") or 0) for s in per_downloader),
        }
        record = {"time": now, "trigger": trigger, "downloaders": per_downloader, "errors": errors, **totals}
        self._save_last_run(context, record)
        status = "completed"
        if errors:
            status = "partial" if totals["tagged"] or any(not row["errors"] for row in per_downloader) else "failed"
        return {"status": status, "downloaders": len(per_downloader), **totals, "errors": errors}

    def _save_last_run(self, context: PluginContext, record: Dict[str, Any]) -> None:
        try:
            _state(context).set(LAST_RUN_KEY, record)
        except Exception:  # noqa: BLE001
            pass

    # ------------------------------------------------------------ API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(request.action or "").strip().lower()
        if action == "status":
            cfg = _normalize_config(dict(context.config or {}))
            last_run = None
            try:
                last_run = _state(context).get(LAST_RUN_KEY)
            except Exception:  # noqa: BLE001
                last_run = None
            try:
                available = [str(item.get("name") or "") for item in self._active_downloaders(cfg)]
            except Exception:  # noqa: BLE001
                available = []
            return {
                "success": True,
                "message": "",
                "data": {
                    "config": cfg,
                    "last_run": last_run if isinstance(last_run, dict) else None,
                    "available_downloaders": available,
                },
            }
        raise KeyError(f"未知操作：{action}")
