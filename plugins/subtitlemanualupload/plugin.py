"""CineCircuit API v2 entrypoint for Hyrule Subtitle Master."""

from __future__ import annotations

import asyncio
import hashlib
import importlib
import json
import sys
import threading
from pathlib import Path
from types import ModuleType
from typing import ClassVar

from app.modules.plugins.contracts import PluginBase, PluginManifest

ROOT = Path(__file__).resolve().parent
MANIFEST = json.loads((ROOT / "manifest.json").read_text(encoding="utf8"))


def runtime():
    # CC reloads the entry namespace on every request. Keep a separate private
    # package for this installation so that worker threads and pollers agree.
    key = "_cc_hyrule_" + hashlib.sha256(str(ROOT).encode()).hexdigest()[:20]
    package = ModuleType(key)
    package.__path__ = [str(ROOT)]
    package.lock = threading.RLock()
    package = sys.modules.setdefault(key, package)
    with package.lock:
        if getattr(package, "version", None) != MANIFEST["version"]:
            previous = getattr(package, "service", None)
            if previous:
                previous.stop()
                for name in tuple(sys.modules):
                    if name.startswith(key + "."):
                        sys.modules.pop(name, None)
            package.service = importlib.import_module(".service", key).Runtime(MANIFEST)
            package.version = MANIFEST["version"]
        return package.service


class Plugin(PluginBase):
    manifest = PluginManifest.from_dict(MANIFEST)
    api_action_timeouts: ClassVar[dict[str, int]] = {
        name: 70
        for name in (
            "search",
            "targets",
            "online_search",
            "online_search_provider",
            "online_download_preview",
            "prepare_upload",
            "apply_upload",
            "automation",
            "online_ai_submit",
            "ai_submit",
        )
    }

    async def invoke(self, context, operation, *args):
        loop = asyncio.get_running_loop()

        def execute():
            return getattr(runtime(), operation)(context, loop, *args)

        return await asyncio.to_thread(execute)

    async def handle_api(self, request, context):
        if request.method == "POST" and (
            request.action == "operation_result"
            or request.action in self.api_action_timeouts
            and request.payload.get("_cc_defer") is True
        ):
            operations = (await asyncio.to_thread(runtime)).operations
            owner = context.owner_user_id
            if request.action == "operation_result":
                return operations.poll(owner, str(request.payload.get("operation", "")))
            return await operations.start(
                owner, lambda: self.invoke(context, "api", request)
            )
        return await self.invoke(context, "api", request)

    async def run(self, context):
        return await self.invoke(context, "maintain")

    async def on_event(self, event, context):
        return await self.invoke(context, "event", event)

    async def on_lifecycle(self, event, context, previous_version=""):
        if event in ("disable", "uninstall", "upgrade"):
            await asyncio.to_thread(lambda: runtime().stop())
        elif event == "enable":
            await self.invoke(context, "ensure")
