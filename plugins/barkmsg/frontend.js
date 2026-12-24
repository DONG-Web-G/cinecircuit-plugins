// The parent CC dialog owns the VForm and the Save button.
const id = "barkmsg";
const base = "/plugins/" + id;
const styles = `
.barkmsg-form {
  --bk-ink:rgb(var(--v-theme-on-surface));
  --bk-muted:var(--app-text-secondary,rgba(var(--v-theme-on-surface),.7));
  --bk-line:rgba(var(--v-theme-on-surface),.18);
  --bk-tint:rgba(var(--v-theme-on-surface),.026);
  --bk-blue:rgb(var(--v-theme-primary));
  --bk-soft:rgba(var(--v-theme-primary),.10);
  container-type:inline-size; grid-column:1/-1; width:100%; min-width:0;
  color:var(--bk-ink); font:inherit; line-height:1.5;
}
.v-theme--dark .barkmsg-form {--bk-blue:#90b9ff;--bk-soft:rgba(105,159,255,.14)}
.barkmsg-form .bk-body {display:grid;gap:18px;padding:4px 0}
.barkmsg-form .bk-pair {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.barkmsg-form .bk-pair > label {display:block;min-width:0}
.barkmsg-form .bk-toggles {padding-bottom:16px;border-bottom:1px solid var(--bk-line)}
.barkmsg-form button {font:inherit;color:inherit;cursor:pointer;text-transform:none;letter-spacing:normal}
.barkmsg-form :disabled {cursor:default;opacity:.65}
.barkmsg-form button:focus-visible {outline:2px solid var(--bk-blue);outline-offset:2px}
.barkmsg-form .bk-toggle {display:flex;align-items:center;gap:12px;min-width:0;text-align:left;padding:2px 0}
.barkmsg-form .bk-symbol {display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:12px;background:var(--bk-soft);color:var(--bk-blue)}
.barkmsg-form .bk-switch {flex:none;margin-left:auto;width:38px;padding:3px;background:rgba(var(--v-theme-on-surface),.30);border-radius:20px}
.barkmsg-form .bk-switch::before {display:block;content:"";width:16px;height:16px;border-radius:50%;background:white;box-shadow:0 1px 3px #0003}
.barkmsg-form [aria-checked=true] .bk-switch {background:rgb(var(--v-theme-primary))}
.barkmsg-form [aria-checked=true] .bk-switch::before {transform:translateX(16px)}
.barkmsg-form .bk-heading {display:flex;align-items:center;flex-wrap:wrap;gap:3px 9px;margin:0 0 7px}
.barkmsg-form .bk-title {display:block;font-size:14px;font-weight:600;line-height:21px}
.barkmsg-form .bk-note {display:block;color:var(--bk-muted);font-size:12px;font-weight:400;line-height:18px}
.barkmsg-form .bk-control {
  appearance:none;display:block;box-sizing:border-box;width:100%;min-width:0;
  padding:10px 12px;border:1px solid var(--bk-line);border-radius:10px;
  background:var(--bk-tint);color:inherit;font:inherit;font-size:14px;line-height:21px;
}
.barkmsg-form .bk-control:focus {outline:none;border-color:var(--bk-blue);box-shadow:0 0 0 3px var(--bk-soft)}
.barkmsg-form .bk-control::placeholder {color:var(--bk-muted)!important;opacity:1}
.barkmsg-form textarea.bk-control {min-height:78px;resize:vertical;overflow-wrap:anywhere}
.barkmsg-form .bk-reveal {display:flex;align-items:center;gap:5px;font-size:12px;line-height:22px;color:var(--bk-blue);margin-left:auto}
.barkmsg-form .bk-mask {cursor:pointer;display:flex;gap:8px;align-items:center;min-height:78px;text-align:left;color:var(--bk-muted)}
.barkmsg-form .bk-warning {color:rgb(var(--v-theme-error))}
.barkmsg-form .bk-types {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.barkmsg-form .bk-option {display:flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:6px 2px;border-radius:9px;border:1px solid var(--bk-line);background:var(--bk-tint);font-size:13px}
.barkmsg-form .bk-option[aria-pressed=true] {border-color:var(--bk-blue);color:var(--bk-blue);background:var(--bk-soft);font-weight:600}
.barkmsg-form .bk-status {margin-left:auto;color:var(--bk-blue)}
@media (hover:hover) {
  .barkmsg-form .bk-option:hover,.barkmsg-form .bk-mask:hover {border-color:var(--bk-blue);background:var(--bk-soft)}
  .barkmsg-form .bk-toggle:hover .bk-title,.barkmsg-form .bk-reveal:hover {color:var(--bk-blue);text-decoration:underline;text-underline-offset:3px}
}
@media (prefers-reduced-motion:no-preference) {
  .barkmsg-form .bk-switch::before {transition:transform .16s}
  .barkmsg-form .bk-switch,.barkmsg-form .bk-option {transition:background-color .16s,border-color .16s}
}
@container (max-width:590px) {
  .barkmsg-form .bk-body {gap:14px}
  .barkmsg-form .bk-pair {grid-template-columns:1fr;gap:14px}
  .barkmsg-form .bk-toggle {gap:10px}
  .barkmsg-form .bk-types {grid-template-columns:repeat(3,minmax(0,1fr))}
  .barkmsg-form .bk-option:first-child {grid-column:1/-1}
  .barkmsg-form .bk-option {min-height:40px}
  .barkmsg-form .bk-reveal {min-height:36px;margin-block:-7px}
  .barkmsg-form .bk-control {font-size:16px}
  .barkmsg-form .bk-control::placeholder {font-size:13px!important}
}
@container (max-width:315px) {
  .barkmsg-form .bk-types {grid-template-columns:repeat(2,minmax(0,1fr))}
  .barkmsg-form .bk-option:first-child {grid-column:auto}
}
`;

const paths = {
  bell: "M18 9a6 6 0 0 0-12 0c0 5-2 5-2 8h16c0-3-2-3-2-8M10 21h4",
  send: "m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  hide: "M3 3l18 18M9 5.5C16 3 21 10 22 12l-3 4M6 7.5 2 12c3 5 8 9 15 6M10 10a3 3 0 0 0 4 4",
  check: "m5 12 4.5 4.5L19 7",
};

export function install(sdk) {
  const { defineComponent, h, onMounted, onUnmounted, ref } = sdk.vue;
  // A test saves via the SDK, so the parent list can still hold the previous draft.
  let refreshOnOpen = false;

  const editor = defineComponent({
    name: "BarkMsgEditor",
    inheritAttrs: false,
    props: ["modelValue", "fields", "disabled"],
    emits: ["update:modelValue"],
    setup(props, { emit }) {
      const root = ref(null);
      const busy = ref(false);
      const fields = Object.fromEntries(props.fields.map(f => [f.key, f]));
      const update = patch => emit("update:modelValue", { ...props.modelValue, ...patch });
      const notify = (title, detail, tone = "error") => sdk.ui.notify({ title, detail, tone });
      let dialog;
      let active = true;
      let editingSavedKey = false;
      const hidden = ref(false);

      function applySaved(config) {
        if (!active) return;
        editingSavedKey = false;
        hidden.value = false;
        update({ ...config, apikey: "", apikey_clear: false, run_once: false });
      }

      async function toggleSecret() {
        if (busy.value || props.disabled) return;
        // Mask drafts locally. Never replace an edit with the stored secret.
        if (props.modelValue.apikey) {
          hidden.value = !hidden.value;
          return;
        }
        busy.value = true;
        try {
          const result = await sdk.request(base + "/config/secret/apikey", { cache: "no-store" });
          editingSavedKey = true;
          hidden.value = false;
          if (active) update({ apikey: result.value });
        } catch {
          notify("读取密钥失败", "请检查管理员权限或重新填写密钥");
        } finally {
          busy.value = false;
        }
      }

      // CC 1.6.3 consumes run_once without executing it for schedule_seconds=0.
      // Only take over this dialog's explicit test. Normal saves stay with CC.
      async function onSave(event) {
        if (!event.target.closest(".app-save-button")) return;
        if (props.disabled || (!busy.value && !props.modelValue.run_once)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (busy.value) return;
        busy.value = true;
        let saved = false;
        try {
          const result = await sdk.request(base, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ config: { ...props.modelValue, run_once: false } }),
          });
          saved = true;
          refreshOnOpen = true;
          applySaved(result.config);
          if (result.enabled === false) {
            notify("配置已保存", "请先在 CC 插件库授权并启用 Bark，再执行测试", "warning");
            return;
          }
          const test = await sdk.request(base + "/api/test", { method: "POST", body: "{}" });
          notify(test.success ? "测试成功" : "测试失败", test.message, test.success ? "success" : "error");
        } catch {
          notify(saved ? "配置已保存，测试未确认" : "配置保存失败", "请检查 CC 插件状态及运行日志");
        } finally {
          busy.value = false;
        }
      }

      onMounted(async () => {
        dialog = root.value.closest(".standard-config-dialog");
        dialog?.addEventListener("click", onSave, true);
        if (!refreshOnOpen) return;
        busy.value = true;
        try {
          const { items } = await sdk.request("/plugins/", { cache: "no-store" });
          const item = items.find(item => item.id === id);
          applySaved(item.config);
          busy.value = false;
        } catch {
          // A stale draft could overwrite the server or the saved credentials.
          notify("配置刷新失败", "请刷新插件库后重新打开配置");
        }
      });
      onUnmounted(() => {
        active = false;
        dialog?.removeEventListener("click", onSave, true);
      });

      function icon(name, size = 16) {
        return h("svg", {
          width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
          "stroke-width": 1.9, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
        }, [h("path", { d: paths[name] })]);
      }

      const disabled = () => busy.value || !!props.disabled;
      const note = text => h("span", { class: "bk-note" }, text);

      function toggle(key, symbol, description) {
        const title = fields[key].label;
        const checked = !!props.modelValue[key];
        return h("button", {
          type: "button", class: "bk-toggle", role: "switch", "aria-checked": checked,
          "aria-label": title, disabled: disabled(), onClick: () => update({ [key]: !checked }),
        }, [
          h("span", { class: "bk-symbol" }, [icon(symbol, 21)]),
          h("span", null, [h("span", { class: "bk-title" }, title), note(description)]),
          h("span", { class: "bk-switch", "aria-hidden": "true" }),
        ]);
      }

      function textField(key, hint) {
        const field = fields[key];
        return h("label", null, [
          h("span", { class: "bk-heading" }, [
            h("span", { class: "bk-title" }, field.label), note(hint),
          ]),
          h("input", {
            class: "bk-control", type: "text", "aria-label": field.label, spellcheck: false,
            value: props.modelValue[key] ?? field.default, placeholder: field.placeholder,
            autocapitalize: "off", autocomplete: "off", disabled: disabled(),
            onInput: e => update({ [key]: e.target.value }),
          }),
        ]);
      }

      function deviceKeys() {
        const cfg = props.modelValue;
        const stored = cfg.apikey_configured && !cfg.apikey && !cfg.apikey_clear;
        const masked = hidden.value && !!cfg.apikey;
        const show = masked || stored;
        const hasKey = stored || !!cfg.apikey;
        const revealLabel = show ? "查看密钥" : "隐藏密钥";
        const field = h("textarea", {
          class: "bk-control", rows: 3, "aria-label": "设备密钥", spellcheck: false,
          autocapitalize: "off", autocomplete: "off", disabled: disabled(),
          value: cfg.apikey || "", placeholder: stored ? "已保存。留空保留原密钥，输入新密钥可替换" : "粘贴 Bark 设备密钥",
          onInput: e => {
            const value = e.target.value;
            const empty = !value.trim();
            update({ apikey: empty ? "" : value, apikey_clear: editingSavedKey && empty });
          },
        });
        return h("div", null, [
          h("div", { class: "bk-heading" }, [
            h("span", { class: "bk-title" }, "设备密钥"),
            note("每行一个"),
            hasKey && h("button", {
              type: "button", class: "bk-reveal", disabled: disabled(), onClick: toggleSecret,
            }, [icon(show ? "eye" : "hide"), revealLabel]),
          ]),
          masked ? h("button", {
            class: "bk-control bk-mask", type: "button", disabled: disabled(), onClick: toggleSecret,
          }, "••••••••　密钥已隐藏，点击继续编辑") : field,
          cfg.apikey_clear && h("span", { class: "bk-note bk-warning", role: "status" }, "保存后将清空所有设备密钥"),
        ]);
      }

      function messageTypes() {
        const raw = props.modelValue.msgtypes;
        const selected = new Set(Array.isArray(raw) ? raw : raw ? [raw] : []);
        const options = [{ value: "", label: "全部" }, ...fields.msgtypes.options];
        return h("div", { role: "group", "aria-label": "消息类型" }, [
          h("div", { class: "bk-heading" }, [
            h("span", { class: "bk-title" }, "消息类型"),
            note("可多选"),
            h("span", { class: "bk-note bk-status", "aria-live": "polite" },
              selected.size ? `已选 ${selected.size} 项` : "接收全部类型"),
          ]),
          h("div", { class: "bk-types" }, options.map(({ value, label }) => {
            const pressed = value ? selected.has(value) : !selected.size;
            return h("button", {
              key: value, type: "button", class: "bk-option", "aria-pressed": pressed,
              disabled: disabled(),
              onClick() {
                if (!value) selected.clear();
                else if (pressed) selected.delete(value);
                else selected.add(value);
                update({ msgtypes: [...selected] });
              },
            }, [pressed && icon("check"), label]);
          })),
        ]);
      }

      return () => h("div", { ref: root, class: "barkmsg-form", "aria-busy": busy.value }, [
        h("style", null, styles),
        h("div", { class: "bk-body" }, [
          h("div", { class: "bk-pair bk-toggles" }, [
            toggle("enabled", "bell", "将 CC 通知转发到 Bark"),
            toggle("run_once", "send", "保存后向所有设备发送一次测试"),
          ]),
          h("div", { class: "bk-pair" }, [
            textField("server", "自动追加 /push"),
            textField("params", "可选，特殊字符需 URL 编码"),
          ]),
          deviceKeys(),
          messageTypes(),
        ]),
      ]);
    },
  });
  sdk.registerEditor({ domain: "plugin", key: id, component: editor });
}
