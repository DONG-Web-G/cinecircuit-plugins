import json, re
from pathlib import Path
root = Path(__file__).resolve().parent.parent
tpl = (root / "tools" / "seed_frontend.tpl.js").read_text(encoding="utf-8")
dist = root / "mp-ref" / "4nest" / "plugins.v2" / "seedcleaner" / "dist" / "assets"
app_css = (dist / "__federation_expose_AppPage-DSIGaZrf.css").read_text(encoding="utf-8")
cfg_css = (dist / "__federation_expose_Config-BDY8yK1M.css").read_text(encoding="utf-8")
def strip_scope(css):
    css = re.sub(r"\[data-v-[0-9a-f]+\]", "", css)
    out = []
    for ln in css.splitlines():
        if not ln.strip():
            if out and out[-1] != "":
                out.append("")
            continue
        out.append(ln.strip())
    return "\n".join(out).strip()
app_css, cfg_css = strip_scope(app_css), strip_scope(cfg_css)
js = tpl.replace("__APP_CSS__", json.dumps(app_css, ensure_ascii=False)).replace("__CONFIG_CSS__", json.dumps(cfg_css, ensure_ascii=False))
out = root / "seedcleaner" / "frontend.js"
out.write_text(js, encoding="utf-8")
print("wrote", out, len(js), "app", len(app_css), "cfg", len(cfg_css))
