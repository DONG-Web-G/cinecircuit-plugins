import fs from "node:fs";
const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : (typeof k === "string" ? () => {} : undefined)) });
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", addEventListener() {}, removeEventListener() {}, appendChild() {}, getContext: () => fakeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({ position: "static", overflowY: "visible" }), addEventListener() {}, removeEventListener() {}, scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout, innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1 };
globalThis.getComputedStyle = globalThis.window.getComputedStyle;
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;

const status = { success: true, data: {
  available_downloaders: ["qBittorrent", "Transmission1"],
  config: { enabled: true, cron: "5 4 * * *", enabled_tag: true, enabled_media_tag: true, enabled_category: true, enabled_del_tags: true, downloaders: ["qBittorrent"], site_prefix: "站-", media_prefix: "剧-", use_default_mappings: true },
  last_run: { time: "2026-12-19 04:05:00", trigger: "scheduled", torrents: 757, tagged: 12, tags_added: 14, categories_set: 3, tags_removed: 2, unused_tags_removed: 1, errors: ["Transmission1 连接失败：timeout"], downloaders: [
    { name: "qBittorrent", type: "qbittorrent", torrents: 2, tagged: 2, tags_added: 4, categories_set: 2, tags_removed: 1, unused_tags_removed: 1 },
    { name: "Transmission1", type: "transmission", torrents: 757, tagged: 10, tags_added: 10, categories_set: 0, tags_removed: 1, unused_tags_removed: 0 },
  ] },
} };
let page = null, contrib = null; const mounted = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), reactive: (v) => v, onMounted: (fn) => { mounted.push(fn); }, onUnmounted: () => {}, resolveComponent: (n) => n },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path) => { if (path.endsWith("/api/status")) return status; throw new Error("unexpected " + path); },
  registerPage: (c) => { page = c; }, registerContribution: (c) => { contrib = c; },
};
const src = fs.readFileSync("downloadsitetag/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
mod.install(sdk);
const walk = (node, out = []) => { if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; } if (typeof node === "string" || typeof node === "number") { out.push({ t: "#text", text: String(node) }); return out; } if (!node || typeof node !== "object") return out; if (node.t !== undefined) out.push(node); let c = node.c; if (typeof c === "function") c = c(); else if (c && typeof c === "object" && typeof c.default === "function") c = c.default(); walk(c, out); return out; };
const render = page.component.setup({});
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 20));
const nodes = walk(render());
const text = JSON.stringify(nodes);
for (const needle of ["下载任务分类与标签", "自动给下载任务分类与打站点标签、剧集名称标签", "已启用", "定时任务：5 4 * * *", "自动站点标签：开", "自动剧名标签：开", "自动设置分类：开", "下载器：qBittorrent", "站点前缀：站-", "最近一次运行", "qBittorrent", "Transmission1", "757", "timeout", "CineCircuit 用 Cron 表达"]) {
  if (!text.includes(needle)) throw new Error("missing: " + needle);
}
if (!contrib || contrib.slot !== "plugin.statistics") throw new Error("contribution missing");
console.log("DST_FRONT_OK nodes=", nodes.length);
process.exit(0);
