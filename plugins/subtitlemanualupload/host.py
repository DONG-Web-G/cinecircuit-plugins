"""Bridge CC's async gateways to the synchronous subtitle workers."""

import asyncio
import json
import logging
import os
import re
from pathlib import Path
from types import SimpleNamespace
from urllib.request import getproxies

from .catalog.target_normalizers import extract_episode_hint, media_type_text

logger = logging.getLogger("cinecircuit.plugins.subtitlemanualupload")
VIDEO = {
    ".mkv",
    ".mp4",
    ".avi",
    ".mov",
    ".wmv",
    ".m4v",
    ".ts",
    ".m2ts",
    ".mts",
    ".flv",
    ".mpg",
    ".mpeg",
    ".rmvb",
    ".rm",
    ".webm",
    ".iso",
    ".strm",
    ".vob",
    ".mxf",
    ".divx",
    ".asf",
    ".ogm",
    ".3gp",
}
settings = SimpleNamespace(
    RMT_MEDIAEXT=VIDEO,
    TMDB_IMAGE_DOMAIN="image.tmdb.org",
    PROXY=getproxies(),
    PROXY_SERVER=os.getenv("HTTPS_PROXY", ""),
)
DATA_ROOT = Path(
    os.getenv("CC_HYRULE_DATA_DIR", "/config/plugin-data/subtitlemanualupload")
)


def metadata(path):
    hint = extract_episode_hint(Path(path).name) or {}
    return SimpleNamespace(**hint)


def history_row(row):
    """Adapt a recorded video, preferring structured identity to release names."""
    if not isinstance(row, dict):
        return None
    path = Path(
        str(row.get("path") or row.get("media_path") or row.get("destination") or "")
    )
    if not path.is_absolute() or ".." in path.parts or path.suffix.lower() not in VIDEO:
        return None
    identity = row.get("identity")
    if isinstance(identity, dict):
        row = {**row, **{k: v for k, v in identity.items() if v not in ("", None)}}
    title = str(row.get("title") or row.get("name") or "").strip()
    if not title or Path(title).suffix.lower() in VIDEO:
        title = (
            re.split(
                r"(?i)[ ._(-]+(?:(?:19|20)\d{2}\b|S\d{1,2}E\d+|\d{3,4}p\b|\{tmdb)",
                path.stem,
            )[0].strip(" ._-")
            or path.stem
        )
    year = re.search(r"\b(?:19|20)\d{2}\b", path.stem)
    hint = extract_episode_hint(path.name) or {}
    season = row.get("season") or row.get("season_number") or hint.get("season")
    episode = row.get("episode") or row.get("episode_number") or hint.get("episode")
    kind = media_type_text(row.get("media_type") or row.get("type")) or (
        "tv" if episode or season else "movie"
    )
    tmdb = re.search(r"(?i)tmdb(?:id)?[-= :]+(\d+)", str(path))
    source = row.get("source_key")
    return SimpleNamespace(
        id=str(path),
        status=True,
        dest=str(path),
        type=kind,
        title=title,
        year=row.get("year") or (year[0] if year else ""),
        seasons=season,
        episodes=episode,
        tmdbid=row.get("tmdb_id")
        or (row.get("source_id") if source == "tmdb" else None)
        or (tmdb[1] if tmdb else None),
        doubanid=row.get("douban_id")
        or (row.get("source_id") if source == "douban" else ""),
        image=row.get("poster_url") or row.get("poster_path") or row.get("poster"),
        date=row.get("created_at") or row.get("updated_at") or "",
    )


class Gateways:
    def __init__(self, context, loop):
        self.files, self.media, self.loop = context.media_files, context.media, loop

    def call(self, coroutine):
        result = asyncio.run_coroutine_threadsafe(coroutine, self.loop)
        try:
            return result.result(30)
        except TimeoutError:
            result.cancel()
            raise

    def event_rows(self, rows):
        # A relative event path is not a filesystem authority. Only resolve
        # it against a unique recorded destination from the host gateway.
        for row in rows:
            if not isinstance(row, dict):
                continue
            if item := history_row(row):
                yield item
                continue
            name = str(
                row.get("relative_media_path")
                or row.get("media_path")
                or row.get("path")
                or ""
            ).strip()
            if (
                not name
                or Path(name).is_absolute()
                or ".." in Path(name).parts
                or Path(name).suffix.lower() not in VIDEO
            ):
                continue
            found = self.call(
                self.files.recorded_catalog(query=Path(name).name, limit=100, offset=0)
            )
            if found.get("has_more") or (found.get("total") or 0) > len(found["items"]):
                continue
            candidates = [
                entry
                for item in found["items"]
                if (entry := history_row(item)) and entry.dest.endswith("/" + name)
            ]
            if len(candidates) == 1:
                yield candidates[0]

    def pages(self):
        offset = 0
        seen = set()
        while True:
            data = self.call(
                self.files.recorded_catalog(query="", limit=100, offset=offset)
            )
            rows = data["items"]
            if not rows:
                return
            entries = [item for row in rows if (item := history_row(row))]
            signature = tuple(
                str(row.get("path") or row.get("media_path") or row.get("id") or row)
                for row in rows
            )
            if signature and signature in seen:
                raise RuntimeError("CC 媒体目录分页未前进，已保留原索引")
            seen.add(signature)
            if entries:
                yield entries
            offset += len(rows)
            if data.get("has_more") is False or (
                data.get("total") is not None and offset >= int(data["total"])
            ):
                return

    @staticmethod
    def detail(item):
        return {
            **item,
            "tmdb_id": item.get("source_id"),
            "alternative_titles": item.get("alternate_titles", []),
        }

    def tmdb_info(self, *, tmdbid, mtype):
        item = self.call(
            self.media.detail(
                "tmdb",
                {
                    "source_id": str(tmdbid),
                    "media_type": mtype,
                    "include_library": False,
                    "include_recommendations": False,
                    "include_credits": False,
                    "include_seasons": False,
                },
            )
        )
        return self.detail(item)

    def match_tmdbinfo(self, *, name, mtype, year, season):
        data = self.call(self.media.search(name, source="tmdb", count=15))
        matches = [
            i
            for i in data.get("items", [])
            if i.get("media_type") == mtype
            and i.get("source_id")
            and name in (i.get("title"), i.get("original_title"))
            and (not year or str(i.get("year")) == str(year))
        ]
        return self.detail(matches[0]) if len(matches) == 1 else {}


class Storage:
    def get_data_path(self):
        DATA_ROOT.mkdir(mode=0o700, parents=True, exist_ok=True)
        return DATA_ROOT

    def get_data(self, key):
        path = self.get_data_path() / f"{key}.json"
        return json.loads(path.read_text(encoding="utf8")) if path.is_file() else None

    def save_data(self, key, value):
        path = self.get_data_path() / f"{key}.json"
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(value, ensure_ascii=False), encoding="utf8")
        tmp.replace(path)
