#!/usr/bin/env python3
"""Build CC plugin repo catalog + packages from the repository's own source.

仓库即唯一源码：本脚本以 cc-repo 为根，从 `cc-repo/plugins/<id>/` 源码目录
直接打包并生成 plugins.json 与 packages/*.zip，不依赖工作区根目录的副本。

用法：python tools/build_cc_repo.py
"""
from __future__ import annotations
import hashlib, json, zipfile
from pathlib import Path

WORKSPACE = Path(__file__).resolve().parent.parent
REPO = WORKSPACE  # 仓库即唯一源码：脚本位于 <repo>/tools/ 下，REPO 即仓库根（cc-repo）

PLUGINS = [
    "qb-upload-cleanup", "savept", "fengchaosignin", "ptdepilermp",
    "seedcleaner", "subscribereminder",
    "sitedailystatistic", "downloadsitetag", "meow-notify",
    "media-library-scraper", "media-server-refresh", "person-meta", "emby-meta-refresh",
    "nexusinvitee", "bilibili-explore", "magicflow",
    "subscribeassistantenhanced",
    "seed-upload-after-seed",
    "hdhavensignin",
]

EXCLUDE_DIRS = {"__pycache__", ".git", ".ruff_cache", ".pytest_cache"}
EXCLUDE_SUFFIXES = {".pyc", ".pyo", ".zip", ".md", ".bak", ".log"}
# CHANGELOG.md / README.md 必须随包发布：CC 详情页的「版本记录」「关于」
# 从已安装目录读取这两个文件；一旦排除，详情页就显示「暂无版本记录」。
INCLUDE_DOCS = {"CHANGELOG.md", "README.md"}
FIXED_ZIP_DATE = (2020, 1, 1, 0, 0, 0)


def discover_plugins(repo_root: Path) -> list[str]:
    """按 PLUGINS 声明顺序返回插件 ID，并自动附带 plugins/ 下新增但尚未列入的目录。"""
    plugins_root = repo_root / "plugins"
    discovered = list(PLUGINS)
    if plugins_root.is_dir():
        for child in sorted(plugins_root.iterdir()):
            if child.is_dir() and (child / "manifest.json").exists() and child.name not in discovered:
                discovered.append(child.name)
    return discovered


def normalize_manifest(payload: dict) -> dict:
    """镜像 PluginManifest.to_dict()（与 release_plugin.py 一致）。"""
    def sl(v):
        if v is None:
            return []
        return list(dict.fromkeys(str(i).strip() for i in v if str(i).strip()))
    api_version = int(payload.get("api_version") or 1)
    nav = payload.get("navigation") or {}
    navigation = {}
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
        jobs.append({
            "name": str(job.get("name") or "").strip().lower(),
            "interval_seconds": max(0, int(job.get("interval_seconds") or 0)),
            "cron": str(job.get("cron") or "").strip(),
            "events": sl(job.get("events")),
            "manual": bool(job.get("manual", True)),
            "timeout_seconds": max(1, min(3600, int(job.get("timeout_seconds") or 120))),
            "coalesce": bool(job.get("coalesce", True)),
        })
    result = {
        "id": str(payload.get("id") or "").strip().lower(),
        "name": str(payload.get("name") or "").strip(),
        "version": str(payload.get("version") or "").strip(),
        "description": str(payload.get("description") or "")[:4000],
        "icon": str(payload.get("icon") or "mdi-puzzle-outline").strip()[:128],
        "api_version": api_version,
        "entrypoint": str(payload.get("entrypoint") or "plugin:Plugin").strip(),
        "permissions": sl(payload.get("permissions")),
        "capabilities": sl(payload.get("capabilities")),
        "events": sl(payload.get("events")),
        "schedule_seconds": max(0, int(payload.get("schedule_seconds") or 0)),
        "config_schema": payload.get("config_schema") or {},
        "frontend_module": str(payload.get("frontend_module") or "").strip(),
        "navigation": navigation,
    }
    if api_version >= 2 or jobs:
        result["jobs"] = jobs
    if payload.get("explore_sources"):
        result["explore_sources"] = [dict(i) for i in payload["explore_sources"]]
    channel = payload.get("notification_channel")
    if isinstance(channel, dict) and channel:
        normalized_channel = {"label": str(channel.get("label") or "").strip()[:80]}
        icon = str(channel.get("icon") or "").strip()[:128]
        if icon:
            normalized_channel["icon"] = icon
        result["notification_channel"] = normalized_channel
    if payload.get("notification_types"):
        result["notification_types"] = sl(payload.get("notification_types"))
    if payload.get("required_capabilities"):
        result["required_capabilities"] = dict(payload["required_capabilities"])
    if payload.get("hooks"):
        result["hooks"] = sl(payload.get("hooks"))
    if payload.get("commands"):
        result["commands"] = [dict(i) for i in payload["commands"] if isinstance(i, dict)]
    if payload.get("notice_templates"):
        result["notice_templates"] = [dict(i) for i in payload["notice_templates"] if isinstance(i, dict)]
    if payload.get("frontend_assets"):
        result["frontend_assets"] = sl(payload.get("frontend_assets"))
    if payload.get("disabled_read_actions"):
        result["disabled_read_actions"] = sl(payload.get("disabled_read_actions"))
    return result


def build_package(src_dir: Path, manifest: dict, packages_dir: Path) -> tuple[str, str, str]:
    """打包 src_dir 为 zip，返回 (pkg_name, version, sha256)。"""
    pid = manifest["id"]
    version = manifest["version"]
    files = []
    for path in sorted(src_dir.rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        rel = path.relative_to(src_dir)
        if any(part in EXCLUDE_DIRS for part in rel.parts):
            continue
        if path.name not in INCLUDE_DOCS and (path.suffix.lower() in EXCLUDE_SUFFIXES or path.name.startswith(".")):
            continue
        files.append(path)
    # 直接用内存确定性打包计算 sha256，避免受文件 mtime 影响
    import io
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            rel_posix = path.relative_to(src_dir).as_posix()
            info = zipfile.ZipInfo(rel_posix, date_time=FIXED_ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, path.read_bytes())
    data = buf.getvalue()
    digest = hashlib.sha256(data).hexdigest()
    short = digest[:16]
    pkg_name = f"{pid}-{version}-{short}.zip"
    (packages_dir / pkg_name).write_bytes(data)
    return pkg_name, version, digest


def sync_readme_table(plugins_index: list[dict]):
    """将 README.md 的插件列表表格（PLUGIN-TABLE 标记之间）同步为最新 manifest 数据。"""
    readme_path = REPO / "README.md"
    if not readme_path.exists():
        return
    lines = [
        "| 插件 ID | 名称 | 版本 |",
        "|---------|------|------|",
    ]
    for entry in plugins_index:
        m = entry["manifest"]
        lines.append(f"| {m['id']} | {m['name']} | {m['version']} |")
    table_block = "\n".join(lines)

    text = readme_path.read_text(encoding="utf-8")
    start_marker = "<!-- PLUGIN-TABLE-START -->"
    end_marker = "<!-- PLUGIN-TABLE-END -->"
    if start_marker in text and end_marker in text:
        before = text.split(start_marker)[0]
        after = text.split(end_marker, 1)[1]
        new_text = before + start_marker + "\n" + table_block + "\n" + end_marker + after
        if new_text != text:
            readme_path.write_text(new_text, encoding="utf-8")
            print("README.md 插件列表已同步")


def main():
    packages_dir = REPO / "packages"
    packages_dir.mkdir(parents=True, exist_ok=True)
    plugins_index = []

    # 清理 packages/ 下所有旧 zip，重新生成（保证无残留旧版本包）
    for stale in packages_dir.glob("*.zip"):
        stale.unlink()

    for pid in discover_plugins(REPO):
        src_dir = REPO / "plugins" / pid
        manifest_path = src_dir / "manifest.json"
        if not manifest_path.exists():
            raise SystemExit(f"missing manifest.json: {src_dir}")
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        pkg_name, version, digest = build_package(src_dir, manifest, packages_dir)
        entry = {
            "manifest": normalize_manifest(manifest),
            "package_url": f"packages/{pkg_name}",
            "sha256": digest,
        }
        docs: dict[str, str] = {}
        if (src_dir / "README.md").exists():
            docs["readme"] = f"plugins/{pid}/README.md"
        if (src_dir / "CHANGELOG.md").exists():
            docs["changelog"] = f"plugins/{pid}/CHANGELOG.md"
        if docs:
            entry["documentation"] = docs
        plugins_index.append(entry)
        print(f"[{pid}] {version} -> {pkg_name}  sha256={digest[:16]}...")

    catalog = {"plugins": plugins_index}
    (REPO / "plugins.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"\n生成 plugins.json，共 {len(plugins_index)} 个插件")
    print(f"packages 目录大小: {sum(p.stat().st_size for p in packages_dir.glob('*.zip'))} bytes")

    sync_readme_table(plugins_index)


if __name__ == "__main__":
    main()
