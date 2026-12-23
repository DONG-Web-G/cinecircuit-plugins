// CineCircuit frontend extension for PT 站点保号状态 (ptdepilermp).
// Port of zyt0339/MoviePilot-Plugins PTDepilerMp detail page and dashboard.
// Uses the host Vuetify components (VCard / VTable / VChip / VBtn / VSelect / VList)
// so the page looks and behaves like the MoviePilot original.
// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.pts-dw,.pts-dw *{box-sizing:border-box}
.pts-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.pts-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.pts-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.pts-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.pts-dw-title{min-width:0;flex:0 1 auto}
.pts-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.pts-dw-spacer{flex:1 1 auto;min-width:2px}
.pts-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.pts-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.pts-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.pts-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.pts-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.pts-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.pts-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.pts-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.pts-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.pts-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.pts-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.pts-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.pts-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-shell{position:relative;min-width:0;overflow:hidden}
.pts-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.pts-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.pts-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.pts-dw-shell--active .pts-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.pts-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.pts-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.pts-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.pts-dw-row:last-child{border-bottom:0}
.pts-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.pts-dw-text--primary{color:rgb(var(--v-theme-primary))}
.pts-dw-text--success{color:rgb(var(--v-theme-success))}
.pts-dw-text--warning{color:rgb(var(--v-theme-warning))}
.pts-dw-text--error{color:rgb(var(--v-theme-error))}
.pts-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.pts-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.pts-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.pts-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.pts-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.pts-dw-row__sub{max-width:32%}}
@media(max-width:720px){.pts-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.pts-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("pts").join(prefix);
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
  const { defineComponent, h, ref, computed, onMounted, onUnmounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "ptdepilermp";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";
  const api = (action, options) => sdk.request(BASE + action, options);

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

  const CSS = `
.ptd-root{display:flex;flex-direction:column;gap:12px}
.ptd-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.ptd-card{cursor:pointer;border-radius:12px;user-select:none;transition:filter .2s ease,box-shadow .2s ease}
.ptd-card:hover{filter:brightness(1.12)}
.ptd-card.is-active{filter:brightness(1.18);box-shadow:0 8px 20px rgba(0,0,0,.22)}
.ptd-card .v-card-text{text-align:center;padding:14px 4px;font-size:1rem;font-weight:500;white-space:nowrap;line-height:1.4}
.ptd-card.is-active .v-card-text{font-weight:700}
.ptd-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.ptd-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ptd-sort{min-width:150px;max-width:170px}
.ptd-table{overflow-x:auto;border-radius:10px}
.ptd-table table{min-width:1240px;border-collapse:collapse}
.ptd-grid{display:grid;grid-template-columns:78px 68px 112px 112px minmax(195px,1.9fr) minmax(195px,1.9fr) minmax(220px,2.2fr) 150px;align-items:center;min-width:1240px}
.ptd-head .ptd-cell{padding:12px 8px;font-size:13px;font-weight:700;white-space:nowrap}
.ptd-cell{padding:10px 8px;font-size:13px;line-height:1.45;min-width:0;overflow-wrap:anywhere;word-break:break-word}
.ptd-center{text-align:center}
.ptd-nowrap{white-space:nowrap}
.ptd-wrap{overflow-wrap:anywhere}
.ptd-row-cells{min-height:44px}
.ptd-row:hover{background:rgba(var(--v-theme-on-surface),.05)}
.ptd-site-btn{justify-content:flex-start!important;min-width:0!important;padding:0 4px!important;text-transform:none!important;letter-spacing:0!important}
.ptd-site-link{color:inherit;text-decoration:underline;text-decoration-color:currentColor}
.ptd-chip-btn{cursor:pointer;transition:filter .15s ease}
.ptd-chip-btn:hover{filter:brightness(1.15)}
.ptd-detail{padding:8px 16px 14px;border-top:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.025)}
.ptd-cur{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:13px;font-weight:500;margin-bottom:4px;padding:4px 8px}
.ptd-cur .ok{color:rgb(var(--v-theme-success))}
.ptd-cur .bad{color:rgb(var(--v-theme-warning))}
.ptd-detail .v-list{padding:0;background:transparent}
.ptd-detail .v-list-item{padding:4px 8px;min-height:40px}
.ptd-detail .v-list-item-title{font-size:13px;line-height:1.45}
.ptd-detail .v-list-item-subtitle{font-size:12px;line-height:1.4;opacity:.85;overflow-wrap:anywhere;white-space:normal}
.ptd-empty{text-align:center;padding:26px;opacity:.7;font-size:13px}
.ptd-meta{font-size:12px;opacity:.65;text-align:right}
.ptd-fill{height:100%;min-height:0}
.ptd-fill .ptd-fixed{flex:0 0 auto;display:flex;flex-direction:column;gap:12px}
.ptd-fill .ptd-scroll{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:12px}
.ptd-fill .ptd-scroll > *{flex:0 0 auto}
.ptd-fill .ptd-scroll .ptd-table{overflow:visible}
.ptd-fill .ptd-scroll .v-table__wrapper{overflow:visible}
.ptd-fill .ptd-scroll thead th{position:sticky;top:0;z-index:2;background:rgb(var(--v-theme-surface))}
.ptd-fill .ptd-scroll{scrollbar-width:thin;scrollbar-color:rgba(var(--v-theme-on-surface),.38) transparent}
.ptd-fill .ptd-scroll::-webkit-scrollbar{width:9px;height:9px}
.ptd-fill .ptd-scroll::-webkit-scrollbar-track{background:rgba(var(--v-theme-on-surface),.06);border-radius:6px}
.ptd-fill .ptd-scroll::-webkit-scrollbar-thumb{background:rgba(var(--v-theme-on-surface),.38);border-radius:6px;border:2px solid transparent;background-clip:padding-box}
.ptd-fill .ptd-scroll::-webkit-scrollbar-thumb:hover{background:rgba(var(--v-theme-on-surface),.55);background-clip:padding-box}
@media(max-width:700px){.ptd-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.ptd-card .v-card-text{font-size:.85rem;padding:10px 2px}}
@media(max-width:640px){
  .ptd-root{gap:8px}
  .ptd-cards{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
  .ptd-card{border-radius:8px}
  .ptd-card .v-card-text{padding:8px 2px;font-size:11.5px;white-space:normal;line-height:1.25}
  .ptd-toolbar{gap:6px;align-items:stretch}
  .ptd-actions{width:100%;gap:6px}
  .ptd-actions .v-btn{flex:1 1 auto;min-width:0}
  .ptd-sort{width:100%;min-width:0;max-width:none}
  .ptd-table{overflow:visible;border-radius:0}
  .ptd-table table,.ptd-table tbody{display:block;width:100%;min-width:0}
  .ptd-table .v-table__wrapper{overflow:visible}
  .ptd-table thead{display:none}
  .ptd-row:hover{background:transparent}
  .ptd-table table{height:auto!important}
  .ptd-table tbody tr.ptd-row{display:block;height:auto!important;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08)}
  .ptd-table tbody td{padding:0!important;display:block;height:auto!important}
  .ptd-row-cells{display:flex!important;flex-wrap:wrap;gap:4px 8px;min-width:0!important;min-height:0;padding:10px 10px 8px;align-items:flex-start}
  .ptd-row-cells .ptd-cell{padding:0;min-width:0;font-size:12px;line-height:1.4;white-space:normal;overflow-wrap:anywhere;word-break:break-word}
  .ptd-row-cells .ptd-cell--site{flex:1 1 auto;font-size:14px;font-weight:700;white-space:nowrap}
  .ptd-row-cells .ptd-cell--status{flex:0 0 auto}
  .ptd-row-cells .ptd-cell--field{flex:1 1 100%;display:flex;gap:8px;align-items:flex-start}
  .ptd-row-cells .ptd-cell--field::before{content:attr(data-label);flex:0 0 92px;color:rgba(var(--v-theme-on-surface),.58);font-weight:400}
  .ptd-detail{padding:6px 10px 10px}
  .ptd-cur{font-size:12px;padding:2px 4px}
  .ptd-meta{text-align:left}
  .ptd-empty{padding:18px 10px}
}
`;

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("ptd-style")) return;
    const el = document.createElement("style");
    el.id = "ptd-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  const FILTERS = [
    { key: "all", label: "全部", color: "primary" },
    { key: "retained", label: "已保号", color: "success" },
    { key: "unretained", label: "未保号", color: "warning" },
    { key: "unknown", label: "无法判断", color: "grey" },
  ];
  const SORTS = [
    { title: "保号状态", value: "retention" },
    { title: "入站时间", value: "join_at" },
    { title: "上传量", value: "upload" },
    { title: "分享率", value: "ratio" },
  ];
  const HEADERS = ["站点", "状态", "当前等级", "保号等级", "上传/下载/分享率", "保号上传/下载/分享率", "总结", "数据时间"];
  const WRAP_COLUMNS = { 2: true, 3: true, 4: true, 5: true, 6: true, 7: true };

  function sortRows(rows, sort) {
    const copy = rows.slice();
    const num = (v) => {
      const n = typeof v === "number" ? v : parseFloat(v);
      return Number.isFinite(n) ? n : null;
    };
    const joinKey = (row) => {
      const t = Date.parse(row.join_at || "");
      return Number.isFinite(t) ? t : Infinity;
    };
    if (sort === "join_at") return copy.sort((a, b) => joinKey(a) - joinKey(b));
    if (sort === "upload" || sort === "ratio") {
      return copy.sort((a, b) => {
        const va = num(a[sort]), vb = num(b[sort]);
        if (va === null && vb === null) return joinKey(a) - joinKey(b);
        if (va === null) return 1;
        if (vb === null) return -1;
        if (vb !== va) return vb - va;
        return joinKey(a) - joinKey(b);
      });
    }
    return copy.sort((a, b) => {
      const ra = a.status === "retained" ? 0 : 1;
      const rb = b.status === "retained" ? 0 : 1;
      return ra !== rb ? ra - rb : joinKey(a) - joinKey(b);
    });
  }

  const PtdView = defineComponent({
    name: "PtdView",
    props: { compact: { type: Boolean, default: false }, scrollBody: { type: Boolean, default: false } },
    setup(props) {
      ensureStyle();
      const mobile = useMobile(640);
      const RC = (name) => resolveComponent(name);
      const loading = ref(true);
      const error = ref("");
      const rows = ref([]);
      const summary = ref({ all: 0, retained: 0, unretained: 0, unknown: 0, stale: 0 });
      const generatedAt = ref("");
      const activeFilter = ref("all");
      const activeSort = ref("retention");
      const expanded = ref({});

      async function load() {
        loading.value = true;
        error.value = "";
        try {
          const res = await api("page", { method: "GET" });
          const data = (res && res.data) || {};
          rows.value = Array.isArray(data.rows) ? data.rows : [];
          summary.value = data.summary || summary.value;
          generatedAt.value = data.generated_at || "";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载失败");
        } finally {
          loading.value = false;
        }
      }

      async function refresh() {
        loading.value = true;
        try {
          const res = await api("refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          const data = (res && res.data) || {};
          rows.value = Array.isArray(data.rows) ? data.rows : [];
          summary.value = data.summary || summary.value;
          generatedAt.value = data.generated_at || "";
          error.value = "";
        } catch (e) {
          error.value = String((e && e.message) || e || "刷新失败");
        } finally {
          loading.value = false;
        }
      }

      const counts = computed(() => {
        const s = summary.value || {};
        return {
          all: Number(s.all || 0),
          retained: Number(s.retained || 0),
          unretained: Number(s.unretained || 0),
          unknown: Number(s.unknown || 0),
          stale: Number(s.stale || 0),
        };
      });

      const filteredRows = computed(() => {
        const f = activeFilter.value;
        const list = rows.value.filter((row) => {
          if (f === "all") return true;
          if (f === "retained") return row.status === "retained" && !row.stale;
          if (f === "unretained") return row.status === "unretained" && !row.stale;
          return row.status === "unknown" || row.stale;
        });
        return sortRows(list, activeSort.value);
      });

      function toggle(row) {
        const key = row.site_name;
        expanded.value = { ...expanded.value, [key]: !expanded.value[key] };
      }
      function openGroup(kind) {
        const list = rows.value.filter((r) => r.site_url && (kind === "all" || r.status !== "retained"));
        list.forEach((r) => window.open(r.site_url, "_blank", "noopener,noreferrer"));
      }
      function statusLabel(row) {
        if (row.stale) return "数据陈旧";
        if (row.status === "retained") return "已保号";
        if (row.status === "unretained") return "未保号";
        return "无法判断";
      }
      function statusColor(row) {
        if (row.stale) return "grey";
        if (row.status === "retained") return "success";
        if (row.status === "unretained") return "warning";
        return "grey";
      }

      function siteCell(row) {
        const name = row.site_name || "";
        if (!row.site_url) return h("span", null, name);
        if (row.status === "retained") {
          return h("a", {
            class: "ptd-site-link", href: row.site_url, target: "_blank", rel: "noopener noreferrer",
          }, name);
        }
        return h(RC("VBtn"), {
          variant: "text", density: "compact", size: "small",
          color: row.status === "unretained" ? "warning" : "grey",
          class: "ptd-site-btn", href: row.site_url, target: "_blank", rel: "noopener noreferrer",
        }, { default: () => [h("u", { style: { textDecorationColor: "currentColor" } }, name)] });
      }

      function cell(row, index) {
        const label = HEADERS[index] || "";
        if (index === 0) return h("div", { class: "ptd-cell ptd-nowrap ptd-cell--site", "data-label": label }, [siteCell(row)]);
        if (index === 1) {
          return h("div", { class: "ptd-cell ptd-center ptd-cell--status", "data-label": label }, [
            h(RC("VChip"), {
              color: statusColor(row), variant: "tonal", size: "small", class: "ptd-chip-btn",
              title: "展开或收起完整等级规则",
              onClick: () => toggle(row),
            }, { default: () => [statusLabel(row)] }),
          ]);
        }
        const value = [row.current_level, row.retained_level, row.current_data, row.retained_data, row.summary, row.update_text][index - 2];
        return h("div", { class: "ptd-cell ptd-cell--field " + (WRAP_COLUMNS[index] ? "ptd-wrap" : "ptd-nowrap"), "data-label": label }, value === undefined || value === null ? "" : String(value));
      }

      function renderDetail(row) {
        const fields = (row.current_fields || []).map((f, idx) =>
          h("span", { class: f.met === true ? "ok" : f.met === false ? "bad" : "", key: "f" + idx }, [
            String(f.label || "") + " " + String(f.value === undefined || f.value === null ? "-" : f.value) + (idx < (row.current_fields || []).length - 1 ? "；" : ""),
          ])
        );
        const levels = (row.levels || []).map((lv, idx) => {
          const color = lv.is_retention ? "success" : lv.reached ? "info" : undefined;
          return h(RC("VListItem"), {
            key: "l" + idx,
            title: lv.name,
            subtitle: lv.requirement || "",
            prependIcon: lv.reached ? "mdi-check-circle-outline" : "mdi-circle-outline",
            baseColor: color,
          });
        });
        return h("div", { class: "ptd-detail" }, [
          h("div", { class: "ptd-cur" }, [h("span", null, "当前：")].concat(fields)),
          h(RC("VList"), { density: "compact" }, { default: () => levels }),
        ]);
      }

      function renderCard(f) {
        const selected = activeFilter.value === f.key;
        return h(RC("VCard"), {
          key: f.key,
          variant: "tonal", color: f.color, hover: true,
          elevation: selected ? 8 : 0,
          "aria-pressed": selected,
          class: "ptd-card" + (selected ? " is-active" : ""),
          onClick: () => { activeFilter.value = f.key; },
        }, {
          default: () => [h(RC("VCardText"), null, {
            default: () => [(selected && !mobile.value ? "✓ 当前 · " : "") + f.label + " " + (counts.value[f.key] || 0)],
          })],
        });
      }

      onMounted(() => load());

      const renderTable = () => loading.value && !rows.value.length
          ? h("div", { class: "ptd-empty" }, "正在计算保号状态…")
          : h(RC("VTable"), { hover: true, density: "compact", class: "ptd-table" }, {
              default: () => [
                h("thead", null, [
                  h("tr", null, [
                    h("th", { colspan: 8, class: "pa-0" }, [
                      h("div", { class: "ptd-grid ptd-head" }, HEADERS.map((name, i) =>
                        h("div", { class: "ptd-cell" + (i === 1 ? " ptd-center" : ""), key: i }, name)
                      )),
                    ]),
                  ]),
                ]),
                h("tbody", null, filteredRows.value.length
                  ? filteredRows.value.map((row) => {
                      const isOpen = !!expanded.value[row.site_name];
                      return h("tr", { class: "ptd-row", key: row.site_name }, [
                        h("td", { colspan: 8, class: "pa-0" }, [
                          h("div", { class: "ptd-grid ptd-row-cells" }, HEADERS.map((_, i) => cell(row, i))),
                          isOpen ? renderDetail(row) : null,
                        ]),
                      ]);
                    })
                  : [
                      h("tr", { key: "__empty" }, [
                        h("td", { colspan: 8, class: "ptd-empty" }, "当前筛选没有站点"),
                      ]),
                    ]),
              ],
            });

      if (props.scrollBody) {
        return () => h("div", { class: "ptd-root ptd-fill" }, [
          h("div", { class: "ptd-fixed" }, [
            h("div", { class: "ptd-cards" }, FILTERS.map(renderCard)),
            h("div", { class: "ptd-toolbar" }, [
              h("div", { class: "ptd-actions" }, [
                h(RC("VBtn"), {
                  size: "small", variant: "tonal", color: "warning", rounded: "lg", prependIcon: "mdi-open-in-new",
                  onClick: () => openGroup("unretained"),
                }, { default: () => ["打开未保号站点(" + rows.value.filter((r) => r.site_url && r.status !== "retained").length + ")"] }),
                h(RC("VBtn"), {
                  size: "small", variant: "tonal", rounded: "lg", prependIcon: "mdi-open-in-new",
                  onClick: () => openGroup("all"),
                }, { default: () => ["打开所有站点(" + rows.value.filter((r) => r.site_url).length + ")"] }),
                h(RC("VBtn"), {
                  size: "small", variant: "flat", color: "primary", rounded: "lg", prependIcon: "mdi-refresh",
                  loading: loading.value, onClick: refresh,
                }, { default: () => ["重新计算"] }),
              ]),
              h("div", { class: "ptd-actions" }, [
                h(RC("VSelect"), {
                  class: "ptd-sort",
                  modelValue: activeSort.value,
                  "onUpdate:modelValue": (v) => { activeSort.value = v || "retention"; },
                  items: SORTS, itemTitle: "title", itemValue: "value",
                  variant: "outlined", density: "compact", hideDetails: "auto",
                  prependInnerIcon: "mdi-sort-variant",
                }),
              ]),
            ]),
            error.value
              ? h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact" }, { default: () => [error.value] })
              : null,
          ]),
          h("div", { class: "ptd-scroll" }, [
            renderTable(),
            h("div", { class: "ptd-meta" }, "计算时间：" + (generatedAt.value || "-") + " · 共 " + rows.value.length + " 个站点"),
          ]),
        ]);
      }

      return () => h("div", { class: "ptd-root" }, [
        h("div", { class: "ptd-cards" }, FILTERS.map(renderCard)),
        h("div", { class: "ptd-toolbar" }, [
          h("div", { class: "ptd-actions" }, [
            h(RC("VBtn"), {
              size: "small", variant: "tonal", color: "warning", rounded: "lg", prependIcon: "mdi-open-in-new",
              onClick: () => openGroup("unretained"),
            }, { default: () => ["打开未保号站点(" + rows.value.filter((r) => r.site_url && r.status !== "retained").length + ")"] }),
            h(RC("VBtn"), {
              size: "small", variant: "tonal", rounded: "lg", prependIcon: "mdi-open-in-new",
              onClick: () => openGroup("all"),
            }, { default: () => ["打开所有站点(" + rows.value.filter((r) => r.site_url).length + ")"] }),
            h(RC("VBtn"), {
              size: "small", variant: "flat", color: "primary", rounded: "lg", prependIcon: "mdi-refresh",
              loading: loading.value, onClick: refresh,
            }, { default: () => ["重新计算"] }),
          ]),
          h("div", { class: "ptd-actions" }, [
            h(RC("VSelect"), {
              class: "ptd-sort",
              modelValue: activeSort.value,
              "onUpdate:modelValue": (v) => { activeSort.value = v || "retention"; },
              items: SORTS, itemTitle: "title", itemValue: "value",
              variant: "outlined", density: "compact", hideDetails: "auto",
              prependInnerIcon: "mdi-sort-variant",
            }),
          ]),
        ]),
        error.value
          ? h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact" }, { default: () => [error.value] })
          : null,
        renderTable(),
        h("div", { class: "ptd-meta" }, "计算时间：" + (generatedAt.value || "-") + " · 共 " + rows.value.length + " 个站点"),
      ]);
    },
  });

  const PtdPanel = defineComponent({
    name: "PtdPanel",
    props: { context: { type: Object, required: false } },
    setup() {
      return () => h("div", { style: { padding: "4px 2px" } }, [h(PtdView, { compact: true })]);
    },
  });

  // 数据统计弹窗：点插件卡片「查看数据统计」时展示完整保号状态表格（原插件页面内容）。
  // 宿主用 plugin.statistics slot 提供 context.close()，这里用 VDialog 承载。
  // 数据统计弹窗（单屏 v2）：顶部筛选 + 指标条 + 操作条；左侧状态/操作概览，右侧站点保号状态表（内部滚动）。
  const PTD_STATS_CSS = `.pts-root{display:flex;flex-direction:column;gap:10px;min-height:0;height:100%;flex:1 1 auto;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.pts-root *,.pts-root *::before,.pts-root *::after{box-sizing:border-box}
.pts-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.pts-grow{flex:1 1 auto;min-height:0}
.pts-head{display:flex;align-items:center;gap:8px;padding:9px 12px 0;flex:0 0 auto}
.pts-head__icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.pts-head__title{font-size:13px;font-weight:700;white-space:nowrap}
.pts-body{padding:8px 12px 10px;min-height:0}
.pts-spacer{flex:1 1 auto;min-width:0}
.pts-top{position:relative;flex:0 0 auto;padding:10px 14px;border-radius:12px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.pts-top__row{display:flex;align-items:center;gap:10px;min-width:0}
.pts-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.pts-who{min-width:0;flex:1 1 auto}
.pts-who__name{font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.6);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.pts-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;font-weight:600;white-space:nowrap;max-width:100%}
.pts-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.pts-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.pts-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.pts-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.pts-chip--info{background:rgba(var(--v-theme-info),.13);color:rgb(var(--v-theme-info))}
.pts-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.62)}
.pts-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.62)}
.pts-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-top:10px}
.pts-fact{min-width:0;padding:6px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.10);display:flex;flex-direction:column;gap:1px}
.pts-fact__label{display:flex;align-items:center;gap:4px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-fact__value{font-size:16px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-bar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:9px}
.pts-bar__meta{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:11px;color:rgba(var(--v-theme-on-surface),.42)}
.pts-bar__meta b{font-weight:600;color:rgba(var(--v-theme-on-surface),.62)}
.pts-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,.72fr) minmax(0,1.28fr);gap:10px;align-items:stretch}
.pts-grid>*{min-width:0;min-height:0}
.pts-col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.pts-kv{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.pts-kv__item{min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);display:flex;flex-direction:column;gap:1px}
.pts-kv__label{font-size:10px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-kv__value{font-size:12px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}
.pts-kv__sub{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-filters{display:flex;flex-wrap:wrap;gap:5px}
.pts-fbtn{border:1px solid rgba(var(--v-theme-on-surface),.10);background:transparent;color:rgba(var(--v-theme-on-surface),.62);border-radius:999px;padding:2px 10px;font-size:11px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.pts-fbtn:hover{color:rgb(var(--v-theme-on-surface));border-color:rgba(var(--v-theme-on-surface),.18)}
.pts-fbtn--active{background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));border-color:rgba(var(--v-theme-primary),.35)}
.pts-fbtn--success.pts-fbtn--active{background:rgba(var(--v-theme-success),.14);color:rgb(var(--v-theme-success));border-color:rgba(var(--v-theme-success),.35)}
.pts-fbtn--warning.pts-fbtn--active{background:rgba(var(--v-theme-warning),.16);color:rgb(var(--v-theme-warning));border-color:rgba(var(--v-theme-warning),.35)}
.pts-fbtn__count{font-size:10px;font-weight:700;opacity:.75}
.pts-tablewrap{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-width:none;border-top:1px solid rgba(var(--v-theme-on-surface),.10);padding-right:12px}
.pts-tablewrap::-webkit-scrollbar{width:0;height:0;display:none}
.pts-scrollshell{position:relative;flex:1 1 auto;min-height:0;max-width:100%;display:flex;flex-direction:column;overflow:hidden}
.pts-scrollshell>.pts-tablewrap{flex:1 1 auto;min-height:0}
.pts-thumbtrack{position:absolute;top:2px;right:2px;bottom:2px;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:3;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.pts-scrollshell--active .pts-thumbtrack{opacity:1;visibility:visible;transition:opacity .12s ease}
.pts-thumb{position:absolute;left:0;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.42);pointer-events:auto;cursor:grab;min-height:16px}
.pts-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.pts-table{width:100%;border-collapse:collapse;font-size:12px}
.pts-table th{text-align:left;font-weight:600;font-size:11px;color:rgba(var(--v-theme-on-surface),.62);padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.10);white-space:nowrap;position:sticky;top:0;z-index:1;background:rgb(var(--v-theme-surface))}
.pts-table td{padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);vertical-align:middle}
.pts-table tbody tr:hover{background:rgba(var(--v-theme-on-surface),.035)}
.pts-table tbody tr:last-child td{border-bottom:0}
.pts-site{display:flex;align-items:center;gap:6px;min-width:0}
.pts-site a{color:rgb(var(--v-theme-on-surface));font-weight:700;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pts-site a:hover{color:rgb(var(--v-theme-primary));text-decoration:underline}
.pts-site__name{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.pts-lvl{color:rgb(var(--v-theme-on-surface));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.pts-sum{color:rgba(var(--v-theme-on-surface),.62);line-height:1.4;overflow-wrap:anywhere}
.pts-time{white-space:nowrap;color:rgba(var(--v-theme-on-surface),.62);font-size:11px}
.pts-data{color:rgba(var(--v-theme-on-surface),.62);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.pts-detail{position:sticky;bottom:0;z-index:2;background:rgb(var(--v-theme-surface));border-top:1px solid rgba(var(--v-theme-on-surface),.14);padding:8px 12px;box-shadow:0 -8px 20px rgba(0,0,0,.06)}
.pts-detail__head{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.pts-detail__name{font-size:12px;font-weight:700}
.pts-detail__close{margin-left:auto;cursor:pointer;border:0;background:transparent;color:rgba(var(--v-theme-on-surface),.6);font-size:11px;padding:2px 6px;border-radius:6px}
.pts-detail__close:hover{background:rgba(var(--v-theme-on-surface),.07);color:rgb(var(--v-theme-on-surface))}
.pts-detail__fields{display:flex;flex-wrap:wrap;gap:3px 10px;font-size:11px;line-height:1.4;margin-bottom:4px}
.pts-detail__fields .ok{color:rgb(var(--v-theme-success))}
.pts-detail__fields .bad{color:rgb(var(--v-theme-warning))}
.pts-detail__levels{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:3px 10px;max-height:92px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}
.pts-lv{display:flex;align-items:flex-start;gap:5px;font-size:11px;line-height:1.35;min-width:0}
.pts-lv__name{font-weight:600;white-space:nowrap}
.pts-lv__req{color:rgba(var(--v-theme-on-surface),.55);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.pts-lv--ret .pts-lv__name{color:rgb(var(--v-theme-success))}
.pts-empty{padding:20px 12px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px}
.pts-loading{padding:38px 16px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:13px}
.pts-hide-sm{display:inline}
@media (max-width:980px){
.pts-root{height:auto!important;flex:0 0 auto}
.pts-grid{grid-template-columns:minmax(0,1fr);flex:0 0 auto}
.pts-grow{flex:0 0 auto}
.pts-tablewrap{max-height:360px}
}
@media (max-width:640px){
.pts-root{gap:8px}
.pts-top{padding:9px 11px}
.pts-who__name{font-size:14px}
.pts-ico{width:34px;height:34px}
.pts-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.pts-fact{padding:5px 8px}
.pts-fact__value{font-size:14px}
.pts-table th,.pts-table td{padding:5px 8px}
.pts-hide-sm{display:none}
}`;

  function ensurePtdStatsCss() {
    if (typeof document === "undefined") return;
    let el = document.getElementById("pts-stats-style");
    if (!el) { el = document.createElement("style"); el.id = "pts-stats-style"; document.head.appendChild(el); }
    el.textContent = PTD_STATS_CSS;
  }

  const PtdStatistics = defineComponent({
    name: "PtdStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      ensurePtdStatsCss();
      const VIcon = resolveComponent("VIcon");
      const UI = sdk.ui.components || {};
      const mobile = useMobile(640);
      const loading = ref(true);
      const refreshing = ref(false);
      const error = ref("");
      const rows = ref([]);
      const summary = ref({ all: 0, retained: 0, unretained: 0, unknown: 0, stale: 0 });
      const generatedAt = ref("");
      const ruleCount = ref(0);
      const activeFilter = ref("all");
      const activeSort = ref("retention");
      const expandedSite = ref("");
      const tableScroll = ref(null);
      const tableThumb = ref(0);
      const tableThumbH = ref(100);

      function updateTableThumb(el) {
        if (!el) return;
        const visible = el.clientHeight;
        const total = el.scrollHeight;
        if (total <= visible + 1) { tableThumb.value = 0; tableThumbH.value = 100; return; }
        const ratio = visible / total;
        tableThumbH.value = Math.max(18, Math.min(100, ratio * 100));
        const maxScroll = total - visible;
        const travel = 100 - tableThumbH.value;
        tableThumb.value = maxScroll > 0 ? (el.scrollTop / maxScroll) * travel : 0;
      }
      let tableThumbTimer = null;
      function showTableThumb() {
        const shell = tableScroll.value && typeof tableScroll.value.closest === "function"
          ? tableScroll.value.closest(".pts-scrollshell") : null;
        if (!shell || !shell.classList) return;
        shell.classList.add("pts-scrollshell--active");
        if (tableThumbTimer) clearTimeout(tableThumbTimer);
        tableThumbTimer = setTimeout(() => {
          shell.classList.remove("pts-scrollshell--active");
          tableThumbTimer = null;
        }, 900);
      }
      function onTableScroll(ev) {
        const t = ev && (ev.currentTarget || ev.target);
        updateTableThumb((t && typeof t.scrollTop === "number") ? t : tableScroll.value);
        showTableThumb();
      }
      function tableThumbDrag(ev) {
        const el = tableScroll.value;
        const track = ev && ev.currentTarget && ev.currentTarget.parentElement;
        if (!el || !track) return;
        ev.preventDefault();
        showTableThumb();
        const rect = track.getBoundingClientRect();
        if (!rect.height) return;
        const startY = (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY) || 0;
        const startTop = tableThumb.value || 0;
        const move = (e2) => {
          const y = (e2.touches && e2.touches[0] ? e2.touches[0].clientY : e2.clientY) || 0;
          const deltaPct = ((y - startY) / rect.height) * 100;
          const maxTop = Math.max(0, 100 - (tableThumbH.value || 10));
          const next = Math.max(0, Math.min(maxTop, startTop + deltaPct));
          const maxScroll = el.scrollHeight - el.clientHeight;
          el.scrollTop = maxScroll > 0 ? (next / maxTop) * maxScroll : 0;
          updateTableThumb(el);
          showTableThumb();
        };
        const end = () => {
          showTableThumb();
          if (typeof window !== "undefined") {
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", end);
            window.removeEventListener("touchmove", move);
            window.removeEventListener("touchend", end);
          }
        };
        if (typeof window !== "undefined") {
          window.addEventListener("mousemove", move);
          window.addEventListener("mouseup", end);
          window.addEventListener("touchmove", move, { passive: false });
          window.addEventListener("touchend", end);
        }
      }
      function tableThumbStyle() {
        return { top: tableThumb.value + "%", height: tableThumbH.value + "%" };
      }
      function refreshTableThumb() {
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => updateTableThumb(tableScroll.value));
        else updateTableThumb(tableScroll.value);
      }

      async function load() {
        loading.value = true;
        error.value = "";
        try {
          const res = await api("page", { method: "GET" });
          const data = (res && res.data) || {};
          rows.value = Array.isArray(data.rows) ? data.rows : [];
          summary.value = data.summary || summary.value;
          generatedAt.value = data.generated_at || "";
          ruleCount.value = Number(data.rule_count || 0);
        } catch (e) {
          error.value = String((e && e.message) || e || "加载失败");
        } finally {
          loading.value = false;
        }
      }

      async function refresh() {
        if (refreshing.value) return;
        refreshing.value = true;
        error.value = "";
        try {
          const res = await api("refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          const data = (res && res.data) || {};
          if (Array.isArray(data.rows)) rows.value = data.rows;
          if (data.summary) summary.value = data.summary;
          if (data.generated_at) generatedAt.value = data.generated_at;
        } catch (e) {
          error.value = String((e && e.message) || e || "刷新失败");
        } finally {
          refreshing.value = false;
        }
      }

      const counts = computed(() => {
        const s = summary.value || {};
        return { all: Number(s.all || 0), retained: Number(s.retained || 0), unretained: Number(s.unretained || 0), unknown: Number(s.unknown || 0), stale: Number(s.stale || 0) };
      });

      const filteredRows = computed(() => {
        const f = activeFilter.value;
        const list = rows.value.filter((row) => {
          if (f === "all") return true;
          if (f === "retained") return row.status === "retained" && !row.stale;
          if (f === "unretained") return row.status === "unretained" && !row.stale;
          return row.status === "unknown" || row.stale;
        });
        return sortRows(list, activeSort.value);
      });

      function statusLabel(row) {
        if (row.stale) return "数据陈旧";
        if (row.status === "retained") return "已保号";
        if (row.status === "unretained") return "未保号";
        return "无法判断";
      }
      function statusColor(row) {
        if (row.stale) return "grey";
        if (row.status === "retained") return "success";
        if (row.status === "unretained") return "warning";
        return "grey";
      }
      function statusTone(row) {
        if (row.stale) return "default";
        if (row.status === "retained") return "success";
        if (row.status === "unretained") return "warning";
        return "default";
      }
      function fmtTime(text) {
        const s = String(text || "");
        if (!s) return "—";
        return s.length >= 16 ? s.slice(5, 16) : s;
      }
      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 15, style: style || null });
      }
      function chip(text, tone) {
        return h("span", { class: "pts-chip pts-chip--" + (tone || "default") }, text);
      }

      function openGroup(kind) {
        const list = rows.value.filter((r) => r.site_url && (kind === "all" || r.status !== "retained"));
        list.forEach((r) => { try { window.open(r.site_url, "_blank", "noopener,noreferrer"); } catch (e) {} });
      }
      function selectFilter(key) {
        activeFilter.value = key;
      }
      function toggleSite(row) {
        const key = row.site_name;
        expandedSite.value = expandedSite.value === key ? "" : key;
      }
      function fact(iconName, label, value, hint, color) {
        return h("div", { class: "pts-fact", title: hint || null }, [
          h("div", { class: "pts-fact__label" }, [icon(iconName, 12, { color: color || "rgb(var(--v-theme-primary))" }), h("span", null, label)]),
          h("div", { class: "pts-fact__value" }, value),
          hint ? h("div", { class: "pts-fact__hint" }, hint) : null,
        ]);
      }

      function kv(label, value, sub) {
        return h("div", { class: "pts-kv__item", title: sub || null }, [
          h("div", { class: "pts-kv__label" }, label),
          h("div", { class: "pts-kv__value" }, value),
          sub ? h("div", { class: "pts-kv__sub" }, sub) : null,
        ]);
      }

      function renderTop() {
        const c = counts.value;
        const isMobile = mobile.value;
        const busy = refreshing.value || (loading.value && !rows.value.length);
        return h("div", { class: "pts-top" }, [
          h("div", { class: "pts-top__row" }, [
            h("div", { class: "pts-ico" }, [icon("mdi-shield-check-outline", 20)]),
            h("div", { class: "pts-who" }, [
              h("div", { class: "pts-who__name" }, "PT 站点保号状态"),
              h("div", { class: "pts-who__sub" }, "共 " + c.all + " 个站点 · 已保号 " + c.retained + " · 未保号 " + c.unretained + " · 计算时间 " + fmtTime(generatedAt.value)),
              h("div", { class: "pts-chips" }, [
                chip("已保号 " + c.retained, "success"),
                chip("未保号 " + c.unretained, "warning"),
                c.unknown ? chip("无法判断 " + c.unknown, "default") : null,
                c.stale ? chip("数据陈旧 " + c.stale, "info") : null,
              ].filter(Boolean)),
            ]),
            h("span", { class: "pts-chip pts-chip--outline", style: { flexShrink: "0" } }, "规则库 " + ruleCount.value + " 站"),
          ]),
          h("div", { class: "pts-strip" }, [
            fact("mdi-account-group-outline", "全部站点", String(c.all), "已启用站点", "rgb(var(--v-theme-primary))"),
            fact("mdi-check-decagram-outline", "已保号", String(c.retained), "已满足保号条件", "rgb(var(--v-theme-success))"),
            fact("mdi-alert-outline", "未保号", String(c.unretained), "仍需努力", "rgb(var(--v-theme-warning))"),
            fact("mdi-help-circle-outline", "无法判断", String(c.unknown), c.stale ? "含陈旧数据" : "无陈旧数据", "rgb(var(--v-theme-info))"),
            fact("mdi-percent", "保号率", c.all ? Math.round((c.retained / c.all) * 100) + "%" : "—", c.retained + " / " + c.all, "rgb(var(--v-theme-success))"),
          ]),
          h("div", { class: "pts-bar" }, [
            h(UI.Button || "button", {
              size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-refresh",
              loading: busy, disabled: busy, onClick: refresh,
            }, () => (busy ? "计算中…" : "重新计算")),
            h(UI.Button || "button", {
              size: "small", variant: "outlined", prependIcon: "mdi-open-in-new",
              disabled: !rows.value.filter((r) => r.site_url && r.status !== "retained").length,
              onClick: () => openGroup("unretained"),
            }, () => "打开未保号站点(" + rows.value.filter((r) => r.site_url && r.status !== "retained").length + ")"),
            h(UI.Button || "button", {
              size: "small", variant: "text", prependIcon: "mdi-open-in-new",
              disabled: !rows.value.filter((r) => r.site_url).length,
              onClick: () => openGroup("all"),
            }, () => "打开所有站点(" + rows.value.filter((r) => r.site_url).length + ")"),
            h("div", { class: "pts-bar__meta" }, [
              h("span", null, "排序 ", h("b", null, (SORTS.find((s) => s.value === activeSort.value) || {}).title || "保号状态")),
              h("span", null, "筛选 ", h("b", null, "当前 " + filteredRows.value.length + " 个")),
            ]),
          ]),
        ]);
      }

      function renderSummaryCard() {
        const c = counts.value;
        const filterList = [
          { key: "all", label: "全部", tone: "primary", value: c.all },
          { key: "retained", label: "已保号", tone: "success", value: c.retained },
          { key: "unretained", label: "未保号", tone: "warning", value: c.unretained },
          { key: "unknown", label: "无法判断", tone: "default", value: c.unknown },
        ];
        return h("div", { class: "pts-card" }, [
          h("div", { class: "pts-head" }, [
            h("span", { class: "pts-head__icon" }, [icon("mdi-filter-variant", 14)]),
            h("span", { class: "pts-head__title" }, "筛选与排序"),
          ]),
          h("div", { class: "pts-body" }, [
            h("div", { class: "pts-filters" }, filterList.map((f) => h("button", {
              key: f.key, type: "button",
              class: "pts-fbtn pts-fbtn--" + f.tone + (activeFilter.value === f.key ? " pts-fbtn--active" : ""),
              onClick: () => selectFilter(f.key),
            }, [h("span", null, f.label), h("span", { class: "pts-fbtn__count" }, String(f.value))]))),
            h("div", { style: { marginTop: "8px" } }, [
              h("div", { class: "pts-kv" }, [
                kv("排序方式", (SORTS.find((s) => s.value === activeSort.value) || {}).title || "保号状态", "切换下方按钮"),
                kv("当前筛选", filterList.find((f) => f.key === activeFilter.value)?.label || "全部", "命中 " + filteredRows.value.length + " 个站点"),
              ]),
            ]),
            h("div", { style: { marginTop: "8px", display: "grid", gap: "4px" } }, SORTS.map((s) => h("button", {
              key: s.value, type: "button",
              class: "pts-fbtn" + (activeSort.value === s.value ? " pts-fbtn--active" : ""),
              style: { justifyContent: "flex-start", width: "100%" },
              onClick: () => { activeSort.value = s.value; },
            }, [icon("mdi-sort-variant", 12), h("span", null, s.title)]))),
          ]),
        ]);
      }

      function renderTable() {
        const isMobile = mobile.value;
        const list = filteredRows.value;
        const openRow = expandedSite.value ? rows.value.find((r) => r.site_name === expandedSite.value) : null;
        const cols = isMobile ? ["站点", "状态", "总结"] : ["站点", "状态", "当前等级", "保号等级", "总结", "数据时间"];
        return h("div", { class: "pts-card pts-grow" }, [
          h("div", { class: "pts-head" }, [
            h("span", { class: "pts-head__icon" }, [icon("mdi-table-large", 14)]),
            h("span", { class: "pts-head__title" }, "站点保号状态"),
            h("div", { class: "pts-spacer" }),
            h("span", { class: "pts-chip pts-chip--outline" }, "显示 " + list.length + " / " + rows.value.length),
          ]),
          h("div", { class: "pts-body", style: { display: "flex", flexDirection: "column", minHeight: 0, flex: "1 1 auto", padding: "8px 0 0" } }, [
            list.length ? h("div", { class: "pts-scrollshell" }, [
              h("div", {
                class: "pts-tablewrap",
                ref: tableScroll,
                tabIndex: 0,
                onScroll: onTableScroll,
                onWheel: onTableScroll,
              }, [
              h("table", { class: "pts-table" }, [
                h("thead", null, [h("tr", null, cols.map((c) => h("th", null, c)))]),
                h("tbody", null, list.map((row) => {
                  const siteCell = h("span", { class: "pts-site__name" }, String(row.site_name || "-"));
                  return h("tr", { key: row.site_name }, [
                    h("td", null, [
                      row.site_url
                        ? h("div", { class: "pts-site" }, [
                            h("a", { href: row.site_url, target: "_blank", rel: "noopener noreferrer", title: row.site_url }, String(row.site_name || "-")),
                          ])
                        : siteCell,
                    ]),
                    h("td", null, [h("span", { class: "pts-chip pts-chip--" + statusTone(row), style: { cursor: "pointer" }, title: "点击查看完整等级规则", onClick: () => toggleSite(row) }, statusLabel(row))]),
                    isMobile ? null : h("td", null, [h("div", { class: "pts-lvl", title: String(row.current_level || "") }, String(row.current_level || "—"))]),
                    isMobile ? null : h("td", null, [h("div", { class: "pts-lvl", title: String(row.retained_level || "") }, String(row.retained_level || "—"))]),
                    h("td", null, [h("div", { class: "pts-sum" }, String(row.summary || "—"))]),
                    isMobile ? null : h("td", null, [h("div", { class: "pts-time" }, fmtTime(row.update_text))]),
                  ]);
                })),
              ]),
              ]),
              h("div", { class: "pts-thumbtrack" }, [
                h("div", { class: "pts-thumb", style: tableThumbStyle(), onMousedown: tableThumbDrag, onTouchstart: tableThumbDrag }),
              ]),
            ]) : h("div", { class: "pts-empty" }, [icon("mdi-shield-off-outline", 26), h("span", null, loading.value ? "正在计算保号状态…" : "当前筛选没有站点")]),
            openRow ? renderDetail(openRow) : null,
          ]),
        ]);
      }

      function renderDetail(row) {
        const fields = (row.current_fields || []).map((f, idx) => h("span", { class: f.met === true ? "ok" : f.met === false ? "bad" : "", key: "f" + idx },
          String(f.label || "") + " " + String(f.value === undefined || f.value === null ? "-" : f.value)));
        const levels = (row.levels || []).map((lv, idx) => h("div", { class: "pts-lv" + (lv.is_retention ? " pts-lv--ret" : ""), key: "l" + idx }, [
          icon(lv.reached ? "mdi-check-circle-outline" : "mdi-circle-outline", 12, { color: lv.reached ? "rgb(var(--v-theme-success))" : "rgba(var(--v-theme-on-surface),.45)", flexShrink: "0", marginTop: "2px" }),
          h("span", { class: "pts-lv__name" }, String(lv.name || "")),
          h("span", { class: "pts-lv__req" }, String(lv.requirement || "")),
        ]));
        return h("div", { class: "pts-detail" }, [
          h("div", { class: "pts-detail__head" }, [
            h("span", { class: "pts-detail__name" }, String(row.site_name || "-")),
            h("span", { class: "pts-chip pts-chip--" + statusTone(row) }, statusLabel(row)),
            h("button", { type: "button", class: "pts-detail__close", onClick: () => { expandedSite.value = ""; } }, "关闭 ✕"),
          ]),
          fields.length ? h("div", { class: "pts-detail__fields" }, [h("span", { style: { color: "rgba(var(--v-theme-on-surface),.62)" } }, "当前：")].concat(fields)) : null,
          levels.length ? h("div", { class: "pts-detail__levels" }, levels) : null,
        ]);
      }

      onMounted(() => {
        load();
        refreshTableThumb();
        if (typeof window !== "undefined") window.addEventListener("resize", refreshTableThumb);
      });
      if (typeof onUnmounted === "function") onUnmounted(() => {
        if (tableThumbTimer) clearTimeout(tableThumbTimer);
        if (typeof window !== "undefined") window.removeEventListener("resize", refreshTableThumb);
      });
      const watchFn = sdk.vue && sdk.vue.watch;
      if (typeof watchFn === "function") {
        try { watchFn([filteredRows, loading, expandedSite], () => refreshTableThumb(), { flush: "post" }); } catch (e) {}
      }

      return () => {
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const isMobile = mobile.value;
        const body = [];
        if (loading.value && !rows.value.length && !error.value) {
          body.push(h("div", { class: "pts-card pts-loading" }, "正在计算保号状态…"));
        } else {
          body.push(renderTop());
          if (error.value) body.push(h("div", { class: "pts-card", style: { padding: "8px 12px", fontSize: "12px", color: "rgb(var(--v-theme-error))", flexDirection: "row", alignItems: "center", gap: "6px" } }, [icon("mdi-alert-circle-outline", 14), error.value]));
          body.push(h("div", { class: "pts-grid" }, [
            h("div", { class: "pts-col" }, [renderSummaryCard()]),
            h("div", { class: "pts-col" }, [renderTable()]),
          ]));
        }
        const outer = (UI.Dialog || resolveComponent("VDialog"));
        return h(outer, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1120,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(UI.Card || resolveComponent("VCard"), {
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : "min(92dvh, 800px)",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "92dvh",
              overflow: "hidden",
              borderRadius: isMobile ? "14px" : "16px", padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: "12px", minHeight: "50px", padding: isMobile ? "10px 12px" : "10px 16px",
                  borderBottom: "1px solid rgba(var(--v-theme-on-surface),.10)", boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2 } }, "PT 站点保号状态 · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "11px", opacity: 0.62, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "展示 PT 站点当前等级、保号等级和保号缺口"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(UI.Button || "button", { icon: "mdi-refresh", variant: "text", size: "small", loading: refreshing.value, "aria-label": "刷新", onClick: refresh }),
                  h(UI.Button || "button", { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
                ]),
              ]),
              h("div", { style: { flex: "1 1 auto", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px" : "12px", display: "flex", flexDirection: "column" } }, body),
            ],
          })],
        });
      };
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "ptdepilermp-statistics",
    order: 37,
    component: PtdStatistics,
  });


  const __dwWidget = __dwCreateWidget(sdk, {
  id: "ptdepilermp", prefix: "pts", name: "PtsDashboardWidget", order: 26,
  title: "PT 站点保号状态", icon: "mdi-shield-check-outline",
  subtitle: (d) => "计算时间 " + (d.generated_at || "-"),
  fetch: () => sdk.request("/plugins/ptdepilermp/api/page"),
  chips: (d) => [
    { text: (d.summary && d.summary.stale) ? "过期 " + d.summary.stale : "数据最新", tone: (d.summary && d.summary.stale) ? "warning" : "success" },
  ],
  metrics: (d) => {
    const s = d.summary || {};
    return [
      { label: "站点总数", value: s.all || 0 },
      { label: "已保号", value: s.retained || 0, tone: "success" },
      { label: "未保号", value: s.unretained || 0, tone: s.unretained ? "warning" : "default" },
      { label: "保号规则", value: d.rule_count || 0, hint: d.rule_errors ? "错误 " + d.rule_errors : "" },
    ];
  },
  rows: (d) => (Array.isArray(d.rows) ? d.rows : []).slice(0, 6).map((x) => ({
    primary: x.site_name || "-", secondary: x.current_level || "",
    value: x.status === "retained" ? "已保号" : (x.status === "unretained" ? "未保号" : "无法判断"),
    tone: x.status === "retained" ? "success" : (x.status === "unretained" ? "warning" : "muted"),
  })),
  footer: (d) => "共 " + (Array.isArray(d.rows) ? d.rows.length : 0) + " 个站点 · " + (d.generated_at || "-"),
});
  const __dwOn = __dwConfigGate(sdk, "ptdepilermp");
  sdk.registerContribution({
    pluginId: "ptdepilermp",
    slot: "dashboard.widget",
    key: "ptdepilermp-dashboard",
    order: 26,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
