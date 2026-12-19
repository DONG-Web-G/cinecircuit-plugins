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
        names = archive.namelist()
        if "manifest.json" not in names:
            fail("manifest.json missing from zip")
        archive_manifest = json.loads(archive.read("manifest.json").decode("utf-8"))
        if archive_manifest.get("id") != plugin_id or archive_manifest.get("version") != version:
            fail("zip manifest id/version mismatch")
        for name in names:
            if name.startswith("/") or ".." in Path(name).parts:
                fail(f"unsafe zip entry: {name}")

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

    temp_dir = Path(tempfile.mkdtemp(prefix=f"plugin-{plugin_id}-"))
    try:
        with zipfile.ZipFile(zip_path) as archive:
            archive.extractall(temp_dir)
        shutil.rmtree(target)
        shutil.copytree(temp_dir, target)
        for path in target.rglob("*"):
            if path.is_file():
                os.chmod(path, 0o755)
            elif path.is_dir():
                os.chmod(path, 0o755)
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
