import fs from "node:fs";

const fakeCtx = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 10 }) : (typeof k === "string" ? () => {} : undefined)) });
const fakeEl = () => ({
  dataset: {}, style: {}, textContent: "",
  addEventListener() {}, removeEventListener() {}, appendChild() {},
  getContext: () => fakeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }),
  querySelector: () => null,
});
globalThis.document = {
  querySelector: () => null, createElement: () => fakeEl(), head: { appendChild() {} },
  body: fakeEl(), documentElement: { scrollTop: 0 },
  addEventListener() {}, removeEventListener() {}, visibilityState: "visible",
};
globalThis.window = {
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  getComputedStyle: () => ({ position: "static", overflowY: "visible" }),
  addEventListener() {}, removeEventListener() {}, scrollTo() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout, clearTimeout,
  innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1,
};
globalThis.getComputedStyle = globalThis.window.getComputedStyle;
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;

const src = fs.readFileSync("savept/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
const sample = JSON.parse(fs.readFileSync("tools/savept_sites_sample.json", "utf8"));

let page = null, contribution = null;
const mounted = [];
const sdk = {
  vue: {
    defineComponent: (d) => d,
    h: (t, p, c) => ({ t, p, c }),
    ref: (v) => ({ value: v }),
    computed: (fn) => ({ get value() { return fn(); } }),
    reactive: (v) => v,
    onMounted: (fn) => { mounted.push(fn); },
    onUnmounted: () => {},
    resolveComponent: (n) => n,
  },
  ui: {
    tokens: new Proxy({}, { get: () => "#888" }),
    components: new Proxy({}, { get: (_, k) => k }),
    notify() {},
  },
  request: async (path, opts) => {
    if (path !== "/plugins/savept/api/sites") throw new Error("unexpected request " + path);
    return sample;
  },
  registerPage: (c) => { page = c; },
  registerContribution: (c) => { contribution = c; },
};
mod.install(sdk);

const walk = (node, out = []) => {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, out)); return out; }
  if (!node || typeof node !== "object") return out;
  if (node.t !== undefined) out.push(node);
  let c = node.c;
  if (typeof c === "function") c = c();
  else if (c && typeof c === "object" && typeof c.default === "function") c = c.default();
  walk(c, out);
  return out;
};

// 1) standalone page
if (!page || page.route !== "plugin-savept") throw new Error("page not registered");
const renderPage = page.component.setup({ context: {} });
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 30));
const pageNodes = walk(renderPage());
const pageText = JSON.stringify(pageNodes);
for (const needle of ["PT 监护室", "174", "YingHuaPT - 樱花", "病危通知", "站庆预告"]) {
  if (!pageText.includes(needle)) throw new Error("page missing: " + needle);
}
console.log("page ok: nodes=", pageNodes.length);

// 2) statistics contribution (plugin card dialog)
if (!contribution || contribution.slot !== "plugin.statistics" || contribution.pluginId !== "savept") {
  throw new Error("plugin.statistics contribution not registered");
}
let closed = 0;
const renderPanel = contribution.component.setup({ context: { close: () => { closed += 1; }, installation: { id: "savept" } } });
const panelTree = renderPanel();
const panelNodes = walk(panelTree);
const dialog = panelNodes.find((n) => n.t === "Dialog");
if (!dialog) throw new Error("panel should render a Dialog");
const header = panelNodes.find((n) => n.t === "header");
const embedded = panelNodes.find((n) => n.t === page.component);
if (!embedded) throw new Error("panel should embed SaveptPage");
const closeBtn = panelNodes.find((n) => n.t === "Button" && n.p && n.p["aria-label"] === "关闭");
if (!closeBtn) throw new Error("close button missing");
closeBtn.p.onClick();
if (closed !== 1) throw new Error("close did not call context.close");

// mount embedded page inside the dialog scroll body and verify sites render
const embeddedRender = embedded.t.setup({ context: embedded.p.context });
for (const fn of mounted.splice(0)) fn();
await new Promise((r) => setTimeout(r, 30));
const embeddedNodes = walk(embeddedRender());
const embeddedText = JSON.stringify(embeddedNodes);
for (const needle of ["PT 监护室", "174", "YingHuaPT - 樱花", "显示", "个站点"]) {
  if (!embeddedText.includes(needle)) throw new Error("embedded page missing: " + needle);
}
console.log("panel ok: dialog + embedded page rendered sites, nodes=", embeddedNodes.length);
console.log("SAVEPT_FRONT_OK");
process.exit(0);
