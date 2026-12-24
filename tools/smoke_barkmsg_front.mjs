// Exercise the Bark editor's save lifecycle without a live server or device.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { install } from "../plugins/barkmsg/frontend.js";

const manifest = JSON.parse(readFileSync(new URL("../plugins/barkmsg/manifest.json", import.meta.url)));
const fields = manifest.config_schema.fields;
let editor, mount, unmount, listener, failSave = false;
const requests = [], notices = [];
const dialog = {
  addEventListener(type, callback, capture) {
    assert.equal(type, "click");
    assert.equal(capture, true);
    listener = callback;
  },
  removeEventListener(type, callback) {
    assert.equal(listener, callback);
    listener = null;
  },
};
const saved = { apikey_configured: true, apikey: "", server: "https://api.day.app" };
install({
  registerEditor(e) { editor = e; },
  vue: {
    h: (type, props, children) => ({ type, props, children }),
    ref: value => ({ value }), resolveComponent: name => name, defineComponent: c => c,
    onMounted: fn => { mount = fn; }, onUnmounted: fn => { unmount = fn; },
  },
  ui: { notify: n => notices.push(n) },
  async request(path, options) {
    requests.push([path, options]);
    if (path.endsWith("/config/secret/apikey")) return { value: "one\ntwo" };
    if (path === "/plugins/") return { items: [{ id: "barkmsg", config: saved }] };
    if (options.method === "PATCH") {
      if (failSave) throw Error("save failed");
      assert.equal(JSON.parse(options.body).config.run_once, false);
      return { enabled: true, config: saved };
    }
    assert.equal(path, "/plugins/barkmsg/api/test");
    assert.equal(options.method, "POST");
    return { success: true, message: "ok" };
  },
});

assert.equal(editor.domain, "plugin");
assert.equal(editor.key, manifest.id);
const props = { fields, modelValue: Object.fromEntries(fields.map(f => [f.key, f.default])) };
async function open() {
  const render = editor.component.setup(props, {
    emit(name, cfg) { assert.equal(name, "update:modelValue"); props.modelValue = cfg; },
  });
  render().props.ref.value = { closest: () => dialog };
  await mount();
  return () => render().children.slice(1).flatMap(row => row.children || row).map(node => node.props);
}
const controls = await open();
assert.deepEqual(controls().map(c => c.label), ["启用插件", "测试插件（立即运行）", "服务器", "附加参数", "密钥", "消息类型"]);
assert.equal(controls()[2].modelValue, "https://api.day.app");
assert.equal(controls()[5].items.length, 9);
assert.ok(controls()[5].multiple && controls()[5].chips);
const change = (i, value) => controls()[i]["onUpdate:modelValue"](value);
let prevented = 0;
const save = () => listener({
  target: { closest: () => true }, preventDefault: () => prevented++, stopImmediatePropagation() {},
});
await save();
assert.equal(prevented, 0);
change(4, "one\ntwo");
change(5, ["Download"]);
change(1, true);
failSave = true;
await save();
assert.equal(requests.length, 1);
assert.equal(notices.at(-1).tone, "error");
assert.equal(props.modelValue.run_once, true);
failSave = false;
await Promise.all([save(), save()]);
assert.equal(requests.length, 3);
assert.equal(notices.at(-1).tone, "success");
assert.equal(props.modelValue.run_once, false);
assert.equal(props.modelValue.apikey, "");
change(4, "replacement");
change(4, "  ");
assert.equal(props.modelValue.apikey, "");
assert.equal(props.modelValue.apikey_clear, false);
await controls()[4]["onClick:appendInner"]();
assert.equal(props.modelValue.apikey, "one\ntwo");
change(4, "");
assert.equal(props.modelValue.apikey_clear, true);
unmount();
assert.equal(listener, null);
await open();
assert.equal(props.modelValue.apikey_clear, false);
assert.equal(props.modelValue.apikey, "");
unmount();
console.log("Bark editor smoke test passed");
