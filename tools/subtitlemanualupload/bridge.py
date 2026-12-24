"""Serve JSON lines to the browser smoke test, using the real plugin and a temporary catalog."""

import asyncio
import json
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from tools.test_plugin_regressions import Request, plugin


async def run(folder):
    os.environ["CC_HYRULE_DATA_DIR"] = str(folder / "data")
    instance = plugin("subtitlemanualupload").Plugin()
    video = folder / "星际旅人 (2026).strm"
    video.write_text("https://example.invalid/media")
    item = {
        "title": "星际旅人",
        "media_type": "movie",
        "year": 2026,
        "path": str(video),
    }
    context = NS(
        owner_user_id=1,
        config={},
        logger=Mock(),
        media=NS(),
        media_files=NS(
            recorded_catalog=AsyncMock(return_value={"items": [item], "total": 1})
        ),
    )
    while line := await asyncio.to_thread(sys.stdin.readline):
        call = json.loads(line)
        if call["action"] == "patch":
            context.config = call["payload"]["config"]
            result = {"success": True}
        elif call["action"] == "verify":
            result = [
                p.name for p in folder.glob("*.srt") if "示例字幕" in p.read_text()
            ]
        else:
            result = await instance.handle_api(Request(**call), context)
        print(json.dumps(result), flush=True)
    await instance.on_lifecycle("disable", context)


with tempfile.TemporaryDirectory() as directory:
    asyncio.run(run(Path(directory)))
