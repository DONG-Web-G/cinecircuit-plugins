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
  return render;
}

function walk(node) {
  if (!node?.type) return [];
  return [node, ...(Array.isArray(node.children) ? node.children.flatMap(walk) : [])];
}

let render = await open();
const controls = () => walk(render()).filter(n => ["input", "textarea", "button"].includes(n.type));
const find = label => {
  const node = controls().find(n => n.props["aria-label"] === label || n.children?.includes(label));
  assert.ok(node, label);
  return node.props;
};
const change = (label, value) => find(label).onInput({ target: { value } });
const click = label => find(label).onClick();
assert.equal(find("服务器").value, "https://api.day.app");
assert.equal(controls().filter(n => "aria-pressed" in n.props).length, 10);
assert.equal(find("全部")["aria-pressed"], true);
click("启用插件");
assert.equal(find("启用插件")["aria-checked"], true);
click("订阅");
click("插件");
assert.deepEqual(props.modelValue.msgtypes, ["Subscribe", "Plugin"]);
click("订阅");
assert.deepEqual(props.modelValue.msgtypes, ["Plugin"]);
click("全部");
assert.deepEqual(props.modelValue.msgtypes, []);
props.modelValue.msgtypes = "Download";
assert.equal(find("资源下载")["aria-pressed"], true);
click("资源下载");
assert.equal(find("全部")["aria-pressed"], true);
let prevented = 0;
const save = () => listener({
  target: { closest: () => true }, preventDefault: () => prevented++, stopImmediatePropagation() {},
});
await save();
assert.equal(prevented, 0);
change("设备密钥", "one\ntwo");
click("资源下载");
click("测试通知");
failSave = true;
await save();
assert.equal(requests.length, 1);
assert.equal(notices.at(-1).tone, "error");
assert.equal(props.modelValue.run_once, true);
failSave = false;
await Promise.all([save(), save()]);
assert.equal(prevented, 3);
assert.equal(requests.length, 3);
assert.deepEqual(JSON.parse(requests[1][1].body).config.msgtypes, ["Download"]);
assert.equal(notices.at(-1).tone, "success");
assert.equal(props.modelValue.run_once, false);
assert.equal(props.modelValue.apikey, "");
change("设备密钥", "replacement");
change("设备密钥", "  ");
assert.equal(props.modelValue.apikey, "");
assert.equal(props.modelValue.apikey_clear, false);
await click("查看密钥");
assert.equal(props.modelValue.apikey, "one\ntwo");
change("设备密钥", "edited");
await click("隐藏密钥");
assert.equal(controls().some(n => n.type === "textarea"), false);
await click("查看密钥");
assert.equal(find("设备密钥").value, "edited");
assert.equal(requests.filter(([path]) => path.endsWith("/secret/apikey")).length, 1);
change("设备密钥", "");
assert.equal(props.modelValue.apikey_clear, true);
unmount();
assert.equal(listener, null);
render = await open();
assert.equal(props.modelValue.apikey_clear, false);
assert.equal(find("设备密钥").value, "");
unmount();
console.log("Bark editor smoke test passed");
