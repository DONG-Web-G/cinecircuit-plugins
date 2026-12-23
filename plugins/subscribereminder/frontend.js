// CineCircuit frontend extension for the 订阅提醒 (subscribereminder) plugin.
// 数据统计页（单屏）：顶部状态 + 4 指标条 + 操作条；左侧配置/最近一次提醒，右侧订阅与最近推送记录。
// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.sr-dw,.sr-dw *{box-sizing:border-box}
.sr-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.sr-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.sr-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.sr-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.sr-dw-title{min-width:0;flex:0 1 auto}
.sr-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.sr-dw-spacer{flex:1 1 auto;min-width:2px}
.sr-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.sr-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.sr-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.sr-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.sr-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.sr-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.sr-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.sr-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.sr-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.sr-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.sr-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.sr-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.sr-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-shell{position:relative;min-width:0;overflow:hidden}
.sr-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.sr-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.sr-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.sr-dw-shell--active .sr-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.sr-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.sr-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.sr-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.sr-dw-row:last-child{border-bottom:0}
.sr-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.sr-dw-text--primary{color:rgb(var(--v-theme-primary))}
.sr-dw-text--success{color:rgb(var(--v-theme-success))}
.sr-dw-text--warning{color:rgb(var(--v-theme-warning))}
.sr-dw-text--error{color:rgb(var(--v-theme-error))}
.sr-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.sr-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.sr-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.sr-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.sr-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sr-dw-row__sub{max-width:32%}}
@media(max-width:720px){.sr-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sr-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("sr").join(prefix);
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
  const tokens = sdk.ui.tokens;
  const ui = sdk.ui.components;
  const PLUGIN_ID = "subscribereminder";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

  const CSS = `.srm-root{display:flex;flex-direction:column;gap:10px;min-height:0;height:100%;flex:1 1 auto;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.srm-root *,.srm-root *::before,.srm-root *::after{box-sizing:border-box}
.srm-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.srm-grow{flex:1 1 auto;min-height:0}
.srm-head{display:flex;align-items:center;gap:8px;padding:9px 12px 0;flex:0 0 auto}
.srm-head__icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.srm-head__title{font-size:13px;font-weight:700;white-space:nowrap}
.srm-body{padding:8px 12px 10px;min-height:0}
.srm-spacer{flex:1 1 auto;min-width:0}
.srm-top{position:relative;flex:0 0 auto;padding:10px 14px;border-radius:12px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.srm-top__row{display:flex;align-items:center;gap:10px;min-width:0}
.srm-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.srm-who{min-width:0;flex:1 1 auto}
.srm-who__name{font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.6);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.srm-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;font-weight:600;white-space:nowrap;max-width:100%}
.srm-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.srm-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.srm-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.srm-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.srm-chip--info{background:rgba(var(--v-theme-info),.13);color:rgb(var(--v-theme-info))}
.srm-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.62)}
.srm-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.62)}
.srm-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
.srm-fact{min-width:0;padding:6px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.10);display:flex;flex-direction:column;gap:1px}
.srm-fact__label{display:flex;align-items:center;gap:4px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-fact__value{font-size:16px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:9px}
.srm-bar__meta{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:11px;color:rgba(var(--v-theme-on-surface),.42)}
.srm-bar__meta b{font-weight:600;color:rgba(var(--v-theme-on-surface),.62)}
.srm-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:10px;align-items:stretch}
.srm-grid>*{min-width:0;min-height:0}
.srm-col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.srm-kv{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.srm-kv__item{min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);display:flex;flex-direction:column;gap:1px}
.srm-kv__label{font-size:10px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-kv__value{font-size:12px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}
.srm-kv__sub{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-records .srm-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:8px 0 0}
.srm-tabs{display:flex;gap:5px;margin-left:auto}
.srm-tab{border:1px solid rgba(var(--v-theme-on-surface),.10);background:transparent;color:rgba(var(--v-theme-on-surface),.62);border-radius:999px;padding:2px 10px;font-size:11px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.srm-tab:hover{color:rgb(var(--v-theme-on-surface));border-color:rgba(var(--v-theme-on-surface),.18)}
.srm-tab--active{background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));border-color:rgba(var(--v-theme-primary),.35)}
.srm-tab__count{font-size:10px;font-weight:700;opacity:.75}
.srm-scroll{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-width:thin;border-top:1px solid rgba(var(--v-theme-on-surface),.10)}
.srm-table{width:100%;border-collapse:collapse;font-size:12px}
.srm-table th{text-align:left;font-weight:600;font-size:11px;color:rgba(var(--v-theme-on-surface),.62);padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.10);white-space:nowrap;position:sticky;top:0;z-index:1;background:rgb(var(--v-theme-surface))}
.srm-table td{padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);vertical-align:middle}
.srm-table tbody tr:hover{background:rgba(var(--v-theme-on-surface),.035)}
.srm-table tbody tr:last-child td{border-bottom:0}
.srm-table__time{white-space:nowrap;color:rgba(var(--v-theme-on-surface),.62);font-size:11px}
.srm-table__name{color:rgb(var(--v-theme-on-surface));overflow-wrap:anywhere;line-height:1.4}
.srm-table__meta{display:block;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.42);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srm-table__msg{color:rgba(var(--v-theme-on-surface),.62);line-height:1.4;overflow-wrap:anywhere}
.srm-empty{padding:20px 12px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px}
.srm-loading{padding:38px 16px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:13px}
.srm-alert{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;line-height:1.45}
.srm-alert--info{background:rgba(var(--v-theme-info),.11);color:rgb(var(--v-theme-info))}
.srm-alert--error{background:rgba(var(--v-theme-error),.11);color:rgb(var(--v-theme-error))}
.srm-alert--warning{background:rgba(var(--v-theme-warning),.12);color:rgb(var(--v-theme-warning))}
.srm-alert__list{display:flex;flex-direction:column;gap:5px;flex:0 0 auto}
.srm-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);min-width:0}
.srm-item>div{min-width:0;flex:1 1 auto;overflow:hidden}
.srm-item__name{font-size:12px;color:rgb(var(--v-theme-on-surface));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.srm-item__sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.srm-item-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;max-height:160px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;padding-right:2px}
@media (max-width:860px){
.srm-root{height:auto!important;flex:0 0 auto}
.srm-grid{grid-template-columns:minmax(0,1fr);flex:0 0 auto}
.srm-grow{flex:0 0 auto}
.srm-scroll{max-height:330px}
}
@media (max-width:640px){
.srm-root{gap:8px}
.srm-top{padding:9px 11px}
.srm-who__name{font-size:14px}
.srm-ico{width:34px;height:34px}
.srm-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.srm-fact{padding:5px 8px}
.srm-fact__value{font-size:14px}
.srm-table th,.srm-table td{padding:5px 8px}
}`;

  function injectCss() {
    if (typeof document === "undefined") return;
    let el = document.getElementById("srm-style");
    if (!el) { el = document.createElement("style"); el.id = "srm-style"; document.head.appendChild(el); }
    el.textContent = CSS;
  }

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

  function fmtTime(text) {
    const s = String(text || "");
    if (!s) return "—";
    return s.length >= 16 ? s.slice(5, 16) : s;
  }

  const TRIGGER_LABEL = { scheduled: "定时执行", manual: "手动执行", retry: "失败重试", event: "事件触发" };
  const SUBTYPE_LABEL = { movie: "电影", tv: "电视剧" };

  const SubscribeReminderPanel = defineComponent({
    name: "SubscribeReminderStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      injectCss();
      const VIcon = resolveComponent("VIcon");
      const mobile = useMobile(640);
      const loading = ref(true);
      const error = ref("");
      const data = ref(null);
      const activeTab = ref("items");

      async function load() {
        loading.value = true;
        error.value = "";
        try {
          const res = await sdk.request(BASE + "status", { method: "GET" });
          if (!res || res.success === false) throw new Error((res && res.message) || "加载状态失败");
          data.value = res.data || {};
        } catch (e) {
          error.value = (e && e.message) || String(e);
        } finally {
          loading.value = false;
        }
      }

      onMounted(load);

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 15, style: style || null });
      }
      function chip(text, tone) {
        return h("span", { class: "srm-chip srm-chip--" + (tone || "default") }, text);
      }
      function triggerLabel(t) {
        return TRIGGER_LABEL[String(t || "")] || String(t || "—");
      }

      const config = computed(() => (data.value && data.value.config) || {});
      const lastRun = computed(() => (data.value && data.value.last_run) || null);
      const subCount = computed(() => Number((data.value && data.value.subscription_count) || 0));
      const nextAt = computed(() => (data.value && data.value.next_checkin_at) || "");
      const lastRuns = computed(() => {
        const list = (data.value && data.value.last_runs) || [];
        return Array.isArray(list) ? list : [];
      });
      const subscribers = computed(() => {
        const list = (data.value && data.value.subscriptions) || [];
        return Array.isArray(list) ? list : [];
      });

      function fact(iconName, label, value, hint, color) {
        return h("div", { class: "srm-fact", title: hint || null }, [
          h("div", { class: "srm-fact__label" }, [
            icon(iconName, 12, { color: color || "rgb(var(--v-theme-primary))" }),
            h("span", null, label),
          ]),
          h("div", { class: "srm-fact__value" }, value),
          hint ? h("div", { class: "srm-fact__hint" }, hint) : null,
        ]);
      }

      function kv(label, value, sub) {
        return h("div", { class: "srm-kv__item", title: sub || null }, [
          h("div", { class: "srm-kv__label" }, label),
          h("div", { class: "srm-kv__value" }, value),
          sub ? h("div", { class: "srm-kv__sub" }, sub) : null,
        ]);
      }

      function renderTop() {
        const cfg = config.value;
        const lr = lastRun.value || {};
        const today = (data.value && data.value.today) || "";
        const enabled = !!cfg.enabled;
        return h("div", { class: "srm-top" }, [
          h("div", { class: "srm-top__row" }, [
            h("div", { class: "srm-ico" }, [icon("mdi-bell-ring-outline", 20)]),
            h("div", { class: "srm-who" }, [
              h("div", { class: "srm-who__name" }, "订阅提醒"),
              h("div", { class: "srm-who__sub" }, "每天推送当天订阅更新 · 共 " + subCount.value + " 个订阅 · 今日 " + (today || "—")),
              h("div", { class: "srm-chips" }, [
                chip(enabled ? "已启用" : "未启用", enabled ? "success" : "warning"),
                chip(cfg.notification_enabled ? "通知已开" : "通知已关", cfg.notification_enabled ? "success" : "default"),
                chip("推送时间 " + (cfg.cron || "—"), "primary"),
                chip("类型 " + (cfg.subtype || []).map((s) => SUBTYPE_LABEL[s] || s).join(" / "), "default"),
              ]),
            ]),
            h("span", { class: "srm-chip srm-chip--outline", style: { flexShrink: "0" } }, "下次推送 " + (nextAt.value || "未安排")),
          ]),
          h("div", { class: "srm-strip" }, [
            fact("mdi-tv-play", "今日更新", String(Number(lr.tv_count || 0) + Number(lr.movie_count || 0)), "剧集 " + Number(lr.tv_count || 0) + " · 电影 " + Number(lr.movie_count || 0), "rgb(var(--v-theme-primary))"),
            fact("mdi-send-check-outline", "已推送批次", String(Number(lr.sent || 0)), lr.time ? "最近 " + fmtTime(lr.time) : "尚未运行", "rgb(var(--v-theme-success))"),
            fact("mdi-alert-circle-outline", "失败数", String(Number(lr.failures || 0)), Number(lr.failures || 0) ? "查询失败" : "无失败", Number(lr.failures || 0) ? "rgb(var(--v-theme-error))" : "rgb(var(--v-theme-warning))"),
            fact("mdi-account-multiple-outline", "订阅总数", String(subCount.value), "已加载订阅", "rgb(var(--v-theme-info))"),
          ]),
          h("div", { class: "srm-bar" }, [
            h(ui.Button, {
              size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-refresh", loading: loading.value, onClick: load,
            }, () => (loading.value ? "刷新中…" : "刷新数据")),
            h("div", { class: "srm-bar__meta" }, [
              h("span", null, "最近运行 ", h("b", null, lr.time ? fmtTime(lr.time) + " · " + triggerLabel(lr.trigger) : "—")),
              h("span", null, "跳过 ", h("b", null, String(Number(lr.skipped || 0)))),
              lr.error ? h("span", null, "错误 ", h("b", null, String(lr.error))) : null,
            ]),
          ]),
        ]);
      }

      function renderAlerts() {
        const items = [];
        if (error.value) items.push(h("div", { class: "srm-alert srm-alert--error" }, [icon("mdi-alert-circle-outline"), h("span", null, "状态加载失败：" + error.value)]));
        const lr = lastRun.value || {};
        if (lr.error) items.push(h("div", { class: "srm-alert srm-alert--warning" }, [icon("mdi-alert-outline"), h("span", null, "最近一次提醒： " + String(lr.error))]));
        return items.length ? h("div", { class: "srm-alert__list" }, items) : null;
      }

      function renderConfig() {
        const cfg = config.value;
        const lr = lastRun.value || {};
        const selected = (cfg.subtype || []).map((s) => SUBTYPE_LABEL[s] || s).join(" / ") || "未选择";
        return h("div", { class: "srm-card" }, [
          h("div", { class: "srm-head" }, [
            h("span", { class: "srm-head__icon" }, [icon("mdi-tune-variant", 14)]),
            h("span", { class: "srm-head__title" }, "调度与配置"),
          ]),
          h("div", { class: "srm-body" }, [
            h("div", { class: "srm-kv" }, [
              kv("推送时间", String(cfg.cron || "—"), "每日 Cron"),
              kv("订阅类型", selected, "仅提醒所选类型"),
              kv("消息类型", String(cfg.msgtype || "—"), "通知场景标记"),
              kv("通知发送", cfg.notification_enabled ? "已开启" : "已关闭", cfg.notification_enabled ? "关闭时仅统计不推送" : "不推送只统计"),
              kv("上次运行", fmtTime(lr.time) || "—", triggerLabel(lr.trigger) + (lr.today ? " · " + lr.today : "")),
              kv("上次结果", "更新 " + (Number(lr.tv_count || 0) + Number(lr.movie_count || 0)) + " 项，推送 " + Number(lr.sent || 0) + " 批", "失败 " + Number(lr.failures || 0) + " · 跳过 " + Number(lr.skipped || 0)),
            ]),
          ]),
        ]);
      }

      function renderLastItems() {
        const lr = lastRun.value || {};
        const items = [];
        for (const t of (lr.tv_items || [])) items.push({ kind: "tv", text: String(t) });
        for (const m of (lr.movie_items || [])) items.push({ kind: "movie", text: String(m) });
        return h("div", { class: "srm-card srm-grow" }, [
          h("div", { class: "srm-head" }, [
            h("span", { class: "srm-head__icon" }, [icon("mdi-bell-ring", 14)]),
            h("span", { class: "srm-head__title" }, "最近一次提醒内容"),
            h("div", { class: "srm-spacer" }),
            h("span", { class: "srm-chip srm-chip--outline" }, "共 " + items.length + " 项"),
          ]),
          h("div", { class: "srm-body" }, [
            items.length
              ? h("div", { class: "srm-item-list" }, items.slice(0, 40).map((it, idx) => h("div", { class: "srm-item", key: String(idx) }, [
                  h("div", { style: { minWidth: 0 } }, [
                    h("div", { class: "srm-item__name" }, it.text),
                    h("div", { class: "srm-item__sub" }, it.kind === "tv" ? "电视剧更新" : "电影上映"),
                  ]),
                  chip(it.kind === "tv" ? "剧集" : "电影", it.kind === "tv" ? "info" : "warning"),
                ])))
              : h("div", { class: "srm-empty" }, [icon("mdi-bell-off-outline", 26), h("span", null, "最近一次运行没有需要提醒的更新")]),
          ]),
        ]);
      }

      function renderRecords() {
        const tab = activeTab.value;
        const isMobile = mobile.value;
        const items = tab === "items" ? null : null;
        return h("div", { class: "srm-card srm-grow srm-records" }, [
          h("div", { class: "srm-head" }, [
            h("span", { class: "srm-head__icon" }, [icon("mdi-history", 14)]),
            h("span", { class: "srm-head__title" }, "订阅列表"),
            h("div", { class: "srm-spacer" }),
            h("div", { class: "srm-tabs", role: "tablist" }, [
              h("button", { type: "button", role: "tab", "aria-selected": tab === "subs", class: "srm-tab" + (tab === "subs" ? " srm-tab--active" : ""), onClick: () => { activeTab.value = "subs"; } },
                [h("span", null, "订阅"), h("span", { class: "srm-tab__count" }, String(subCount.value))]),
              h("button", { type: "button", role: "tab", "aria-selected": tab === "runs", class: "srm-tab" + (tab === "runs" ? " srm-tab--active" : ""), onClick: () => { activeTab.value = "runs"; } },
                [h("span", null, "运行记录"), h("span", { class: "srm-tab__count" }, String(lastRuns.value.length))]),
            ]),
          ]),
          h("div", { class: "srm-body" }, [
            tab === "subs" ? renderSubs(isMobile) : renderRuns(isMobile),
          ]),
        ]);
      }

      function renderSubs(isMobile) {
        const list = subscribers.value;
        if (!list.length) return h("div", { class: "srm-empty" }, [icon("mdi-inbox-outline", 26), h("span", null, "暂无订阅")]);
        return h("div", { class: "srm-scroll" }, [
          h("table", { class: "srm-table" }, [
            h("thead", null, [h("tr", null, [
              h("th", null, "订阅"),
              h("th", null, "类型"),
              isMobile ? null : h("th", null, "年份"),
              isMobile ? null : h("th", null, "状态"),
            ])]),
            h("tbody", null, list.map((it, idx) => {
              const enabled = it.enabled !== false;
              return h("tr", { key: String(idx) }, [
                h("td", null, [
                  h("div", { class: "srm-table__name" }, String(it.name || it.title || "—")),
                  it.year ? h("div", { class: "srm-table__meta" }, "年份 " + String(it.year)) : null,
                ]),
                h("td", null, [chip(it.media_type === "tv" ? "电视剧" : it.media_type === "movie" ? "电影" : (it.media_type || "—"), it.media_type === "tv" ? "info" : "warning")]),
                isMobile ? null : h("td", { class: "srm-table__time" }, String(it.year || "—")),
                isMobile ? null : h("td", null, [chip(enabled ? "启用" : "禁用", enabled ? "success" : "default")]),
              ]);
            })),
          ]),
        ]);
      }

      function renderRuns(isMobile) {
        const list = lastRuns.value;
        if (!list.length) return h("div", { class: "srm-empty" }, [icon("mdi-clipboard-text-clock-outline", 26), h("span", null, "暂无运行记录")]);
        return h("div", { class: "srm-scroll" }, [
          h("table", { class: "srm-table" }, [
            h("thead", null, [h("tr", null, [
              h("th", null, "时间"),
              h("th", null, "触发"),
              isMobile ? null : h("th", null, "更新"),
              isMobile ? null : h("th", null, "推送"),
              isMobile ? null : h("th", null, "结果"),
            ])]),
            h("tbody", null, list.map((it, idx) => h("tr", { key: String(idx) }, [
              h("td", { class: "srm-table__time" }, fmtTime(it.time || it.today)),
              h("td", null, [chip(triggerLabel(it.trigger), it.trigger === "scheduled" ? "primary" : "default")]),
              isMobile ? null : h("td", { class: "srm-table__time" }, String(Number(it.tv_count || 0) + Number(it.movie_count || 0)) + " 项"),
              isMobile ? null : h("td", { class: "srm-table__time" }, String(Number(it.sent || 0)) + " 批"),
              isMobile ? null : h("td", { class: "srm-table__msg" }, Number(it.failures || 0) ? "失败 " + Number(it.failures || 0) : (it.error || "正常")),
            ]))),
          ]),
        ]);
      }

      return () => {
        const isMobile = mobile.value;
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const body = [];
        if (!data.value && loading.value) {
          body.push(h("div", { class: "srm-card srm-loading" }, "正在读取订阅提醒数据…"));
        } else if (!data.value) {
          body.push(h("div", { class: "srm-card srm-loading" }, error.value ? "状态加载失败：" + error.value : "暂无数据"));
        } else {
          body.push(renderTop());
          body.push(renderAlerts());
          body.push(h("div", { class: "srm-grid" }, [
            h("div", { class: "srm-col" }, [renderConfig(), renderLastItems()]),
            h("div", { class: "srm-col" }, [renderRecords()]),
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
                  h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "订阅提醒 · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "11px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "推送当天订阅更新内容"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: loading.value, "aria-label": "刷新", onClick: load }),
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
    key: "subscribereminder-statistics",
    order: 42,
    component: SubscribeReminderPanel,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "subscribereminder", prefix: "sr", name: "SrDashboardWidget", order: 28,
  title: "订阅提醒", icon: "mdi-bell-outline",
  subtitle: (d) => "下次检查 " + (d.next_checkin_at || "-"),
  fetch: () => sdk.request("/plugins/subscribereminder/api/status"),
  chips: (d) => [{ text: "订阅 " + (d.subscription_count || 0), tone: "primary" }],
  metrics: (d) => {
    const r = d.last_run || {};
    return [
      { label: "订阅总数", value: d.subscription_count || 0 },
      { label: "上次电影", value: r.movie_count || 0 },
      { label: "上次剧集", value: r.tv_count || 0 },
      { label: "已发送", value: r.sent || 0, tone: "success" },
    ];
  },
  rows: (d) => (Array.isArray(d.subscriptions) ? d.subscriptions : []).slice(0, 6).map((x) => ({
    primary: x.title || x.name || "-", secondary: (x.media_type || "") + (x.year ? " · " + x.year : ""),
    value: x.enabled === false ? "暂停" : "启用", tone: x.enabled === false ? "muted" : "success",
  })),
  footer: (d) => "上次运行 " + ((d.last_run && d.last_run.time) || "-") + " · 今日 " + (d.today || "-"),
});
  const __dwOn = __dwConfigGate(sdk, "subscribereminder");
  sdk.registerContribution({
    pluginId: "subscribereminder",
    slot: "dashboard.widget",
    key: "subscribereminder-dashboard",
    order: 28,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
