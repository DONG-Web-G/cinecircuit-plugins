// CineCircuit frontend extension for the cc-media-guard plugin.
// 配置页（自定义 editor，带 Cron 调度与分组）+ 数据统计页（plugin.statistics）+ 仪表盘卡片。
const PLUGIN_ID = "cc-media-guard";
const BASE = "/plugins/" + PLUGIN_ID + "/api/";

const STATS_CSS = `.cmg-root{flex:1 1 auto;height:100%;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.cmg-root *,.cmg-root *::before,.cmg-root *::after{box-sizing:border-box}
.cmg-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:11px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.cmg-card--grow{flex:1 1 auto;min-height:0}
.cmg-card--rec{flex:1 1 auto;height:100%;min-height:0;position:relative}
.cmg-head{display:flex;align-items:center;gap:8px;padding:6px 11px;flex:0 0 auto;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-height:36px}
.cmg-head__icon{width:22px;height:22px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.cmg-head__title{font-size:12px;font-weight:700;white-space:nowrap}
.cmg-body{padding:8px 11px 10px;min-height:0}
.cmg-body--chart{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
.cmg-spacer{flex:1 1 auto;min-width:0}
.cmg-top{position:relative;flex:0 0 auto;padding:15px 16px 16px;border-radius:11px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.cmg-top__row{display:flex;align-items:center;gap:12px;min-width:0;flex-wrap:nowrap}
.cmg-ico{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.24),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.cmg-who{min-width:0;flex:1 1 auto}
.cmg-who__line{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:nowrap}
.cmg-who__name{font-size:14.5px;font-weight:800;line-height:1.3;white-space:nowrap;flex-shrink:0}
.cmg-who__chips{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;min-width:0;overflow:hidden}
.cmg-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.58);margin-top:5px;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmg-top__actions{display:flex;align-items:center;gap:8px;flex-shrink:0;flex-wrap:nowrap}
.cmg-top__actions .v-btn{white-space:nowrap}
.cmg-chip{display:inline-flex;align-items:center;gap:4px;padding:0 7px;border-radius:999px;font-size:10px;line-height:1.7;font-weight:600;white-space:nowrap;max-width:100%}
.cmg-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.cmg-chip--success{background:rgba(var(--v-theme-success),.14);color:rgb(var(--v-theme-success))}
.cmg-chip--warning{background:rgba(var(--v-theme-warning),.16);color:rgb(var(--v-theme-warning))}
.cmg-chip--error{background:rgba(var(--v-theme-error),.14);color:rgb(var(--v-theme-error))}
.cmg-chip--info{background:rgba(var(--v-theme-info),.14);color:rgb(var(--v-theme-info))}
.cmg-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.cmg-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.68)}
.cmg-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:13px}
.cmg-fact{position:relative;min-width:0;padding:10px 13px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08);display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;overflow:hidden}
.cmg-fact::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--cmg-accent,rgb(var(--v-theme-primary)));opacity:.85}
.cmg-fact__txt{min-width:0;display:flex;flex-direction:column;gap:4px}
.cmg-fact__label{display:flex;align-items:center;gap:5px;font-size:11.5px;color:rgba(var(--v-theme-on-surface),.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmg-fact__value{font-size:24px;font-weight:800;line-height:1.15;color:rgb(var(--v-theme-on-surface));flex-shrink:0}
.cmg-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmg-grid{flex:1 1 auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:8px;align-items:stretch;min-height:0;overflow:hidden}
.cmg-grid>*{min-width:0;min-height:0}
.cmg-col{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}
.cmg-kv{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cmg-kv__item{min-width:0;padding:4px 8px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.09);background:rgba(var(--v-theme-on-surface),.03);display:flex;flex-direction:column;justify-content:center;gap:1px}
.cmg-kv__item--span{grid-column:1/-1}
.cmg-kv__label{font-size:9.5px;color:rgba(var(--v-theme-on-surface),.56);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3}
.cmg-kv__value{font-size:12px;font-weight:700;line-height:1.3;color:rgba(var(--v-theme-on-surface),.92);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmg-kv__sub{font-size:9.5px;color:rgba(var(--v-theme-on-surface),.46);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.cmg-chart-meta{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:10px;color:rgba(var(--v-theme-on-surface),.62);margin-bottom:6px;flex:0 0 auto}
.cmg-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px;vertical-align:middle}
.cmg-daybars{flex:1 1 auto;min-height:150px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));align-items:end;gap:6px;padding:2px 4px 0;justify-items:center}
.cmg-daybar--pad{visibility:hidden;pointer-events:none}
.cmg-daybar{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px}
.cmg-daybar__val{font-size:10.5px;font-weight:700;color:rgba(var(--v-theme-on-surface),.8);line-height:1}
.cmg-daybar__track{width:100%;max-width:30px;height:clamp(84px,12vh,190px);display:flex;flex-direction:column-reverse;border-radius:6px;background:rgba(var(--v-theme-on-surface),.04);overflow:hidden}
.cmg-daybar__seg{width:100%;transition:opacity .15s}
.cmg-daybar__lab{font-size:9.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;line-height:1.2}
.cmg-filters{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.06)}
.cmg-filter-btn{border:0;background:transparent;color:rgba(var(--v-theme-on-surface),.62);font-size:11px;font-weight:600;padding:3px 9px;border-radius:7px;cursor:pointer;line-height:1.4;transition:background .15s,color .15s}
.cmg-filter-btn:hover{color:rgb(var(--v-theme-on-surface))}
.cmg-filter-btn:disabled{opacity:.38;cursor:default;pointer-events:none}
.cmg-filter-btn--on{background:rgb(var(--v-theme-surface));color:rgb(var(--v-theme-primary));box-shadow:0 1px 3px rgba(0,0,0,.18)}
.cmg-recwrap{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;padding:7px 10px;display:flex;flex-direction:column}
.cmg-reclist{display:flex;flex-direction:column;gap:5px;flex:0 0 auto;min-height:0}
.cmg-rec{border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:9px;background:rgb(var(--v-theme-surface));overflow:hidden;transition:border-color .15s}
.cmg-rec--empty{opacity:.76}
.cmg-rec--sel{border-color:rgba(var(--v-theme-primary),.45)}
.cmg-rec__head{display:flex;align-items:center;gap:8px;padding:5px 10px;cursor:pointer;min-width:0;min-height:34px;user-select:none}
.cmg-rec__head:hover{background:rgba(var(--v-theme-on-surface),.035)}
.cmg-rec__time{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:650;color:rgba(var(--v-theme-on-surface),.78);white-space:nowrap;flex-shrink:0}
.cmg-rec__summary{flex:1 1 auto;min-width:0;font-size:11px;color:rgba(var(--v-theme-on-surface),.68);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmg-rec__badges{display:flex;align-items:center;gap:4px;flex-shrink:0;flex-wrap:nowrap}
.cmg-mini{display:inline-flex;align-items:center;padding:0 6px;border-radius:6px;font-size:10px;font-weight:650;line-height:1.6;white-space:nowrap;background:rgba(var(--v-theme-on-surface),.055);color:rgba(var(--v-theme-on-surface),.68)}
.cmg-mini--success{background:rgba(var(--v-theme-success),.12);color:rgb(var(--v-theme-success))}
.cmg-mini--info{background:rgba(var(--v-theme-info),.12);color:rgb(var(--v-theme-info))}
.cmg-mini--warning{background:rgba(var(--v-theme-warning),.14);color:rgb(var(--v-theme-warning))}
.cmg-mini--error{background:rgba(var(--v-theme-error),.14);color:rgb(var(--v-theme-error))}
.cmg-rec__chev{color:rgba(var(--v-theme-on-surface),.45);display:inline-flex;flex-shrink:0}
.cmg-rec__detail{display:flex;flex-direction:column;gap:8px}
.cmg-recview{position:absolute;inset:7px 10px;z-index:6;border-radius:10px;border:1px solid rgba(var(--v-theme-primary),.3);background:rgb(var(--v-theme-surface));box-shadow:0 10px 28px rgba(0,0,0,.22);display:flex;flex-direction:column;overflow:hidden}
.cmg-recview__head{display:flex;align-items:center;gap:8px;padding:7px 11px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08);flex:0 0 auto;min-height:38px}
.cmg-recview__title{font-size:12px;font-weight:700;white-space:nowrap}
.cmg-recview__body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px 11px 10px;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin}
.cmg-recview__body .cmg-moves__list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.cmg-detail-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:11px;color:rgba(var(--v-theme-on-surface),.68);font-weight:600;flex:0 0 auto}
.cmg-moves__list{display:flex;flex-direction:column;gap:4px}
.cmg-mv{display:flex;align-items:center;gap:6px;min-width:0;font-size:11px;line-height:1.4;padding:3px 7px;border-radius:7px;background:rgba(var(--v-theme-on-surface),.025);border:1px solid rgba(var(--v-theme-on-surface),.07)}
.cmg-mv__tag{display:inline-flex;align-items:center;gap:3px;padding:0 6px;border-radius:999px;font-size:9.5px;font-weight:700;white-space:nowrap;flex-shrink:0;line-height:1.6}
.cmg-mv__tag--success{background:rgba(var(--v-theme-success),.14);color:rgb(var(--v-theme-success))}
.cmg-mv__tag--info{background:rgba(var(--v-theme-info),.14);color:rgb(var(--v-theme-info))}
.cmg-mv__tag--warning{background:rgba(var(--v-theme-warning),.16);color:rgb(var(--v-theme-warning))}
.cmg-mv__tag--default{background:rgba(var(--v-theme-on-surface),.09);color:rgba(var(--v-theme-on-surface),.68)}
.cmg-mv__pair{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:5px}
.cmg-mv__file{flex:0 1 45%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:rgba(var(--v-theme-on-surface),.78)}
.cmg-mv__arrow{flex-shrink:0;display:inline-flex;color:rgba(var(--v-theme-on-surface),.38)}
.cmg-mv__to{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:rgb(var(--v-theme-on-surface))}
.cmg-mv__st{flex-shrink:0;font-size:9.5px;font-weight:700;padding:0 6px;border-radius:999px;white-space:nowrap;line-height:1.6}
.cmg-mv__st--success{color:rgb(var(--v-theme-success));background:rgba(var(--v-theme-success),.12)}
.cmg-mv__st--info{color:rgb(var(--v-theme-info));background:rgba(var(--v-theme-info),.12)}
.cmg-mv__st--warning{color:rgb(var(--v-theme-warning));background:rgba(var(--v-theme-warning),.15)}
.cmg-mv__st--error{color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.14)}
.cmg-mv__st--default{color:rgba(var(--v-theme-on-surface),.65);background:rgba(var(--v-theme-on-surface),.08)}
.cmg-detail-note{font-size:10px;color:rgba(var(--v-theme-on-surface),.5);line-height:1.45;overflow-wrap:anywhere}
.cmg-recfoot{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 11px;border-top:1px solid rgba(var(--v-theme-on-surface),.08);min-height:36px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.58)}
.cmg-pages{display:flex;align-items:center;gap:3px}
.cmg-page-btn{border:1px solid transparent;background:transparent;color:rgba(var(--v-theme-on-surface),.68);font-size:10.5px;font-weight:600;min-width:24px;height:24px;padding:0 7px;border-radius:6px;cursor:pointer;line-height:1}
.cmg-page-btn:hover{background:rgba(var(--v-theme-on-surface),.06)}
.cmg-page-btn--on{background:rgba(var(--v-theme-primary),.14);color:rgb(var(--v-theme-primary));border-color:rgba(var(--v-theme-primary),.25)}
.cmg-page-btn:disabled{opacity:.35;cursor:default;pointer-events:none}
.cmg-mtab{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:0 0 auto}
.cmg-empty{flex:1 1 auto;padding:16px 12px;text-align:center;color:rgba(var(--v-theme-on-surface),.5);font-size:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
.cmg-loading{flex:1 1 auto;padding:38px 16px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:13px}
.cmg-alert{display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;font-size:11px;line-height:1.35;min-width:0}
.cmg-alert span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmg-alert--info{background:rgba(var(--v-theme-info),.11);color:rgb(var(--v-theme-info))}
.cmg-alert--error{background:rgba(var(--v-theme-error),.11);color:rgb(var(--v-theme-error))}
.cmg-alert--warning{background:rgba(var(--v-theme-warning),.12);color:rgb(var(--v-theme-warning))}
.cmg-alert__list{display:flex;flex-direction:column;gap:4px;flex:0 0 auto}
.cmg-modal-mask{position:absolute;inset:0;z-index:30;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:16px}
.cmg-modal-box{width:min(440px,100%);max-height:100%;overflow:auto;background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.14);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 16px 40px rgba(0,0,0,.3)}
@media (max-width:1000px){.cmg-grid{grid-template-columns:minmax(0,0.95fr) minmax(0,1.05fr)}.cmg-kv{gap:5px}.cmg-kv__item{padding:4px 6px}.cmg-kv__value{font-size:11px}}
@media (max-width:900px){
.cmg-recview__body .cmg-moves__list{grid-template-columns:minmax(0,1fr)}
.cmg-who__sub{display:none}
.cmg-fact__hint{display:none}
.cmg-fact{padding:5px 9px}
.cmg-fact__value{font-size:18px}
.cmg-page-btn{min-width:22px;padding:0 5px}
}
@media (max-width:640px){
.cmg-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.cmg-fact{flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;padding:6px 9px}
.cmg-fact__txt{width:100%}
.cmg-fact__value{font-size:17px}
.cmg-who__line{flex-wrap:wrap;row-gap:4px}
.cmg-who__chips{flex-wrap:wrap;overflow:visible}
.cmg-top__row{flex-wrap:wrap}
.cmg-top .cmg-top__actions{width:100%;justify-content:flex-end}
.cmg-mtab .cmg-top__actions{flex-shrink:0}
.cmg-mtab .cmg-top__actions .v-btn{font-size:11px;padding:0 8px;min-width:0}
.cmg-rec__summary{display:none}
.cmg-rec__badges{overflow:hidden}
.cmg-mv{padding:4px 6px;gap:5px}
.cmg-mv__pair{gap:4px}
.cmg-recfoot{flex-wrap:wrap}
}
:root[data-theme=glass] .cmg-card,:root[data-theme=glass] .cmg-top{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.10)}
:root[data-theme=glass] .cmg-mv{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.07)}
:root[data-theme=glass] .cmg-recview{background:rgba(28,28,32,.97)}
:root[data-theme=glass] .cmg-modal-box{background:rgba(28,28,32,.98)}`;

const WIDGET_CSS = `.cmgw-root{display:flex;flex-direction:column;gap:10px;padding:13px 14px;min-width:0;height:100%;box-sizing:border-box;border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:14px;background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface));color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;overflow:hidden}
.cmgw-root *,.cmgw-root *::before,.cmgw-root *::after{box-sizing:border-box}
.cmgw-head{display:flex;align-items:flex-start;gap:8px;min-width:0;flex:0 0 auto}
.cmgw-ico{width:30px;height:30px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.26),rgba(var(--v-theme-primary),.08));color:rgb(var(--v-theme-primary))}
.cmgw-title{min-width:0;flex:1 1 auto}
.cmgw-title__name{font-size:13px;font-weight:800;line-height:1.25;white-space:nowrap}
.cmgw-title__sub{font-size:10px;color:rgba(var(--v-theme-on-surface),.58);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmgw-head__side{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;min-width:0}
.cmgw-chips{display:flex;align-items:center;gap:4px;justify-content:flex-end;flex-wrap:wrap;max-width:150px}
.cmgw-chip{display:inline-flex;align-items:center;padding:0 6px;border-radius:999px;font-size:9.5px;line-height:1.7;font-weight:650;white-space:nowrap}
.cmgw-chip--primary{background:rgba(var(--v-theme-primary),.14);color:rgb(var(--v-theme-primary))}
.cmgw-chip--success{background:rgba(var(--v-theme-success),.14);color:rgb(var(--v-theme-success))}
.cmgw-chip--warning{background:rgba(var(--v-theme-warning),.16);color:rgb(var(--v-theme-warning))}
.cmgw-chip--info{background:rgba(var(--v-theme-info),.14);color:rgb(var(--v-theme-info))}
.cmgw-chip--error{background:rgba(var(--v-theme-error),.14);color:rgb(var(--v-theme-error))}
.cmgw-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.2);color:rgba(var(--v-theme-on-surface),.68)}
.cmgw-link{border:0;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));font-size:10px;font-weight:700;padding:2px 8px;border-radius:7px;cursor:pointer;white-space:nowrap;flex-shrink:0}
.cmgw-link:hover{background:rgba(var(--v-theme-primary),.2)}
.cmgw-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;flex:0 0 auto}
.cmgw-kpi__item{position:relative;min-width:0;padding:5px 7px 5px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08);display:flex;flex-direction:column;gap:2px;overflow:hidden}
.cmgw-kpi__item::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--cmgw-accent);opacity:.88}
.cmgw-kpi__label{display:flex;align-items:center;gap:3px;font-size:9.5px;color:rgba(var(--v-theme-on-surface),.68);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmgw-kpi__value{font-size:17px;font-weight:800;line-height:1.05;color:rgb(var(--v-theme-on-surface));white-space:nowrap}
.cmgw-grid{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1 1 auto}
.cmgw-panel{min-width:0;min-height:0;display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:10px;border:1px solid rgba(var(--v-theme-on-surface),.09);background:rgba(var(--v-theme-on-surface),.022)}
.cmgw-panel--runs{flex:1 1 auto;overflow:hidden}
.cmgw-panel__head{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;font-weight:700;flex:0 0 auto;min-width:0}
.cmgw-panel__hint{font-size:9.5px;font-weight:500;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.cmgw-bars{flex:0 0 auto;height:86px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));align-items:end;gap:3px;justify-items:center;padding-top:2px}
.cmgw-bar{min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px}
.cmgw-bar--pad{visibility:hidden}
.cmgw-bar__val{font-size:9.5px;font-weight:700;line-height:1;color:rgba(var(--v-theme-on-surface),.78);min-height:10px}
.cmgw-bar__track{width:100%;max-width:20px;flex:1 1 auto;min-height:38px;display:flex;flex-direction:column;border-radius:4px;background:rgba(var(--v-theme-on-surface),.05);overflow:hidden}
.cmgw-bar__seg{display:block;width:100%}
.cmgw-bar__lab{font-size:9px;line-height:1.2;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap}
.cmgw-runs{display:flex;flex-direction:column;gap:4px;min-height:0;flex:1 1 auto;overflow:hidden}
.cmgw-run{display:flex;align-items:center;gap:5px;min-width:0;padding:4px 6px;border-radius:7px;background:rgba(var(--v-theme-on-surface),.03);border:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px}
.cmgw-run__time{font-size:10px;font-weight:650;color:rgba(var(--v-theme-on-surface),.72);white-space:nowrap;flex-shrink:0}
.cmgw-run__tag{font-size:9px;font-weight:700;padding:0 5px;border-radius:999px;line-height:1.6;white-space:nowrap;flex-shrink:0}
.cmgw-run__tag--ok{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.cmgw-run__tag--info{background:rgba(var(--v-theme-info),.13);color:rgb(var(--v-theme-info))}
.cmgw-run__txt{min-width:0;flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:rgba(var(--v-theme-on-surface),.7)}
.cmgw-empty{flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:44px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.48)}
:root[data-theme=glass] .cmgw-root{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.10)}
:root[data-theme=glass] .cmgw-panel{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.07)}`;

const CONFIG_CSS = `.cmg-cfg{display:flex;flex-direction:column;gap:12px;min-width:0}
.cmg-sec .v-input{min-width:0}
.cmg-sec{margin:0;padding:0;border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;overflow:hidden;background:rgb(var(--v-theme-surface))}
.cmg-sec__head{display:flex;align-items:center;gap:6px;padding:8px 12px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08);font-size:12px;font-weight:700}
.cmg-sec__head .mdi{color:rgb(var(--v-theme-primary))}
.cmg-sec__body{padding:10px 12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.cmg-sec__body .cmg-span{grid-column:1/-1}
.cmg-sched{display:flex;flex-direction:column;gap:6px;grid-column:1/-1}
.cmg-sched__hint{font-size:11px;color:rgba(var(--v-theme-on-surface),.58);line-height:1.45}
.cmg-sched__next{font-size:11px;color:rgba(var(--v-theme-primary),.85);font-weight:600}
.cmg-cfg-span{grid-column:1/-1}
.cmg-ai-test{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.cmg-ai-test__msg{font-size:11px;line-height:1.4}
@media (max-width:640px){.cmg-sec__body{grid-template-columns:minmax(0,1fr);padding:8px 10px}}
:root[data-theme=glass] .cmg-sec{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.10)}`;

const BOOL_TRUE_TOKENS = new Set(["true", "t", "1", "yes", "y", "on", "enable", "enabled", "是", "真", "开", "开启", "启用", "打开"]);
const BOOL_FALSE_TOKENS = new Set(["false", "f", "0", "no", "n", "off", "disable", "disabled", "否", "假", "关", "关闭", "停用", "禁止"]);

function toBool(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number") return Number.isNaN(value) ? fallback : value !== 0;
  if (typeof value === "string") {
    let text = value.trim();
    if (text.length >= 2 && text[0] === text[text.length - 1] && (text[0] === "'" || text[0] === '"')) {
      text = text.slice(1, -1).trim();
    }
    const lowered = text.toLowerCase();
    if (["", "none", "null", "nil", "undefined"].includes(lowered)) return fallback;
    if (BOOL_TRUE_TOKENS.has(lowered)) return true;
    if (BOOL_FALSE_TOKENS.has(lowered)) return false;
    if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(lowered)) {
      const num = Number(lowered);
      return Number.isFinite(num) ? num !== 0 : fallback;
    }
    return fallback;
  }
  return Boolean(value);
}

function _injectCss(id, css) {
  if (typeof document === "undefined") return;
  let el = document.getElementById(id);
  if (!el) { el = document.createElement("style"); el.id = id; document.head.appendChild(el); }
  el.textContent = css;
}

export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, onUnmounted, resolveComponent } = sdk.vue;
  const tokens = sdk.ui.tokens;
  const ui = sdk.ui.components;
  const CronField = ui.CronField;
  const SchemaFields = ui.SchemaFields;
  // 在组件 setup 内解析 VIcon；若宿主未全局注册则回退到 MDI 字体标签，避免产生未解析的原生 <VIcon> 元素
  function useIcon() {
    const VIcon = typeof resolveComponent === "function" ? resolveComponent("VIcon") : "VIcon";
    return (name, size, style) => {
      const px = (size || 15) + "px";
      if (typeof VIcon === "string") {
        return h("i", { class: "mdi " + name, "aria-hidden": "true", style: Object.assign({ fontSize: px, lineHeight: 1, flexShrink: "0" }, style || {}) });
      }
      return h(VIcon, { icon: name, size: size || 15, style: style || null });
    };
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

  const api = (action, options) => sdk.request(BASE + action, options);
  const post = (action, body) => api(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });

  function notify(title, detail, tone) {
    if (sdk.ui && typeof sdk.ui.notify === "function") sdk.ui.notify({ title, detail, tone: tone || "success" });
  }

  function fmtTime(text) {
    const s = String(text || "");
    if (!s) return "—";
    return s.length >= 16 ? s.slice(5, 16) : s;
  }

  function scheduleText(cron) {
    const raw = String(cron || "").trim();
    if (!raw || raw === "* * * * *") return "每分钟轻量探测";
    const pretty = cronPretty(raw);
    return pretty ? ("定时探测 · " + pretty) : ("定时 " + raw);
  }

  // 常见 5 段 Cron 的友好文案（分钟/小时字段），识别不了就原样显示
  function cronPretty(expr) {
    const parts = String(expr || "").trim().split(/\s+/);
    if (parts.length !== 5) return "";
    const [min, hour, dom, mon, dow] = parts;
    const simpleTail = dom === "*" && mon === "*" && dow === "*";
    let m;
    if (simpleTail && hour === "*") {
      if (min === "*") return "每分钟";
      if ((m = /^\*\/(\d+)$/.exec(min))) return "每 " + m[1] + " 分钟";
      if ((m = /^(\d+)$/.exec(min))) return (m[1] === "0" ? "每小时整点" : ("每小时第 " + m[1] + " 分"));
    }
    if (simpleTail && hour !== "*") {
      if ((m = /^\*\/(\d+)$/.exec(hour)) && min === "0") return "每 " + m[1] + " 小时";
      if ((m = /^(\d+)$/.exec(hour)) && min === "0") return "每天 " + String(m[1]).padStart(2, "0") + ":00";
      if ((m = /^(\d+)$/.exec(hour)) && (m = [m[1], /^(\d+)$/.exec(min)?.[1]]).every((x) => x !== undefined)) {
        return "每天 " + String(m[0]).padStart(2, "0") + ":" + String(m[1]).padStart(2, "0");
      }
    }
    // 每月 / 每年：0 0 1 * *、30 3 1 * *、0 0 1 1 * 等
    const hhmm = () => {
      const h = /^(\d+)$/.exec(hour);
      const mi = /^(\d+)$/.exec(min);
      if (!h || !mi) return "";
      return String(h[1]).padStart(2, "0") + ":" + String(mi[1]).padStart(2, "0");
    };
    if (dow === "*") {
      // 每年：mon 为数字（可逗号多选），dom 为 * 或数字
      if (/^\d+(,\d+)*$/.test(mon) && hhmm()) {
        const months = mon.split(",").join("/");
        if (dom === "*") return "每年 " + months + " 月每天 " + hhmm();
        if (/^\d+$/.test(dom)) return "每年 " + months + " 月 " + dom + " 日 " + hhmm();
      }
      // 每月 / 每 N 天（mon 为 *）
      if (mon === "*" && /^\d+$/.test(dom) && hhmm()) return "每月 " + dom + " 日 " + hhmm();
      if (mon === "*" && /^\*\/(\d+)$/.test(dom) && hhmm()) return "每 " + dom.slice(2) + " 天 " + hhmm();
    }
    return "";
  }

  function shortId(text) {
    const str = String(text || "").trim();
    if (str.length <= 14) return str || "—";
    return str.slice(0, 7) + "…" + str.slice(-5);
  }

  function useSnapshot(intervalMs) {
    const snapshot = ref(null);
    const loading = ref(false);
    const error = ref("");
    let timer = null;
    let disposed = false;
    const load = async () => {
      try {
        const res = await api("page");
        if (disposed) return;
        if (res && res.data) {
          snapshot.value = res.data;
          error.value = "";
        } else if (res && typeof res === "object" && (res.enabled !== undefined || res.cron !== undefined)) {
          // 兼容 sdk.request 直接返回裸对象的宿主版本
          snapshot.value = res;
          error.value = "";
        } else if (res && res.success === false) {
          error.value = res.message || "加载状态失败";
        }
      } catch (err) {
        if (!disposed) error.value = (err && err.message) || String(err);
      }
    };
    const refresh = async () => {
      loading.value = true;
      await load();
      loading.value = false;
    };
    const start = () => {
      load();
      timer = setInterval(() => {
        if (typeof document === "undefined" || document.visibilityState === "visible") load();
      }, intervalMs || 15000);
    };
    const stop = () => {
      disposed = true;
      if (timer) clearInterval(timer);
      timer = null;
    };
    return { snapshot, loading, error, refresh, load, start, stop };
  }

  // ------------------------------------------------------------------
  // 配置页：自定义 editor（按 CC 传入的分区字段渲染 + Cron 调度器）
  // ------------------------------------------------------------------
  const MediaGuardConfigEditor = defineComponent({
    name: "MediaGuardConfigEditor",
    inheritAttrs: false,
    props: {
      modelValue: { type: Object, required: true },
      fields: { type: Array, default: () => [] },
      layout: { type: Object, default: null },
      disabled: Boolean,
      pluginId: { type: String, default: PLUGIN_ID },
      extensionDomain: { type: String, default: "" },
      extensionKey: { type: String, default: "" },
    },
    emits: ["update:modelValue"],
    setup(props, { emit }) {
      _injectCss("cmg-cfg-style", CONFIG_CSS);
      const AI_PROVIDERS = [
        { label: "自定义（OpenAI 兼容）", value: "custom" },
        { label: "OpenAI", value: "openai" },
        { label: "DeepSeek", value: "deepseek" },
        { label: "DeepSeek 推理（deepseek-reasoner）", value: "deepseek-reasoner" },
        { label: "月之暗面 Kimi", value: "moonshot" },
        { label: "阿里云百炼（通义千问）", value: "dashscope" },
        { label: "智谱 GLM", value: "zhipu" },
        { label: "硅基流动 SiliconFlow", value: "siliconflow" },
        { label: "OpenRouter", value: "openrouter" },
        { label: "Ollama（本地）", value: "ollama" },
      ];
      const AI_BASE_URLS = {
        openai: "https://api.openai.com/v1", deepseek: "https://api.deepseek.com/v1",
        "deepseek-reasoner": "https://api.deepseek.com/v1", moonshot: "https://api.moonshot.cn/v1",
        dashscope: "https://dashscope.aliyuncs.com/compatible-mode/v1",
        zhipu: "https://open.bigmodel.cn/api/paas/v4", siliconflow: "https://api.siliconflow.cn/v1",
        openrouter: "https://openrouter.ai/api/v1", ollama: "http://127.0.0.1:11434/v1", custom: "",
      };
      const FALLBACK = {
        enabled: { label: "启用整理守护", input_type: "switch" },
        dashboard_widget_enabled: { label: "显示仪表盘组件", input_type: "switch" },
        poll_cron: { label: "自动探测 Cron 表达式", input_type: "text" },
        run_once: { label: "测试 / 立即运行一次", input_type: "switch" },
        dry_run: { label: "仅预演不修改", input_type: "switch" },
        notification_enabled: { label: "运行后发送通知", input_type: "switch" },
        storage_id: { label: "网盘存储", input_type: "resource_select", resource_kind: "storage", required_capabilities: ["browse"] },
        inbox_id: { label: "CC 转存目录 ID", input_type: "text" },
        other_id: { label: "CC 转存-其他文件目录 ID", input_type: "text" },
        extras_id: { label: "番外归档目录 ID", input_type: "text" },
        cleanup_wait_hours: { label: "交接后清理等待时间（小时）", input_type: "number" },
        trigger_cc_organize: { label: "交接后自动触发 CC 网盘整理", input_type: "switch" },
        ai_enabled: { label: "启用 AI 识别增强", input_type: "switch" },
        ai_provider: { label: "模型厂商", input_type: "select" },
        ai_model: { label: "模型名称", input_type: "text" },
        ai_api_base: { label: "API 地址", input_type: "text" },
        ai_api_key: { label: "API Key", input_type: "password", secret: true },
        ai_search_enabled: { label: "AI 无法判断时联网搜索", input_type: "switch" },
        ai_search_mode: { label: "搜索方式", input_type: "select" },
        ai_search_api_base: { label: "搜索 API 地址", input_type: "text" },
        ai_search_api_key: { label: "搜索 API Key", input_type: "password", secret: true },
      };
      const update = (patch) => emit("update:modelValue", { ...(props.modelValue || {}), ...patch });
      const DEFAULTS = { ai_provider: "custom", ai_search_mode: "builtin" };
      const val = (key) => {
        const mv = props.modelValue || {};
        if (mv[key] !== undefined && mv[key] !== null) return mv[key];
        const found = (props.fields || []).find((f) => f.key === key);
        if (found && found.default !== undefined) return found.default;
        return DEFAULTS[key] !== undefined ? DEFAULTS[key] : "";
      };
      // 切换厂商时的地址联动统一在 ai_provider Select 的 change 回调中处理，避免双重触发
      const aiTesting = ref(false);
      const aiTestMsg = ref("");
      const aiTestOk = ref(false);
      const testAi = async () => {
        if (aiTesting.value) return;
        aiTesting.value = true;
        aiTestMsg.value = "";
        aiTestOk.value = false;
        try {
          const mv = props.modelValue || {};
          const cfg = {};
          for (const key of ["ai_enabled", "ai_provider", "ai_model", "ai_api_base", "ai_api_key", "ai_search_enabled", "ai_search_mode", "ai_search_api_base", "ai_search_api_key"]) {
            if (mv[key] !== undefined) cfg[key] = mv[key];
          }
          if (mv.ai_api_key_configured === true && !String(cfg.ai_api_key || "").trim() && mv.ai_api_key_clear !== true) delete cfg.ai_api_key;
          if (mv.ai_search_api_key_configured === true && !String(cfg.ai_search_api_key || "").trim() && mv.ai_search_api_key_clear !== true) delete cfg.ai_search_api_key;
          const saved = await post("ai_test", { config: cfg });
          const res = saved && saved.success === false ? saved : ((saved && saved.data) || saved || {});
          const ok = res.ok !== undefined ? !!res.ok : !!res.success;
          aiTestOk.value = ok;
          let msg = ok ? ("模型连接正常：" + (res.reply || res.model || "")) : (res.error || res.message || "测试失败");
          if (res.search && res.search.enabled) {
            msg += res.search.ok === true ? " · 联网搜索正常" : (" · 联网搜索失败：" + (res.search.error || "无结果"));
          }
          aiTestMsg.value = msg;
        } catch (err) {
          aiTestOk.value = false;
          aiTestMsg.value = (err && err.message) || String(err);
        } finally {
          aiTesting.value = false;
        }
      };
      const nextRun = computed(() => {
        const mv = props.modelValue || {};
        const raw = String((mv.poll_cron !== undefined && mv.poll_cron !== null && mv.poll_cron !== "" ? mv.poll_cron : val("poll_cron")) || "* * * * *").trim() || "* * * * *";
        const parts = raw.split(/\s+/);
        if (parts.length !== 5) return "Cron 表达式格式不正确（需 5 段，如 * * * * *）";
        const pretty = cronPretty(raw);
        return "当前表达式：" + raw + (pretty && pretty !== "每分钟" ? "（" + pretty + "）" : "");
      });

      // CC 传入的字段即当前分区的字段；props.fields 为空或异常时才用全量兜底
      const mergedFields = computed(() => {
        const incoming = (props.fields || []).filter((f) => f && f.key && f.key !== "cron" && f.key !== "stable_hours");
        if (incoming.length) {
          return incoming.map((f) => Object.assign({}, FALLBACK[f.key] || {}, f));
        }
        return Object.keys(FALLBACK).map((key) => Object.assign({ key }, FALLBACK[key]));
      });

      const renderField = (fd) => {
        if ((fd.key === "ai_search_api_base" || fd.key === "ai_search_api_key") && String(val("ai_search_mode") || "builtin") !== "api") {
          return null;
        }
        if (fd.key === "ai_search_mode") {
          return h(ui.Select, {
            key: fd.key, modelValue: String(val("ai_search_mode") || "builtin"), disabled: props.disabled,
            label: fd.label || "搜索方式", items: [
              { label: "内置免费搜索（推荐，无需配置）", value: "builtin" },
              { label: "自定义搜索 API（Tavily / Brave / Serper / SearXNG）", value: "api" },
            ], itemTitle: "label", itemValue: "value",
            prependInnerIcon: fd.icon || "mdi-magnify", hideDetails: "auto",
            hint: fd.description || "", persistentHint: Boolean(fd.description),
            class: fd.span ? "cmg-cfg-span" : null,
            "onUpdate:modelValue": (v) => update({ ai_search_mode: String(v || "builtin") }),
          });
        }
        if (fd.key === "ai_provider") {
          return h(ui.Select, {
            key: fd.key, modelValue: String(val("ai_provider") || "custom"), disabled: props.disabled,
            label: fd.label || "模型厂商", items: AI_PROVIDERS, itemTitle: "label", itemValue: "value",
            prependInnerIcon: fd.icon || "mdi-domain", hideDetails: "auto",
            hint: fd.description || "", persistentHint: Boolean(fd.description),
            class: fd.span ? "cmg-cfg-span" : null,
            "onUpdate:modelValue": (v) => {
              const next = String(v || "custom");
              const cur = String((props.modelValue || {}).ai_api_base || "").trim();
              const known = Object.values(AI_BASE_URLS);
              const patch = { ai_provider: next };
              if (!cur || known.includes(cur)) patch.ai_api_base = AI_BASE_URLS[next] || "";
              if (next === "deepseek-reasoner" && !String(val("ai_model") || "").trim()) patch.ai_model = "deepseek-reasoner";
              update(patch);
            },
          });
        }
        if (fd.key === "poll_cron" || fd.key === "cron") {
          const raw = String(props.modelValue && props.modelValue.poll_cron ? props.modelValue.poll_cron : "* * * * *");
          return h("div", { key: fd.key, class: "cmg-sched" }, [
            CronField
              ? h(CronField, {
                  modelValue: raw, disabled: props.disabled,
                  field: Object.assign({}, fd, { label: fd.label || "自动探测 Cron 表达式" }),
                  "onUpdate:modelValue": (v) => update({ poll_cron: String(v || "* * * * *") }),
                })
              : h(ui.TextField, { modelValue: raw, disabled: props.disabled, label: fd.label || "自动探测 Cron 表达式", placeholder: fd.placeholder || "* * * * *", hideDetails: "auto", "onUpdate:modelValue": (v) => update({ poll_cron: String(v || "* * * * *") }) }),
            h("div", { class: "cmg-sched__next" }, nextRun.value),
          ]);
        }
        // 外层网格项承载 span（SchemaFields 根节点是独立网格，span 类落在内层不会跨外层列）
        return h("div", { key: fd.key, class: fd.span ? "cmg-cfg-span" : null, style: { minWidth: "0" } }, [
          h(SchemaFields, {
            modelValue: props.modelValue, disabled: props.disabled, pluginId: props.pluginId || PLUGIN_ID,
            compact: true, fields: [fd], layout: { columns: 1, row_gap: 8, column_gap: 8 },
            "onUpdate:modelValue": (v) => emit("update:modelValue", v),
          }),
        ]);
      };

      return () => {
        const fields = mergedFields.value;
        const isAI = fields.some((f) => String(f.key || "").startsWith("ai_"));
        const children = fields.map(renderField).filter(Boolean);
        if (isAI) {
          children.push(h("div", { key: "__ai_test", class: "cmg-ai-test" }, [
            h(ui.Button, { size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-connection", loading: aiTesting.value, disabled: props.disabled, onClick: testAi }, () => (aiTesting.value ? "测试中…" : "测试 AI 连接")),
            aiTestMsg.value ? h("span", { class: "cmg-ai-test__msg", style: { color: aiTestOk.value ? "rgb(var(--v-theme-success))" : "rgb(var(--v-theme-error))" } }, aiTestMsg.value) : null,
          ]));
        }
        return h("div", { class: "cmg-cfg" }, [
          h("section", { class: "cmg-sec" }, [
            h("div", { class: "cmg-sec__body" }, children),
          ]),
        ]);
      };
    },
  });

  // ------------------------------------------------------------------
  // 统计页（plugin.statistics）
  // ------------------------------------------------------------------
  const MediaGuardPanel = defineComponent({
    name: "MediaGuardStatistics",
    props: { context: { type: Object, required: true } },
    setup(props) {
      _injectCss("cmg-stats-style", STATS_CSS);
      const mobile = useMobile(900);
      const vueWatch = typeof sdk.vue.watch === "function" ? sdk.vue.watch : (() => () => {});
      const vueNextTick = typeof sdk.vue.nextTick === "function" ? sdk.vue.nextTick : ((cb) => Promise.resolve().then(cb));
      const state = useSnapshot(15000);
      const scanning = ref(false);
      const scanResult = ref(null);
      const actionError = ref("");
      const manualTarget = ref(null);
      const manualAction = ref("handoff");
      const manualName = ref("");
      const manualBusy = ref(false);
      // 单页无滚动：动态每页条数 + 分页 + 明细区域浮层
      const pageSize = ref(8);
      const pageNum = ref(1);
      const detailKey = ref("");
      const mobileTab = ref("records");
      let listEl = null;
      let resizeObs = null;
      const measurePage = () => {
        if (!listEl || typeof listEl.clientHeight !== "number") return;
        const style = typeof window !== "undefined" && window.getComputedStyle ? window.getComputedStyle(listEl) : null;
        const padY = style ? (parseFloat(style.paddingTop || "0") + parseFloat(style.paddingBottom || "0")) : 14;
        const innerH = listEl.clientHeight - padY;
        if (innerH < 40) return;
        const listBox = listEl.querySelector(".cmg-reclist");
        let pitch = 42;
        let gap = 5;
        if (listBox) {
          const row = listBox.querySelector(".cmg-rec");
          const cs = window.getComputedStyle ? window.getComputedStyle(listBox) : null;
          gap = parseFloat((cs && cs.rowGap) || "5") || 5;
          if (row && row.offsetHeight > 10) pitch = row.offsetHeight + gap;
        }
        // 末行下方多留 1 像素余量，避免恰好贴边时撑出滚动条
        const fit = Math.max(2, Math.floor((innerH + gap - 1) / Math.max(20, pitch)));
        if (fit !== pageSize.value) pageSize.value = fit;
      };
      const setListEl = (el) => {
        if (listEl === el) return;
        if (resizeObs && listEl) { try { resizeObs.unobserve(listEl); } catch (_) {} }
        listEl = el;
        if (el) {
          measurePage();
          if (typeof ResizeObserver !== "undefined") {
            if (!resizeObs) resizeObs = new ResizeObserver(() => measurePage());
            resizeObs.observe(el);
          }
          vueNextTick(measurePage);
        }
      };
      const onKeydown = (ev) => {
        if (ev && ev.key === "Escape") {
          if (manualTarget.value && !manualBusy.value) manualTarget.value = null;
          else if (detailKey.value) detailKey.value = "";
        }
      };
      onMounted(() => {
        state.start();
        if (typeof window !== "undefined") window.addEventListener("keydown", onKeydown);
        setTimeout(measurePage, 120);
      });
      onUnmounted(() => {
        state.stop();
        if (typeof window !== "undefined") window.removeEventListener("keydown", onKeydown);
        if (resizeObs) { try { resizeObs.disconnect(); } catch (_) {} resizeObs = null; }
      });
      const icon = useIcon();
      const chip = (text, color) => h("span", { class: "cmg-chip cmg-chip--" + (color || "default") }, text);

      const manualMove = (mv) => {
        manualTarget.value = mv;
        manualAction.value = "handoff";
        manualName.value = mv.to && mv.to !== "—" ? mv.to : (mv.from || "");
      };
      const submitManual = async () => {
        const mv = manualTarget.value;
        if (!mv || manualBusy.value) return;
        manualBusy.value = true;
        try {
          const res = await post("manual", { id: mv.id, action: manualAction.value, target_name: manualName.value || "" });
          const data = (res && res.data) || res || {};
          notify("媒体整理守护", data.message || (data.status === "success" ? "手动处理完成" : "手动处理失败"), data.status === "success" ? "success" : "warning");
          if (data.status === "success") {
            manualTarget.value = null;
            actionError.value = "";
          } else {
            actionError.value = data.message || "手动处理失败";
          }
          await state.refresh();
        } catch (err) { actionError.value = (err && err.message) || String(err); } finally {
          manualBusy.value = false;
        }
      };

      const runAction = async (action) => {
        if (scanning.value) return;
        scanning.value = true;
        actionError.value = "";
        try {
          const res = await post(action, {});
          if (res && res.success === false) {
            actionError.value = res.message || "执行失败";
          } else {
            const data = (res && res.data) || res || {};
            if (data.status === "skipped") {
              const reason = data.reason === "already_running" ? "已有扫描任务正在运行，本次未重复执行" : ("已跳过：" + (data.reason || "未知原因"));
              scanResult.value = null;
              notify("媒体整理守护", reason, "warning");
              return;
            }
            scanResult.value = data;
            const prefix = toBool(data.apply) ? "执行完成" : "预演完成";
            notify("媒体整理守护", prefix + "：扫描 " + Number(data.scanned || 0) + " · 交接 " + Number(data.applied || 0) + " · 番外 " + Number(data.archived || 0) + " · 删广告 " + Number(data.deleted_ads || 0) + " · 失败 " + Number(data.failed || 0) + (data.budget_stopped ? "（已达单轮时限，剩余下轮继续）" : ""), Number(data.failed || 0) > 0 ? "warning" : "success");
            await state.refresh();
          }
        } catch (err) {
          actionError.value = (err && err.message) || String(err);
        } finally {
          scanning.value = false;
        }
      };

      function fact(iconName, label, val, hint, color, accentVar) {
        return h("div", {
          class: "cmg-fact", title: label + "：" + val + (hint ? ("（" + hint + "）") : ""),
          style: { "--cmg-accent": "rgb(var(--v-theme-" + (accentVar || "primary") + "))" },
        }, [
          h("div", { class: "cmg-fact__txt" }, [
            h("div", { class: "cmg-fact__label" }, [icon(iconName, 13, { color: color || "rgb(var(--v-theme-primary))" }), h("span", null, label)]),
            hint ? h("div", { class: "cmg-fact__hint" }, hint) : null,
          ]),
          h("div", { class: "cmg-fact__value" }, val),
        ]);
      }
      function kv(label, val, sub, span, title) {
        return h("div", { class: "cmg-kv__item" + (span ? " cmg-kv__item--span" : ""), title: title || sub || null }, [
          h("div", { class: "cmg-kv__label" }, label),
          h("div", { class: "cmg-kv__value" }, val),
          sub ? h("div", { class: "cmg-kv__sub" }, sub) : null,
        ]);
      }

      function renderTop(snap, opts) {
        const bare = !!(opts && opts.bare);
        const last = snap.last_run || {};
        const totals = snap.totals || {};
        const enabled = toBool(snap.enabled);
        const dryRun = toBool(snap.dry_run, true);
        const running = toBool(snap.running);
        const aiOn = toBool(snap.ai_enabled);
        const aiSearch = toBool(snap.ai_search_enabled);
        const actions = h("div", { class: "cmg-top__actions" }, [
          h(ui.Button, { size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-radar", loading: scanning.value, disabled: scanning.value, onClick: () => runAction("scan") }, () => (scanning.value ? "扫描中…" : "立即预演")),
          h(ui.Button, { size: "small", variant: "tonal", color: "success", prependIcon: "mdi-play-circle-outline", loading: scanning.value, disabled: scanning.value || dryRun, title: dryRun ? "当前为「仅预演不修改」，请先在配置中关闭后再实际执行" : "", onClick: () => runAction("apply") }, () => (scanning.value ? "执行中…" : "立即执行")),
        ]);
        if (bare) return actions;
        return h("div", { class: "cmg-top" }, [
          h("div", { class: "cmg-top__row" }, [
            h("div", { class: "cmg-ico" }, [icon("mdi-shield-check-outline", 23)]),
            h("div", { class: "cmg-who" }, [
              h("div", { class: "cmg-who__line" }, [
                h("div", { class: "cmg-who__name" }, "媒体整理守护"),
                h("div", { class: "cmg-who__chips" }, [
                  chip(running ? "正在扫描" : (enabled ? "已启用" : "未启用"), running ? "info" : (enabled ? "success" : "warning")),
                  chip(dryRun ? "仅预演" : "实际执行", dryRun ? "info" : "success"),
                  chip(aiOn ? ("AI " + (snap.ai_model || "已启用") + (aiSearch ? " · 搜索" : "")) : "AI 未启用", aiOn ? "primary" : "outline"),
                ]),
              ]),
              h("div", { class: "cmg-who__sub" }, "最近运行 " + fmtTime(last.time) + " · 累计运行 " + Number(totals.runs || 0) + " 次 · 停止转存满 90 秒自动处理 · 清理等待 " + Number(snap.cleanup_wait_hours || 1) + "h · 服务时间 " + fmtTime(snap.server_time)),
            ]),
            actions,
          ]),
          h("div", { class: "cmg-strip" }, [
            fact("mdi-swap-horizontal-bold", "视频交接", String(totals.applied || 0), "累计交给 CC 转存", "rgb(var(--v-theme-success))", "success"),
            fact("mdi-folder-star-outline", "番外归档", String(totals.archived || 0), "字幕/附件归档", "rgb(var(--v-theme-info))", "info"),
            fact("mdi-block-helper", "广告删除", String(totals.deleted_ads || 0), "识别为广告并删除", "rgb(var(--v-theme-warning))", "warning"),
            fact("mdi-alert-circle-outline", "失败 / 冲突", String(totals.failed || 0), "累计失败或同名冲突", "rgb(var(--v-theme-error))", "error"),
          ]),
        ]);
      }

      function renderTopKpiOnly(snap) {
        const totals = snap.totals || {};
        return h("div", { class: "cmg-strip", style: { marginTop: "0", flex: "0 0 auto" } }, [
          fact("mdi-swap-horizontal-bold", "视频交接", String(totals.applied || 0), "累计交给 CC 转存", "rgb(var(--v-theme-success))", "success"),
          fact("mdi-folder-star-outline", "番外归档", String(totals.archived || 0), "字幕/附件归档", "rgb(var(--v-theme-info))", "info"),
          fact("mdi-block-helper", "广告删除", String(totals.deleted_ads || 0), "识别为广告并删除", "rgb(var(--v-theme-warning))", "warning"),
          fact("mdi-alert-circle-outline", "失败 / 冲突", String(totals.failed || 0), "累计失败或同名冲突", "rgb(var(--v-theme-error))", "error"),
        ]);
      }

      function renderAlerts(snap) {
        const items = [];
        if (actionError.value) items.push(h("div", { class: "cmg-alert cmg-alert--error" }, [icon("mdi-alert-circle-outline", 15), h("span", null, actionError.value)]));
        if (state.error.value) items.push(h("div", { class: "cmg-alert cmg-alert--error" }, [icon("mdi-alert-circle-outline", 15), h("span", null, "状态加载失败：" + state.error.value)]));
        if (scanResult.value) {
          const r = scanResult.value;
          const tail = (r.budget_stopped ? " · 已达单轮时限，剩余下轮继续" : "") + (r.ai && r.ai.error ? " · AI：" + r.ai.error : "");
          items.push(h("div", { class: "cmg-alert cmg-alert--" + (Number(r.failed || 0) > 0 || (r.ai && r.ai.error) ? "warning" : "info") }, [icon("mdi-information-outline", 15), h("span", null,
            "本次扫描 " + Number(r.scanned || 0) + " 项 · 视频 " + Number(r.videos || 0) + (toBool(r.apply) ? (" · 交接 " + Number(r.applied || 0) + " · 番外 " + Number(r.archived || 0) + " · 广告 " + Number(r.deleted_ads || 0)) : (" · 将处理 " + Number((r.move_counts || {}).would || 0) + " 项")) + " · 失败 " + Number(r.failed || 0) + tail)]));
        }
        return items.length ? h("div", { class: "cmg-alert__list" }, items) : null;
      }

      function renderStatus(snap) {
        const last = snap.last_run || {};
        return h("div", { class: "cmg-card", style: { flex: "0 0 auto" } }, [
          h("div", { class: "cmg-head" }, [
            h("span", { class: "cmg-head__icon" }, [icon("mdi-folder-cog-outline", 13)]),
            h("span", { class: "cmg-head__title" }, "目录与调度"),
            h("div", { class: "cmg-spacer" }),
            chip("静默 90 秒", "default"),
          ]),
          h("div", { class: "cmg-body" }, [
            h("div", { class: "cmg-kv" }, [
              kv("网盘存储", "115 云存储", shortId(snap.storage_id), false, snap.storage_id),
              kv("调度方式", scheduleText(snap.cron), snap.next_run ? "下次 " + fmtTime(snap.next_run) : "无下次检查", false),
              kv("暂存扫描目录", "CC 转存-其他文件", "ID " + shortId(snap.other_id), false, snap.other_id),
              kv("交接目标目录", "CC 转存", "ID " + shortId(snap.inbox_id), false, snap.inbox_id),
              kv("番外归档目录", "字幕 / 附件归档", "ID " + shortId(snap.extras_id), false, snap.extras_id),
              kv("最近运行", fmtTime(last.time) || "—", "扫 " + Number(last.scanned || 0) + " · 交 " + Number(last.applied || 0) + " · 败 " + Number(last.failed || 0), false, "扫描 " + Number(last.scanned || 0) + " · 交接 " + Number(last.applied || 0) + " · 失败 " + Number(last.failed || 0)),
            ]),
          ]),
        ]);
      }

      function renderDayColumns(days, max) {
        const cols = [];
        if (days.length < 7) {
          for (let i = 0; i < 7 - days.length; i++) {
            cols.push(h("div", { class: "cmg-daybar cmg-daybar--pad", key: "pad-" + i }, [
              h("div", { class: "cmg-daybar__val" }, "0"),
              h("div", { class: "cmg-daybar__track" }),
              h("div", { class: "cmg-daybar__lab" }, "—"),
            ]));
          }
        }
        days.forEach((d, i) => {
          const a = Number(d.applied || 0);
          const b = Number(d.archived || 0);
          const c = Number(d.deleted_ads || 0);
          const total = a + b + c;
          const pct = (n) => (n > 0 ? Math.max(2, (n / max) * 100) : 0).toFixed(2) + "%";
          cols.push(h("div", { class: "cmg-daybar", key: "day-" + i, title: d.day + "：交接 " + a + " · 番外 " + b + " · 广告 " + c }, [
            h("div", { class: "cmg-daybar__val" }, String(total)),
            h("div", { class: "cmg-daybar__track" }, [
              a > 0 ? h("div", { class: "cmg-daybar__seg", style: { height: pct(a), background: "rgb(var(--v-theme-success))" } }) : null,
              b > 0 ? h("div", { class: "cmg-daybar__seg", style: { height: pct(b), background: "rgb(var(--v-theme-info))" } }) : null,
              c > 0 ? h("div", { class: "cmg-daybar__seg", style: { height: pct(c), background: "rgb(var(--v-theme-warning))" } }) : null,
            ]),
            h("div", { class: "cmg-daybar__lab" }, String(d.day || "").slice(5)),
          ]));
        });
        return cols;
      }

      function renderDays(snap) {
        const days = Array.isArray(snap.days) ? snap.days : [];
        const sums = days.reduce((acc, d) => {
          acc.applied += Number(d.applied || 0);
          acc.archived += Number(d.archived || 0);
          acc.deleted_ads += Number(d.deleted_ads || 0);
          return acc;
        }, { applied: 0, archived: 0, deleted_ads: 0 });
        const max = Math.max(1, ...days.map((d) => (Number(d.applied || 0) + Number(d.archived || 0) + Number(d.deleted_ads || 0))));
        const totalAll = sums.applied + sums.archived + sums.deleted_ads;
        return h("div", { class: "cmg-card cmg-card--grow" }, [
          h("div", { class: "cmg-head" }, [
            h("span", { class: "cmg-head__icon" }, [icon("mdi-chart-column", 13)]),
            h("span", { class: "cmg-head__title" }, "近 7 日处理量"),
            h("div", { class: "cmg-spacer" }),
            chip("累计 " + totalAll + " 项", "default"),
          ]),
          h("div", { class: "cmg-body cmg-body--chart" }, [
            h("div", { class: "cmg-chart-meta" }, [
              h("span", null, [h("i", { class: "cmg-dot", style: { background: "rgb(var(--v-theme-success))" } }), "交接 " + sums.applied]),
              h("span", null, [h("i", { class: "cmg-dot", style: { background: "rgb(var(--v-theme-info))" } }), "番外 " + sums.archived]),
              h("span", null, [h("i", { class: "cmg-dot", style: { background: "rgb(var(--v-theme-warning))" } }), "广告 " + sums.deleted_ads]),
            ]),
            days.length
              ? h("div", { class: "cmg-daybars" }, renderDayColumns(days, max))
              : h("div", { class: "cmg-empty" }, [icon("mdi-chart-bar", 20), h("span", null, "暂无处理数据")]),
          ]),
        ]);
      }

      const ACTION_META = {
        handoff: { label: "交接", icon: "mdi-swap-horizontal-bold", color: "success" },
        archive: { label: "番外", icon: "mdi-folder-star-outline", color: "info" },
        delete_ad: { label: "删广告", icon: "mdi-block-helper", color: "warning" },
        skip: { label: "跳过", icon: "mdi-skip-next-outline", color: "default" },
        cleanup: { label: "清空目录", icon: "mdi-broom", color: "default" },
      };
      const STATUS_META = {
        ok: { label: "完成", color: "success" },
        would: { label: "将处理", color: "info" },
        conflict: { label: "冲突", color: "warning" },
        failed: { label: "失败", color: "error" },
        deleted_ad: { label: "已删除", color: "warning" },
        archived: { label: "已归档", color: "info" },
        applied: { label: "已交接", color: "success" },
      };
      const actionMeta = (a) => ACTION_META[a] || { label: String(a || "其他"), icon: "mdi-arrow-right", color: "default" };
      const statusMeta = (st) => STATUS_META[st] || { label: String(st || ""), color: "default" };

      function moveRow(mv, idx) {
        const am = actionMeta(mv.action);
        const sm = statusMeta(mv.status);
        const aiTitle = mv.search ? ("联网搜索判定：" + (mv.ai || "") + (mv.query ? "（搜索词：" + mv.query + "）" : "")) : (mv.ai || "");
        const fullFrom = mv.source ? (mv.source + "/" + (mv.from || "")) : (mv.from || "—");
        return h("div", { class: "cmg-mv", key: String(idx), title: fullFrom + " → " + (mv.to || "—") + (aiTitle ? "\n" + aiTitle : "") }, [
          h("span", { class: "cmg-mv__tag cmg-mv__tag--" + am.color }, [icon(am.icon, 11), h("span", null, am.label)]),
          h("div", { class: "cmg-mv__pair" }, (mv.from && mv.to && mv.from !== mv.to)
            ? [
                h("span", { class: "cmg-mv__file" }, mv.from),
                h("span", { class: "cmg-mv__arrow" }, [icon("mdi-arrow-right", 11)]),
                h("span", { class: "cmg-mv__to" }, mv.to),
              ]
            : [h("span", { class: "cmg-mv__to" }, mv.to || mv.from || "—")]),
          mv.ai ? h("span", { class: "cmg-mv__st cmg-mv__st--info", title: aiTitle }, mv.search ? "AI·搜" : "AI") : null,
          h("span", { class: "cmg-mv__st cmg-mv__st--" + sm.color }, sm.label),
          (mv.status === "failed" || mv.status === "conflict") && mv.id
            ? h(ui.Button, { size: "x-small", variant: "text", color: "warning", style: { flexShrink: "0" }, onClick: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); manualMove(mv); } }, () => "手动处理")
            : null,
        ]);
      }

      function recordSummaryText(item) {
        const isApply = toBool(item.apply, false);
        const scanned = Number(item.scanned || 0);
        const applied = Number(item.applied || 0);
        const archived = Number(item.archived || 0);
        const deletedAds = Number(item.deleted_ads || 0);
        const failed = Number(item.failed || 0);
        if (!scanned && !applied && !archived && !deletedAds) return "暂无待处理文件";
        if (isApply) {
          const parts = [];
          if (applied) parts.push("交接 " + applied);
          if (archived) parts.push("番外 " + archived);
          if (deletedAds) parts.push("删广告 " + deletedAds);
          if (failed) parts.push("失败 " + failed);
          return parts.length ? ("处理 " + (applied + archived + deletedAds) + " 项") : ("扫描 " + scanned + " 项 · 无移动");
        }
        const would = Number((item.move_counts || {}).would || 0);
        return "预演：扫描 " + scanned + " 项 · 可处理 " + would + " 项";
      }

      function renderRecordDetail(item) {
        const isApply = toBool(item.apply, false);
        const raw = Array.isArray(item.moves) ? item.moves : [];
        const cleanupMoves = Array.isArray(item.cleanup_moves) ? item.cleanup_moves : [];
        const allMoves = raw.concat(cleanupMoves);
        const ai = item.ai || {};
        const sr = ai.search || {};
        const notes = [];
        if (toBool(ai.enabled) && (Number(ai.failed_total || 0) > 0 || ai.error)) {
          let t = "AI 判定 " + Number(ai.checked || 0) + "/" + Number(ai.failed_total || 0);
          if (Number(ai.skipped || 0) > 0) t += " · 跳过 " + Number(ai.skipped);
          if (Number(ai.pending || 0) > 0) t += " · 待 AI " + Number(ai.pending);
          if (sr.used || Number(sr.count || 0) > 0) t += " · 联网搜索 " + Number(sr.count || 0) + " 项";
          if (ai.error) t += "（AI 异常：" + ai.error + "）";
          else if (sr.error) t += "（搜索异常）";
          notes.push(t);
        }
        if (item.truncated && allMoves.length >= 60) notes.push("明细最多展示 60 条，其余将在后续运行中继续处理");
        if (item.cleanup_reason && item.cleanup_reason !== "仍有文件未完成处理") notes.push("空目录清理：" + item.cleanup_reason);

        const detailNodes = [
          h("div", { class: "cmg-detail-bar" }, [
            chip(isApply ? "实际执行" : "预演", isApply ? "success" : "info"),
            Number(item.scanned || 0) ? h("span", null, "扫描 " + Number(item.scanned || 0) + " 项") : null,
            Number(item.applied || 0) ? h("span", { style: { color: "rgb(var(--v-theme-success))" } }, "交接 " + Number(item.applied)) : null,
            Number(item.archived || 0) ? h("span", { style: { color: "rgb(var(--v-theme-info))" } }, "番外 " + Number(item.archived)) : null,
            Number(item.deleted_ads || 0) ? h("span", { style: { color: "rgb(var(--v-theme-warning))" } }, "广告 " + Number(item.deleted_ads)) : null,
            Number(item.failed || 0) ? h("span", { style: { color: "rgb(var(--v-theme-error))" } }, "失败 " + Number(item.failed)) : null,
            !Number(item.applied || 0) && !Number(item.archived || 0) && !Number(item.deleted_ads || 0) ? h("span", null, "本轮无移动文件") : null,
          ]),
        ];
        if (allMoves.length) detailNodes.push(h("div", { class: "cmg-moves__list" }, allMoves.map(moveRow)));
        notes.forEach((n, i) => detailNodes.push(h("div", { class: "cmg-detail-note", key: "note-" + i }, n)));

        return h("div", {
          class: "cmg-rec__detail",
          onClick: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); },
        }, detailNodes);
      }

      const recordFilter = ref("active");
      vueWatch(recordFilter, () => {
        pageNum.value = 1;
        detailKey.value = "";
        vueNextTick(measurePage);
      });
      const toggleExpand = (item, index) => {
        const key = String(item.time || "") + ":" + index;
        detailKey.value = detailKey.value === key ? "" : key;
      };

      function renderRecordItem(item, index) {
        const key = String(item.time || "") + ":" + index;
        const selected = detailKey.value === key;
        const isApply = toBool(item.apply, false);
        const failed = Number(item.failed || 0);
        const applied = Number(item.applied || 0);
        const archived = Number(item.archived || 0);
        const deletedAds = Number(item.deleted_ads || 0);
        const isEmpty = !Number(item.scanned || 0) && !applied && !archived && !deletedAds;
        const hasDetail = !isEmpty || !!item.cleanup_reason || !!(item.moves && item.moves.length);
        const badges = [];
        if (failed > 0) badges.push(h("span", { class: "cmg-mini cmg-mini--error" }, "失败 " + failed));
        if (!isApply) {
          const would = Number((item.move_counts || {}).would || 0);
          if (would > 0) badges.push(h("span", { class: "cmg-mini cmg-mini--info" }, "将处理 " + would));
        } else {
          if (applied > 0) badges.push(h("span", { class: "cmg-mini cmg-mini--success" }, "交接 " + applied));
          if (archived > 0) badges.push(h("span", { class: "cmg-mini cmg-mini--info" }, "番外 " + archived));
          if (deletedAds > 0) badges.push(h("span", { class: "cmg-mini cmg-mini--warning" }, "广告 " + deletedAds));
        }

        return h("div", {
          class: "cmg-rec" + (isEmpty ? " cmg-rec--empty" : "") + (selected ? " cmg-rec--sel" : ""),
          key,
          style: { cursor: hasDetail ? "pointer" : "default" },
        }, [
          h("div", {
            class: "cmg-rec__head",
            title: hasDetail ? (selected ? "关闭明细" : "点击查看本次运行明细") : null,
            onClick: () => { if (hasDetail) toggleExpand(item, index); },
          }, [
            h("span", { class: "cmg-rec__time" }, [icon("mdi-clock-outline", 12), h("span", null, fmtTime(item.time))]),
            h("span", { class: "cmg-mini " + (isApply ? "cmg-mini--success" : "cmg-mini--info") }, isApply ? "执行" : "预演"),
            h("span", { class: "cmg-rec__summary" }, recordSummaryText(item)),
            badges.length ? h("div", { class: "cmg-rec__badges" }, badges) : null,
            hasDetail ? h("span", { class: "cmg-rec__chev" }, [icon(selected ? "mdi-chevron-up" : "mdi-chevron-down", 16)]) : null,
          ]),
        ]);
      }

      function renderRecordView(entry) {
        const item = entry.it;
        return h("div", { class: "cmg-recview" }, [
          h("div", { class: "cmg-recview__head" }, [
            icon("mdi-clipboard-text-outline", 15, { color: "rgb(var(--v-theme-primary))" }),
            h("span", { class: "cmg-recview__title" }, "运行明细 · " + fmtTime(item.time)),
            chip(toBool(item.apply, false) ? "实际执行" : "预演", toBool(item.apply, false) ? "success" : "info"),
            h("div", { class: "cmg-spacer" }),
            h("button", {
              type: "button", class: "cmg-filter-btn cmg-filter-btn--on",
              onClick: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); detailKey.value = ""; },
            }, "返回列表"),
            h(ui.Button, { icon: "mdi-close", variant: "text", size: "x-small", "aria-label": "关闭明细", onClick: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); detailKey.value = ""; } }),
          ]),
          h("div", { class: "cmg-recview__body" }, [renderRecordDetail(item)]),
        ]);
      }

      function renderRecords(snap) {
        const all = Array.isArray(snap.history) ? snap.history.slice(0, 30) : [];
        const isActive = (it) => (Number(it.applied || 0) + Number(it.archived || 0) + Number(it.deleted_ads || 0) + Number(it.failed || 0) > 0) || !!(it.moves && it.moves.length);
        const isFailed = (it) => Number(it.failed || 0) > 0 || (Array.isArray(it.moves) && it.moves.some((m) => m && (m.status === "failed" || m.status === "conflict")));
        const activeCount = all.filter(isActive).length;
        const failedCount = all.filter(isFailed).length;
        const filtered = all.map((it, idx) => ({ it, idx })).filter(({ it }) => {
          if (recordFilter.value === "active") return isActive(it);
          if (recordFilter.value === "failed") return isFailed(it);
          return true;
        });
        const filterBtn = (key, label) => h("button", {
          type: "button",
          class: "cmg-filter-btn" + (recordFilter.value === key ? " cmg-filter-btn--on" : ""),
          onClick: () => { recordFilter.value = key; },
        }, label);

        // 按可用高度自动分页，整页不出现滚动条
        const ps = Math.max(2, pageSize.value);
        const totalPages = Math.max(1, Math.ceil(filtered.length / ps));
        const curPage = Math.min(Math.max(1, pageNum.value), totalPages);
        const pageItems = filtered.slice((curPage - 1) * ps, curPage * ps);
        const goPage = (p, ev) => {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          pageNum.value = Math.min(Math.max(1, p), totalPages);
        };
        const pageNodes = [];
        if (totalPages > 1) {
          pageNodes.push(h("button", { type: "button", class: "cmg-page-btn", disabled: curPage <= 1, onClick: (ev) => goPage(curPage - 1, ev) }, "上一页"));
          const nums = [];
          if (totalPages <= 7) {
            for (let p = 1; p <= totalPages; p++) nums.push(p);
          } else {
            const lo = Math.max(2, curPage - 1);
            const hi = Math.min(totalPages - 1, curPage + 1);
            nums.push(1);
            if (lo > 2) nums.push("l");
            for (let p = lo; p <= hi; p++) nums.push(p);
            if (hi < totalPages - 1) nums.push("r");
            nums.push(totalPages);
          }
          nums.forEach((n, i) => {
            if (typeof n === "string") pageNodes.push(h("span", { key: "gap-" + n + "-" + i, style: { fontSize: "10px", opacity: ".5", padding: "0 2px" } }, "…"));
            else pageNodes.push(h("button", { key: "p-" + n, type: "button", class: "cmg-page-btn" + (n === curPage ? " cmg-page-btn--on" : ""), onClick: (ev) => goPage(n, ev) }, String(n)));
          });
          pageNodes.push(h("button", { type: "button", class: "cmg-page-btn", disabled: curPage >= totalPages, onClick: (ev) => goPage(curPage + 1, ev) }, "下一页"));
        }

        const listContent = pageItems.length
          ? h("div", { class: "cmg-reclist" }, pageItems.map(({ it, idx }) => renderRecordItem(it, idx)))
          : h("div", { class: "cmg-empty" }, [
              icon(recordFilter.value === "active" ? "mdi-clipboard-check-outline" : "mdi-clipboard-text-clock-outline", 26),
              h("span", null, recordFilter.value === "active" ? "近期暂无实际处理记录，可切换到「全部」查看扫描记录" : "暂无符合条件的运行记录"),
              recordFilter.value !== "all" ? h("button", { type: "button", class: "cmg-filter-btn cmg-filter-btn--on", onClick: () => { recordFilter.value = "all"; } }, "查看全部记录") : null,
            ]);

        const detailEntry = detailKey.value
          ? all.map((it, idx) => ({ it, idx })).find(({ it, idx }) => String(it.time || "") + ":" + idx === detailKey.value)
          : null;

        return h("div", { class: "cmg-card cmg-card--rec" }, [
          h("div", { class: "cmg-head", style: { gap: "6px" } }, [
            h("span", { class: "cmg-head__icon" }, [icon("mdi-history", 13)]),
            h("span", { class: "cmg-head__title" }, "运行记录"),
            h("span", { class: "cmg-chip cmg-chip--default" }, filtered.length + " 条"),
            h("div", { class: "cmg-spacer" }),
            h("div", { class: "cmg-filters" }, [
              filterBtn("active", "有处理 (" + activeCount + ")"),
              filterBtn("all", "全部"),
              filterBtn("failed", "异常 (" + failedCount + ")"),
            ]),
          ]),
          h("div", { class: "cmg-recwrap", ref: (el) => setListEl(el) }, [
            listContent,
            detailEntry ? renderRecordView(detailEntry) : null,
          ]),
          h("div", { class: "cmg-recfoot" }, [
            h("span", null, "共 " + filtered.length + " 条 · 每页 " + ps + " 条" + (totalPages > 1 ? (" · 第 " + curPage + "/" + totalPages + " 页") : "")),
            totalPages > 1
              ? h("div", { class: "cmg-pages" }, pageNodes)
              : h("span", { style: { opacity: ".75" } }, "单页显示全部 · 无需滚动"),
          ]),
        ]);
      }

      function renderManualModal() {
        if (!manualTarget.value) return null;
        return h("div", {
          class: "cmg-modal-mask",
          onClick: (ev) => { if (ev && ev.target === ev.currentTarget && !manualBusy.value) manualTarget.value = null; },
        }, [
          h("div", { class: "cmg-modal-box" }, [
            h("div", { style: { fontWeight: "700", fontSize: "13px" } }, "手动处理失败 / 冲突项目"),
            h("div", { style: { fontSize: "11.5px", color: tokens.mutedText, wordBreak: "break-all" } }, (manualTarget.value.from || "文件") + " → " + (manualTarget.value.to || "—")),
            h(ui.Select, {
              label: "处理动作", modelValue: manualAction.value, size: "small", variant: "outlined",
              items: [{ title: "交接到 CC 转存", value: "handoff" }, { title: "归档到番外", value: "archive" }, { title: "删除广告", value: "delete_ad" }, { title: "保持不动", value: "skip" }],
              itemTitle: "title", itemValue: "value", hideDetails: "auto", disabled: manualBusy.value,
              "onUpdate:modelValue": (v) => { if (v) manualAction.value = String(v); },
            }),
            manualAction.value === "handoff" || manualAction.value === "archive" ? h(ui.TextField, {
              label: "目标文件名", modelValue: manualName.value, placeholder: "可保留原文件名",
              size: "small", variant: "outlined", hideDetails: "auto", disabled: manualBusy.value,
              "onUpdate:modelValue": (v) => { manualName.value = String(v || ""); },
            }) : null,
            h("div", { style: { display: "flex", justifyContent: "flex-end", gap: "8px" } }, [
              h(ui.Button, { variant: "text", disabled: manualBusy.value, onClick: () => { manualTarget.value = null; } }, () => "取消"),
              h(ui.Button, { color: "primary", loading: manualBusy.value, disabled: manualBusy.value, onClick: submitManual }, () => "确认处理"),
            ]),
          ]),
        ]);
      }

      return () => {
        const snap = state.snapshot.value;
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const isMobile = mobile.value;
        const body = [];
        if (!snap) {
          body.push(h("div", { class: "cmg-card cmg-loading" }, state.error.value ? "状态加载失败：" + state.error.value : "正在加载整理守护概览…"));
        } else if (isMobile) {
          const mbtn = (key, label) => h("button", {
            type: "button",
            class: "cmg-filter-btn" + (mobileTab.value === key ? " cmg-filter-btn--on" : ""),
            onClick: () => { mobileTab.value = key; vueNextTick(measurePage); },
          }, label);
          body.push(h("div", { class: "cmg-mtab" }, [
            h("div", { class: "cmg-filters" }, [mbtn("records", "运行记录"), mbtn("info", "目录与统计")]),
            mobileTab.value === "records" ? renderTop(snap, { bare: true }) : null,
          ]));
          if (mobileTab.value === "records") {
            body.push(renderTopKpiOnly(snap));
            body.push(renderAlerts(snap));
            body.push(renderRecords(snap));
          } else {
            body.push(h("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" } }, [
              renderTop(snap),
              renderAlerts(snap),
              renderStatus(snap),
              renderDays(snap),
            ]));
          }
        } else {
          body.push(renderTop(snap));
          body.push(renderAlerts(snap));
          body.push(h("div", { class: "cmg-grid" }, [
            h("div", { class: "cmg-col" }, [renderStatus(snap), renderDays(snap)]),
            renderRecords(snap),
          ]));
        }
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1120,
          width: isMobile ? "calc(100vw - 12px)" : "min(1120px, calc(100vw - 32px))",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            style: {
              position: "relative",
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 10px)" : "calc(100dvh - 12px)",
              maxHeight: isMobile ? "calc(100dvh - 10px)" : "calc(100dvh - 12px)",
              overflow: "hidden",
              border: "1px solid " + tokens.border, borderRadius: isMobile ? "14px" : "16px",
              background: tokens.surface, color: tokens.text, padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: "12px", minHeight: "46px", padding: isMobile ? "7px 11px" : "7px 14px",
                  borderBottom: "1px solid " + tokens.border, boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: "14.5px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "媒体整理守护 · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "10.5px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                    snap ? (toBool(snap.enabled) ? scheduleText(snap.cron) + (toBool(snap.dry_run, true) ? " · 仅预演" : " · 实际执行") : "插件未启用") : "加载中…"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: state.loading.value, "aria-label": "刷新", onClick: () => state.refresh() }),
                  h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
                ]),
              ]),
              h("main", {
                style: {
                  flex: "1 1 auto", minHeight: 0, overflow: "hidden",
                  padding: isMobile ? "8px 8px 9px" : "10px 12px 11px",
                  display: "flex", flexDirection: "column",
                },
              }, [h("div", { class: "cmg-root" }, body)]),
              renderManualModal(),
            ],
          })],
        });
      };
    },
  });

  if (sdk.registerEditor) {
    sdk.registerEditor({ domain: "plugin", key: PLUGIN_ID, component: MediaGuardConfigEditor });
  }
  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "cc-media-guard-overview",
    order: 45,
    component: MediaGuardPanel,
  });

  // 仪表盘组件：跟随配置开关「显示仪表盘组件」展示；探测状态 + 累计/近 7 日 + 最近记录
  function usePluginList() {
    const items = ref([]);
    let inflight = null;
    const refresh = async (force) => {
      if (!force && items.value.length) return items.value;
      if (inflight) return inflight;
      inflight = Promise.resolve(sdk.request("/plugins/"))
        .then((res) => {
          const arr = (res && res.items) || [];
          items.value = Array.isArray(arr) ? arr : [];
          return items.value;
        })
        .catch(() => items.value)
        .finally(() => { inflight = null; });
      return inflight;
    };
    if (typeof window !== "undefined") {
      onMounted(() => {
        window.addEventListener("hashchange", () => refresh(true));
        document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(true); });
      });
    }
    refresh(false);
    return { items, refresh };
  }

  const MediaGuardWidget = defineComponent({
    name: "MediaGuardDashboardWidget",
    props: { context: { type: Object, default: () => ({}) } },
    setup(props) {
      _injectCss("cmg-stats-style", STATS_CSS);
      _injectCss("cmg-widget-style", WIDGET_CSS);
      const icon = useIcon();
      const snap = ref(null);
      const pluginList = usePluginList();
      let timer = null;
      const cfgOf = computed(() => {
        const mine = (pluginList.items.value || []).find((x) => x && x.id === PLUGIN_ID);
        return (mine && mine.config) || {};
      });
      const visible = computed(() => toBool(cfgOf.value.dashboard_widget_enabled, true));
      const load = async () => {
        if (!visible.value) return;
        try {
          const res = await api("page");
          if (res && res.data) snap.value = res.data;
          else if (res && typeof res === "object" && (res.enabled !== undefined || res.cron !== undefined)) snap.value = res;
        } catch (_) { /* ignore */ }
      };
      onMounted(() => {
        load();
        timer = setInterval(() => { if (visible.value) load(); }, 30000);
      });
      onUnmounted(() => { if (timer) clearInterval(timer); });
      const openStats = () => {
        if (typeof window !== "undefined") window.location.hash = "#/plugins";
      };
      const briefText = (it) => {
        if (!it) return "";
        const isApply = toBool(it.apply, false);
        const applied = Number(it.applied || 0);
        const archived = Number(it.archived || 0);
        const ads = Number(it.deleted_ads || 0);
        const failed = Number(it.failed || 0);
        if (!isApply) return "预演 可处理 " + Number((it.move_counts || {}).would || 0);
        if (!applied && !archived && !ads && !failed) return "扫描 " + Number(it.scanned || 0) + " 项 · 无改动";
        const parts = [];
        if (applied) parts.push("交接 " + applied);
        if (archived) parts.push("番外 " + archived);
        if (ads) parts.push("广告 " + ads);
        if (failed) parts.push("失败 " + failed);
        return parts.join(" · ");
      };
      return () => {
        if (!visible.value) return null;
        const s = snap.value || {};
        const totals = s.totals || {};
        const days = Array.isArray(s.days) ? s.days : [];
        const history = Array.isArray(s.history) ? s.history : [];
        const enabled = toBool(s.enabled);
        const dryRun = toBool(s.dry_run, true);
        const running = toBool(s.running);
        const aiOn = toBool(s.ai_enabled);
        const evShortText = s.cron ? scheduleText(s.cron) : "每分钟轻量探测";
        return h("div", { class: "cmgw-root" }, [
          h("div", { class: "cmgw-head" }, [
            h("span", { class: "cmgw-ico" }, [icon("mdi-shield-check-outline", 18)]),
            h("div", { class: "cmgw-title" }, [
              h("div", { class: "cmgw-title__name" }, "媒体整理守护"),
              h("div", { class: "cmgw-title__sub" }, "主视频交接 CC 转存 · 字幕附件归档番外"),
            ]),
            h("div", { class: "cmgw-head__side" }, [
              h("div", { class: "cmgw-chips" }, [
                chipNode(running ? "扫描中" : (enabled ? "已启用" : "未启用"), running ? "info" : (enabled ? "success" : "warning")),
                chipNode(dryRun ? "预演" : "执行中", dryRun ? "info" : "success"),
                chipNode(aiOn ? "AI" : "AI关", aiOn ? "primary" : "outline"),
              ]),
              h("button", { type: "button", class: "cmgw-link", onClick: openStats }, "查看统计"),
            ]),
          ]),
          h("div", { class: "cmgw-kpi" }, [
            kpi("交接", totals.applied || 0, "mdi-swap-horizontal-bold", "success", icon),
            kpi("番外", totals.archived || 0, "mdi-folder-star-outline", "info", icon),
            kpi("广告", totals.deleted_ads || 0, "mdi-block-helper", "warning", icon),
            kpi("失败", totals.failed || 0, "mdi-alert-circle-outline", "error", icon),
          ]),
          h("div", { class: "cmgw-grid" }, [
            h("div", { class: "cmgw-panel" }, [
              h("div", { class: "cmgw-panel__head" }, [h("span", null, "近 7 日处理量"), h("span", { class: "cmgw-panel__hint" }, "累计 " + days.reduce((n, d) => n + Number(d.applied || 0) + Number(d.archived || 0) + Number(d.deleted_ads || 0), 0) + " 项")]),
              days.length ? h("div", { class: "cmgw-bars" }, (() => {
                const max = Math.max(1, ...days.map((d) => Number(d.applied || 0) + Number(d.archived || 0) + Number(d.deleted_ads || 0)));
                const cols = [];
                if (days.length < 7) for (let i = 0; i < 7 - days.length; i++) cols.push(h("div", { key: "p" + i, class: "cmgw-bar cmgw-bar--pad" }, [h("i", { class: "cmgw-bar__track" }), h("span", { class: "cmgw-bar__lab" }, "—")]));
                days.forEach((d, i) => {
                  const a = Number(d.applied || 0), b = Number(d.archived || 0), c = Number(d.deleted_ads || 0);
                  const total = a + b + c;
                  const pct = (n) => (n > 0 ? Math.max(3, (n / max) * 100) : 0).toFixed(1) + "%";
                  cols.push(h("div", { key: "d" + i, class: "cmgw-bar", title: d.day + "：交接 " + a + " · 番外 " + b + " · 广告 " + c }, [
                    h("span", { class: "cmgw-bar__val" }, total ? String(total) : ""),
                    h("i", { class: "cmgw-bar__track" }, [
                      a > 0 ? h("i", { class: "cmgw-bar__seg", style: { height: pct(a), background: "rgb(var(--v-theme-success))" } }) : null,
                      b > 0 ? h("i", { class: "cmgw-bar__seg", style: { height: pct(b), background: "rgb(var(--v-theme-info))" } }) : null,
                      c > 0 ? h("i", { class: "cmgw-bar__seg", style: { height: pct(c), background: "rgb(var(--v-theme-warning))" } }) : null,
                    ]),
                    h("span", { class: "cmgw-bar__lab" }, String(d.day || "").slice(5)),
                  ]));
                });
                return cols;
              })()) : h("div", { class: "cmgw-empty" }, "暂无处理数据"),
            ]),
            h("div", { class: "cmgw-panel cmgw-panel--runs" }, [
              h("div", { class: "cmgw-panel__head" }, [h("span", null, "最近运行"), h("span", { class: "cmgw-panel__hint" }, evShortText)]),
              history.length ? h("div", { class: "cmgw-runs" }, history.slice(0, 4).map((it, i) => h("div", { key: "r" + i, class: "cmgw-run" }, [
                h("span", { class: "cmgw-run__time" }, fmtTime(it.time)),
                h("span", { class: "cmgw-run__tag cmgw-run__tag--" + (toBool(it.apply, false) ? "ok" : "info") }, toBool(it.apply, false) ? "执行" : "预演"),
                h("span", { class: "cmgw-run__txt" }, briefText(it)),
              ]))) : h("div", { class: "cmgw-empty" }, "暂无运行记录"),
            ]),
          ]),
        ]);
      };
    },
  });
  function chipNode(text, color) {
    return h("span", { class: "cmgw-chip cmgw-chip--" + (color || "default") }, text);
  }
  function kpi(label, val, iconName, accent, icon) {
    return h("div", { class: "cmgw-kpi__item", style: { "--cmgw-accent": "rgb(var(--v-theme-" + accent + "))" } }, [
      h("div", { class: "cmgw-kpi__label" }, [icon(iconName, 13, { color: "rgb(var(--v-theme-" + accent + "))" }), h("span", null, label)]),
      h("div", { class: "cmgw-kpi__value" }, String(val)),
    ]);
  }

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "dashboard.widget",
    key: "cc-media-guard-dashboard-widget",
    order: 45,
    component: MediaGuardWidget,
  });
}
