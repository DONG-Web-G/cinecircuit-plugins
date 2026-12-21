from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any

from app.modules.plugins.contracts import PluginBase, PluginContext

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
    errors = _required_field_errors(context.config)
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
            root = Path(root_text).resolve()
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
        if not str(raw_bindings or "").strip():
            # 未显式配置时回退到内置默认绑定；提醒用户当前使用的是内置 UID，
            # 若本地存储 UID 不同需在插件配置里显式填写，避免静默绑定错误存储。
            context.logger.warning(
                "刮削插件使用内置默认存储绑定（UID 可能与当前本地存储不一致），"
                "建议在配置中显式填写 storage_bindings"
            )
        bindings = _parse_bindings(raw_bindings or _DEFAULT_BINDINGS)
        if not bindings:
            # 兼容旧配置：单组 root_path / storage_uid
            legacy_root = str(config.get("root_path") or "").strip()
            legacy_uid = str(config.get("storage_uid") or "").strip()
            if legacy_root and legacy_uid:
                bindings = [(Path(legacy_root).resolve(), legacy_uid)]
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

        excludes = [Path(text).resolve() for text, _ in _parse_paths(config.get("exclude_paths"))]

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

        for target_text, media_type in entries:
            target = Path(target_text)
            before = (scanned, queued, duplicate, failed, skipped_outside)
            diag: dict[str, Any] = {
                "path": target_text,
                "exists": target.exists(),
                "is_file": target.is_file() if target.exists() else False,
                "candidates": 0,
                "scanned": 0,
                "queued": 0,
                "duplicate": 0,
                "failed": 0,
                "skipped_outside_root": 0,
            }
            if not target.exists():
                diag["reason"] = "path_not_found"
                path_diagnostics.append(diag)
                context.logger.warning("媒体库刮削路径不存在：%s", target_text)
                continue
            context.logger.info("开始检索目录：%s %s ...", target_text, media_type or "")
            candidates: list[Path] = []
            if target.is_file():
                candidates.append(target)
            else:
                for current, dirnames, filenames in os.walk(target, followlinks=False):
                    current_path = Path(current)
                    dirnames[:] = sorted(
                        name
                        for name in dirnames
                        if name not in _SKIP_DIRECTORY_NAMES
                        and not name.startswith(".")
                        and not _is_trickplay_name(name)
                        and not _is_excluded((current_path / name).resolve(), excludes)
                    )
                    for name in sorted(filenames):
                        if name.startswith(".") or name in _SKIP_DIRECTORY_NAMES:
                            continue
                        candidate = current_path / name
                        if candidate.suffix.casefold().lstrip(".") not in extensions:
                            continue
                        if _is_excluded(candidate.resolve(), excludes):
                            continue
                        candidates.append(candidate)

            diag["candidates"] = len(candidates)
            if not candidates:
                diag["reason"] = "no_media_files"
                context.logger.info(
                    "目录 %s 下未发现媒体文件（若文件刚入库请稍后重试，或检查路径/扩展名）",
                    target_text,
                )

            for candidate in candidates:
                try:
                    resolved = candidate.resolve()
                except OSError:
                    failed += 1
                    continue
                key = str(resolved)
                if key in seen:
                    continue
                seen.add(key)
                scanned += 1
                binding = next(
                    (
                        (root, uid)
                        for root, uid in bindings
                        if resolved.is_relative_to(root)
                    ),
                    None,
                )
                if binding is None:
                    skipped_outside += 1
                    if len(outside_samples) < 10:
                        outside_samples.append(str(resolved))
                    context.logger.warning("刮削路径不在任何本地存储根目录内：%s", resolved)
                    continue
                root, storage_uid = binding
                relative = resolved.relative_to(root).as_posix()
                request: dict[str, Any] = {
                    "provider_key": "local",
                    "storage_uid": storage_uid,
                    "cloud_file_id": "",
                    "relative_media_path": relative,
                    "local_strm_path": str(resolved),
                }
                if media_type:
                    request["identity_hint"] = {"media_type": media_type}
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
