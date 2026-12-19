import fs from "node:fs";
globalThis.document = { querySelector: () => null, createElement: () => ({ dataset: {} }), head: { appendChild: () => {} } };
const src = fs.readFileSync("fengchaosignin/frontend.js", "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));
let installed = null;
const sdk = {
  vue: {
    defineComponent: (d) => d, h: (t, p, c) => ({ t, p, c }), ref: (v) => ({ value: v }),
    computed: (fn) => ({ get value() { return fn(); } }), onMounted: (fn) => { sdk._m = fn; }, resolveComponent: (n) => n,
  },
  request: async () => ({ success: true, data: { history: [], status: {}, snapshot: {}, lastPushTime: "", mpPushEnabled: false, webhook: {} } }),
  registerPage: (c) => { installed = c; },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  registerContribution: () => {},
};
mod.install(sdk);
const render = installed.component.setup();
await sdk._m();
const json = JSON.stringify(render());
for (const needle of ["等待 MP 专用 Key 完成首次连接", "完成首次连接后展示六维画像", "完成首次连接后展示论坛勋章", "暂无签到记录"]) {
  if (!json.includes(needle)) { console.log("MISSING", needle); process.exitCode = 1; }
}
if (json.includes("PT 人生")) { console.log("UNEXPECTED PT 人生"); process.exitCode = 1; }
console.log("empty state ok:", !process.exitCode);
