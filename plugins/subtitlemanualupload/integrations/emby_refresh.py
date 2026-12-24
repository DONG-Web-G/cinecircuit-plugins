from __future__ import annotations

from collections.abc import Iterable
from types import SimpleNamespace
from typing import Any
from urllib.parse import quote, urlsplit

import httpx

_EXTERNAL_SUBTITLE_SCAN_TASK_KEYS = (
    "ScanExternalTrackTask",
    "ScanExternalSubtitleTask",
)
_REQUEST_TIMEOUT_SECONDS = 15


class EmbyHTTP:
    @staticmethod
    def request(
        method, url, *, params=None, headers=None, timeout=5, allow_redirects=False
    ):
        params = dict(params or {})
        headers = dict(headers or {})
        if "api_key" in params:
            headers["X-Emby-Token"] = params.pop("api_key")
        try:
            return httpx.request(
                method,
                url,
                params=params,
                headers=headers,
                timeout=timeout,
                follow_redirects=False,
                trust_env=False,
            )
        except httpx.HTTPError as exc:
            raise OSError(type(exc).__name__) from None

    @classmethod
    def get_res(cls, url, **kwargs):
        return cls.request("GET", url, **kwargs)

    @classmethod
    def post_res(cls, url, **kwargs):
        return cls.request("POST", url, **kwargs)


class EmbyConnection:
    """Read only enabled Emby servers configured by the CC administrator."""

    def __init__(self, logger):
        self._logger = logger

    def _configured_instances(self):
        try:
            from app.modules.config.service import ConfigService

            rows = ConfigService().get_media_servers(redact=False).get("items", [])
        except (
            ImportError,
            AttributeError,
            RuntimeError,
            ValueError,
            OSError,
        ) as error:
            self._logger.info("CC Emby 配置不可用 (%s)", type(error).__name__)
            return {}
        instances = {}
        for row in rows:
            if (
                not row.get("enabled", True)
                or str(row.get("provider") or row.get("type")).lower() != "emby"
            ):
                continue
            config = row.get("config") or {}
            url = str(config.get("base_url") or "").strip().rstrip("/")
            if url and "://" not in url:
                url = "http://" + url
            parts = urlsplit(url)
            if (
                parts.scheme not in ("http", "https")
                or not parts.hostname
                or parts.username
                or parts.fragment
                or parts.query
                or not config.get("api_key")
            ):
                continue
            if parts.path.lower().endswith("/emby"):
                url = url[:-5]
            instances[row.get("uid") or row.get("name") or url] = SimpleNamespace(
                _host=url, _apikey=config["api_key"], user=config.get("user_id") or ""
            )
        return instances

    @staticmethod
    def _request_utils():
        return EmbyHTTP


class EmbyRefreshService(EmbyConnection):
    def refresh_for_videos(self, targets: Iterable[dict[str, Any]]) -> bool:
        """Prefer Strm Assistant's external subtitle task, then refresh the library if absent."""
        if not any(target for target in targets):
            return False

        instances = self._configured_instances()
        if not instances:
            self._logger.info(
                "[SubtitleManualUpload] 未配置可用的 Emby 实例，跳过外挂字幕扫描"
            )
            return False

        try:
            request_utils = self._request_utils()
        except (AttributeError, ImportError, OSError, RuntimeError, TypeError, ValueError) as exc:
            self._logger.warning("[SubtitleManualUpload] CC HTTP 客户端不可用: %s", exc)
            return False

        started = False
        for name, instance in instances.items():
            if self._start_external_track_scan(name, instance, request_utils):
                started = True
        return started

    def _start_external_track_scan(
        self, name: str, instance: Any, request_utils: Any
    ) -> bool:
        host = getattr(instance, "_host", None)
        api_key = getattr(instance, "_apikey", None)
        if not host or not api_key:
            self._logger.warning(
                "[SubtitleManualUpload] Emby 实例缺少连接信息 name=%s", name
            )
            return False

        base_url = host.rstrip("/") + "/"
        params = {"api_key": api_key}
        try:
            response = request_utils.get_res(
                base_url + "emby/ScheduledTasks",
                params=params,
                timeout=_REQUEST_TIMEOUT_SECONDS,
            )
            if response is None or not 200 <= response.status_code < 300:
                status = getattr(response, "status_code", None)
                self._logger.warning(
                    "[SubtitleManualUpload] 查询 Emby 计划任务失败 name=%s status=%s",
                    name,
                    status,
                )
                return False

            tasks = response.json()
            if isinstance(tasks, dict):
                tasks = tasks.get("Items", [])
            if not isinstance(tasks, list):
                self._logger.warning(
                    "[SubtitleManualUpload] Emby 计划任务响应格式错误 name=%s", name
                )
                return False

            task = next(
                (
                    item
                    for item in tasks
                    if isinstance(item, dict)
                    and item.get("Key") in _EXTERNAL_SUBTITLE_SCAN_TASK_KEYS
                ),
                None,
            )
            if task is None:
                return self._refresh_library(name, base_url, params, request_utils)
            if not task.get("Id"):
                self._logger.warning(
                    "[SubtitleManualUpload] 找到神医助手外挂字幕扫描任务但缺少任务 ID name=%s key=%s",
                    name,
                    task.get("Key"),
                )
                return False

            task_id = str(task["Id"])
            if task.get("State") == "Running":
                self._logger.info(
                    "[SubtitleManualUpload] 神医助手外挂字幕扫描已在运行 name=%s task_id=%s",
                    name,
                    task_id,
                )
                return True

            response = request_utils.post_res(
                base_url + "emby/ScheduledTasks/Running/" + quote(task_id, safe=""),
                params=params,
                timeout=_REQUEST_TIMEOUT_SECONDS,
            )
            if response is None or not 200 <= response.status_code < 300:
                status = getattr(response, "status_code", None)
                self._logger.warning(
                    "[SubtitleManualUpload] 启动神医助手外挂字幕扫描失败 name=%s task_id=%s status=%s",
                    name,
                    task_id,
                    status,
                )
                return False

            self._logger.info(
                "[SubtitleManualUpload] 已启动神医助手外挂字幕扫描 name=%s task_id=%s",
                name,
                task_id,
            )
            return True
        except (AttributeError, ImportError, OSError, RuntimeError, TypeError, ValueError) as exc:
            self._logger.warning(
                "[SubtitleManualUpload] 调用神医助手外挂字幕扫描失败 name=%s error=%s",
                name,
                exc,
            )
            return False

    def _refresh_library(
        self, name: str, base_url: str, params: dict, request_utils: Any
    ) -> bool:
        """Use Emby's supported full-library refresh only when no dedicated task exists."""
        self._logger.info(
            "[SubtitleManualUpload] 未找到神医助手外挂字幕任务，改为全库刷新 name=%s",
            name,
        )
        try:
            response = request_utils.post_res(
                base_url + "emby/Library/Refresh",
                params=params,
                timeout=_REQUEST_TIMEOUT_SECONDS,
            )
        except (AttributeError, ImportError, OSError, RuntimeError, TypeError, ValueError) as exc:
            self._logger.warning(
                "[SubtitleManualUpload] Emby 全库刷新请求异常 name=%s error=%s",
                name,
                exc,
            )
            return False
        if response is None or not 200 <= response.status_code < 300:
            status = getattr(response, "status_code", None)
            self._logger.warning(
                "[SubtitleManualUpload] Emby 全库刷新失败 name=%s status=%s",
                name,
                status,
            )
            return False
        self._logger.info("[SubtitleManualUpload] 已触发 Emby 全库刷新 name=%s", name)
        return True
