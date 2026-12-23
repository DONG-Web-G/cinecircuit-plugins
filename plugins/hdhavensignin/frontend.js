// CineCircuit frontend extension for the 栖影签到 (hdhavensignin) plugin.
// 数据统计页（v3，单屏不滚动）：
//   顶栏 = 账号胶囊 + 4 指标条 + 快捷操作
//   左栏 = 近 5 周签到日历（大色块）+ 运行状态网格
//   右栏 = 签到记录 / 运行记录（Tab 切换，仅列表自身滚动）
// 高度按宿主视口 100% 适配：整页锁定在一屏内，不出现整页滚动条。
const HDH_CSS = `/* ═══════════ 栖影签到 · 数据统计 v3（单屏） ═══════════ */
.hdh-root {
  --hdh-radius: 12px;
  --hdh-radius-sm: 9px;
  --hdh-bg: rgb(var(--v-theme-surface));
  --hdh-bg-soft: rgba(var(--v-theme-on-surface), 0.035);
  --hdh-border: rgba(var(--v-theme-on-surface), 0.10);
  --hdh-border-strong: rgba(var(--v-theme-on-surface), 0.18);
  --hdh-text: rgb(var(--v-theme-on-surface));
  --hdh-muted: rgba(var(--v-theme-on-surface), 0.62);
  --hdh-faint: rgba(var(--v-theme-on-surface), 0.42);
  --hdh-primary: rgb(var(--v-theme-primary));
  --hdh-success: rgb(var(--v-theme-success));
  --hdh-warning: rgb(var(--v-theme-warning));
  --hdh-error: rgb(var(--v-theme-error));
  --hdh-info: rgb(var(--v-theme-info));
  --hdh-gap: 12px;
  display: flex;
  flex-direction: column;
  gap: var(--hdh-gap);
  min-height: 0;
  height: 100%;
  flex: 1 1 auto;
  color: var(--hdh-text);
  font-variant-numeric: tabular-nums;
}
.hdh-root *, .hdh-root *::before, .hdh-root *::after { box-sizing: border-box; }
.hdh-card {
  background: var(--hdh-bg);
  border: 1px solid var(--hdh-border);
  border-radius: var(--hdh-radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.hdh-card--grow { flex: 1 1 auto; min-height: 0; }
.hdh-card-head { display: flex; align-items: center; gap: 8px; padding: 8px 12px 0; min-height: 0; flex: 0 0 auto; }
.hdh-card-head__icon {
  width: 24px; height: 24px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 7px;
  background: rgba(var(--v-theme-primary), 0.12);
  color: var(--hdh-primary);
  flex-shrink: 0;
}
.hdh-card-head__title { font-size: 13px; font-weight: 700; letter-spacing: 0.2px; white-space: nowrap; }
.hdh-spacer { flex: 1 1 auto; min-width: 0; }
.hdh-card-body { padding: 8px 12px 10px; min-height: 0; }
.hdh-muted { color: var(--hdh-muted); }
.hdh-faint { color: var(--hdh-faint); }

/* ── 顶部条（账号 + 指标 + 操作） ── */
.hdh-head {
  position: relative;
  flex: 0 0 auto;
  padding: 10px 14px;
  border-radius: var(--hdh-radius);
  border: 1px solid var(--hdh-border);
  background:
    radial-gradient(120% 160% at 0% 0%, rgba(var(--v-theme-primary), 0.14) 0%, rgba(var(--v-theme-primary), 0.0) 55%),
    radial-gradient(90% 140% at 100% 0%, rgba(var(--v-theme-info), 0.09) 0%, rgba(var(--v-theme-info), 0.0) 60%),
    var(--hdh-bg);
}
.hdh-head__row { display: flex; align-items: center; gap: 11px; min-width: 0; }
.hdh-avatar {
  position: relative;
  width: 44px; height: 44px; flex-shrink: 0;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(140deg, rgba(var(--v-theme-primary), 0.22), rgba(var(--v-theme-primary), 0.06));
  border: 2px solid rgba(var(--v-theme-primary), 0.25);
  color: var(--hdh-primary);
  overflow: hidden;
}
.hdh-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hdh-who { min-width: 0; flex: 1 1 auto; }
.hdh-who__name { font-size: 16px; font-weight: 800; line-height: 1.2; overflow-wrap: anywhere; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hdh-who__sub { font-size: 11px; color: var(--hdh-muted); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hdh-who__badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.hdh-chip {
  display: inline-flex; align-items: center; gap: 3px;
  padding: 1px 7px; border-radius: 999px;
  font-size: 10.5px; line-height: 1.5; font-weight: 600;
  white-space: nowrap; max-width: 100%;
}
.hdh-chip--primary { background: rgba(var(--v-theme-primary), 0.13); color: var(--hdh-primary); }
.hdh-chip--success { background: rgba(var(--v-theme-success), 0.13); color: var(--hdh-success); }
.hdh-chip--warning { background: rgba(var(--v-theme-warning), 0.15); color: var(--hdh-warning); }
.hdh-chip--error { background: rgba(var(--v-theme-error), 0.13); color: var(--hdh-error); }
.hdh-chip--info { background: rgba(var(--v-theme-info), 0.13); color: var(--hdh-info); }
.hdh-chip--default { background: rgba(var(--v-theme-on-surface), 0.07); color: var(--hdh-muted); }
.hdh-chip--outline { background: transparent; border: 1px solid var(--hdh-border-strong); color: var(--hdh-muted); }
.hdh-head__api {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: 999px;
  font-size: 11px; color: var(--hdh-muted); text-decoration: none;
  border: 1px solid var(--hdh-border); white-space: nowrap; flex-shrink: 0;
}
.hdh-head__api:hover { color: var(--hdh-primary); border-color: rgba(var(--v-theme-primary), 0.4); }

/* 指标条 */
.hdh-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; margin-top: 10px; }
.hdh-fact {
  min-width: 0;
  padding: 6px 9px;
  border-radius: var(--hdh-radius-sm);
  background: var(--hdh-bg-soft);
  border: 1px solid var(--hdh-border);
  display: flex; flex-direction: column; gap: 1px;
}
.hdh-fact__label { display: flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--hdh-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hdh-fact__value { font-size: 16px; font-weight: 800; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hdh-fact__hint { font-size: 10px; color: var(--hdh-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 操作条 */
.hdh-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 9px; }
.hdh-bar__meta { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; font-size: 11px; color: var(--hdh-faint); }
.hdh-bar__meta b { font-weight: 600; color: var(--hdh-muted); }
.hdh-alert {
  display: flex; align-items: center; gap: 7px;
  padding: 6px 10px; border-radius: var(--hdh-radius-sm);
  font-size: 12px; line-height: 1.45;
}
.hdh-alert__list { display: flex; flex-direction: column; gap: 5px; flex: 0 0 auto; }
.hdh-alert--info { background: rgba(var(--v-theme-info), 0.11); color: var(--hdh-info); }
.hdh-alert--error { background: rgba(var(--v-theme-error), 0.11); color: var(--hdh-error); }
.hdh-alert--warning { background: rgba(var(--v-theme-warning), 0.12); color: var(--hdh-warning); }
.hdh-alert--success { background: rgba(var(--v-theme-success), 0.11); color: var(--hdh-success); }

/* ── 主体：左右两栏，撑满剩余高度 ── */
.hdh-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: var(--hdh-gap);
  align-items: stretch;
}
.hdh-grid > * { min-width: 0; min-height: 0; }
.hdh-col { display: flex; flex-direction: column; gap: var(--hdh-gap); min-width: 0; min-height: 0; }

/* ── 签到日历 ── */
.hdh-cal { flex: 0 0 auto; }
.hdh-cal__grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 5px; }
.hdh-cal__dow { font-size: 10px; color: var(--hdh-faint); text-align: center; padding-bottom: 1px; }
.hdh-cal__cell {
  position: relative;
  height: 22px;
  border-radius: 6px;
  background: rgba(var(--v-theme-on-surface), 0.055);
  display: flex; align-items: center; justify-content: center;
  font-size: 10.5px; font-weight: 600; color: var(--hdh-faint);
  border: 1px solid transparent;
  cursor: default;
}
.hdh-cal__cell--ok { background: rgba(var(--v-theme-success), 0.78); color: #fff; }
.hdh-cal__cell--skip { background: rgba(var(--v-theme-info), 0.52); color: #fff; }
.hdh-cal__cell--fail { background: rgba(var(--v-theme-error), 0.72); color: #fff; }
.hdh-cal__cell--today { border-color: rgba(var(--v-theme-primary), 0.85); box-shadow: 0 0 0 1px rgba(var(--v-theme-primary), 0.35) inset; }
.hdh-cal__cell--future { opacity: 0.38; }
.hdh-cal__legend { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 11px; margin-top: 7px; font-size: 10px; color: var(--hdh-muted); }
.hdh-cal__legend-item { display: inline-flex; align-items: center; gap: 4px; }
.hdh-cal__dot { width: 9px; height: 9px; border-radius: 3px; display: inline-block; }

/* ── 运行状态 ── */
.hdh-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.hdh-stat {
  min-width: 0;
  padding: 6px 8px;
  border-radius: var(--hdh-radius-sm);
  border: 1px solid var(--hdh-border);
  background: var(--hdh-bg-soft);
  display: flex; flex-direction: column; gap: 1px;
}
.hdh-stat__label { display: flex; align-items: center; gap: 4px; font-size: 10px; color: var(--hdh-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hdh-stat__value { font-size: 12px; font-weight: 650; line-height: 1.3; overflow-wrap: anywhere; }
.hdh-stat__sub { font-size: 10px; color: var(--hdh-faint); line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ── 记录卡片（撑满高度，仅内部列表滚动） ── */
.hdh-records .hdh-card-body { display: flex; flex-direction: column; min-height: 0; flex: 1 1 auto; padding: 8px 0 0; }
.hdh-tabs { display: flex; flex-wrap: wrap; gap: 5px; margin-left: auto; }
.hdh-tab {
  border: 1px solid var(--hdh-border);
  background: transparent; color: var(--hdh-muted);
  border-radius: 999px; padding: 2px 10px; font-size: 11px; font-weight: 600;
  cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.hdh-tab:hover { color: var(--hdh-text); border-color: var(--hdh-border-strong); }
.hdh-tab--active { background: rgba(var(--v-theme-primary), 0.12); color: var(--hdh-primary); border-color: rgba(var(--v-theme-primary), 0.35); }
.hdh-tab__count { font-size: 10px; font-weight: 700; opacity: 0.75; }
.hdh-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  border-top: 1px solid var(--hdh-border);
}
.hdh-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.hdh-table th {
  text-align: left; font-weight: 600; font-size: 11px; color: var(--hdh-muted);
  padding: 6px 10px; border-bottom: 1px solid var(--hdh-border);
  white-space: nowrap; position: sticky; top: 0; z-index: 1;
  background: var(--hdh-bg);
}
.hdh-table td { padding: 6px 10px; border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.06); vertical-align: middle; }
.hdh-table tbody tr { transition: background-color 0.12s ease; }
.hdh-table tbody tr:hover { background: var(--hdh-bg-soft); }
.hdh-table tbody tr:last-child td { border-bottom: 0; }
.hdh-table__time { white-space: nowrap; color: var(--hdh-muted); font-size: 11px; }
.hdh-table__reward { font-weight: 700; }
.hdh-table__reward--plus { color: var(--hdh-success); }
.hdh-table__reward--minus { color: var(--hdh-error); }
.hdh-table__reward--zero { color: var(--hdh-faint); }
.hdh-table__msg { color: var(--hdh-muted); line-height: 1.4; overflow-wrap: anywhere; }
.hdh-table__meta { display: inline-flex; align-items: center; gap: 3px; color: var(--hdh-faint); font-size: 11px; white-space: nowrap; }

.hdh-empty { padding: 20px 12px; text-align: center; color: var(--hdh-muted); font-size: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.hdh-loading { padding: 40px 16px; text-align: center; color: var(--hdh-muted); font-size: 13px; }

/* ── 响应式：窄屏（手机）宽松可滚，所有内容可见 ── */
@media (max-width: 860px) {
  .hdh-root { height: auto !important; flex: 0 0 auto; }
  .hdh-grid { grid-template-columns: minmax(0, 1fr); flex: 0 0 auto; }
  .hdh-card--grow { flex: 0 0 auto; }
  .hdh-scroll { max-height: 330px; }
}
@media (max-width: 640px) {
  .hdh-root { gap: 10px; }
  .hdh-head { padding: 10px 12px; }
  .hdh-who__name { font-size: 15px; }
  .hdh-avatar { width: 38px; height: 38px; }
  .hdh-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 9px; }
  .hdh-fact { padding: 5px 8px; }
  .hdh-fact__value { font-size: 14px; }
  .hdh-cal__cell { height: 26px; font-size: 10px; }
  .hdh-cal__grid { gap: 4px; }
  .hdh-table th, .hdh-table td { padding: 5px 8px; }
  .hdh-hide-sm { display: none; }
}
`;

function injectHdhavenStyle() {
  if (typeof document === "undefined") return;
  const id = "hdhavensignin";
  document.querySelector('style[data-cinecircuit-plugin-style="' + id + '"]')?.remove();
  const style = document.createElement("style");
  style.dataset.cinecircuitPluginStyle = id;
  style.textContent = HDH_CSS;
  document.head.appendChild(style);
}

// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.hdh-dw,.hdh-dw *{box-sizing:border-box}
.hdh-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.hdh-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.hdh-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.hdh-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.hdh-dw-title{min-width:0;flex:0 1 auto}
.hdh-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.hdh-dw-spacer{flex:1 1 auto;min-width:2px}
.hdh-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.hdh-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.hdh-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.hdh-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.hdh-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.hdh-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.hdh-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.hdh-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.hdh-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.hdh-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.hdh-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.hdh-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.hdh-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-shell{position:relative;min-width:0;overflow:hidden}
.hdh-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.hdh-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.hdh-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.hdh-dw-shell--active .hdh-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.hdh-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.hdh-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.hdh-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.hdh-dw-row:last-child{border-bottom:0}
.hdh-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.hdh-dw-text--primary{color:rgb(var(--v-theme-primary))}
.hdh-dw-text--success{color:rgb(var(--v-theme-success))}
.hdh-dw-text--warning{color:rgb(var(--v-theme-warning))}
.hdh-dw-text--error{color:rgb(var(--v-theme-error))}
.hdh-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.hdh-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.hdh-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.hdh-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdh-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.hdh-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.hdh-dw-row__sub{max-width:32%}}
@media(max-width:720px){.hdh-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.hdh-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("hdh").join(prefix);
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
  const PLUGIN_ID = "hdhavensignin";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";
  // 日历显示：最近 5 周（35 天），在一屏内完整显示
  const CAL_DAYS = 35;

  injectHdhavenStyle();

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

  function pad2(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parseDay(text) {
    const m = String(text || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function diffDays(from, to) {
    if (!from || !to) return null;
    const a = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const b = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / 86400000);
  }
  function timeOnly(text) {
    const m = String(text || "").match(/(\d{2}:\d{2})(?::\d{2})?$/);
    return m ? m[1] : String(text || "");
  }
  function fmtTime(text) {
    const s = String(text || "");
    if (!s) return "—";
    return s.length >= 16 ? s.slice(5, 16) : s;
  }
  function fmtEpoch(sec) {
    const n = Number(sec);
    if (!isFinite(n) || n <= 0) return "";
    const d = new Date(n * 1000);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  const TRIGGER_LABEL = { manual: "手动执行", scheduled: "定时执行", retry: "失败重试", event: "事件触发" };
  const TRIGGER_ICON = { manual: "mdi-gesture-tap-button", scheduled: "mdi-calendar-clock", retry: "mdi-refresh", event: "mdi-flash-outline" };
  const DOW = ["日", "一", "二", "三", "四", "五", "六"];

  const HdhavenPage = defineComponent({
    name: "HdhavenSigninPage",
    setup() {
      const VIcon = resolveComponent("VIcon");
      const ui = sdk.ui.components;
      const mobile = useMobile(640);
      const loading = ref(true);
      const loadError = ref("");
      const busy = ref("");
      const activeTab = ref("history");
      const data = ref({
        history: [],
        runs: [],
        account: {},
        accountUpdatedAt: "",
        lastCheckinAt: "",
        signinMode: "normal",
        retry: {},
        schedule: {},
        browserEmulation: {},
        cf: {},
      });

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 16, style: style || null });
      }

      function chip(text, opts) {
        const o = opts || {};
        return h("span", { class: "hdh-chip hdh-chip--" + (o.color || "default"), title: o.title || null }, o.children || [text]);
      }

      function notify(title, detail, tone) {
        if (sdk.ui && typeof sdk.ui.notify === "function") {
          sdk.ui.notify({ title, detail: detail || "", tone: tone || "success" });
        }
      }

      async function load() {
        loading.value = true;
        loadError.value = "";
        try {
          const result = await sdk.request(BASE + "page", { method: "GET" });
          if (!result || !result.success) {
            throw new Error((result && result.message) || "加载栖影签到数据失败");
          }
          const payload = result.data || {};
          data.value = {
            history: Array.isArray(payload.history) ? payload.history : [],
            runs: Array.isArray(payload.runs) ? payload.runs : [],
            account: payload.account && typeof payload.account === "object" ? payload.account : {},
            accountUpdatedAt: payload.accountUpdatedAt || "",
            lastCheckinAt: payload.lastCheckinAt || "",
            signinMode: payload.signinMode || "normal",
            retry: payload.retry && typeof payload.retry === "object" ? payload.retry : {},
            schedule: payload.schedule && typeof payload.schedule === "object" ? payload.schedule : {},
            browserEmulation: payload.browserEmulation && typeof payload.browserEmulation === "object" ? payload.browserEmulation : {},
            cf: payload.cf && typeof payload.cf === "object" ? payload.cf : {},
          };
        } catch (err) {
          loadError.value = (err && err.message) || "加载栖影签到数据失败";
        } finally {
          loading.value = false;
        }
      }

      async function doAction(kind, path, okTitle, failTitle) {
        if (busy.value) return;
        busy.value = kind;
        try {
          const res = await sdk.request(BASE + path, { method: "POST" });
          const ok = !!(res && res.success);
          const detail = (res && (res.message || (res.data && res.data.summary))) || "";
          if (kind === "checkin") {
            notify(ok ? "栖影签到完成" : "栖影签到失败", detail, ok ? "success" : "error");
          } else {
            notify(ok ? okTitle : failTitle, detail, ok ? "success" : "error");
          }
          await load();
        } catch (err) {
          notify(failTitle, (err && err.message) || "", "error");
        } finally {
          busy.value = "";
        }
      }

      const doCheckin = () => doAction("checkin", "checkin", "栖影签到完成", "栖影签到失败");
      const doRefresh = () => doAction("refresh", "refresh", "已刷新账号信息", "刷新失败");
      const doCfRefresh = () => doAction("cf", "cf", "已通过 Cloudflare 盾", "过盾失败");

      const account = computed(() => data.value.account || {});
      const hasAccount = computed(() => Object.keys(account.value).length > 0);
      const historyList = computed(() =>
        (data.value.history || []).filter((item) => item && typeof item === "object")
          .slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      );
      const runsList = computed(() =>
        (data.value.runs || []).filter((item) => item && typeof item === "object")
          .slice().sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")))
      );

      // ---- 指标 ----
      function recordKind(rec) {
        const s = String(rec.status || "");
        if (s.includes("失败")) return "fail";
        if (rec.already_checked_in || s.includes("今日已签到")) return "skip";
        return "ok";
      }

      const stats = computed(() => {
        const list = historyList.value;
        const totalDays = list.length;
        const okDays = list.filter((r) => recordKind(r) === "ok").length;
        const rewardSum = list.reduce((acc, r) => {
          const v = Number(r && r.reward);
          return acc + (isFinite(v) ? v : 0);
        }, 0);
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 29);
        const cutoffKey = dayKey(cutoff);
        const last30Days = new Set(list.filter((r) => String(r.date || "").slice(0, 10) >= cutoffKey).map((r) => String(r.date || "").slice(0, 10)));
        const minutes = new Set();
        for (const r of list) {
          const m = String(r.date || "").match(/(\d{2}:\d{2})/);
          if (m && recordKind(r) !== "fail") minutes.add(m[1]);
        }
        const mode = minutes.size ? Array.from(minutes).sort()[0] : "—";
        return {
          totalDays, okDays, rewardSum, last30: last30Days.size, mode,
          retry: data.value.retry || {}, schedule: data.value.schedule || {},
        };
      });

      const streak = computed(() => {
        const good = new Set();
        for (const r of historyList.value) {
          const kind = recordKind(r);
          if (kind === "ok" || kind === "skip") good.add(String(r.date || "").slice(0, 10));
        }
        const today = new Date();
        const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        if (!good.has(dayKey(cursor))) {
          cursor.setDate(cursor.getDate() - 1);
          if (!good.has(dayKey(cursor))) return 0;
        }
        let count = 0;
        while (good.has(dayKey(cursor))) {
          count += 1;
          cursor.setDate(cursor.getDate() - 1);
          if (count > 4000) break;
        }
        return count;
      });

      const retention = computed(() => {
        const acc = account.value;
        const deadline = parseDay(acc.retention_deadline);
        if (!deadline) return null;
        return { text: dayKey(deadline), days: diffDays(new Date(), deadline), active: String(acc.retention_state || "") === "active" };
      });

      // 签到日历：最近 5 周（含今天所在周），按自然周对齐
      const calendar = computed(() => {
        const map = new Map();
        for (const r of historyList.value) {
          const key = String(r.date || "").slice(0, 10);
          if (!key) continue;
          const kind = recordKind(r);
          const prev = map.get(key);
          if (!prev || (prev === "skip" && kind === "ok")) map.set(key, kind);
        }
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const start = new Date(today.getTime());
        start.setDate(start.getDate() - (CAL_DAYS - 1));
        const tail = new Date(today.getTime());
        tail.setDate(tail.getDate() + (6 - today.getDay()));
        const cells = [];
        for (let i = 0; i < 7; i += 1) cells.push({ dow: DOW[i], head: true });
        for (let d = new Date(start.getTime()); d <= tail; d.setDate(d.getDate() + 1)) {
          const key = dayKey(d);
          const isFuture = d > today;
          cells.push({ key, kind: isFuture ? "" : (map.get(key) || ""), today: key === dayKey(today), future: isFuture, day: d.getDate() });
        }
        return { cells, from: dayKey(start), to: dayKey(tail) };
      });

      // ---- 渲染块 ----
      function factItem(iconName, label, value, hint, iconColor) {
        return h("div", { class: "hdh-fact", title: hint || null }, [
          h("div", { class: "hdh-fact__label" }, [
            icon(iconName, 12, { color: iconColor || "rgb(var(--v-theme-primary))" }),
            h("span", null, label),
          ]),
          h("div", { class: "hdh-fact__value" }, value),
          hint ? h("div", { class: "hdh-fact__hint" }, hint) : null,
        ]);
      }

      function modeLabel(mode) {
        return String(mode || "") === "gambler" ? "赌狗签到" : "普通签到";
      }

      function renderHead() {
        const acc = account.value;
        const name = String(acc.name || acc.username || acc.email || "栖影用户");
        const avatar = String(acc.avatar || "");
        const levelText = String(acc.level || acc.level_name || "普通用户");
        const isVip = !!acc.is_vip;
        const checkinToday = !!acc.checkin_today;
        const ret = retention.value;
        const st = stats.value;
        const badges = [
          chip(levelText, { color: isVip ? "warning" : "primary", title: "会员等级" }),
          chip(checkinToday ? "今日已签到" : "今日未签到", { color: checkinToday ? "success" : "default" }),
          acc.retention_state === "active" ? chip("保号中", { color: "info", title: "保号状态" }) : null,
        ];
        if (acc.user_number !== undefined && acc.user_number !== null && acc.user_number !== "") {
          badges.push(chip("UID " + String(acc.user_number), { color: "outline", title: "用户编号" }));
        }
        const pointsText = acc.points !== undefined && acc.points !== null ? String(acc.points) : "—";
        const rewardText = (st.rewardSum > 0 ? "+" : "") + String(st.rewardSum);
        const busyNow = !!busy.value;
        return h("div", { class: "hdh-head" }, [
          h("div", { class: "hdh-head__row" }, [
            h("div", { class: "hdh-avatar" }, [avatar ? h("img", { src: avatar, alt: name, loading: "lazy" }) : icon("mdi-account", 22)]),
            h("div", { class: "hdh-who" }, [
              h("div", { class: "hdh-who__name" }, name),
              h("div", { class: "hdh-who__sub" }, (acc.email || acc.username || "栖影 HDHaven") + (data.value.accountUpdatedAt ? " · 更新于 " + fmtTime(data.value.accountUpdatedAt) : "")),
              h("div", { class: "hdh-who__badges" }, badges.filter(Boolean)),
            ]),
            h("a", { class: "hdh-head__api", href: "https://hdhaven.com/me#openapi", target: "_blank", rel: "noopener noreferrer", title: "打开栖影个人中心 OPENAPI 授权页" }, [
              icon("mdi-open-in-new", 11), h("span", { class: "hdh-hide-sm" }, "OPENAPI"),
            ]),
          ]),
          h("div", { class: "hdh-strip" }, [
            factItem("mdi-star-circle-outline", "当前积分", pointsText, "累计获得 " + rewardText, "rgb(var(--v-theme-warning))"),
            factItem("mdi-fire", "连续签到", String(streak.value) + " 天", "近 30 天签 " + st.last30 + " 天", "rgb(var(--v-theme-error))"),
            factItem("mdi-calendar-check-outline", "上次签到", acc.last_checkin ? String(acc.last_checkin).slice(0, 10) : "—", data.value.lastCheckinAt ? "时间 " + timeOnly(data.value.lastCheckinAt) : "尚无记录", "rgb(var(--v-theme-info))"),
            factItem("mdi-shield-half-full", "保号期限", ret ? ret.text : "—", ret ? (ret.days >= 0 ? "还有 " + ret.days + " 天" : "已到期 " + Math.abs(ret.days) + " 天") : "暂无数据", "rgb(var(--v-theme-primary))"),
          ]),
          h("div", { class: "hdh-bar" }, [
            h(ui.Button, {
              color: "primary", variant: "flat", size: "small", prependIcon: "mdi-calendar-check-outline",
              loading: busy.value === "checkin", disabled: busyNow, onClick: doCheckin,
            }, () => (account.value.checkin_today ? "今日已签到" : "立即签到")),
            h(ui.Button, {
              variant: "outlined", size: "small", prependIcon: "mdi-refresh",
              loading: busy.value === "refresh", disabled: busyNow, onClick: doRefresh,
            }, () => "刷新账号信息"),
            h(ui.Button, {
              variant: "outlined", size: "small", prependIcon: "mdi-shield-key-outline",
              loading: busy.value === "cf", disabled: busyNow, onClick: doCfRefresh,
            }, () => "通过 CF 盾"),
            h("div", { class: "hdh-bar__meta" }, [
              h("span", null, "下次签到 ", h("b", null, (data.value.schedule && data.value.schedule.nextCheckinAt) || "未安排")),
              h("span", null, "模式 ", h("b", null, modeLabel(data.value.signinMode))),
            ]),
          ]),
        ]);
      }

      function renderAlerts() {
        const acc = account.value;
        const items = [];
        if (loadError.value) {
          items.push(h("div", { class: "hdh-alert hdh-alert--error" }, [icon("mdi-alert-circle-outline", 15), h("span", null, loadError.value)]));
        }
        if (!hasAccount.value && !loading.value && !loadError.value) {
          items.push(h("div", { class: "hdh-alert hdh-alert--info" }, [icon("mdi-information-outline", 15), h("span", null, "尚未获取到账号信息：完成首次签到或点击「刷新账号信息」后显示。")]));
        }
        if (retention.value && retention.value.days !== null && retention.value.days <= 7 && retention.value.days >= 0) {
          items.push(h("div", { class: "hdh-alert hdh-alert--warning" }, [icon("mdi-timer-alert-outline", 15), h("span", null, "保号期限还剩 " + retention.value.days + " 天，记得尽快签到。")]));
        }
        if (data.value.retry && data.value.retry.attempt) {
          items.push(h("div", { class: "hdh-alert hdh-alert--warning" }, [icon("mdi-refresh", 15), h("span", null, "上次签到失败，已安排第 " + String(data.value.retry.attempt) + " 次重试，时间 " + fmtEpoch(data.value.retry.next_at) + "。")]));
        }
        if (!acc.checkin_today && hasAccount.value) {
          items.push(h("div", { class: "hdh-alert hdh-alert--warning" }, [icon("mdi-calendar-alert", 15), h("span", null, "今日尚未签到，可点击「立即签到」或等待下次计划时间。")]));
        }
        return items.length ? h("div", { class: "hdh-alert__list" }, items) : null;
      }

      function legendDot(color, text) {
        return h("span", { class: "hdh-cal__legend-item" }, [
          h("span", { class: "hdh-cal__dot", style: { background: color } }),
          h("span", null, text),
        ]);
      }

      function renderCalendar() {
        const cal = calendar.value;
        const cells = cal.cells.map((c) => {
          if (c.head) return h("div", { class: "hdh-cal__dow" }, c.dow);
          let cls = "hdh-cal__cell";
          if (c.kind === "ok") cls += " hdh-cal__cell--ok";
          else if (c.kind === "skip") cls += " hdh-cal__cell--skip";
          else if (c.kind === "fail") cls += " hdh-cal__cell--fail";
          if (c.today) cls += " hdh-cal__cell--today";
          if (c.future) cls += " hdh-cal__cell--future";
          const tip = c.key + (c.kind === "ok" ? " · 签到成功" : c.kind === "skip" ? " · 今日已签到" : c.kind === "fail" ? " · 签到失败" : " · 无记录");
          return h("div", { class: cls, title: c.future ? c.key + " · 未到" : tip }, String(c.day));
        });
        return h("div", { class: "hdh-card hdh-cal" }, [
          h("div", { class: "hdh-card-head" }, [
            h("span", { class: "hdh-card-head__icon" }, [icon("mdi-calendar-month-outline", 14)]),
            h("span", { class: "hdh-card-head__title" }, "签到日历"),
            h("div", { class: "hdh-spacer" }),
            h("span", { class: "hdh-faint", style: { fontSize: "11px" } }, cal.from + " ~ " + cal.to),
          ]),
          h("div", { class: "hdh-card-body" }, [
            h("div", { class: "hdh-cal__grid" }, cells),
            h("div", { class: "hdh-cal__legend" }, [
              legendDot("rgba(var(--v-theme-success), 0.78)", "签到成功"),
              legendDot("rgba(var(--v-theme-info), 0.52)", "今日已签到"),
              legendDot("rgba(var(--v-theme-error), 0.72)", "签到失败"),
              legendDot("rgba(var(--v-theme-on-surface), 0.055)", "无记录"),
            ]),
          ]),
        ]);
      }

      function statusCell(iconName, label, value, sub) {
        return h("div", { class: "hdh-stat" }, [
          h("div", { class: "hdh-stat__label" }, [icon(iconName, 12), h("span", null, label)]),
          h("div", { class: "hdh-stat__value" }, value),
          sub ? h("div", { class: "hdh-stat__sub", title: sub }, sub) : null,
        ]);
      }

      function renderStatus() {
        const emu = data.value.browserEmulation || {};
        const cf = data.value.cf || {};
        const sch = data.value.schedule || {};
        const st = stats.value;
        const items = [
          statusCell("mdi-eye-outline", "浏览器仿真", emu.enabled ? "已开启" : "已关闭",
            emu.enabled ? (emu.backend === "curl_cffi" ? "TLS 指纹" : "HTTP 头仿真") + (emu.realBrowserAvailable ? " · 真实浏览器" : " · 无真实浏览器") : "普通 HTTP 请求"),
          statusCell("mdi-shield-check-outline", "Cloudflare 盾", cf.hasCfClearance ? "持有 cf_clearance" : "无 cf_clearance",
            cf.lastTime ? (cf.lastSuccess ? "最近成功 " : "最近失败 ") + fmtTime(cf.lastTime) : "尚未执行过盾"),
          statusCell("mdi-clock-outline", "签到计划", sch.enabled ? "已启用定时" : "定时已关闭", sch.cron ? "Cron " + sch.cron : "未配置 Cron"),
          statusCell("mdi-history", "历史统计", "签 " + st.totalDays + " 天 · 成功 " + st.okDays + " 次", "累计 " + (st.rewardSum > 0 ? "+" : "") + st.rewardSum + " 积分 · 常用 " + st.mode),
        ];
        return h("div", { class: "hdh-card hdh-card--grow" }, [
          h("div", { class: "hdh-card-head" }, [
            h("span", { class: "hdh-card-head__icon" }, [icon("mdi-radar", 14)]),
            h("span", { class: "hdh-card-head__title" }, "运行状态"),
          ]),
          h("div", { class: "hdh-card-body" }, [
            h("div", { class: "hdh-stats" }, items),
          ]),
        ]);
      }

      function rewardCell(record) {
        const has = record.reward !== undefined && record.reward !== null && record.reward !== "";
        if (!has) return h("span", { class: "hdh-table__reward hdh-table__reward--zero" }, "—");
        const n = Number(record.reward);
        const val = isFinite(n) ? n : 0;
        const cls = val > 0 ? "plus" : val < 0 ? "minus" : "zero";
        return h("span", { class: "hdh-table__reward hdh-table__reward--" + cls }, (val > 0 ? "+" : "") + String(record.reward));
      }

      function renderHistoryTable() {
        const rows = historyList.value;
        if (!rows.length) return h("div", { class: "hdh-empty" }, [icon("mdi-clipboard-text-clock-outline", 26), h("span", null, "暂无签到记录")]);
        const isMobile = mobile.value;
        return h("div", { class: "hdh-scroll" }, [
          h("table", { class: "hdh-table" }, [
            h("thead", null, [h("tr", null, [
              h("th", null, "时间"),
              h("th", null, "状态"),
              isMobile ? null : h("th", null, "模式"),
              h("th", null, "积分"),
              h("th", null, "说明"),
            ])]),
            h("tbody", null, rows.map((record) => {
              const kind = recordKind(record);
              const label = kind === "ok" ? "成功" : kind === "skip" ? "已签到" : "失败";
              const color = kind === "ok" ? "success" : kind === "skip" ? "info" : "error";
              return h("tr", null, [
                h("td", { class: "hdh-table__time" }, fmtTime(record.date)),
                h("td", null, [chip(label, { color, title: String(record.status || "") })]),
                isMobile ? null : h("td", { class: "hdh-table__time" }, modeLabel(record.mode)),
                h("td", null, [rewardCell(record)]),
                h("td", { class: "hdh-table__msg" }, String(record.message || record.status || "—")),
              ]);
            })),
          ]),
        ]);
      }

      function renderRunsTable() {
        const rows = runsList.value;
        if (!rows.length) return h("div", { class: "hdh-empty" }, [icon("mdi-clipboard-list-outline", 26), h("span", null, "暂无运行记录")]);
        return h("div", { class: "hdh-scroll" }, [
          h("table", { class: "hdh-table" }, [
            h("thead", null, [h("tr", null, ["时间", "状态", "摘要", "触发"].map((c) => h("th", null, c)))]),
            h("tbody", null, rows.map((record) => {
              const ok = String(record.status || "ok") !== "failed";
              const triggerKey = String(record.trigger || "");
              return h("tr", null, [
                h("td", { class: "hdh-table__time" }, fmtTime(record.time)),
                h("td", null, [chip(ok ? "成功" : "失败", { color: ok ? "success" : "error" })]),
                h("td", { class: "hdh-table__msg" }, String(record.summary || record.detail || "—")),
                h("td", null, [h("span", { class: "hdh-table__meta" }, [
                  icon(TRIGGER_ICON[triggerKey] || "mdi-dots-horizontal", 11),
                  h("span", null, TRIGGER_LABEL[triggerKey] || triggerKey || "—"),
                ])]),
              ]);
            })),
          ]),
        ]);
      }

      function renderRecords() {
        const tab = activeTab.value;
        return h("div", { class: "hdh-card hdh-card--grow hdh-records" }, [
          h("div", { class: "hdh-card-head" }, [
            h("span", { class: "hdh-card-head__icon" }, [icon("mdi-history", 14)]),
            h("span", { class: "hdh-card-head__title" }, "记录"),
            h("div", { class: "hdh-spacer" }),
            h("div", { class: "hdh-tabs", role: "tablist" }, [
              h("button", {
                type: "button", role: "tab", "aria-selected": tab === "history",
                class: "hdh-tab" + (tab === "history" ? " hdh-tab--active" : ""), onClick: () => { activeTab.value = "history"; },
              }, [h("span", null, "签到记录"), h("span", { class: "hdh-tab__count" }, String(historyList.value.length))]),
              h("button", {
                type: "button", role: "tab", "aria-selected": tab === "runs",
                class: "hdh-tab" + (tab === "runs" ? " hdh-tab--active" : ""), onClick: () => { activeTab.value = "runs"; },
              }, [h("span", null, "运行记录"), h("span", { class: "hdh-tab__count" }, String(runsList.value.length))]),
            ]),
          ]),
          h("div", { class: "hdh-card-body" }, [tab === "history" ? renderHistoryTable() : renderRunsTable()]),
        ]);
      }

      onMounted(load);

      return () => {
        const firstLoad = loading.value && !hasAccount.value && !historyList.value.length && !runsList.value.length;
        if (firstLoad) {
          return h("div", { class: "hdh-root" }, [h("div", { class: "hdh-card hdh-loading" }, "正在读取栖影签到数据…")]);
        }
        return h("div", { class: "hdh-root" }, [
          renderHead(),
          renderAlerts(),
          h("div", { class: "hdh-grid" }, [
            h("div", { class: "hdh-col" }, [renderCalendar(), renderStatus()]),
            h("div", { class: "hdh-col" }, [renderRecords()]),
          ]),
        ]);
      };
    },
  });

  const HdhavenStatisticsPanel = defineComponent({
    name: "HdhavenSigninStatisticsPanel",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const ui = sdk.ui.components;
      const tokens = sdk.ui.tokens;
      const close = () => {
        if (props.context && typeof props.context.close === "function") props.context.close();
      };
      return () => h(ui.Dialog, {
        "model-value": true,
        "max-width": 1120,
        width: "calc(100vw - 16px)",
        "onUpdate:modelValue": (open) => { if (!open) close(); },
      }, {
        default: () => [h(ui.Card, {
          style: {
            display: "flex", flexDirection: "column",
            height: "min(92dvh, 760px)", maxHeight: "92dvh", overflow: "hidden",
            border: "1px solid " + tokens.border, borderRadius: "16px",
            background: tokens.surface, color: tokens.text, padding: 0,
          },
        }, {
          default: () => [
            h("header", {
              style: {
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: "12px", minHeight: "50px", padding: "10px 16px",
                borderBottom: "1px solid " + tokens.border, boxSizing: "border-box",
                flex: "0 0 auto",
              },
            }, [
              h("div", { style: { minWidth: 0 } }, [
                h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "栖影签到"),
                h("div", { style: { marginTop: "2px", fontSize: "11px", color: tokens.mutedText } }, "栖影 HDHaven 每日签到、账号数据与签到记录"),
              ]),
              h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
            ]),
            h("div", {
              style: { flex: "1 1 auto", minHeight: 0, overflow: "auto", padding: "12px", display: "flex", flexDirection: "column" },
            }, [h(HdhavenPage)]),
          ],
        })],
      });
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "hdhavensignin-statistics",
    order: 48,
    component: HdhavenStatisticsPanel,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "hdhavensignin", prefix: "hdh", name: "HdhDashboardWidget", order: 22,
  title: "栖影签到", icon: "mdi-calendar-check-outline",
  subtitle: (d) => "最近签到 " + (d.lastCheckinAt || "暂无记录"),
  fetch: () => sdk.request("/plugins/hdhavensignin/api/page"),
  chips: (d) => [
    { text: (d.account && d.account.is_vip) ? "VIP" : "普通会员", tone: (d.account && d.account.is_vip) ? "primary" : "default" },
    { text: (d.schedule && d.schedule.enabled) ? "定时签到" : "手动模式", tone: (d.schedule && d.schedule.enabled) ? "success" : "default" },
  ],
  metrics: (d) => {
    const a = d.account || {};
    const hist = Array.isArray(d.history) ? d.history : [];
    return [
      { label: "积分", value: a.points == null ? "-" : a.points, hint: a.user_number ? "编号 " + a.user_number : "" },
      { label: "等级", value: a.level_name || a.level || "-", hint: a.name || "" },
      { label: "今日签到", value: a.checkin_today ? "已签到" : "未签到", tone: a.checkin_today ? "success" : "warning" },
      { label: "签到记录", value: hist.length, hint: "最近 " + (hist.length ? hist[0].date : "-") },
    ];
  },
  rows: (d) => (Array.isArray(d.history) ? d.history : []).slice(0, 6).map((x) => ({
    primary: x.date || "-", secondary: x.message || x.mode || "",
    value: x.reward ? "+" + x.reward : (x.status === "success" ? "成功" : "失败"),
    tone: x.status === "success" ? "success" : "error",
  })),
  footer: (d) => "上次签到 " + (d.lastCheckinAt || "-") + " · 模式 " + (d.signinMode || "normal"),
});
  const __dwOn = __dwConfigGate(sdk, "hdhavensignin");
  sdk.registerContribution({
    pluginId: "hdhavensignin",
    slot: "dashboard.widget",
    key: "hdhavensignin-dashboard",
    order: 22,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
