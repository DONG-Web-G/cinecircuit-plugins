from __future__ import annotations

import asyncio
import json
import os
import re
import sqlite3
import time
from pathlib import Path
from typing import Any

from app.modules.plugins.contracts import PluginBase, PluginContext

from .manifest import manifest


# ------------------------------------------------------------------ 整理记录的剧集组（对齐 upstream LibraryScraper 3.1.3）
#
# CineCircuit 整理记录（organizer_history.media_summary）里保存了「这一季入库时选的剧集组
# （episode_group_id）」与季号。刮削插件在提交刮削任务时把该季的剧集组放进 identity_hint，
# 宿主的 metadata_service._merge_identity_hint 会保留 tmdb+tv 的 episode_group_id，
# 使刮削出的季集 NFO / 图片编排与入库时的剧集组一致。
#
# 插件网关 context.organizer.history() 不返回 media_summary，因此这里直接只读 /config/cc.db
# （与 savept / seed-upload-after-seed / magicflow 等插件的既有做法一致）。
_SEASON_RANGE_RE = re.compile(r"^S(\d{1,3})(?:\s*-\s*S?(\d{1,3}))?$", re.IGNORECASE)
_EPISODE_TOKEN_RE = re.compile(r"(?i)S(\d{1,2})E\d{1,3}")
_MAX_SEASON_SPAN = 50
_ORGANIZER_GROUP_INDEX_LIMIT = 4000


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
    config = dict(context.config or {})
    if not bool(config.get("enabled", False)):
        errors.append("请先在插件配置中开启「启用插件」")
    raw_paths = config.get("scraper_paths")
    if str(raw_paths or "").strip() and not _parse_paths(raw_paths):
        errors.append("「削刮路径」中至少填写一个有效目录")
    return errors


_FALLBACK_EXTENSIONS = frozenset(
    {
        "mkv", "mp4", "avi", "mov", "wmv", "flv", "ts", "m2ts", "rmvb", "webm",
        "mpg", "mpeg", "m4v", "iso", "strm", "vob", "asf", "3gp", "f4v", "divx",
    }
)

_SKIP_DIRECTORY_NAMES = frozenset(
    {"@eaDir", "#recycle", "$RECYCLE.BIN", "System Volume Information", ".git", "__pycache__"}
)

_TYPE_SUFFIXES = {
    "电视剧": "tv", "剧集": "tv", "tv": "tv", "series": "tv",
    "电影": "movie", "movie": "movie", "film": "movie",
}

_DEFAULT_BINDINGS = "/media1/links=local-cc-series-seed\n/media2/links=local-cc-seed"


def _media_extensions() -> frozenset[str]:
    try:
        from app.core.media_files import MEDIA_EXTENSIONS

        values = {
            str(item).casefold().lstrip(".")
            for item in MEDIA_EXTENSIONS
            if str(item).strip()
        }
        if values:
            return frozenset(values)
    except Exception:  # noqa: BLE001
        pass
    return _FALLBACK_EXTENSIONS


def _parse_paths(raw: Any) -> list[tuple[str, str]]:
    """每行一个路径，保留可选的 MP 风格 ``#电视剧/#电影`` 类型后缀。"""

    if isinstance(raw, list):
        lines = [str(value) for value in raw]
    else:
        lines = str(raw or "").splitlines()
    result: list[tuple[str, str]] = []
    for line in lines:
        text = line.strip()
        if not text or text.startswith("//"):
            continue
        media_type = ""
        path_text = text
        if text.count("#") == 1:
            head, _, tail = text.partition("#")
            marker = tail.strip()
            if head.strip() and marker:
                media_type = _TYPE_SUFFIXES.get(marker.casefold(), _TYPE_SUFFIXES.get(marker, ""))
                if media_type:
                    path_text = head.strip()
        if path_text:
            result.append((path_text.rstrip("/") or "/", media_type))
    return result


def _lexical_path(value: str | Path) -> Path:
    """按词法规范化路径，不解引用叶节点软链接（兼容软链接媒体库）。"""
    return Path(os.path.abspath(str(value)))


def _parse_bindings(raw: Any) -> list[tuple[Path, str]]:
    """解析「存储根目录=本地存储UID」映射，按根目录长度降序返回。"""

    if isinstance(raw, list):
        lines = [str(value) for value in raw]
    else:
        lines = str(raw or "").splitlines()
    bindings: list[tuple[Path, str]] = []
    for line in lines:
        text = line.strip()
        if not text or text.startswith("#") or "=" not in text:
            continue
        root_text, _, uid = text.partition("=")
        root_text = root_text.strip().strip('"')
        uid = uid.strip().strip('"')
        if not root_text or not uid:
            continue
        try:
            root = _lexical_path(root_text)
        except OSError:
            continue
        if all(existing != root for existing, _ in bindings):
            bindings.append((root, uid))
    bindings.sort(key=lambda pair: len(pair[0].parts), reverse=True)
    return bindings


def _is_excluded(path: Path, excludes: list[Path]) -> bool:
    for prefix in excludes:
        try:
            if path == prefix or path.is_relative_to(prefix):
                return True
        except Exception:  # noqa: BLE001
            continue
    return False


def _is_trickplay_name(name: str) -> bool:
    return name.casefold().endswith(".trickplay")


def _is_duplicate_error(error: Exception) -> bool:
    """CineCircuit 队列对重复刮削返回 ValueError('刮削任务未入队：duplicate')。"""

    text = str(error).strip().casefold()
    return text.endswith("duplicate") or "重复" in text or text.endswith("already_exists")


def _config_db_path() -> Path | None:
    config_dir = os.getenv("CONFIG_DIR") or "/config"
    path = Path(config_dir) / "cc.db"
    try:
        return path if path.is_file() else None
    except OSError:
        return None


def _parse_season_range(value: Any) -> list[int]:
    """把整理记录的季范围（S01 / S01-S03 / 1）展开为季号列表。"""
    text = str(value or "").strip()
    if not text:
        return []
    matched = _SEASON_RANGE_RE.match(text)
    if matched:
        begin = int(matched.group(1))
        end = int(matched.group(2) or begin)
        if end < begin or end - begin + 1 > _MAX_SEASON_SPAN:
            return []
        return list(range(begin, end + 1))
    if text.isdigit() and len(text) <= 3:
        return [int(text)]
    return []


def _target_season_from_path(path: Path) -> int | None:
    """按刮削目标路径识别所属季号（取季目录名或文件名里的 SxxExx）。"""
    name = path.stem if path.suffix else path.name
    matched = _EPISODE_TOKEN_RE.search(name)
    if matched:
        return int(matched.group(1))
    for part in reversed(path.parts[:-1]):
        season_meta = _SEASON_RANGE_RE.match(part.strip())
        if season_meta and season_meta.group(2) is None:
            return int(season_meta.group(1))
        season_word = re.search(r"(?i)^season\s*(\d{1,3})$", part.strip())
        if season_word:
            return int(season_word.group(1))
    return None


def _normalize_media_dir_text(value: str) -> str:
    """把目录名规整为可比较文本（去空白/括号/大小写、去掉年份后缀等）。"""
    text = re.sub(r"\s+", " ", str(value or "").strip())
    text = text.casefold()
    return text


_EXPLICIT_SEASON_DIR_PATTERNS = (
    re.compile(r"(?i)^season[ ._-]*(\d{1,3})$"),
    re.compile(r"^第\s*(\d{1,3})\s*季$"),
)
_SEASON_DIR_PATTERNS = (
    *_EXPLICIT_SEASON_DIR_PATTERNS,
    re.compile(r"(?i)^S(\d{1,2})$"),
)
_DELIMITED_EPISODE_RE = re.compile(r"(?i)(?<![A-Za-z0-9])S(\d{1,2})E\d{1,3}(?![A-Za-z0-9])")
_DELIMITED_SEASON_RE = re.compile(r"(?i)(?<![A-Za-z0-9])S(\d{1,2})(?:E\d{1,3})?(?![A-Za-z0-9])")
_TV_EPISODE_MARKER_RE = re.compile(r"(?i)(?:(?<![A-Za-z0-9])E\d{1,3}(?![A-Za-z0-9])|第\s*\d{1,4}\s*[集话話])")


def _explicit_season_dir_number(part: str) -> int | None:
    """目录名是否为显式 Season 目录（Season N / 第N季），返回季号。"""
    text = str(part or "").strip()
    for pattern in _EXPLICIT_SEASON_DIR_PATTERNS:
        matched = pattern.match(text)
        if matched:
            try:
                return int(matched.group(1))
            except (TypeError, ValueError):
                continue
    return None


def _season_dir_number(part: str) -> int | None:
    """目录名是否 Season 目录（Season 1 / 第1季 / S1），返回季号。"""
    text = str(part or "").strip()
    for pattern in _SEASON_DIR_PATTERNS:
        matched = pattern.match(text)
        if matched:
            try:
                return int(matched.group(1))
            except (TypeError, ValueError):
                continue
    return None


def _season_dir_key(path_str: str) -> str:
    """把整理记录/目标路径规整为「媒体目录 + 季号」键，用于跨来源比对。

    无法确定季号时返回空字符串（不默认成 S01），避免把电影路径误配到 S01 的整理记录。
    """
    raw = str(path_str or "").replace("\\", "/").strip("/")
    if not raw:
        return ""
    parts = [part for part in raw.split("/") if part]
    if not parts:
        return ""
    dirs = list(parts[:-1])
    last = parts[-1]
    stem = Path(last).stem if "." in last else last

    # 1. 优先识别显式季目录（Season N / 第N季），避免文件名里的 DTS5.1 / PS4 干扰
    season: int | None = None
    season_dir_idx: int | None = None
    for idx in range(len(dirs) - 1, -1, -1):
        num = _explicit_season_dir_number(dirs[idx])
        if num is not None:
            season = num
            season_dir_idx = idx
            break

    # 2. 其次按带分隔符边界的 SxxExx / Sxx 从文件名识别（拒绝 DTS5.1 / PS4 等误匹配）
    if season is None:
        m = _DELIMITED_EPISODE_RE.search(stem) or _DELIMITED_SEASON_RE.search(stem)
        if m:
            season = int(m.group(1))

    # 3. 兜底：若存在 Sxx 季目录，或文件名明显带剧集标记且上级为短数字季目录（如 /Show/1/E01.mkv），
    #    避免把纯数字电影目录（如 /movies/300/300.mkv）误判为季目录。
    if season is None and dirs:
        for idx in range(len(dirs) - 1, -1, -1):
            part_text = dirs[idx].strip()
            s_dir = re.match(r"(?i)^S(\d{1,2})$", part_text)
            if s_dir:
                season = int(s_dir.group(1))
                season_dir_idx = idx
                break
        if season is None and _TV_EPISODE_MARKER_RE.search(stem):
            tail_dir = dirs[-1].strip()
            if re.fullmatch(r"\d{1,2}", tail_dir) and len(dirs) >= 2:
                season = int(tail_dir)
                season_dir_idx = len(dirs) - 1

    if season is None:
        return ""

    if season_dir_idx is not None:
        media_dirs = dirs[:season_dir_idx]
    elif dirs and (
        _season_dir_number(dirs[-1]) is not None
        or (len(dirs) >= 2 and re.fullmatch(r"\d{1,2}", dirs[-1].strip()) and int(dirs[-1].strip()) == season)
    ):
        media_dirs = dirs[:-1]
    else:
        media_dirs = dirs
    media_dir = media_dirs[-1] if media_dirs else ""
    return f"{_normalize_media_dir_text(media_dir)}|S{int(season):02d}"


def _load_organizer_episode_groups() -> dict[str, dict[str, str]]:
    """读取整理记录，返回 {"媒体目录|Sxx" → {"group", "source_key", "source_id"}}（最近优先）。

    宿主 `metadata_service._merge_identity_hint` 只在
    `merged.source_key == "tmdb" and merged.media_type == "tv"` 时才保留
    `episode_group_id`，因此这里必须连同 tmdb source_id 一起带回去；
    否则宿主会把 episode_group_id 丢弃。
    """
    db_path = _config_db_path()
    if db_path is None:
        return {}
    result: dict[str, dict[str, str]] = {}
    try:
        con = sqlite3.connect(f"file:{db_path.as_posix()}?mode=ro", uri=True, timeout=2)
        try:
            rows = con.execute(
                "select destination, media_summary from organizer_history "
                "where status='success' and media_summary like '%episode_group_id%' "
                "order by created_at desc, id desc limit ?",
                (_ORGANIZER_GROUP_INDEX_LIMIT,),
            ).fetchall()
        finally:
            con.close()
    except Exception:  # noqa: BLE001
        return {}
    for destination, raw_summary in rows:
        try:
            summary = json.loads(raw_summary or "{}")
        except (TypeError, ValueError):
            continue
        if not isinstance(summary, dict):
            continue
        group = str(summary.get("episode_group_id") or "").strip()
        if not group:
            continue
        source_key = str(summary.get("source_key") or "").strip().casefold()
        source_id = str(summary.get("source_id") or "").strip()
        if not source_id:
            continue
        key = _season_dir_key(str(destination or ""))
        if key and key not in result:
            result[key] = {"group": group, "source_key": source_key or "tmdb", "source_id": source_id}
    return result


class _OrganizerGroupIndex:
    """整理记录里「媒体目录 + 季号 → 剧集组 + tmdb 身份」索引（每次运行构建一次）。"""

    def __init__(self, raw: dict[str, dict[str, str]] | None = None) -> None:
        self._raw = raw or {}

    @classmethod
    def load(cls) -> "_OrganizerGroupIndex":
        return cls(_load_organizer_episode_groups())

    def lookup(self, target: Path) -> dict[str, str]:
        """按刮削目标路径查该季的 {group, source_key, source_id}；查不到返回空 dict。"""
        if not self._raw:
            return {}
        key = _season_dir_key(str(target))
        if not key:
            return {}
        return dict(self._raw.get(key) or {})

    def group_for_path(self, target: Path) -> str:
        """按刮削目标路径查该季的 episode_group_id；没有则返回空字符串。"""
        return str(self.lookup(target).get("group") or "")

    def debug_snapshot(self) -> dict[str, int]:
        return {"entries": len(self._raw)}


def _scan_target(
    target: Path, extensions: frozenset[str], excludes: list[Path]
) -> tuple[bool, bool, list[Path]]:
    """同步遍历目标目录收集候选媒体文件（供 asyncio.to_thread 调用）。"""
    if not target.exists():
        return False, False, []
    is_file = target.is_file()
    if _is_excluded(_lexical_path(target), excludes):
        return True, is_file, []
    if is_file:
        if target.name.startswith(".") or target.suffix.casefold().lstrip(".") not in extensions:
            return True, True, []
        return True, True, [target]
    candidates: list[Path] = []
    for current, dirnames, filenames in os.walk(target, followlinks=False):
        current_path = Path(current)
        dirnames[:] = sorted(
            name
            for name in dirnames
            if name not in _SKIP_DIRECTORY_NAMES
            and not name.startswith(".")
            and not _is_trickplay_name(name)
            and not _is_excluded(_lexical_path(current_path / name), excludes)
        )
        for name in sorted(filenames):
            if name.startswith(".") or name in _SKIP_DIRECTORY_NAMES:
                continue
            candidate = current_path / name
            if candidate.suffix.casefold().lstrip(".") not in extensions:
                continue
            if _is_excluded(_lexical_path(candidate), excludes):
                continue
            candidates.append(candidate)
    return True, False, candidates


class MediaLibraryScraperPlugin(PluginBase):
    """定时对媒体库进行刮削，补齐缺失元数据和图片。"""

    manifest = manifest

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    async def run(self, context: PluginContext) -> dict[str, Any]:
        config = context.config
        if getattr(context, "trigger", "manual") == "scheduled" and not bool(
            config.get("enabled", False)
        ):
            summary = {"status": "skipped", "reason": "disabled"}
            self._save_state(context, summary)
            return summary

        entries = _parse_paths(config.get("scraper_paths"))
        if not entries:
            summary = {"status": "skipped", "reason": "no_scraper_paths"}
            self._save_state(context, summary)
            return summary

        raw_bindings = config.get("storage_bindings")
        bindings = _parse_bindings(raw_bindings)
        if not bindings:
            # 兼容旧配置：单组 root_path / storage_uid
            legacy_root = str(config.get("root_path") or "").strip()
            legacy_uid = str(config.get("storage_uid") or "").strip()
            if legacy_root and legacy_uid:
                bindings = [(_lexical_path(legacy_root), legacy_uid)]
        if not bindings:
            # 未显式配置时回退到内置默认绑定；提醒用户当前使用的是内置 UID，
            # 若本地存储 UID 不同需在插件配置里显式填写，避免静默绑定错误存储。
            context.logger.warning(
                "刮削插件使用内置默认存储绑定（UID 可能与当前本地存储不一致），"
                "建议在配置中显式填写 storage_bindings"
            )
            bindings = _parse_bindings(_DEFAULT_BINDINGS)
        if not bindings:
            summary = {"status": "error", "reason": "missing_storage_binding"}
            self._save_state(context, summary)
            return summary

        mode = str(config.get("mode") or "").strip()
        mode_ignored = bool(mode)
        if mode_ignored:
            context.logger.warning(
                "CineCircuit 刮削工作流暂不支持覆盖模式（%s），已按默认模式提交", mode
            )

        excludes = [_lexical_path(text) for text, _ in _parse_paths(config.get("exclude_paths"))]

        started = time.monotonic()
        extensions = _media_extensions()
        queued = 0
        duplicate = 0
        failed = 0
        scanned = 0
        skipped_outside = 0
        errors: list[str] = []
        outside_samples: list[str] = []
        seen: set[str] = set()
        path_diagnostics: list[dict[str, Any]] = []
        # 整理记录里的「季 → 剧集组」索引（upstream LibraryScraper 3.1.3）。
        try:
            group_index = await asyncio.to_thread(_OrganizerGroupIndex.load)
            _entries = group_index.debug_snapshot().get("entries") or 0
            if _entries:
                context.logger.info("整理记录剧集组索引：%s 条", _entries)
        except Exception:  # noqa: BLE001
            group_index = _OrganizerGroupIndex({})
            context.logger.warning("读取整理记录剧集组索引失败，已跳过剧集组沿用")

        for target_text, media_type in entries:
            target = Path(target_text)
            before = (scanned, queued, duplicate, failed, skipped_outside)
            exists, is_file, candidates = await asyncio.to_thread(
                _scan_target, target, extensions, excludes
            )
            diag: dict[str, Any] = {
                "path": target_text,
                "exists": exists,
                "is_file": is_file,
                "candidates": len(candidates),
                "scanned": 0,
                "queued": 0,
                "duplicate": 0,
                "failed": 0,
                "skipped_outside_root": 0,
            }
            if not exists:
                diag["reason"] = "path_not_found"
                path_diagnostics.append(diag)
                context.logger.warning("媒体库刮削路径不存在：%s", target_text)
                continue
            context.logger.info("开始检索目录：%s %s ...", target_text, media_type or "")
            if not candidates:
                diag["reason"] = "no_media_files"
                context.logger.info(
                    "目录 %s 下未发现媒体文件（若文件刚入库请稍后重试，或检查路径/扩展名）",
                    target_text,
                )

            for candidate in candidates:
                try:
                    normalized = _lexical_path(candidate)
                except OSError:
                    failed += 1
                    continue
                key = str(normalized)
                if key in seen:
                    continue
                seen.add(key)
                scanned += 1
                binding = next(
                    (
                        (root, uid)
                        for root, uid in bindings
                        if normalized.is_relative_to(root)
                    ),
                    None,
                )
                if binding is None:
                    skipped_outside += 1
                    if len(outside_samples) < 10:
                        outside_samples.append(str(normalized))
                    context.logger.warning("刮削路径不在任何本地存储根目录内：%s", normalized)
                    continue
                root, storage_uid = binding
                relative = normalized.relative_to(root).as_posix()
                request: dict[str, Any] = {
                    "provider_key": "local",
                    "storage_uid": storage_uid,
                    "cloud_file_id": "",
                    "relative_media_path": relative,
                    "local_strm_path": str(normalized),
                }
                if media_type:
                    request["identity_hint"] = {"media_type": media_type}
                # 电视剧沿用整理记录里的剧集组（upstream LibraryScraper 3.1.3）：
                # 让季集 NFO 与图片编排和入库时的季集顺序一致。
                # 宿主只在 source_key=tmdb 且 media_type=tv 时保留 episode_group_id，
                # 所以要把整理记录里的 tmdb source_id 一并带上。
                if media_type != "movie":
                    group_entry = group_index.lookup(normalized)
                    if group_entry.get("group"):
                        hint = request.setdefault("identity_hint", {})
                        hint["episode_group_id"] = group_entry["group"]
                        hint["source_key"] = group_entry.get("source_key") or "tmdb"
                        hint["source_id"] = group_entry.get("source_id") or ""
                        hint.setdefault("media_type", "tv")
                try:
                    await context.workflows.submit("scrape", request)
                    queued += 1
                    context.logger.info("发现刮削目标：%s", relative)
                except Exception as error:  # noqa: BLE001
                    if _is_duplicate_error(error):
                        # 已提交过同一媒体路径：队列去重属于正常跳过，不计入失败
                        duplicate += 1
                        continue
                    failed += 1
                    if len(errors) < 10:
                        errors.append(f"{relative}: {error}")
                    if failed <= 3:
                        context.logger.warning(
                            "提交刮削任务失败：%s / %s - %s",
                            relative, type(error).__name__, error,
                        )

            diag["scanned"] = scanned - before[0]
            diag["queued"] = queued - before[1]
            diag["duplicate"] = duplicate - before[2]
            diag["failed"] = failed - before[3]
            diag["skipped_outside_root"] = skipped_outside - before[4]
            if diag["candidates"] and not diag["queued"] and not diag["duplicate"]:
                diag["reason"] = "all_skipped_or_failed"
            path_diagnostics.append(diag)
            context.logger.info(
                "路径汇总 %s：媒体文件 %s，入队 %s，重复 %s，失败 %s",
                target_text, diag["candidates"], diag["queued"],
                diag["duplicate"], diag["failed"],
            )

        if not scanned:
            context.logger.info(
                "本轮未发现需要刮削的媒体文件：请确认文件已入库到削刮路径、"
                "路径配置正确且文件扩展名受支持（兜底扫描会在后续周期自动重试）"
            )

        if failed == 0:
            status = "completed"
        elif queued or duplicate:
            status = "partial"
        else:
            status = "failed"
        summary = {
            "status": status,
            "scanned_files": scanned,
            "queued": queued,
            "duplicate": duplicate,
            "updated": queued,
            "failed": failed,
            "skipped_outside_root": skipped_outside,
            "outside_samples": outside_samples,
            "path_diagnostics": path_diagnostics,
            "mode": mode or "default",
            "mode_ignored": mode_ignored,
            "duration_seconds": round(time.monotonic() - started, 2),
            "errors": errors,
            "finished_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        self._save_state(context, summary)
        context.logger.info(
            "媒体库刮削完成：扫描 %s，入队 %s，重复跳过 %s，失败 %s",
            scanned, queued, duplicate, failed,
        )
        return summary

    @staticmethod
    def _save_state(context: PluginContext, summary: dict[str, Any]) -> None:
        try:
            context.state.scoped("media-library-scraper").set("last_run", summary)
        except Exception:  # noqa: BLE001
            pass
