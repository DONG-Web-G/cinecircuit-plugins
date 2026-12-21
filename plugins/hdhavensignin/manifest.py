from __future__ import annotations

import json
import sys
import types
from pathlib import Path

from app.modules.plugins.contracts import PluginManifest


_MANIFEST_CACHE_NAME = "_cc_plugin_manifest_cache_v1"
_manifest_cache = sys.modules.get(_MANIFEST_CACHE_NAME)
if _manifest_cache is None:
    _manifest_cache = types.ModuleType(_MANIFEST_CACHE_NAME)
    _manifest_cache.entries = {}
    sys.modules[_MANIFEST_CACHE_NAME] = _manifest_cache


def _manifest_from_cache() -> PluginManifest:
    path = Path(__file__).with_name("manifest.json")
    stat = path.stat()
    key = (str(path.resolve()), stat.st_mtime_ns, stat.st_size)
    cached = _manifest_cache.entries.get(key)
    if cached is not None:
        return cached
    value = PluginManifest.from_dict(json.loads(path.read_text(encoding="utf-8")))
    _manifest_cache.entries[key] = value
    return value


def load_manifest() -> PluginManifest:
    return _manifest_from_cache()


manifest = load_manifest()
