// Verifies the verbatim MoviePilot-dist ported frontends execute in a Vue-like runtime.
import fs from "node:fs";

// browser-ish globals for the components' setup code
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", id: "", setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, appendChild() {}, getContext: () => ({}), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, navigator: {} };

const mounted = [];
const unmounted = [];

const mkNode = (type, props, children) => ({ __vnode: true, type, props: props || {}, children });
const R = {
  Fragment: Symbol("Fragment"),
  defineComponent: (o) => o,
  h: (t, p, c) => mkNode(t, p, c),
  createVNode: (t, p, c) => mkNode(t, p, c),
  createBlock: (t, p, c) => mkNode(t, p, c),
  createElementVNode: (t, p, c) => ({ __el: true, type: t, props: p || {}, children: c }),
  createElementBlock: (t, p, c) => ({ __el: true, type: t, props: p || {}, children: c }),
  createTextVNode: (txt) => ({ __text: String(txt) }),
  createCommentVNode: () => null,
  openBlock: () => {},
  withCtx: (fn) => fn,
  withModifiers: (fn) => fn,
  renderList: (src, fn) => {
    if (Array.isArray(src)) return src.map((x, i) => fn(x, i));
    if (src && typeof src === "object") return Object.keys(src).map((k) => fn(src[k], k));
    if (typeof src === "number") return Array.from({ length: src }, (_, i) => fn(i + 1, i));
    return [];
  },
  toDisplayString: (v) => (v == null ? "" : String(v)),
  normalizeClass: (v) => {
    if (Array.isArray(v)) return v.map(R.normalizeClass).filter(Boolean).join(" ");
    if (v && typeof v === "object") return Object.keys(v).filter((k) => v[k]).join(" ");
    return v == null ? "" : String(v);
  },
  normalizeStyle: (v) => v,
  mergeProps: (a, b) => {
    a = a || {}; b = b || {};
    const out = Object.assign({}, a, b);
    if (a.class || b.class) out.class = [].concat(a.class || [], b.class || []);
    return out;
  },
  unref: (v) => (v && typeof v === "object" && "value" in v ? v.value : v),
  isRef: (v) => !!(v && typeof v === "object" && "value" in v),
  resolveComponent: (name) => name,
  resolveDynamicComponent: (c) => c,
  onMounted: (fn) => { mounted.push(fn); },
  onUnmounted: (fn) => { unmounted.push(fn); },
  computed: (arg) => {
    if (typeof arg === "function") return { get value() { return arg(); } };
    return { get value() { return arg.get ? arg.get() : undefined; }, set value(v) { if (arg.set) arg.set(v); } };
  },
  reactive: (o) => o,
  ref: (v) => ({ __v_isRef: true, value: v }),
};
globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__ = R;

function invokeComponent(comp, props, slots) {
  if (typeof comp.setup === "function") {
    const res = comp.setup(props || {}, {
      emit: () => {}, expose: () => {}, attrs: props || {}, slots: slots || {},
    });
    if (typeof res === "function") {
      const ctx = new Proxy(Object.assign({}, props || {}), {
        get(o, k) {
          if (k in o) return o[k];
          if (k === "$slots") return slots || {};
          if (k === "$attrs") return props || {};
          return undefined;
        },
      });
      return res(ctx, []);
    }
    return null;
  }
  if (typeof comp.render === "function") {
    const ctx = new Proxy(Object.assign({}, props || {}), { get(o, k) { if (k in o) return o[k]; if (k === "$slots") return slots || {}; return undefined; } });
    return comp.render(ctx, [], {}, []);
  }
  return null;
}

function expand(node, depth = 0) {
  if (node == null || depth > 60) return [];
  if (Array.isArray(node)) return node.flatMap((n) => expand(n, depth + 1));
  if (typeof node === "string" || typeof node === "number") return [String(node)];
  if (node.__text !== undefined) return [String(node.__text)];
  if (typeof node.default === "function" && !node.__el && !node.__vnode) {
    return expand(node.default(), depth + 1);
  }
  if (node.__el) {
    let ch = node.children;
    if (ch && typeof ch === "object" && !Array.isArray(ch)) ch = ch.default ? ch.default() : ch;
    return expand(ch, depth + 1);
  }
  const t = node.type;
  if (!t) return [];
  if (t === R.Fragment) return expand(node.children, depth + 1);
  if (typeof t === "string") return expand(node.children, depth + 1);
  if (typeof t === "object") {
    const rendered = invokeComponent(t, node.props, node.children);
    return rendered == null ? [] : expand(rendered, depth + 1);
  }
  return [];
}

function mountPage(entry, route, requestMock) {
  let page = null, contrib = null;
  const calls = [];
  const sdk = {
    vue: R,
    ui: {
      components: {},
      tokens: {},
      notify(o) { calls.push(["notify", o && o.title, o && o.tone]); },
    },
    request: async (path, opts) => {
      calls.push([path, (opts && opts.method) || "GET", opts && opts.body]);
      return requestMock(path, opts);
    },
    registerPage(c) { page = c; },
    registerContribution(c) { contrib = c; },
  };
  entry.install(sdk);
  if (!page || page.route !== route) throw new Error("page not registered");
  if (!contrib || contrib.slot !== "plugin.statistics") throw new Error("contribution not registered");
  mounted.length = 0; unmounted.length = 0;
  // HostPage render returns the original component VNode
  const hostNode = invokeComponent(page.component, {}, {});
  if (!hostNode || !hostNode.type || typeof hostNode.type.setup !== "function") throw new Error("host did not render original component");
  const original = hostNode.type;
  const instRender = original.setup(hostNode.props || {}, { emit: () => {}, expose: () => {} });
  for (const fn of mounted.splice(0)) fn();
  const ctxProxy = new Proxy(Object.assign({}, hostNode.props || {}), { get(o, k) { if (k in o) return o[k]; if (k === "$slots") return {}; if (k === "$attrs") return {}; return undefined; } });
  return { page, contrib, calls, render: () => expand(instRender(ctxProxy, [])), rerender: async () => { await new Promise((r) => setTimeout(r, 80)); return expand(instRender(ctxProxy, [])); } };
}

const embySample = {
  success: true,
  message: "",
  data: {
    config: {
      enabled: true, allow_mode: "whitelist", allow_emby_admin: true,
      subscribe_approval_enabled: true, approval_notify_telegram: true, approval_tg_chat_id: "",
      whitelist: ["alice"], blacklist: [], allowed_servers: [], approval_bypass_users: [],
    },
    servers: [{ name: "Emby", user_count: 1, error: "", folders: [{ id: "f1", name: "电影" }], users: [{ id: "e1", name: "alice" }] }],
    stats: { emby_user_count: 1, mp_registered_count: 1, allowed_user_count: 1, total_subscribe_count: 3, pending_approval_count: 1 },
    users: [
      {
        username: "alice", user_id: 2, registered_in_mp: true, is_active: true, emby_id: "e1",
        emby_servers: ["Emby"], emby_is_admin: false, emby_is_disabled: false, has_password: true,
        server_accounts: { Emby: { server: "Emby", user_id: "e1", name: "alice", is_admin: false, is_disabled: false, is_hidden: false, enable_all_folders: true, enabled_folders: [], enable_remote_access: true, enable_downloading: true, enable_video_transcoding: true, enable_audio_transcoding: true, simultaneous_stream_limit: 2 } },
        last_login_date: null, last_activity_date: null, movie_sub_count: 1, tv_sub_count: 2, total_sub_count: 3,
        pending_sub_count: 1, in_whitelist: true, in_blacklist: false, in_approval_bypass: false,
        access_status: "allowed", access_reason: "命中白名单",
      },
    ],
    approvals: [
      { id: "ap1", username: "alice", title: "流浪地球", year: "2019", type: "movie", season: null, status: "pending", poster: "", overview: "科幻电影", created_at: "2026-12-19 00:00:00", handled_at: "", handled_by: "", subscribe_id: "" },
    ],
  },
};

const seedConfig = {
  enabled: true, notify: true, cron: "*/30 * * * *", protect_tags: ["保种", "辅种"], global_exclude_regex: "", only_completed: true,
  rules: [{ id: "r1", name: "达标清理", enabled: true, delete_files: true, require_transferred: true, allow_incomplete: false, metric_logic: "any", min_ratio: 2, min_seeding_hours: 72, states: ["seeding", "paused"], downloaders: [], name_regex: "", exclude_name_regex: "", save_path_regex: "", exclude_save_path_regex: "", tracker_regex: "", exclude_tracker_regex: "", tracker_msg_regex: "", category_regex: "", tag_regex: "", exclude_tag_regex: "" }],
  disk_guard: { enabled: false, free_space_threshold_gb: 50, target_free_space_gb: 100, min_protect_hours: 72, sort_by: "oldest_seeding", delete_files: true },
};

async function testEmby() {
  const mod = await import("data:text/javascript;base64," + Buffer.from(fs.readFileSync("embyusermanager/frontend.js", "utf8")).toString("base64"));
  const ctx = mountPage(mod, "plugin-embyusermanager", (path) => {
    if (path.includes("/api/overview")) return embySample;
    return { success: true, message: "ok", data: [] };
  });
  const nodes = await ctx.rerender();
  const text = nodes.join("");
  for (const needle of ["Emby", "alice"]) {
    if (!text.includes(needle)) throw new Error("emby page missing: " + needle + " (len=" + text.length + ")");
  }
  console.log("EMBY_TEXT:", text.slice(0, 260));
  console.log("EMBY_DIST_OK nodesChars=", text.length, "calls=", JSON.stringify(ctx.calls.map((c) => c[0])));
}

async function testSeed() {
  const mod = await import("data:text/javascript;base64," + Buffer.from(fs.readFileSync("seedcleaner/frontend.js", "utf8")).toString("base64"));
  const ctx = mountPage(mod, "plugin-seedcleaner", (path) => {
    if (path.includes("/api/config")) return { success: true, message: "", data: seedConfig };
    if (path.includes("/api/overview")) return { success: true, message: "", data: { downloaders: [{ name: "qb-main", type: "qbittorrent", torrent_count: 2, seeding_count: 2, total_size_gb: 10, free_space_gb: 400, total_space_gb: 4000, download_speed: 0, upload_speed: 100, low_space: false }], errors: [] } };
    if (path.includes("/api/templates")) return { success: true, message: "", data: [{ id: "ratio_or_time", name: "达标清理", description: "desc", rule: {} }] };
    if (path.includes("/api/history")) return { success: true, message: "", data: [] };
    return { success: true, message: "", data: {} };
  });
  const nodes = await ctx.rerender();
  const text = nodes.join("");
  for (const needle of ["qb-main"]) {
    if (!text.includes(needle)) throw new Error("seed page missing: " + needle + " (len=" + text.length + ")");
  }
  console.log("SEED_TEXT:", text.slice(0, 280));
  console.log("SEED_DIST_OK nodesChars=", text.length, "calls=", JSON.stringify(ctx.calls.map((c) => c[0])));
}

try {
  await testEmby();
  await testSeed();
  console.log("MP_DIST_FRONT_OK");
  process.exit(0);
} catch (err) {
  console.error("FAILED:", err && err.message);
  console.error(((err && err.stack) || "").split("\n").filter((l) => !l.includes("base64")).slice(0, 8).join("\n"));
  process.exit(1);
}
