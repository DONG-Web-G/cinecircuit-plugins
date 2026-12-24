"""Run offline checks from the repository root using python tools/check_plugins.py.

Requires Python 3.12, httpx, pydantic 2, beautifulsoup4, fastapi and Node.js 22+.
Use --python-only when Node.js is unavailable. No live CC or downloader is needed.
"""

import hashlib
import json
import runpy
import subprocess
import sys
import zipfile
from pathlib import Path

from release_plugin import normalize_manifest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def verify_packages(ids):
    readme = (ROOT / "README.md").read_text()
    catalog = json.loads((ROOT / "plugins.json").read_text())["plugins"]
    entries = {e["manifest"]["id"]: e for e in catalog}
    assert len(entries) == len(catalog), "duplicate plugin id"
    for pid in ids:
        entry = entries[pid]
        directory = ROOT / "plugins" / pid
        manifest = json.loads((directory / "manifest.json").read_text())
        assert entry["manifest"] == normalize_manifest(manifest), pid
        assert f"| {pid} | {manifest['name']} | {manifest['version']} |" in readme, pid
        archive = ROOT / entry["package_url"]
        assert hashlib.sha256(archive.read_bytes()).hexdigest() == entry["sha256"], pid
        with zipfile.ZipFile(archive) as z:
            assert not z.testzip(), pid
            assert len(z.namelist()) == len(set(z.namelist())), pid
            paths = {
                p.relative_to(directory).as_posix()
                for p in directory.rglob("*")
                if p.is_file()
                and not p.is_symlink()
                and not {"__pycache__", ".git", ".ruff_cache", ".pytest_cache"}.intersection(p.parts)
                and not p.name.startswith(".")
                and p.suffix not in {".pyc", ".pyo", ".zip", ".log", ".bak"}
                and (p.suffix != ".md" or p.name in {"README.md", "CHANGELOG.md"})
            }
            assert set(z.namelist()) == paths, (pid, set(z.namelist()) ^ paths)
            for name in paths:
                content = (directory / name).read_bytes()
                if name.endswith(".py"):
                    compile(content, name, "exec")
                assert content.replace(b"\r\n", b"\n") == z.read(name).replace(b"\r\n", b"\n"), (
                    pid,
                    name,
                )
    print(f"Verified {len(ids)} packages")


def main():
    if sys.argv[1:2] == ["--harness"]:
        from tools.test_plugin_regressions import host_modules

        sys.path.insert(0, str(ROOT / "plugins"))
        sys.modules.update(host_modules())
        runpy.run_path(str(ROOT / "tools" / f"test_{sys.argv[2]}.py"), run_name="__main__")
        return
    ids = sorted(
        p.parent.name
        for p in (ROOT / "plugins").glob("*/manifest.json")
        if p.parent.name != "embyusermanager"
    )
    verify_packages(ids)
    subprocess.run(
        [
            sys.executable, "-m", "unittest", "tools.test_plugin_regressions",
            "tools.test_barkmsg", "tools.test_subtitlemanualupload",
        ],
        cwd=ROOT,
        check=True,
    )
    for name in (
        "downloadsitetag",
        "fengchao",
        "ptdepilermp",
        "seedcleaner",
        "seedcleaner_tracker",
        "sitedailystatistic",
        "subscribereminder",
    ):
        subprocess.run([sys.executable, __file__, "--harness", name], cwd=ROOT, check=True)
    if "--python-only" in sys.argv:
        return
    for pid in ids:
        subprocess.run(
            ["node", "--input-type=module", "--check"],
            check=True,
            input=(ROOT / "plugins" / pid / "frontend.js").read_bytes(),
        )
    subprocess.run(["node", "tools/smoke_dashboard_widgets.mjs", "tools", *ids], cwd=ROOT, check=True)
    subprocess.run(["node", "tools/smoke_barkmsg_front.mjs"], cwd=ROOT, check=True)
    for panel in ("dst", "ptd", "savept", "sd", "seed", "sr", "fengchao", "hdh"):
        subprocess.run(["node", f"../tools/smoke_{panel}_front.mjs"], cwd=ROOT / "plugins", check=True)
    subprocess.run(["node", "../tools/smoke_fengchao_front_empty.mjs"], cwd=ROOT / "plugins", check=True)


if __name__ == "__main__":
    main()
