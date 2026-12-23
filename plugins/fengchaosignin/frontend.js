// CineCircuit frontend extension for the 蜂巢论坛签到 (fengchaosignin) plugin.
// Port of the MoviePilot get_page() dashboard (profile card, radar, stats,
// badges, sign-in calendar, PT life summary and sign-in history table).
const FENGCHAO_CSS = [
  ".fcs-root { display: flex; flex-direction: column; gap: 16px; color: rgb(var(--v-theme-on-surface)); }",
  ".fcs-surface { background-color: rgb(var(--v-theme-surface)); color: rgb(var(--v-theme-on-surface)); border: 1px solid rgba(var(--v-theme-on-surface), 0.12); border-radius: 8px; }",
  ".fcs-glass { background-color: rgba(var(--v-theme-surface), 0.72); color: rgb(var(--v-theme-on-surface)); border: 1px solid rgba(var(--v-theme-on-surface), 0.10); border-radius: 10px; }",
  ".fcs-pa3 { padding: 12px; }",
  ".fcs-row { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); }",
  ".fcs-col-4 { grid-column: span 4; min-width: 0; }",
  ".fcs-col-8 { grid-column: span 8; min-width: 0; }",
  ".fcs-col-12 { grid-column: span 12; min-width: 0; }",
  "@media (max-width: 960px) { .fcs-col-4, .fcs-col-8 { grid-column: span 12; } }",
  ".fcs-identity { display: flex; flex-direction: column; height: 100%; box-sizing: border-box; }",
  ".fcs-identity-top { display: flex; align-items: center; gap: 16px; }",
  ".fcs-avatar { width: 84px; height: 84px; border-radius: 50%; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; background-color: rgba(var(--v-theme-on-surface), 0.08); color: rgb(var(--v-theme-primary)); }",
  ".fcs-avatar--sm { width: 64px; height: 64px; }",
  ".fcs-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }",
  ".fcs-min0 { min-width: 0; flex: 1 1 auto; }",
  ".fcs-name { font-size: 24px; line-height: 1.2; font-weight: 700; overflow-wrap: anywhere; }",
  ".fcs-sub { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); margin-top: 4px; }",
  ".fcs-chips { display: flex; flex-wrap: wrap; align-items: center; margin-top: 8px; }",
  ".fcs-chips--info { margin-top: 0; padding-top: 12px; margin-top: auto; }",
  ".fcs-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 12px; line-height: 1.5; font-weight: 500; margin: 0 4px 4px 0; white-space: nowrap; }",
  ".fcs-chip--tonal-primary { background-color: rgba(var(--v-theme-primary), 0.12); color: rgb(var(--v-theme-primary)); }",
  ".fcs-chip--tonal-success { background-color: rgba(var(--v-theme-success), 0.12); color: rgb(var(--v-theme-success)); }",
  ".fcs-chip--tonal-info { background-color: rgba(var(--v-theme-info), 0.12); color: rgb(var(--v-theme-info)); }",
  ".fcs-chip--tonal-error { background-color: rgba(var(--v-theme-error), 0.12); color: rgb(var(--v-theme-error)); }",
  ".fcs-chip--tonal-default { background-color: rgba(var(--v-theme-on-surface), 0.08); color: rgba(var(--v-theme-on-surface), 0.72); }",
  ".fcs-chip--tonal-purple { background-color: rgba(124, 58, 237, 0.12); color: #7c3aed; }",
  ".fcs-chip--tonal-secondary { background-color: rgba(var(--v-theme-secondary), 0.12); color: rgb(var(--v-theme-secondary)); }",
  ".fcs-chip--outlined { background-color: transparent; border: 1px solid rgba(var(--v-theme-on-surface), 0.24); color: rgb(var(--v-theme-on-surface)); font-weight: 400; }",
  ".fcs-chip--xsmall { padding: 1px 7px; font-size: 11px; }",
  ".fcs-section-title { display: flex; align-items: center; margin-bottom: 8px; }",
  ".fcs-section-title .fcs-title-icon { color: rgb(var(--v-theme-primary)); margin-right: 8px; }",
  ".fcs-title-text { font-weight: 700; }",
  ".fcs-spacer { flex: 1 1 auto; }",
  ".fcs-caption { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); }",
  ".fcs-radar-wrap { position: relative; min-height: 220px; height: 100%; box-sizing: border-box; }",
  ".fcs-radar-panel { position: absolute; top: 4px; right: 4px; bottom: 4px; left: 4px; overflow: hidden; }",
  ".fcs-radar-badge { display: flex; align-items: center; position: absolute; top: 8px; left: 10px; z-index: 1; padding: 2px 8px; border-radius: 99px; background-color: rgba(var(--v-theme-surface), 0.78); border: 1px solid rgba(var(--v-theme-on-surface), 0.10); }",
  ".fcs-radar-badge span { font-weight: 700; font-size: 12px; }",
  ".fcs-radar-center { display: flex; justify-content: center; align-items: center; height: 100%; min-height: 0; }",
  ".fcs-radar-center img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }",
  ".fcs-data { display: flex; flex-direction: column; height: 100%; box-sizing: border-box; }",
  ".fcs-data-body { display: flex; flex: 1 1 auto; flex-direction: column; justify-content: center; }",
  ".fcs-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; }",
  ".fcs-stats--pt { grid-template-columns: 3fr 3fr 2fr 2fr 2fr; }",
  "@media (max-width: 600px) { .fcs-stats--pt { grid-template-columns: repeat(2, minmax(0, 1fr)); } }",
  ".fcs-stat { padding: 4px; min-width: 0; }",
  ".fcs-stat-box { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4px; }",
  ".fcs-stat-top { display: flex; align-items: center; justify-content: center; gap: 4px; }",
  ".fcs-stat-value { font-size: 14px; font-weight: 700; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }",
  ".fcs-stat-label { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); line-height: 1.2; margin-top: 4px; }",
  ".fcs-badge-scroll { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px; max-height: 340px; overflow-y: auto; scrollbar-width: thin; padding-right: 4px; }",
  ".fcs-badge-col { display: flex; flex-direction: column; flex: 1 1 240px; min-width: 240px; gap: 12px; }",
  ".fcs-badge-card { padding: 10px; }",
  ".fcs-badge-cat { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); margin-bottom: 4px; }",
  ".fcs-badge-list { display: flex; flex-wrap: wrap; gap: 8px; }",
  ".fcs-badge-cell { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; box-sizing: border-box; padding: 6px 4px; border-radius: 8px; border: 1px solid rgba(var(--v-theme-on-surface), 0.10); overflow: hidden; flex: 1 1 76px; min-width: 76px; }",
  ".fcs-badge-icon { display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 40px; height: 40px; }",
  ".fcs-badge-icon img { width: 40px; height: 40px; object-fit: contain; display: block; }",
  ".fcs-badge-icon-text { font-size: 26px; line-height: 1; }",
  ".fcs-badge-name { text-align: center; font-size: 11px; line-height: 1.25; margin-top: 3px; max-width: 100%; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-all; }",
  ".fcs-cal-panel { padding: 12px; height: 100%; box-sizing: border-box; }",
  ".fcs-cal-head { display: flex; align-items: center; margin-bottom: 8px; }",
  ".fcs-cal-week { display: flex; justify-content: space-between; margin-bottom: 4px; }",
  ".fcs-cal-week-label { font-size: 12px; text-align: center; color: rgba(var(--v-theme-on-surface), 0.6); width: 14.285%; }",
  ".fcs-cal-cell { display: flex; align-items: center; justify-content: center; width: 14.285%; height: 38px; box-sizing: border-box; }",
  ".fcs-cal-day { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 30px; height: 34px; border-radius: 6px; border: 1px solid rgba(var(--v-theme-on-surface), 0.10); box-sizing: border-box; }",
  ".fcs-cal-day--today { border-color: rgb(var(--v-theme-primary)); }",
  ".fcs-cal-day--success { background-color: rgba(var(--v-theme-success), 0.12); color: rgb(var(--v-theme-success)); border-color: rgba(var(--v-theme-success), 0.28); }",
  ".fcs-cal-day--info { background-color: rgba(var(--v-theme-info), 0.12); color: rgb(var(--v-theme-info)); border-color: rgba(var(--v-theme-info), 0.28); }",
  ".fcs-cal-day--error { background-color: rgba(var(--v-theme-error), 0.12); color: rgb(var(--v-theme-error)); border-color: rgba(var(--v-theme-error), 0.28); }",
  ".fcs-cal-day-num { font-size: 12px; line-height: 1; }",
  ".fcs-cal-reward { font-weight: 700; font-size: 9px; line-height: 1; white-space: nowrap; }",
  ".fcs-cal-legend { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 8px; }",
  ".fcs-cal-legend .fcs-chip { margin: 0; }",
  ".fcs-cal-updated { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); margin-top: 8px; text-align: right; }",
  ".fcs-divider { height: 1px; background-color: rgba(var(--v-theme-on-surface), 0.12); border: 0; margin: 0; }",
  ".fcs-pt-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }",
  ".fcs-pt-head .fcs-chip { margin: 0; }",
  ".fcs-table-card { overflow: hidden; }",
  ".fcs-table-head { display: flex; align-items: center; padding: 12px 16px; }",
  ".fcs-table-title { font-size: 16px; font-weight: 700; }",
  ".fcs-table-scroll { max-height: 520px; overflow: auto; scrollbar-width: thin; }",
  ".fcs-table { width: 100%; min-width: 680px; border-collapse: collapse; font-size: 14px; }",
  ".fcs-table th { text-align: left; font-weight: 500; font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.7); padding: 10px 16px; border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12); white-space: nowrap; position: sticky; top: 0; background-color: rgb(var(--v-theme-surface)); }",
  ".fcs-table td { padding: 10px 16px; border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08); vertical-align: middle; }",
  ".fcs-table tbody tr:hover { background-color: rgba(var(--v-theme-on-surface), 0.04); }",
  ".fcs-table .fcs-chip { margin: 0; }",
  ".fcs-nowrap { white-space: nowrap; }",
  ".fcs-alert { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 6px; font-size: 13px; background-color: rgba(var(--v-theme-info), 0.12); color: rgb(var(--v-theme-info)); }",
  ".fcs-alert--error { background-color: rgba(var(--v-theme-error), 0.12); color: rgb(var(--v-theme-error)); }",
  ".fcs-empty-tip { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); }",
  ".fcs-loading { font-size: 13px; color: rgba(var(--v-theme-on-surface), 0.6); padding: 24px; text-align: center; }",
  "@media (max-width: 600px) {",
  "  .fcs-root { gap: 10px; }",
  "  .fcs-pa3 { padding: 10px; }",
  "  .fcs-identity-top { gap: 12px; }",
  "  .fcs-avatar { width: 64px; height: 64px; }",
  "  .fcs-name { font-size: 20px; }",
  "  .fcs-radar-wrap { min-height: 170px; }",
  "  .fcs-radar-wrap--empty { min-height: 104px; }",
  "  .fcs-radar-panel { top: 0; right: 0; bottom: 0; left: 0; }",
  "  .fcs-badge-scroll { max-height: 300px; gap: 8px; }",
  "  .fcs-badge-col { flex-basis: 100%; min-width: 0; }",
  "  .fcs-section-title { margin-bottom: 6px; }",
  "  .fcs-stats { gap: 0; }",
  "  .fcs-stat { padding: 3px; }",
  "  .fcs-stat-box { padding: 3px; }",
  "  .fcs-table-head { padding: 10px 12px; }",
  "  .fcs-table-title { font-size: 15px; }",
  "  .fcs-table { min-width: 560px; font-size: 13px; }",
  "  .fcs-table th, .fcs-table td { padding: 8px 10px; font-size: 12.5px; }",
  "  .fcs-table-scroll { -webkit-overflow-scrolling: touch; }",
  "  .fcs-cal-panel { padding: 10px; }",
  "  .fcs-cal-cell { height: 34px; }",
  "  .fcs-cal-day { width: 28px; height: 31px; }",
  "}",
].join("\n");

function injectFengchaoStyle() {
  if (typeof document === "undefined") return;
  const id = "fengchaosignin";
  document.querySelector('style[data-cinecircuit-plugin-style="' + id + '"]')?.remove();
  const style = document.createElement("style");
  style.dataset.cinecircuitPluginStyle = id;
  style.textContent = FENGCHAO_CSS;
  document.head.appendChild(style);
}

// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.fcs-dw,.fcs-dw *{box-sizing:border-box}
.fcs-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.fcs-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.fcs-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.fcs-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.fcs-dw-title{min-width:0;flex:0 1 auto}
.fcs-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.fcs-dw-spacer{flex:1 1 auto;min-width:2px}
.fcs-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.fcs-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.fcs-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.fcs-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.fcs-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.fcs-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.fcs-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.fcs-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.fcs-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.fcs-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.fcs-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.fcs-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.fcs-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-shell{position:relative;min-width:0;overflow:hidden}
.fcs-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.fcs-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.fcs-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.fcs-dw-shell--active .fcs-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.fcs-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.fcs-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.fcs-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.fcs-dw-row:last-child{border-bottom:0}
.fcs-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.fcs-dw-text--primary{color:rgb(var(--v-theme-primary))}
.fcs-dw-text--success{color:rgb(var(--v-theme-success))}
.fcs-dw-text--warning{color:rgb(var(--v-theme-warning))}
.fcs-dw-text--error{color:rgb(var(--v-theme-error))}
.fcs-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.fcs-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.fcs-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.fcs-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcs-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.fcs-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.fcs-dw-row__sub{max-width:32%}}
@media(max-width:720px){.fcs-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.fcs-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("fcs").join(prefix);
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
  const { defineComponent, h, ref, computed, onMounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "fengchaosignin";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";
  const FORUM_BASE = "https://fengchao.chat";

  injectFengchaoStyle();

  function safeNonNegativeInt(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.floor(num);
  }

  function formatReward(value) {
    if (value === null || value === undefined || value === "") return "—";
    const num = Number(value);
    if (!Number.isFinite(num)) return String(value);
    if (num === Math.trunc(num)) return String(Math.trunc(num));
    return String(Number(num.toFixed(3)));
  }

  function formatBytes(value) {
    const num = Number.parseInt(String(value === undefined || value === null ? "" : value), 10);
    if (!Number.isFinite(num) || num < 0) return "—";
    const units = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"];
    let amount = num;
    let unit = 0;
    while (amount >= 1024 && unit < units.length - 1) {
      amount /= 1024;
      unit += 1;
    }
    const text = amount.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    return text + " " + units[unit];
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function fmtIso(value) {
    if (!value) return "—";
    const parsed = new Date(String(value));
    if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 16);
    return (
      parsed.getFullYear() +
      "-" + pad2(parsed.getMonth() + 1) +
      "-" + pad2(parsed.getDate()) +
      " " + pad2(parsed.getHours()) +
      ":" + pad2(parsed.getMinutes())
    );
  }

  function assetUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    const text = value.trim();
    if (text.startsWith("data:")) return "";
    if (/^https?:\/\//i.test(text)) {
      try {
        const target = new URL(text);
        if (target.protocol === "http:" && FORUM_BASE.startsWith("https://")) return "";
        return text;
      } catch (err) {
        return "";
      }
    }
    return FORUM_BASE + "/" + text.replace(/^\/+/, "");
  }

  function xmlEscape(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function svgToDataUri(svg) {
    const bytes = new TextEncoder().encode(svg);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return "data:image/svg+xml;base64," + btoa(binary);
  }

  // 与论坛 UserProfileRadarPanel 完全一致的六维雷达 SVG（论坛浅色主题色值）。
  function buildRadarSvg(dimensions) {
    const size = 198;
    const center = size / 2.0;
    const radius = 56.0;
    const labelRadius = 62.0;
    const total = dimensions.length;
    if (!total) return "";

    function radarPoint(index, distance) {
      const angle = (-Math.PI / 2.0) + ((Math.PI * 2.0 * index) / total);
      return [angle, center + Math.cos(angle) * distance, center + Math.sin(angle) * distance];
    }
    function toPoints(points) {
      return points.map((p) => p[1].toFixed(2) + "," + p[2].toFixed(2)).join(" ");
    }

    const parts = [];
    for (let level = 1; level <= 4; level += 1) {
      const ringRadius = radius * (level / 4.0);
      const ringPoints = [];
      for (let i = 0; i < total; i += 1) ringPoints.push(radarPoint(i, ringRadius));
      const fill = level === 4 ? ' fill="#f5f5f5" fill-opacity="0.35"' : ' fill="none"';
      parts.push('<polygon points="' + toPoints(ringPoints) + '" stroke="#e0e0e0" stroke-width="0.9"' + fill + "/>");
    }
    for (let i = 0; i < total; i += 1) {
      const p = radarPoint(i, radius);
      parts.push('<line x1="' + center.toFixed(2) + '" y1="' + center.toFixed(2) + '" x2="' + p[1].toFixed(2) + '" y2="' + p[2].toFixed(2) + '" stroke="#e0e0e0" stroke-width="0.9"/>');
    }
    const valuePoints = [];
    for (let i = 0; i < total; i += 1) {
      const score = Math.min(Math.max(safeNonNegativeInt(dimensions[i].score), 0), 10);
      valuePoints.push(radarPoint(i, (score / 10.0) * radius));
    }
    parts.push('<polygon points="' + toPoints(valuePoints) + '" fill="#141414" fill-opacity="0.08" stroke="#141414" stroke-width="1.5"/>');
    valuePoints.forEach((p) => {
      parts.push('<circle cx="' + p[1].toFixed(2) + '" cy="' + p[2].toFixed(2) + '" r="3" fill="#ffffff" stroke="#141414" stroke-width="1.4"/>');
    });
    parts.push('<circle cx="' + center.toFixed(2) + '" cy="' + center.toFixed(2) + '" r="6" fill="#ffffff" stroke="#e0e0e0" stroke-width="0.9"/>');
    for (let i = 0; i < total; i += 1) {
      const dim = dimensions[i];
      const p = radarPoint(i, labelRadius);
      const angle = p[0];
      const anchor = Math.abs(Math.cos(angle)) < 0.2 ? "middle" : Math.cos(angle) > 0 ? "start" : "end";
      const verticalOffset = Math.sin(angle) > 0.85 ? 8 : Math.sin(angle) < -0.85 ? -3 : 2;
      const scoreText = safeNonNegativeInt(
        dim.displayScore !== undefined && dim.displayScore !== null ? dim.displayScore : dim.score
      );
      const label = xmlEscape((dim.label || "—") + " " + scoreText);
      parts.push('<text x="' + p[1].toFixed(2) + '" y="' + (p[2] + verticalOffset).toFixed(2) + '" text-anchor="' + anchor + '" fill="#6b6b6b" font-size="10" font-weight="600">' + label + "</text>");
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" width="' + size + '" height="' + size + '">' + parts.join("") + "</svg>";
  }

  function chip(text, opts) {
    const o = opts || {};
    const cls = ["fcs-chip"];
    cls.push(o.outlined ? "fcs-chip--outlined" : "fcs-chip--tonal-" + (o.color || "default"));
    if (o.xsmall) cls.push("fcs-chip--xsmall");
    return h("span", { class: cls.join(" "), title: o.title || null }, o.children || [text]);
  }

  const FengchaoSigninPage = defineComponent({
    name: "FengchaoSigninPage",
    setup() {
      const VIcon = resolveComponent("VIcon");
      const loading = ref(true);
      const loadError = ref("");
      const data = ref({
        history: [],
        runs: [],
        status: {},
        snapshot: {},
        lastPushTime: "",
        mpPushEnabled: true,
        webhook: {},
        schedule: {},
      });
      const now = ref(new Date());

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 18, style: style || null });
      }

      async function load() {
        loading.value = true;
        loadError.value = "";
        try {
          const result = await sdk.request(BASE + "page", { method: "GET" });
          if (!result || !result.success) {
            throw new Error((result && result.message) || "加载蜂巢签到数据失败");
          }
          const payload = result.data || {};
          data.value = {
            history: Array.isArray(payload.history) ? payload.history : [],
            runs: Array.isArray(payload.runs) ? payload.runs : [],
            status: payload.status && typeof payload.status === "object" ? payload.status : {},
            snapshot: payload.snapshot && typeof payload.snapshot === "object" ? payload.snapshot : {},
            lastPushTime: payload.lastPushTime || "",
            mpPushEnabled: payload.mpPushEnabled !== false,
            webhook: payload.webhook && typeof payload.webhook === "object" ? payload.webhook : {},
            schedule: payload.schedule && typeof payload.schedule === "object" ? payload.schedule : {},
          };
          now.value = new Date();
        } catch (error) {
          loadError.value = (error && error.message) || "加载蜂巢签到数据失败";
        } finally {
          loading.value = false;
        }
      }

      const status = computed(() => data.value.status || {});
      const account = computed(() => {
        const acc = status.value.account;
        return acc && typeof acc === "object" ? acc : null;
      });
      const checkIn = computed(() => {
        const value = status.value.checkIn;
        return value && typeof value === "object" ? value : {};
      });
      const snapshot = computed(() => data.value.snapshot || {});

      const historyList = computed(() => {
        let history = (data.value.history || []).filter((item) => item && typeof item === "object");
        const acc = account.value;
        if (acc) {
          const byDay = {};
          const order = [];
          history.forEach((item) => {
            const day = String(item.date || "").slice(0, 10);
            if (!day) return;
            if (!byDay[day]) order.push(day);
            byDay[day] = Object.assign({}, item);
          });
          const recent = Array.isArray(acc.recentCheckIns) ? acc.recentCheckIns : [];
          recent.forEach((item) => {
            if (!item || typeof item !== "object") return;
            const day = String(item.date || "").slice(0, 10);
            if (!day) return;
            const existing = byDay[day] || {};
            if (!byDay[day]) order.push(day);
            byDay[day] = Object.assign({}, existing, {
              date: String(existing.date || day),
              status: item.isMakeUp ? "补签" : "已签到",
              reward: safeNonNegativeInt(item.reward),
              failure_count: 0,
              forumVerified: true,
            });
          });
          history = order.map((day) => byDay[day]);
        }
        return history;
      });

      const monthKey = computed(() => {
        const d = now.value;
        return d.getFullYear() + "-" + pad2(d.getMonth() + 1);
      });

      const signedDays = computed(() => {
        const days = {};
        const prefix = monthKey.value;
        historyList.value.forEach((record) => {
          const dateText = String(record.date || "");
          if (!dateText.startsWith(prefix)) return;
          const dayNum = Number.parseInt(dateText.slice(0, 10).split("-")[2], 10);
          if (!Number.isFinite(dayNum)) return;
          const rawStatus = String(record.status || "");
          const tone = rawStatus.includes("失败") ? "error" : rawStatus.includes("已签到") || rawStatus.includes("补签") ? "info" : "success";
          const rewardValue = record.reward !== undefined && record.reward !== null
            ? record.reward
            : record.lastCheckinMoney !== undefined && record.lastCheckinMoney !== null
              ? record.lastCheckinMoney
              : record.money !== undefined && record.money !== null
                ? record.money
                : 0;
          days[dayNum] = { tone: tone, reward: formatReward(rewardValue) };
        });
        return days;
      });

      const calendarWeeks = computed(() => {
        const d = now.value;
        const year = d.getFullYear();
        const month = d.getMonth();
        const firstWeekday = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const weeks = [];
        let current = [];
        for (let i = 0; i < firstWeekday; i += 1) current.push(0);
        for (let day = 1; day <= daysInMonth; day += 1) {
          current.push(day);
          if (current.length === 7) {
            weeks.push(current);
            current = [];
          }
        }
        if (current.length) {
          while (current.length < 7) current.push(0);
          weeks.push(current);
        }
        return weeks;
      });

      const accountState = computed(() => {
        if (!account.value) return "等待同步";
        if (!data.value.mpPushEnabled) return "PT 同步已关闭";
        if (status.value.ptCircle) return "圈内用户";
        if (status.value.active) return "MP 已接通";
        return "等待同步";
      });

      const badgeItems = computed(() => {
        const acc = account.value;
        if (!acc) return [];
        const list = (Array.isArray(acc.badges) ? acc.badges : []).filter((item) => item && typeof item === "object");
        return list.slice().sort((a, b) => {
          const ca = String(a.category || "").trim() || "社区成就";
          const cb = String(b.category || "").trim() || "社区成就";
          return ca < cb ? -1 : ca > cb ? 1 : 0;
        });
      });

      const badgeColumns = computed(() => {
        const grouped = {};
        const categoryOrder = [];
        badgeItems.value.forEach((badge) => {
          const cat = String(badge.category || "").trim() || "社区成就";
          if (!grouped[cat]) {
            grouped[cat] = [];
            categoryOrder.push(cat);
          }
          grouped[cat].push(badge);
        });
        const columns = [[], [], []];
        const colHeights = [0, 0, 0];
        categoryOrder.forEach((cat) => {
          const items = grouped[cat];
          const rows = Math.ceil(items.length / 2);
          const card = { category: cat, items: items };
          let idx = 0;
          for (let i = 1; i < 3; i += 1) {
            if (colHeights[i] < colHeights[idx]) idx = i;
          }
          columns[idx].push(card);
          colHeights[idx] += 26 + 20 + 12 + rows * 78 + Math.max(0, rows - 1) * 8;
        });
        return columns;
      });

      const radarItems = computed(() => {
        const acc = account.value;
        if (!acc) return [];
        return (Array.isArray(acc.radar) ? acc.radar : []).filter((item) => item && typeof item === "object").slice(0, 6);
      });

      const radarImg = computed(() => {
        if (!radarItems.value.length) return "";
        return svgToDataUri(buildRadarSvg(radarItems.value));
      });

      const sortedHistory = computed(() =>
        historyList.value.slice().sort((a, b) => {
          const da = String(a.date || "");
          const db = String(b.date || "");
          return da < db ? 1 : da > db ? -1 : 0;
        })
      );

      const historyRows = computed(() => sortedHistory.value.slice(0, 90));

      const runsList = computed(() => {
        const list = Array.isArray(data.value.runs) ? data.value.runs : [];
        return list
          .filter((item) => item && typeof item === "object")
          .slice()
          .sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")));
      });
      const runsRows = computed(() => runsList.value.slice(0, 20));

      const updateTimeText = computed(() => fmtIso(status.value.cachedAt || data.value.lastPushTime || ""));

      function renderStat(statIcon, label, value, color) {
        return h("div", { class: "fcs-stat" }, [
          h("div", { class: "fcs-stat-box fcs-glass" }, [
            h("div", { class: "fcs-stat-top" }, [
              icon(statIcon, 15, { flexShrink: 0, color: color || "rgb(var(--v-theme-primary))" }),
              h("span", { class: "fcs-stat-value" }, String(value)),
            ]),
            h("div", { class: "fcs-stat-label" }, label),
          ]),
        ]);
      }

      function renderSectionTitle(secIcon, text, extra) {
        return h("div", { class: "fcs-section-title" }, [
          icon(secIcon, "small", { color: "rgb(var(--v-theme-primary))" }),
          h("span", { class: "fcs-title-text" }, text),
          h("div", { class: "fcs-spacer" }),
          extra || null,
        ]);
      }

      function renderIdentity() {
        const acc = account.value;
        if (!acc) {
          return h("div", { class: "fcs-glass fcs-pa3 fcs-identity" }, [
            h("div", { class: "fcs-identity-top" }, [
              h("div", { class: "fcs-avatar fcs-avatar--sm" }, [icon("mdi-puzzle-outline", 34)]),
              h("div", null, [
                h("div", { class: "fcs-name", style: { fontSize: "20px" } }, "蜂巢"),
                h("div", { class: "fcs-sub" }, "等待 MP 专用 Key 完成首次连接"),
              ]),
            ]),
          ]);
        }
        const displayName = String(acc.displayName || acc.username || "蜂巢用户");
        const username = String(acc.username || "—");
        const avatar = assetUrl(acc.avatarPath);
        const avatarNode = avatar
          ? h("img", { src: avatar, alt: displayName, loading: "lazy" })
          : icon("mdi-account", 46);
        const level = safeNonNegativeInt(acc.level);
        const levelName = String(acc.levelName || "");
        const levelIcon = String(acc.levelIcon || "⭐");
        const vipLevel = safeNonNegativeInt(acc.vipLevel);
        const uid = String(acc.uid === undefined || acc.uid === null || acc.uid === "" ? "—" : acc.uid);
        const joinedAt = fmtIso(acc.joinedAt);
        const lastLogin = fmtIso(acc.lastLoginAt);

        const nameChips = [
          chip((levelIcon + " Lv." + level + " " + levelName).trim(), { color: "primary", title: "论坛等级" }),
        ];
        if (vipLevel > 0) {
          nameChips.push(
            chip("", {
              color: "purple",
              title: "VIP 等级",
              children: [icon("mdi-star", 14), h("span", null, "VIP " + vipLevel)],
            })
          );
        }
        nameChips.push(chip(accountState.value, { color: "primary" }));

        function infoChip(iconName, color, text, title) {
          return chip("", {
            outlined: true,
            title: title,
            children: [
              icon(iconName, 14, { color: color }),
              h("span", { class: "fcs-caption" }, text),
            ],
          });
        }

        const infoChips = [
          infoChip("mdi-identifier", "#7c3aed", "UID " + uid, "用户 UID"),
          infoChip("mdi-calendar-check-outline", "#16a34a", "注册 " + joinedAt, "注册时间"),
          infoChip("mdi-clock-outline", "#2563eb", "最后访问 " + lastLogin, "最后访问"),
          infoChip("mdi-trophy-outline", "#ea580c", "勋章 " + badgeItems.value.length, "勋章总数"),
        ];

        return h("div", { class: "fcs-glass fcs-pa3 fcs-identity" }, [
          h("div", { class: "fcs-identity-top" }, [
            h("div", { class: "fcs-avatar" }, [avatarNode]),
            h("div", { class: "fcs-min0" }, [
              h("div", { class: "fcs-name" }, displayName),
              h("div", { class: "fcs-sub" }, "@" + username),
              h("div", { class: "fcs-chips" }, nameChips),
            ]),
          ]),
          h("div", { class: "fcs-chips fcs-chips--info" }, infoChips),
        ]);
      }

      function renderRadar() {
        return h("div", { class: "fcs-radar-wrap" + (radarImg.value ? "" : " fcs-radar-wrap--empty") }, [
          h("div", { class: "fcs-glass fcs-radar-panel" }, [
            h("div", { class: "fcs-radar-badge" }, [
              icon("mdi-radar", "small", { color: "rgb(var(--v-theme-primary))" }),
              h("span", null, "能力画像"),
            ]),
            h("div", { class: "fcs-radar-center" }, [
              radarImg.value
                ? h("img", { src: radarImg.value, alt: "能力画像" })
                : h("div", { class: "fcs-caption", style: { textAlign: "center" } }, "完成首次连接后展示六维画像"),
            ]),
          ]),
        ]);
      }

      function renderStats() {
        const acc = account.value || {};
        function val(key) {
          const v = acc[key];
          return v === undefined || v === null ? "—" : v;
        }
        const cards = [
          renderStat("mdi-star", "积分", val("points"), "#0d9488"),
          renderStat("mdi-file-document-outline", "主题", val("postCount"), "#4f46e5"),
          renderStat("mdi-message-text-outline", "回复", val("commentCount"), "#0891b2"),
          renderStat("mdi-star", "收藏", val("favoriteCount"), "#9333ea"),
          renderStat("mdi-heart-pulse", "获赞", val("likeReceivedCount"), "#db2777"),
          renderStat("mdi-account-multiple-outline", "粉丝", val("followerCount"), "#14b8a6"),
        ];
        return h("div", { class: "fcs-glass fcs-pa3 fcs-data" }, [
          renderSectionTitle("mdi-chart-box-outline", "论坛数据"),
          h("div", { class: "fcs-data-body" }, [h("div", { class: "fcs-stats" }, cards)]),
        ]);
      }

      function renderBadgeIcon(badge) {
        const iconPath = assetUrl(badge.imageUrl) || assetUrl(badge.iconPath);
        if (iconPath) {
          return h("img", { src: iconPath, alt: String(badge.name || "勋章"), loading: "lazy" });
        }
        if (badge.iconText) {
          const iconText = String(badge.iconText);
          if (/^(https?:)?\/\//i.test(iconText)) {
            return icon("mdi-trophy-outline", 32, { color: "rgb(var(--v-theme-primary))" });
          }
          return h("span", { class: "fcs-badge-icon-text" }, iconText);
        }
        return icon("mdi-trophy-outline", 32, { color: "rgb(var(--v-theme-primary))" });
      }

      function renderBadges() {
        const cols = badgeColumns.value;
        const hasBadges = cols.some((col) => col.length > 0);
        const content = hasBadges
          ? cols.map((col) =>
              h(
                "div",
                { class: "fcs-badge-col" },
                col.map((group) =>
                  h("div", { class: "fcs-glass fcs-badge-card", title: group.category }, [
                    h("div", { class: "fcs-badge-cat" }, group.category + " · " + group.items.length),
                    h(
                      "div",
                      { class: "fcs-badge-list" },
                      group.items.map((badge) =>
                        h(
                          "div",
                          {
                            class: "fcs-badge-cell",
                            title: String(badge.description || badge.name || "勋章"),
                          },
                          [
                            h("div", { class: "fcs-badge-icon" }, [renderBadgeIcon(badge)]),
                            h("div", { class: "fcs-badge-name" }, String(badge.name || "勋章")),
                          ]
                        )
                      )
                    ),
                  ])
                )
              )
            )
          : [h("div", { class: "fcs-empty-tip" }, "完成首次连接后展示论坛勋章")];

        return h("div", { class: "fcs-col-8 fcs-pa3" }, [
          renderSectionTitle(
            "mdi-trophy-outline",
            "我的勋章",
            chip(badgeItems.value.length + " 枚", { color: "primary", xsmall: true })
          ),
          h("div", { class: "fcs-badge-scroll" }, content),
        ]);
      }

      function renderCalendar() {
        const d = now.value;
        const weekLabels = ["日", "一", "二", "三", "四", "五", "六"];
        const days = signedDays.value;
        const weeks = calendarWeeks.value;

        const header = h("div", { class: "fcs-cal-week" }, weekLabels.map((label) =>
          h("div", { class: "fcs-cal-week-label" }, label)
        ));

        const weekRows = weeks.map((week) =>
          h(
            "div",
            { class: "fcs-cal-week" },
            week.map((day) => {
              if (day === 0) return h("div", { class: "fcs-cal-cell" });
              const item = days[day];
              const tone = item ? item.tone : null;
              const cls = ["fcs-cal-day"];
              if (tone) cls.push("fcs-cal-day--" + tone);
              else if (day === d.getDate()) cls.push("fcs-cal-day--today");
              const cellContent = [h("div", { class: "fcs-cal-day-num" }, String(day))];
              const reward = item ? item.reward : "";
              if (reward && reward !== "0" && reward !== "—") {
                cellContent.push(h("div", { class: "fcs-cal-reward" }, "+" + reward));
              }
              return h("div", { class: "fcs-cal-cell" }, [h("div", { class: cls.join(" ") }, cellContent)]);
            })
          )
        );

        const streak = safeNonNegativeInt(checkIn.value.currentStreak);
        const legend = h("div", { class: "fcs-cal-legend" }, [
          chip("成功", { color: "success", xsmall: true }),
          chip("已签 / 补签", { color: "info", xsmall: true }),
          chip("未签", { color: "error", xsmall: true }),
          chip("无数据", { color: "default", xsmall: true }),
        ]);

        return h("div", { class: "fcs-col-4 fcs-pa3" }, [
          h("div", { class: "fcs-surface fcs-cal-panel" }, [
            h("div", { class: "fcs-cal-head" }, [
              icon("mdi-calendar-month-outline", "small", { color: "rgb(var(--v-theme-primary))", marginRight: "8px" }),
              h("span", { class: "fcs-title-text" }, d.getFullYear() + " 年 " + (d.getMonth() + 1) + " 月"),
              h("div", { class: "fcs-spacer" }),
              h("span", { class: "fcs-caption" }, Object.keys(days).length + " 天 · 连签 " + streak),
            ]),
            h("hr", { class: "fcs-divider", style: { marginBottom: "8px" } }),
            header,
            ...weekRows,
            legend,
            h("div", { class: "fcs-cal-updated" }, "数据更新：" + updateTimeText.value),
          ]),
        ]);
      }

      function renderPtLife() {
        const snap = snapshot.value;
        if (!snap || Object.keys(snap).length === 0) return null;
        const stats = [
          renderStat("mdi-upload", "上传", formatBytes(snap.totalUpload !== undefined ? snap.totalUpload : "0"), "#10b981"),
          renderStat("mdi-download", "下载", formatBytes(snap.totalDownload !== undefined ? snap.totalDownload : "0"), "#3b82f6"),
          renderStat("mdi-swap-vertical", "分享率", snap.ratio !== undefined && snap.ratio !== null ? snap.ratio : "—", "#f59e0b"),
          renderStat("mdi-seed-outline", "做种", snap.totalSeeding !== undefined && snap.totalSeeding !== null ? snap.totalSeeding : 0, "#14b8a6"),
          renderStat("mdi-database-outline", "做种体积", formatBytes(snap.totalSeedingSize !== undefined ? snap.totalSeedingSize : "0"), "#8b5cf6"),
        ];
        return [
          h("hr", { class: "fcs-divider" }),
          h("div", { class: "fcs-pa3" }, [
            h("div", { class: "fcs-pt-head" }, [
              icon("mdi-chart-box-outline", "small", { color: "rgb(var(--v-theme-primary))" }),
              h("span", { class: "fcs-title-text" }, "PT 人生"),
              chip((snap.siteCount !== undefined && snap.siteCount !== null ? snap.siteCount : 0) + " 个站点", { color: "primary", xsmall: true }),
              h("div", { class: "fcs-spacer" }),
              h("span", { class: "fcs-caption" }, "同步于 " + (data.value.lastPushTime || "—")),
            ]),
            h("div", { class: "fcs-stats fcs-stats--pt" }, stats),
          ]),
        ];
      }

      function renderHistory() {
        if (!historyList.value.length) {
          return h("div", { class: "fcs-alert" }, [
            icon("mdi-information-outline", 18),
            h("span", null, "暂无签到记录"),
          ]);
        }
        const rows = historyRows.value;
        const total = sortedHistory.value.length;
        return h("div", { class: "fcs-surface fcs-table-card" }, [
          h("div", { class: "fcs-table-head" }, [
            icon("mdi-history", "small", { color: "rgb(var(--v-theme-primary))", marginRight: "8px" }),
            h("span", { class: "fcs-table-title" }, "签到记录"),
            h("div", { class: "fcs-spacer" }),
            chip("最近 " + rows.length + " / 共 " + total, { color: "default", xsmall: true }),
          ]),
          h("hr", { class: "fcs-divider" }),
          h("div", { class: "fcs-table-scroll" }, [
            h("table", { class: "fcs-table" }, [
              h("thead", null, [
                h("tr", null, [
                  h("th", null, "时间"),
                  h("th", null, "状态"),
                  h("th", null, "奖励"),
                  h("th", null, "来源"),
                  h("th", null, "同步站点"),
                ]),
              ]),
              h(
                "tbody",
                null,
                rows.map((record) => {
                  const stateText = String(record.status || "未知");
                  const tone = stateText.includes("失败")
                    ? "error"
                    : stateText.includes("已签到") || stateText.includes("补签")
                      ? "info"
                      : "success";
                  const rewardValue = record.reward !== undefined && record.reward !== null
                    ? record.reward
                    : record.lastCheckinMoney !== undefined && record.lastCheckinMoney !== null
                      ? record.lastCheckinMoney
                      : record.money !== undefined && record.money !== null
                        ? record.money
                        : 0;
                  return h("tr", null, [
                    h("td", { class: "fcs-nowrap" }, String(record.date || "")),
                    h("td", null, [chip(stateText, { color: tone })]),
                    h("td", { class: "fcs-nowrap" }, formatReward(rewardValue)),
                    h("td", null, [
                      chip(record.forumVerified ? "论坛记录" : "插件记录", {
                        color: record.forumVerified ? "success" : "secondary",
                        xsmall: true,
                      }),
                    ]),
                    h("td", { class: "fcs-nowrap" }, String(record.siteCount !== undefined && record.siteCount !== null ? record.siteCount : "—")),
                  ]);
                })
              ),
            ]),
          ]),
        ]);
      }

      function renderRuns() {
        if (!runsRows.value.length) return null;
        const rows = runsRows.value;
        return h("div", { class: "fcs-surface fcs-table-card" }, [
          h("div", { class: "fcs-table-head" }, [
            icon("mdi-pulse", "small", { color: "rgb(var(--v-theme-primary))", marginRight: "8px" }),
            h("span", { class: "fcs-table-title" }, "最近运行记录"),
            h("div", { class: "fcs-spacer" }),
            chip("最近 " + rows.length + " / 共 " + runsList.value.length, { color: "default", xsmall: true }),
          ]),
          h("hr", { class: "fcs-divider" }),
          h("div", { class: "fcs-table-scroll" }, [
            h("table", { class: "fcs-table" }, [
              h("thead", null, [
                h("tr", null, [
                  h("th", null, "时间"),
                  h("th", null, "状态"),
                  h("th", null, "摘要"),
                  h("th", null, "触发"),
                ]),
              ]),
              h(
                "tbody",
                null,
                rows.map((record) => {
                  const ok = String(record.status || "ok") !== "failed";
                  const trigger = String(record.trigger || "");
                  const triggerText = { manual: "手动执行", scheduled: "定时执行", event: "事件触发" }[trigger] || trigger || "—";
                  return h("tr", null, [
                    h("td", { class: "fcs-nowrap" }, String(record.time || "")),
                    h("td", null, [chip(ok ? "成功" : "失败", { color: ok ? "success" : "error", xsmall: true })]),
                    h("td", null, String(record.summary || "—")),
                    h("td", { class: "fcs-nowrap" }, triggerText),
                  ]);
                })
              ),
            ]),
          ]),
        ]);
      }

      onMounted(load);

      return () => {
        if (loading.value && !data.value.history.length && !account.value) {
          return h("div", { class: "fcs-root" }, [
            h("div", { class: "fcs-surface fcs-loading" }, "正在读取本地缓存…"),
          ]);
        }
        if (loadError.value && !account.value) {
          return h("div", { class: "fcs-root" }, [
            h("div", { class: "fcs-alert fcs-alert--error" }, [
              icon("mdi-alert-circle-outline", 18),
              h("span", null, loadError.value),
            ]),
          ]);
        }
        return h("div", { class: "fcs-root" }, [
          h("div", { class: "fcs-surface" }, [
            h("div", { class: "fcs-row" }, [
              h("div", { class: "fcs-col-4 fcs-pa3" }, [renderIdentity()]),
              h("div", { class: "fcs-col-4 fcs-pa3" }, [renderRadar()]),
              h("div", { class: "fcs-col-4 fcs-pa3" }, [renderStats()]),
            ]),
            h("div", { class: "fcs-row" }, [renderBadges(), renderCalendar()]),
            ...(renderPtLife() || []),
          ]),
          renderRuns(),
          renderHistory(),
        ]);
      };
    },
  });

  const FengchaoSigninPanel = defineComponent({
    name: "FengchaoSigninStatisticsPanel",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const ui = sdk.ui.components;
      const tokens = sdk.ui.tokens;
      const close = () => {
        if (props.context && typeof props.context.close === "function") props.context.close();
      };
      return () => h(ui.Dialog, {
        "model-value": true,
        "max-width": 1280,
        width: "calc(100vw - 16px)",
        "onUpdate:modelValue": (open) => { if (!open) close(); },
      }, {
        default: () => [h(ui.Card, {
          style: {
            display: "flex", flexDirection: "column", maxHeight: "92dvh", overflow: "hidden",
            border: "1px solid " + tokens.border, borderRadius: "16px",
            background: tokens.surface, color: tokens.text, padding: 0,
          },
        }, {
          default: () => [
            h("header", {
              style: {
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: "12px", minHeight: "56px", padding: "12px 16px",
                borderBottom: "1px solid " + tokens.border, boxSizing: "border-box",
                flex: "0 0 auto",
              },
            }, [
              h("div", { style: { minWidth: 0 } }, [
                h("h2", { style: { margin: 0, fontSize: "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "蜂巢签到"),
                h("div", { style: { marginTop: "3px", fontSize: "12px", color: tokens.mutedText } }, "蜂巢论坛签到、PT 人生与勋章统计"),
              ]),
              h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
            ]),
            h("div", {
              style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "12px" },
            }, [h(FengchaoSigninPage)]),
          ],
        })],
      });
    },
  });

  // 宿主「查看数据统计」弹窗：plugin.statistics 插槽，context 提供 close()/configure()。
  // 完整页面内容（身份卡、六维雷达、论坛数据、勋章、签到日历、PT 人生、签到记录）放在弹窗里。
  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "fengchaosignin-statistics",
    order: 37,
    component: FengchaoSigninPanel,
  });

  sdk.registerPage({
    pluginId: PLUGIN_ID,
    route: "plugin-" + PLUGIN_ID,
    title: "蜂巢签到",
    icon: "mdi-puzzle-outline",
    section: "tools",
    order: 37,
    component: FengchaoSigninPage,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "fengchaosignin", prefix: "fcs", name: "FcsDashboardWidget", order: 23,
  title: "蜂巢签到", icon: "mdi-calendar-check-outline",
  subtitle: (d) => "最近同步 " + (d.lastPushTime || "暂无记录"),
  fetch: () => sdk.request("/plugins/fengchaosignin/api/page"),
  chips: (d) => [{ text: d.mpPushEnabled === false ? "PT 同步关闭" : "PT 同步开启", tone: d.mpPushEnabled === false ? "warning" : "success" }],
  metrics: (d) => {
    const a = (d.status && d.status.account) || {};
    const hist = Array.isArray(d.history) ? d.history : [];
    return [
      { label: "积分", value: a.points == null ? "-" : a.points, hint: a.username || "" },
      { label: "等级", value: a.level_name || a.level || "-", hint: "" },
      { label: "今日签到", value: a.checkin_today ? "已签到" : (a.checkin_today === false ? "未签到" : "-"), tone: a.checkin_today ? "success" : "default" },
      { label: "签到记录", value: hist.length, hint: "最近 " + (hist.length ? (hist[0].date || "") : "-") },
    ];
  },
  rows: (d) => (Array.isArray(d.history) ? d.history : []).slice(0, 6).map((x) => ({
    primary: x.date || "-", secondary: x.message || "",
    value: x.reward ? "+" + x.reward : (x.status === "success" ? "成功" : "失败"),
    tone: x.status === "success" ? "success" : "error",
  })),
  footer: (d) => "共 " + (Array.isArray(d.runs) ? d.runs.length : 0) + " 次运行 · 推送 " + (d.lastPushTime || "-"),
});
  const __dwOn = __dwConfigGate(sdk, "fengchaosignin");
  sdk.registerContribution({
    pluginId: "fengchaosignin",
    slot: "dashboard.widget",
    key: "fengchaosignin-dashboard",
    order: 23,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
