import fs from "node:fs";
const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : (typeof k === "string" ? () => {} : undefined)) });
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", addEventListener() {}, removeEventListener() {}, appendChild() {}, getContext: () => fakeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({ position: "static", overflowY: "visible" }), addEventListener() {}, removeEventListener() {}, scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout, innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1 };
globalThis.getComputedStyle = globalThis.window.getComputedStyle;
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;

const pageData = { success: true, data: {
  config: { enabled: true, cron: "59 23 * * *", dashboard_type: "today", notify_type: "inc" },
  today: "2026-12-19", saved_at: "2026-12-19 23:59:00", has_data: true, days: 3,
  total: { upload: "184.59 TB", download: "9.91 TB", seeding: "0", seeding_size: "0 B" },
  today_upload: { total_gb: 3160.32, items: [{ name: "馒头", value_gb: 3160.32 }, { name: "观众", value_gb: 0 }].filter((x) => x.value_gb > 0) },
  today_download: { total_gb: 430.08, items: [{ name: "馒头", value_gb: 430.08 }] },
  sites: [{ site_name: "馒头", domain: "kp.m-team.cc", username: "—", user_level: "—", upload: "183.09 TB", download: "9.42 TB", ratio: "19.429", bonus: "272,990.2", seeding: 0, seeding_size: "0 B", updated_day: "2026-12-19" }],
} };
let page = null, contrib = null; const mounted = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), reactive: (v) => v, onMounted: (fn) => { mounted.push(fn); }, onUnmounted: () => {}, resolveComponent: (n) => n },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path) => { if (path.endsWith("/api/page") || path.endsWith("/api/refresh")) return pageData; throw new Error("unexpected " + path); },
  registerPage: (c) => { page = c; }, registerContribution: (c) => { contrib = c; },
};
const src = fs.readFileSync("sitedailystatistic/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
mod.install(sdk);
const walk = (node, out = []) => { if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; } if (typeof node === "string" || typeof node === "number") { out.push({ t: "#text", text: String(node) }); return out; } if (!node || typeof node !== "object") return out; if (node.t !== undefined) out.push(node); let c = node.c; if (typeof c === "function") c = c(); else if (c && typeof c === "object" && typeof c.default === "function") c = c.default(); walk(c, out); return out; };
const render = page.component.setup({});
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 20));
const nodes = walk(render());
const text = JSON.stringify(nodes);
for (const needle of ["站点每日数据统计", "统计时间 59 23 * * *", "通知：今日增量数据", "总上传量", "184.59 TB", "总下载量", "9.91 TB", "总做种数", "总做种体积", "今日上传（2026-12-19）共 3160.32 GB", "今日下载（2026-12-19）共 430.08 GB", "conic-gradient", "馒头", "19.429", "272,990.2", "分享率", "做种体积", "销量" ].filter((x) => x !== "销量")) {
  if (!text.includes(needle)) throw new Error("missing: " + needle);
}
for (const comp of ["VCard", "VCardText", "VTable", "VIcon", "VBtn"]) {
  if (!nodes.some((n) => n.t === comp)) throw new Error("component not used: " + comp);
}
if (!contrib || contrib.slot !== "plugin.statistics") throw new Error("contribution missing");
console.log("SD_FRONT_OK nodes=", nodes.length);
process.exit(0);
