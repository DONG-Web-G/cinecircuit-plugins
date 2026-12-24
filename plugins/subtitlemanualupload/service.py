"""CC request routing, lifecycle and media events."""

from __future__ import annotations

import asyncio
import base64
import inspect
import io
import threading
from datetime import date
from pathlib import Path

from fastapi import HTTPException
from starlette.datastructures import FormData, UploadFile

from .engine import SubtitleManualUpload
from .host import Gateways
from .runtime.automation_facade import SubtitleAutomationFacade
from .transport import Operations, Uploads
from .upload.upload_session import MAX_UPLOAD_CONTENT_BYTES

ACTIONS = {
    "query_status",
    "refresh_index",
    "online_match",
    "timeline_fix",
    "ai_generate",
    "task_status",
}
MUTATIONS = {
    "apply_upload",
    "clear_subtitles",
    "delete_subtitle",
    "restore_subtitle_backup",
    "timeline_fix_existing",
    "automation",
}


class Request:
    def __init__(self, request, uploads):
        self.uploads = uploads
        self.query_params = request.query
        self.payload = request.payload

    async def json(self):
        return self.payload

    async def form(self):
        files = self.payload.get("files")
        if not isinstance(files, list) or not 0 < len(files) <= 256:
            raise HTTPException(400, "请选择 1–256 个文件")
        fields = [("target_ids", self.payload.get("target_ids", ""))]
        total = 0
        for item in files:
            try:
                name = Path(item["name"]).name
                data = (
                    self.uploads.take(item["upload"], item["size"])
                    if "upload" in item
                    else base64.b64decode(item["content"], validate=True)
                )
            except (KeyError, TypeError, ValueError) as error:
                raise HTTPException(400, "上传内容无效") from error
            total += len(data)
            if total > MAX_UPLOAD_CONTENT_BYTES:
                raise HTTPException(413, "上传总量超过 50 MiB")
            fields.append(
                ("files", UploadFile(io.BytesIO(data), filename=name, size=len(data)))
            )
        return FormData(fields)


class Runtime:
    def __init__(self, manifest):
        self.fields = manifest["config_schema"]["fields"]
        self.lock = threading.RLock()
        self.writer = threading.Lock()
        self.uploads = Uploads()
        self.operations = Operations()
        self.engine = None
        self.cleaned = None

    def config(self, context, *, public=False):
        config = {}
        for field in self.fields:
            key = field["key"]
            value = context.config.get(key, field["default"])
            if public and field.get("secret"):
                config[key + "_configured"] = bool(value)
                value = ""
            config[key] = value
        return config

    def stop(self):
        with self.lock:
            self.uploads.close()
            if self.engine:
                self.engine.stop_service()
                self.engine = None

    def ensure(self, context, loop):
        config = self.config(context)
        with self.lock:
            if not self.engine or config != self.engine.options:
                self.stop()
                engine = SubtitleManualUpload()
                engine.options = config
                engine.gateways = Gateways(context, loop)
                engine.init_plugin({**config, "online_proxy_migrated": True})
                engine.routes = {
                    (method, route["path"].strip("/").replace("/", "_")): route[
                        "endpoint"
                    ]
                    for route in engine.get_api()
                    for method in route["methods"]
                }
                self.engine = engine
                self.cleaned = date.today()
            else:
                self.engine.gateways = Gateways(context, loop)
            return self.engine

    def maintain(self, context, loop):
        engine = self.ensure(context, loop)
        self.uploads.close(expired_only=True)
        if self.cleaned != date.today():
            engine.services.upload_session().cleanup_old_sessions()
            self.cleaned = date.today()
        if context.trigger == "manual" and engine.get_state():
            return SubtitleAutomationFacade(engine).refresh_index()
        return {"status": "idle"}

    def event(self, context, loop, event):
        engine = self.ensure(context, loop)
        if not engine.get_state() or event.type not in (
            "organizer.completed",
            "sync.completed",
        ):
            return {"status": "skipped"}
        catalog = engine.services.local_media_catalog()
        entries = {}
        for history in engine.gateways.event_rows(
            event.data.get("items") or [event.data]
        ):
            if history and (entry := engine._build_entry_from_history(history)):
                entries[entry["path"]] = entry
        if not entries:
            catalog.start_background_cache_refresh()
            return {"status": "pending", "queued": 0}
        items = list(entries.values())
        catalog.merge_local_entries_cache(items)
        queued, skipped = (0, 0)
        if engine._auto_search_on_transfer:
            queued, skipped = (
                engine.services.auto_transfer().enqueue_transfer_auto_entries(items)
            )
        return {"indexed": len(items), "queued": queued, "skipped": skipped}

    def api(self, context, loop, request):
        try:
            if request.method == "GET" and request.action == "config":
                return {
                    "success": True,
                    "data": {
                        "render_mode": "vue",
                        "model": self.config(context, public=True),
                    },
                }
            engine = self.ensure(context, loop)
            if request.action in MUTATIONS:
                with self.writer:
                    return self.dispatch(engine, request)
            return self.dispatch(engine, request)
        except HTTPException as error:
            message = str(error.detail)
            for field in self.fields:
                if field.get("secret") and (secret := context.config.get(field["key"])):
                    message = message.replace(str(secret), "***")
        except Exception as error:  # noqa: BLE001 - redact host exceptions
            context.logger.warning(
                "海拉鲁字幕大师操作 %s 失败 (%s)", request.action, type(error).__name__
            )
            message = "处理失败，请检查媒体目录权限、依赖和插件日志"
        return {"success": False, "message": message, "data": None}

    def dispatch(self, engine, request):
        if request.method == "POST" and request.action == "upload_chunk":
            body = request.payload
            try:
                data = base64.b64decode(body.get("content", ""), validate=True)
            except (TypeError, ValueError) as exc:
                raise HTTPException(400, "上传分片无效") from exc
            return self.uploads.append(body.get("upload"), body.get("offset"), data)
        if request.method == "POST" and request.action == "automation":
            action = request.payload.get("action")
            args = request.payload.get("args", {})
            if action not in ACTIONS or not isinstance(args, dict):
                raise HTTPException(400, "自动化参数错误")
            for key in (
                "dry_run",
                "confirm_write",
                "confirm_fix",
                "confirm_submit",
                "allow_risky_offset",
                "sync",
            ):
                if key in args and type(args[key]) is not bool:
                    raise HTTPException(400, "请使用布尔值确认操作")
            return getattr(SubtitleAutomationFacade(engine), action)(**args)
        handler = engine.routes.get((request.method, request.action))
        if not handler:
            raise HTTPException(404, "不支持该操作或请求方式")
        result = (
            handler(Request(request, self.uploads))
            if inspect.signature(handler).parameters
            else handler()
        )
        return asyncio.run(result) if inspect.isawaitable(result) else result
