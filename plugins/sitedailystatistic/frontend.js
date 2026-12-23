// CineCircuit frontend extension for 站点每日数据统计 (sitedailystatistic).
// Port of xiangt920/MoviePilot-Plugins sitedailystatistic v4.0 page:
// summary cards, today's upload/download share charts and site data table.
// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.sds-dw,.sds-dw *{box-sizing:border-box}
.sds-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.sds-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.sds-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.sds-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.sds-dw-title{min-width:0;flex:0 1 auto}
.sds-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.sds-dw-spacer{flex:1 1 auto;min-width:2px}
.sds-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.sds-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.sds-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.sds-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.sds-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.sds-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.sds-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.sds-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.sds-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.sds-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.sds-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.sds-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.sds-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-shell{position:relative;min-width:0;overflow:hidden}
.sds-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.sds-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.sds-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.sds-dw-shell--active .sds-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.sds-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.sds-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.sds-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.sds-dw-row:last-child{border-bottom:0}
.sds-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.sds-dw-text--primary{color:rgb(var(--v-theme-primary))}
.sds-dw-text--success{color:rgb(var(--v-theme-success))}
.sds-dw-text--warning{color:rgb(var(--v-theme-warning))}
.sds-dw-text--error{color:rgb(var(--v-theme-error))}
.sds-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.sds-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.sds-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.sds-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sds-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.sds-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sds-dw-row__sub{max-width:32%}}
@media(max-width:720px){.sds-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sds-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("sds").join(prefix);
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
  const PLUGIN_ID = "sitedailystatistic";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

  function useMobile(breakpoint) {
    const query = "(max-width: " + (breakpoint || 640) + "px)";
    const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
    const mobile = ref(mq ? mq.matches : false);
    if (mq) {
      const onChange = (ev) => { mobile.value = !!ev.matches; };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
      if (typeof onUnmounted === "function") {
        onUnmounted(() => {
          if (mq.removeEventListener) mq.removeEventListener("change", onChange);
          else if (mq.removeListener) mq.removeListener(onChange);
        });
      }
    }
    return mobile;
  }

  const PALETTE = [
    "#42a5f5", "#66bb6a", "#ffa726", "#ab47bc", "#ef5350",
    "#26c6da", "#d4e157", "#8d6e63", "#5c6bc0", "#29b6f6",
    "#ffca28", "#9ccc65", "#ec407a", "#7e57c2", "#26a69a",
  ];

  const CSS = `
.sd-root{display:flex;flex-direction:column;gap:12px;padding:4px 2px}
.sd-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.sd-topbar__left{display:flex;align-items:center;gap:10px;min-width:0}
.sd-topbar__icon{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;border-radius:8px;border:1px solid rgba(var(--v-theme-primary),0.16);background:rgba(var(--v-theme-primary),0.1);color:rgb(var(--v-theme-primary))}
.sd-title-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}
.sd-title-row h2{margin:0;font-size:18px;font-weight:700;line-height:1.25}
.sd-subtitle{margin-top:2px;font-size:12px;color:rgba(var(--v-theme-on-surface),0.58)}
.sd-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sd-actions{display:flex;gap:8px;align-items:center}
.sd-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.sd-card .v-card-text{display:flex;align-items:center;padding:14px 16px}
.sd-card__icon{display:grid;place-items:center;width:40px;height:40px;border-radius:8px;margin-right:12px;flex-shrink:0;background:rgba(var(--v-theme-primary),0.1);color:rgb(var(--v-theme-primary))}
.sd-card__caption{font-size:12px;color:rgba(var(--v-theme-on-surface),0.62);line-height:1.3}
.sd-card__value{font-size:20px;font-weight:600;line-height:1.35;font-variant-numeric:tabular-nums;white-space:nowrap}
.sd-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sd-chart-card{display:flex;flex-direction:column}
.sd-chart-title{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:600}
.sd-chart-body{padding:12px 16px 16px}
.sd-chart-flex{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.sd-donut{position:relative;width:160px;height:160px;border-radius:50%;flex-shrink:0}
.sd-donut__hole{position:absolute;inset:30px;border-radius:50%;background:rgb(var(--v-theme-surface));display:grid;place-items:center;text-align:center;font-size:12px;font-weight:600;line-height:1.35;color:rgba(var(--v-theme-on-surface),0.72)}
.sd-legend{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1 1 180px;max-height:170px;overflow:auto}
.sd-legend__row{display:flex;align-items:center;gap:6px;font-size:12.5px;line-height:1.4}
.sd-legend__dot{width:9px;height:9px;border-radius:2px;flex-shrink:0}
.sd-legend__name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:rgba(var(--v-theme-on-surface),0.8)}
.sd-legend__val{flex:0 0 auto;font-variant-numeric:tabular-nums;font-weight:600;color:rgba(var(--v-theme-on-surface),0.85)}
.sd-table-card{overflow:hidden;-webkit-overflow-scrolling:touch}
.sd-table-card table{width:100%;border-collapse:collapse;min-width:920px}
.sd-table-card th{padding:10px 12px;font-size:12.5px;font-weight:600;text-align:left;white-space:nowrap;color:rgba(var(--v-theme-on-surface),0.72);border-bottom:1px solid rgba(var(--v-theme-on-surface),0.1);background:rgba(var(--v-theme-on-surface),0.02)}
.sd-table-card td{padding:9px 12px;font-size:12.5px;white-space:nowrap;border-bottom:1px solid rgba(var(--v-theme-on-surface),0.07)}
.sd-table-card tbody tr:last-child td{border-bottom:0}
.sd-table-card tbody tr:hover{background:rgba(var(--v-theme-on-surface),0.035)}
.sd-table-card .sd-site{font-weight:600;color:rgba(var(--v-theme-on-surface),0.92)}
.sd-upload{color:rgb(var(--v-theme-success))}
.sd-download{color:rgb(var(--v-theme-error))}
.sd-num{font-variant-numeric:tabular-nums}
.sd-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 20px;border:1px solid rgba(var(--v-theme-on-surface),0.08);border-radius:12px;background:rgb(var(--v-theme-surface));text-align:center}
.sd-meta{font-size:12px;color:rgba(var(--v-theme-on-surface),0.55);text-align:right}
.sd-fill{height:100%;min-height:0;gap:0}
.sd-fill .sd-fixed{flex:0 0 auto;display:flex;flex-direction:column;gap:12px}
.sd-fill .sd-scroll{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:12px}
.sd-fill .sd-scroll > *{flex:0 0 auto}
.sd-fill .sd-scroll .sd-table-card{overflow:visible}
.sd-fill .sd-scroll .v-table__wrapper{overflow:visible}
.sd-fill .sd-scroll thead th{position:sticky;top:0;z-index:2;background:rgb(var(--v-theme-surface))}
.sd-fill .sd-scroll{scrollbar-width:thin;scrollbar-color:rgba(var(--v-theme-on-surface),.38) transparent}
.sd-fill .sd-scroll::-webkit-scrollbar{width:9px;height:9px}
.sd-fill .sd-scroll::-webkit-scrollbar-track{background:rgba(var(--v-theme-on-surface),.06);border-radius:6px}
.sd-fill .sd-scroll::-webkit-scrollbar-thumb{background:rgba(var(--v-theme-on-surface),.38);border-radius:6px;border:2px solid transparent;background-clip:padding-box}
.sd-fill .sd-scroll::-webkit-scrollbar-thumb:hover{background:rgba(var(--v-theme-on-surface),.55);background-clip:padding-box}
@media(max-width:900px){.sd-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.sd-charts{grid-template-columns:minmax(0,1fr)}}
@media(max-width:640px){
  .sd-root{gap:10px;padding:0}
  .sd-topbar{gap:8px;align-items:flex-start}
  .sd-topbar__icon,.sd-title-row h2,.sd-subtitle{display:none}
  .sd-topbar__left{flex:1 1 auto;min-width:0}
  .sd-title-row{gap:4px 6px}
  .sd-topbar .v-chip{height:24px;font-size:11px;padding:0 8px}
  .sd-actions{width:auto;flex:0 0 auto;justify-content:flex-end}
  .sd-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .sd-card .v-card-text{padding:10px 10px}
  .sd-card__icon{width:32px;height:32px;margin-right:8px}
  .sd-card__caption{font-size:11px}
  .sd-card__value{font-size:16px}
  .sd-charts{gap:8px}
  .sd-chart-title{padding:10px 12px 0;font-size:13px;line-height:1.35}
  .sd-chart-body{padding:10px 12px 12px}
  .sd-chart-flex{gap:12px;justify-content:center}
  .sd-donut{width:128px;height:128px}
  .sd-donut__hole{inset:24px;font-size:11px}
  .sd-legend{flex:1 1 120px;max-height:none;overflow:visible;gap:4px}
  .sd-legend__row{font-size:11.5px}
  .sd-table-card table{min-width:780px}
  .sd-table-card th,.sd-table-card td{padding:8px 10px;font-size:12px}
  .sd-table-card th:first-child,.sd-table-card td:first-child{position:sticky;left:0;z-index:1;background:rgb(var(--v-theme-surface))}
  .sd-meta{text-align:left}
  .sd-empty{padding:26px 14px}
}
`;;

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("sd-style")) return;
    const el = document.createElement("style");
    el.id = "sd-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  const SdView = defineComponent({
    name: "SdView",
    props: { scrollBody: { type: Boolean, default: false } },
    setup(props) {
      ensureStyle();
      const mobile = useMobile(640);
      const RC = (name) => resolveComponent(name);
      const loading = ref(true);
      const refreshing = ref(false);
      const error = ref("");
      const data = ref(null);

      async function load() {
        loading.value = true;
        error.value = "";
        try {
          const res = await sdk.request(BASE + "page", { method: "GET" });
          if (res && res.success) data.value = res.data || {};
          else error.value = (res && res.message) || "加载站点每日数据统计失败";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载站点每日数据统计失败");
        } finally {
          loading.value = false;
        }
      }
      async function refresh() {
        if (refreshing.value) return;
        refreshing.value = true;
        error.value = "";
        try {
          const res = await sdk.request(BASE + "refresh", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
          });
          if (res && res.success) data.value = res.data || {};
          else error.value = (res && res.message) || "刷新站点数据失败";
        } catch (e) {
          error.value = String((e && e.message) || e || "刷新站点数据失败");
        } finally {
          refreshing.value = false;
        }
      }
      onMounted(load);

      const cfg = computed(() => (data.value && data.value.config) || {});
      const notifyLabel = computed(() => {
        const t = cfg.value.notify_type || "";
        return t === "inc" ? "今日增量数据" : t === "all" ? "累计全量数据" : "不发送";
      });
      const dashboardLabel = computed(() => {
        const t = cfg.value.dashboard_type || "today";
        return t === "total" ? "汇总数据" : t === "all" ? "所有数据" : "今日数据";
      });

      function renderTopbar() {
        const c = cfg.value;
        const tags = [
          h(RC("VChip"), { size: "small", variant: "tonal", color: c.enabled ? "success" : "default", prependIcon: "mdi-power" }, { default: () => [c.enabled ? "已启用" : "未启用"] }),
          h(RC("VChip"), { size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-clock-outline" }, { default: () => ["统计时间 " + (c.cron || "0 */6 * * *")] }),
          h(RC("VChip"), { size: "small", variant: "tonal", color: "info", prependIcon: "mdi-view-dashboard-outline" }, { default: () => ["仪表板：" + dashboardLabel.value] }),
          h(RC("VChip"), { size: "small", variant: "tonal", color: c.notify_type ? "warning" : "default", prependIcon: "mdi-bell-ring-outline" }, { default: () => ["通知：" + notifyLabel.value] }),
        ];
        return h("div", { class: "sd-topbar" }, [
          h("div", { class: "sd-topbar__left" }, [
            h("div", { class: "sd-topbar__icon" }, [h(RC("VIcon"), { icon: "mdi-chart-box-outline", size: "20" })]),
            h("div", null, [
              h("div", { class: "sd-title-row" }, [h("h2", null, "站点每日数据统计")].concat(tags)),
              h("div", { class: "sd-subtitle" }, "站点统计数据图表及当天累计站点数据通知"),
            ]),
          ]),
          h("div", { class: "sd-actions" }, [
            h(RC("VBtn"), {
              size: "small", variant: "tonal", color: "primary", rounded: "lg", prependIcon: "mdi-refresh",
              loading: refreshing.value, disabled: refreshing.value, onClick: refresh,
            }, { default: () => ["刷新数据"] }),
          ]),
        ]);
      }

      function renderCards() {
        const total = (data.value && data.value.total) || {};
        const items = [
          { icon: "mdi-upload", label: "总上传量", value: total.upload || "0 B" },
          { icon: "mdi-download-outline", label: "总下载量", value: total.download || "0 B" },
          { icon: "mdi-seed-outline", label: "总做种数", value: total.seeding || "0" },
          { icon: "mdi-database-outline", label: "总做种体积", value: total.seeding_size || "0 B" },
        ];
        return h("div", { class: "sd-cards" }, items.map((item) => h(RC("VCard"), {
          key: item.label, variant: "tonal", class: "sd-card", rounded: "lg", style: { padding: 0 },
        }, {
          default: () => [h(RC("VCardText"), null, {
            default: () => [
              h("div", { class: "sd-card__icon" }, [h(RC("VIcon"), { icon: item.icon, size: "22" })]),
              h("div", null, [
                h("div", { class: "sd-card__caption" }, item.label),
                h("div", { class: "sd-card__value" }, String(item.value)),
              ]),
            ],
          })],
        })));
      }

      function donut(items, totalGb, dateText, kind) {
        const list = Array.isArray(items) ? items.filter((i) => Number(i.value_gb) > 0) : [];
        const total = list.reduce((acc, item) => acc + Number(item.value_gb || 0), 0);
        const legend = list.map((item, idx) => h("div", { class: "sd-legend__row", key: item.name + idx }, [
          h("span", { class: "sd-legend__dot", style: { background: PALETTE[idx % PALETTE.length] } }),
          h("span", { class: "sd-legend__name", title: item.name }, String(item.name)),
          h("span", { class: "sd-legend__val" }, Number(item.value_gb || 0).toFixed(2) + " GB"),
        ]));
        let gradient = "rgba(var(--v-theme-on-surface), 0.08)";
        if (total > 0) {
          const stops = [];
          let acc = 0;
          list.forEach((item, idx) => {
            const from = acc;
            acc += (Number(item.value_gb) / total) * 100;
            stops.push(PALETTE[idx % PALETTE.length] + " " + from.toFixed(2) + "% " + acc.toFixed(2) + "%");
          });
          gradient = "conic-gradient(" + stops.join(",") + ")";
        }
        return h("div", null, [
          list.length
            ? h("div", { class: "sd-chart-flex" }, [
                h("div", { class: "sd-donut", style: { background: gradient } }, [
                  h("div", { class: "sd-donut__hole" }, ["共", h("br"), (Number(totalGb) || 0).toFixed(2) + " GB"]),
                ]),
                h("div", { class: "sd-legend" }, legend),
              ])
            : h("div", { style: { padding: "42px 0", textAlign: "center", fontSize: "13px", color: "rgba(var(--v-theme-on-surface), 0.55)" } }, "暂无数据"),
        ]);
      }

      function chartCard(title, items, totalGb, dateText, kind, icon) {
        return h(RC("VCard"), { variant: "outlined", rounded: "lg", class: "sd-chart-card", style: { padding: 0 } }, {
          default: () => [
            h("div", { class: "sd-chart-title" }, [
              h(RC("VIcon"), { icon, size: "18", color: kind === "upload" ? "success" : "error" }),
              h("span", null, title + "（" + dateText + "）共 " + Number(totalGb || 0).toFixed(2) + " GB"),
            ]),
            h("div", { class: "sd-chart-body" }, [donut(items, totalGb, dateText, kind)]),
          ],
        });
      }

      function renderCharts() {
        const today = (data.value && data.value.today) || "-";
        const up = (data.value && data.value.today_upload) || { total_gb: 0, items: [] };
        const down = (data.value && data.value.today_download) || { total_gb: 0, items: [] };
        return h("div", { class: "sd-charts" }, [
          chartCard("今日上传", up.items, up.total_gb, today, "upload", "mdi-upload"),
          chartCard("今日下载", down.items, down.total_gb, today, "download", "mdi-download-outline"),
        ]);
      }

      function renderTable() {
        const rows = (data.value && data.value.sites) || [];
        const headers = ["站点", "用户名", "用户等级", "上传量", "下载量", "分享率", "魔力值", "做种数", "做种体积"];
        const cardStyle = props.scrollBody ? { padding: 0 } : { padding: 0, overflowX: "auto" };
        return h(RC("VCard"), { variant: "outlined", rounded: "lg", class: "sd-table-card" + (props.scrollBody ? "" : " sd-table-scroll"), style: cardStyle }, {
          default: () => [
            h(RC("VTable"), { hover: true, density: "compact" }, {
              default: () => [
                h("thead", null, [h("tr", null, headers.map((name) => h("th", { key: name }, name)))]),
                h("tbody", null, rows.length
                  ? rows.map((row, idx) => h("tr", { key: row.site_name + idx }, [
                      h("td", { class: "sd-site" }, String(row.site_name || "-")),
                      h("td", null, String(row.username || "—")),
                      h("td", null, String(row.user_level || "—")),
                      h("td", { class: "sd-upload sd-num" }, String(row.upload || "-")),
                      h("td", { class: "sd-download sd-num" }, String(row.download || "-")),
                      h("td", { class: "sd-num" }, String(row.ratio || "-")),
                      h("td", { class: "sd-num" }, String(row.bonus || "-")),
                      h("td", { class: "sd-num" }, String(row.seeding ?? 0)),
                      h("td", { class: "sd-num" }, String(row.seeding_size || "-")),
                    ]))
                  : [h("tr", { key: "__empty" }, [h("td", { colspan: headers.length, style: { textAlign: "center", padding: "24px 12px", color: "rgba(var(--v-theme-on-surface), 0.55)" } }, "暂无数据")])]),
              ],
            }),
          ],
        });
      }

      return () => {
        const d = data.value;
        const head = [renderTopbar()];
        if (error.value) {
          head.push(h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact" }, { default: () => [error.value] }));
        }
        if (loading.value && !d) {
          head.push(h("div", { class: "sd-empty" }, [
            h(RC("VIcon"), { icon: "mdi-chart-box-outline", size: "34", style: { opacity: 0.4, marginBottom: "6px" } }),
            h("div", { class: "text-body-2 text-medium-emphasis" }, "正在加载站点每日数据统计…"),
          ]));
          return h("div", { class: "sd-root" }, head);
        }
        if (!d || !d.has_data) {
          head.push(h("div", { class: "sd-empty" }, [
            h(RC("VIcon"), { icon: "mdi-chart-box-outline", size: "34", style: { opacity: 0.4, marginBottom: "6px" } }),
            h("div", { class: "text-subtitle-1 font-weight-bold" }, "暂无数据"),
            h("div", { class: "text-body-2 text-medium-emphasis mt-1 mb-3" }, "启用插件后将按 Cron 自动实时采集各站点数据并保存当天快照，也可点击「刷新数据」立即实时采集。"),
            h(RC("VBtn"), { size: "small", variant: "tonal", color: "primary", rounded: "lg", prependIcon: "mdi-refresh", loading: refreshing.value, onClick: refresh }, { default: () => ["刷新数据"] }),
          ]));
          return h("div", { class: "sd-root" }, head);
        }
        const upper = [renderCards(), renderCharts()];
        const lower = [
          renderTable(),
          h("div", { class: "sd-meta" }, "统计日期：" + (d.today || "-") + (d.saved_at ? " · 保存时间：" + d.saved_at : "") + " · 共 " + ((d.sites || []).length) + " 个站点 · 已保留 " + (d.days || 0) + " 天"),
        ];
        if (props.scrollBody) {
          return h("div", { class: "sd-root sd-fill" }, [
            h("div", { class: "sd-fixed" }, head.concat(upper)),
            h("div", { class: "sd-scroll" }, lower),
          ]);
        }
        return h("div", { class: "sd-root" }, head.concat(upper, lower));
      };
    },
  });

  // 数据统计弹窗：点插件卡片「查看数据统计」时展示完整页面（原插件页面内容）。
  // 宿主用 plugin.statistics slot 提供 context.close()，这里用 VDialog 承载。
  const SdStatistics = defineComponent({
    name: "SdStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const RC = (name) => resolveComponent(name);
      const mobile = useMobile(640);
      const close = () => {
        if (props.context && typeof props.context.close === "function") props.context.close();
      };
      return () => {
        const isMobile = mobile.value;
        return h(RC("VDialog"), {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1280,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          scrollable: true,
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => h(RC("VCard"), {
            style: {
              height: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              display: "flex",
              flexDirection: "column",
              borderRadius: isMobile ? "14px" : undefined,
            },
          }, {
            default: () => [
              h(RC("VCardTitle"), {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between", flex: "0 0 auto",
                  padding: isMobile ? "8px 12px 2px" : undefined,
                },
              }, [
                h("span", { style: { fontSize: isMobile ? "15px" : "16px", fontWeight: 600 } }, "站点每日数据统计"),
                h(RC("VBtn"), { icon: "mdi-close", variant: "text", size: "small", onClick: close }),
              ]),
              h(RC("VCardText"), {
                style: {
                  flex: "1 1 auto",
                  height: isMobile ? "calc(100dvh - 64px)" : "calc(88dvh - 56px)",
                  minHeight: 0,
                  overflow: isMobile ? "auto" : "hidden",
                  display: "flex",
                  flexDirection: "column",
                  padding: isMobile ? "2px 10px 10px" : undefined,
                  paddingTop: isMobile ? "2px" : "4px",
                },
              }, {
                default: () => [h(SdView, { scrollBody: !isMobile })],
              }),
            ],
          }),
        });
      };
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "sitedailystatistic-statistics",
    order: 41,
    component: SdStatistics,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "sitedailystatistic", prefix: "sds", name: "SdsDashboardWidget", order: 30,
  title: "站点每日统计", icon: "mdi-chart-line",
  subtitle: (d) => "统计日 " + (d.today || "-") + " · 保存 " + (d.saved_at || "-"),
  fetch: () => sdk.request("/plugins/sitedailystatistic/api/page"),
  chips: (d) => [{ text: d.has_data ? "已统计 " + d.days + " 天" : "暂无数据", tone: d.has_data ? "success" : "default" }],
  metrics: (d) => {
    const t = d.total || {};
    const tu = d.today_upload || {};
    return [
      { label: "总上传", value: t.upload || "-" },
      { label: "总下载", value: t.download || "-" },
      { label: "保种数", value: t.seeding || "-" },
      { label: "今日上传", value: (tu.total_gb != null ? tu.total_gb + " GB" : "-"), tone: "primary" },
    ];
  },
  rows: (d) => ((d.today_upload && d.today_upload.items) || []).slice(0, 6).map((x) => ({
    primary: x.name || "-", secondary: "今日上传",
    value: x.value_gb != null ? x.value_gb + " GB" : "-", tone: "success",
  })),
  footer: (d) => "今日下载 " + (((d.today_download && d.today_download.total_gb) || 0) + " GB") + " · 共 " + (Array.isArray(d.sites) ? d.sites.length : 0) + " 站点",
});
  const __dwOn = __dwConfigGate(sdk, "sitedailystatistic");
  sdk.registerContribution({
    pluginId: "sitedailystatistic",
    slot: "dashboard.widget",
    key: "sitedailystatistic-dashboard",
    order: 30,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
