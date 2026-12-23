// Verifies the nexusinvitee statistics panel renders the single-screen dashboard.
import fs from "node:fs";
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", id: "", setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, appendChild() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({}), addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 };

const page = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const mounted = [];
let contribs = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), onMounted: (fn) => mounted.push(fn), onUnmounted: () => {}, resolveComponent: (n) => n, watch: () => {} },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path) => { if (path.endsWith("/api/page")) return { success: true, data: page }; throw new Error("unexpected " + path); },
  registerContribution: (c) => contribs.push(c),
};
const src = fs.readFileSync("nexusinvitee/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
mod.install(sdk);
const stats = contribs.find((c) => c.slot === "plugin.statistics");
if (!stats || !stats.component) { console.log("MISSING statistics contribution"); process.exit(1); }
const panel = stats.component;
const r = panel.setup({ context: { close() {} } });
for (const fn of mounted.splice(0)) fn();
await new Promise((z) => setTimeout(z, 40));
const tree = r();
const slots = (v) => { const res = []; const c = v && v.c; if (typeof c === "string" || typeof c === "number") { res.push(c); return res; } if (typeof c === "function") { const rr = c(); if (Array.isArray(rr)) res.push(...rr); else if (rr) res.push(rr); return res; } if (Array.isArray(c)) c.forEach((x) => res.push(x)); else if (c && typeof c === "object") { for (const k of Object.keys(c)) { const val = c[k]; if (typeof val === "function") { const rr = val(); if (Array.isArray(rr)) res.push(...rr); else if (rr) res.push(rr); } else if (val) res.push(val); } } return res; };
const card = slots(tree)[0];
const main = slots(card).find((x) => x && x.t === "main");
const root = slots(main)[0];
if (!root || root.p?.class !== "nix-root") { console.log("MISSING nix-root container"); process.exit(1); }
const texts = [];
let thumbTracks = 0;
(function walk(v) {
  if (v === null || v === undefined) return;
  if (typeof v === "string" || typeof v === "number") { texts.push(String(v)); return; }
  if (typeof v === "function") { try { walk(v()); } catch (e) {} return; }
  if (Array.isArray(v)) { v.forEach(walk); return; }
  if (typeof v === "object") {
    if (v.p && typeof v.p.class === "string" && v.p.class.includes("nix-thumbtrack")) thumbTracks++;
    if (v.t === "table") { const cls = String(v.p?.class || ""); if (cls.includes("nix-table--inv")) texts.push("INVITEES_TABLE"); }
    slots(v).forEach(walk);
  }
})(card);
const joined = texts.join("|");
for (const token of ["后宫管理系统", "药单信息", "站点状态", "后宫成员", "刷新数据", "复制药单", "重新加载", "INVITEES_TABLE", "nix-scrollshell--active"]) {
  if (token === "nix-scrollshell--active") continue;
  if (!joined.includes(token)) { console.log("MISSING token: " + token); process.exit(1); }
}
if (!src.includes("nix-scrollshell--active")) { console.log("MISSING auto-hide scrollbar CSS"); process.exit(1); }
if (thumbTracks < 3) { console.log("MISSING thumb tracks: " + thumbTracks); process.exit(1); }
console.log("NI statistics panel ok; contribution: " + stats.slot + "/" + stats.key + " order " + stats.order + "; thumbTracks=" + thumbTracks);
