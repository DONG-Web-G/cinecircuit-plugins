#!/usr/bin/env python3
"""Update an installed CineCircuit plugin package in place on fnOS.

Usage: python3 /tmp/cc_deploy.py /tmp/<payload>.json

Payload keys: id, version, zip, sha256, manifest (normalized manifest dict).
The plugin's enabled/trusted/config/granted_permissions state is preserved.
"""
import hashlib
import json
import os
import shutil
import sqlite3
import stat
import sys
import tempfile
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path("/vol2/1000/Docker/cinecircuit")
DB_PATH = BASE_DIR / "config" / "cc.db"
PLUGINS_DIR = BASE_DIR / "plugin-installed"
BACKUPS_DIR = BASE_DIR / "backups"


def fail(message):
    print(json.dumps({"success": False, "message": message}, ensure_ascii=False))
    sys.exit(1)


def main():
    if len(sys.argv) != 2:
        fail("usage: cc_deploy.py <payload.json>")
    payload = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    plugin_id = str(payload["id"])
    version = str(payload["version"])
    zip_path = Path(payload["zip"])
    expected_sha = str(payload["sha256"]).lower()
    manifest = payload["manifest"]

    if not zip_path.exists():
        fail(f"zip not found: {zip_path}")
    digest = hashlib.sha256(zip_path.read_bytes()).hexdigest()
    if digest != expected_sha:
        fail(f"sha256 mismatch: {digest} != {expected_sha}")

    with zipfile.ZipFile(zip_path) as archive:
        infos = archive.infolist()
        names = [info.filename for info in infos]
        for info in infos:
            name = info.filename
            if name.startswith("/") or "\\" in name or ".." in Path(name).parts:
                fail(f"unsafe zip entry: {name}")
            if stat.S_ISLNK(info.external_attr >> 16):
                fail(f"symlink zip entry not allowed: {name}")
        manifest_entry = None
        strip_prefix = ""
        if "manifest.json" in names:
            manifest_entry = "manifest.json"
        else:
            top_dirs = {n.split("/", 1)[0] for n in names if "/" in n}
            if len(top_dirs) == 1:
                prefix = next(iter(top_dirs)) + "/"
                if f"{prefix}manifest.json" in names and all(n.startswith(prefix) for n in names):
                    manifest_entry = f"{prefix}manifest.json"
                    strip_prefix = prefix
        if not manifest_entry:
            fail("manifest.json missing from zip")
        archive_manifest = json.loads(archive.read(manifest_entry).decode("utf-8"))
        if archive_manifest.get("id") != plugin_id or archive_manifest.get("version") != version:
            fail("zip manifest id/version mismatch")

    target = PLUGINS_DIR / plugin_id
    if not target.exists():
        fail(f"plugin not installed: {plugin_id}")

    conn = sqlite3.connect(DB_PATH)
    row = conn.execute(
        "SELECT version, enabled, trusted FROM plugin_installations WHERE id = ?",
        (plugin_id,),
    ).fetchone()
    if row is None:
        conn.close()
        fail(f"plugin row not found: {plugin_id}")
    old_version = row[0]

    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    BACKUPS_DIR.mkdir(parents=True, exist_ok=True)
    backup_dir = BACKUPS_DIR / f"plugin-{plugin_id}-{old_version}-{stamp}"
    db_backup = BACKUPS_DIR / f"cc.db.before-{plugin_id}-{version}-{stamp}"
    shutil.copytree(target, backup_dir)
    shutil.copy2(DB_PATH, db_backup)

    temp_dir = Path(tempfile.mkdtemp(prefix=f"plugin-{plugin_id}-", dir=PLUGINS_DIR))
    replaced_target = False
    try:
        with zipfile.ZipFile(zip_path) as archive:
            archive.extractall(temp_dir)
        extracted_root = temp_dir / strip_prefix.rstrip("/") if strip_prefix else temp_dir
        for path in extracted_root.rglob("*"):
            if path.is_file():
                os.chmod(path, 0o644)
            elif path.is_dir():
                os.chmod(path, 0o755)
        shutil.rmtree(target)
        replaced_target = True
        shutil.move(str(extracted_root), str(target))
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")
        conn.execute(
            "UPDATE plugin_installations SET version = ?, manifest_json = ?, "
            "package_sha256 = ?, source = 'zip', source_url = ?, updated_at = ? WHERE id = ?",
            (
                version,
                json.dumps(manifest, ensure_ascii=False),
                digest,
                zip_path.name,
                now,
                plugin_id,
            ),
        )
        conn.commit()
        state = conn.execute(
            "SELECT version, enabled, trusted, granted_permissions_json, config_json "
            "FROM plugin_installations WHERE id = ?",
            (plugin_id,),
        ).fetchone()
    except Exception as exc:
        conn.rollback()
        if replaced_target:
            try:
                if target.exists():
                    shutil.rmtree(target)
                shutil.copytree(backup_dir, target)
            except Exception:
                pass
        fail(f"deploy failed and rolled back: {exc}")
    finally:
        conn.close()
        shutil.rmtree(temp_dir, ignore_errors=True)

    print(
        json.dumps(
            {
                "success": True,
                "id": plugin_id,
                "previous_version": old_version,
                "version": state[0],
                "enabled": bool(state[1]),
                "trusted": bool(state[2]),
                "granted_permissions": json.loads(state[3] or "[]"),
                "config_keys": sorted(json.loads(state[4] or "{}").keys()),
                "backup_dir": str(backup_dir),
                "db_backup": str(db_backup),
                "sha256": digest,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
