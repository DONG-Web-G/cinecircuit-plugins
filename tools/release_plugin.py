#!/usr/bin/env python3
"""Release helper for the three CineCircuit plugins.

Each update should go through this script so that:
  1. the version number is bumped automatically (patch by default);
  2. manifest.json and PLUGIN_VERSION constants stay in sync;
  3. CHANGELOG.md gets a new dated entry;
  4. a fresh <plugin-id>-<version>.zip package is built;
  5. with --deploy the package is uploaded to fnOS and applied in place while
     preserving the installed plugin's enabled / trusted / config / grants state.

Examples:
  python tools/release_plugin.py fengchaosignin --note "修复签到月历跨月显示问题"
  python tools/release_plugin.py savept --bump minor --note "新增病危通知筛选" --deploy
  python tools/release_plugin.py qb-upload-cleanup --set-version 1.0.0 --deploy
"""
from __future__ import annotations

import argparse
import datetime as _dt
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

# 仓库即唯一源码：本脚本位于 <repo>/tools/ 下，REPO 即其父目录（cc-repo）。
TOOLS_DIR = Path(__file__).resolve().parent
REPO = TOOLS_DIR.parent
ROOT = REPO  # 插件源码目录：<repo>/plugins/<id>/
SSH = Path(r"C:\Windows\System32\OpenSSH\ssh.exe")
SCP = Path(r"C:\Windows\System32\OpenSSH\scp.exe")
REMOTE_ALIAS = "fnos"

EXCLUDE_DIRS = {"__pycache__", ".git", ".ruff_cache", ".pytest_cache"}
EXCLUDE_SUFFIXES = {".pyc", ".pyo", ".zip", ".md", ".bak", ".log"}
# CHANGELOG.md / README.md 必须随包发布：CC 详情页的「版本记录」「关于」
# 从已安装目录读取这两个文件；一旦排除，详情页就显示「暂无版本记录」。
INCLUDE_DOCS = {"CHANGELOG.md", "README.md"}
FIXED_ZIP_DATE = (2020, 1, 1, 0, 0, 0)
SEMVER_RE = re.compile(r"^(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$")
CONST_RE = re.compile(r"""(?m)^(\s*PLUGIN_VERSION\s*=\s*)(["'])([^"']+)(["'])""")


def find_plugin_dir(name: str) -> Path:
    candidate = Path(name)
    if candidate.is_dir() and (candidate / "manifest.json").exists():
        return candidate.resolve()
    src_root = ROOT / "plugins"
    for child in sorted(src_root.iterdir()):
        manifest_path = child / "manifest.json"
        if not child.is_dir() or not manifest_path.exists():
            continue
        try:
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        if data.get("id") == name or child.name == name:
            return child.resolve()
    raise SystemExit(f"plugin not found: {name}")


def parse_version(version: str) -> tuple[int, ...]:
    match = SEMVER_RE.match(version.strip())
    if not match:
        raise SystemExit(f"version is not semver X.Y.Z[.W]: {version}")
    parts = [int(part) for part in match.groups() if part is not None]
    return tuple(parts)


def bump_version(version: str, kind: str) -> str:
    parts = parse_version(version)
    major, minor, patch = parts[0], parts[1], parts[2]
    if kind == "major":
        return f"{major + 1}.0.0"
    if kind == "minor":
        return f"{major}.{minor + 1}.0"
    if len(parts) == 4:
        return f"{major}.{minor}.{patch}.{parts[3] + 1}"
    return f"{major}.{minor}.{patch + 1}"


def normalize_manifest(payload: dict) -> dict:
    """Mirror PluginManifest.to_dict() so DB manifest_json stays consistent."""

    def string_list(value) -> list[str]:
        if value is None:
            return []
        return list(dict.fromkeys(str(item).strip() for item in value if str(item).strip()))

    api_version = int(payload.get("api_version") or 1)
    nav = payload.get("navigation") or {}
    navigation: dict = {}
    if nav:
        navigation = {
            "title": str(nav.get("title") or "").strip(),
            "icon": str(nav.get("icon") or "mdi-puzzle-outline").strip()[:128],
            "section": str(nav.get("section") or "tools").strip().casefold(),
            "order": max(0, min(999, int(nav.get("order") or 100))),
        }
        if "visibility_config_key" in nav:
            navigation["visibility_config_key"] = nav["visibility_config_key"]
    jobs = []
    for job in payload.get("jobs") or []:
        jobs.append(
            {
                "name": str(job.get("name") or "").strip().lower(),
                "interval_seconds": max(0, int(job.get("interval_seconds") or 0)),
                "cron": str(job.get("cron") or "").strip(),
                "events": string_list(job.get("events")),
                "manual": bool(job.get("manual", True)),
                "timeout_seconds": max(1, min(3600, int(job.get("timeout_seconds") or 120))),
                "coalesce": bool(job.get("coalesce", True)),
            }
        )
    result = {
        "id": str(payload.get("id") or "").strip().lower(),
        "name": str(payload.get("name") or "").strip(),
        "version": str(payload.get("version") or "").strip(),
        "description": str(payload.get("description") or "")[:4000],
        "icon": str(payload.get("icon") or "mdi-puzzle-outline").strip()[:128],
        "api_version": api_version,
        "entrypoint": str(payload.get("entrypoint") or "plugin:Plugin").strip(),
        "permissions": string_list(payload.get("permissions")),
        "capabilities": string_list(payload.get("capabilities")),
        "events": string_list(payload.get("events")),
        "schedule_seconds": max(0, int(payload.get("schedule_seconds") or 0)),
        "config_schema": payload.get("config_schema") or {},
        "frontend_module": str(payload.get("frontend_module") or "").strip(),
        "navigation": navigation,
    }
    if api_version >= 2 or jobs:
        result["jobs"] = jobs
    if payload.get("explore_sources"):
        result["explore_sources"] = [dict(item) for item in payload["explore_sources"]]
    channel = payload.get("notification_channel")
    if isinstance(channel, dict) and channel:
        normalized_channel = {"label": str(channel.get("label") or "").strip()[:80]}
        icon = str(channel.get("icon") or "").strip()[:128]
        if icon:
            normalized_channel["icon"] = icon
        result["notification_channel"] = normalized_channel
    if payload.get("notification_types"):
        result["notification_types"] = string_list(payload.get("notification_types"))
    if payload.get("required_capabilities"):
        result["required_capabilities"] = dict(payload["required_capabilities"])
    if payload.get("hooks"):
        result["hooks"] = string_list(payload.get("hooks"))
    if payload.get("commands"):
        result["commands"] = [dict(item) for item in payload["commands"] if isinstance(item, dict)]
    if payload.get("notice_templates"):
        result["notice_templates"] = [dict(item) for item in payload["notice_templates"] if isinstance(item, dict)]
    if payload.get("frontend_assets"):
        result["frontend_assets"] = string_list(payload.get("frontend_assets"))
    if payload.get("disabled_read_actions"):
        result["disabled_read_actions"] = string_list(payload.get("disabled_read_actions"))
    return result


def write_manifest(plugin_dir: Path, manifest: dict) -> None:
    path = plugin_dir / "manifest.json"
    text = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    path.write_text(text, encoding="utf-8")


def sync_version_constants(plugin_dir: Path, version: str) -> list[str]:
    updated = []
    for path in sorted(plugin_dir.rglob("*.py")):
        if any(part in EXCLUDE_DIRS for part in path.relative_to(plugin_dir).parts):
            continue
        text = path.read_text(encoding="utf-8")
        new_text, count = CONST_RE.subn(
            lambda m: f"{m.group(1)}{m.group(2)}{version}{m.group(4)}", text
        )
        if count and new_text != text:
            path.write_text(new_text, encoding="utf-8")
            updated.append(str(path.resolve().relative_to(ROOT)))
    return updated


def changelog_header() -> str:
    return (
        "# 更新日志\n\n"
        "本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理；"
        "后续每次更新由 `tools/release_plugin.py` 自动递增版本号并追加对应日志。\n"
    )


def update_changelog(plugin_dir: Path, version: str, date_text: str, notes: list[str]) -> bool:
    path = plugin_dir / "CHANGELOG.md"
    if not notes:
        return False
    bullets = []
    for note in notes:
        for line in str(note).splitlines():
            line = line.strip()
            if line:
                bullets.append("- " + line.lstrip("-* ").strip())
    if not bullets:
        return False
    section = f"## [{version}] - {date_text}\n\n" + "\n".join(bullets) + "\n"
    if path.exists():
        content = path.read_text(encoding="utf-8")
    else:
        content = changelog_header()
    first_section = re.search(r"^## \[", content, re.MULTILINE)
    if first_section:
        preamble = content[: first_section.start()].rstrip() + "\n\n"
        sections = content[first_section.start():]
    else:
        preamble = content.rstrip() + "\n\n"
        sections = ""
    pattern = re.compile(
        r"^## \[" + re.escape(version) + r"\][^\n]*\n.*?(?=^## \[|\Z)",
        re.MULTILINE | re.DOTALL,
    )
    if pattern.search(sections):
        sections = pattern.sub(section + "\n", sections, count=1)
    else:
        sections = section + "\n" + sections
    path.write_text(preamble + sections.rstrip() + "\n", encoding="utf-8")
    return True


def build_zip(plugin_dir: Path, plugin_id: str, version: str) -> tuple[Path, str]:
    import io
    files = []
    for path in sorted(plugin_dir.rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        rel = path.relative_to(plugin_dir)
        if any(part in EXCLUDE_DIRS for part in rel.parts):
            continue
        if path.name not in INCLUDE_DOCS and (path.suffix.lower() in EXCLUDE_SUFFIXES or path.name.startswith(".")):
            continue
        files.append(path)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            rel_posix = path.relative_to(plugin_dir).as_posix()
            info = zipfile.ZipInfo(rel_posix, date_time=FIXED_ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, path.read_bytes())
    data = buf.getvalue()
    digest = hashlib.sha256(data).hexdigest()
    pkg_dir = ROOT / "packages"
    pkg_dir.mkdir(parents=True, exist_ok=True)
    zip_path = pkg_dir / f"{plugin_id}-{version}-{digest[:16]}.zip"
    zip_path.write_bytes(data)
    for stale in pkg_dir.glob(f"{plugin_id}-*.zip"):
        if stale.resolve() != zip_path.resolve():
            stale.unlink()
    return zip_path, digest


def sync_catalog_entry(plugin_dir: Path, manifest: dict, zip_path: Path, digest: str) -> None:
    catalog_path = ROOT / "plugins.json"
    if not catalog_path.exists():
        return
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    plugins = catalog.get("plugins") or []
    pid = manifest["id"]
    rel_dir = plugin_dir.relative_to(ROOT).as_posix()
    entry: dict = {
        "manifest": normalize_manifest(manifest),
        "package_url": f"packages/{zip_path.name}",
        "sha256": digest,
    }
    docs: dict[str, str] = {}
    if (plugin_dir / "README.md").exists():
        docs["readme"] = f"{rel_dir}/README.md"
    if (plugin_dir / "CHANGELOG.md").exists():
        docs["changelog"] = f"{rel_dir}/CHANGELOG.md"
    if docs:
        entry["documentation"] = docs
    replaced = False
    for idx, item in enumerate(plugins):
        if isinstance(item, dict) and (item.get("manifest") or {}).get("id") == pid:
            plugins[idx] = entry
            replaced = True
            break
    if not replaced:
        plugins.append(entry)
    catalog["plugins"] = plugins
    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    readme_path = ROOT / "README.md"
    if readme_path.exists():
        start_marker = "<!-- PLUGIN-TABLE-START -->"
        end_marker = "<!-- PLUGIN-TABLE-END -->"
        text = readme_path.read_text(encoding="utf-8")
        if start_marker in text and end_marker in text:
            lines = ["| 插件 ID | 名称 | 版本 |", "|---------|------|------|"]
            for item in plugins:
                m = item.get("manifest") or {}
                lines.append(f"| {m.get('id', '')} | {m.get('name', '')} | {m.get('version', '')} |")
            before = text.split(start_marker)[0]
            after = text.split(end_marker, 1)[1]
            new_text = before + start_marker + "\n" + "\n".join(lines) + "\n" + end_marker + after
            if new_text != text:
                readme_path.write_text(new_text, encoding="utf-8")


def run_remote(command: str) -> str:
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        raise SystemExit(f"remote command failed: {result.stderr.strip() or result.stdout.strip()}")
    return result.stdout.strip()


def deploy(plugin_dir: Path, manifest: dict, zip_path: Path, digest: str) -> str:
    ssh = str(SSH if SSH.exists() else "ssh")
    scp = str(SCP if SCP.exists() else "scp")
    payload = {
        "id": manifest["id"],
        "version": manifest["version"],
        "zip": "/tmp/" + zip_path.name,
        "sha256": digest,
        "manifest": normalize_manifest(manifest),
    }
    with tempfile.TemporaryDirectory() as temp_dir:
        payload_path = Path(temp_dir) / "deploy_payload.json"
        payload_path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        remote_payload = "/tmp/cc_deploy_payload.json"
        run_remote([scp, "-o", "BatchMode=yes", str(TOOLS_DIR / "cc_deploy.py"), f"{REMOTE_ALIAS}:/tmp/cc_deploy.py"])
        run_remote([scp, "-o", "BatchMode=yes", str(zip_path), f"{REMOTE_ALIAS}:/tmp/{zip_path.name}"])
        run_remote([scp, "-o", "BatchMode=yes", str(payload_path), f"{REMOTE_ALIAS}:{remote_payload}"])
        return run_remote([ssh, "-o", "BatchMode=yes", REMOTE_ALIAS, f"python3 /tmp/cc_deploy.py {remote_payload}"])


def main() -> int:
    parser = argparse.ArgumentParser(description="Bump version, update changelog, build and optionally deploy a plugin.")
    parser.add_argument("plugin", help="plugin directory or plugin id")
    parser.add_argument("--bump", choices=["patch", "minor", "major"], help="bump kind (default: patch)")
    parser.add_argument("--set-version", help="set an explicit X.Y.Z version without bumping")
    parser.add_argument("--note", action="append", default=[], help="changelog bullet(s) for this release")
    parser.add_argument("--date", default=_dt.date.today().isoformat(), help="changelog date (YYYY-MM-DD)")
    parser.add_argument("--deploy", action="store_true", help="upload and apply on fnOS after building")
    args = parser.parse_args()

    plugin_dir = find_plugin_dir(args.plugin)
    manifest_path = plugin_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    plugin_id = manifest["id"]
    old_version = manifest["version"]

    if args.set_version:
        parse_version(args.set_version)
        new_version = args.set_version
    else:
        kind = args.bump or "patch"
        new_version = bump_version(old_version, kind)

    changed = new_version != old_version
    if changed:
        manifest["version"] = new_version
        write_manifest(plugin_dir, manifest)
    constants = sync_version_constants(plugin_dir, new_version) if changed else []

    notes = list(args.note)
    if changed and not args.set_version and not notes:
        notes = ["常规更新与维护。"]
    changelog_updated = update_changelog(plugin_dir, new_version, args.date, notes)

    zip_path, digest = build_zip(plugin_dir, plugin_id, new_version)
    sync_catalog_entry(plugin_dir, manifest, zip_path, digest)
    print(f"[{plugin_id}] version: {old_version} -> {new_version}")
    print(f"[{plugin_id}] manifest updated: {changed}")
    print(f"[{plugin_id}] version constants synced: {', '.join(constants) if constants else 'none'}")
    print(f"[{plugin_id}] changelog updated: {changelog_updated}")
    print(f"[{plugin_id}] package: {zip_path.name} ({zip_path.stat().st_size} bytes, sha256 {digest})")

    if args.deploy:
        output = deploy(plugin_dir, manifest, zip_path, digest)
        print(f"[{plugin_id}] deploy: {output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
