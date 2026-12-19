import fs from "node:fs";
const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : (typeof k === "string" ? () => {} : undefined)) });
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", addEventListener() {}, removeEventListener() {}, appendChild() {}, getContext: () => fakeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({ position: "static", overflowY: "visible" }), addEventListener() {}, removeEventListener() {}, scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout, innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1 };
globalThis.getComputedStyle = globalThis.window.getComputedStyle;
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;

const status = { success: true, data: { today: "2026-12-19", subscription_count: 2, config: { enabled: true, cron: "0 9 * * *", subtype: ["movie", "tv"], msgtype: "Plugin", notification_enabled: true }, last_run: { time: "2026-12-19 09:00:00", today: "2026-12-19", subscriptions: 2, tv_count: 1, movie_count: 1, sent: 2, skipped: 0, tv_items: ["雪中悍刀行 (2026) S01E03-E04"], movie_items: ["流浪地球 (2019)"] } } };
let page = null, contrib = null; const mounted = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), reactive: (v) => v, onMounted: (fn) => { mounted.push(fn); }, onUnmounted: () => {}, resolveComponent: (n) => n },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path) => { if (path.endsWith("/api/status")) return status; throw new Error("unexpected " + path); },
  registerPage: (c) => { page = c; }, registerContribution: (c) => { contrib = c; },
};
const src = fs.readFileSync("subscribereminder/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
mod.install(sdk);
const walk = (node, out = []) => { if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; } if (typeof node === "string" || typeof node === "number") { out.push({ t: "#text", text: String(node) }); return out; } if (!node || typeof node !== "object") return out; if (node.t !== undefined) out.push(node); let c = node.c; if (typeof c === "function") c = c(); else if (c && typeof c === "object" && typeof c.default === "function") c = c.default(); walk(c, out); return out; };
const mountedFns = page.component.setup({});
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 20));
const nodes = walk(mountedFns());
const text = JSON.stringify(nodes);
for (const needle of ["订阅提醒", "推送当天订阅更新内容", "已启用", "每日 0 9 * * *", "订阅类型：电影 / 电视剧", "最近一次运行", "雪中悍刀行 (2026) S01E03-E04", "流浪地球 (2019)", "已推送批次"]) {
  if (!text.includes(needle)) throw new Error("missing: " + needle);
}
if (!contrib || contrib.slot !== "plugin.statistics") throw new Error("contribution missing");
console.log("SR_FRONT_OK nodes=", nodes.length);
process.exit(0);
