import fs from "node:fs";
const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : (typeof k === "string" ? () => {} : undefined)) });
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", addEventListener() {}, removeEventListener() {}, appendChild() {}, getContext: () => fakeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({ position: "static", overflowY: "visible" }), addEventListener() {}, removeEventListener() {}, scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout, innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1, confirm: () => true };
globalThis.getComputedStyle = globalThis.window.getComputedStyle;
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;

const overview = { success: true, data: { downloaders: [
  { name: "qb-main", type: "qbittorrent", torrent_count: 2, seeding_count: 2, total_size_gb: 120.5, free_space_gb: 412.9, total_space_gb: 4489.49, download_speed: 2048, upload_speed: 1048576, low_space: false },
  { name: "tr-1", type: "transmission", torrent_count: 757, seeding_count: 700, total_size_gb: 3100.2, free_space_gb: 20, total_space_gb: 4000, download_speed: 0, upload_speed: 512, low_space: true },
], errors: [] } };
const config = { success: true, data: {
  enabled: true, notify: true, cron: "*/30 * * * *", protect_tags: ["保种", "辅种"], global_exclude_regex: "", only_completed: true,
  rules: [{ id: "r1", name: "达标清理", enabled: true, delete_files: true, require_transferred: true, allow_incomplete: false, metric_logic: "any", min_ratio: 2, min_seeding_hours: 72, states: ["seeding", "paused"], downloaders: [], name_regex: "", exclude_name_regex: "", save_path_regex: "", exclude_save_path_regex: "", tracker_regex: "", exclude_tracker_regex: "", tracker_msg_regex: "", category_regex: "", tag_regex: "", exclude_tag_regex: "" }],
  disk_guard: { enabled: true, free_space_threshold_gb: 50, target_free_space_gb: 100, min_protect_hours: 72, sort_by: "oldest_seeding", delete_files: true },
} };
const templates = { success: true, data: [{ id: "ratio_or_time", name: "达标清理", description: "分享率达到 2 或做种满 72 小时。", rule: {} }] };
const history = { success: true, data: [{ time: "2026-12-18 12:00:00", status: "success", rule_name: "达标清理", downloader: "qb-main", name: "Some.Movie.2020.2160p", size_gb: 12.3, reason: "分享率达标" }] };
const dry = { success: true, message: "干跑完成", data: { success: true, dry_run: true, message: "干跑完成", scanned_count: 10, candidate_count: 1, total_size_gb: 12.3, deleted: [], failed: [], errors: [], candidates: [{ hash: "h1", downloader: "qb-main", rule_name: "达标清理", name: "Some.Movie.2020.2160p", size_gb: 12.3, seeding_hours: 80, reason: "分享率达标" }] } };

const calls = [];
let page = null, contribution = null;
const mounted = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), reactive: (v) => v, onMounted: (fn) => { mounted.push(fn); }, onUnmounted: () => {}, resolveComponent: (n) => n },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path, opts) => {
    calls.push([path, (opts && opts.method) || "GET"]);
    if (path.endsWith("/api/config")) return config;
    if (path.endsWith("/api/overview")) return overview;
    if (path.endsWith("/api/templates")) return templates;
    if (path.endsWith("/api/history")) return history;
    if (path.endsWith("/api/dry_run")) return dry;
    if (path.endsWith("/api/regex_test")) return { success: true, message: "ok", data: { valid: true, matched: true, match: "Unregistered", groups: [] } };
    return { success: true, data: {} };
  },
  registerPage: (c) => { page = c; },
  registerContribution: (c) => { contribution = c; },
};
const src = fs.readFileSync("seedcleaner/frontend.js", "utf8");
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

if (!page || page.route !== "plugin-seedcleaner") throw new Error("page not registered");
let renderPage = page.component.setup({ context: {} });
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 30));
let nodes = walk(renderPage());
let text = JSON.stringify(nodes);
for (const needle of [
  "保种管家", "巡检：*/30 * * * *", "规则 1", "保盘：<50GB", "干跑预览", "立即清理",
  "下载器实时概况", "qb-main", "tr-1", "空间正常", "低水位",
  "规则配置", "预设模板", "正则测试", "清理记录",
  "全局与调度", "启用定时巡检", "清理规则", "达标清理", "磁盘低水位应急保盘", "添加规则", "保存配置",
]) {
  if (needle && !text.includes(needle)) throw new Error("missing: " + needle);
}
for (const comp of ["VBtn", "VAlert", "VTabs", "VTab", "VExpansionPanels", "VExpansionPanel", "VTextField", "VSwitch"]) {
  if (!nodes.some((n) => n.t === comp)) throw new Error("component not used: " + comp);
}
const clickTab = (label) => {
  const tree = renderPage();
  const all = walk(tree);
  const tab = all.find((n) => n.t === "VTab" && JSON.stringify(walk(n)).includes(label));
  if (!tab) throw new Error("tab not found: " + label);
  tab.p["onUpdate:modelValue"] ? null : null;
  // VTabs model update handler lives on parent; emulate by finding VTabs node
  const tabsComp = all.find((n) => n.t === "VTabs");
  tabsComp.p["onUpdate:modelValue"](tab.p.value);
};
clickTab("预设模板");
nodes = walk(renderPage());
if (!JSON.stringify(nodes).includes("导入此模板")) throw new Error("template tab missing");
clickTab("干跑预览");
nodes = walk(renderPage());
if (!JSON.stringify(nodes).includes("开始模拟干跑")) throw new Error("preview empty state missing");
clickTab("正则测试");
nodes = walk(renderPage());
if (!JSON.stringify(nodes).includes("立即测试")) throw new Error("regex tab missing");
clickTab("清理记录");
nodes = walk(renderPage());
text = JSON.stringify(nodes);
for (const needle of ["清理记录", "Some.Movie.2020.2160p", "达标清理", "成功"]) { if (!text.includes(needle)) throw new Error("history tab missing: " + needle); }
// go back to rules & trigger dry run via topbar button
clickTab("规则配置");
nodes = walk(renderPage());
const dryBtn = nodes.find((n) => n.t === "VBtn" && JSON.stringify(walk(n)).includes("干跑预览"));
if (!dryBtn) throw new Error("dry run button not found");
dryBtn.p.onClick();
await new Promise((r) => setTimeout(r, 20));
nodes = walk(renderPage());
text = JSON.stringify(nodes);
for (const needle of ["干跑完成", "命中 1", "Some.Movie.2020.2160p", "分享率达标", "重新干跑"]) { if (!text.includes(needle)) throw new Error("dry result missing: " + needle); }
if (!contribution || contribution.slot !== "plugin.statistics") throw new Error("plugin.statistics missing");
console.log("SEED_FRONT_OK nodes=", nodes.length, "calls=", calls.length);
process.exit(0);
