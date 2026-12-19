from __future__ import annotations

import json
from pathlib import Path

from app.modules.plugins.contracts import PluginManifest

with Path(__file__).with_name("manifest.json").open(encoding="utf-8") as _handle:
    manifest = PluginManifest.from_dict(json.load(_handle))
