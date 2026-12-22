// MagicFlow (魔流) CineCircuit frontend extension — generated, ~15KB 桥接层
// 真实前端（MoviePilot 联邦 dist + Vue/Vuetify）通过插件后端 asset 接口按需拉取，在 iframe 中运行。
const __MF_ASSET_NAMES__ = ["vue", "vuetify", "vuetify_css", "css0", "css1", "css2", "__federation_fn_import-E6wRZccp.js", "utils-jgrpHksQ.js", "index-BlCBG7hd.js", "__federation_expose_Page-C1UbTe0R.js", "__federation_expose_Config-Biy02Uuj.js", "__federation_expose_Dashboard-VNd_zlT7.js", "__federation_expose_AppPage-Di16w9nx.js"];

function __mfDecode(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}

function __mfBuildSrcdoc(assets, mode) {
  const dec = (k) => __mfDecode(assets[k] || "");
  const vueJs = dec("vue");
  const vuetifyJs = dec("vuetify");
  let css = "";
  for (const k of ["vuetify_css", "css0", "css1", "css2"]) css += dec(k) + "\n";
  css = css.replace(/<\/style/gi, "<\\/style");
  const mpAssets = {};
  for (const k of __MF_ASSET_NAMES__) {
    if (k === "vue" || k === "vuetify" || k === "vuetify_css" || k.startsWith("css")) continue;
    mpAssets[k] = assets[k] || "";
  }
  const assetsJson = JSON.stringify(mpAssets);
  const pageFile = "__federation_expose_Page-C1UbTe0R.js";
  const dashFile = "__federation_expose_Dashboard-VNd_zlT7.js";
  const boot = `
const B64 = ${assetsJson};
const dec = (b) => { const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
const texts = {}; for (const k of Object.keys(B64)) texts[k] = dec(B64[k]);
const byBase = {}; for (const k of Object.keys(texts)) byBase[k] = k;
const urls = {}; const visiting = {};
function urlOf(name) {
  if (urls[name]) return urls[name];
  if (visiting[name]) return urls[name] || "";
  visiting[name] = true;
  let src = texts[name] || "";
  src = src.replace(/(\\bfrom\\s*|\\bimport\\s*\\(\\s*)(["'])\\.\\/([^"']+)\\2/g, (m, pre, q, dep) => {
    const target = byBase[dep] || dep;
    return pre + JSON.stringify(urls[target] || urlOf(target));
  });
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  urls[name] = url; visiting[name] = false; return url;
}
const ORDER = ${JSON.stringify(Object.keys(mpAssets))};
for (const f of ORDER) {
  if (f.indexOf("expose") === -1) { try { urlOf(f); } catch (e) {} }
}
const vueShim = window.Vue;
const vuetifyShim = Object.assign({}, window.Vuetify, { useDisplay: window.Vuetify.useDisplay });
globalThis.__federation_shared__ = { default: {
  vue: { "3.5.13": { get: async () => () => vueShim } },
  vuetify: { "3.12.9": { get: async () => () => vuetifyShim } },
}};
function makeApi() {
  const call = async (method, url, body, config) => {
    config = config || {};
    let u = String(url || "");
    let query = {};
    const qi = u.indexOf("?");
    if (qi >= 0) {
      const qs = u.slice(qi + 1); u = u.slice(0, qi);
      for (const pair of qs.split("&")) {
        if (!pair) continue;
        const eq = pair.indexOf("=");
        const k = decodeURIComponent((eq >= 0 ? pair.slice(0, eq) : pair).replace(/\\+/g, " "));
        const v = decodeURIComponent((eq >= 0 ? pair.slice(eq + 1) : "").replace(/\\+/g, " "));
        query[k] = v;
      }
    }
    if (config.params && typeof config.params === "object") {
      for (const k of Object.keys(config.params)) {
        const v = config.params[k];
        if (v !== undefined && v !== null) query[k] = String(v);
      }
    }
    let path = null;
    const m = /^\\/?plugin\\/([^/]+)\\/?(.*)$/.exec(u);
    if (m) path = "/" + (m[2] || "");
    if (path === null) {
      if (u.indexOf("user/current") === 0) return { success: true, message: "", data: { id: 1, username: "admin", name: "admin", is_superuser: true } };
      if (u.indexOf("site/icon/") === 0) return { success: true, message: "", data: "" };
      if (u.indexOf("site/") === 0) return { success: true, message: "", data: {} };
      return { success: true, message: "", data: null };
    }
    let res;
    try {
      res = await window.parent.__magicflowRpc({ method: method, path: path, query: query, body: body === undefined ? null : body });
    } catch (err) {
      const e = new Error(String((err && err.message) || err || "网络错误"));
      e.code = "ERR_NETWORK"; throw e;
    }
    if (res && res.success === false && config.feedback !== "silent") {
      try { window.parent.__magicflowToast(res.message || "操作失败"); } catch (e) {}
    }
    return res;
  };
  return {
    get: (url, config) => call("GET", url, null, config),
    post: (url, body, config) => call("POST", url, body, config),
    put: (url, body, config) => call("PUT", url, body, config),
    delete: (url, config) => call("DELETE", url, null, config),
  };
}
try {
  const mode = ${JSON.stringify(mode)};
  const target = mode === "dashboard" ? ${JSON.stringify(dashFile)} : ${JSON.stringify(pageFile)};
  const mod = await import(urls[target] || urlOf(target));
  let exposed = mod.default || mod;
  if (mode !== "dashboard") {
    // 直接渲染 index 导出的主页面组件（M），避免 MP 的 Page 壳固定传 compact="" 覆盖紧凑模式开关
    try {
      const idxMod = await import(urls["index-BlCBG7hd.js"] || urlOf("index-BlCBG7hd.js"));
      const direct = idxMod && (idxMod.M || (idxMod.default && idxMod.default.M));
      if (direct) exposed = direct;
    } catch (e) {}
  }
  const api = makeApi();
  const cfg = { attrs: { title: "魔流", subtitle: "魔力产出概览" } };
  const compactRef = window.Vue.ref(false);
  try {
    window.parent.__magicflowRpc({ method: "GET", path: "/status", query: {}, body: null }).then((res) => {
      const d = res && res.data;
      if (d && typeof d.compact_mode !== "undefined") compactRef.value = !!d.compact_mode;
    }).catch(() => {});
  } catch (e) {}
  const Root = {
    render() {
      if (mode === "dashboard") {
        return window.Vue.h(exposed, { api: api, config: cfg, allowRefresh: true });
      }
      return window.Vue.h(exposed, { api: api, pluginId: "MagicFlow", showClose: false, compact: compactRef.value });
    }
  };
  // 主题跟随 CineCircuit 系统主题（light / dark / glass）
  function __mfDetectTheme() {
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
  let __mfTheme = __mfDetectTheme();
  const app = window.Vue.createApp(Root);
  const vuetify = window.Vuetify.createVuetify({ theme: { defaultTheme: __mfTheme } });
  app.use(vuetify);
  const __mfApplyTheme = (name) => {
    __mfTheme = name === "dark" ? "dark" : "light";
    try { vuetify.theme.global.name.value = __mfTheme; } catch (e) {}
    try {
      const de = document.documentElement;
      de.classList.remove("v-theme--light", "v-theme--dark");
      de.classList.add(__mfTheme === "dark" ? "v-theme--dark" : "v-theme--light");
      de.setAttribute("data-theme", __mfTheme);
      de.style.colorScheme = __mfTheme;
    } catch (e) {}
  };
  __mfApplyTheme(__mfTheme);
  let _themeObserver = null;
  try {
    const pde = window.parent.document.documentElement;
    _themeObserver = new MutationObserver(() => {
      const t = __mfDetectTheme();
      if (t !== __mfTheme) __mfApplyTheme(t);
    });
    _themeObserver.observe(pde, { attributes: true, attributeFilter: ["data-theme", "style", "class"] });
  } catch (e) {}
  const _cleanupObservers = () => {
    try { if (_themeObserver) { _themeObserver.disconnect(); _themeObserver = null; } } catch (e) {}
  };
  window.__mfCleanup = _cleanupObservers;
  window.addEventListener("unload", _cleanupObservers);
  window.addEventListener("pagehide", _cleanupObservers);
  const comps = window.Vuetify.components || {};
  for (const k of Object.keys(comps)) { try { if (!app.component(k)) app.component(k, comps[k]); } catch (e) {} }
  const dirs = window.Vuetify.directives || {};
  for (const k of Object.keys(dirs)) { try { app.directive(k, dirs[k]); } catch (e) {} }
  app.mount("#app");
} catch (err) {
  const box = document.getElementById("app");
  if (box) {
    box.textContent = "";
    const pre = document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;padding:16px;color:#c62828;font-size:12px;";
    pre.textContent = "魔流前端加载失败：\\n" + ((err && (err.stack || err.message)) || err);
    box.appendChild(pre);
  }
}
`;
  const esc = (s) => String(s).replace(/<\/script/gi, "<\\/script");
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>${css}</style>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@mdi/font@7.4.47/css/materialdesignicons.min.css">
<style>html,body{margin:0;padding:0;height:100%;overflow:hidden}html{background:rgb(var(--v-theme-background,255,255,255))}body{background:transparent}#app{height:100%}.v-application{background:transparent!important}.magicflow-page--compact{block-size:100%!important;min-block-size:0!important}.mf-loading{padding:24px;font-family:system-ui,sans-serif;color:#666}@media(max-width:640px){.magicflow-page{padding-left:10px!important;padding-right:10px!important}.v-overlay__content{max-width:calc(100vw - 8px)!important}}</style>
</head><body><div id="app"><div class="mf-loading">魔流加载中…</div></div>
<script>${esc(vueJs)}</script>
<script>${esc(vuetifyJs)}</script>
<script type="module">${esc(boot)}</script>
</body></html>`;
}

export function install(sdk) {
  const { defineComponent, h, ref, onMounted, resolveComponent } = sdk.vue;
  const onUnmounted = typeof sdk.vue.onUnmounted === "function" ? sdk.vue.onUnmounted : () => {};
  const PLUGIN_ID = "magicflow";
  const srcdocCache = {};
  let assetsPromise = null;

  function useMobile(breakpoint) {
    const query = "(max-width: " + (breakpoint || 640) + "px)";
    const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
    const mobile = ref(mq ? mq.matches : false);
    if (mq) {
      const onChange = (ev) => { mobile.value = !!ev.matches; };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
      onUnmounted(() => {
        if (mq.removeEventListener) mq.removeEventListener("change", onChange);
        else if (mq.removeListener) mq.removeListener(onChange);
      });
    }
    return mobile;
  }

  if (typeof window !== "undefined") {
    window.__magicflowRpc = async (payload) => {
      return await sdk.request("/plugins/" + PLUGIN_ID + "/api/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload || {}),
      });
    };
    window.__magicflowToast = (message) => {
      try { sdk.ui.notify({ title: "魔流", detail: String(message || ""), tone: "error" }); } catch (e) {}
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
      const entries = await Promise.all(__MF_ASSET_NAMES__.map(async (n) => [n, await fetchAsset(n)]));
      for (const [n, v] of entries) out[n] = v;
      return out;
    })().catch((err) => { assetsPromise = null; throw err; });
    return assetsPromise;
  }

  async function getSrcdoc(mode) {
    if (srcdocCache[mode]) return srcdocCache[mode];
    const assets = await loadAssets();
    srcdocCache[mode] = __mfBuildSrcdoc(assets, mode);
    return srcdocCache[mode];
  }

  const MfFrame = defineComponent({
    name: "MagicFlowFrame",
    props: {
      mode: { type: String, default: "page" },
      height: { type: String, default: "100%" },
    },
    setup(props) {
      const box = ref(null);
      const loading = ref(true);
      const error = ref("");
      let frame = null;
      let disposed = false;
      const mount = () => {
        if (!box.value || disposed) return;
        frame = document.createElement("iframe");
        frame.setAttribute("title", "魔流");
        frame.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:transparent;";
        frame.setAttribute("allow", "clipboard-read; clipboard-write");
        frame.srcdoc = srcdocCache[props.mode] || "";
        box.value.appendChild(frame);
      };
      onMounted(async () => {
        try {
          await getSrcdoc(props.mode);
          if (disposed) return;
          loading.value = false;
          mount();
        } catch (err) {
          loading.value = false;
          error.value = String((err && err.message) || err || "加载失败");
        }
      });
      onUnmounted(() => {
        disposed = true;
        try {
          if (frame && frame.contentWindow && typeof frame.contentWindow.__mfCleanup === "function") {
            frame.contentWindow.__mfCleanup();
          }
        } catch (e) {}
        try { if (frame && frame.parentNode) frame.parentNode.removeChild(frame); } catch (e) {}
        frame = null;
      });
      return () => {
        const kids = [];
        if (loading.value) {
          kids.push(h("div", { style: { padding: "24px", opacity: 0.7, fontSize: "13px" } }, "魔流加载中…"));
        }
        if (error.value) {
          kids.push(h("div", { style: { padding: "24px", color: "rgb(var(--v-theme-error))", fontSize: "13px" } }, "魔流加载失败：" + error.value));
        }
        return h("div", {
          ref: box,
          style: { width: "100%", height: props.height, minHeight: "0", flex: "1 1 auto", display: "flex", overflow: "hidden", position: "relative" },
        }, kids);
      };
    },
  });

  const MfDashboard = defineComponent({
    name: "MagicFlowDashboard",
    setup() {
      return () => h("div", { style: { width: "100%", height: "230px", overflow: "hidden" } }, [
        h(MfFrame, { mode: "dashboard", height: "230px" }),
      ]);
    },
  });

  // 数据统计弹窗：与「Vue-PT监护室」一致，组件自行绘制大尺寸弹窗（最大宽度 1440、高度 88dvh、带标题与描述），
  // 内部铺满魔流工作台。
  const MfStatistics = defineComponent({
    name: "MagicFlowStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const ui = (sdk.ui && sdk.ui.components) || {};
      const tokens = (sdk.ui && sdk.ui.tokens) || {};
      const mobile = useMobile(640);
      const DialogCmp = ui.Dialog || resolveComponent("VDialog");
      const CardCmp = ui.Card || resolveComponent("VCard");
      const BtnCmp = ui.Button || resolveComponent("VBtn");
      const border = tokens.border || "rgba(128,128,128,0.28)";
      const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
      return () => {
        const isMobile = mobile.value;
        return h(DialogCmp, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1440,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(CardCmp, {
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              overflow: "hidden",
              border: "1px solid " + border, borderRadius: isMobile ? "14px" : "16px",
              background: tokens.surface || "transparent", color: tokens.text || "inherit", padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: isMobile ? "8px" : "12px", minHeight: isMobile ? "auto" : "56px",
                  padding: isMobile ? "10px 12px" : "12px 20px",
                  borderBottom: "1px solid " + border, boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: isMobile ? "15px" : "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text || "inherit" } }, "魔流"),
                  h("div", { style: { marginTop: "3px", fontSize: isMobile ? "11px" : "12px", color: tokens.mutedText || "inherit", opacity: 0.82, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "PT 自动选种与做种管理：魔力养护 + 刷流双模式"),
                ]),
                h(BtnCmp, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
              ]),
              h("div", {
                style: { flex: "1 1 auto", height: isMobile ? "calc(100dvh - 84px)" : "calc(88dvh - 60px)", minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", padding: 0, margin: 0 },
              }, [h(MfFrame, { mode: "page", height: "100%" })]),
            ],
          })],
        });
      };
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "dashboard.widget",
    key: "magicflow-dashboard",
    order: 46,
    component: MfDashboard,
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "magicflow-statistics",
    order: 46,
    component: MfStatistics,
  });
}
