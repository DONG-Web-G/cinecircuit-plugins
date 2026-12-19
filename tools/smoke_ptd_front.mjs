import fs from "node:fs";

const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : (typeof k === "string" ? () => {} : undefined)) });
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", addEventListener() {}, removeEventListener() {}, appendChild() {}, getContext: () => fakeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({ position: "static", overflowY: "visible" }), addEventListener() {}, removeEventListener() {}, scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout, innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1, open() {} };
globalThis.getComputedStyle = globalThis.window.getComputedStyle;
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;

const sample = {
  success: true,
  data: {
    generated_at: "2026-12-19 00:40:00",
    summary: { all: 2, retained: 1, unretained: 1, unknown: 0, stale: 0 },
    rows: [
      { site_name: "馒头", site_url: "https://kp.m-team.cc/", status: "retained", stale: false, current_level: "Power User", retained_level: "User（保号等级）", current_data: "183.09 TB / 9.42 TB / 19.43", retained_data: "50 GB / 0 B / 1.05", summary: "已保号", update_text: "2026-12-18 23:00:00", join_at: "2024-01-01T00:00:00", upload: 183090000000000, ratio: 19.43, current_fields: [{ label: "上传", value: "183.09 TB", met: true }, { label: "下载", value: "9.42 TB", met: true }], levels: [{ name: "User（保号等级）", reached: true, is_retention: true, requirement: "上传 50 GB；下载 0 B" }, { name: "Power User", reached: true, is_retention: false, requirement: "上传 100 GB" }] },
      { site_name: "观众", site_url: "https://audiences.me/", status: "unretained", stale: false, current_level: "User", retained_level: "Member（保号等级）", current_data: "1 GB / 0 B / 0.5", retained_data: "20 GB / 0 B / 1.05", summary: "目标：上传 19 GB", update_text: "2026-12-18 20:00:00", join_at: "2025-06-01T00:00:00", upload: 1000000000, ratio: 0.5, current_fields: [{ label: "上传", value: "1 GB", met: false }], levels: [{ name: "Member（保号等级）", reached: false, is_retention: true, requirement: "上传 20 GB" }] },
    ],
  },
};

const mounted = [];
let page = null, contribs = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), reactive: (v) => v, onMounted: (fn) => { mounted.push(fn); }, onUnmounted: () => {}, resolveComponent: (n) => n },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path) => {
    if (path.endsWith("/api/page") || path.endsWith("/api/refresh")) return sample;
    throw new Error("unexpected " + path);
  },
  registerPage: (c) => { page = c; },
  registerContribution: (c) => { contribs.push(c); },
};
const src = fs.readFileSync("ptdepilermp/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
mod.install(sdk);

const walk = (node, out = []) => {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  if (typeof node === "string" || typeof node === "number") { out.push({ t: "#text", text: String(node) }); return out; }
  if (!node || typeof node !== "object") return out;
  if (node.t !== undefined) out.push(node);
  let c = node.c;
  if (typeof c === "function") c = c();
  else if (c && typeof c === "object" && typeof c.default === "function") c = c.default();
  walk(c, out);
  return out;
};

if (!page || page.route !== "plugin-ptdepilermp") throw new Error("page not registered");
const pageTree = page.component.setup({})();
const viewNode = walk(pageTree).find((n) => n.t && n.t.name === "PtdView");
if (!viewNode) throw new Error("PtdView not embedded in page");
const renderPage = viewNode.t.setup({ compact: false });
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 20));
let nodes = walk(renderPage());
let text = JSON.stringify(nodes);
for (const needle of ["全部 2", "已保号 1", "未保号 1", "无法判断 0", "馒头", "观众", "目标：上传 19 GB", "打开未保号站点(1)", "打开所有站点(2)", "重新计算", "VCard", "VTable", "VChip", "VSelect"]) {
  if (!text.includes(needle)) throw new Error("missing: " + needle);
}
for (const comp of ["VCard", "VTable", "VChip", "VBtn", "VSelect"]) {
  if (!nodes.some((n) => n.t === comp)) throw new Error("component not used: " + comp);
}
// expand first row via status chip
const chip = nodes.find((n) => n.t === "VChip" && JSON.stringify(walk(n)).includes("已保号"));
if (!chip) throw new Error("status chip not found");
chip.p.onClick();
nodes = walk(renderPage());
text = JSON.stringify(nodes);
for (const needle of ["当前：", "上传 183.09 TB", "Power User", "User（保号等级）", "VList", "VListItem"]) {
  if (!text.includes(needle)) throw new Error("detail missing: " + needle);
}
// filter card click: 未保号
const cards = nodes.filter((n) => n.t === "VCard");
cards[2].p.onClick();
nodes = walk(renderPage());
const after = JSON.stringify(nodes);
if (after.includes("馒头")) throw new Error("filter did not hide retained site");
if (!after.includes("观众")) throw new Error("filter lost unretained site");
// contributions
for (const slot of ["plugin.statistics", "dashboard.widget"]) {
  if (!contribs.some((c) => c.slot === slot && c.pluginId === "ptdepilermp")) throw new Error("missing contribution " + slot);
}
console.log("PTD_FRONT_OK nodes=", nodes.length);
process.exit(0);
