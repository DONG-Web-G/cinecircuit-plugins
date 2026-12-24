// Exercise the current CC contribution API with offline fixtures.
import assert from "node:assert/strict";

const noop = () => {};
const element = () => ({
  dataset: {}, style: {}, setAttribute: noop, removeAttribute: noop, appendChild: noop,
  addEventListener: noop, removeEventListener: noop, querySelector: () => null,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 200 }),
});
globalThis.document = {
  ...element(), createElement: element, getElementById: () => null,
  head: element(), body: element(), documentElement: element(), visibilityState: "visible",
};
globalThis.window = {
  ...element(), innerWidth: 1280, innerHeight: 800, matchMedia: () => ({ ...element(), matches: false }),
  getComputedStyle: () => ({}), requestAnimationFrame: noop, cancelAnimationFrame: noop,
};
globalThis.requestAnimationFrame = noop;
globalThis.getComputedStyle = window.getComputedStyle;

function walk(node, out = []) {
  if (node == null || typeof node === "boolean") return out;
  if (typeof node === "function") return walk(node(), out);
  if (Array.isArray(node)) {
    for (const child of node) walk(child, out);
  } else if (typeof node !== "object") out.push(String(node));
  else if (node.type) {
    out.push(node);
    walk(node.children, out);
  } else if (node.default) walk(node.default, out);
  return out;
}

export async function checkPanel(id, fixtures, expected, slot = "plugin.statistics") {
  const mounted = [], unmounted = [], contributions = [], calls = [];
  const vue = {
    defineComponent: d => d, h: (type, props, children) => ({ type, props, children }),
    ref: value => ({ value }), reactive: value => value, computed: fn => ({ get value() { return fn(); } }),
    onMounted: fn => mounted.push(fn), onUnmounted: fn => unmounted.push(fn),
    resolveComponent: name => name, nextTick: fn => Promise.resolve().then(fn), watch: () => noop,
  };
  const sdk = {
    vue, ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify: noop },
    request: async path => {
      const route = path.split("?")[0];
      calls.push(route);
      if (route === "/plugins/" || route === "/plugins") return { items: [{ id, enabled: true, config: { dashboard_widget: true } }] };
      return fixtures[route.split("/").pop()] || {};
    },
    registerContribution: c => contributions.push(c),
  };
  const mod = await import(new URL("../plugins/" + id + "/frontend.js", import.meta.url));
  mod.install(sdk);
  const entry = contributions.find(c => c.slot === slot && c.pluginId === id);
  assert.ok(entry, id + " missing " + slot);
  let closed = 0;
  const context = { close: () => closed++, installation: { id } };
  async function mount(component, props) {
    const render = component.setup(props);
    walk(render());
    for (const fn of mounted.splice(0)) await fn();
    await new Promise(resolve => setTimeout(resolve, 40));
    return { nodes: walk(render()), render };
  }
  const { nodes, render } = await mount(entry.component, { context });
  const embedded = nodes.find(n => n.type?.setup);
  if (embedded) nodes.push(...(await mount(embedded.type, embedded.props || {})).nodes);
  const text = nodes.filter(n => typeof n === "string").join(" | ");
  if (process.env.SHOW_PANEL) console.log(text.slice(0, 550), calls);
  for (const needle of expected) assert.ok(text.includes(needle), id + " missing " + needle);
  if (id === "ptdepilermp") {
    nodes.find(n => n.props?.title === "点击查看完整等级规则").props.onClick();
    assert.ok(walk(render()).includes("上传 183.09 TB"));
    nodes.find(n => n.props?.key === "unretained" && n.type === "button").props.onClick();
    const filtered = walk(render());
    assert.ok(filtered.includes("观众") && !filtered.includes("馒头"));
  }
  if (id === "seedcleaner" && slot === "plugin.statistics") {
    const { api } = nodes.find(n => n.props?.api).props;
    for (const route of ["config", "overview", "templates", "history"]) {
      assert.deepEqual(await api.get("plugin/SeedCleaner/" + route), fixtures[route]);
    }
    const dry = await api.post("plugin/SeedCleaner/dry-run", {});
    assert.equal(dry.data.dry_run, true);
    assert.equal(dry.data.candidate_count, 1);
    assert.ok(!calls.includes("/plugins/seedcleaner/api/run"));
  }
  if (slot === "plugin.statistics") {
    const dialog = nodes.find(n => n.type === "Dialog" || n.type === "VDialog");
    dialog.props["onUpdate:modelValue"](false);
    assert.equal(closed, 1);
  }
  for (const fn of unmounted) fn();
  console.log(id, slot, "OK");
}
