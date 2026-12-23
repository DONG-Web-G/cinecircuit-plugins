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

// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.sae-dw,.sae-dw *{box-sizing:border-box}
.sae-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.sae-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.sae-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.sae-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.sae-dw-title{min-width:0;flex:0 1 auto}
.sae-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.sae-dw-spacer{flex:1 1 auto;min-width:2px}
.sae-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.sae-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.sae-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.sae-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.sae-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.sae-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.sae-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.sae-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.sae-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.sae-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.sae-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.sae-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.sae-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-shell{position:relative;min-width:0;overflow:hidden}
.sae-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.sae-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.sae-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.sae-dw-shell--active .sae-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.sae-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.sae-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.sae-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.sae-dw-row:last-child{border-bottom:0}
.sae-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.sae-dw-text--primary{color:rgb(var(--v-theme-primary))}
.sae-dw-text--success{color:rgb(var(--v-theme-success))}
.sae-dw-text--warning{color:rgb(var(--v-theme-warning))}
.sae-dw-text--error{color:rgb(var(--v-theme-error))}
.sae-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.sae-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.sae-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.sae-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sae-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.sae-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sae-dw-row__sub{max-width:32%}}
@media(max-width:720px){.sae-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sae-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("sae").join(prefix);
  document.head.appendChild(el);
}
function __dwConfigGate(sdk, pluginId) {
  const on = sdk.vue.ref(false);
  if (typeof window !== "undefined") {
    if (!window.__ccDwPluginsPromise) {
      window.__ccDwPluginsPromise = Promise.resolve()
        .then(() => sdk.request("/plugins/"))
        .catch(() => ({ items: [] }));
    }
    window.__ccDwPluginsPromise.then((res) => {
      const items = (res && res.items) || [];
      const mine = items.find((x) => x && x.id === pluginId);
      on.value = !!(mine && mine.config && mine.config.dashboard_widget === true);
    });
  }
  return on;
}
function __dwCreateWidget(sdk, opts) {
  const { defineComponent, h, ref, onMounted, onUnmounted } = sdk.vue;
  const VIcon = sdk.vue.resolveComponent("VIcon");
  const ico = (name, size) => h(VIcon, { icon: name, size: size || 15 });
  const P = opts.prefix;
  let timer = null;
  return defineComponent({
    name: opts.name,
    props: { context: { type: Object, required: false } },
    setup() {
      const data = ref(null);
      const error = ref("");
      const loading = ref(false);
      const top = ref(0);
      const height = ref(0);
      const timerHide = { id: null };
      function updateThumb(ev) {
        const el = (ev && (ev.currentTarget || ev.target)) || (opts.rowsRef && opts.rowsRef.value);
        if (!el) return;
        const visible = el.clientHeight;
        const total = el.scrollHeight;
        if (total <= visible + 1) { top.value = 0; height.value = 0; return; }
        height.value = Math.max(18, Math.min(100, (visible / total) * 100));
        top.value = (el.scrollTop / (total - visible)) * (100 - height.value);
        const shell = el.closest && el.closest("." + P + "-dw-shell");
        if (shell) {
          shell.classList.add(P + "-dw-shell--active");
          if (timerHide.id) clearTimeout(timerHide.id);
          timerHide.id = setTimeout(() => shell.classList.remove(P + "-dw-shell--active"), 900);
        }
      }
      async function load() {
        loading.value = true;
        try {
          const res = await opts.fetch();
          data.value = opts.normalize ? opts.normalize(res) : ((res && res.data) || res || {});
          error.value = "";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载失败");
        } finally {
          loading.value = false;
        }
      }
      onMounted(() => {
        __dwEnsureStyle(P, __DW_CSS);
        load();
        if (opts.interval) timer = setInterval(load, opts.interval);
      });
      onUnmounted(() => { if (timer) clearInterval(timer); if (timerHide.id) clearTimeout(timerHide.id); });
      return () => {
        const d = data.value || {};
        const metrics = (opts.metrics ? opts.metrics(d) : []) || [];
        const rows = (opts.rows ? opts.rows(d) : []) || [];
        const chips = (opts.chips ? opts.chips(d) : []) || [];
        const foot = opts.footer ? opts.footer(d) : "";
        return h("div", { class: P + "-dw" }, [
          h("div", { class: P + "-dw-card" }, [
            h("div", { class: P + "-dw-head" }, [
              h("span", { class: P + "-dw-ico" }, [ico(opts.icon, 15)]),
              h("div", { class: P + "-dw-title" }, [
                h("div", { class: P + "-dw-name" }, opts.title),
                h("div", { class: P + "-dw-sub" }, opts.subtitle ? String(opts.subtitle(d) || "") : ""),
              ]),
              h("div", { class: P + "-dw-spacer" }),
              ...chips.map((c) => h("span", { class: P + "-dw-chip " + P + "-dw-chip--" + (c.tone || "default") }, String(c.text))),
              h("button", { type: "button", class: P + "-dw-btn", title: "刷新数据", onClick: load }, [ico("mdi-refresh", 13)]),
              h("a", { class: P + "-dw-btn", href: "#/plugin-" + opts.id, title: "插件设置" }, [ico("mdi-cog-outline", 13)]),
            ]),
            metrics.length ? h("div", { class: P + "-dw-metrics" }, metrics.map((m) =>
              h("div", { class: P + "-dw-metric" + (m.tone ? " " + P + "-dw-metric--" + m.tone : "") }, [
                h("div", { class: P + "-dw-metric__label" }, String(m.label)),
                h("div", { class: P + "-dw-metric__value" }, String(m.value == null ? "-" : m.value)),
                m.hint ? h("div", { class: P + "-dw-metric__hint" }, String(m.hint)) : null,
              ])
            )) : null,
            error.value ? h("div", { class: P + "-dw-error" }, error.value) : null,
            opts.extra ? h("div", { class: P + "-dw-extra" }, [opts.extra(d, load)]) : null,
            h("div", { class: P + "-dw-shell" }, [
              rows.length ? h("div", {
                class: P + "-dw-rows", tabIndex: 0,
                onScroll: updateThumb, onWheel: updateThumb,
              }, rows.map((r) => h("div", { class: P + "-dw-row" }, [
                h("span", { class: P + "-dw-row__main", title: String(r.primary || "") }, String(r.primary || "-")),
                r.secondary ? h("span", { class: P + "-dw-row__sub", title: String(r.secondary) }, String(r.secondary)) : null,
                h("span", { class: P + "-dw-row__val " + (r.tone ? P + "-dw-text--" + r.tone : "") }, String(r.value == null ? "" : r.value)),
              ]))) : h("div", { class: P + "-dw-empty" }, opts.empty || "暂无数据"),
              h("div", { class: P + "-dw-track" }, [
                h("div", {
                  class: P + "-dw-thumb",
                  style: { top: top.value + "%", height: height.value + "%", display: height.value > 0 ? null : "none" },
                }),
              ]),
            ]),
            foot ? h("div", { class: P + "-dw-foot" }, String(foot)) : null,
          ]),
        ]);
      };
    },
  });
}
function __dwWrapWidget(sdk, opts) {
  const { defineComponent, h, onMounted } = sdk.vue;
  const VIcon = sdk.vue.resolveComponent("VIcon");
  const P = opts.prefix;
  return defineComponent({
    name: opts.name,
    props: { context: { type: Object, required: false } },
    setup(props) {
      onMounted(() => __dwEnsureStyle(P, __DW_CSS));
      return () => h("div", { class: P + "-dw" }, [
        h("div", { class: P + "-dw-card" }, [
          h("div", { class: P + "-dw-head" }, [
            h("span", { class: P + "-dw-ico" }, [h(VIcon, { icon: opts.icon, size: 15 })]),
            h("div", { class: P + "-dw-title" }, [
              h("div", { class: P + "-dw-name" }, opts.title),
              h("div", { class: P + "-dw-sub" }, opts.subtitle || ""),
            ]),
            h("div", { class: P + "-dw-spacer" }),
            h("a", { class: P + "-dw-btn", href: "#/plugin-" + opts.id, title: "插件设置" }, [
              h(VIcon, { icon: "mdi-cog-outline", size: 13 }),
            ]),
          ]),
          h("div", { class: P + "-dw-extra", style: { paddingTop: "10px" } }, [
            h(opts.component, { context: props.context }),
          ]),
        ]),
      ]);
    },
  });
}

export function install(sdk) {
  const { defineComponent, h, ref, onMounted, resolveComponent } = sdk.vue;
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

  // ------------------------------------------------------------------ 数据统计页（单屏）
  const SAE_STATS_CSS = `.sas-root{display:flex;flex-direction:column;gap:10px;min-height:0;height:100%;flex:1 1 auto;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.sas-root *,.sas-root *::before,.sas-root *::after{box-sizing:border-box}
.sas-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.sas-grow{flex:1 1 auto;min-height:0}
.sas-head{display:flex;align-items:center;gap:8px;padding:9px 12px 0;flex:0 0 auto}
.sas-head__icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.sas-head__title{font-size:13px;font-weight:700;white-space:nowrap}
.sas-body{padding:8px 12px 10px;min-height:0}
.sas-spacer{flex:1 1 auto;min-width:0}
.sas-top{position:relative;flex:0 0 auto;padding:10px 14px;border-radius:12px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.sas-top__row{display:flex;align-items:center;gap:10px;min-width:0}
.sas-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.sas-who{min-width:0;flex:1 1 auto}
.sas-who__name{font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.6);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.sas-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;font-weight:600;white-space:nowrap;max-width:100%}
.sas-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.sas-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.sas-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.sas-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.sas-chip--info{background:rgba(var(--v-theme-info),.13);color:rgb(var(--v-theme-info))}
.sas-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.62)}
.sas-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.62)}
.sas-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
.sas-fact{min-width:0;padding:6px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.10);display:flex;flex-direction:column;gap:1px}
.sas-fact__label{display:flex;align-items:center;gap:4px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-fact__value{font-size:16px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-bar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:9px}
.sas-bar__meta{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:11px;color:rgba(var(--v-theme-on-surface),.42)}
.sas-bar__meta b{font-weight:600;color:rgba(var(--v-theme-on-surface),.62)}
.sas-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:10px;align-items:stretch}
.sas-grid>*{min-width:0;min-height:0}
.sas-col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.sas-domains{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.sas-domain{min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);display:flex;flex-direction:column;gap:2px}
.sas-domain__top{display:flex;align-items:center;gap:5px;min-width:0}
.sas-domain__name{font-size:11px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.sas-domain__val{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:650;line-height:1.3;min-width:0}
.sas-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;display:inline-block}
.sas-dot--on{background:rgb(var(--v-theme-success))}
.sas-dot--off{background:rgba(var(--v-theme-on-surface),.22)}
.sas-dot--mode{background:rgb(var(--v-theme-primary))}
.sas-domain__text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sas-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);min-width:0}
.sas-item>div{min-width:0;flex:1 1 auto;overflow:hidden}
.sas-item__name{font-size:12px;color:rgb(var(--v-theme-on-surface));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.sas-item__sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.sas-item-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;max-height:130px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;padding-right:2px}
.sas-kv{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.sas-kv__item{min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);display:flex;flex-direction:column;gap:1px}
.sas-kv__label{font-size:10px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-kv__value{font-size:12px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}
.sas-kv__sub{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sas-loading{padding:38px 16px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:13px}
.sas-alert{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;line-height:1.45}
.sas-alert--error{background:rgba(var(--v-theme-error),.11);color:rgb(var(--v-theme-error))}
.sas-alert__list{display:flex;flex-direction:column;gap:5px;flex:0 0 auto}
@media (max-width:860px){
.sas-root{height:auto!important;flex:0 0 auto}
.sas-grid{grid-template-columns:minmax(0,1fr);flex:0 0 auto}
.sas-grow{flex:0 0 auto}
}
@media (max-width:640px){
.sas-root{gap:8px}
.sas-top{padding:9px 11px}
.sas-who__name{font-size:14px}
.sas-ico{width:34px;height:34px}
.sas-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.sas-fact{padding:5px 8px}
.sas-fact__value{font-size:14px}
.sas-domains{grid-template-columns:minmax(0,1fr)}
}`;

  function injectSaeStatsCss() {
    if (typeof document === "undefined") return;
    let el = document.getElementById("sas-style");
    if (!el) { el = document.createElement("style"); el.id = "sas-style"; document.head.appendChild(el); }
    el.textContent = SAE_STATS_CSS;
  }

  const SaeStatisticsPanel = defineComponent({
    name: "SubscribeAssistantEnhancedStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      injectSaeStatsCss();
      const VIcon = resolveComponent("VIcon");
      const ui = sdk.ui.components;
      const tokens = sdk.ui.tokens;
      const mobile = ref(false);
      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        try {
          const mq = window.matchMedia("(max-width: 640px)");
          mobile.value = mq.matches;
          const onChange = (ev) => { mobile.value = !!ev.matches; };
          if (mq.addEventListener) mq.addEventListener("change", onChange);
          else if (mq.addListener) mq.addListener(onChange);
        } catch (e) {}
      }
      const loading = ref(true);
      const refreshing = ref(false);
      const error = ref("");
      const summary = ref(null);

      async function load() {
        loading.value = true;
        error.value = "";
        try {
          const res = await sdk.request("/plugins/" + PLUGIN_ID + "/api/summary", { method: "GET" });
          if (!res || res.success === false) throw new Error((res && res.message) || "加载状态失败");
          summary.value = (res && res.data) || {};
        } catch (e) {
          error.value = (e && e.message) || String(e);
        } finally {
          loading.value = false;
        }
      }
      async function refresh() {
        if (refreshing.value) return;
        refreshing.value = true;
        await load();
        refreshing.value = false;
      }
      onMounted(load);

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 15, style: style || null });
      }
      function chip(text, tone) {
        return h("span", { class: "sas-chip sas-chip--" + (tone || "default") }, text);
      }
      function fact(iconName, label, value, hint, color) {
        return h("div", { class: "sas-fact", title: hint || null }, [
          h("div", { class: "sas-fact__label" }, [icon(iconName, 12, { color: color || "rgb(var(--v-theme-primary))" }), h("span", null, label)]),
          h("div", { class: "sas-fact__value" }, value),
          hint ? h("div", { class: "sas-fact__hint" }, hint) : null,
        ]);
      }
      function kv(label, value, sub) {
        return h("div", { class: "sas-kv__item", title: sub || null }, [
          h("div", { class: "sas-kv__label" }, label),
          h("div", { class: "sas-kv__value" }, value),
          sub ? h("div", { class: "sas-kv__sub" }, sub) : null,
        ]);
      }

      function domainState(key, value) {
        if (typeof value === "boolean") return { on: value, text: value ? "开启" : "关闭" };
        const v = String(value || "off");
        if (v === "off" || v === "no" || v === "none") return { on: false, text: "关闭" };
        return { on: true, text: v };
      }

      function domainItems() {
        const d = (summary.value && summary.value.domains) || {};
        return Object.keys(d).map((k) => ({ key: k, value: d[k] }));
      }

      function renderTop() {
        const s = summary.value || {};
        const d = s.domains || {};
        const items = domainItems();
        const onCount = items.filter((it) => domainState(it.key, it.value).on).length;
        const pending = Number(s.pending_count || 0);
        const monitored = Number(s.monitored_torrents || 0);
        return h("div", { class: "sas-top" }, [
          h("div", { class: "sas-top__row" }, [
            h("div", { class: "sas-ico" }, [icon("mdi-format-list-checks", 20)]),
            h("div", { class: "sas-who" }, [
              h("div", { class: "sas-who__name" }, "订阅助手（增强版）"),
              h("div", { class: "sas-who__sub" }, "订阅全生命周期管理 · 待定 / 暂停 / 洗版 / 删种 / 完结守卫 / 识别增强"),
              h("div", { class: "sas-chips" }, [
                chip("已开启 " + onCount + " / " + items.length + " 项", onCount ? "success" : "default"),
                chip("完结守卫 " + String(d["完结守卫模式"] || "—"), "primary"),
                chip("识别增强 " + String(d["识别增强"] || "off"), String(d["识别增强"] || "off") === "off" ? "default" : "info"),
              ]),
            ]),
            h("span", { class: "sas-chip sas-chip--outline", style: { flexShrink: "0" } }, "增强 " + onCount + " 项 " + (pending ? " · 待定 " + pending : "")),
          ]),
          h("div", { class: "sas-strip" }, [
            fact("mdi-clock-alert-outline", "待定任务", String(pending), "state=P 的订阅", pending ? "rgb(var(--v-theme-warning))" : "rgb(var(--v-theme-primary))"),
            fact("mdi-download-box-outline", "监控种子", String(monitored), "下载管理监控中", "rgb(var(--v-theme-info))"),
            fact("mdi-toggle-switch-outline", "已开启域", String(onCount) + " / " + String(items.length), "可开关增强项", "rgb(var(--v-theme-success))"),
            fact("mdi-shield-check-outline", "完结守卫", String(d["完结守卫模式"] || "—"), "完结判定模式", "rgb(var(--v-theme-primary))"),
          ]),
          h("div", { class: "sas-bar" }, [
            h(ui.Button, {
              size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-refresh", loading: refreshing.value || loading.value, onClick: refresh,
            }, () => (refreshing.value || loading.value ? "刷新中…" : "刷新数据")),
            h("div", { class: "sas-bar__meta" }, [
              h("span", null, "自动洗版 ", h("b", null, d["自动洗版"] ? "开启" : "关闭")),
              h("span", null, "下载管理 ", h("b", null, d["下载管理"] ? "开启" : "关闭")),
              h("span", null, "完成后验证 ", h("b", null, d["完成后验证"] ? "开启" : "关闭")),
            ]),
          ]),
        ]);
      }

      function renderDomains() {
        const items = domainItems();
        return h("div", { class: "sas-card" }, [
          h("div", { class: "sas-head" }, [
            h("span", { class: "sas-head__icon" }, [icon("mdi-view-grid-outline", 14)]),
            h("span", { class: "sas-head__title" }, "功能域状态"),
            h("div", { class: "sas-spacer" }),
            h("span", { class: "sas-chip sas-chip--outline" }, "共 " + items.length + " 项"),
          ]),
          h("div", { class: "sas-body" }, [
            h("div", { class: "sas-domains" }, items.map((it) => {
              const st = domainState(it.key, it.value);
              return h("div", { class: "sas-domain", key: it.key, title: it.key + "：" + st.text }, [
                h("div", { class: "sas-domain__top" }, [
                  h("span", { class: "sas-domain__name" }, it.key),
                ]),
                h("div", { class: "sas-domain__val" }, [
                  h("span", { class: "sas-dot " + (typeof it.value === "boolean" ? (st.on ? "sas-dot--on" : "sas-dot--off") : (st.on ? "sas-dot--mode" : "sas-dot--off")) }),
                  h("span", { class: "sas-domain__text" }, st.text),
                ]),
              ]);
            })),
          ]),
        ]);
      }

      function renderNotes() {
        const d = (summary.value && summary.value.domains) || {};
        return h("div", { class: "sas-card sas-grow" }, [
          h("div", { class: "sas-head" }, [
            h("span", { class: "sas-head__icon" }, [icon("mdi-tune-variant", 14)]),
            h("span", { class: "sas-head__title" }, "当前策略摘要"),
          ]),
          h("div", { class: "sas-body" }, [
            h("div", { class: "sas-kv" }, [
              kv("完结守卫模式", String(d["完结守卫模式"] || "—"), "balanced / 严格 / 宽松"),
              kv("识别增强", String(d["识别增强"] || "off"), "off 表示关闭"),
              kv("待定增强", d["待定增强"] ? "开启" : "关闭", "待定订阅自动处理"),
              kv("暂停优化", d["暂停优化"] ? "开启" : "关闭", "暂停订阅优化"),
              kv("自动洗版", d["自动洗版"] ? "开启" : "关闭", "新版本自动替换"),
              kv("下载管理", d["下载管理"] ? "开启" : "关闭", "监控种子下载状态"),
              kv("完成后验证", d["完成后验证"] ? "开启" : "关闭", "下载完成后校验"),
              kv("站点集数探测", d["站点集数探测"] ? "开启" : "关闭", "从站点探测总集数"),
              kv("站点完结信号", d["站点完结信号"] ? "开启" : "关闭", "依据站点完结标记"),
            ]),
          ]),
        ]);
      }

      return () => {
        const isMobile = mobile.value;
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const body = [];
        if (!summary.value && loading.value) {
          body.push(h("div", { class: "sas-card sas-loading" }, "正在读取订阅助手数据…"));
        } else if (!summary.value) {
          body.push(h("div", { class: "sas-card sas-loading" }, error.value ? "状态加载失败：" + error.value : "暂无数据"));
        } else {
          body.push(renderTop());
          if (error.value) body.push(h("div", { class: "sas-alert__list" }, [h("div", { class: "sas-alert sas-alert--error" }, [icon("mdi-alert-circle-outline"), h("span", null, error.value)])]));
          body.push(h("div", { class: "sas-grid" }, [
            h("div", { class: "sas-col" }, [renderDomains()]),
            h("div", { class: "sas-col" }, [renderNotes()]),
          ]));
        }
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1120,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : "min(92dvh, 780px)",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "92dvh",
              overflow: "hidden",
              border: "1px solid " + tokens.border, borderRadius: isMobile ? "14px" : "16px",
              background: tokens.surface, color: tokens.text, padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: "12px", minHeight: "50px", padding: isMobile ? "10px 12px" : "10px 16px",
                  borderBottom: "1px solid " + tokens.border, boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "订阅助手（增强版） · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "11px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "多场景管理订阅，实现订阅全生命周期管理"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: loading.value, "aria-label": "刷新", onClick: refresh }),
                  h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
                ]),
              ]),
              h("main", {
                style: { flex: "1 1 auto", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px 10px 12px" : "12px", display: "flex", flexDirection: "column" },
              }, body),
            ],
          })],
        });
      };
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "subscribeassistantenhanced-statistics",
    order: 44,
    component: SaeStatisticsPanel,
  });

  sdk.registerEditor({
    domain: "plugin",
    key: PLUGIN_ID,
    component: SaeConfigFrame,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "subscribeassistantenhanced", prefix: "sae", name: "SaeDashboardWidget", order: 29,
  title: "订阅助手增强版", icon: "mdi-robot-outline",
  subtitle: () => "订阅助手增强模块总览",
  fetch: () => sdk.request("/plugins/subscribeassistantenhanced/api/summary"),
  metrics: (d) => {
    const dm = d.domains || {};
    const active = Object.keys(dm).filter((k) => dm[k] === true || (typeof dm[k] === "string" && dm[k] !== "off")).length;
    return [
      { label: "启用模块", value: active + "/" + Object.keys(dm).length, tone: "primary" },
      { label: "待定增强", value: d.pending_count || 0, tone: d.pending_count ? "warning" : "default" },
      { label: "监控种子", value: d.monitored_torrents || 0 },
      { label: "识别增强", value: dm["识别增强"] || "-", tone: "default" },
    ];
  },
  rows: (d) => Object.keys(d.domains || {}).slice(0, 8).map((k) => {
    const v = d.domains[k];
    const txt = v === true ? "已启用" : (v === false || v === "off" ? "已关闭" : String(v));
    return { primary: k, secondary: "", value: txt, tone: v === true ? "success" : (txt === "已关闭" ? "muted" : "primary") };
  }),
  footer: (d) => "共 " + Object.keys(d.domains || {}).length + " 个增强域",
});
  const __dwOn = __dwConfigGate(sdk, "subscribeassistantenhanced");
  sdk.registerContribution({
    pluginId: "subscribeassistantenhanced",
    slot: "dashboard.widget",
    key: "subscribeassistantenhanced-dashboard",
    order: 29,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
