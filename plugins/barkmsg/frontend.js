// The parent CC dialog owns the VForm and the Save button.
const id = "barkmsg";
const base = "/plugins/" + id;
const styles = `
.barkmsg-form {display:grid; grid-column:1/-1; gap:24px; min-width:0; padding:8px 0}
.barkmsg-form > .barkmsg-row {display:grid; gap:24px; align-items:start; min-width:0}
.barkmsg-form .v-input {min-width:0}
@media (min-width:960px) {
  .barkmsg-form .barkmsg-switches {grid-template-columns:repeat(2,minmax(0,1fr))}
  .barkmsg-form .barkmsg-server {grid-template-columns:repeat(3,minmax(0,1fr))}
}
.barkmsg-form .barkmsg-help {margin:-16px 0 0;font-size:12px;line-height:1.45;color:rgba(var(--v-theme-on-surface),.62)}`;

export function install(sdk) {
  const { defineComponent, h, onMounted, onUnmounted, ref, resolveComponent } = sdk.vue;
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
      let revealed = false;

      function applySaved(config) {
        if (!active) return;
        editingSavedKey = false;
        revealed = false;
        update({ ...config, apikey: "", apikey_clear: false, run_once: false });
      }

      async function reveal() {
        if (busy.value) return;
        // Toggle back to the masked state without re-reading, so a second
        // click never overwrites edits the user made after revealing.
        if (revealed) {
          revealed = false;
          editingSavedKey = false;
          update({ apikey: "", apikey_clear: false });
          return;
        }
        busy.value = true;
        try {
          const result = await sdk.request(base + "/config/secret/apikey", { cache: "no-store" });
          revealed = true;
          editingSavedKey = true;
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
        if (!busy.value && !props.modelValue.run_once) return;
        // When the form is disabled or a test is already in flight, let CC
        // handle the click instead of swallowing the save.
        if (busy.value || props.disabled) return;
        event.preventDefault();
        event.stopImmediatePropagation();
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

      function input(component, key, extra = {}) {
        const field = fields[key];
        return h(resolveComponent(component), {
          label: field.label,
          modelValue: props.modelValue[key] ?? field.default,
          disabled: busy.value || props.disabled,
          hideDetails: "auto",
          "onUpdate:modelValue": value => update({ [key]: value }),
          ...extra,
        });
      }

      return () => {
        const cfg = props.modelValue;
        const savedKey = cfg.apikey_configured && !cfg.apikey && !cfg.apikey_clear;
        return h("div", { ref: root, class: "barkmsg-form" }, [
          h("style", null, styles),
          h("div", { class: "barkmsg-row barkmsg-switches" }, [
            input("VSwitch", "enabled"),
            input("VSwitch", "run_once"),
          ]),
          h("div", { class: "barkmsg-row barkmsg-server" }, [
            input("VTextField", "server", { placeholder: fields.server.placeholder }),
            input("VTextField", "params", { placeholder: fields.params.placeholder }),
            input("VTextarea", "apikey", {
              rows: 5, autocomplete: "off", spellcheck: false,
              placeholder: savedKey ? "已保存，留空保留原密钥" : fields.apikey.placeholder,
              persistentPlaceholder: !!savedKey,
              ...(savedKey || revealed ? { appendInnerIcon: revealed ? "mdi-eye-off-outline" : "mdi-eye-outline", "onClick:appendInner": reveal } : {}),
              "onUpdate:modelValue": value => {
                const empty = !value?.trim();
                update({ apikey: empty ? "" : value, apikey_clear: editingSavedKey && empty });
              },
            }),
          ]),
          h("p", { class: "barkmsg-help" },
            "密钥每行一个 Bark 设备密钥；保存后不回显明文，点输入框末尾的眼睛图标可查看并编辑。附加参数可留空，特殊字符请做 URL 编码。"),
          input("VSelect", "msgtypes", {
            items: fields.msgtypes.options, itemTitle: "label", itemValue: "value",
            multiple: true, chips: true,
          }),
        ]);
      };
    },
  });
  sdk.registerEditor({ domain: "plugin", key: id, component: editor });
}
