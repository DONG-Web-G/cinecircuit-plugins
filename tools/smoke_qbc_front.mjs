// Verifies the qb-upload-cleanup statistics panel renders the single-screen dashboard.
import fs from "node:fs";
const fakeEl = () => ({ dataset: {}, style: {}, textContent: "", id: "", setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, appendChild() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }), querySelector: () => null });
globalThis.document = { querySelector: () => null, createElement: () => fakeEl(), getElementById: () => null, head: { appendChild() {} }, body: fakeEl(), documentElement: { scrollTop: 0 }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), getComputedStyle: () => ({}), addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 };

const page = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const mounted = [];
let contribs = [];
const sdk = {
  vue: { defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }), computed: (fn) => ({ get value() { return fn(); } }), onMounted: (fn) => mounted.push(fn), onUnmounted: () => {}, resolveComponent: (n) => n },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  request: async (path) => { if (path.endsWith("/api/page")) return page; if (path.endsWith("/api/scan")) return { success: true, data: { scanned: 3, candidates: [] } }; throw new Error("unexpected " + path); },
  registerContribution: (c) => contribs.push(c),
};
const src = fs.readFileSync("qb-upload-cleanup/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
mod.install(sdk);
if (!contribs.length || contribs[0].slot !== "plugin.statistics") { console.log("MISSING contribution"); process.exit(1); }
const panel = contribs[0].component;
const r = panel.setup({ context: { close() {} } });
for (const fn of mounted.splice(0)) fn();
await new Promise((z) => setTimeout(z, 40));
const tree = r();
const slots = (v) => { const res = []; const c = v && v.c; if (Array.isArray(c)) c.forEach((x) => res.push(x)); else if (c && typeof c === "object") { for (const k of Object.keys(c)) { const val = c[k]; if (typeof val === "function") { const rr = val(); if (Array.isArray(rr)) res.push(...rr); else if (rr) res.push(rr); } else if (val) res.push(val); } } return res; };
const card = slots(tree)[0];
const kids = slots(card);
const main = kids.find((x) => x && x.t === "main");
const bodyKids = slots(main);
const texts = [];
(function walk(v) {
  if (v === null || v === undefined) return;
  if (typeof v === "string" || typeof v === "number") { texts.push(String(v)); return; }
  if (typeof v === "function") { try { walk(v()); } catch (e) {} return; }
  if (Array.isArray(v)) { v.forEach(walk); return; }
  if (typeof v === "object") {
    if (v.t && v.c !== undefined) {
      walk(v.c);
      if (v.p && typeof v.p === "object") {
        for (const k of ["prependIcon", "title", "label"]) if (typeof v.p[k] === "string") texts.push(v.p[k]);
      }
      return;
    }
    for (const k of Object.keys(v)) walk(v[k]);
  }
})(bodyKids);
const text = texts.join(" | ");
for (const needle of ["qB 上传联动清理", "累计清理", "今日清理", "失败次数", "监听事件", "监听范围", "清理记录", "扫描残留任务"]) {
  if (!text.includes(needle)) { console.log("MISSING", needle); process.exit(1); }
}
console.log("QBC panel ok; contribution:", contribs[0].slot + "/" + contribs[0].key, "order", contribs[0].order);
process.exit(0);
