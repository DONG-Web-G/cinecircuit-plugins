#!/usr/bin/env python
"""Port original MoviePilot federation dist frontends to CineCircuit frontend.js verbatim.

The generated frontend.js executes the *unmodified* original compiled Vue components
(AppPage / Config) using CineCircuit's `__CINECIRCUIT_PLUGIN_VUE_RUNTIME__` Vue runtime
and globally registered Vuetify components, with a small API shim that maps the
original `plugin/<id>/<route>` calls to the CineCircuit `/plugins/<id>/api/<action>` endpoints.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Dict, List

ROOT = Path(__file__).resolve().parent.parent
NEST = ROOT / "mp-ref" / "4nest" / "plugins.v2"

HELPER = """
  const _export_sfc = (sfc, props) => {
    const target = sfc.__vccOpts || sfc;
    for (const [key, val] of props) target[key] = val;
    return target;
  };
"""

GRID_CSS = """
.v-row{display:flex;flex-wrap:wrap;flex:1 1 auto;margin:-12px;}
.v-row+.v-row{margin-top:12px;}
.v-row.v-row--dense{margin:-4px;}
.v-row.v-row--dense .v-col{padding:4px;}
.v-row--no-gutters{margin:0;}
.v-row--no-gutters>.v-col{padding:0;}
.v-col{flex-basis:0;flex-grow:1;max-width:100%;min-width:0;padding:12px;}
.v-col-auto{flex:0 0 auto;width:auto;max-width:100%;}
.v-col-1{flex:0 0 8.3333333333%;max-width:8.3333333333%;}
.v-col-2{flex:0 0 16.6666666667%;max-width:16.6666666667%;}
.v-col-3{flex:0 0 25%;max-width:25%;}
.v-col-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}
.v-col-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}
.v-col-6{flex:0 0 50%;max-width:50%;}
.v-col-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}
.v-col-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}
.v-col-9{flex:0 0 75%;max-width:75%;}
.v-col-10{flex:0 0 83.3333333333%;max-width:83.3333333333%;}
.v-col-11{flex:0 0 91.6666666667%;max-width:91.6666666667%;}
.v-col-12{flex:0 0 100%;max-width:100%;}
@media (min-width:600px){
.v-col-sm{flex-basis:0;flex-grow:1;max-width:100%;}
.v-col-sm-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}
.v-col-sm-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}
.v-col-sm-6{flex:0 0 50%;max-width:50%;}
.v-col-sm-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}
.v-col-sm-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}
.v-col-sm-12{flex:0 0 100%;max-width:100%;}
}
@media (min-width:960px){
.v-col-md-3{flex:0 0 25%;max-width:25%;}
.v-col-md-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}
.v-col-md-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}
.v-col-md-6{flex:0 0 50%;max-width:50%;}
.v-col-md-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}
.v-col-md-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}
.v-col-md-9{flex:0 0 75%;max-width:75%;}
.v-col-md-12{flex:0 0 100%;max-width:100%;}
}
@media (min-width:1280px){
.v-col-lg-3{flex:0 0 25%;max-width:25%;}
.v-col-lg-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}
.v-col-lg-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}
.v-col-lg-6{flex:0 0 50%;max-width:50%;}
.v-col-lg-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}
.v-col-lg-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}
.v-col-lg-12{flex:0 0 100%;max-width:100%;}
}
"""


def _parse_import(stmt: str):
    m = re.match(r"^import\s+(.+?)\s+from\s+['\"](.+?)['\"];?\s*$", stmt.strip())
    if not m:
        return None
    spec, source = m.group(1).strip(), m.group(2).strip()
    default_name = None
    named = []
    if spec.startswith("{"):
        named = [s.strip() for s in spec.strip("{}").split(",") if s.strip()]
    else:
        if "," in spec:
            default_name, rest = spec.split(",", 1)
            default_name = default_name.strip()
            rest = rest.strip()
            if rest.startswith("{"):
                named = [s.strip() for s in rest.strip("{}").split(",") if s.strip()]
        else:
            default_name = spec
    return default_name, named, source


def transform_module(js: str, injects: List[str], mod_refs: Dict[str, str]) -> tuple[str, Dict[str, str]]:
    """Return (module_function_body, exports_map alias->local)."""
    lines = js.splitlines(keepends=True)
    out: List[str] = []
    imports = []
    for ln in lines:
        if re.match(r"^import\s", ln):
            imports.append(ln)
            continue
        out.append(ln)
    js = "".join(out)
    assert "importShared" in js or True
    # Resolve imports into injected declarations
    for ln in imports:
        info = _parse_import(ln)
        if not info:
            raise ValueError("Unparsed import: " + ln)
        default_name, named, source = info
        if "federation_fn_import" in source or "export-helper" in source:
            continue
        base = re.sub(r"^.*/", "", source)
        mod_var = mod_refs.get(base)
        if not mod_var:
            raise ValueError("Unsupported relative import: " + source)
        if default_name:
            injects.append(f"  const {default_name} = {mod_var}.default;")
        for item in named:
            if " as " in item:
                orig, alias = [x.strip() for x in item.split(" as ", 1)]
            else:
                orig, alias = item, item
            if orig == "_":
                continue  # _export_sfc is provided by the module helper
            injects.append(f"  const {alias} = {mod_var}[{json.dumps(orig)}];")
    # Replace importShared('vue')
    js = re.sub(r"await\s+importShared\(\s*['\"]vue['\"]\s*\)", "__V", js)
    js = re.sub(r"importShared\(\s*['\"]vue['\"]\s*\)", "__V", js)
    if "importShared" in js:
        raise ValueError("Unresolved importShared usage remains")
    if re.search(r"(?m)^\s*import\b", js):
        raise ValueError("Unresolved import statement remains")
    # Exports
    exports: Dict[str, str] = {}
    for m in list(re.finditer(r"(?m)^export\s*\{([^}]*)\};?[ \t]*\n?", js)):
        for item in m.group(1).split(","):
            item = item.strip()
            if not item:
                continue
            if " as " in item:
                local, alias = [x.strip() for x in item.split(" as ", 1)]
            else:
                local = alias = item
            exports[alias] = local
    js = re.sub(r"(?m)^export\s*\{[^}]*\};?[ \t]*\n?", "", js)
    m = re.search(r"(?m)^export\s+default\s+([A-Za-z_$][\w$]*)\s*;?[ \t]*$", js)
    if m:
        exports["default"] = m.group(1)
        js = js[: m.start()] + js[m.end():]
    if re.search(r"(?m)^\s*export\b", js):
        raise ValueError("Unresolved export statement remains")
    if "default" not in exports:
        # fallback: look for component const named after file
        raise ValueError("No default export found; exports=" + repr(exports))
    return js, exports


def build_frontend(plugin_id: str, meta: dict, modules: List[dict], route_map: Dict[str, str], orig_plugin_id: str) -> str:
    """modules: list of dicts {var, file, css:[...]} ordered by dependency."""
    mod_refs: Dict[str, str] = {}
    blocks: List[str] = []
    for mod in modules:
        src_path = Path(mod["file"])
        raw = src_path.read_text(encoding="utf-8")
        injects: List[str] = []
        body, exports = transform_module(raw, injects, mod_refs)
        var = mod["var"]
        default_local = exports["default"]
        dep_block = "\n".join(injects)
        helper_block = "" if re.search(r"(?m)^\s*const\s+_export_sfc\s*=", body) else HELPER
        blocks.append(
            f"  const {var} = (() => {{\n"
            f"{helper_block}\n"
            f"{dep_block}\n"
            f"{body}\n"
            f"  return {{ default: {default_local} }};\n"
            f"  }})();\n"
        )
        mod_refs[src_path.name] = var
        css_parts = []
        for c in mod.get("css", []):
            css_parts.append(Path(c).read_text(encoding="utf-8"))
        mod["_css_text"] = "\n".join(css_parts)

    css_all = "\n".join([GRID_CSS] + [m.get("_css_text", "") for m in modules if m.get("_css_text")])
    route_json = json.dumps(route_map, ensure_ascii=False, indent=2)
    meta_json = json.dumps(meta, ensure_ascii=False, indent=2)

    js = f"""// CineCircuit frontend extension for {meta['title']} ({plugin_id}).
// Verbatim MoviePilot federation-dist AppPage / embedded Config port: the original
// compiled Vue components + scoped CSS are executed unmodified through CineCircuit's
// plugin Vue runtime and globally registered Vuetify components, with a thin API
// shim routing `plugin/<id>/<route>` calls to CineCircuit `/plugins/{plugin_id}/api/<action>`.
const __CC_PLUGIN_ID = {json.dumps(plugin_id)};
const __CC_STYLE_ID = {json.dumps("cc-plugin-" + plugin_id + "-mp-dist")};
const __CC_META = {meta_json};
const __CC_ROUTES = {route_json};
const __CC_DIST_CSS = {json.dumps(css_all, ensure_ascii=False)};

export function install(sdk) {{
  const RT = globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__ || sdk.vue || {{}};

  function __ensureStyle() {{
    if (typeof document === "undefined" || !document.head) return;
    let el = document.getElementById(__CC_STYLE_ID);
    if (!el) {{
      el = document.createElement("style");
      el.id = __CC_STYLE_ID;
      el.setAttribute("data-cc-plugin", __CC_PLUGIN_ID);
      document.head.appendChild(el);
    }}
    el.textContent = __CC_DIST_CSS;
  }}

  function __mkToast() {{
    const emit = (tone) => (msg) => {{
      try {{
        if (sdk.ui && typeof sdk.ui.notify === "function") {{
          sdk.ui.notify({{ title: String(msg == null ? "" : msg), detail: "", tone }});
        }}
      }} catch (e) {{ /* ignore */ }}
    }};
    return {{ success: emit("success"), error: emit("error"), warning: emit("warning"), info: emit("info") }};
  }}
  const __toast = __mkToast();

  function __inject(key, def, factory) {{
    if (key === "moviepilot:toast") return __toast;
    try {{
      if (typeof def === "function" && factory) return def();
      return def;
    }} catch (e) {{ return undefined; }}
  }}

  function __watch(source, cb, opts) {{
    opts = opts || {{}};
    const getter = typeof source === "function" ? source : () => (source && typeof source === "object" && "value" in source ? source.value : source);
    const snap = (v) => {{
      if (!opts.deep) return v;
      try {{ return JSON.stringify(v); }} catch (e) {{ return v; }}
    }};
    let prev, prevKey, timer = null, stopped = false;
    try {{ prev = getter(); }} catch (e) {{ prev = undefined; }}
    prevKey = snap(prev);
    const differ = (a, b, ka, kb) => {{
      if (opts.deep) return ka !== kb;
      if (Object.is(a, b)) return false;
      if (Array.isArray(a) && Array.isArray(b)) {{
        if (a.length !== b.length) return true;
        for (let i = 0; i < a.length; i += 1) if (!Object.is(a[i], b[i])) return true;
        return false;
      }}
      return true;
    }};
    const stop = () => {{ stopped = true; if (timer) {{ clearInterval(timer); timer = null; }} }};
    const tick = () => {{
      if (stopped) return;
      let next;
      try {{ next = getter(); }} catch (e) {{ return; }}
      const nextKey = snap(next);
      const changed = differ(prev, next, prevKey, nextKey);
      const old = prev;
      if (!changed) {{ prev = next; prevKey = nextKey; return; }}
      prev = next; prevKey = nextKey;
      try {{ cb(next, old); }} catch (e) {{ /* ignore component handler error */ }}
    }};
    timer = setInterval(tick, 50);
    if (typeof RT.onUnmounted === "function") {{ try {{ RT.onUnmounted(stop); }} catch (e) {{ /* ignore */ }} }}
    if (opts.immediate) {{ try {{ cb(prev, undefined); }} catch (e) {{ /* ignore */ }} }}
  }}

  const __mp = (a, b) => {{
    if (typeof RT.mergeProps === "function") return RT.mergeProps(a || {{}}, b || {{}});
    const out = Object.assign({{}}, a || {{}});
    for (const k of Object.keys(b || {{}})) {{
      if (k === "class") {{
        const x = out.class, y = b.class;
        out.class = [].concat(x || [], y || []);
      }} else out[k] = b[k];
    }}
    return out;
  }};

  // CC does not globally register VRow / VCol / VSnackbar; mount MP-equivalent
  // renderers (Vuetify grid DOM structure + classes) so the original templates resolve.
  const __VSnackbarStub = RT.defineComponent({{ name: "CCMpSnackbarStub", setup() {{ return () => null; }} }});
  const __VRow = RT.defineComponent({{
    name: "CCMpRow",
    props: {{ dense: Boolean, noGutters: Boolean, align: String, justify: String, tag: {{ type: [String, Object], default: "div" }} }},
    setup(props, {{ slots, attrs }}) {{
      return () => RT.h(props.tag, __mp(attrs, {{
        class: ["v-row", props.dense && "v-row--dense", props.noGutters && "v-row--no-gutters",
          props.align && ("align-" + props.align), props.justify && ("justify-" + props.justify)],
      }}), slots.default ? slots.default() : null);
    }},
  }});
  const __VCol = RT.defineComponent({{
    name: "CCMpCol",
    props: {{
      cols: [Number, String], sm: [Number, String], md: [Number, String], lg: [Number, String],
      xl: [Number, String], xxl: [Number, String], offset: [Number, String], order: [Number, String],
      tag: {{ type: [String, Object], default: "div" }},
    }},
    setup(props, {{ slots, attrs }}) {{
      return () => {{
        const cls = ["v-col"];
        const add = (bp, v) => {{
          if (v === undefined || v === null || v === "" || v === false) return;
          if (v === true) {{ cls.push("v-col" + (bp ? "-" + bp : "")); return; }}
          cls.push("v-col" + (bp ? "-" + bp : "") + "-" + v);
        }};
        add("", props.cols); add("sm", props.sm); add("md", props.md);
        add("lg", props.lg); add("xl", props.xl); add("xxl", props.xxl);
        if (props.offset !== undefined && props.offset !== null && props.offset !== "") cls.push("v-col-offset-" + props.offset);
        if (props.order !== undefined && props.order !== null && props.order !== "") cls.push("order-" + props.order);
        return RT.h(props.tag, __mp(attrs, {{ class: cls }}), slots.default ? slots.default() : null);
      }};
    }},
  }});

  const __resolveOrig = typeof RT.resolveComponent === "function" ? RT.resolveComponent : ((n) => n);
  const __V = Object.assign({{}}, RT, {{
    inject: __inject,
    watch: __watch,
    nextTick: (fn) => Promise.resolve().then(fn),
    resolveComponent: (name) => {{
      const n = String(name || "").toLowerCase();
      if (n === "v-row") return __VRow;
      if (n === "v-col") return __VCol;
      if (n === "v-snackbar") return __VSnackbarStub;
      return __resolveOrig(name);
    }},
  }});

  // ---- original MoviePilot modules (verbatim, inlined) ----
{''.join(blocks)}
  const __OriginalPage = __mod_AppPage.default;

  // ---- MoviePilot API shim: plugin/<id>/<route> -> /plugins/<cc-id>/api/<action> ----
  const __API = (() => {{
    // MoviePilot-only host endpoints the original Config.vue probes for the downloader
    // name list. CineCircuit has no such route; short-circuit to an empty array so the
    // probe degrades silently (the parent AppPage already passes downloader names).
    const __HOST_ABSENT = new Set(["download/clients", "system/setting/downloaders", "system/setting/Downloaders"]);
    const build = (path, config) => {{
      let raw = String(path == null ? "" : path).replace(/^\\/+/, "");
      const m = raw.match(/^plugin\\/[^/]+\\/(.*)$/);
      const rest = (m ? m[1] : raw).replace(/^\\/+/, "").replace(/\\/+$/, "");
      const action = __CC_ROUTES[rest] || rest.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      let url = "/plugins/" + __CC_PLUGIN_ID + "/api/" + action;
      const params = config && config.params;
      if (params && typeof params === "object") {{
        const parts = [];
        for (const key of Object.keys(params)) {{
          const val = params[key];
          if (val === undefined || val === null) continue;
          parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(val)));
        }}
        if (parts.length) url += "?" + parts.join("&");
      }}
      return url;
    }};
    const send = (path, method, config, body) => {{
      let raw = String(path == null ? "" : path).replace(/^\\/+/, "");
      const m = raw.match(/^plugin\\/[^/]+\\/(.*)$/);
      const rest = (m ? m[1] : raw).replace(/^\\/+/, "").replace(/\\/+$/, "");
      if (__HOST_ABSENT.has(rest.toLowerCase()) || __HOST_ABSENT.has(raw.toLowerCase())) {{
        return Promise.resolve([]);
      }}
      const opts = {{ method }};
      if (body !== undefined) opts.body = JSON.stringify(body);
      return sdk.request(build(path, config), opts);
    }};
    return {{
      get: (path, config) => send(path, "GET", config, undefined),
      post: (path, body, config) => send(path, "POST", config, body === undefined ? {{}} : body),
      put: (path, body, config) => send(path, "PUT", config, body === undefined ? {{}} : body),
      delete: (path, config) => send(path, "DELETE", config, undefined),
    }};
  }})();

  // Neutralise CineCircuit's app-level Vuetify defaults. The original MoviePilot
  // components already declare their own `variant`/`density`/`rounded` explicitly
  // (Vuetify 3 style), so we must NOT override those. The only host pollution to strip
  // is the `.app-field` class injected via defaults (it restyles every text/select
  // control) and the inset switch / squared chip defaults.
  const __MP_DEFAULTS = {{
    VSwitch: {{ inset: false }},
    VChip: {{ rounded: "lg" }},
    VTextField: {{ class: "", variant: "outlined", density: "compact", hideDetails: "auto" }},
    VTextarea: {{ class: "", variant: "outlined", density: "compact", hideDetails: "auto" }},
    VSelect: {{ class: "", variant: "outlined", density: "compact", hideDetails: "auto" }},
    VAutocomplete: {{ class: "", variant: "outlined", density: "compact", hideDetails: "auto" }},
    VCombobox: {{ class: "", variant: "outlined", density: "compact", hideDetails: "auto" }},
  }};

  const __HostPage = RT.defineComponent({{
    name: "MpDistHostPage",
    setup() {{
      return () => {{
        const page = RT.h(__OriginalPage, {{ api: __API, pluginId: {json.dumps(orig_plugin_id)}, navKey: "main" }});
        const DP = __resolveOrig("VDefaultsProvider");
        if (!DP || typeof DP === "string") return page;
        return RT.h(DP, {{ defaults: __MP_DEFAULTS }}, {{ default: () => page }});
      }};
    }},
  }});

  __ensureStyle();

  sdk.registerPage({{
    pluginId: __CC_PLUGIN_ID,
    route: "plugin-" + __CC_PLUGIN_ID,
    title: __CC_META.title,
    icon: __CC_META.icon,
    section: "tools",
    order: __CC_META.order,
    component: __HostPage,
  }});
}}
"""
    return js


def port_emby():
    assets = NEST / "embyusermanager" / "dist" / "assets"
    route_map = {
        "overview": "overview",
        "emby/user/create": "emby_user_create",
        "emby/user/update": "emby_user_update",
        "emby/user": "emby_user",
        "user/status": "user_status",
        "user/access-list": "user_access_list",
        "config": "config",
        "user/subscribes": "user_subscribes",
        "user/delete": "user_delete",
        "approval/action": "approval_action",
        "approval/clear": "approval_clear",
    }
    meta = {"title": "Emby用户管理", "icon": "mdi-account-group-outline", "order": 39, "key": "embyusermanager-overview"}
    modules = [{
        "var": "__mod_AppPage",
        "file": str(assets / "__federation_expose_AppPage-BIe9p5hM.js"),
        "css": [str(assets / "__federation_expose_AppPage-CxQj4wwl.css")],
    }]
    js = build_frontend("embyusermanager", meta, modules, route_map, "EmbyUserManager")
    out = ROOT / "embyusermanager" / "frontend.js"
    out.write_text(js, encoding="utf-8")
    print("wrote", out, len(js))


def port_seed():
    assets = NEST / "seedcleaner" / "dist" / "assets"
    route_map = {
        "config": "config",
        "overview": "overview",
        "history": "history",
        "templates": "templates",
        "templates/import": "templates_import",
        "dry-run": "dry_run",
        "run": "run",
        "regex/test": "regex_test",
    }
    meta = {"title": "保种管家", "icon": "mdi-broom", "order": 38, "key": "seedcleaner-overview"}
    modules = [
        {
            "var": "__mod_Config",
            "file": str(assets / "__federation_expose_Config-6y2I8eE9.js"),
            "css": [str(assets / "__federation_expose_Config-BDY8yK1M.css")],
        },
        {
            "var": "__mod_AppPage",
            "file": str(assets / "__federation_expose_AppPage-B6RQ_sSz.js"),
            "css": [str(assets / "__federation_expose_AppPage-DSIGaZrf.css")],
        },
    ]
    js = build_frontend("seedcleaner", meta, modules, route_map, "SeedCleaner")
    out = ROOT / "seedcleaner" / "frontend.js"
    out.write_text(js, encoding="utf-8")
    print("wrote", out, len(js))


if __name__ == "__main__":
    port_emby()
    port_seed()
