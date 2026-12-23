import fs from "node:fs";
globalThis.document = { querySelector: () => null, createElement: () => ({ dataset: {} }), head: { appendChild: () => {} } };
const src = fs.readFileSync("hdhavensignin/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
let contribs = [];
const mountedFns = [];
let mounted = null;
const payload = {
  history: [{ date: "2026-12-22 08:30:00", status: "普通签到成功", reward: 10, mode: "normal", message: "获得 10 积分" }],
  runs: [{ id: "r1", time: "2026-12-22 08:30:01", status: "ok", summary: "普通签到成功：获得 10 积分", trigger: "scheduled" }],
  account: {
    id: 1, name: "tester", username: "tester", email: "a@b.c", points: 1234, level: "VIP", is_vip: true,
    checkin_today: true, last_checkin: "2026-12-22", retention_deadline: "2027-01-01", retention_state: "active", user_number: 9,
  },
  accountUpdatedAt: "2026-12-22 08:30:02", lastCheckinAt: "2026-12-22 08:30:01", signinMode: "normal", retry: {},
  schedule: { cron: "30 8 * * *", nextCheckinAt: "2026-12-23 08:30:00", retryAt: "", enabled: true },
};
const sdk = {
  vue: {
    defineComponent: (d) => d,
    h: (type, props, children) => ({ t: type, p: props, c: children }),
    ref: (v) => ({ value: v }),
    computed: (fn) => ({ get value() { return fn(); } }),
    onMounted: (fn) => { mounted = fn; mountedFns.push(fn); },
    resolveComponent: (n) => n,
  },
  request: async (path) => { if (path !== "/plugins/hdhavensignin/api/page") throw new Error("bad path " + path); return { success: true, data: payload }; },
  registerContribution: (cfg) => { contribs.push(cfg); },
  registerPage: () => {},
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
};
mod.install(sdk);
if (!contribs.length || contribs[0].slot !== "plugin.statistics") { console.log("MISSING contribution"); process.exit(1); }
const panel = contribs[0].component;
const render = panel.setup({ context: { close: () => {} } });
const vnode = render();
function callSlots(v) {
  const res = [];
  const c = v && v.c;
  if (Array.isArray(c)) c.forEach((x) => res.push(x));
  else if (c && typeof c === "object") {
    for (const k of Object.keys(c)) {
      const val = c[k];
      if (typeof val === "function") { const r = val(); if (Array.isArray(r)) res.push(...r); else if (r) res.push(r); }
      else if (val) res.push(val);
    }
  }
  return res;
}
const out = { v: vnode };
function deepJson0(v, depth) {
  if (depth > 30 || v === null || v === undefined) return "null";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return JSON.stringify(v);
  if (typeof v === "function") { try { return deepJson0(v(), depth + 1); } catch (e) { return "fn"; } }
  if (typeof v !== "object") return "null";
  if (Array.isArray(v)) return "[" + v.map((x) => deepJson0(x, depth + 1)).join(",") + "]";
  return "{" + Object.keys(v).map((k) => JSON.stringify(k) + ":" + deepJson0(v[k], depth + 1)).join(",") + "}";
}
const json = deepJson0(callSlots(vnode));
const card = callSlots(vnode)[0];
const cardKids = callSlots(card);
const pageDiv = cardKids.find((x) => x && x.t === "div" && x.p && x.p.style && (x.p.style.overflowY || x.p.style.overflow));
if (!pageDiv) { console.log("MISSING page container"); process.exit(1); }
const pageNode = callSlots(pageDiv)[0];
if (!pageNode || !pageNode.t || pageNode.t.name !== "HdhavenSigninPage") { console.log("MISSING page component"); process.exit(1); }
mountedFns.length = 0;
const pageRender = pageNode.t.setup();
if (mountedFns.length) await mountedFns[mountedFns.length - 1]();
function deepJson(v, depth) {
  if (depth > 30 || v === null || v === undefined) return "null";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return JSON.stringify(v);
  if (typeof v === "function") { try { return deepJson(v(), depth + 1); } catch (e) { return "fn"; } }
  if (typeof v !== "object") return "null";
  if (Array.isArray(v)) return "[" + v.map((x) => deepJson(x, depth + 1)).join(",") + "]";
  return "{" + Object.keys(v).map((k) => JSON.stringify(k) + ":" + deepJson(v[k], depth + 1)).join(",") + "}";
}
const pageOut = deepJson(pageRender());
for (const needle of ["tester", "1234", "普通签到成功", "运行记录", "今日已签到", "签到记录", "签到日历", "连续签到", "保号期限", "运行状态"]) {
  if (!pageOut.includes(needle)) { console.log("MISSING in page", needle); process.exit(1); }
}
for (const needle of ["栖影签到", "栖影 HDHaven 每日签到"]) {
  if (!json.includes(needle)) { console.log("MISSING", needle); process.exit(1); }
}
console.log("panel ok; contribution:", contribs[0].slot + "/" + contribs[0].key, "order", contribs[0].order);
