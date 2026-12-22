// 订阅助手（增强版） CineCircuit 前端扩展
// 在插件配置对话框中内嵌 MoviePilot 原生配置页（Vue 3 + Vuetify 3 联邦产物），
// 完整复刻 MP 配置页的分组导航、分节布局、影响预览、移动端布局与保存/关闭交互。
const __SAE_ASSET_NAMES__ = [
  "vue",
  "vuetify",
  "vuetify_css",
  "mdi_css",
  "css",
  "__federation_fn_import-JrT3xvdd.js",
  "__federation_expose_Config-rnnEWBQH.js",
];
const __SAE_CSS_ASSET_NAMES__ = ["vuetify_css", "mdi_css", "css"];
const __SAE_MP_ASSET_NAMES__ = ["__federation_fn_import-JrT3xvdd.js", "__federation_expose_Config-rnnEWBQH.js"];
const __SAE_CONFIG_FILE__ = "__federation_expose_Config-rnnEWBQH.js";
const __SAE_PLUGIN_ID__ = "subscribeassistantenhanced";

function __saeDecode(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}

function __saeBuildSrcdoc(assets) {
  const dec = (k) => __saeDecode(assets[k] || "");
  const vueJs = dec("vue");
  const vuetifyJs = dec("vuetify");
  let css = "";
  for (const k of __SAE_CSS_ASSET_NAMES__) css += dec(k) + "\n";
  css += [
    ":root{--app-surface-radius:12px;--app-control-radius:8px;--app-surface-shadow:0 10px 30px rgba(15,23,42,.08);--app-surface-border:1px solid rgba(var(--v-border-color),var(--v-border-opacity));--app-grouped-list-background:rgb(var(--v-theme-surface));--app-grouped-list-backdrop-filter:blur(12px)}",
    "html.v-theme--dark{--app-surface-shadow:0 10px 30px rgba(0,0,0,.38)}",
    "html,body{margin:0;padding:0;height:100%;overflow:hidden;background:rgb(var(--v-theme-background));color:rgb(var(--v-theme-on-background))}",
    "body,.v-application{font-family:\"Microsoft YaHei UI\",\"PingFang SC\",\"Noto Sans CJK SC\",Roboto,sans-serif!important}",
    "#app{height:100%}.v-application{background:transparent!important}",
    ".sae-config{height:100%}",
    ".sae-config__form{block-size:100%!important;height:100%!important}",
    "@media(max-width:879px){html,body{height:auto;min-height:100%;overflow:auto}#app{height:auto}.sae-config{height:auto}.sae-config__form{block-size:auto!important;height:auto!important}}",
    ".sae-loading{padding:24px;font-family:system-ui,sans-serif;color:#666;font-size:13px}",
  ].join("\n") + "\n";
  css = css.replace(/<\/style/gi, "<\\/style");
  const mpAssets = {};
  for (const k of __SAE_MP_ASSET_NAMES__) mpAssets[k] = assets[k] || "";
  const assetsJson = JSON.stringify(mpAssets);
  const boot = `
const B64 = ${assetsJson};
const dec = (b) => { const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
const texts = {};
for (const k of Object.keys(B64)) texts[k] = dec(B64[k]);
const urls = {}; const visiting = {};
function urlOf(name) {
  if (urls[name]) return urls[name];
  if (visiting[name]) return urls[name] || "";
  visiting[name] = true;
  let src = texts[name] || "";
  src = src.replace(/(\\bfrom\\s*|\\bimport\\s*\\(\\s*)(["'])\\.\\/([^"']+)\\2/g, (m, pre, q, dep) => {
    return pre + JSON.stringify(urls[dep] || urlOf(dep));
  });
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  urls[name] = url; visiting[name] = false; return url;
}
const vueShim = window.Vue;
const vuetifyShim = Object.assign({}, window.Vuetify, { useDisplay: window.Vuetify.useDisplay });
globalThis.__federation_shared__ = { default: {
  vue: { "3.5.13": { get: async () => () => vueShim } },
  vuetify: { "3.12.9": { get: async () => () => vuetifyShim } },
}};

function makeApi() {
  const call = async (method, url, body, config) => {
    const u = String(url || "");
    if (u.indexOf("SubscribeAssistantEnhanced/summary") >= 0 || u.indexOf("/summary") === 0 || u.indexOf("summary") === 0) {
      try {
        if (window.parent && typeof window.parent.__saeConfigSummary === "function") {
          return await window.parent.__saeConfigSummary();
        }
      } catch (err) {
        const e = new Error(String((err && err.message) || err || "网络错误"));
        e.code = "ERR_NETWORK"; throw e;
      }
      return { success: false, message: "summary unavailable", data: null };
    }
    return { success: true, message: "", data: null };
  };
  return {
    get: (url, config) => call("GET", url, null, config),
    post: (url, body, config) => call("POST", url, body, config),
    put: (url, body, config) => call("PUT", url, body, config),
    delete: (url, config) => call("DELETE", url, null, config),
  };
}

(function () {
  function detectTheme() {
    try {
      const pde = window.parent && window.parent.document && window.parent.document.documentElement;
      if (pde) {
        const dt = pde.getAttribute("data-theme") || "";
        if (dt === "light") return "light";
        if (dt === "dark" || dt === "glass") return "dark";
      }
      try {
        const m = window.parent.localStorage.getItem("cc-color-mode") || "";
        if (m === "light") return "light";
        if (m === "dark" || m === "glass") return "dark";
      } catch (e) {}
      if (pde) {
        const cs = (window.parent.getComputedStyle(pde).colorScheme || "");
        if (cs.indexOf("dark") >= 0) return "dark";
      }
    } catch (e) {}
    return "light";
  }
  window.__saeDetectTheme = detectTheme;
})();

try {
  const ConfigComponent = await (async () => {
    // 联邦产物中的入口文件依赖 __federation_fn_import 的共享模块状态，必须先加载入口依赖
    const entryUrl = urlOf("${__SAE_CONFIG_FILE__}");
    const mod = await import(entryUrl);
    return mod.default || mod;
  })();
  const V = window.Vue;
  const app = V.createApp({
    render() {
      const initial = (window.parent && typeof window.parent.__saeConfigInitial === "function")
        ? window.parent.__saeConfigInitial() : {};
      return V.h(ConfigComponent, {
        initialConfig: initial,
        api: makeApi(),
        onSave: (cfg) => { try { if (window.parent && window.parent.__saeConfigSave) window.parent.__saeConfigSave(cfg); } catch (e) {} },
        onClose: () => { try { if (window.parent && window.parent.__saeConfigClose) window.parent.__saeConfigClose(); } catch (e) {} },
        onLayout: () => {},
      });
    },
  });
  let __saeTheme = window.__saeDetectTheme();
  const vuetify = window.Vuetify.createVuetify({ theme: { defaultTheme: __saeTheme } });
  app.use(vuetify);
  app.config.globalProperties.$i18n = { locale: "zh-CN" };
  const comps = window.Vuetify.components || {};
  for (const k of Object.keys(comps)) {
    try { if (!app.component(k)) app.component(k, comps[k]); } catch (e) {}
  }
  const dirs = window.Vuetify.directives || {};
  for (const k of Object.keys(dirs)) { try { app.directive(k, dirs[k]); } catch (e) {} }
  const VTextField = comps.VTextField || window.Vuetify.VTextField;
  const VTextarea = comps.VTextarea || window.Vuetify.VTextarea;
  app.component("VCronField", V.defineComponent({
    name: "VCronField",
    inheritAttrs: false,
    props: { modelValue: { type: [String, Number], default: "" } },
    emits: ["update:modelValue"],
    setup(props, { attrs, emit }) {
      return () => V.h(VTextField, Object.assign({}, attrs, {
        modelValue: props.modelValue === null || props.modelValue === undefined ? "" : String(props.modelValue),
        "onUpdate:modelValue": (val) => emit("update:modelValue", val),
      }));
    },
  }));
  app.component("VAceEditor", V.defineComponent({
    name: "VAceEditor",
    inheritAttrs: false,
    props: {
      value: { type: String, default: "" },
      theme: { type: String, default: "" },
      lang: { type: String, default: "yaml" },
      options: { type: Object, default: () => ({}) },
    },
    emits: ["update:value"],
    setup(props, { attrs, emit }) {
      return () => V.h(VTextarea, Object.assign({}, attrs, {
        modelValue: props.value === null || props.value === undefined ? "" : String(props.value),
        "onUpdate:modelValue": (val) => emit("update:value", val),
        rows: 16,
        variant: "outlined",
        spellcheck: false,
        noResize: true,
        style: "font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,\\"Liberation Mono\\",monospace;",
      }));
    },
  }));

  function applyTheme(name) {
    __saeTheme = name === "dark" ? "dark" : "light";
    try { vuetify.theme.global.name.value = __saeTheme; } catch (e) {}
    try {
      const de = document.documentElement;
      de.classList.remove("v-theme--light", "v-theme--dark");
      de.classList.add(__saeTheme === "dark" ? "v-theme--dark" : "v-theme--light");
      de.setAttribute("data-theme", __saeTheme);
      de.style.colorScheme = __saeTheme;
    } catch (e) {}
  }
  applyTheme(__saeTheme);
  let _themeObserver = null;
  try {
    const pde = window.parent.document.documentElement;
    _themeObserver = new MutationObserver(() => {
      const t = window.__saeDetectTheme();
      if (t !== __saeTheme) applyTheme(t);
    });
    _themeObserver.observe(pde, { attributes: true, attributeFilter: ["data-theme", "style", "class"] });
  } catch (e) {}
  app.mount("#app");
  // 隐藏 MoviePilot 配置页侧栏底部的「关于插件」信息块（CineCircuit 配置页自带插件说明）
  function hideAboutBlock() {
    try {
      document.querySelectorAll(".sae-group-nav__help, .sae-config .sae-group-nav__help").forEach((el) => {
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("height", "0", "important");
        el.style.setProperty("overflow", "hidden", "important");
        el.style.setProperty("padding", "0", "important");
        el.style.setProperty("margin", "0", "important");
      });
    } catch (e) {}
  }
  const _hideStyle = document.createElement("style");
  _hideStyle.textContent = ".sae-group-nav__help{display:none!important;height:0!important;overflow:hidden!important;padding:0!important;margin:0!important}";
  document.head.appendChild(_hideStyle);
  hideAboutBlock();
  const _hideObserver = new MutationObserver(hideAboutBlock);
  _hideObserver.observe(document.body, { childList: true, subtree: true });
  const _cleanupObservers = () => {
    try { if (_themeObserver) { _themeObserver.disconnect(); _themeObserver = null; } } catch (e) {}
    try { _hideObserver.disconnect(); } catch (e) {}
  };
  window.__saeCleanup = _cleanupObservers;
  window.addEventListener("unload", _cleanupObservers);
  window.addEventListener("pagehide", _cleanupObservers);
  // 注：仅隐藏 About 信息块，不隐藏其子元素（避免影响按钮布局）
} catch (err) {
  const box = document.getElementById("app");
  if (box) {
    box.textContent = "";
    const pre = document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;padding:16px;color:#c62828;font-size:12px;";
    pre.textContent = "订阅助手配置页加载失败：\\n" + ((err && (err.stack || err.message)) || err);
    box.appendChild(pre);
  }
}
`;
  const esc = (s) => String(s).replace(/<\/script/gi, "<\\/script");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="app"><div class="sae-loading">正在加载配置页面…</div></div><script>${esc(vueJs)}</script><script>${esc(vuetifyJs)}</script><script type="module">${esc(boot)}</script></body></html>`;
}

const __SAE_HOST_STYLE__ = [
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) > .v-overlay__content{width:min(68rem,calc(100vw - 32px))!important;max-width:68rem!important;height:min(820px,calc(100dvh - 32px))!important;max-height:calc(100dvh - 32px)!important;margin:16px!important;border-radius:16px!important;overflow:hidden!important;background:transparent!important;box-shadow:0 24px 64px rgba(0,0,0,.22)!important}",
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .standard-config-dialog{height:100%!important;min-height:0!important;max-height:none!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}",
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .standard-config-dialog-header,.v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .standard-config-dialog-actions,.v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .plugin-config-tabs{display:none!important}",
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .standard-config-dialog-content{padding:0!important;overflow:hidden!important;background:transparent!important;display:flex!important;flex-direction:column!important;flex:1 1 auto!important;min-height:0!important}",
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .plugin-config-section-copy{display:none!important}",
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .plugin-config-form{display:flex!important;flex-direction:column!important;flex:1 1 auto!important;height:100%!important;min-height:0!important;margin:0!important;padding:0!important}",
  ".v-dialog[data-dialog-kind]:has(.sae-mp-host-box) .v-overlay__content > .v-card{height:100%!important;max-height:none!important}",
  ".sae-mp-host-box{position:relative;display:flex;flex:1 1 auto;width:100%;height:100%;min-height:0;overflow:hidden;background:transparent}",
  ".sae-mp-frame{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:transparent}",
  ".sae-mp-loading{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:100%;min-height:240px;font-size:13px;color:rgb(var(--v-theme-on-surface,128,128,128))}",
  ".sae-mp-spinner{width:16px;height:16px;border-radius:50%;border:2px solid rgba(128,128,128,.28);border-top-color:rgb(var(--v-theme-primary,25,118,210));animation:sae-mp-spin .8s linear infinite}",
  "@keyframes sae-mp-spin{to{transform:rotate(360deg)}}",
  ".sae-mp-error{padding:20px;font-size:13px;color:rgb(var(--v-theme-error,198,40,40));white-space:pre-wrap;word-break:break-word}",
  ".sae-group-nav__help,[class*=\"sae-group-nav__help\"]{display:none!important;visibility:hidden!important;position:absolute!important;width:0!important;height:0!important;min-height:0!important;max-height:0!important;overflow:hidden!important;padding:0!important;margin:0!important;border:0!important;pointer-events:none!important}",
  "@media(max-width:959px){.v-dialog[data-dialog-kind]:has(.sae-mp-host-box) > .v-overlay__content{position:fixed!important;inset:0!important;width:calc(100vw - 16px)!important;max-width:none!important;height:calc(100dvh - 16px)!important;max-height:none!important;margin:auto!important;border-radius:14px!important}}",
  "@media(max-width:480px){.v-dialog[data-dialog-kind]:has(.sae-mp-host-box) > .v-overlay__content{width:calc(100vw - 8px)!important;height:calc(100dvh - 8px)!important;border-radius:12px!important}}",
].join("\n");

export function install(sdk) {
  const { defineComponent, h, ref, onMounted } = sdk.vue;
  const nextTick = typeof sdk.vue.nextTick === "function" ? sdk.vue.nextTick : () => Promise.resolve();
  const onUnmounted = typeof sdk.vue.onUnmounted === "function" ? sdk.vue.onUnmounted : () => {};
  const PLUGIN_ID = __SAE_PLUGIN_ID__;
  const srcdocCache = {};
  let assetsPromise = null;
  let active = null;

  if (typeof window !== "undefined") {
    if (!document.getElementById("sae-mp-config-style")) {
      const style = document.createElement("style");
      style.id = "sae-mp-config-style";
      style.textContent = __SAE_HOST_STYLE__;
      document.head.appendChild(style);
    }
    window.__saeConfigSummary = async () => {
      try {
        const res = await sdk.request("/plugins/" + PLUGIN_ID + "/api/summary", { method: "GET" });
        if (res && typeof res === "object" && "success" in res) return res;
        return { success: true, message: "", data: res };
      } catch (err) {
        return { success: false, message: String((err && err.message) || err || "网络错误"), data: null };
      }
    };
    window.__saeConfigInitial = () => (active && active.pluginId === PLUGIN_ID && typeof active.initial === "function" ? active.initial() : {});
    window.__saeConfigSave = (cfg) => {
      if (active && active.pluginId === PLUGIN_ID && typeof active.save === "function") active.save(cfg);
    };
    window.__saeConfigClose = () => {
      if (active && active.pluginId === PLUGIN_ID && typeof active.close === "function") active.close();
    };
  }

  async function fetchAsset(name) {
    const res = await sdk.request("/plugins/" + PLUGIN_ID + "/api/asset?name=" + encodeURIComponent(name), {
      method: "GET",
    });
    if (!res || res.success === false || !res.data) {
      throw new Error((res && res.message) || ("加载资源失败: " + name));
    }
    let b64 = res.data.b64 || "";
    const comma = b64.indexOf(",");
    if (b64.startsWith("data:") && comma >= 0) b64 = b64.slice(comma + 1);
    return b64;
  }

  function loadAssets() {
    if (assetsPromise) return assetsPromise;
    assetsPromise = (async () => {
      const out = {};
      const entries = await Promise.all(__SAE_ASSET_NAMES__.map(async (n) => [n, await fetchAsset(n)]));
      for (const [n, v] of entries) out[n] = v;
      return out;
    })().catch((err) => { assetsPromise = null; throw err; });
    return assetsPromise;
  }

  async function getSrcdoc() {
    if (srcdocCache.doc) return srcdocCache.doc;
    const assets = await loadAssets();
    srcdocCache.doc = __saeBuildSrcdoc(assets);
    return srcdocCache.doc;
  }

  // 将 MP 配置值转换为 CC 扩展配置契约（select 选项值必须为字符串，number/switch/数组保持对应类型）
  function coerceHostConfig(base, incoming) {
    const result = {};
    const source = incoming && typeof incoming === "object" ? incoming : {};
    for (const key of Object.keys(source)) {
      const value = source[key];
      const current = base && Object.prototype.hasOwnProperty.call(base, key) ? base[key] : undefined;
      if (Array.isArray(current)) {
        const list = Array.isArray(value)
          ? value
          : (typeof value === "string" && value.trim() ? value.split(",") : []);
        result[key] = list.map((item) => String(item)).filter((item) => item !== "");
      } else if (typeof current === "boolean") {
        result[key] = Boolean(value);
      } else if (typeof current === "number") {
        const num = Number(value);
        result[key] = Number.isFinite(num) ? num : current;
      } else if (typeof current === "string") {
        result[key] = value === null || value === undefined ? current : String(value);
      } else {
        result[key] = value;
      }
    }
    return result;
  }

  const SaeConfigFrame = defineComponent({
    name: "SaeAssistantEnhancedConfig",
    props: {
      modelValue: { type: Object, default: () => ({}) },
      fields: { type: Array, default: () => [] },
      layout: { type: [Object, Array], default: null },
      disabled: { type: Boolean, default: false },
      pluginId: { type: String, default: "" },
      extensionDomain: { type: String, default: "" },
      extensionKey: { type: String, default: "" },
    },
    emits: ["update:modelValue"],
    setup(props, { emit }) {
      const box = ref(null);
      const loading = ref(true);
      const error = ref("");
      let frame = null;
      let dialogEl = null;
      let disposed = false;
      const isCurrentPlugin = () => !props.extensionKey || String(props.extensionKey).toLowerCase() === PLUGIN_ID;

      const ensureHost = () => {
        try {
          const el = box.value;
          if (!el) return;
          const dlg = el.closest(".v-dialog");
          if (dlg) {
            dialogEl = dlg;
            dlg.classList.add("sae-mp-host");
          }
        } catch (e) {}
      };

      const closeDialog = () => {
        try {
          const dlg = dialogEl || (box.value && box.value.closest(".v-dialog"));
          if (dlg) {
            const btn = dlg.querySelector(".standard-config-dialog-header .app-dialog-close")
              || dlg.querySelector(".app-dialog-close");
            if (btn) { btn.click(); return; }
            const scrim = dlg.querySelector(".v-overlay__scrim");
            if (scrim) { scrim.click(); return; }
          }
        } catch (e) {}
        try { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); } catch (e) {}
      };

      const save = async (cfg) => {
        if (!cfg || typeof cfg !== "object") return;
        const base = props.modelValue && typeof props.modelValue === "object" ? props.modelValue : {};
        const coerced = coerceHostConfig(base, cfg);
        const next = Object.assign({}, base, coerced);
        emit("update:modelValue", next);
        await nextTick();
        await nextTick();
        const dlg = dialogEl || (box.value && box.value.closest(".v-dialog"));
        const btn = dlg && dlg.querySelector(".standard-config-dialog-actions .app-save-button");
        if (!btn) {
          // 无法触达 CC 保存按钮时退回直接 PATCH（仍会经过与标准保存完全一致的 Schema 校验）
          try {
            await sdk.request("/plugins/" + PLUGIN_ID, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ config: next }),
            });
            try { sdk.ui.notify({ title: "配置已保存", detail: "订阅助手（增强版）", tone: "success" }); } catch (e) {}
            closeDialog();
          } catch (err) {
            try { sdk.ui.notify({ title: "保存配置失败", detail: String((err && err.message) || err || ""), tone: "error" }); } catch (e) {}
          }
          return;
        }
        const isLoadingBtn = () => btn.classList.contains("v-btn--loading") || btn.disabled || Boolean(btn.querySelector(".v-btn__loader"));
        let seenLoading = isLoadingBtn();
        let saveObserver = null;
        try {
          saveObserver = new MutationObserver(() => {
            if (isLoadingBtn()) seenLoading = true;
          });
          saveObserver.observe(btn, { attributes: true, childList: true, subtree: true });
        } catch (e) {}
        btn.click();
        if (!seenLoading && isLoadingBtn()) seenLoading = true;
        let waited = 0;
        await new Promise((resolve) => {
          const timer = setInterval(() => {
            waited += 30;
            if (!btn.isConnected || (dlg && !dlg.isConnected)) {
              clearInterval(timer);
              resolve();
              return;
            }
            const loadingNow = isLoadingBtn();
            if (loadingNow) seenLoading = true;
            if ((seenLoading && !loadingNow) || (!seenLoading && waited >= 360) || waited >= 5000) {
              clearInterval(timer);
              resolve();
            }
          }, 30);
        });
        try { if (saveObserver) saveObserver.disconnect(); } catch (e) {}
        if (btn.isConnected && (!dlg || dlg.isConnected)) closeDialog();
      };

      onMounted(async () => {
        if (!isCurrentPlugin()) {
          loading.value = false;
          error.value = "配置组件绑定异常：扩展键不匹配";
          return;
        }
        ensureHost();
        active = {
          pluginId: PLUGIN_ID,
          initial: () => {
            const base = props.modelValue;
            if (!base || typeof base !== "object") return {};
            try { return JSON.parse(JSON.stringify(base)); } catch (e) { return Object.assign({}, base); }
          },
          save: (cfg) => { void save(cfg); },
          close: () => closeDialog(),
        };
        try {
          const srcdoc = await getSrcdoc();
          if (disposed) return;
          loading.value = false;
          await nextTick();
          if (disposed || !box.value) return;
          ensureHost();
          frame = document.createElement("iframe");
          frame.className = "sae-mp-frame";
          frame.setAttribute("title", "订阅助手（增强版）配置");
          frame.setAttribute("allow", "clipboard-read; clipboard-write");
          frame.srcdoc = srcdoc;
          box.value.appendChild(frame);
        } catch (err) {
          loading.value = false;
          error.value = String((err && err.message) || err || "加载失败");
        }
      });

      onUnmounted(() => {
        disposed = true;
        if (active && active.pluginId === PLUGIN_ID) active = null;
        try {
          if (frame && frame.contentWindow && typeof frame.contentWindow.__saeCleanup === "function") {
            frame.contentWindow.__saeCleanup();
          }
        } catch (e) {}
        try { if (frame && frame.parentNode) frame.parentNode.removeChild(frame); } catch (e) {}
        frame = null;
        try { if (dialogEl) dialogEl.classList.remove("sae-mp-host"); } catch (e) {}
        dialogEl = null;
      });

      return () => {
        const kids = [];
        if (loading.value) {
          kids.push(h("div", { class: "sae-mp-loading" }, [
            h("span", { class: "sae-mp-spinner" }),
            h("span", null, "正在加载配置页面…"),
          ]));
        }
        if (error.value) {
          kids.push(h("div", { class: "sae-mp-error" }, "配置页面加载失败：" + error.value));
        }
        return h("div", { ref: box, class: "sae-mp-host-box" }, kids);
      };
    },
  });

  sdk.registerEditor({
    domain: "plugin",
    key: PLUGIN_ID,
    component: SaeConfigFrame,
  });
}
