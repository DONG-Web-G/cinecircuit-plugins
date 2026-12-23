// CineCircuit frontend extension for 后宫管理系统 (nexusinvitee).
// Port of madrays/MoviePilot-Plugins plugins.v3/nexusinvitee detail page & dashboard.
// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.nix-dw,.nix-dw *{box-sizing:border-box}
.nix-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.nix-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.nix-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.nix-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.nix-dw-title{min-width:0;flex:0 1 auto}
.nix-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.nix-dw-spacer{flex:1 1 auto;min-width:2px}
.nix-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.nix-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.nix-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.nix-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.nix-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.nix-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.nix-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.nix-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.nix-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.nix-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.nix-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.nix-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.nix-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-shell{position:relative;min-width:0;overflow:hidden}
.nix-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.nix-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.nix-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.nix-dw-shell--active .nix-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.nix-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.nix-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.nix-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.nix-dw-row:last-child{border-bottom:0}
.nix-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.nix-dw-text--primary{color:rgb(var(--v-theme-primary))}
.nix-dw-text--success{color:rgb(var(--v-theme-success))}
.nix-dw-text--warning{color:rgb(var(--v-theme-warning))}
.nix-dw-text--error{color:rgb(var(--v-theme-error))}
.nix-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.nix-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.nix-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.nix-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.nix-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.nix-dw-row__sub{max-width:32%}}
@media(max-width:720px){.nix-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.nix-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("nix").join(prefix);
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
  const { defineComponent, h, ref, computed, onMounted, onUnmounted, resolveComponent, watch } = sdk.vue;
  const PLUGIN_ID = "nexusinvitee";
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
      if (typeof onUnmounted === "function") {
        onUnmounted(() => {
          if (mq.removeEventListener) mq.removeEventListener("change", onChange);
          else if (mq.removeListener) mq.removeListener(onChange);
        });
      }
    }
    return mobile;
  }

  const CSS = `
.ni-root{display:flex;flex-direction:column;gap:12px}
.ni-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ni-card{border-radius:10px}
.ni-card .v-card-text{padding:12px 8px;text-align:center}
.ni-card-title{font-size:12px;opacity:.75;margin-bottom:4px}
.ni-card-value{font-size:22px;font-weight:700;line-height:1.2}
.ni-warn .ni-card-value,.ni-warn .ni-card-title{color:rgb(var(--v-theme-warning))}
.ni-danger .ni-card-value,.ni-danger .ni-card-title{color:rgb(var(--v-theme-error))}
.ni-muted .ni-card-value,.ni-muted .ni-card-title{opacity:.65}
.ni-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.ni-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ni-presc{display:flex;flex-direction:column;gap:8px}
.ni-presc-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ni-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12px;background:rgba(var(--v-theme-on-surface),.07)}
.ni-site{border-radius:10px}
.ni-site-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ni-site-name{font-size:15px;font-weight:700}
.ni-site-reason{font-size:12px;opacity:.8;overflow-wrap:anywhere}
.ni-site-stats{font-size:12px;opacity:.8;margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 12px}
.ni-table-wrap{overflow-x:auto;border-radius:8px;margin-top:6px}
.ni-table{width:100%;border-collapse:collapse;min-width:980px;font-size:12px}
.ni-table th{white-space:nowrap;text-align:left;font-weight:700;padding:6px 8px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.18)}
.ni-table td{padding:5px 8px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08);vertical-align:middle}
.ni-nowrap{white-space:nowrap}
.ni-green{color:rgb(var(--v-theme-success))}
.ni-warning{color:rgb(var(--v-theme-warning))}
.ni-error{color:rgb(var(--v-theme-error))}
.ni-grey{opacity:.6}
.ni-empty{text-align:center;padding:22px;opacity:.7;font-size:13px}
.ni-meta{font-size:12px;opacity:.65;text-align:right}
.ni-fill{height:100%;min-height:0}
.ni-fill .ni-fixed{flex:0 0 auto;display:flex;flex-direction:column;gap:10px}
.ni-fill .ni-scroll{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding-right:2px}
.ni-fill .ni-scroll > *{flex:0 0 auto}
.ni-fill .ni-scroll{scrollbar-width:thin;scrollbar-color:rgba(var(--v-theme-on-surface),.38) transparent}
.ni-fill .ni-scroll::-webkit-scrollbar{width:9px;height:9px}
.ni-fill .ni-scroll::-webkit-scrollbar-track{background:rgba(var(--v-theme-on-surface),.06);border-radius:6px}
.ni-fill .ni-scroll::-webkit-scrollbar-thumb{background:rgba(var(--v-theme-on-surface),.38);border-radius:6px;border:2px solid transparent;background-clip:padding-box}
.ni-dash{display:flex;flex-direction:column;gap:8px;padding:4px 2px}
@media(max-width:700px){.ni-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){
  .ni-root{gap:8px}
  .ni-toolbar{gap:6px;align-items:center;flex-wrap:nowrap}
  .ni-statusline{flex:1 1 auto;min-width:0;font-size:11.5px;line-height:1.35;color:rgba(var(--v-theme-on-surface),.72);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .ni-toolbar .ni-actions{width:auto;flex:0 0 auto;gap:6px;flex-wrap:nowrap}
  .ni-cards{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
  .ni-card{border-radius:8px}
  .ni-card .v-card-text{padding:8px 2px}
  .ni-card-title{font-size:10.5px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ni-card-value{font-size:18px}
  .ni-presc{gap:6px}
  .ni-presc-head{gap:4px 6px}
  .ni-presc-head strong{font-size:13px!important}
  .ni-pill{font-size:11px;padding:2px 8px}
  .ni-site-head{gap:6px}
  .ni-site-name{font-size:14px}
  .ni-site .v-card-text{padding:10px}
  .ni-site-reason{font-size:11.5px}
  .ni-site-stats{gap:2px 8px;font-size:11.5px;margin-top:2px}
  .ni-table-wrap{margin-top:4px;overflow-x:visible}
  .ni-table--invitees{min-width:0!important;width:100%}
  .ni-table--invitees thead{display:none}
  .ni-table--invitees,.ni-table--invitees tbody,.ni-table--invitees tr,.ni-table--invitees td{display:block;width:100%}
  .ni-table--invitees tr{padding:6px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08)}
  .ni-table--invitees tr:last-child{border-bottom:0}
  .ni-table--invitees td{display:flex;gap:8px;padding:2px 0;border:0;white-space:normal!important;font-size:12px;line-height:1.4;overflow-wrap:anywhere}
  .ni-table--invitees td::before{content:attr(data-label);flex:0 0 74px;color:rgba(var(--v-theme-on-surface),.58)}
  .ni-table--presc{min-width:0!important;width:100%;table-layout:fixed}
  .ni-table--presc td{white-space:normal!important;overflow-wrap:anywhere;padding:5px 6px}
  .ni-table--presc td:first-child{width:36%}
  .ni-table--presc td:nth-child(2){width:20%}
  .ni-table--presc td:nth-child(3){width:44%}
  .ni-meta{text-align:left}
  .ni-empty{padding:16px 10px}
  .ni-dash{padding:0}
}
`;

  const STATS_CSS = `
.nix-dialog-card{height:780px!important;max-height:92dvh!important;flex:0 0 auto!important}
@media (max-width:640px){.nix-dialog-card{height:calc(100dvh - 24px)!important;max-height:calc(100dvh - 24px)!important;flex:0 0 auto!important}}
.nix-root,.nix-root *{box-sizing:border-box}
.nix-root{display:flex;flex-direction:column;gap:10px;height:auto;min-height:0;flex:1 1 0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.nix-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.nix-head{display:flex;align-items:center;gap:8px;padding:9px 12px 0;flex:0 0 auto}
.nix-head__icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.nix-head__title{font-size:13px;font-weight:700;white-space:nowrap}
.nix-body{padding:8px 12px 10px;min-height:0}
.nix-spacer{flex:1 1 auto;min-width:0}
.nix-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;font-weight:600;white-space:nowrap;max-width:100%}
.nix-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.nix-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.nix-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.nix-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.nix-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.62)}
.nix-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.62)}
.nix-top{position:relative;flex:0 0 auto;padding:10px 14px;border-radius:12px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.nix-top__row{display:flex;align-items:center;gap:10px;min-width:0}
.nix-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.nix-who{min-width:0;flex:1 1 auto}
.nix-who__name{font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.6);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.nix-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
.nix-fact{min-width:0;padding:6px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.10);display:flex;flex-direction:column;gap:1px}
.nix-fact__label{display:flex;align-items:center;gap:4px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-fact__value{font-size:16px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-bar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:9px}
.nix-bar__meta{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:11px;color:rgba(var(--v-theme-on-surface),.42)}
.nix-bar__meta b{font-weight:600;color:rgba(var(--v-theme-on-surface),.62)}
.nix-grid{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(0,.78fr) minmax(0,1.22fr);grid-template-rows:minmax(0,1fr);gap:10px;align-items:stretch}
.nix-grid>*{min-width:0;min-height:0}
.nix-col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.nix-col>.nix-card{flex:0 1 auto;min-height:0}
.nix-col>.nix-card.nix-grow{flex:1 1 auto}
.nix-col:first-child>.nix-card.nix-presc-wrap,.nix-col:first-child>.nix-card.nix-grow{flex:1 1 0;min-height:0}
.nix-col>.nix-card.nix-grow .nix-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:8px 12px 10px}
.nix-scrollshell{position:relative;min-width:0;max-width:100%;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden}
.nix-scroll{overflow-y:auto;overflow-x:hidden;scrollbar-width:none;min-width:0;flex:1 1 auto;min-height:0}
.nix-scroll::-webkit-scrollbar{width:0;height:0;display:none}
.nix-thumbtrack{position:absolute;top:2px;right:2px;bottom:2px;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:3;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.nix-scrollshell--active .nix-thumbtrack{opacity:1;visibility:visible;transition:opacity .12s ease}
.nix-thumb{position:absolute;left:0;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.42);pointer-events:auto;cursor:grab;min-height:16px}
.nix-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.nix-presc-wrap .nix-body{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;padding:8px 12px 10px}
.nix-presc-wrap .nix-scrollshell{flex:1 1 0}
.nix-presc-wrap .nix-table{height:100%}
.nix-presc-wrap .nix-table tbody{height:100%}
.nix-table{width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed}
.nix-table th{text-align:left;font-weight:600;font-size:11px;color:rgba(var(--v-theme-on-surface),.62);padding:6px 6px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.10);white-space:nowrap;position:sticky;top:0;z-index:1;background:rgb(var(--v-theme-surface))}
.nix-table td{padding:6px 6px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);vertical-align:middle;min-width:0}
.nix-table tbody tr:hover{background:rgba(var(--v-theme-on-surface),.035)}
.nix-table tbody tr:last-child td{border-bottom:0}
.nix-ellip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-good{color:rgb(var(--v-theme-success));font-weight:650}
.nix-warn{color:rgb(var(--v-theme-warning));font-weight:650}
.nix-bad{color:rgb(var(--v-theme-error));font-weight:650}
.nix-muted{color:rgba(var(--v-theme-on-surface),.55)}
.nix-sites{display:flex;flex-direction:column;min-height:0}
.nix-sites .nix-scroll{display:flex;flex-direction:column}
.nix-site{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-height:52px;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);cursor:pointer;transition:border-color .12s ease,background .12s ease}
.nix-site:hover{border-color:rgba(var(--v-theme-primary),.45)}
.nix-site--active{border-color:rgb(var(--v-theme-primary));background:rgba(var(--v-theme-primary),.08)}
.nix-site__row{display:flex;align-items:center;gap:6px;min-width:0}
.nix-site__name{font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-site__sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nix-site__link{font-size:10.5px;color:rgb(var(--v-theme-primary));text-decoration:none;flex:0 0 auto}
.nix-tabs{display:flex;gap:5px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:0 0 6px;flex:0 0 auto}
.nix-tabs::-webkit-scrollbar{width:0;height:0;display:none}
.nix-tab{flex:0 0 auto;padding:3px 9px;border-radius:999px;border:1px solid rgba(var(--v-theme-on-surface),.14);font-size:10.5px;font-weight:600;color:rgba(var(--v-theme-on-surface),.68);background:transparent;cursor:pointer;white-space:nowrap}
.nix-tab:hover{border-color:rgba(var(--v-theme-primary),.45)}
.nix-tab--active{border-color:rgb(var(--v-theme-primary));background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary))}
.nix-tab__dot{display:inline-block;width:5px;height:5px;border-radius:50%;background:rgb(var(--v-theme-success));margin-left:4px;vertical-align:middle}
.nix-records .nix-body{padding:8px 12px 10px}
.nix-records .nix-scrollshell{border-top:1px solid rgba(var(--v-theme-on-surface),.10)}
.nix-records .nix-scroll{padding-right:12px}
.nix-records .nix-table{height:100%}
.nix-records .nix-table tbody{height:100%}
.nix-table--inv th:nth-child(1),.nix-table--inv td:nth-child(1){width:27%}
.nix-table--inv th:nth-child(2),.nix-table--inv td:nth-child(2){width:12%}
.nix-table--inv th:nth-child(3),.nix-table--inv td:nth-child(3){width:12%}
.nix-table--inv th:nth-child(4),.nix-table--inv td:nth-child(4){width:10%}
.nix-table--inv th:nth-child(5),.nix-table--inv td:nth-child(5){width:6%}
.nix-table--inv th:nth-child(6),.nix-table--inv td:nth-child(6){width:9%}
.nix-table--inv th:nth-child(7),.nix-table--inv td:nth-child(7){width:6%}
.nix-table--inv th:nth-child(8),.nix-table--inv td:nth-child(8){width:7%}
.nix-table--inv th:nth-child(9),.nix-table--inv td:nth-child(9){width:11%}
.nix-inv__name{color:rgb(var(--v-theme-on-surface));font-size:11.5px;font-weight:600;line-height:1.35}
.nix-inv__sub{display:block;font-size:10px;color:rgba(var(--v-theme-on-surface),.45);line-height:1.3}
.nix-empty{padding:22px 12px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px;flex:1 1 auto;justify-content:center}
.nix-alert{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;line-height:1.45;flex:0 0 auto;background:rgba(var(--v-theme-warning),.12);color:rgb(var(--v-theme-warning))}
@media (max-width:860px){
.nix-root{height:auto!important;flex:0 0 auto}
.nix-grid{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;flex:0 0 auto}
.nix-col>.nix-card.nix-grow,.nix-col:first-child>.nix-card.nix-presc-wrap{flex:0 0 auto}
.nix-scrollshell{flex:0 0 auto}
.nix-presc-wrap .nix-scroll{max-height:200px}
.nix-sites .nix-scroll{max-height:260px}
.nix-records .nix-scroll{max-height:330px}
}
@media (max-width:640px){
.nix-root{gap:8px}
.nix-top{padding:9px 11px}
.nix-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.nix-bar__meta{margin-left:0}
.nix-ico{width:34px;height:34px}
.nix-table th,.nix-table td{padding:5px 6px}
}
`;

  function ensureStyle() {
    if (typeof document === "undefined") return;
    let el = document.getElementById("ni-style");
    if (!el) { el = document.createElement("style"); el.id = "ni-style"; document.head.appendChild(el); }
    el.textContent = CSS + STATS_CSS;
  }

  function textOf(value, fallback) {
    if (value === null || value === undefined) return fallback === undefined ? "—" : fallback;
    const s = String(value).trim();
    return s || (fallback === undefined ? "—" : fallback);
  }

  function safeUrl(u) {
    const s = String(u || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function healthClass(invitee) {
    const health = invitee && invitee.ratio_health;
    if (health === "excellent" || health === "good") return "ni-green";
    if (health === "warning") return "ni-warning";
    if (health === "danger") return "ni-error";
    return "ni-grey";
  }

  const INVITEE_HEADERS = ["用户名", "邮箱", "上传量", "下载量", "分享率", "做种数", "做种体积", "加成", "最后报告", "状态"];

  function renderInvitees(invitees) {
    if (!Array.isArray(invitees) || !invitees.length) {
      return h("div", { class: "ni-empty" }, "暂无后宫成员数据");
    }
    const head = h("thead", null, [
      h("tr", null, INVITEE_HEADERS.map((name) => h("th", { key: name }, name))),
    ]);
    const body = h("tbody", null, invitees.map((it, idx) => {
      const disabled = String(it.enabled || "").toLowerCase() === "no";
      const statusText = disabled ? "已禁用" : textOf(it.status, "正常");
      const profileUrl = safeUrl(it.profile_url);
      const cols = [
        { label: INVITEE_HEADERS[0], class: "ni-nowrap", content: profileUrl
          ? h("a", { href: profileUrl, target: "_blank", rel: "noopener noreferrer", style: { color: "inherit", textDecoration: "underline" } }, textOf(it.username))
          : textOf(it.username) },
        { label: INVITEE_HEADERS[1], class: "ni-nowrap", content: textOf(it.email) },
        { label: INVITEE_HEADERS[2], class: "ni-nowrap", content: textOf(it.uploaded) },
        { label: INVITEE_HEADERS[3], class: "ni-nowrap", content: textOf(it.downloaded) },
        { label: INVITEE_HEADERS[4], class: "ni-nowrap " + healthClass(it), content: textOf(it.ratio) },
        { label: INVITEE_HEADERS[5], class: "ni-nowrap", content: textOf(it.seeding) },
        { label: INVITEE_HEADERS[6], class: "ni-nowrap", content: textOf(it.seeding_size) },
        { label: INVITEE_HEADERS[7], class: "ni-nowrap", content: textOf(it.seed_bonus !== undefined ? it.seed_bonus : (it.bonus !== undefined ? it.bonus : it.magic)) },
        { label: INVITEE_HEADERS[8], class: "ni-nowrap", content: textOf(it.last_seed_report !== undefined ? it.last_seed_report : it.last_report) },
        { label: INVITEE_HEADERS[9], class: "ni-nowrap " + (disabled ? "ni-error" : "ni-green"), content: statusText },
      ];
      return h("tr", { key: (it.username || "") + "-" + idx }, cols.map((col, ci) => h("td", { key: "c" + ci, class: col.class, "data-label": col.label }, col.content)));
    }));
    return h("div", { class: "ni-table-wrap" }, [h("table", { class: "ni-table ni-table--invitees" }, [head, body])]);
  }

  function statusChip(canInvite, error) {
    const RC = resolveComponent;
    if (error) return h(RC("VChip"), { size: "x-small", color: "error", variant: "tonal" }, { default: () => ["获取失败"] });
    if (canInvite) return h(RC("VChip"), { size: "x-small", color: "success", variant: "tonal" }, { default: () => ["可邀请"] });
    return h(RC("VChip"), { size: "x-small", color: "grey", variant: "tonal" }, { default: () => ["不可邀请"] });
  }

  function renderSite(site) {
    const RC = resolveComponent;
    const siteUrl = safeUrl(site.url);
    const statsParts = [
      "永久邀请 " + (site.permanent_count || 0),
      "临时邀请 " + (site.temporary_count || 0),
      "后宫成员 " + (site.invite_count || 0),
    ];
    if (site.low_ratio) statsParts.push("低分享率 " + site.low_ratio);
    if (site.banned) statsParts.push("已禁用 " + site.banned);
    if (site.no_data) statsParts.push("无数据 " + site.no_data);
    const extraParts = [];
    if (site.is_mteam) {
      if (site.user_role) extraParts.push("用户等级 " + site.user_role);
      if (site.bonus) extraParts.push("魔力值 " + Number(site.bonus).toFixed(1));
      if (site.mt_buyable) extraParts.push("可购买临时邀请 " + site.mt_buyable);
    } else if (site.bonus) {
      extraParts.push("魔力值 " + Number(site.bonus).toFixed(1));
      if (site.can_buy_permanent) extraParts.push("可购买永久 " + site.can_buy_permanent);
      if (site.can_buy_temporary) extraParts.push("可购买临时 " + site.can_buy_temporary);
    }
    return h(RC("VCard"), { variant: "outlined", rounded: "lg", class: "ni-site", key: site.site }, {
      default: () => [
        h(RC("VCardText"), null, {
          default: () => [
            h("div", { class: "ni-site-head" }, [
              h("span", { class: "ni-site-name" }, site.site),
              statusChip(site.can_invite, site.error),
              siteUrl ? h("a", { href: siteUrl, target: "_blank", rel: "noopener noreferrer", style: { fontSize: "12px", color: "inherit", textDecoration: "underline" } }, "打开站点") : null,
              site.last_update ? h("span", { class: "ni-pill" }, "更新 " + site.last_update) : null,
            ]),
            site.reason ? h("div", { class: "ni-site-reason", style: { marginTop: "4px" } }, "说明：" + site.reason) : null,
            h("div", { class: "ni-site-stats" }, statsParts.map((t, i) => h("span", { key: "s" + i }, t))),
            extraParts.length ? h("div", { class: "ni-site-stats" }, extraParts.map((t, i) => h("span", { key: "e" + i }, t))) : null,
            site.is_mteam ? h("div", { class: "ni-site-stats", style: { opacity: 0.7 } }, "M-Team 每 80000 魔力可购买一个临时邀请") : null,
            renderInvitees(site.invitees),
          ],
        }),
      ],
    });
  }

  const NiView = defineComponent({
    name: "NiView",
    props: { compact: { type: Boolean, default: false }, scrollBody: { type: Boolean, default: false } },
    setup(props) {
      const RC = resolveComponent;
      const mobile = useMobile(640);
      const loading = ref(false);
      const refreshing = ref(false);
      const error = ref("");
      const message = ref("");
      const payload = ref({});
      let pollTimer = null;
      let pollResolve = null;
      let disposed = false;

      const summary = computed(() => payload.value.summary || {});
      const sites = computed(() => Array.isArray(payload.value.sites) ? payload.value.sites : []);
      const prescription = computed(() => payload.value.prescription || { total: {}, details: [] });
      const dataRefreshing = computed(() => !!payload.value.refreshing);

      function cancelPoll() {
        if (pollTimer) {
          clearTimeout(pollTimer);
          pollTimer = null;
        }
        if (pollResolve) {
          const resolve = pollResolve;
          pollResolve = null;
          resolve();
        }
      }

      function sleep(ms) {
        return new Promise((resolve) => {
          if (disposed) {
            resolve();
            return;
          }
          pollResolve = resolve;
          pollTimer = setTimeout(() => {
            pollTimer = null;
            pollResolve = null;
            resolve();
          }, ms);
        });
      }

      async function load(silent) {
        if (disposed) return;
        if (!silent) loading.value = true;
        try {
          const res = await api("page", { method: "GET" });
          if (disposed) return;
          payload.value = (res && res.data) || {};
          refreshing.value = !!payload.value.refreshing;
          error.value = payload.value.last_error || "";
        } catch (e) {
          if (!disposed && !silent) error.value = String((e && e.message) || e || "加载失败");
        } finally {
          if (!disposed && !silent) loading.value = false;
        }
      }

      async function doRefresh() {
        if (refreshing.value || disposed) return;
        refreshing.value = true;
        error.value = "";
        message.value = "已提交刷新任务…";
        try {
          const res = await api("refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          if (disposed) return;
          if (res && res.success === false) {
            message.value = "";
            error.value = res.message || "刷新失败";
            return;
          }
          message.value = (res && res.message) || "已开始刷新";
          const started = Date.now();
          for (let i = 0; i < 70; i++) {
            await sleep(1500);
            if (disposed) return;
            await load(true);
            if (disposed) return;
            if (!refreshing.value) break;
            if (Date.now() - started > 105000) break;
          }
          if (!disposed) {
            message.value = "" + new Date().toLocaleTimeString() + " 已更新";
          }
        } catch (e) {
          if (!disposed) {
            message.value = "";
            error.value = String((e && e.message) || e || "刷新失败");
          }
        } finally {
          if (!disposed) refreshing.value = false;
        }
      }

      async function copyPrescription() {
        const text = payload.value.prescription_text || "";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            message.value = "药单已复制";
            return;
          }
        } catch (e) { /* 非安全上下文回退 execCommand */ }
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand && document.execCommand("copy");
          document.body.removeChild(ta);
          message.value = ok ? "药单已复制" : "复制失败，请手动选择文本复制";
        } catch (e) {
          message.value = "复制失败，请手动选择文本复制";
        }
      }

      onMounted(() => { ensureStyle(); load(false); });
      if (typeof onUnmounted === "function") {
        onUnmounted(() => {
          disposed = true;
          cancelPoll();
        });
      }

      function renderCards() {
        const s = summary.value;
        const items = [
          { title: "站点数量", value: s.sites || 0, cls: "" },
          { title: "后宫成员", value: s.invitees || 0, cls: "" },
          { title: "永久邀请", value: s.permanent || 0, cls: "" },
          { title: "临时邀请", value: s.temporary || 0, cls: "" },
          { title: "低分享率", value: s.low_ratio || 0, cls: "ni-warn" },
          { title: "已禁用", value: s.banned || 0, cls: "ni-danger" },
          { title: "无数据", value: s.no_data || 0, cls: "ni-muted" },
        ];
        return h("div", { class: "ni-cards" }, items.map((it) => h(RC("VCard"), { key: it.title, variant: "tonal", class: "ni-card " + it.cls }, {
          default: () => [
            h(RC("VCardText"), null, {
              default: () => [
                h("div", { class: "ni-card-title" }, it.title),
                h("div", { class: "ni-card-value" }, String(it.value)),
              ],
            }),
          ],
        })));
      }

      function renderPrescription() {
        const presc = prescription.value || {};
        const total = presc.total || {};
        const details = Array.isArray(presc.details) ? presc.details : [];
        const rows = details.length ? details.map((d) => h("tr", { key: d.site }, [
          h("td", null, d.site),
          h("td", { class: "ni-nowrap" }, d.error ? "获取失败" : String(d.remain || 0)),
          h("td", { class: "ni-nowrap" }, d.error ? d.error : String(d.can_buy || 0)),
        ])) : [h("tr", { key: "__empty" }, [h("td", { colspan: 3, class: "ni-empty" }, "暂无药单数据")])];
        return h(RC("VCard"), { variant: "outlined", rounded: "lg" }, {
          default: () => [
            h(RC("VCardText"), null, {
              default: () => [
                h("div", { class: "ni-presc" }, [
                  h("div", { class: "ni-presc-head" }, [
                    h("strong", { style: { fontSize: "14px" } }, "药单信息"),
                    h("span", { class: "ni-pill" }, "总剩余: " + (total.remain || 0)),
                    h("span", { class: "ni-pill" }, "总可购买: " + (total.can_buy || 0)),
                    total.failed ? h("span", { class: "ni-pill ni-error" }, "失败: " + total.failed) : null,
                    h(RC("VBtn"), { size: "x-small", variant: "tonal", prependIcon: "mdi-content-copy", onClick: copyPrescription }, { default: () => ["复制药单"] }),
                    h(RC("VBtn"), { size: "x-small", variant: "tonal", prependIcon: "mdi-refresh", loading: refreshing.value, disabled: refreshing.value, onClick: () => load(false) }, { default: () => ["重新加载"] }),
                  ]),
                  h("div", { class: "ni-table-wrap" }, [
                    h("table", { class: "ni-table ni-table--presc", style: { minWidth: "420px" } }, [
                      h("thead", null, [h("tr", null, [h("th", null, "站点"), h("th", null, "剩余"), h("th", null, "可购买")])]),
                      h("tbody", null, rows),
                    ]),
                  ]),
                ]),
              ],
            }),
          ],
        });
      }

      function headerBlock() {
        const s = summary.value;
        const refreshBtn = h(RC("VBtn"), { size: "small", variant: "flat", color: "primary", rounded: "lg", prependIcon: "mdi-refresh", loading: refreshing.value || dataRefreshing.value, disabled: refreshing.value || dataRefreshing.value, onClick: doRefresh }, { default: () => ["刷新数据"] });
        const statusText = "共 " + (s.sites || 0) + " 个站点，最后更新: " + (payload.value.last_update || "未刷新");
        return [
          h(RC("VCardText"), { style: { flex: "0 0 auto", display: "flex", flexDirection: "column", gap: mobile.value ? "8px" : "10px", padding: mobile.value ? "8px 10px 0" : undefined } }, {
            default: () => [
              mobile.value
                ? h("div", { class: "ni-toolbar" }, [
                    h("div", { class: "ni-statusline" }, statusText),
                    h("div", { class: "ni-actions" }, [
                      message.value ? h("span", { style: { fontSize: "11px", opacity: .75, whiteSpace: "nowrap" } }, message.value) : null,
                      refreshBtn,
                    ]),
                  ])
                : h("div", { class: "ni-toolbar" }, [
                    h("div", { class: "ni-actions" }, [
                      h(RC("VAlert"), { type: "info", variant: "tonal", density: "compact", style: { flex: "1 1 auto" } }, {
                        default: () => [statusText],
                      }),
                    ]),
                    h("div", { class: "ni-actions" }, [
                      message.value ? h("span", { style: { fontSize: "12px", opacity: .75 } }, message.value) : null,
                      refreshBtn,
                    ]),
                  ]),
              renderCards(),
              renderPrescription(),
              error.value ? h(RC("VAlert"), { type: "warning", variant: "tonal", density: "compact" }, { default: () => [error.value] }) : null,
            ],
          }),
        ];
      }

      function siteList() {
        if (loading.value && !sites.value.length) {
          return [h("div", { class: "ni-empty" }, "正在加载后宫数据…")];
        }
        if (!sites.value.length) {
          return [h("div", { class: "ni-empty" }, "暂无数据，请在配置中选择要管理的站点并运行一次（或点击上方「刷新数据」）")];
        }
        return sites.value.map(renderSite);
      }

      return () => {
        ensureStyle();
        if (props.scrollBody) {
          return h("div", { class: "ni-root ni-fill" }, [
            h("div", { class: "ni-fixed" }, headerBlock()),
            h("div", { class: "ni-scroll" }, siteList()),
          ]);
        }
        return h("div", { class: "ni-root" }, [
          h("div", null, headerBlock()),
          ...siteList(),
        ]);
      };
    },
  });

  const NiPanel = defineComponent({
    name: "NiPanel",
    props: { context: { type: Object, required: false } },
    setup() {
      const RC = resolveComponent;
      const data = ref({});
      const error = ref("");
      async function load() {
        try {
          const res = await api("dashboard", { method: "GET" });
          data.value = (res && res.data) || {};
          error.value = "";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载失败");
        }
      }
      onMounted(() => { ensureStyle(); load(); });
      return () => {
        const summary = data.value.summary || {};
        const presc = data.value.prescription || {};
        const total = presc.total || {};
        const details = Array.isArray(presc.details) ? presc.details : [];
        return h("div", { class: "ni-dash" }, [
          h("div", { class: "ni-toolbar" }, [
            h("strong", { style: { fontSize: "14px" } }, "后宫管理系统"),
            h(RC("VBtn"), { size: "x-small", variant: "text", icon: "mdi-refresh", onClick: load }),
          ]),
          h("div", { class: "ni-site-stats", style: { marginTop: 0 } }, [
            h("span", null, "站点 " + (summary.sites || 0)),
            h("span", null, "成员 " + (summary.invitees || 0)),
            h("span", null, "永久邀请 " + (summary.permanent || 0)),
            h("span", null, "临时邀请 " + (summary.temporary || 0)),
            summary.low_ratio ? h("span", { class: "ni-warning" }, "低分享率 " + summary.low_ratio) : null,
            summary.banned ? h("span", { class: "ni-error" }, "禁用 " + summary.banned) : null,
          ]),
          h("div", { class: "ni-site-stats", style: { marginTop: 0 } }, [
            h("span", { class: "ni-pill" }, "总剩余: " + (total.remain || 0)),
            h("span", { class: "ni-pill" }, "总可购买: " + (total.can_buy || 0)),
            total.failed ? h("span", { class: "ni-pill ni-error" }, "失败: " + total.failed) : null,
            data.value.last_update ? h("span", { style: { fontSize: "12px", opacity: .65 } }, "更新: " + data.value.last_update) : null,
          ]),
          error.value ? h("div", { class: "ni-error", style: { fontSize: "12px" } }, error.value) : null,
          details.length ? h("div", { class: "ni-table-wrap" }, [
            h("table", { class: "ni-table ni-table--presc", style: { minWidth: "320px" } }, [
              h("thead", null, [h("tr", null, [h("th", null, "站点"), h("th", null, "剩余"), h("th", null, "可购买")])]),
              h("tbody", null, details.map((d) => h("tr", { key: d.site }, [
                h("td", null, d.site),
                h("td", { class: "ni-nowrap" }, d.error ? "获取失败" : String(d.remain || 0)),
                h("td", { class: "ni-nowrap" }, d.error ? d.error : String(d.can_buy || 0)),
              ]))),
            ]),
          ]) : null,
        ]);
      };
    },
  });

  const NiStatistics = defineComponent({
    name: "NiStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const ui = sdk.ui.components;
      const tokens = sdk.ui.tokens;
      const VIcon = resolveComponent("VIcon");
      const mobile = useMobile(640);
      const payload = ref({});
      const loading = ref(false);
      const refreshing = ref(false);
      const error = ref("");
      const message = ref("");
      const selectedSite = ref("");
      let pollTimer = null;
      let pollResolve = null;
      let disposed = false;

      const prescScroll = ref(null);
      const prescThumb = ref(0);
      const prescThumbH = ref(100);
      const siteScroll = ref(null);
      const siteThumb = ref(0);
      const siteThumbH = ref(100);
      const invScroll = ref(null);
      const invThumb = ref(0);
      const invThumbH = ref(100);

      function icon(name, size) {
        return h(VIcon, { icon: name, size: size || 15 });
      }
      function chip(text, color) {
        return h("span", { class: "nix-chip nix-chip--" + (color || "default") }, text);
      }
      function fmtTime(text) {
        const s = String(text || "");
        return s.length >= 16 ? s.slice(5, 16) : (s || "—");
      }
      function healthClass(invitee) {
        const hval = invitee && invitee.ratio_health;
        if (hval === "excellent" || hval === "good") return "nix-good";
        if (hval === "warning") return "nix-warn";
        if (hval === "danger") return "nix-bad";
        return "nix-muted";
      }
      function statusChip(site) {
        if (site.error) return chip("获取失败", "error");
        if (site.can_invite) return chip("可邀请", "success");
        return chip("不可邀请", "default");
      }

      function updateThumb(el, topRef, hRef) {
        if (!el) return;
        const visible = el.clientHeight;
        const total = el.scrollHeight;
        if (total <= visible + 1) { topRef.value = 0; hRef.value = 0; return; }
        const ratio = visible / total;
        hRef.value = Math.max(18, Math.min(100, ratio * 100));
        const maxScroll = total - visible;
        const pct = maxScroll > 0 ? el.scrollTop / maxScroll : 0;
        topRef.value = pct * (100 - hRef.value);
      }
      function scrollEl(ev, fallbackRef) {
        const t = ev && (ev.currentTarget || ev.target);
        return (t && typeof t.scrollTop === "number") ? t : (fallbackRef && fallbackRef.value) || null;
      }
      const thumbTimers = new WeakMap();
      const activeThumbTimers = new Set();
      function showThumb(el) {
        const shell = el && typeof el.closest === "function" ? el.closest(".nix-scrollshell") : null;
        if (!shell || !shell.classList) return;
        shell.classList.add("nix-scrollshell--active");
        const prev = thumbTimers.get(shell);
        if (prev) { clearTimeout(prev); activeThumbTimers.delete(prev); }
        const timer = setTimeout(() => {
          shell.classList.remove("nix-scrollshell--active");
          thumbTimers.delete(shell);
          activeThumbTimers.delete(timer);
        }, 900);
        thumbTimers.set(shell, timer);
        activeThumbTimers.add(timer);
      }
      function onPrescScroll(ev) { const el = scrollEl(ev, prescScroll); updateThumb(el, prescThumb, prescThumbH); showThumb(el); }
      function onSiteScroll(ev) { const el = scrollEl(ev, siteScroll); updateThumb(el, siteThumb, siteThumbH); showThumb(el); }
      function onInvScroll(ev) { const el = scrollEl(ev, invScroll); updateThumb(el, invThumb, invThumbH); showThumb(el); }
      function thumbDrag(ev, elRef, topRef, hRef) {
        const el = elRef && elRef.value;
        const track = ev && ev.currentTarget && ev.currentTarget.parentElement;
        if (!el || !track) return;
        ev.preventDefault();
        showThumb(el);
        const rect = track.getBoundingClientRect();
        if (!rect.height) return;
        const startY = (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY) || 0;
        const startTop = topRef.value || 0;
        const move = (e2) => {
          const y = (e2.touches && e2.touches[0] ? e2.touches[0].clientY : e2.clientY) || 0;
          const deltaPct = ((y - startY) / rect.height) * 100;
          const maxTop = Math.max(0, 100 - (hRef.value || 10));
          const next = Math.max(0, Math.min(maxTop, startTop + deltaPct));
          const maxScroll = el.scrollHeight - el.clientHeight;
          el.scrollTop = maxScroll > 0 ? (next / maxTop) * maxScroll : 0;
          updateThumb(el, topRef, hRef);
          showThumb(el);
        };
        const end = () => {
          showThumb(el);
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
      function scrollThumbStyle(topRef, hRef) {
        return { top: topRef.value + "%", height: hRef.value + "%", display: hRef.value > 0 ? null : "none" };
      }
      function refreshThumbs() {
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => {
            updateThumb(prescScroll.value, prescThumb, prescThumbH);
            updateThumb(siteScroll.value, siteThumb, siteThumbH);
            updateThumb(invScroll.value, invThumb, invThumbH);
          });
        }
      }
      function thumbTrack(elRef, topRef, hRef) {
        return h("div", { class: "nix-thumbtrack" }, [
          h("div", {
            class: "nix-thumb", style: scrollThumbStyle(topRef, hRef),
            onMousedown: (ev) => thumbDrag(ev, elRef, topRef, hRef),
            onTouchstart: (ev) => thumbDrag(ev, elRef, topRef, hRef),
          }),
        ]);
      }

      function cancelPoll() {
        if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
        if (pollResolve) { const resolve = pollResolve; pollResolve = null; resolve(); }
      }
      function sleep(ms) {
        return new Promise((resolve) => {
          if (disposed) { resolve(); return; }
          pollResolve = resolve;
          pollTimer = setTimeout(() => { pollTimer = null; pollResolve = null; resolve(); }, ms);
        });
      }
      async function load(silent) {
        if (disposed) return;
        if (!silent) loading.value = true;
        try {
          const res = await api("page", { method: "GET" });
          if (disposed) return;
          payload.value = (res && res.data) || {};
          refreshing.value = !!payload.value.refreshing;
          error.value = payload.value.last_error || "";
        } catch (e) {
          if (!disposed && !silent) error.value = String((e && e.message) || e || "加载失败");
        } finally {
          if (!disposed && !silent) loading.value = false;
        }
      }
      async function doRefresh() {
        if (refreshing.value || disposed) return;
        refreshing.value = true;
        error.value = "";
        message.value = "已提交刷新任务…";
        try {
          const res = await api("refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          if (disposed) return;
          if (res && res.success === false) {
            message.value = "";
            error.value = res.message || "刷新失败";
            return;
          }
          message.value = (res && res.message) || "已开始刷新";
          const started = Date.now();
          for (let i = 0; i < 70; i++) {
            await sleep(1500);
            if (disposed) return;
            await load(true);
            if (disposed) return;
            if (!refreshing.value) break;
            if (Date.now() - started > 105000) break;
          }
          if (!disposed) message.value = new Date().toLocaleTimeString() + " 已更新";
        } catch (e) {
          if (!disposed) { message.value = ""; error.value = String((e && e.message) || e || "刷新失败"); }
        } finally {
          if (!disposed) refreshing.value = false;
        }
      }
      async function copyPrescription() {
        const text = payload.value.prescription_text || "";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            message.value = "药单已复制";
            return;
          }
        } catch (e) { /* 非安全上下文回退 */ }
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand && document.execCommand("copy");
          document.body.removeChild(ta);
          message.value = ok ? "药单已复制" : "复制失败，请手动选择文本复制";
        } catch (e) {
          message.value = "复制失败，请手动选择文本复制";
        }
      }

      onMounted(() => {
        ensureStyle();
        load(false);
        refreshThumbs();
        if (typeof window !== "undefined") window.addEventListener("resize", refreshThumbs);
      });
      if (typeof onUnmounted === "function") onUnmounted(() => {
        disposed = true;
        cancelPoll();
        activeThumbTimers.forEach((t) => clearTimeout(t));
        activeThumbTimers.clear();
        if (typeof window !== "undefined") window.removeEventListener("resize", refreshThumbs);
      });
      if (typeof watch === "function") {
        try {
          watch(() => {
            const d = payload.value || {};
            const presc = ((d.prescription && d.prescription.details) || []).length;
            const sitesLen = (d.sites || []).length;
            const invLen = (d.sites || []).reduce((n, s) => n + ((s && s.invitees && s.invitees.length) || 0), 0);
            return presc + ":" + sitesLen + ":" + invLen + ":" + selectedSite.value;
          }, () => refreshThumbs(), { flush: "post" });
        } catch (e) {}
      }

      function activeSite(sites) {
        const picked = sites.find((s) => s.site === selectedSite.value);
        if (picked) return picked;
        return sites.find((s) => (s.invitees || []).length) || sites[0] || null;
      }

      function renderTop(snap) {
        const s = snap.summary || {};
        const presc = (snap.prescription && snap.prescription.total) || {};
        const busy = refreshing.value || !!snap.refreshing;
        const facts = [
          { label: "站点数量", value: s.sites || 0, hint: "已纳入管理" },
          { label: "后宫成员", value: s.invitees || 0, hint: "邀请入站" },
          { label: "永久邀请", value: s.permanent || 0, hint: "剩余名额" },
          { label: "临时邀请", value: s.temporary || 0, hint: "可购买 " + (presc.can_buy || 0) },
        ];
        return h("div", { class: "nix-top" }, [
          h("div", { class: "nix-top__row" }, [
            h("div", { class: "nix-ico" }, [icon("mdi-account-group-outline", 20)]),
            h("div", { class: "nix-who" }, [
              h("div", { class: "nix-who__name" }, "后宫管理系统"),
              h("div", { class: "nix-chips" }, [
                chip(busy ? "刷新中…" : "最后更新 " + fmtTime(snap.last_update), busy ? "warning" : "success"),
                chip("总剩余 " + (presc.remain || 0), "primary"),
                presc.failed ? chip("失败 " + presc.failed, "error") : null,
                message.value ? chip(message.value, "info") : null,
              ]),
            ]),
          ]),
          h("div", { class: "nix-strip" }, facts.map((f) => h("div", { class: "nix-fact" }, [
            h("div", { class: "nix-fact__label" }, f.label),
            h("div", { class: "nix-fact__value" }, String(f.value)),
            h("div", { class: "nix-fact__hint" }, f.hint),
          ]))),
          h("div", { class: "nix-bar" }, [
            h(ui.Button, { size: "x-small", variant: "tonal", color: "primary", prependIcon: "mdi-refresh", loading: busy, disabled: busy, onClick: doRefresh }, () => "刷新数据"),
            h(ui.Button, { size: "x-small", variant: "tonal", prependIcon: "mdi-content-copy", onClick: copyPrescription }, () => "复制药单"),
            h(ui.Button, { size: "x-small", variant: "tonal", prependIcon: "mdi-reload", loading: loading.value, onClick: () => load(false) }, () => "重新加载"),
            h("div", { class: "nix-bar__meta" }, [
              h("span", null, "低分享率 ", h("b", null, s.low_ratio || 0)),
              h("span", null, "已禁用 ", h("b", null, s.banned || 0)),
              h("span", null, "无数据 ", h("b", null, s.no_data || 0)),
              h("span", null, "失败 ", h("b", null, presc.failed || 0)),
            ]),
          ]),
        ]);
      }

      function renderPrescription(snap) {
        const presc = snap.prescription || {};
        const total = presc.total || {};
        const details = (presc.details || []).slice(0, 50);
        return h("div", { class: "nix-card nix-presc-wrap" }, [
          h("div", { class: "nix-head" }, [
            h("span", { class: "nix-head__icon" }, [icon("mdi-clipboard-list-outline", 14)]),
            h("span", { class: "nix-head__title" }, "药单信息"),
            h("div", { class: "nix-spacer" }),
            chip("剩余 " + (total.remain || 0), "primary"),
            chip("可购 " + (total.can_buy || 0), "success"),
          ]),
          h("div", { class: "nix-body" }, [
            h("div", { class: "nix-scrollshell" }, [
              h("div", {
                class: "nix-scroll", ref: prescScroll, tabIndex: 0,
                onScroll: onPrescScroll, onWheel: onPrescScroll,
              }, details.length
                ? [h("table", { class: "nix-table" }, [
                    h("thead", null, [h("tr", null, [
                      h("th", null, "站点"),
                      h("th", null, "剩余"),
                      h("th", null, "可购买"),
                    ])]),
                    h("tbody", null, details.map((d, i) => h("tr", { key: (d.site || "") + "-" + i }, [
                      h("td", { class: "nix-ellip", title: String(d.site || "-") }, String(d.site || "-")),
                      h("td", { class: "nix-ellip" }, d.error ? "获取失败" : String(d.remain || 0)),
                      h("td", { class: "nix-ellip", title: String(d.error || d.can_buy || 0) }, d.error ? "—" : String(d.can_buy || 0)),
                    ]))),
                  ])]
                : [h("div", { class: "nix-empty" }, "暂无药单数据")]),
              thumbTrack(prescScroll, prescThumb, prescThumbH),
            ]),
          ]),
        ]);
      }

      function renderSites(snap, sites, current) {
        return h("div", { class: "nix-card nix-grow" }, [
          h("div", { class: "nix-head" }, [
            h("span", { class: "nix-head__icon" }, [icon("mdi-domain", 14)]),
            h("span", { class: "nix-head__title" }, "站点状态"),
            h("div", { class: "nix-spacer" }),
            chip("共 " + sites.length + " 个 · 点击查看", "outline"),
          ]),
          h("div", { class: "nix-body" }, [
            h("div", { class: "nix-scrollshell" }, [
              h("div", {
                class: "nix-scroll nix-sites", ref: siteScroll, tabIndex: 0,
                onScroll: onSiteScroll, onWheel: onSiteScroll,
              }, sites.length ? sites.map((s) => {
                const url = safeUrl(s.url);
                const parts = [
                  "永久 " + (s.permanent_count || 0),
                  "临时 " + (s.temporary_count || 0),
                  "成员 " + (s.invite_count || 0),
                ];
                if (s.low_ratio) parts.push("低分享率 " + s.low_ratio);
                if (s.banned) parts.push("禁用 " + s.banned);
                if (s.no_data) parts.push("无数据 " + s.no_data);
                if (s.bonus) parts.push("魔力 " + Number(s.bonus).toFixed(1));
                if (s.mt_buyable) parts.push("可购 " + s.mt_buyable);
                return h("div", {
                  key: String(s.site || ""),
                  class: "nix-site" + (current && current.site === s.site ? " nix-site--active" : ""),
                  onClick: () => { selectedSite.value = s.site; },
                }, [
                  h("div", { class: "nix-site__row" }, [
                    h("span", { class: "nix-site__name" }, String(s.site || "-")),
                    statusChip(s),
                    h("div", { class: "nix-spacer" }),
                    url ? h("a", {
                      class: "nix-site__link", href: url, target: "_blank", rel: "noopener noreferrer",
                      onClick: (ev) => { ev.stopPropagation(); },
                    }, "打开") : null,
                  ]),
                  h("div", { class: "nix-site__sub", title: String(s.reason || "") }, String(s.reason || (s.error ? "获取失败" : "—"))),
                  h("div", { class: "nix-site__sub", title: parts.join(" · ") }, parts.join(" · ")),
                ]);
              }) : [h("div", { class: "nix-empty" }, "暂无站点数据")]),
              thumbTrack(siteScroll, siteThumb, siteThumbH),
            ]),
          ]),
        ]);
      }

      function renderInvitees(snap, sites, current) {
        const inv = (current && current.invitees) || [];
        const isMobile = mobile.value;
        const headers = isMobile
          ? ["用户名", "分享率", "状态"]
          : ["用户名 / 邮箱", "上传量", "下载量", "分享率", "做种", "做种体积", "加成", "最后报告", "状态"];
        const cols = isMobile
          ? [
              { cls: "", content: (it) => h("a", {
                href: safeUrl(it.profile_url) || undefined, target: "_blank", rel: "noopener noreferrer",
                style: { color: "inherit", textDecoration: "underline" },
              }, textOf(it.username)) },
              { cls: "", content: (it) => h("span", { class: healthClass(it) }, textOf(it.ratio)) },
              { cls: "", content: (it) => String(it.enabled || "").toLowerCase() === "no" ? "已禁用" : textOf(it.status, "正常") },
            ]
          : [
              { cls: "", content: (it) => h("div", null, [
                  h("div", { class: "nix-inv__name nix-ellip", title: String(it.username || "-") }, safeUrl(it.profile_url)
                    ? h("a", { href: safeUrl(it.profile_url), target: "_blank", rel: "noopener noreferrer", style: { color: "inherit", textDecoration: "none" } }, textOf(it.username))
                    : textOf(it.username)),
                  h("span", { class: "nix-inv__sub nix-ellip", title: String(it.email || "-") }, textOf(it.email)),
                ]) },
              { cls: "nix-ellip", content: (it) => textOf(it.uploaded) },
              { cls: "nix-ellip", content: (it) => textOf(it.downloaded) },
              { cls: "nix-ellip", content: (it) => h("span", { class: healthClass(it) }, textOf(it.ratio)) },
              { cls: "nix-ellip", content: (it) => textOf(it.seeding) },
              { cls: "nix-ellip", content: (it) => textOf(it.seeding_size) },
              { cls: "nix-ellip", content: (it) => textOf(it.seed_bonus !== undefined ? it.seed_bonus : (it.bonus !== undefined ? it.bonus : it.magic)) },
              { cls: "nix-ellip", content: (it) => textOf(it.last_seed_report !== undefined ? it.last_seed_report : it.last_report) },
              { cls: "nix-ellip", content: (it) => String(it.enabled || "").toLowerCase() === "no" ? h("span", { class: "nix-bad" }, "已禁用") : h("span", { class: "nix-good" }, textOf(it.status, "正常")) },
            ];
        return h("div", { class: "nix-card nix-grow nix-records" }, [
          h("div", { class: "nix-head" }, [
            h("span", { class: "nix-head__icon" }, [icon("mdi-account-multiple-outline", 14)]),
            h("span", { class: "nix-head__title" }, "后宫成员"),
            h("div", { class: "nix-spacer" }),
            chip(current ? String(current.site) : "未选择站点", "primary"),
            chip("成员 " + inv.length, "outline"),
          ]),
          h("div", { class: "nix-body" }, [
            h("div", { class: "nix-tabs" }, sites.map((s) => h("button", {
              key: String(s.site || ""), type: "button",
              class: "nix-tab" + (current && current.site === s.site ? " nix-tab--active" : ""),
              onClick: () => { selectedSite.value = s.site; },
            }, [
              String(s.site || "-"),
              (s.invitees || []).length ? h("span", { class: "nix-tab__dot" }) : null,
            ]))),
            h("div", { class: "nix-scrollshell" }, [
              h("div", {
                class: "nix-scroll", ref: invScroll, tabIndex: 0,
                onScroll: onInvScroll, onWheel: onInvScroll,
              }, inv.length
                ? [h("table", { class: "nix-table nix-table--inv" }, [
                    h("thead", null, [h("tr", null, headers.map((name, i) => h("th", { key: "h" + i }, name)))]),
                    h("tbody", null, inv.map((it, idx) => h("tr", { key: String(it.username || "") + "-" + idx }, cols.map((col, ci) => h("td", {
                      key: "c" + ci, class: col.cls, title: ci === 0 ? String(it.username || "") : undefined,
                    }, [col.content(it)]))))),
                  ])]
                : [h("div", { class: "nix-empty" }, [
                    icon("mdi-account-off-outline", 26),
                    h("span", null, "该站点暂无后宫成员数据"),
                    current && current.reason ? h("span", { style: { fontSize: "11px", opacity: ".7" } }, String(current.reason)) : null,
                  ])]),
              thumbTrack(invScroll, invThumb, invThumbH),
            ]),
          ]),
        ]);
      }

      return () => {
        ensureStyle();
        const snap = payload.value || {};
        const sites = Array.isArray(snap.sites) ? snap.sites : [];
        const current = activeSite(sites);
        const isMobile = mobile.value;
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const body = [];
        if (loading.value && !sites.length) {
          body.push(h("div", { class: "nix-card nix-loading", style: { padding: "38px 16px", textAlign: "center", fontSize: "13px", color: "rgba(var(--v-theme-on-surface),.62)" } }, "正在加载后宫数据…"));
        } else {
          body.push(renderTop(snap));
          body.push(error.value ? h("div", { class: "nix-alert" }, [icon("mdi-alert-circle-outline", 15), h("span", null, error.value)]) : null);
          body.push(h("div", { class: "nix-grid" }, [
            h("div", { class: "nix-col" }, [renderPrescription(snap), renderSites(snap, sites, current)]),
            h("div", { class: "nix-col" }, [renderInvitees(snap, sites, current)]),
          ]));
        }
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1120,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            class: "nix-dialog-card",
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : "780px",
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
                  h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "后宫管理系统 · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "11px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                    "共 " + (snap.summary && snap.summary.sites || sites.length) + " 个站点 · 后宫成员 " + (snap.summary && snap.summary.invitees || 0) + " 人"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: loading.value, "aria-label": "刷新", onClick: () => load(false) }),
                  h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
                ]),
              ]),
              h("main", {
                style: { flex: "1 1 0", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px 10px 12px" : "12px", display: "flex", flexDirection: "column" },
              }, [h("div", { class: "nix-root" }, body)]),
            ],
          })],
        });
      };
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "nexusinvitee-statistics",
    order: 42,
    component: NiStatistics,
  });


  const __dwWidget = __dwCreateWidget(sdk, {
  id: "nexusinvitee", prefix: "nix", name: "NixDashboardWidget", order: 27,
  title: "后宫管理系统", icon: "mdi-account-group-outline",
  subtitle: (d) => "更新 " + (d.last_update || "-"),
  fetch: () => sdk.request("/plugins/nexusinvitee/api/page"),
  chips: (d) => [{ text: d.refreshing ? "刷新中" : "快照", tone: d.refreshing ? "warning" : "primary" }],
  metrics: (d) => {
    const s = d.summary || {};
    const t = (d.prescription && d.prescription.total) || {};
    return [
      { label: "站点", value: s.sites || 0 },
      { label: "后宫成员", value: s.invitees || 0 },
      { label: "总剩余", value: t.remain || 0, tone: "primary" },
      { label: "总可购买", value: t.can_buy || 0, tone: "success" },
    ];
  },
  rows: (d) => ((d.prescription && d.prescription.details) || []).slice(0, 6).map((x) => ({
    primary: x.site || "-", secondary: x.error ? "获取失败" : "",
    value: x.error ? "—" : ("剩余 " + (x.remain || 0) + " · 可购 " + (x.can_buy || 0)),
    tone: x.error ? "error" : "primary",
  })),
  footer: (d) => "永久邀请 " + ((d.summary && d.summary.permanent) || 0) + " · 临时邀请 " + ((d.summary && d.summary.temporary) || 0),
});
  const __dwOn = __dwConfigGate(sdk, "nexusinvitee");
  sdk.registerContribution({
    pluginId: "nexusinvitee",
    slot: "dashboard.widget",
    key: "nexusinvitee-dashboard",
    order: 27,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
