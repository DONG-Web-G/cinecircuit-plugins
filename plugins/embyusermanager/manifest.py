from __future__ import annotations

import json
from pathlib import Path

from app.modules.plugins.contracts import PluginManifest


def load_manifest() -> PluginManifest:
    path = Path(__file__).with_name("manifest.json")
    return PluginManifest.from_dict(json.loads(path.read_text(encoding="utf-8")))


manifest = load_manifest()
