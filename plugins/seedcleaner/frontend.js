// CineCircuit frontend extension for 保种管家 (seedcleaner).
// Verbatim MoviePilot federation-dist AppPage / embedded Config port: the original
// compiled Vue components + scoped CSS are executed unmodified through CineCircuit's
// plugin Vue runtime and globally registered Vuetify components, with a thin API
// shim routing `plugin/<id>/<route>` calls to CineCircuit `/plugins/seedcleaner/api/<action>`.
const __CC_PLUGIN_ID = "seedcleaner";
const __CC_STYLE_ID = "cc-plugin-seedcleaner-mp-dist";
const __CC_META = {
  "title": "保种管家",
  "icon": "mdi-broom",
  "order": 38,
  "key": "seedcleaner-overview"
};
const __CC_ROUTES = {
  "config": "config",
  "overview": "overview",
  "history": "history",
  "templates": "templates",
  "templates/import": "templates_import",
  "dry-run": "dry_run",
  "run": "run",
  "regex/test": "regex_test"
};
const __CC_DIST_CSS = "\n.v-row{display:flex;flex-wrap:wrap;flex:1 1 auto;margin:-12px;}\n.v-row+.v-row{margin-top:12px;}\n.v-row.v-row--dense{margin:-4px;}\n.v-row.v-row--dense .v-col{padding:4px;}\n.v-row--no-gutters{margin:0;}\n.v-row--no-gutters>.v-col{padding:0;}\n.v-col{flex-basis:0;flex-grow:1;max-width:100%;min-width:0;padding:12px;}\n.v-col-auto{flex:0 0 auto;width:auto;max-width:100%;}\n.v-col-1{flex:0 0 8.3333333333%;max-width:8.3333333333%;}\n.v-col-2{flex:0 0 16.6666666667%;max-width:16.6666666667%;}\n.v-col-3{flex:0 0 25%;max-width:25%;}\n.v-col-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}\n.v-col-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}\n.v-col-6{flex:0 0 50%;max-width:50%;}\n.v-col-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}\n.v-col-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}\n.v-col-9{flex:0 0 75%;max-width:75%;}\n.v-col-10{flex:0 0 83.3333333333%;max-width:83.3333333333%;}\n.v-col-11{flex:0 0 91.6666666667%;max-width:91.6666666667%;}\n.v-col-12{flex:0 0 100%;max-width:100%;}\n@media (min-width:600px){\n.v-col-sm{flex-basis:0;flex-grow:1;max-width:100%;}\n.v-col-sm-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}\n.v-col-sm-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}\n.v-col-sm-6{flex:0 0 50%;max-width:50%;}\n.v-col-sm-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}\n.v-col-sm-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}\n.v-col-sm-12{flex:0 0 100%;max-width:100%;}\n}\n@media (min-width:960px){\n.v-col-md-3{flex:0 0 25%;max-width:25%;}\n.v-col-md-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}\n.v-col-md-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}\n.v-col-md-6{flex:0 0 50%;max-width:50%;}\n.v-col-md-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}\n.v-col-md-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}\n.v-col-md-9{flex:0 0 75%;max-width:75%;}\n.v-col-md-12{flex:0 0 100%;max-width:100%;}\n}\n@media (min-width:1280px){\n.v-col-lg-3{flex:0 0 25%;max-width:25%;}\n.v-col-lg-4{flex:0 0 33.3333333333%;max-width:33.3333333333%;}\n.v-col-lg-5{flex:0 0 41.6666666667%;max-width:41.6666666667%;}\n.v-col-lg-6{flex:0 0 50%;max-width:50%;}\n.v-col-lg-7{flex:0 0 58.3333333333%;max-width:58.3333333333%;}\n.v-col-lg-8{flex:0 0 66.6666666667%;max-width:66.6666666667%;}\n.v-col-lg-12{flex:0 0 100%;max-width:100%;}\n}\n\n\n.seed-config[data-v-2e0e6ee8] {\n  display: flex;\n  flex-direction: column;\n  color: rgb(var(--v-theme-on-surface));\n  background-color: rgb(var(--v-theme-surface));\n}\n.seed-section-card[data-v-2e0e6ee8] {\n  padding: 14px 16px 16px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.09);\n  border-radius: 12px;\n  background: rgba(var(--v-theme-on-surface), 0.02);\n}\n.seed-section-card__head[data-v-2e0e6ee8] {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-bottom: 12px;\n  color: rgba(var(--v-theme-on-surface), 0.88);\n  font-size: 13px;\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n.seed-toggle-grid[data-v-2e0e6ee8] {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px;\n}\n.seed-toggle-tile[data-v-2e0e6ee8] {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 11px 12px 12px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 10px;\n  background: rgb(var(--v-theme-surface));\n  transition: border-color 0.16s ease, background-color 0.16s ease;\n}\n.seed-toggle-tile.is-active[data-v-2e0e6ee8] {\n  border-color: rgba(var(--v-theme-primary), 0.32);\n  background: rgba(var(--v-theme-primary), 0.04);\n}\n.seed-toggle-tile__top[data-v-2e0e6ee8] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n.seed-toggle-tile__top[data-v-2e0e6ee8] .v-switch {\n  flex: 0 0 auto;\n}\n.seed-toggle-tile__title[data-v-2e0e6ee8] {\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.3;\n  color: rgb(var(--v-theme-on-surface));\n}\n.seed-toggle-tile__desc[data-v-2e0e6ee8] {\n  color: rgba(var(--v-theme-on-surface), 0.58);\n  font-size: 11.5px;\n  line-height: 1.45;\n}\n.seed-tag-chip[data-v-2e0e6ee8] {\n  font-weight: 500;\n}\n@media (max-width: 760px) {\n.seed-toggle-grid[data-v-2e0e6ee8] {\n    grid-template-columns: minmax(0, 1fr);\n}\n}\n.seed-config[data-v-2e0e6ee8] .v-field {\n  border-radius: 8px;\n}\n.seed-config__header[data-v-2e0e6ee8] {\n  position: sticky;\n  top: 0;\n  z-index: 3;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 50px;\n  height: 50px;\n  padding: 0 18px;\n  background-color: rgb(var(--v-theme-surface));\n  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n}\n.seed-config__title[data-v-2e0e6ee8] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 15px;\n  font-weight: 600;\n}\n.seed-config__body[data-v-2e0e6ee8] {\n  padding: 16px 18px;\n}\n.seed-panel-box[data-v-2e0e6ee8] {\n  padding: 14px 16px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgba(var(--v-theme-on-surface), 0.02);\n  transition: border-color 0.16s ease;\n}\n.seed-panel-box[data-v-2e0e6ee8]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.15);\n}\n.seed-empty-rules[data-v-2e0e6ee8] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 32px 16px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  text-align: center;\n}\n.seed-rule-panel[data-v-2e0e6ee8] {\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08) !important;\n  border-radius: 12px !important;\n  box-shadow: none !important;\n  overflow: hidden;\n}\n.seed-rule-panel + .seed-rule-panel[data-v-2e0e6ee8] {\n  margin-top: 8px;\n}\n.seed-rule-panel[data-v-2e0e6ee8]::after {\n  display: none;\n}\n.seed-mini-chip[data-v-2e0e6ee8] {\n  padding: 1px 7px;\n  border-radius: 5px;\n  background: rgba(var(--v-theme-on-surface), 0.07);\n  color: rgba(var(--v-theme-on-surface), 0.72);\n  font-size: 11px;\n  font-weight: 600;\n}\n.seed-mini-chip.is-success[data-v-2e0e6ee8] {\n  background: rgba(var(--v-theme-success), 0.12);\n  color: rgb(var(--v-theme-success));\n}\n.seed-mini-chip.is-info[data-v-2e0e6ee8] {\n  background: rgba(var(--v-theme-info), 0.12);\n  color: rgb(var(--v-theme-info));\n}\n.seed-subhead[data-v-2e0e6ee8] {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  color: rgb(var(--v-theme-primary));\n  font-size: 13px;\n  font-weight: 600;\n}\n.seed-config__footer[data-v-2e0e6ee8] {\n  position: sticky;\n  bottom: 0;\n  z-index: 3;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 18px 12px;\n  background-color: rgb(var(--v-theme-surface));\n  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n}\n.disabled-section[data-v-2e0e6ee8] {\n  opacity: 0.52;\n  pointer-events: none;\n}\n.flex-1-1[data-v-2e0e6ee8] {\n  flex: 1 1 0;\n}\n@media (max-width: 600px) {\n.seed-config__body[data-v-2e0e6ee8] {\n    padding: 14px;\n}\n.seed-config__footer[data-v-2e0e6ee8] {\n    padding: 12px 14px calc(12px + env(safe-area-inset-bottom));\n}\n}\n\n\n.dry-view[data-v-8417be80] {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n.dry-view[data-v-8417be80] .v-field {\n  border-radius: 8px;\n}\n.dry-summary-bar[data-v-8417be80] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 10px 14px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  transition: border-color 0.16s ease;\n}\n.dry-summary-bar[data-v-8417be80]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.15);\n}\n.dry-summary-tags[data-v-8417be80] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n.dry-badge[data-v-8417be80] {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 3px 10px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.06);\n  border-radius: 999px;\n  background: rgba(var(--v-theme-on-surface), 0.04);\n  color: rgba(var(--v-theme-on-surface), 0.78);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n}\n.dry-badge.is-primary[data-v-8417be80] {\n  border-color: rgba(var(--v-theme-primary), 0.2);\n  background: rgba(var(--v-theme-primary), 0.1);\n  color: rgb(var(--v-theme-primary));\n}\n.dry-badge.is-info[data-v-8417be80] {\n  border-color: rgba(var(--v-theme-info), 0.2);\n  background: rgba(var(--v-theme-info), 0.1);\n  color: rgb(var(--v-theme-info));\n}\n.dry-badge.is-muted[data-v-8417be80] {\n  border-color: transparent;\n  background: transparent;\n  color: rgba(var(--v-theme-on-surface), 0.54);\n}\n.dry-safe-hint[data-v-8417be80] {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  color: rgb(var(--v-theme-success));\n  font-size: 12px;\n  font-weight: 500;\n}\n.dry-filter-row[data-v-8417be80] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n}\n.dry-search[data-v-8417be80] {\n  flex: 1 1 260px;\n  min-width: 200px;\n}\n.dry-select[data-v-8417be80] {\n  flex: 0 1 180px;\n  min-width: 150px;\n}\n.dry-filter-meta[data-v-8417be80] {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-left: auto;\n  color: rgba(var(--v-theme-on-surface), 0.68);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n.dry-table-card[data-v-8417be80] {\n  overflow: hidden;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  transition: border-color 0.16s ease;\n}\n.dry-table-card[data-v-8417be80]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.15);\n}\n[data-v-8417be80] th.col-nowrap,[data-v-8417be80] td.col-nowrap {\n  white-space: nowrap;\n}\n[data-v-8417be80] td.col-num {\n  font-variant-numeric: tabular-nums;\n}\n@media (min-width: 1180px) {\n[data-v-8417be80] td.col-torrent {\n    width: 100%;\n    max-width: 0;\n}\n}\n@media (max-width: 1179px) {\n[data-v-8417be80] td.col-torrent,[data-v-8417be80] th.col-torrent-head {\n    width: auto;\n    min-width: 320px;\n    max-width: 540px;\n}\n}\n.torrent-cell[data-v-8417be80] {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  width: 100%;\n}\n.torrent-name[data-v-8417be80] {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 13px;\n  font-weight: 500;\n}\n.keep-chip[data-v-8417be80] {\n  flex-shrink: 0;\n  padding: 1px 6px;\n  border-radius: 5px;\n  background: rgba(var(--v-theme-info), 0.14);\n  color: rgb(var(--v-theme-info));\n  font-size: 10.5px;\n  font-weight: 600;\n}\n.ratio-pill[data-v-8417be80] {\n  display: inline-block;\n  padding: 1px 7px;\n  border-radius: 999px;\n  background: rgba(var(--v-theme-on-surface), 0.06);\n  font-size: 11.5px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n.nowrap-text[data-v-8417be80] {\n  white-space: nowrap;\n  font-size: 12.5px;\n}\n.nowrap-num[data-v-8417be80] {\n  white-space: nowrap;\n  font-size: 12.5px;\n  font-variant-numeric: tabular-nums;\n}\n.rule-name-text[data-v-8417be80] {\n  display: block;\n  max-width: 156px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12.5px;\n}\n.reason-text[data-v-8417be80] {\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n  max-width: 260px;\n  white-space: normal;\n  line-height: 1.4;\n  font-size: 12px;\n  color: rgba(var(--v-theme-on-surface), 0.68);\n}\n.dry-inline-empty[data-v-8417be80] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  padding: 36px 20px;\n}\n.dry-empty-box[data-v-8417be80] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 44px 20px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  text-align: center;\n  transition: border-color 0.16s ease;\n}\n.dry-empty-box[data-v-8417be80]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.15);\n}\n.dry-empty-desc[data-v-8417be80] {\n  max-width: 560px;\n}\n@media (max-width: 700px) {\n.dry-filter-meta[data-v-8417be80] {\n    width: 100%;\n    justify-content: space-between;\n}\n}\n\n.seed-page[data-v-a0708df4] {\n  width: 100%;\n  max-width: none;\n  margin: 0;\n  padding: 2px 0 16px;\n  color: rgba(var(--v-theme-on-surface), var(--v-high-emphasis-opacity));\n}\n.seed-page[data-v-a0708df4] .v-field {\n  border-radius: 8px;\n}\n\n/* 1. 紧凑顶栏（对齐 EmbyUserManager） */\n.seed-topbar[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  margin-bottom: 12px;\n}\n.seed-topbar__left[data-v-a0708df4] {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n.seed-topbar__icon[data-v-a0708df4] {\n  display: grid;\n  place-items: center;\n  width: 36px;\n  height: 36px;\n  flex-shrink: 0;\n  border-radius: 8px;\n  border: 1px solid rgba(var(--v-theme-primary), 0.16);\n  background: rgba(var(--v-theme-primary), 0.1);\n  color: rgb(var(--v-theme-primary));\n}\n.seed-topbar__title-row[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n.seed-topbar h2[data-v-a0708df4] {\n  margin: 0;\n  font-size: 18px;\n  font-weight: 700;\n  line-height: 1.25;\n}\n.seed-tag[data-v-a0708df4] {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 3px 9px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 999px;\n  background: rgb(var(--v-theme-surface));\n  color: rgba(var(--v-theme-on-surface), 0.72);\n  font-size: 11.5px;\n  font-weight: 500;\n}\n.seed-tag--clickable[data-v-a0708df4] {\n  cursor: pointer;\n  transition: border-color 0.15s ease;\n}\n.seed-tag--clickable[data-v-a0708df4]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.16);\n}\n.seed-tag.is-active[data-v-a0708df4] {\n  border-color: rgba(var(--v-theme-success), 0.24);\n  background: rgba(var(--v-theme-success), 0.09);\n  color: rgb(var(--v-theme-success));\n}\n.seed-tag.is-warning[data-v-a0708df4] {\n  border-color: rgba(var(--v-theme-warning), 0.26);\n  background: rgba(var(--v-theme-warning), 0.1);\n  color: rgb(var(--v-theme-warning));\n}\n.seed-topbar__actions[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n/* 2. IDE 分段视图切换器与辅助工具条 */\n.seed-toolbar[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 14px;\n}\n.seed-toolbar__left[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n.seed-pills[data-v-a0708df4] {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 2px;\n  padding: 3px;\n  border-radius: 9px;\n  background: rgba(var(--v-theme-on-surface), 0.04);\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n}\n.seed-pill[data-v-a0708df4] {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 4px 11px;\n  border: 1px solid transparent;\n  border-radius: 6px;\n  background: transparent;\n  color: rgba(var(--v-theme-on-surface), 0.64);\n  font-size: 12.5px;\n  font-weight: 500;\n  line-height: 1.35;\n  cursor: pointer;\n  transition:\n    color 0.15s ease,\n    background-color 0.15s ease,\n    border-color 0.15s ease;\n}\n.seed-pill strong[data-v-a0708df4] {\n  padding: 0 5px;\n  border-radius: 999px;\n  background: rgba(var(--v-theme-on-surface), 0.06);\n  color: rgba(var(--v-theme-on-surface), 0.66);\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 1.45;\n  font-variant-numeric: tabular-nums;\n}\n.seed-pill[data-v-a0708df4]:hover {\n  color: rgba(var(--v-theme-on-surface), 0.88);\n  background: rgba(var(--v-theme-on-surface), 0.03);\n}\n.seed-pill.is-active[data-v-a0708df4] {\n  border-color: rgba(var(--v-theme-on-surface), 0.1);\n  background: rgb(var(--v-theme-surface));\n  color: rgba(var(--v-theme-on-surface), var(--v-high-emphasis-opacity));\n  font-weight: 600;\n}\n.seed-pill.is-active[data-v-a0708df4] .v-icon {\n  color: rgb(var(--v-theme-primary));\n}\n.seed-pill.is-active strong[data-v-a0708df4] {\n  background: rgba(var(--v-theme-primary), 0.12);\n  color: rgb(var(--v-theme-primary));\n}\n.seed-counter[data-v-a0708df4] {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 4px 10px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 999px;\n  background: rgba(var(--v-theme-on-surface), 0.03);\n  color: rgba(var(--v-theme-on-surface), 0.76);\n  font-size: 12px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n.seed-counter[data-v-a0708df4] .v-icon {\n  color: rgb(var(--v-theme-info));\n}\n.seed-subactions[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n/* 3. 内容分区与下载器卡片网格 */\n.seed-section + .seed-section[data-v-a0708df4] {\n  margin-top: 18px;\n}\n.seed-section__head[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 10px;\n}\n.seed-section__title[data-v-a0708df4] {\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  font-size: 14.5px;\n  font-weight: 700;\n}\n.seed-dl-grid[data-v-a0708df4] {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));\n  gap: 12px;\n}\n.seed-dl-card[data-v-a0708df4] {\n  display: flex;\n  flex-direction: column;\n  padding: 14px 15px 12px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  box-shadow: none;\n  gap: 11px;\n  transition: border-color 0.16s ease;\n}\n.seed-dl-card[data-v-a0708df4]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.16);\n  box-shadow: none;\n}\n.seed-dl-card__head[data-v-a0708df4] {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n}\n.seed-dl-card__avatar[data-v-a0708df4] {\n  display: grid;\n  place-items: center;\n  width: 36px;\n  height: 36px;\n  flex-shrink: 0;\n  border-radius: 8px;\n}\n.seed-dl-card__avatar.is-qb[data-v-a0708df4] {\n  background: rgba(var(--v-theme-primary), 0.12);\n  color: rgb(var(--v-theme-primary));\n}\n.seed-dl-card__avatar.is-tr[data-v-a0708df4] {\n  background: rgba(var(--v-theme-warning), 0.13);\n  color: rgb(var(--v-theme-warning));\n}\n.seed-dl-card__identity[data-v-a0708df4] {\n  flex: 1;\n  min-width: 0;\n}\n.seed-dl-card__name-line[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n.seed-dl-card__name[data-v-a0708df4] {\n  overflow: hidden;\n  max-width: 160px;\n  font-size: 14.5px;\n  font-weight: 700;\n  line-height: 1.3;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.seed-chip[data-v-a0708df4] {\n  padding: 1px 6px;\n  border-radius: 5px;\n  background: rgba(var(--v-theme-on-surface), 0.07);\n  color: rgba(var(--v-theme-on-surface), 0.68);\n  font-size: 10.5px;\n  font-weight: 600;\n  line-height: 1.4;\n}\n.seed-dl-card__meta[data-v-a0708df4] {\n  margin-top: 2px;\n  color: rgba(var(--v-theme-on-surface), 0.58);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n}\n.seed-status[data-v-a0708df4] {\n  display: inline-flex;\n  flex-shrink: 0;\n  align-items: center;\n  gap: 5px;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 11px;\n  font-weight: 600;\n}\n.seed-status i[data-v-a0708df4] {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n}\n.seed-status.is-success[data-v-a0708df4] {\n  background: rgba(var(--v-theme-success), 0.12);\n  color: rgb(var(--v-theme-success));\n}\n.seed-status.is-error[data-v-a0708df4] {\n  background: rgba(var(--v-theme-error), 0.12);\n  color: rgb(var(--v-theme-error));\n}\n.seed-dl-card__stats[data-v-a0708df4] {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 7px 10px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.06);\n  border-radius: 8px;\n  background: rgba(var(--v-theme-on-surface), 0.03);\n  font-size: 12px;\n}\n.seed-dl-card__counts[data-v-a0708df4] {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  color: rgba(var(--v-theme-on-surface), 0.8);\n}\n.seed-dl-card__counts span[data-v-a0708df4] {\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n}\n.seed-dl-card__counts b[data-v-a0708df4] {\n  font-variant-numeric: tabular-nums;\n}\n.seed-dot[data-v-a0708df4] {\n  opacity: 0.45;\n}\n.seed-dl-card__speed[data-v-a0708df4] {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  color: rgba(var(--v-theme-on-surface), 0.56);\n  font-size: 11.5px;\n  font-variant-numeric: tabular-nums;\n}\n\n/* 空状态与历史表格 */\n.seed-empty-box[data-v-a0708df4] {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 36px 20px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  text-align: center;\n  transition: border-color 0.16s ease;\n}\n.seed-empty-box[data-v-a0708df4]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.15);\n}\n.seed-history-search[data-v-a0708df4] {\n  width: 210px;\n  max-width: 100%;\n}\n.seed-table-card[data-v-a0708df4] {\n  overflow: hidden;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  transition: border-color 0.16s ease;\n}\n.seed-table-card[data-v-a0708df4]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.15);\n}\n[data-v-a0708df4] th.col-nowrap,[data-v-a0708df4] td.col-nowrap {\n  white-space: nowrap;\n}\n[data-v-a0708df4] td.col-num,[data-v-a0708df4] td.col-time {\n  font-variant-numeric: tabular-nums;\n}\n@media (min-width: 960px) {\n[data-v-a0708df4] td.col-torrent {\n    width: 100%;\n    max-width: 0;\n}\n}\n@media (max-width: 959px) {\n[data-v-a0708df4] td.col-torrent,[data-v-a0708df4] th.col-torrent-head {\n    width: auto;\n    min-width: 300px;\n    max-width: 500px;\n}\n}\n.time-text[data-v-a0708df4] {\n  display: inline-block;\n  font-size: 12px;\n  white-space: nowrap;\n  font-variant-numeric: tabular-nums;\n}\n.nowrap-text[data-v-a0708df4] {\n  font-size: 12.5px;\n  white-space: nowrap;\n}\n.nowrap-num[data-v-a0708df4] {\n  font-size: 12.5px;\n  white-space: nowrap;\n  font-variant-numeric: tabular-nums;\n}\n.torrent-cell[data-v-a0708df4] {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  width: 100%;\n}\n.torrent-name[data-v-a0708df4] {\n  display: block;\n  width: 100%;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 13px;\n  font-weight: 500;\n}\n.rule-name-text[data-v-a0708df4] {\n  display: block;\n  max-width: 156px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12.5px;\n}\n.seed-table-empty[data-v-a0708df4] {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  min-height: 88px;\n  color: rgba(var(--v-theme-on-surface), 0.6);\n  font-size: 13px;\n}\n\n/* 模板网格与统一弹窗样式（对齐 EmbyUserManager .emby-dialog 14px + 50px 顶栏） */\n.seed-tpl-grid[data-v-a0708df4] {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));\n  gap: 12px;\n}\n.seed-tpl-card[data-v-a0708df4] {\n  display: flex;\n  flex-direction: column;\n  padding: 13px 14px;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  border-radius: 12px;\n  background: rgb(var(--v-theme-surface));\n  transition: border-color 0.16s ease;\n}\n.seed-tpl-card[data-v-a0708df4]:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.16);\n}\n.seed-tpl-desc[data-v-a0708df4] {\n  flex: 1;\n  margin: 4px 0 12px;\n  color: rgba(var(--v-theme-on-surface), 0.66);\n  font-size: 12.5px;\n  line-height: 1.5;\n}\n.seed-dialog[data-v-a0708df4] {\n  border-radius: 14px !important;\n  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n  background: rgb(var(--v-theme-surface));\n  box-shadow: none !important;\n  overflow: hidden;\n}\n.seed-dialog[data-v-a0708df4] .v-field {\n  border-radius: 8px;\n}\n.seed-dialog__header[data-v-a0708df4] {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 50px;\n  height: 50px;\n  padding: 0 18px;\n  font-size: 15px;\n  font-weight: 600;\n  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n}\n.seed-dialog__body[data-v-a0708df4] {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px 18px;\n}\n.seed-dialog__footer[data-v-a0708df4] {\n  padding: 10px 18px 12px;\n  background: rgb(var(--v-theme-surface));\n  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.08);\n}\n@media (max-width: 600px) {\n.seed-page[data-v-a0708df4] {\n    padding: 4px 4px 14px;\n}\n.seed-history-search[data-v-a0708df4] {\n    width: 100%;\n}\n}\n\n\n/* CineCircuit mobile layout tweaks */\n@media (max-width: 600px) {\n  .seed-page[data-v-a0708df4] { padding: 0 0 10px; }\n  .seed-topbar[data-v-a0708df4] { gap: 8px; margin-bottom: 10px; }\n  .seed-topbar h2[data-v-a0708df4] { font-size: 16px; }\n  .seed-topbar__icon[data-v-a0708df4] { width: 32px; height: 32px; }\n  .seed-toolbar[data-v-a0708df4] { gap: 8px; margin-bottom: 10px; }\n  .seed-pill[data-v-a0708df4] { padding: 4px 8px; font-size: 12px; }\n  .seed-dl-grid[data-v-a0708df4] { grid-template-columns: minmax(0, 1fr); gap: 10px; }\n  .seed-dl-card[data-v-a0708df4] { padding: 12px; }\n  .seed-section + .seed-section[data-v-a0708df4] { margin-top: 14px; }\n  .seed-table-card[data-v-a0708df4] .v-table__wrapper { overflow-x: auto; -webkit-overflow-scrolling: touch; }\n  .seed-history-search[data-v-a0708df4] { width: 100%; }\n  .seed-empty-box[data-v-a0708df4] { padding: 24px 12px; }\n  .seed-tpl-grid[data-v-a0708df4] { grid-template-columns: minmax(0, 1fr); }\n  .seed-config__body[data-v-a0708df4] { padding: 12px; }\n  .seed-config__header[data-v-a0708df4] { padding: 0 12px; }\n  .seed-dialog__body[data-v-a0708df4] { padding: 12px; }\n  .seed-dialog__header[data-v-a0708df4] { padding: 0 12px; }\n}\n";

// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.sdc-dw,.sdc-dw *{box-sizing:border-box}
.sdc-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.sdc-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.sdc-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.sdc-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.sdc-dw-title{min-width:0;flex:0 1 auto}
.sdc-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.sdc-dw-spacer{flex:1 1 auto;min-width:2px}
.sdc-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.sdc-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.sdc-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.sdc-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.sdc-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.sdc-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.sdc-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.sdc-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.sdc-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.sdc-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.sdc-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.sdc-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.sdc-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-shell{position:relative;min-width:0;overflow:hidden}
.sdc-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.sdc-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.sdc-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.sdc-dw-shell--active .sdc-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.sdc-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.sdc-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.sdc-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.sdc-dw-row:last-child{border-bottom:0}
.sdc-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.sdc-dw-text--primary{color:rgb(var(--v-theme-primary))}
.sdc-dw-text--success{color:rgb(var(--v-theme-success))}
.sdc-dw-text--warning{color:rgb(var(--v-theme-warning))}
.sdc-dw-text--error{color:rgb(var(--v-theme-error))}
.sdc-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.sdc-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.sdc-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.sdc-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdc-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.sdc-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sdc-dw-row__sub{max-width:32%}}
@media(max-width:720px){.sdc-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sdc-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("sdc").join(prefix);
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
  const RT = globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__ || sdk.vue || {};

  function __ensureStyle() {
    if (typeof document === "undefined" || !document.head) return;
    let el = document.getElementById(__CC_STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = __CC_STYLE_ID;
      el.setAttribute("data-cc-plugin", __CC_PLUGIN_ID);
      document.head.appendChild(el);
    }
    el.textContent = __CC_DIST_CSS;
  }

  function __mkToast() {
    const emit = (tone) => (msg) => {
      try {
        if (sdk.ui && typeof sdk.ui.notify === "function") {
          sdk.ui.notify({ title: String(msg == null ? "" : msg), detail: "", tone });
        }
      } catch (e) { /* ignore */ }
    };
    return { success: emit("success"), error: emit("error"), warning: emit("warning"), info: emit("info") };
  }
  const __toast = __mkToast();

  function __inject(key, def, factory) {
    if (key === "moviepilot:toast") return __toast;
    try {
      if (typeof def === "function" && factory) return def();
      return def;
    } catch (e) { return undefined; }
  }

  function __watch(source, cb, opts) {
    opts = opts || {};
    const getter = typeof source === "function" ? source : () => (source && typeof source === "object" && "value" in source ? source.value : source);
    const snap = (v) => {
      if (!opts.deep) return v;
      try { return JSON.stringify(v); } catch (e) { return v; }
    };
    let prev, prevKey, timer = null, stopped = false;
    try { prev = getter(); } catch (e) { prev = undefined; }
    prevKey = snap(prev);
    const differ = (a, b, ka, kb) => {
      if (opts.deep) return ka !== kb;
      if (Object.is(a, b)) return false;
      if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length) return true;
        for (let i = 0; i < a.length; i += 1) if (!Object.is(a[i], b[i])) return true;
        return false;
      }
      return true;
    };
    const stop = () => { stopped = true; if (timer) { clearInterval(timer); timer = null; } };
    const tick = () => {
      if (stopped) return;
      let next;
      try { next = getter(); } catch (e) { return; }
      const nextKey = snap(next);
      const changed = differ(prev, next, prevKey, nextKey);
      const old = prev;
      if (!changed) { prev = next; prevKey = nextKey; return; }
      prev = next; prevKey = nextKey;
      try { cb(next, old); } catch (e) { /* ignore component handler error */ }
    };
    timer = setInterval(tick, 50);
    if (typeof RT.onUnmounted === "function") { try { RT.onUnmounted(stop); } catch (e) { /* ignore */ } }
    if (opts.immediate) { try { cb(prev, undefined); } catch (e) { /* ignore */ } }
  }

  const __mp = (a, b) => {
    if (typeof RT.mergeProps === "function") return RT.mergeProps(a || {}, b || {});
    const out = Object.assign({}, a || {});
    for (const k of Object.keys(b || {})) {
      if (k === "class") {
        const x = out.class, y = b.class;
        out.class = [].concat(x || [], y || []);
      } else out[k] = b[k];
    }
    return out;
  };

  // CC does not globally register VRow / VCol / VSnackbar; mount MP-equivalent
  // renderers (Vuetify grid DOM structure + classes) so the original templates resolve.
  const __VSnackbarStub = RT.defineComponent({ name: "CCMpSnackbarStub", setup() { return () => null; } });
  const __VRow = RT.defineComponent({
    name: "CCMpRow",
    props: { dense: Boolean, noGutters: Boolean, align: String, justify: String, tag: { type: [String, Object], default: "div" } },
    setup(props, { slots, attrs }) {
      return () => RT.h(props.tag, __mp(attrs, {
        class: ["v-row", props.dense && "v-row--dense", props.noGutters && "v-row--no-gutters",
          props.align && ("align-" + props.align), props.justify && ("justify-" + props.justify)],
      }), slots.default ? slots.default() : null);
    },
  });
  const __VCol = RT.defineComponent({
    name: "CCMpCol",
    props: {
      cols: [Number, String], sm: [Number, String], md: [Number, String], lg: [Number, String],
      xl: [Number, String], xxl: [Number, String], offset: [Number, String], order: [Number, String],
      tag: { type: [String, Object], default: "div" },
    },
    setup(props, { slots, attrs }) {
      return () => {
        const cls = ["v-col"];
        const add = (bp, v) => {
          if (v === undefined || v === null || v === "" || v === false) return;
          if (v === true) { cls.push("v-col" + (bp ? "-" + bp : "")); return; }
          cls.push("v-col" + (bp ? "-" + bp : "") + "-" + v);
        };
        add("", props.cols); add("sm", props.sm); add("md", props.md);
        add("lg", props.lg); add("xl", props.xl); add("xxl", props.xxl);
        if (props.offset !== undefined && props.offset !== null && props.offset !== "") cls.push("v-col-offset-" + props.offset);
        if (props.order !== undefined && props.order !== null && props.order !== "") cls.push("order-" + props.order);
        return RT.h(props.tag, __mp(attrs, { class: cls }), slots.default ? slots.default() : null);
      };
    },
  });

  const __resolveOrig = typeof RT.resolveComponent === "function" ? RT.resolveComponent : ((n) => n);
  const __V = Object.assign({}, RT, {
    inject: __inject,
    watch: __watch,
    nextTick: (fn) => Promise.resolve().then(fn),
    resolveComponent: (name) => {
      const n = String(name || "").toLowerCase();
      if (n === "v-row") return __VRow;
      if (n === "v-col") return __VCol;
      if (n === "v-snackbar") return __VSnackbarStub;
      return __resolveOrig(name);
    },
  });

  // ---- original MoviePilot modules (verbatim, inlined) ----
  const __mod_Config = (() => {



const {defineComponent:_defineComponent} = __V;

const {resolveComponent:_resolveComponent,createVNode:_createVNode,createElementVNode:_createElementVNode,openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode,createTextVNode:_createTextVNode,withCtx:_withCtx,toDisplayString:_toDisplayString,normalizeClass:_normalizeClass,mergeProps:_mergeProps,renderList:_renderList,Fragment:_Fragment,createBlock:_createBlock} = __V;

const _hoisted_1 = { class: "seed-config" };
const _hoisted_2 = {
  key: 0,
  class: "seed-config__header"
};
const _hoisted_3 = { class: "seed-config__title" };
const _hoisted_4 = { class: "seed-config__body" };
const _hoisted_5 = { class: "seed-section-card mb-4" };
const _hoisted_6 = { class: "seed-section-card__head" };
const _hoisted_7 = { class: "seed-toggle-grid" };
const _hoisted_8 = { class: "seed-toggle-tile__top" };
const _hoisted_9 = { class: "seed-toggle-tile__top" };
const _hoisted_10 = { class: "seed-toggle-tile__top" };
const _hoisted_11 = { class: "seed-section-card" };
const _hoisted_12 = { class: "seed-section-card__head" };
const _hoisted_13 = { class: "d-flex align-center justify-space-between mb-3 flex-wrap ga-2" };
const _hoisted_14 = {
  key: 0,
  class: "seed-empty-rules"
};
const _hoisted_15 = { class: "d-flex align-center ga-2 flex-wrap" };
const _hoisted_16 = { class: "font-weight-medium text-body-2" };
const _hoisted_17 = { class: "seed-mini-chip" };
const _hoisted_18 = {
  key: 0,
  class: "seed-mini-chip is-success"
};
const _hoisted_19 = {
  key: 1,
  class: "seed-mini-chip is-info"
};
const _hoisted_20 = { class: "seed-subhead mt-4 mb-2" };
const _hoisted_21 = { class: "seed-subhead mt-4 mb-2" };
const _hoisted_22 = { class: "d-flex justify-end ga-2 mt-3" };
const _hoisted_23 = { class: "seed-panel-box" };
const _hoisted_24 = { class: "d-flex align-center justify-space-between flex-wrap ga-2 mb-3" };
const _hoisted_25 = { class: "d-flex align-center ga-2" };
const _hoisted_26 = { class: "seed-config__footer" };
const {computed,onMounted,ref,watch} = __V;

const _sfc_main = /* @__PURE__ */ _defineComponent({
  __name: "Config",
  props: {
    initialConfig: { type: Object, default: () => ({}) },
    api: { type: Object, default: () => ({}) },
    embedded: { type: Boolean, default: false },
    downloaderNames: { type: Array, default: () => [] }
  },
  emits: ["save", "close", "switch", "layout"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const remoteDownloaders = ref([]);
    const loadingDownloaders = ref(false);
    async function fetchDownloaders() {
      const getter = props.api?.get;
      if (typeof getter !== "function") return;
      loadingDownloaders.value = true;
      try {
        const res = await getter("download/clients");
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        const names = list.map((item) => typeof item === "string" ? item : item?.name).map((name) => String(name || "").trim()).filter(Boolean);
        if (names.length > 0) {
          remoteDownloaders.value = Array.from(new Set(names));
          return;
        }
        const settingRes = await getter("system/setting/Downloaders");
        const rawSetting = Array.isArray(settingRes) ? settingRes : Array.isArray(settingRes?.data?.value) ? settingRes.data.value : Array.isArray(settingRes?.data) ? settingRes.data : [];
        const fallbackNames = rawSetting.filter((item) => item && item.enabled !== false).map((item) => String(item.name || "").trim()).filter(Boolean);
        remoteDownloaders.value = Array.from(new Set(fallbackNames));
      } catch {
      } finally {
        loadingDownloaders.value = false;
      }
    }
    onMounted(() => {
      if (!props.embedded) {
        emit("layout", { maxWidth: "64rem" });
      }
      void fetchDownloaders();
    });
    const stateItems = [
      { title: "做种中", value: "seeding" },
      { title: "已暂停", value: "paused" },
      { title: "做种停滞", value: "stalled" },
      { title: "错误/死种", value: "error" },
      { title: "下载中", value: "downloading" },
      { title: "其他", value: "other" }
    ];
    const sortItems = [
      { title: "做种最久优先", value: "oldest_seeding" },
      { title: "体积最大优先", value: "largest_size" },
      { title: "上传最慢优先", value: "lowest_upspeed" },
      { title: "分享率最高优先", value: "highest_ratio" }
    ];
    const activeTab = ref("general");
    function defaultRule() {
      return {
        id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: "新清理规则",
        enabled: true,
        downloaders: [],
        delete_files: true,
        require_transferred: true,
        allow_incomplete: false,
        max_delete_per_run: 0,
        metric_logic: "all",
        name_regex: "",
        exclude_name_regex: "",
        save_path_regex: "",
        exclude_save_path_regex: "",
        tracker_regex: "",
        exclude_tracker_regex: "",
        tracker_msg_regex: "",
        category_regex: "",
        tag_regex: "",
        exclude_tag_regex: "",
        states: ["seeding", "paused", "stalled"],
        min_ratio: null,
        max_ratio: null,
        min_seeding_hours: null,
        min_added_hours: null,
        min_size_gb: null,
        max_size_gb: null,
        max_upspeed_kbps: null
      };
    }
    function normalizeRule(raw, index) {
      return { ...defaultRule(), ...clone(raw), id: raw?.id || `rule_${index + 1}` };
    }
    function clone(value) {
      return JSON.parse(JSON.stringify(value ?? {}));
    }
    function defaultConfig() {
      return {
        enabled: false,
        cron: "*/30 * * * *",
        notify: true,
        protect_tags: ["保种", "辅种", "勿删", "keep"],
        global_exclude_regex: "",
        only_completed: true,
        rules: [],
        disk_guard: {
          enabled: false,
          free_space_threshold_gb: 50,
          target_free_space_gb: 100,
          min_protect_hours: 72,
          sort_by: "oldest_seeding",
          delete_files: true
        }
      };
    }
    function normalizeConfig(raw) {
      const base = defaultConfig();
      return {
        ...base,
        ...clone(raw),
        protect_tags: Array.isArray(raw?.protect_tags) ? [...raw.protect_tags] : base.protect_tags,
        rules: Array.isArray(raw?.rules) ? raw.rules.map(normalizeRule) : [],
        disk_guard: { ...base.disk_guard, ...clone(raw?.disk_guard) || {} }
      };
    }
    const config = ref(normalizeConfig(props.initialConfig));
    watch(
      () => props.initialConfig,
      (value) => {
        config.value = normalizeConfig(value);
      },
      { deep: true }
    );
    const downloaderOptions = computed(() => {
      const merged = /* @__PURE__ */ new Set();
      for (const name of props.downloaderNames || []) {
        const trimmed = String(name || "").trim();
        if (trimmed) merged.add(trimmed);
      }
      for (const name of remoteDownloaders.value) {
        if (name) merged.add(name);
      }
      for (const rule of config.value.rules || []) {
        for (const name of rule.downloaders || []) {
          const trimmed = String(name || "").trim();
          if (trimmed) merged.add(trimmed);
        }
      }
      return Array.from(merged);
    });
    function addRule() {
      config.value.rules.push(defaultRule());
      activeTab.value = "rules";
    }
    function removeRule(index) {
      config.value.rules.splice(index, 1);
    }
    function duplicateRule(index) {
      const copy = normalizeRule(config.value.rules[index], index);
      copy.id = `rule_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      copy.name = `${copy.name}（副本）`;
      config.value.rules.splice(index + 1, 0, copy);
    }
    function saveConfig() {
      emit("save", clone(config.value));
    }
    return (_ctx, _cache) => {
      const _component_v_icon = _resolveComponent("v-icon");
      const _component_v_btn = _resolveComponent("v-btn");
      const _component_v_alert = _resolveComponent("v-alert");
      const _component_v_tab = _resolveComponent("v-tab");
      const _component_v_chip = _resolveComponent("v-chip");
      const _component_v_tabs = _resolveComponent("v-tabs");
      const _component_v_switch = _resolveComponent("v-switch");
      const _component_v_text_field = _resolveComponent("v-text-field");
      const _component_v_col = _resolveComponent("v-col");
      const _component_v_combobox = _resolveComponent("v-combobox");
      const _component_v_row = _resolveComponent("v-row");
      const _component_v_window_item = _resolveComponent("v-window-item");
      const _component_v_expansion_panel_title = _resolveComponent("v-expansion-panel-title");
      const _component_v_select = _resolveComponent("v-select");
      const _component_v_btn_toggle = _resolveComponent("v-btn-toggle");
      const _component_v_expansion_panel_text = _resolveComponent("v-expansion-panel-text");
      const _component_v_expansion_panel = _resolveComponent("v-expansion-panel");
      const _component_v_expansion_panels = _resolveComponent("v-expansion-panels");
      const _component_v_window = _resolveComponent("v-window");
      const _component_v_spacer = _resolveComponent("v-spacer");
      return _openBlock(), _createElementBlock("div", _hoisted_1, [
        !props.embedded ? (_openBlock(), _createElementBlock("div", _hoisted_2, [
          _createElementVNode("div", _hoisted_3, [
            _createVNode(_component_v_icon, {
              icon: "mdi-tune-variant",
              size: "20",
              color: "primary"
            }),
            _cache[17] || (_cache[17] = _createElementVNode("span", null, "保种管家配置", -1))
          ]),
          _createVNode(_component_v_btn, {
            icon: "mdi-close",
            variant: "text",
            size: "small",
            rounded: "lg",
            onClick: _cache[0] || (_cache[0] = ($event) => emit("close"))
          })
        ])) : _createCommentVNode("", true),
        _createElementVNode("div", _hoisted_4, [
          _createVNode(_component_v_alert, {
            type: "warning",
            variant: "tonal",
            density: "compact",
            rounded: "lg",
            class: "text-caption mb-3"
          }, {
            default: _withCtx(() => [..._cache[18] || (_cache[18] = [
              _createTextVNode(" 默认强制校验「已完成 + 已入库」，保护标签与全局排除始终优先生效；修改规则后建议先执行干跑预览。 ", -1)
            ])]),
            _: 1
          }),
          _createVNode(_component_v_tabs, {
            modelValue: activeTab.value,
            "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => activeTab.value = $event),
            color: "primary",
            density: "compact",
            class: "mb-3",
            "show-arrows": ""
          }, {
            default: _withCtx(() => [
              _createVNode(_component_v_tab, {
                value: "general",
                "prepend-icon": "mdi-tune-variant"
              }, {
                default: _withCtx(() => [..._cache[19] || (_cache[19] = [
                  _createTextVNode("全局与调度", -1)
                ])]),
                _: 1
              }),
              _createVNode(_component_v_tab, {
                value: "rules",
                "prepend-icon": "mdi-format-list-checks"
              }, {
                default: _withCtx(() => [
                  _cache[20] || (_cache[20] = _createTextVNode(" 清理规则 ", -1)),
                  _createVNode(_component_v_chip, {
                    size: "x-small",
                    class: "ml-2",
                    variant: "tonal"
                  }, {
                    default: _withCtx(() => [
                      _createTextVNode(_toDisplayString(config.value.rules.length), 1)
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }),
              _createVNode(_component_v_tab, {
                value: "disk",
                "prepend-icon": "mdi-harddisk"
              }, {
                default: _withCtx(() => [..._cache[21] || (_cache[21] = [
                  _createTextVNode("低水位保盘", -1)
                ])]),
                _: 1
              })
            ]),
            _: 1
          }, 8, ["modelValue"]),
          _createVNode(_component_v_window, {
            modelValue: activeTab.value,
            "onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => activeTab.value = $event)
          }, {
            default: _withCtx(() => [
              _createVNode(_component_v_window_item, { value: "general" }, {
                default: _withCtx(() => [
                  _createElementVNode("div", _hoisted_5, [
                    _createElementVNode("div", _hoisted_6, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-tune-variant",
                        size: "16",
                        color: "primary"
                      }),
                      _cache[22] || (_cache[22] = _createElementVNode("span", null, "运行开关", -1))
                    ]),
                    _createElementVNode("div", _hoisted_7, [
                      _createElementVNode("div", {
                        class: _normalizeClass(["seed-toggle-tile", { "is-active": config.value.enabled }])
                      }, [
                        _createElementVNode("div", _hoisted_8, [
                          _cache[23] || (_cache[23] = _createElementVNode("span", { class: "seed-toggle-tile__title" }, "启用定时巡检", -1)),
                          _createVNode(_component_v_switch, {
                            modelValue: config.value.enabled,
                            "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => config.value.enabled = $event),
                            color: "primary",
                            inset: "",
                            density: "compact",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        _cache[24] || (_cache[24] = _createElementVNode("div", { class: "seed-toggle-tile__desc" }, "按 Cron 周期扫描已启用下载器的做种任务并执行淘汰策略", -1))
                      ], 2),
                      _createElementVNode("div", {
                        class: _normalizeClass(["seed-toggle-tile", { "is-active": config.value.notify }])
                      }, [
                        _createElementVNode("div", _hoisted_9, [
                          _cache[25] || (_cache[25] = _createElementVNode("span", { class: "seed-toggle-tile__title" }, "清理汇总通知", -1)),
                          _createVNode(_component_v_switch, {
                            modelValue: config.value.notify,
                            "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => config.value.notify = $event),
                            color: "primary",
                            inset: "",
                            density: "compact",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        _cache[26] || (_cache[26] = _createElementVNode("div", { class: "seed-toggle-tile__desc" }, "有种子被移除时通过系统通知渠道推送统计报告", -1))
                      ], 2),
                      _createElementVNode("div", {
                        class: _normalizeClass(["seed-toggle-tile", { "is-active": config.value.only_completed }])
                      }, [
                        _createElementVNode("div", _hoisted_10, [
                          _cache[27] || (_cache[27] = _createElementVNode("span", { class: "seed-toggle-tile__title" }, "仅清理已完成", -1)),
                          _createVNode(_component_v_switch, {
                            modelValue: config.value.only_completed,
                            "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => config.value.only_completed = $event),
                            color: "primary",
                            inset: "",
                            density: "compact",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        _cache[28] || (_cache[28] = _createElementVNode("div", { class: "seed-toggle-tile__desc" }, "强制跳过下载中或未完成进度 100% 的种子", -1))
                      ], 2)
                    ])
                  ]),
                  _createElementVNode("div", _hoisted_11, [
                    _createElementVNode("div", _hoisted_12, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-shield-key-outline",
                        size: "16",
                        color: "primary"
                      }),
                      _cache[29] || (_cache[29] = _createElementVNode("span", null, "调度与全局保护", -1))
                    ]),
                    _createVNode(_component_v_row, {
                      dense: "",
                      class: "seed-form-grid"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_col, {
                          cols: "12",
                          md: "5"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_text_field, {
                              modelValue: config.value.cron,
                              "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => config.value.cron = $event),
                              label: "巡检 Cron（例如 */30 * * * *）",
                              "prepend-inner-icon": "mdi-clock-outline",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_col, {
                          cols: "12",
                          md: "7"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_text_field, {
                              modelValue: config.value.global_exclude_regex,
                              "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => config.value.global_exclude_regex = $event),
                              label: "全局排除名称正则（大小写不敏感）",
                              placeholder: "例如：-(HDArea|EPiC|WiKi|FRDS)$",
                              "prepend-inner-icon": "mdi-text-search",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_col, {
                          cols: "12",
                          class: "mt-2"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_combobox, {
                              modelValue: config.value.protect_tags,
                              "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => config.value.protect_tags = $event),
                              multiple: "",
                              chips: "",
                              "closable-chips": "",
                              label: "全局保护标签（回车添加，命中永不删除）",
                              "prepend-inner-icon": "mdi-tag-text-outline",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, {
                              chip: _withCtx(({ props: chipProps, item }) => [
                                _createVNode(_component_v_chip, _mergeProps(chipProps, {
                                  size: "small",
                                  color: "primary",
                                  variant: "tonal",
                                  label: "",
                                  class: "seed-tag-chip"
                                }), {
                                  default: _withCtx(() => [
                                    _createTextVNode(_toDisplayString(item.raw), 1)
                                  ]),
                                  _: 2
                                }, 1040)
                              ]),
                              _: 1
                            }, 8, ["modelValue"])
                          ]),
                          _: 1
                        })
                      ]),
                      _: 1
                    })
                  ])
                ]),
                _: 1
              }),
              _createVNode(_component_v_window_item, { value: "rules" }, {
                default: _withCtx(() => [
                  _createElementVNode("div", _hoisted_13, [
                    _cache[31] || (_cache[31] = _createElementVNode("span", { class: "text-caption text-medium-emphasis" }, " 规则自上而下匹配，同一种子只命中一次；数值条件支持 AND / OR 切换。 ", -1)),
                    _createVNode(_component_v_btn, {
                      size: "small",
                      color: "primary",
                      variant: "tonal",
                      rounded: "lg",
                      "prepend-icon": "mdi-plus",
                      onClick: addRule
                    }, {
                      default: _withCtx(() => [..._cache[30] || (_cache[30] = [
                        _createTextVNode(" 添加规则 ", -1)
                      ])]),
                      _: 1
                    })
                  ]),
                  !config.value.rules.length ? (_openBlock(), _createElementBlock("div", _hoisted_14, [
                    _createVNode(_component_v_icon, {
                      icon: "mdi-format-list-checks",
                      size: "30",
                      class: "text-medium-emphasis mb-1"
                    }),
                    _cache[32] || (_cache[32] = _createElementVNode("div", { class: "text-body-2 font-weight-medium" }, "暂无清理规则", -1)),
                    _cache[33] || (_cache[33] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "可点击右上角「添加规则」，或在页面中导入预设模板", -1))
                  ])) : (_openBlock(), _createBlock(_component_v_expansion_panels, {
                    key: 1,
                    multiple: "",
                    variant: "accordion"
                  }, {
                    default: _withCtx(() => [
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(config.value.rules, (rule, index) => {
                        return _openBlock(), _createBlock(_component_v_expansion_panel, {
                          key: rule.id,
                          class: "seed-rule-panel"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_expansion_panel_title, { class: "py-2" }, {
                              default: _withCtx(() => [
                                _createElementVNode("div", _hoisted_15, [
                                  _createVNode(_component_v_icon, {
                                    size: "18",
                                    color: rule.enabled ? "success" : "disabled"
                                  }, {
                                    default: _withCtx(() => [
                                      _createTextVNode(_toDisplayString(rule.enabled ? "mdi-check-circle" : "mdi-pause-circle-outline"), 1)
                                    ]),
                                    _: 2
                                  }, 1032, ["color"]),
                                  _createElementVNode("span", _hoisted_16, _toDisplayString(index + 1) + ". " + _toDisplayString(rule.name), 1),
                                  _createElementVNode("span", _hoisted_17, _toDisplayString(rule.metric_logic === "any" ? "任一达标 OR" : "全部满足 AND"), 1),
                                  rule.require_transferred ? (_openBlock(), _createElementBlock("span", _hoisted_18, "入库锁")) : _createCommentVNode("", true),
                                  !rule.delete_files ? (_openBlock(), _createElementBlock("span", _hoisted_19, "保留源文件")) : _createCommentVNode("", true)
                                ])
                              ]),
                              _: 2
                            }, 1024),
                            _createVNode(_component_v_expansion_panel_text, null, {
                              default: _withCtx(() => [
                                _createVNode(_component_v_row, {
                                  dense: "",
                                  class: "pt-1"
                                }, {
                                  default: _withCtx(() => [
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "5"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.name,
                                          "onUpdate:modelValue": ($event) => rule.name = $event,
                                          label: "规则名称",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "4"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_select, {
                                          modelValue: rule.downloaders,
                                          "onUpdate:modelValue": ($event) => rule.downloaders = $event,
                                          items: downloaderOptions.value,
                                          loading: loadingDownloaders.value,
                                          multiple: "",
                                          chips: "",
                                          "closable-chips": "",
                                          clearable: "",
                                          "no-data-text": "暂无已启用下载器",
                                          label: "限定下载器（空为全部）",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, {
                                          chip: _withCtx(({ props: chipProps, item }) => [
                                            _createVNode(_component_v_chip, _mergeProps({ ref_for: true }, chipProps, {
                                              size: "x-small",
                                              color: "primary",
                                              variant: "tonal",
                                              label: ""
                                            }), {
                                              default: _withCtx(() => [
                                                _createTextVNode(_toDisplayString(item.raw), 1)
                                              ]),
                                              _: 2
                                            }, 1040)
                                          ]),
                                          _: 1
                                        }, 8, ["modelValue", "onUpdate:modelValue", "items", "loading"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.max_delete_per_run,
                                          "onUpdate:modelValue": ($event) => rule.max_delete_per_run = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          min: "0",
                                          label: "单轮上限（0 不限）",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024)
                                  ]),
                                  _: 2
                                }, 1024),
                                _createVNode(_component_v_row, {
                                  dense: "",
                                  class: "mt-2"
                                }, {
                                  default: _withCtx(() => [
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_switch, {
                                          modelValue: rule.enabled,
                                          "onUpdate:modelValue": ($event) => rule.enabled = $event,
                                          color: "primary",
                                          density: "compact",
                                          label: "启用规则",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_switch, {
                                          modelValue: rule.delete_files,
                                          "onUpdate:modelValue": ($event) => rule.delete_files = $event,
                                          color: "error",
                                          density: "compact",
                                          label: "连同源文件删除",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_switch, {
                                          modelValue: rule.require_transferred,
                                          "onUpdate:modelValue": ($event) => rule.require_transferred = $event,
                                          color: "primary",
                                          density: "compact",
                                          label: "仅已整理入库",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_switch, {
                                          modelValue: rule.allow_incomplete,
                                          "onUpdate:modelValue": ($event) => rule.allow_incomplete = $event,
                                          color: "primary",
                                          density: "compact",
                                          label: "允许未完成任务",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024)
                                  ]),
                                  _: 2
                                }, 1024),
                                _createVNode(_component_v_row, {
                                  dense: "",
                                  class: "mt-2"
                                }, {
                                  default: _withCtx(() => [
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_select, {
                                          modelValue: rule.states,
                                          "onUpdate:modelValue": ($event) => rule.states = $event,
                                          items: stateItems,
                                          multiple: "",
                                          chips: "",
                                          label: "允许状态（空为不限）",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_btn_toggle, {
                                          modelValue: rule.metric_logic,
                                          "onUpdate:modelValue": ($event) => rule.metric_logic = $event,
                                          mandatory: "",
                                          density: "compact",
                                          color: "primary",
                                          variant: "outlined",
                                          rounded: "lg",
                                          divided: "",
                                          class: "w-100"
                                        }, {
                                          default: _withCtx(() => [
                                            _createVNode(_component_v_btn, {
                                              value: "all",
                                              size: "small",
                                              class: "flex-1-1"
                                            }, {
                                              default: _withCtx(() => [..._cache[34] || (_cache[34] = [
                                                _createTextVNode("数值全部满足 AND", -1)
                                              ])]),
                                              _: 1
                                            }),
                                            _createVNode(_component_v_btn, {
                                              value: "any",
                                              size: "small",
                                              class: "flex-1-1"
                                            }, {
                                              default: _withCtx(() => [..._cache[35] || (_cache[35] = [
                                                _createTextVNode("任一数值达标 OR", -1)
                                              ])]),
                                              _: 1
                                            })
                                          ]),
                                          _: 1
                                        }, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024)
                                  ]),
                                  _: 2
                                }, 1024),
                                _createElementVNode("div", _hoisted_20, [
                                  _createVNode(_component_v_icon, {
                                    icon: "mdi-text-search",
                                    size: "16"
                                  }),
                                  _cache[36] || (_cache[36] = _createElementVNode("span", null, "正则匹配条件", -1))
                                ]),
                                _createVNode(_component_v_row, { dense: "" }, {
                                  default: _withCtx(() => [
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.name_regex,
                                          "onUpdate:modelValue": ($event) => rule.name_regex = $event,
                                          label: "种子名称包含正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.exclude_name_regex,
                                          "onUpdate:modelValue": ($event) => rule.exclude_name_regex = $event,
                                          label: "种子名称排除正则",
                                          placeholder: "-(HDArea|EPiC|WiKi|FRDS)$",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.save_path_regex,
                                          "onUpdate:modelValue": ($event) => rule.save_path_regex = $event,
                                          label: "保存路径包含正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.exclude_save_path_regex,
                                          "onUpdate:modelValue": ($event) => rule.exclude_save_path_regex = $event,
                                          label: "保存路径排除正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.tracker_regex,
                                          "onUpdate:modelValue": ($event) => rule.tracker_regex = $event,
                                          label: "Tracker 包含正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "6",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.exclude_tracker_regex,
                                          "onUpdate:modelValue": ($event) => rule.exclude_tracker_regex = $event,
                                          label: "Tracker 排除正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.tracker_msg_regex,
                                          "onUpdate:modelValue": ($event) => rule.tracker_msg_regex = $event,
                                          label: "Tracker 状态/报错正则",
                                          placeholder: "unregistered|not registered|torrent not found|deleted|banned|不存在|已删除",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "4",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.category_regex,
                                          "onUpdate:modelValue": ($event) => rule.category_regex = $event,
                                          label: "分类正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "4",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.tag_regex,
                                          "onUpdate:modelValue": ($event) => rule.tag_regex = $event,
                                          label: "标签包含正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "4",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.exclude_tag_regex,
                                          "onUpdate:modelValue": ($event) => rule.exclude_tag_regex = $event,
                                          label: "标签排除正则",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024)
                                  ]),
                                  _: 2
                                }, 1024),
                                _createElementVNode("div", _hoisted_21, [
                                  _createVNode(_component_v_icon, {
                                    icon: "mdi-chart-box-outline",
                                    size: "16"
                                  }),
                                  _cache[37] || (_cache[37] = _createElementVNode("span", null, "数值达标条件", -1))
                                ]),
                                _createVNode(_component_v_row, { dense: "" }, {
                                  default: _withCtx(() => [
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.min_ratio,
                                          "onUpdate:modelValue": ($event) => rule.min_ratio = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          step: "0.1",
                                          label: "最小分享率",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.max_ratio,
                                          "onUpdate:modelValue": ($event) => rule.max_ratio = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          step: "0.1",
                                          label: "最大分享率",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.min_seeding_hours,
                                          "onUpdate:modelValue": ($event) => rule.min_seeding_hours = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          label: "最少做种小时",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "3"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.min_added_hours,
                                          "onUpdate:modelValue": ($event) => rule.min_added_hours = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          label: "最少添加小时",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "4",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.min_size_gb,
                                          "onUpdate:modelValue": ($event) => rule.min_size_gb = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          label: "最小体积 GB",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "6",
                                      md: "4",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.max_size_gb,
                                          "onUpdate:modelValue": ($event) => rule.max_size_gb = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          label: "最大体积 GB",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024),
                                    _createVNode(_component_v_col, {
                                      cols: "12",
                                      md: "4",
                                      class: "mt-2"
                                    }, {
                                      default: _withCtx(() => [
                                        _createVNode(_component_v_text_field, {
                                          modelValue: rule.max_upspeed_kbps,
                                          "onUpdate:modelValue": ($event) => rule.max_upspeed_kbps = $event,
                                          modelModifiers: { number: true },
                                          type: "number",
                                          label: "最大上传 KB/s（筛冷种）",
                                          variant: "outlined",
                                          density: "compact",
                                          "hide-details": ""
                                        }, null, 8, ["modelValue", "onUpdate:modelValue"])
                                      ]),
                                      _: 2
                                    }, 1024)
                                  ]),
                                  _: 2
                                }, 1024),
                                _createElementVNode("div", _hoisted_22, [
                                  _createVNode(_component_v_btn, {
                                    size: "small",
                                    variant: "text",
                                    rounded: "lg",
                                    "prepend-icon": "mdi-content-copy",
                                    onClick: ($event) => duplicateRule(index)
                                  }, {
                                    default: _withCtx(() => [..._cache[38] || (_cache[38] = [
                                      _createTextVNode(" 复制规则 ", -1)
                                    ])]),
                                    _: 1
                                  }, 8, ["onClick"]),
                                  _createVNode(_component_v_btn, {
                                    size: "small",
                                    color: "error",
                                    variant: "text",
                                    rounded: "lg",
                                    "prepend-icon": "mdi-trash-can-outline",
                                    onClick: ($event) => removeRule(index)
                                  }, {
                                    default: _withCtx(() => [..._cache[39] || (_cache[39] = [
                                      _createTextVNode(" 删除规则 ", -1)
                                    ])]),
                                    _: 1
                                  }, 8, ["onClick"])
                                ])
                              ]),
                              _: 2
                            }, 1024)
                          ]),
                          _: 2
                        }, 1024);
                      }), 128))
                    ]),
                    _: 1
                  }))
                ]),
                _: 1
              }),
              _createVNode(_component_v_window_item, { value: "disk" }, {
                default: _withCtx(() => [
                  _createElementVNode("div", _hoisted_23, [
                    _createElementVNode("div", _hoisted_24, [
                      _createElementVNode("div", _hoisted_25, [
                        _createVNode(_component_v_icon, {
                          icon: "mdi-shield-outline",
                          color: "warning",
                          size: "20"
                        }),
                        _cache[40] || (_cache[40] = _createElementVNode("div", null, [
                          _createElementVNode("div", { class: "text-subtitle-2 font-weight-bold" }, "磁盘低水位应急保盘"),
                          _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, " 仅在剩余空间低于阈值时启动，仍强制校验已完成、已入库、无保护标签与最低保护时长。 ")
                        ], -1))
                      ]),
                      _createVNode(_component_v_switch, {
                        modelValue: config.value.disk_guard.enabled,
                        "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => config.value.disk_guard.enabled = $event),
                        color: "primary",
                        density: "compact",
                        label: "启用保盘",
                        "hide-details": ""
                      }, null, 8, ["modelValue"])
                    ]),
                    _createVNode(_component_v_row, {
                      dense: "",
                      class: _normalizeClass({ "disabled-section": !config.value.disk_guard.enabled })
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_v_col, {
                          cols: "12",
                          md: "6"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_text_field, {
                              modelValue: config.value.disk_guard.free_space_threshold_gb,
                              "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => config.value.disk_guard.free_space_threshold_gb = $event),
                              modelModifiers: { number: true },
                              type: "number",
                              min: "0",
                              label: "触发阈值：剩余空间低于 GB",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_col, {
                          cols: "12",
                          md: "6"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_text_field, {
                              modelValue: config.value.disk_guard.target_free_space_gb,
                              "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => config.value.disk_guard.target_free_space_gb = $event),
                              modelModifiers: { number: true },
                              type: "number",
                              min: "0",
                              label: "恢复目标：预计剩余空间达到 GB",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_col, {
                          cols: "12",
                          md: "6",
                          class: "mt-2"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_text_field, {
                              modelValue: config.value.disk_guard.min_protect_hours,
                              "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => config.value.disk_guard.min_protect_hours = $event),
                              modelModifiers: { number: true },
                              type: "number",
                              min: "0",
                              label: "最低做种保护时长（小时）",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_col, {
                          cols: "12",
                          md: "6",
                          class: "mt-2"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_select, {
                              modelValue: config.value.disk_guard.sort_by,
                              "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => config.value.disk_guard.sort_by = $event),
                              items: sortItems,
                              label: "淘汰排序策略",
                              variant: "outlined",
                              density: "compact",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        }),
                        _createVNode(_component_v_col, {
                          cols: "12",
                          class: "mt-2"
                        }, {
                          default: _withCtx(() => [
                            _createVNode(_component_v_switch, {
                              modelValue: config.value.disk_guard.delete_files,
                              "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => config.value.disk_guard.delete_files = $event),
                              color: "error",
                              density: "compact",
                              label: "应急淘汰时连同源文件删除（关闭则仅移除任务）",
                              "hide-details": ""
                            }, null, 8, ["modelValue"])
                          ]),
                          _: 1
                        })
                      ]),
                      _: 1
                    }, 8, ["class"])
                  ])
                ]),
                _: 1
              })
            ]),
            _: 1
          }, 8, ["modelValue"])
        ]),
        _createElementVNode("div", _hoisted_26, [
          !props.embedded ? (_openBlock(), _createBlock(_component_v_btn, {
            key: 0,
            size: "small",
            variant: "outlined",
            rounded: "lg",
            "prepend-icon": "mdi-database-search-outline",
            onClick: _cache[15] || (_cache[15] = ($event) => emit("switch"))
          }, {
            default: _withCtx(() => [..._cache[41] || (_cache[41] = [
              _createTextVNode(" 查看数据 ", -1)
            ])]),
            _: 1
          })) : _createCommentVNode("", true),
          _createVNode(_component_v_spacer),
          _createVNode(_component_v_btn, {
            size: "small",
            variant: "text",
            rounded: "lg",
            onClick: _cache[16] || (_cache[16] = ($event) => emit("close"))
          }, {
            default: _withCtx(() => [..._cache[42] || (_cache[42] = [
              _createTextVNode("取消", -1)
            ])]),
            _: 1
          }),
          _createVNode(_component_v_btn, {
            size: "small",
            color: "primary",
            variant: "flat",
            rounded: "lg",
            onClick: saveConfig
          }, {
            default: _withCtx(() => [..._cache[43] || (_cache[43] = [
              _createTextVNode("保存", -1)
            ])]),
            _: 1
          })
        ])
      ]);
    };
  }
});

const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};

const Config = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-2e0e6ee8"]]);


  return { default: Config };
  })();
  const __mod_AppPage = (() => {

  const _export_sfc = (sfc, props) => {
    const target = sfc.__vccOpts || sfc;
    for (const [key, val] of props) target[key] = val;
    return target;
  };

  const Config = __mod_Config.default;

function formatSingleLineTime(value) {
  if (!value) return "-";
  return String(value).replace(/\s+/g, " ").trim();
}

const {defineComponent:_defineComponent$1} = __V;

const {renderList:_renderList$1,Fragment:_Fragment$1,openBlock:_openBlock$1,createElementBlock:_createElementBlock$1,toDisplayString:_toDisplayString$1,resolveComponent:_resolveComponent$1,withCtx:_withCtx$1,createBlock:_createBlock$1,createCommentVNode:_createCommentVNode$1,createVNode:_createVNode$1,createElementVNode:_createElementVNode$1,createTextVNode:_createTextVNode$1,unref:_unref$1} = __V;

const _hoisted_1$1 = { class: "dry-view" };
const _hoisted_2$1 = { class: "dry-summary-bar" };
const _hoisted_3$1 = { class: "dry-summary-tags" };
const _hoisted_4$1 = { class: "dry-badge is-primary" };
const _hoisted_5$1 = { class: "dry-badge is-info" };
const _hoisted_6$1 = { class: "dry-badge" };
const _hoisted_7$1 = {
  key: 0,
  class: "dry-badge is-muted"
};
const _hoisted_8$1 = { class: "dry-safe-hint" };
const _hoisted_9$1 = {
  key: 0,
  class: "dry-filter-row"
};
const _hoisted_10$1 = { class: "dry-filter-meta" };
const _hoisted_11$1 = { class: "dry-table-card" };
const _hoisted_12$1 = { class: "torrent-cell" };
const _hoisted_13$1 = ["title"];
const _hoisted_14$1 = {
  key: 0,
  class: "keep-chip"
};
const _hoisted_15$1 = { class: "nowrap-text text-medium-emphasis" };
const _hoisted_16$1 = { class: "nowrap-num" };
const _hoisted_17$1 = { class: "ratio-pill" };
const _hoisted_18$1 = { class: "nowrap-num text-medium-emphasis" };
const _hoisted_19$1 = ["title"];
const _hoisted_20$1 = ["title"];
const _hoisted_21$1 = {
  key: 0,
  class: "dry-inline-empty"
};
const _hoisted_22$1 = {
  key: 1,
  class: "dry-inline-empty"
};
const _hoisted_23$1 = {
  key: 2,
  class: "dry-empty-box"
};
const _hoisted_24$1 = { class: "d-flex flex-wrap justify-center ga-2" };
const {computed: computed$1,ref: ref$1,watch: watch$1} = __V;
const _sfc_main$1 = /* @__PURE__ */ _defineComponent$1({
  __name: "DryRunPage",
  props: {
    preview: {},
    lastRunAt: {},
    working: {},
    enabledRuleCount: {},
    guardEnabled: { type: Boolean }
  },
  emits: ["back", "dry-run", "open-settings"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const keyword = ref$1("");
    const selectedDownloader = ref$1("all");
    const selectedRule = ref$1("all");
    const previewItems = computed$1(() => props.preview?.candidates || []);
    const previewSize = computed$1(() => Number(props.preview?.total_size_gb || 0));
    const downloaderOptions = computed$1(() => {
      const names = Array.from(new Set(previewItems.value.map((item) => item.downloader).filter(Boolean)));
      return [{ title: "全部下载器", value: "all" }, ...names.map((name) => ({ title: name, value: name }))];
    });
    const ruleOptions = computed$1(() => {
      const names = Array.from(new Set(previewItems.value.map((item) => item.rule_name).filter(Boolean)));
      return [{ title: "全部命中规则", value: "all" }, ...names.map((name) => ({ title: name, value: name }))];
    });
    const matchedDownloaderCount = computed$1(() => {
      return new Set(previewItems.value.map((item) => item.downloader).filter(Boolean)).size;
    });
    watch$1(
      () => props.preview,
      () => {
        if (selectedDownloader.value !== "all" && !downloaderOptions.value.some((opt) => opt.value === selectedDownloader.value)) {
          selectedDownloader.value = "all";
        }
        if (selectedRule.value !== "all" && !ruleOptions.value.some((opt) => opt.value === selectedRule.value)) {
          selectedRule.value = "all";
        }
      }
    );
    const filteredItems = computed$1(() => {
      const term = keyword.value.trim().toLowerCase();
      return previewItems.value.filter((item) => {
        if (selectedDownloader.value !== "all" && item.downloader !== selectedDownloader.value) return false;
        if (selectedRule.value !== "all" && item.rule_name !== selectedRule.value) return false;
        if (!term) return true;
        return String(item.name || "").toLowerCase().includes(term) || String(item.rule_name || "").toLowerCase().includes(term) || String(item.reason || "").toLowerCase().includes(term) || String(item.downloader || "").toLowerCase().includes(term);
      });
    });
    const filteredSizeGb = computed$1(
      () => filteredItems.value.reduce((acc, item) => acc + Number(item.size_gb || 0), 0)
    );
    const hasActiveFilter = computed$1(
      () => Boolean(keyword.value.trim()) || selectedDownloader.value !== "all" || selectedRule.value !== "all"
    );
    function resetFilters() {
      keyword.value = "";
      selectedDownloader.value = "all";
      selectedRule.value = "all";
    }
    const previewHeaders = [
      {
        title: "种子名称",
        key: "name",
        headerProps: { class: "col-torrent-head" },
        cellProps: { class: "col-torrent" }
      },
      {
        title: "下载器",
        key: "downloader",
        width: "120px",
        minWidth: "108px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap" }
      },
      {
        title: "体积",
        key: "size_gb",
        width: "104px",
        minWidth: "96px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap col-num" }
      },
      {
        title: "分享率",
        key: "ratio",
        width: "86px",
        minWidth: "80px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap col-num" }
      },
      {
        title: "做种时长",
        key: "seeding_hours",
        width: "104px",
        minWidth: "96px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap col-num" }
      },
      {
        title: "命中规则",
        key: "rule_name",
        width: "156px",
        minWidth: "132px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-rule" }
      },
      {
        title: "命中原因",
        key: "reason",
        width: "260px",
        minWidth: "220px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-reason" }
      }
    ];
    return (_ctx, _cache) => {
      const _component_v_alert = _resolveComponent$1("v-alert");
      const _component_v_icon = _resolveComponent$1("v-icon");
      const _component_v_text_field = _resolveComponent$1("v-text-field");
      const _component_v_select = _resolveComponent$1("v-select");
      const _component_v_btn = _resolveComponent$1("v-btn");
      const _component_v_data_table = _resolveComponent$1("v-data-table");
      return _openBlock$1(), _createElementBlock$1("div", _hoisted_1$1, [
        __props.preview?.errors?.length ? (_openBlock$1(), _createBlock$1(_component_v_alert, {
          key: 0,
          type: "warning",
          variant: "tonal",
          density: "compact",
          rounded: "lg",
          class: "mb-3"
        }, {
          default: _withCtx$1(() => [
            (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(__props.preview.errors, (error) => {
              return _openBlock$1(), _createElementBlock$1("div", { key: error }, _toDisplayString$1(error), 1);
            }), 128))
          ]),
          _: 1
        })) : _createCommentVNode$1("", true),
        __props.preview ? (_openBlock$1(), _createElementBlock$1(_Fragment$1, { key: 1 }, [
          _createElementVNode$1("div", _hoisted_2$1, [
            _createElementVNode$1("div", _hoisted_3$1, [
              _createElementVNode$1("span", _hoisted_4$1, [
                _createVNode$1(_component_v_icon, {
                  icon: "mdi-eye-check-outline",
                  size: "14"
                }),
                _cache[6] || (_cache[6] = _createTextVNode$1(" 命中 ", -1)),
                _createElementVNode$1("strong", null, _toDisplayString$1(previewItems.value.length), 1),
                _cache[7] || (_cache[7] = _createTextVNode$1(" 项 ", -1))
              ]),
              _createElementVNode$1("span", _hoisted_5$1, [
                _createVNode$1(_component_v_icon, {
                  icon: "mdi-database-off-outline",
                  size: "14"
                }),
                _cache[8] || (_cache[8] = _createTextVNode$1(" 预计释放 ", -1)),
                _createElementVNode$1("strong", null, _toDisplayString$1(previewSize.value.toFixed(2)) + " GB", 1)
              ]),
              _createElementVNode$1("span", _hoisted_6$1, [
                _createVNode$1(_component_v_icon, {
                  icon: "mdi-download-network-outline",
                  size: "14"
                }),
                _createTextVNode$1(" 涉及 " + _toDisplayString$1(matchedDownloaderCount.value) + " 个下载器 · " + _toDisplayString$1(__props.enabledRuleCount) + " 规则" + _toDisplayString$1(__props.guardEnabled ? " + 保盘" : ""), 1)
              ]),
              __props.lastRunAt ? (_openBlock$1(), _createElementBlock$1("span", _hoisted_7$1, [
                _createVNode$1(_component_v_icon, {
                  icon: "mdi-clock-outline",
                  size: "13"
                }),
                _createTextVNode$1(" " + _toDisplayString$1(_unref$1(formatSingleLineTime)(__props.lastRunAt)), 1)
              ])) : _createCommentVNode$1("", true)
            ]),
            _createElementVNode$1("span", _hoisted_8$1, [
              _createVNode$1(_component_v_icon, {
                icon: "mdi-shield-check-outline",
                size: "14"
              }),
              _cache[9] || (_cache[9] = _createTextVNode$1(" 仅模拟匹配，不执行删除 ", -1))
            ])
          ]),
          previewItems.value.length ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_9$1, [
            _createVNode$1(_component_v_text_field, {
              modelValue: keyword.value,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => keyword.value = $event),
              density: "compact",
              variant: "outlined",
              "hide-details": "",
              clearable: "",
              "prepend-inner-icon": "mdi-magnify",
              placeholder: "搜索种子名称、规则或命中原因...",
              class: "dry-search"
            }, null, 8, ["modelValue"]),
            _createVNode$1(_component_v_select, {
              modelValue: selectedDownloader.value,
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => selectedDownloader.value = $event),
              items: downloaderOptions.value,
              density: "compact",
              variant: "outlined",
              "hide-details": "",
              class: "dry-select"
            }, null, 8, ["modelValue", "items"]),
            _createVNode$1(_component_v_select, {
              modelValue: selectedRule.value,
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => selectedRule.value = $event),
              items: ruleOptions.value,
              density: "compact",
              variant: "outlined",
              "hide-details": "",
              class: "dry-select"
            }, null, 8, ["modelValue", "items"]),
            _createElementVNode$1("div", _hoisted_10$1, [
              _createElementVNode$1("span", null, [
                _cache[10] || (_cache[10] = _createTextVNode$1(" 显示 ", -1)),
                _createElementVNode$1("strong", null, _toDisplayString$1(filteredItems.value.length), 1),
                _createTextVNode$1(" / " + _toDisplayString$1(previewItems.value.length) + " （" + _toDisplayString$1(filteredSizeGb.value.toFixed(2)) + " GB） ", 1)
              ]),
              hasActiveFilter.value ? (_openBlock$1(), _createBlock$1(_component_v_btn, {
                key: 0,
                size: "x-small",
                variant: "tonal",
                rounded: "lg",
                color: "primary",
                onClick: resetFilters
              }, {
                default: _withCtx$1(() => [..._cache[11] || (_cache[11] = [
                  _createTextVNode$1(" 重置 ", -1)
                ])]),
                _: 1
              })) : _createCommentVNode$1("", true)
            ])
          ])) : _createCommentVNode$1("", true),
          _createElementVNode$1("div", _hoisted_11$1, [
            _createVNode$1(_component_v_data_table, {
              headers: previewHeaders,
              items: filteredItems.value,
              "item-value": "hash",
              density: "compact",
              "items-per-page": 20,
              "items-per-page-options": [10, 20, 50, 100],
              hover: ""
            }, {
              "item.name": _withCtx$1(({ item }) => [
                _createElementVNode$1("div", _hoisted_12$1, [
                  _createElementVNode$1("span", {
                    class: "torrent-name",
                    title: item.name
                  }, _toDisplayString$1(item.name), 9, _hoisted_13$1),
                  !item.delete_files ? (_openBlock$1(), _createElementBlock$1("span", _hoisted_14$1, "仅删任务")) : _createCommentVNode$1("", true)
                ])
              ]),
              "item.downloader": _withCtx$1(({ item }) => [
                _createElementVNode$1("span", _hoisted_15$1, _toDisplayString$1(item.downloader), 1)
              ]),
              "item.size_gb": _withCtx$1(({ item }) => [
                _createElementVNode$1("span", _hoisted_16$1, _toDisplayString$1(Number(item.size_gb || 0).toFixed(2)) + " GB", 1)
              ]),
              "item.ratio": _withCtx$1(({ item }) => [
                _createElementVNode$1("span", _hoisted_17$1, _toDisplayString$1(Number(item.ratio || 0).toFixed(2)), 1)
              ]),
              "item.seeding_hours": _withCtx$1(({ item }) => [
                _createElementVNode$1("span", _hoisted_18$1, _toDisplayString$1(Number(item.seeding_hours || 0).toFixed(1)) + " h", 1)
              ]),
              "item.rule_name": _withCtx$1(({ item }) => [
                _createElementVNode$1("span", {
                  class: "rule-name-text",
                  title: item.rule_name
                }, _toDisplayString$1(item.rule_name), 9, _hoisted_19$1)
              ]),
              "item.reason": _withCtx$1(({ item }) => [
                _createElementVNode$1("span", {
                  class: "reason-text",
                  title: item.reason
                }, _toDisplayString$1(item.reason), 9, _hoisted_20$1)
              ]),
              "no-data": _withCtx$1(() => [
                hasActiveFilter.value ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_21$1, [
                  _createVNode$1(_component_v_icon, {
                    size: "32",
                    icon: "mdi-filter-off-outline",
                    class: "text-medium-emphasis"
                  }),
                  _cache[13] || (_cache[13] = _createElementVNode$1("div", { class: "text-body-2 font-weight-medium" }, "没有匹配当前筛选条件的候选种子", -1)),
                  _createVNode$1(_component_v_btn, {
                    size: "small",
                    variant: "tonal",
                    rounded: "lg",
                    color: "primary",
                    onClick: resetFilters
                  }, {
                    default: _withCtx$1(() => [..._cache[12] || (_cache[12] = [
                      _createTextVNode$1(" 重置筛选 ", -1)
                    ])]),
                    _: 1
                  })
                ])) : (_openBlock$1(), _createElementBlock$1("div", _hoisted_22$1, [
                  _createVNode$1(_component_v_icon, {
                    size: "34",
                    icon: "mdi-shield-check-outline",
                    color: "success"
                  }),
                  _cache[14] || (_cache[14] = _createElementVNode$1("div", { class: "text-subtitle-2 font-weight-bold" }, "没有种子命中清理条件", -1)),
                  _cache[15] || (_cache[15] = _createElementVNode$1("div", { class: "text-caption text-medium-emphasis" }, "当前所有做种任务均处于安全保留状态", -1))
                ]))
              ]),
              _: 1
            }, 8, ["items"])
          ])
        ], 64)) : (_openBlock$1(), _createElementBlock$1("div", _hoisted_23$1, [
          _createVNode$1(_component_v_icon, {
            icon: "mdi-clipboard-list-outline",
            size: "38",
            class: "mb-2 text-primary"
          }),
          _cache[19] || (_cache[19] = _createElementVNode$1("div", { class: "text-subtitle-1 font-weight-bold" }, "先模拟干跑，再执行清理", -1)),
          _cache[20] || (_cache[20] = _createElementVNode$1("div", { class: "text-body-2 text-medium-emphasis mt-1 mb-4 dry-empty-desc" }, " 实时扫描已启用下载器的任务快照，完整校验保护标签、入库锁、多维规则与低水位保盘策略，不会调用删除接口。 ", -1)),
          _createElementVNode$1("div", _hoisted_24$1, [
            _createVNode$1(_component_v_btn, {
              size: "small",
              color: "primary",
              variant: "flat",
              rounded: "lg",
              class: "px-4",
              "prepend-icon": "mdi-play-outline",
              loading: __props.working === "dry",
              onClick: _cache[3] || (_cache[3] = ($event) => emit("dry-run"))
            }, {
              default: _withCtx$1(() => [..._cache[16] || (_cache[16] = [
                _createTextVNode$1(" 开始模拟干跑 ", -1)
              ])]),
              _: 1
            }, 8, ["loading"]),
            _createVNode$1(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              class: "px-4",
              "prepend-icon": "mdi-tune-variant",
              onClick: _cache[4] || (_cache[4] = ($event) => emit("open-settings"))
            }, {
              default: _withCtx$1(() => [..._cache[17] || (_cache[17] = [
                _createTextVNode$1(" 规则配置 ", -1)
              ])]),
              _: 1
            }),
            _createVNode$1(_component_v_btn, {
              size: "small",
              variant: "text",
              rounded: "lg",
              "prepend-icon": "mdi-arrow-left",
              onClick: _cache[5] || (_cache[5] = ($event) => emit("back"))
            }, {
              default: _withCtx$1(() => [..._cache[18] || (_cache[18] = [
                _createTextVNode$1(" 返回概览 ", -1)
              ])]),
              _: 1
            })
          ])
        ]))
      ]);
    };
  }
});

const DryRunPage = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["__scopeId", "data-v-8417be80"]]);

const {defineComponent:_defineComponent} = __V;

const {resolveComponent:_resolveComponent,createVNode:_createVNode,createElementVNode:_createElementVNode,toDisplayString:_toDisplayString,createTextVNode:_createTextVNode,normalizeClass:_normalizeClass,withCtx:_withCtx,openBlock:_openBlock,createBlock:_createBlock,createCommentVNode:_createCommentVNode,createElementBlock:_createElementBlock,renderList:_renderList,Fragment:_Fragment,unref:_unref} = __V;

const _hoisted_1 = { class: "seed-page" };
const _hoisted_2 = { class: "seed-topbar" };
const _hoisted_3 = { class: "seed-topbar__left" };
const _hoisted_4 = { class: "seed-topbar__icon" };
const _hoisted_5 = { class: "seed-topbar__heading" };
const _hoisted_6 = { class: "seed-topbar__title-row" };
const _hoisted_7 = { class: "seed-topbar__actions" };
const _hoisted_8 = { class: "seed-toolbar" };
const _hoisted_9 = { class: "seed-toolbar__left" };
const _hoisted_10 = {
  class: "seed-pills",
  role: "group",
  "aria-label": "保种管家视图切换"
};
const _hoisted_11 = { key: 0 };
const _hoisted_12 = { class: "seed-counter" };
const _hoisted_13 = { class: "seed-subactions" };
const _hoisted_14 = { class: "seed-section" };
const _hoisted_15 = { class: "seed-section__head" };
const _hoisted_16 = { class: "seed-section__title" };
const _hoisted_17 = {
  key: 0,
  class: "seed-dl-grid"
};
const _hoisted_18 = { class: "seed-dl-card__head" };
const _hoisted_19 = { class: "seed-dl-card__identity" };
const _hoisted_20 = { class: "seed-dl-card__name-line" };
const _hoisted_21 = ["title"];
const _hoisted_22 = { class: "seed-chip" };
const _hoisted_23 = { class: "seed-dl-card__meta" };
const _hoisted_24 = { class: "seed-dl-card__stats" };
const _hoisted_25 = { class: "seed-dl-card__counts" };
const _hoisted_26 = { class: "seed-dl-card__speed" };
const _hoisted_27 = {
  key: 1,
  class: "seed-empty-box"
};
const _hoisted_28 = { class: "seed-section" };
const _hoisted_29 = { class: "seed-section__head" };
const _hoisted_30 = { class: "seed-section__title" };
const _hoisted_31 = { class: "d-flex align-center flex-wrap ga-2" };
const _hoisted_32 = { class: "seed-table-card" };
const _hoisted_33 = { class: "time-text text-medium-emphasis" };
const _hoisted_34 = { class: "torrent-cell" };
const _hoisted_35 = ["title"];
const _hoisted_36 = ["title"];
const _hoisted_37 = { class: "nowrap-text text-medium-emphasis" };
const _hoisted_38 = { class: "nowrap-num" };
const _hoisted_39 = ["title"];
const _hoisted_40 = { class: "seed-table-empty" };
const _hoisted_41 = { class: "d-flex align-center ga-2" };
const _hoisted_42 = { class: "d-flex align-center ga-2" };
const _hoisted_43 = { class: "seed-tpl-grid" };
const _hoisted_44 = { class: "d-flex align-center ga-2 mb-1" };
const _hoisted_45 = { class: "text-body-2" };
const _hoisted_46 = { class: "seed-tpl-desc" };
const _hoisted_47 = { class: "d-flex align-center ga-2" };
const _hoisted_48 = { class: "d-flex align-center ga-2" };
const _hoisted_49 = { class: "d-flex align-center ga-2" };
const _hoisted_50 = {
  key: 0,
  class: "text-caption mt-1"
};
const {computed,inject,onMounted,reactive,ref,watch} = __V;
const _sfc_main = /* @__PURE__ */ _defineComponent({
  __name: "AppPage",
  props: {
    api: { type: Object, default: () => ({}) },
    pluginId: { type: String, default: "SeedCleaner" },
    navKey: { type: String, default: "main" }
  },
  emits: ["action", "switch", "close"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const hostToast = inject("moviepilot:toast", null);
    function resolvePageFromNavKey(navKey) {
      return navKey === "preview" || navKey === "dry-run" ? "preview" : "overview";
    }
    function currentTimestamp() {
      const now = /* @__PURE__ */ new Date();
      const pad = (num) => String(num).padStart(2, "0");
      return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }
    const activePage = ref(resolvePageFromNavKey(props.navKey));
    const loading = ref(false);
    const working = ref("");
    const config = ref({ rules: [], disk_guard: {} });
    const downloaders = ref([]);
    const collectionErrors = ref([]);
    const preview = ref(null);
    const lastPreviewTime = ref("");
    const history = ref([]);
    const historyKeyword = ref("");
    const templates = ref([]);
    const settingsDialog = ref(false);
    const templatesDialog = ref(false);
    const runDialog = ref(false);
    const clearHistoryDialog = ref(false);
    const regexDialog = ref(false);
    const snackbar = reactive({ show: false, text: "", color: "success" });
    const regexForm = reactive({ pattern: "", text: "" });
    const regexResult = ref(null);
    const regexTesting = ref(false);
    let regexTimer;
    let regexGeneration = 0;
    watch(
      () => props.navKey,
      (nextKey) => {
        activePage.value = resolvePageFromNavKey(nextKey);
      }
    );
    const previewItems = computed(() => preview.value?.candidates || []);
    const totalRuleCount = computed(() => (config.value.rules || []).length);
    const enabledRuleCount = computed(() => (config.value.rules || []).filter((rule) => rule.enabled).length);
    const guardEnabled = computed(() => Boolean(config.value.disk_guard?.enabled));
    const filteredHistory = computed(() => {
      const kw = historyKeyword.value.trim().toLowerCase();
      if (!kw) return history.value;
      return history.value.filter((item) => {
        return String(item.name || "").toLowerCase().includes(kw) || String(item.rule_name || "").toLowerCase().includes(kw) || String(item.downloader || "").toLowerCase().includes(kw);
      });
    });
    const historyHeaders = [
      {
        title: "时间",
        key: "time",
        width: "172px",
        minWidth: "164px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap col-time" }
      },
      {
        title: "状态",
        key: "status",
        width: "86px",
        minWidth: "82px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap" }
      },
      {
        title: "种子名称",
        key: "name",
        headerProps: { class: "col-torrent-head" },
        cellProps: { class: "col-torrent" }
      },
      {
        title: "下载器",
        key: "downloader",
        width: "120px",
        minWidth: "108px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap" }
      },
      {
        title: "体积",
        key: "size_gb",
        width: "104px",
        minWidth: "96px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-nowrap col-num" }
      },
      {
        title: "命中规则",
        key: "rule_name",
        width: "156px",
        minWidth: "132px",
        headerProps: { class: "col-nowrap" },
        cellProps: { class: "col-rule" }
      }
    ];
    function notify(message, color = "success") {
      if (hostToast) {
        if (color === "success") hostToast.success(message);
        else if (color === "error") hostToast.error(message);
        else hostToast.info(message);
        return;
      }
      snackbar.text = message;
      snackbar.color = color;
      snackbar.show = true;
    }
    function responseMessage(error) {
      return error?.response?.data?.message || error?.message || "请求失败，请检查后端日志";
    }
    async function loadConfig() {
      if (!props.api?.get) return;
      try {
        const response = await props.api.get(`plugin/${props.pluginId}/config`);
        if (response?.success && response.data) config.value = response.data;
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function loadOverview() {
      if (!props.api?.get) return;
      try {
        const response = await props.api.get(`plugin/${props.pluginId}/overview`);
        if (response?.success) {
          downloaders.value = response.data?.downloaders || [];
          collectionErrors.value = response.data?.errors || [];
        }
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function loadHistory() {
      if (!props.api?.get) return;
      try {
        const response = await props.api.get(`plugin/${props.pluginId}/history`);
        if (response?.success) history.value = response.data || [];
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function loadTemplates() {
      if (!props.api?.get) return;
      try {
        const response = await props.api.get(`plugin/${props.pluginId}/templates`);
        if (response?.success) templates.value = response.data || [];
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function refreshAll() {
      loading.value = true;
      await Promise.all([loadConfig(), loadOverview(), loadHistory(), loadTemplates()]);
      loading.value = false;
    }
    async function saveConfig(nextConfig) {
      try {
        const response = await props.api.post(`plugin/${props.pluginId}/config`, nextConfig);
        if (!response?.success) throw new Error(response?.message || "配置保存失败");
        config.value = response.data || nextConfig;
        settingsDialog.value = false;
        notify("配置已保存");
        emit("action");
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function dryRun() {
      activePage.value = "preview";
      working.value = "dry";
      try {
        const response = await props.api.post(`plugin/${props.pluginId}/dry-run`, {});
        preview.value = response?.data || { candidates: [], errors: [response?.message || "干跑失败"] };
        lastPreviewTime.value = currentTimestamp();
        if (response?.success) notify(`干跑完成：命中 ${preview.value.candidate_count || 0} 个种子`, "info");
        else notify(response?.message || "干跑失败", "error");
      } catch (error) {
        notify(responseMessage(error), "error");
      } finally {
        working.value = "";
      }
    }
    function openDryRunPage(autoRunIfEmpty = false) {
      activePage.value = "preview";
      if (autoRunIfEmpty && !preview.value && working.value !== "dry") {
        void dryRun();
      }
    }
    async function executeCleanup() {
      working.value = "run";
      runDialog.value = false;
      try {
        const response = await props.api.post(`plugin/${props.pluginId}/run`, {});
        if (!response?.success) throw new Error(response?.message || "清理失败");
        const deleted = response.data?.deleted?.length || 0;
        const failed = response.data?.failed?.length || 0;
        notify(`清理完成：成功 ${deleted}，失败 ${failed}`, failed ? "info" : "success");
        preview.value = null;
        lastPreviewTime.value = "";
        activePage.value = "overview";
        await Promise.all([loadOverview(), loadHistory()]);
        emit("action");
      } catch (error) {
        notify(responseMessage(error), "error");
      } finally {
        working.value = "";
      }
    }
    async function importTemplate(template) {
      try {
        const response = await props.api.post(`plugin/${props.pluginId}/templates/import`, { id: template.id });
        if (!response?.success) throw new Error(response?.message || "模板导入失败");
        config.value = response.data || config.value;
        notify(response.message || `已导入「${template.name}」`);
        emit("action");
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function clearHistory() {
      try {
        const response = await props.api.delete(`plugin/${props.pluginId}/history`);
        if (!response?.success) throw new Error(response?.message || "清空失败");
        history.value = [];
        clearHistoryDialog.value = false;
        notify("清理历史已清空");
      } catch (error) {
        notify(responseMessage(error), "error");
      }
    }
    async function testRegex() {
      if (!regexForm.pattern) {
        regexResult.value = null;
        return;
      }
      const generation = ++regexGeneration;
      regexTesting.value = true;
      try {
        const response = await props.api.post(`plugin/${props.pluginId}/regex/test`, { ...regexForm });
        if (generation === regexGeneration) regexResult.value = response?.data || { valid: false, error: response?.message };
      } catch (error) {
        if (generation === regexGeneration)
          regexResult.value = { valid: false, matched: false, error: responseMessage(error) };
      } finally {
        if (generation === regexGeneration) regexTesting.value = false;
      }
    }
    watch(
      () => [regexForm.pattern, regexForm.text, regexDialog.value],
      () => {
        if (regexTimer) clearTimeout(regexTimer);
        if (regexDialog.value && regexForm.pattern) regexTimer = setTimeout(testRegex, 350);
      }
    );
    function formatSpeed(bytes) {
      if (!bytes) return "0 B/s";
      if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB/s`;
      return `${(bytes / 1024).toFixed(1)} KB/s`;
    }
    function freePercent(item) {
      if (!item.total_space_gb || item.free_space_gb == null) return 0;
      return Math.max(0, Math.min(100, item.free_space_gb / item.total_space_gb * 100));
    }
    function templateIcon(id) {
      if (id === "unregistered") return "mdi-alert-octagon-outline";
      if (id === "cold_large") return "mdi-shield-outline";
      if (id === "official_exclude") return "mdi-shield-account-outline";
      return "mdi-trophy-outline";
    }
    onMounted(refreshAll);
    return (_ctx, _cache) => {
      const _component_v_icon = _resolveComponent("v-icon");
      const _component_v_btn = _resolveComponent("v-btn");
      const _component_v_progress_linear = _resolveComponent("v-progress-linear");
      const _component_v_alert = _resolveComponent("v-alert");
      const _component_v_text_field = _resolveComponent("v-text-field");
      const _component_v_data_table = _resolveComponent("v-data-table");
      const _component_v_card_title = _resolveComponent("v-card-title");
      const _component_v_card_text = _resolveComponent("v-card-text");
      const _component_v_card = _resolveComponent("v-card");
      const _component_v_dialog = _resolveComponent("v-dialog");
      const _component_v_spacer = _resolveComponent("v-spacer");
      const _component_v_card_actions = _resolveComponent("v-card-actions");
      const _component_v_textarea = _resolveComponent("v-textarea");
      const _component_v_snackbar = _resolveComponent("v-snackbar");
      return _openBlock(), _createElementBlock("div", _hoisted_1, [
        _createElementVNode("header", _hoisted_2, [
          _createElementVNode("div", _hoisted_3, [
            _createElementVNode("div", _hoisted_4, [
              _createVNode(_component_v_icon, {
                icon: "mdi-broom",
                size: "22"
              })
            ]),
            _createElementVNode("div", _hoisted_5, [
              _createElementVNode("div", _hoisted_6, [
                _cache[32] || (_cache[32] = _createElementVNode("h2", null, "保种删种管家", -1)),
                _createElementVNode("button", {
                  type: "button",
                  class: _normalizeClass(["seed-tag seed-tag--clickable", config.value.enabled ? "is-active" : "is-muted"]),
                  onClick: _cache[0] || (_cache[0] = ($event) => settingsDialog.value = true)
                }, [
                  _createVNode(_component_v_icon, {
                    icon: config.value.enabled ? "mdi-clock-outline" : "mdi-clock-outline",
                    size: "13"
                  }, null, 8, ["icon"]),
                  _createTextVNode(" " + _toDisplayString(config.value.enabled ? `巡检：${config.value.cron || "已启用"}` : "巡检已关闭"), 1)
                ], 2),
                _createElementVNode("button", {
                  type: "button",
                  class: "seed-tag seed-tag--clickable",
                  onClick: _cache[1] || (_cache[1] = ($event) => settingsDialog.value = true)
                }, [
                  _createVNode(_component_v_icon, {
                    icon: "mdi-format-list-checks",
                    size: "13"
                  }),
                  _createTextVNode(" 规则 " + _toDisplayString(enabledRuleCount.value) + "/" + _toDisplayString(totalRuleCount.value), 1)
                ]),
                _createElementVNode("button", {
                  type: "button",
                  class: _normalizeClass(["seed-tag seed-tag--clickable", guardEnabled.value ? "is-warning" : "is-muted"]),
                  onClick: _cache[2] || (_cache[2] = ($event) => settingsDialog.value = true)
                }, [
                  _createVNode(_component_v_icon, {
                    icon: "mdi-harddisk",
                    size: "13"
                  }),
                  _createTextVNode(" " + _toDisplayString(guardEnabled.value ? `保盘：<${config.value.disk_guard?.free_space_threshold_gb ?? 50}GB` : "保盘未启用"), 1)
                ], 2)
              ])
            ])
          ]),
          _createElementVNode("div", _hoisted_7, [
            _createVNode(_component_v_btn, {
              icon: "mdi-refresh",
              variant: "text",
              size: "small",
              rounded: "lg",
              "aria-label": "刷新数据",
              loading: loading.value,
              onClick: refreshAll
            }, null, 8, ["loading"]),
            _createVNode(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": "mdi-tune-variant",
              onClick: _cache[3] || (_cache[3] = ($event) => settingsDialog.value = true)
            }, {
              default: _withCtx(() => [..._cache[33] || (_cache[33] = [
                _createTextVNode(" 规则配置 ", -1)
              ])]),
              _: 1
            }),
            activePage.value === "overview" ? (_openBlock(), _createBlock(_component_v_btn, {
              key: 0,
              size: "small",
              color: "primary",
              variant: "flat",
              rounded: "lg",
              "prepend-icon": "mdi-eye-outline",
              loading: working.value === "dry",
              onClick: _cache[4] || (_cache[4] = ($event) => openDryRunPage(true))
            }, {
              default: _withCtx(() => [..._cache[34] || (_cache[34] = [
                _createTextVNode(" 干跑预览 ", -1)
              ])]),
              _: 1
            }, 8, ["loading"])) : (_openBlock(), _createBlock(_component_v_btn, {
              key: 1,
              size: "small",
              color: "primary",
              variant: "flat",
              rounded: "lg",
              "prepend-icon": "mdi-play-outline",
              loading: working.value === "dry",
              onClick: dryRun
            }, {
              default: _withCtx(() => [
                _createTextVNode(_toDisplayString(preview.value ? "重新干跑" : "开始干跑"), 1)
              ]),
              _: 1
            }, 8, ["loading"])),
            _createVNode(_component_v_btn, {
              size: "small",
              color: "error",
              variant: "tonal",
              rounded: "lg",
              "prepend-icon": "mdi-play",
              loading: working.value === "run",
              onClick: _cache[5] || (_cache[5] = ($event) => runDialog.value = true)
            }, {
              default: _withCtx(() => [..._cache[35] || (_cache[35] = [
                _createTextVNode(" 立即清理 ", -1)
              ])]),
              _: 1
            }, 8, ["loading"])
          ])
        ]),
        _createElementVNode("section", _hoisted_8, [
          _createElementVNode("div", _hoisted_9, [
            _createElementVNode("div", _hoisted_10, [
              _createElementVNode("button", {
                type: "button",
                class: _normalizeClass(["seed-pill", { "is-active": activePage.value === "overview" }]),
                onClick: _cache[6] || (_cache[6] = ($event) => activePage.value = "overview")
              }, [
                _createVNode(_component_v_icon, {
                  icon: "mdi-view-dashboard-outline",
                  size: "15"
                }),
                _cache[36] || (_cache[36] = _createElementVNode("span", null, "运行概览", -1)),
                _createElementVNode("strong", null, _toDisplayString(downloaders.value.length), 1)
              ], 2),
              _createElementVNode("button", {
                type: "button",
                class: _normalizeClass(["seed-pill", { "is-active": activePage.value === "preview" }]),
                onClick: _cache[7] || (_cache[7] = ($event) => openDryRunPage(false))
              }, [
                _createVNode(_component_v_icon, {
                  icon: "mdi-clipboard-check-outline",
                  size: "15"
                }),
                _cache[37] || (_cache[37] = _createElementVNode("span", null, "干跑预览", -1)),
                preview.value ? (_openBlock(), _createElementBlock("strong", _hoisted_11, _toDisplayString(previewItems.value.length), 1)) : _createCommentVNode("", true)
              ], 2)
            ]),
            _createElementVNode("span", _hoisted_12, [
              _createVNode(_component_v_icon, {
                icon: "mdi-history",
                size: "14"
              }),
              _createTextVNode(" 记录 " + _toDisplayString(history.value.length), 1)
            ])
          ]),
          _createElementVNode("div", _hoisted_13, [
            _createVNode(_component_v_btn, {
              size: "x-small",
              variant: "tonal",
              rounded: "lg",
              class: "px-3",
              "prepend-icon": "mdi-text-search",
              onClick: _cache[8] || (_cache[8] = ($event) => regexDialog.value = true)
            }, {
              default: _withCtx(() => [..._cache[38] || (_cache[38] = [
                _createTextVNode(" 正则测试 ", -1)
              ])]),
              _: 1
            }),
            _createVNode(_component_v_btn, {
              size: "x-small",
              variant: "tonal",
              rounded: "lg",
              class: "px-3",
              "prepend-icon": "mdi-view-grid-plus-outline",
              onClick: _cache[9] || (_cache[9] = ($event) => templatesDialog.value = true)
            }, {
              default: _withCtx(() => [..._cache[39] || (_cache[39] = [
                _createTextVNode(" 预设模板 ", -1)
              ])]),
              _: 1
            })
          ])
        ]),
        loading.value ? (_openBlock(), _createBlock(_component_v_progress_linear, {
          key: 0,
          indeterminate: "",
          color: "primary",
          class: "mb-3",
          rounded: ""
        })) : _createCommentVNode("", true),
        activePage.value === "overview" ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(collectionErrors.value, (error) => {
            return _openBlock(), _createBlock(_component_v_alert, {
              key: error,
              type: "error",
              variant: "tonal",
              density: "compact",
              rounded: "lg",
              class: "mb-3"
            }, {
              default: _withCtx(() => [
                _createTextVNode(_toDisplayString(error), 1)
              ]),
              _: 2
            }, 1024);
          }), 128)),
          _createElementVNode("section", _hoisted_14, [
            _createElementVNode("div", _hoisted_15, [
              _createElementVNode("div", _hoisted_16, [
                _createVNode(_component_v_icon, {
                  icon: "mdi-download-network-outline",
                  size: "18",
                  color: "primary"
                }),
                _cache[40] || (_cache[40] = _createElementVNode("span", null, "下载器实时概况", -1))
              ]),
              _cache[41] || (_cache[41] = _createElementVNode("span", { class: "text-caption text-medium-emphasis" }, "空间按下载器接口或可访问路径实时读取", -1))
            ]),
            downloaders.value.length ? (_openBlock(), _createElementBlock("div", _hoisted_17, [
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(downloaders.value, (item) => {
                return _openBlock(), _createElementBlock("article", {
                  key: item.name,
                  class: "seed-dl-card"
                }, [
                  _createElementVNode("div", _hoisted_18, [
                    _createElementVNode("div", {
                      class: _normalizeClass(["seed-dl-card__avatar", item.type === "qbittorrent" ? "is-qb" : "is-tr"])
                    }, [
                      _createVNode(_component_v_icon, {
                        icon: item.type === "qbittorrent" ? "mdi-qrcode-scan" : "mdi-source-branch",
                        size: "19"
                      }, null, 8, ["icon"])
                    ], 2),
                    _createElementVNode("div", _hoisted_19, [
                      _createElementVNode("div", _hoisted_20, [
                        _createElementVNode("span", {
                          class: "seed-dl-card__name",
                          title: item.name
                        }, _toDisplayString(item.name), 9, _hoisted_21),
                        _createElementVNode("span", _hoisted_22, _toDisplayString(item.type), 1)
                      ]),
                      _createElementVNode("div", _hoisted_23, [
                        _createTextVNode(" 剩余 " + _toDisplayString(item.free_space_gb == null ? "不可用" : `${item.free_space_gb} GB`) + " ", 1),
                        item.total_space_gb ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                          _createTextVNode(" / 共 " + _toDisplayString(item.total_space_gb) + " GB", 1)
                        ], 64)) : _createCommentVNode("", true)
                      ])
                    ]),
                    _createElementVNode("span", {
                      class: _normalizeClass(["seed-status", item.low_space ? "is-error" : "is-success"])
                    }, [
                      _cache[42] || (_cache[42] = _createElementVNode("i", null, null, -1)),
                      _createTextVNode(_toDisplayString(item.low_space ? "低水位" : "空间正常"), 1)
                    ], 2)
                  ]),
                  _createVNode(_component_v_progress_linear, {
                    "model-value": freePercent(item),
                    color: item.low_space ? "error" : "primary",
                    height: "6",
                    rounded: ""
                  }, null, 8, ["model-value", "color"]),
                  _createElementVNode("div", _hoisted_24, [
                    _createElementVNode("div", _hoisted_25, [
                      _createElementVNode("span", null, [
                        _createVNode(_component_v_icon, {
                          size: "13",
                          icon: "mdi-file-multiple-outline"
                        }),
                        _cache[43] || (_cache[43] = _createTextVNode(" 任务 ", -1)),
                        _createElementVNode("b", null, _toDisplayString(item.torrent_count), 1)
                      ]),
                      _cache[46] || (_cache[46] = _createElementVNode("span", { class: "seed-dot" }, "·", -1)),
                      _createElementVNode("span", null, [
                        _createVNode(_component_v_icon, {
                          size: "13",
                          icon: "mdi-seed-outline"
                        }),
                        _cache[44] || (_cache[44] = _createTextVNode(" 做种 ", -1)),
                        _createElementVNode("b", null, _toDisplayString(item.seeding_count), 1)
                      ]),
                      _cache[47] || (_cache[47] = _createElementVNode("span", { class: "seed-dot" }, "·", -1)),
                      _createElementVNode("span", null, [
                        _createElementVNode("b", null, _toDisplayString(item.total_size_gb), 1),
                        _cache[45] || (_cache[45] = _createTextVNode(" GB ", -1))
                      ])
                    ]),
                    _createElementVNode("div", _hoisted_26, [
                      _createElementVNode("span", null, "↓ " + _toDisplayString(formatSpeed(item.download_speed)), 1),
                      _createElementVNode("span", null, "↑ " + _toDisplayString(formatSpeed(item.upload_speed)), 1)
                    ])
                  ])
                ]);
              }), 128))
            ])) : !loading.value ? (_openBlock(), _createElementBlock("div", _hoisted_27, [
              _createVNode(_component_v_icon, {
                icon: "mdi-information-outline",
                size: "34",
                class: "mb-2 text-medium-emphasis"
              }),
              _cache[48] || (_cache[48] = _createElementVNode("div", { class: "text-subtitle-2 font-weight-bold" }, "未发现可用下载器", -1)),
              _cache[49] || (_cache[49] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, " 请先在系统设置中启用 qBittorrent 或 Transmission 实例 ", -1))
            ])) : _createCommentVNode("", true)
          ]),
          _createElementVNode("section", _hoisted_28, [
            _createElementVNode("div", _hoisted_29, [
              _createElementVNode("div", _hoisted_30, [
                _createVNode(_component_v_icon, {
                  icon: "mdi-history",
                  size: "18",
                  color: "primary"
                }),
                _cache[50] || (_cache[50] = _createElementVNode("span", null, "最近清理历史", -1))
              ]),
              _createElementVNode("div", _hoisted_31, [
                history.value.length > 0 ? (_openBlock(), _createBlock(_component_v_text_field, {
                  key: 0,
                  modelValue: historyKeyword.value,
                  "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => historyKeyword.value = $event),
                  class: "seed-history-search",
                  "prepend-inner-icon": "mdi-magnify",
                  placeholder: "筛选种子或规则...",
                  density: "compact",
                  variant: "outlined",
                  "hide-details": "",
                  clearable: ""
                }, null, 8, ["modelValue"])) : _createCommentVNode("", true),
                history.value.length > 0 ? (_openBlock(), _createBlock(_component_v_btn, {
                  key: 1,
                  size: "x-small",
                  color: "error",
                  variant: "tonal",
                  rounded: "lg",
                  class: "px-3",
                  "prepend-icon": "mdi-delete-sweep-outline",
                  onClick: _cache[11] || (_cache[11] = ($event) => clearHistoryDialog.value = true)
                }, {
                  default: _withCtx(() => [..._cache[51] || (_cache[51] = [
                    _createTextVNode(" 清空历史 ", -1)
                  ])]),
                  _: 1
                })) : _createCommentVNode("", true)
              ])
            ]),
            _createElementVNode("div", _hoisted_32, [
              _createVNode(_component_v_data_table, {
                headers: historyHeaders,
                items: filteredHistory.value,
                density: "compact",
                "items-per-page": 10,
                "items-per-page-options": [10, 20, 50, 100],
                hover: ""
              }, {
                "item.time": _withCtx(({ item }) => [
                  _createElementVNode("span", _hoisted_33, _toDisplayString(_unref(formatSingleLineTime)(item.time)), 1)
                ]),
                "item.status": _withCtx(({ item }) => [
                  _createElementVNode("span", {
                    class: _normalizeClass(["seed-status", item.status === "success" ? "is-success" : "is-error"])
                  }, [
                    _cache[52] || (_cache[52] = _createElementVNode("i", null, null, -1)),
                    _createTextVNode(_toDisplayString(item.status === "success" ? "成功" : "失败"), 1)
                  ], 2)
                ]),
                "item.name": _withCtx(({ item }) => [
                  _createElementVNode("div", _hoisted_34, [
                    _createElementVNode("div", {
                      class: "torrent-name",
                      title: item.name
                    }, _toDisplayString(item.name), 9, _hoisted_35),
                    item.error ? (_openBlock(), _createElementBlock("div", {
                      key: 0,
                      class: "text-caption text-error text-truncate",
                      title: item.error
                    }, _toDisplayString(item.error), 9, _hoisted_36)) : _createCommentVNode("", true)
                  ])
                ]),
                "item.downloader": _withCtx(({ item }) => [
                  _createElementVNode("span", _hoisted_37, _toDisplayString(item.downloader), 1)
                ]),
                "item.size_gb": _withCtx(({ item }) => [
                  _createElementVNode("span", _hoisted_38, _toDisplayString(Number(item.size_gb || 0).toFixed(2)) + " GB", 1)
                ]),
                "item.rule_name": _withCtx(({ item }) => [
                  _createElementVNode("span", {
                    class: "rule-name-text",
                    title: item.rule_name
                  }, _toDisplayString(item.rule_name), 9, _hoisted_39)
                ]),
                "no-data": _withCtx(() => [
                  _createElementVNode("div", _hoisted_40, [
                    _createVNode(_component_v_icon, {
                      icon: "mdi-history",
                      size: "22",
                      class: "text-medium-emphasis"
                    }),
                    _createElementVNode("span", null, _toDisplayString(historyKeyword.value ? "未匹配到相关历史记录" : "暂无清理历史记录"), 1)
                  ])
                ]),
                _: 1
              }, 8, ["items"])
            ])
          ])
        ], 64)) : (_openBlock(), _createBlock(DryRunPage, {
          key: 2,
          preview: preview.value,
          "last-run-at": lastPreviewTime.value,
          working: working.value,
          "enabled-rule-count": enabledRuleCount.value,
          "guard-enabled": guardEnabled.value,
          onBack: _cache[12] || (_cache[12] = ($event) => activePage.value = "overview"),
          onDryRun: dryRun,
          onOpenSettings: _cache[13] || (_cache[13] = ($event) => settingsDialog.value = true)
        }, null, 8, ["preview", "last-run-at", "working", "enabled-rule-count", "guard-enabled"])),
        _createVNode(_component_v_dialog, {
          modelValue: settingsDialog.value,
          "onUpdate:modelValue": _cache[16] || (_cache[16] = ($event) => settingsDialog.value = $event),
          "max-width": "1024",
          scrollable: ""
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card, { class: "seed-dialog" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, { class: "seed-dialog__header" }, {
                  default: _withCtx(() => [
                    _createElementVNode("span", _hoisted_41, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-tune-variant",
                        size: "20",
                        color: "primary"
                      }),
                      _cache[53] || (_cache[53] = _createElementVNode("span", null, "保种管家配置", -1))
                    ]),
                    _createVNode(_component_v_btn, {
                      icon: "mdi-close",
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[14] || (_cache[14] = ($event) => settingsDialog.value = false)
                    })
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_text, { class: "pa-0" }, {
                  default: _withCtx(() => [
                    _createVNode(Config, {
                      "initial-config": config.value,
                      api: props.api,
                      embedded: true,
                      "downloader-names": downloaders.value.map((d) => d.name),
                      onSave: saveConfig,
                      onClose: _cache[15] || (_cache[15] = ($event) => settingsDialog.value = false)
                    }, null, 8, ["initial-config", "api", "downloader-names"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        _createVNode(_component_v_dialog, {
          modelValue: templatesDialog.value,
          "onUpdate:modelValue": _cache[19] || (_cache[19] = ($event) => templatesDialog.value = $event),
          "max-width": "760",
          scrollable: ""
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card, { class: "seed-dialog" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, { class: "seed-dialog__header" }, {
                  default: _withCtx(() => [
                    _createElementVNode("span", _hoisted_42, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-view-grid-plus-outline",
                        size: "20",
                        color: "primary"
                      }),
                      _cache[54] || (_cache[54] = _createElementVNode("span", null, "导入高频规则模板", -1))
                    ]),
                    _createVNode(_component_v_btn, {
                      icon: "mdi-close",
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[17] || (_cache[17] = ($event) => templatesDialog.value = false)
                    })
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_text, { class: "seed-dialog__body" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_alert, {
                      type: "info",
                      variant: "tonal",
                      density: "compact",
                      rounded: "lg",
                      class: "text-caption"
                    }, {
                      default: _withCtx(() => [..._cache[55] || (_cache[55] = [
                        _createTextVNode(" 已存在的同名模板不会重复导入；导入后建议先执行「干跑预览」确认命中范围。 ", -1)
                      ])]),
                      _: 1
                    }),
                    _createElementVNode("div", _hoisted_43, [
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(templates.value, (template) => {
                        return _openBlock(), _createElementBlock("div", {
                          key: template.id,
                          class: "seed-tpl-card"
                        }, [
                          _createElementVNode("div", _hoisted_44, [
                            _createVNode(_component_v_icon, {
                              size: "18",
                              color: "primary",
                              icon: templateIcon(template.id)
                            }, null, 8, ["icon"]),
                            _createElementVNode("strong", _hoisted_45, _toDisplayString(template.name), 1)
                          ]),
                          _createElementVNode("p", _hoisted_46, _toDisplayString(template.description), 1),
                          _createVNode(_component_v_btn, {
                            block: "",
                            size: "small",
                            color: "primary",
                            variant: "tonal",
                            rounded: "lg",
                            "prepend-icon": "mdi-import",
                            onClick: ($event) => importTemplate(template)
                          }, {
                            default: _withCtx(() => [..._cache[56] || (_cache[56] = [
                              _createTextVNode(" 导入此模板 ", -1)
                            ])]),
                            _: 1
                          }, 8, ["onClick"])
                        ]);
                      }), 128))
                    ])
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_actions, { class: "seed-dialog__footer" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_spacer),
                    _createVNode(_component_v_btn, {
                      color: "primary",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      onClick: _cache[18] || (_cache[18] = ($event) => templatesDialog.value = false)
                    }, {
                      default: _withCtx(() => [..._cache[57] || (_cache[57] = [
                        _createTextVNode("完成", -1)
                      ])]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        _createVNode(_component_v_dialog, {
          modelValue: runDialog.value,
          "onUpdate:modelValue": _cache[22] || (_cache[22] = ($event) => runDialog.value = $event),
          "max-width": "460"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card, { class: "seed-dialog" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, { class: "seed-dialog__header text-error" }, {
                  default: _withCtx(() => [
                    _createElementVNode("span", _hoisted_47, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-alert",
                        size: "20",
                        color: "error"
                      }),
                      _cache[58] || (_cache[58] = _createElementVNode("span", null, "确认立即执行真实清理？", -1))
                    ]),
                    _createVNode(_component_v_btn, {
                      icon: "mdi-close",
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[20] || (_cache[20] = ($event) => runDialog.value = false)
                    })
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_text, { class: "seed-dialog__body" }, {
                  default: _withCtx(() => [..._cache[59] || (_cache[59] = [
                    _createElementVNode("div", { class: "text-body-2 text-medium-emphasis" }, " 将按当前启用规则直接删除命中的下载器任务；开启「连同源文件删除」的规则所删数据不可恢复。建议执行前先通过「干跑预览」核对命中列表。 ", -1)
                  ])]),
                  _: 1
                }),
                _createVNode(_component_v_card_actions, { class: "seed-dialog__footer" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_spacer),
                    _createVNode(_component_v_btn, {
                      variant: "text",
                      rounded: "lg",
                      onClick: _cache[21] || (_cache[21] = ($event) => runDialog.value = false)
                    }, {
                      default: _withCtx(() => [..._cache[60] || (_cache[60] = [
                        _createTextVNode("取消", -1)
                      ])]),
                      _: 1
                    }),
                    _createVNode(_component_v_btn, {
                      color: "error",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      "prepend-icon": "mdi-trash-can-outline",
                      onClick: executeCleanup
                    }, {
                      default: _withCtx(() => [..._cache[61] || (_cache[61] = [
                        _createTextVNode(" 确认清理 ", -1)
                      ])]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        _createVNode(_component_v_dialog, {
          modelValue: clearHistoryDialog.value,
          "onUpdate:modelValue": _cache[25] || (_cache[25] = ($event) => clearHistoryDialog.value = $event),
          "max-width": "420"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card, { class: "seed-dialog" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, { class: "seed-dialog__header text-error" }, {
                  default: _withCtx(() => [
                    _createElementVNode("span", _hoisted_48, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-delete-sweep-outline",
                        size: "20",
                        color: "error"
                      }),
                      _cache[62] || (_cache[62] = _createElementVNode("span", null, "清空清理历史", -1))
                    ]),
                    _createVNode(_component_v_btn, {
                      icon: "mdi-close",
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[23] || (_cache[23] = ($event) => clearHistoryDialog.value = false)
                    })
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_text, { class: "seed-dialog__body" }, {
                  default: _withCtx(() => [..._cache[63] || (_cache[63] = [
                    _createElementVNode("div", { class: "text-body-2 text-medium-emphasis" }, "仅清空插件内的历史审计记录，不影响下载器任务或媒体库文件。", -1)
                  ])]),
                  _: 1
                }),
                _createVNode(_component_v_card_actions, { class: "seed-dialog__footer" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_spacer),
                    _createVNode(_component_v_btn, {
                      variant: "text",
                      rounded: "lg",
                      onClick: _cache[24] || (_cache[24] = ($event) => clearHistoryDialog.value = false)
                    }, {
                      default: _withCtx(() => [..._cache[64] || (_cache[64] = [
                        _createTextVNode("取消", -1)
                      ])]),
                      _: 1
                    }),
                    _createVNode(_component_v_btn, {
                      color: "error",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      onClick: clearHistory
                    }, {
                      default: _withCtx(() => [..._cache[65] || (_cache[65] = [
                        _createTextVNode("确认清空", -1)
                      ])]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        _createVNode(_component_v_dialog, {
          modelValue: regexDialog.value,
          "onUpdate:modelValue": _cache[30] || (_cache[30] = ($event) => regexDialog.value = $event),
          "max-width": "640",
          scrollable: ""
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card, { class: "seed-dialog" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_card_title, { class: "seed-dialog__header" }, {
                  default: _withCtx(() => [
                    _createElementVNode("span", _hoisted_49, [
                      _createVNode(_component_v_icon, {
                        icon: "mdi-text-search",
                        size: "20",
                        color: "primary"
                      }),
                      _cache[66] || (_cache[66] = _createElementVNode("span", null, "正则表达式实时测试", -1))
                    ]),
                    _createVNode(_component_v_btn, {
                      icon: "mdi-close",
                      variant: "text",
                      size: "small",
                      rounded: "lg",
                      onClick: _cache[26] || (_cache[26] = ($event) => regexDialog.value = false)
                    })
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_text, { class: "seed-dialog__body" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_alert, {
                      type: "info",
                      variant: "tonal",
                      density: "compact",
                      rounded: "lg",
                      class: "text-caption"
                    }, {
                      default: _withCtx(() => [..._cache[67] || (_cache[67] = [
                        _createTextVNode(" 后端使用 Python ", -1),
                        _createElementVNode("code", null, "re.IGNORECASE", -1),
                        _createTextVNode(" 引擎，与实际清理规则完全一致；输入即自动测试。 ", -1)
                      ])]),
                      _: 1
                    }),
                    _createVNode(_component_v_textarea, {
                      modelValue: regexForm.pattern,
                      "onUpdate:modelValue": _cache[27] || (_cache[27] = ($event) => regexForm.pattern = $event),
                      label: "正则表达式",
                      rows: "2",
                      "auto-grow": "",
                      density: "compact",
                      variant: "outlined",
                      "hide-details": "",
                      placeholder: "unregistered|not registered|不存在"
                    }, null, 8, ["modelValue"]),
                    _createVNode(_component_v_textarea, {
                      modelValue: regexForm.text,
                      "onUpdate:modelValue": _cache[28] || (_cache[28] = ($event) => regexForm.text = $event),
                      label: "待测试文本",
                      rows: "3",
                      "auto-grow": "",
                      density: "compact",
                      variant: "outlined",
                      "hide-details": "",
                      placeholder: "Tracker 返回：Unregistered torrent"
                    }, null, 8, ["modelValue"]),
                    regexTesting.value ? (_openBlock(), _createBlock(_component_v_progress_linear, {
                      key: 0,
                      indeterminate: "",
                      color: "primary",
                      rounded: ""
                    })) : _createCommentVNode("", true),
                    regexResult.value ? (_openBlock(), _createBlock(_component_v_alert, {
                      key: 1,
                      type: !regexResult.value.valid ? "error" : regexResult.value.matched ? "success" : "warning",
                      variant: "tonal",
                      density: "compact",
                      rounded: "lg",
                      class: "text-body-2"
                    }, {
                      default: _withCtx(() => [
                        !regexResult.value.valid ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                          _createTextVNode("非法正则：" + _toDisplayString(regexResult.value.error), 1)
                        ], 64)) : regexResult.value.matched ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                          _cache[68] || (_cache[68] = _createTextVNode(" 匹配成功：", -1)),
                          _createElementVNode("code", null, _toDisplayString(regexResult.value.match), 1),
                          regexResult.value.groups?.length ? (_openBlock(), _createElementBlock("div", _hoisted_50, " 捕获组：" + _toDisplayString(regexResult.value.groups.join("、")), 1)) : _createCommentVNode("", true)
                        ], 64)) : (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                          _createTextVNode("表达式合法，但未命中待测文本。")
                        ], 64))
                      ]),
                      _: 1
                    }, 8, ["type"])) : _createCommentVNode("", true)
                  ]),
                  _: 1
                }),
                _createVNode(_component_v_card_actions, { class: "seed-dialog__footer" }, {
                  default: _withCtx(() => [
                    _createVNode(_component_v_spacer),
                    _createVNode(_component_v_btn, {
                      variant: "text",
                      rounded: "lg",
                      onClick: _cache[29] || (_cache[29] = ($event) => regexDialog.value = false)
                    }, {
                      default: _withCtx(() => [..._cache[69] || (_cache[69] = [
                        _createTextVNode("关闭", -1)
                      ])]),
                      _: 1
                    }),
                    _createVNode(_component_v_btn, {
                      color: "primary",
                      variant: "flat",
                      rounded: "lg",
                      class: "px-5",
                      loading: regexTesting.value,
                      onClick: testRegex
                    }, {
                      default: _withCtx(() => [..._cache[70] || (_cache[70] = [
                        _createTextVNode(" 立即测试 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"]),
        _createVNode(_component_v_snackbar, {
          modelValue: snackbar.show,
          "onUpdate:modelValue": _cache[31] || (_cache[31] = ($event) => snackbar.show = $event),
          color: snackbar.color,
          timeout: "3000"
        }, {
          default: _withCtx(() => [
            _createTextVNode(_toDisplayString(snackbar.text), 1)
          ]),
          _: 1
        }, 8, ["modelValue", "color"])
      ]);
    };
  }
});

const AppPage = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-a0708df4"]]);


  return { default: AppPage };
  })();

  const __OriginalPage = __mod_AppPage.default;

  // ---- MoviePilot API shim: plugin/<id>/<route> -> /plugins/<cc-id>/api/<action> ----
  const __API = (() => {
    // MoviePilot-only host endpoints the original Config.vue probes for the downloader
    // name list. CineCircuit has no such route; short-circuit to an empty array so the
    // probe degrades silently (the parent AppPage already passes downloader names).
    const __HOST_ABSENT = new Set(["download/clients", "system/setting/downloaders", "system/setting/Downloaders"]);
    const build = (path, config) => {
      let raw = String(path == null ? "" : path).replace(/^\/+/, "");
      const m = raw.match(/^plugin\/[^/]+\/(.*)$/);
      const rest = (m ? m[1] : raw).replace(/^\/+/, "").replace(/\/+$/, "");
      const action = __CC_ROUTES[rest] || rest.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      let url = "/plugins/" + __CC_PLUGIN_ID + "/api/" + action;
      const params = config && config.params;
      if (params && typeof params === "object") {
        const parts = [];
        for (const key of Object.keys(params)) {
          const val = params[key];
          if (val === undefined || val === null) continue;
          parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(val)));
        }
        if (parts.length) url += "?" + parts.join("&");
      }
      return url;
    };
    const send = (path, method, config, body) => {
      let raw = String(path == null ? "" : path).replace(/^\/+/, "");
      const m = raw.match(/^plugin\/[^/]+\/(.*)$/);
      const rest = (m ? m[1] : raw).replace(/^\/+/, "").replace(/\/+$/, "");
      if (__HOST_ABSENT.has(rest.toLowerCase()) || __HOST_ABSENT.has(raw.toLowerCase())) {
        return Promise.resolve([]);
      }
      const opts = { method };
      if (body !== undefined) {
        opts.headers = { "Content-Type": "application/json" };
        opts.body = JSON.stringify(body);
      }
      return sdk.request(build(path, config), opts);
    };
    return {
      get: (path, config) => send(path, "GET", config, undefined),
      post: (path, body, config) => send(path, "POST", config, body === undefined ? {} : body),
      put: (path, body, config) => send(path, "PUT", config, body === undefined ? {} : body),
      delete: (path, config) => send(path, "DELETE", config, undefined),
    };
  })();

  // Neutralise CineCircuit's app-level Vuetify defaults. The original MoviePilot
  // components already declare their own `variant`/`density`/`rounded` explicitly
  // (Vuetify 3 style), so we must NOT override those. The only host pollution to strip
  // is the `.app-field` class injected via defaults (it restyles every text/select
  // control) and the inset switch / squared chip defaults.
  const __MP_DEFAULTS = {
    VSwitch: { inset: false },
    VChip: { rounded: "lg" },
    VTextField: { class: "", variant: "outlined", density: "compact", hideDetails: "auto" },
    VTextarea: { class: "", variant: "outlined", density: "compact", hideDetails: "auto" },
    VSelect: { class: "", variant: "outlined", density: "compact", hideDetails: "auto" },
    VAutocomplete: { class: "", variant: "outlined", density: "compact", hideDetails: "auto" },
    VCombobox: { class: "", variant: "outlined", density: "compact", hideDetails: "auto" },
  };

  const __HostPage = RT.defineComponent({
    name: "MpDistHostPage",
    setup() {
      return () => {
        const page = RT.h(__OriginalPage, { api: __API, pluginId: "SeedCleaner", navKey: "main" });
        const DP = __resolveOrig("VDefaultsProvider");
        if (!DP || typeof DP === "string") return page;
        return RT.h(DP, { defaults: __MP_DEFAULTS }, { default: () => page });
      };
    },
  });

  // ---- 数据统计面板（plugin.statistics contribution）----
  // 点插件卡片直接展示「运行概览」：下载器实时概况 + 最近清理历史。
  // 复用 seedcleaner 后端 /overview 与 /history 接口，用 CC 宿主 ui 组件渲染，
  // 外层 ui.Dialog + context.close() 与 meow-notify 的 statistics 面板保持一致。
  const __SDK_VUE = sdk.vue || {};
  const __SDK_UI = sdk.ui || {};
  const __ui = __SDK_UI.components || {};
  const __tokens = __SDK_UI.tokens || {};
  const __h = __SDK_VUE.h || h;
  const __defineComponent = __SDK_VUE.defineComponent;
  const __ref = __SDK_VUE.ref;
  const __onMounted = __SDK_VUE.onMounted;
  const __onUnmounted = __SDK_VUE.onUnmounted;

  function __useMobile(breakpoint) {
    const query = "(max-width: " + (breakpoint || 640) + "px)";
    const mq = typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
    const mobile = __ref(mq ? mq.matches : false);
    if (mq) {
      const onChange = (ev) => { mobile.value = !!ev.matches; };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
      if (typeof __onUnmounted === "function") {
        __onUnmounted(() => {
          if (mq.removeEventListener) mq.removeEventListener("change", onChange);
          else if (mq.removeListener) mq.removeListener(onChange);
        });
      }
    }
    return mobile;
  }

  function __fmtSpeed(bps) {
    const n = Number(bps || 0);
    if (!n) return "0 B/s";
    if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB/s";
    if (n >= 1048576) return (n / 1048576).toFixed(2) + " MB/s";
    if (n >= 1024) return (n / 1024).toFixed(2) + " KB/s";
    return n.toFixed(0) + " B/s";
  }

  function __fmtTime(raw) {
    const s = String(raw == null ? "" : raw);
    if (s.length > 16) return s.slice(0, 16);
    return s || "-";
  }

  const __StatisticsPanel = __defineComponent({
    name: "SeedCleanerStatistics",
    props: { context: { type: Object, required: true } },
    setup(props) {
      const snapshot = __ref(null);
      const history = __ref([]);
      const loading = __ref(false);
      const error = __ref("");
      let timer = null;
      let disposed = false;

      const load = async () => {
        try {
          const ov = await __API.get("plugin/SeedCleaner/overview");
          if (disposed) return;
          if (ov && ov.success && ov.data) {
            snapshot.value = ov.data;
            error.value = "";
          } else if (ov && ov.success === false) {
            error.value = ov.message || "加载运行概览失败";
          }
        } catch (err) {
          if (!disposed) error.value = (err && err.message) || String(err);
        }
        try {
          const hs = await __API.get("plugin/SeedCleaner/history");
          if (disposed) return;
          if (hs && hs.success) {
            history.value = Array.isArray(hs.data) ? hs.data.slice(0, 20) : [];
          }
        } catch (err) { /* history 失败不阻塞 */ }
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
        }, 30000);
      };
      const stop = () => {
        disposed = true;
        if (timer) clearInterval(timer);
        timer = null;
      };

      __onMounted(start);
      __onUnmounted(stop);

      const metricCard = (label, value, sub, tone) => __h("div", {
        style: {
          minWidth: 0, padding: "14px 16px", borderRadius: "12px",
          border: "1px solid " + __tokens.border, background: __tokens.surface,
        },
      }, [
        __h("div", { style: { fontSize: "11px", color: __tokens.mutedText, fontWeight: 400 } }, label),
        __h("div", {
          style: {
            marginTop: "6px", fontSize: "22px", fontWeight: 600, lineHeight: 1.15,
            color: tone || __tokens.text, fontVariantNumeric: "tabular-nums",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          },
        }, value),
        sub ? __h("div", { style: { marginTop: "3px", fontSize: "11px", color: __tokens.mutedText } }, sub) : null,
      ]);

      return () => {
        const close = () => props.context.close();
        const snap = snapshot.value;
        const downloaders = (snap && snap.downloaders) || [];
        const errs = (snap && snap.errors) || [];

        const header = __h("header", {
          style: {
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: "12px", minHeight: "64px", padding: "16px 20px",
            borderBottom: "1px solid " + __tokens.border, boxSizing: "border-box",
          },
        }, [
          __h("div", { style: { minWidth: 0 } }, [
            __h("h2", { style: { margin: 0, fontSize: "16px", fontWeight: 600, lineHeight: 1.2, color: __tokens.text } },
              "保种管家 · 运行概览"),
            __h("div", { style: { marginTop: "4px", fontSize: "12px", color: __tokens.mutedText } },
              error.value ? ("加载失败：" + error.value) : (snap ? "下载器 " + downloaders.length + " 个 · 实时读取" : "加载中…")),
          ]),
          __h("div", { style: { display: "flex", alignItems: "center", gap: "4px", flex: "0 0 auto" } }, [
            __h(__ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: loading.value, "aria-label": "刷新", onClick: () => refresh() }),
            __h(__ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
          ]),
        ]);

        // 顶部汇总卡片
        const totalTorrents = downloaders.reduce((a, d) => a + (Number(d.torrent_count) || 0), 0);
        const totalSeeding = downloaders.reduce((a, d) => a + (Number(d.seeding_count) || 0), 0);
        const totalSize = downloaders.reduce((a, d) => a + (Number(d.total_size_gb) || 0), 0);
        const lowCount = downloaders.filter((d) => d.low_space).length;

        const summary = __h("div", {
          style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "12px" },
        }, [
          metricCard("做种任务", String(totalTorrents)),
          metricCard("做种中", String(totalSeeding)),
          metricCard("总体积", totalSize.toFixed(2) + " GB"),
          metricCard("低水位下载器", String(lowCount), null, lowCount > 0 ? __tokens.error : __tokens.text),
        ]);

        // 下载器卡片列表
        const dlCards = downloaders.length
          ? downloaders.map((item) => __h("article", {
              key: item.name,
              style: {
                display: "flex", flexDirection: "column", gap: "10px", padding: "13px 14px",
                borderRadius: "12px", border: "1px solid " + __tokens.border, background: __tokens.surface,
              },
            }, [
              __h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" } }, [
                __h("div", { style: { display: "flex", alignItems: "center", gap: "8px", minWidth: 0 } }, [
                  __h("span", { style: { fontSize: "14px", fontWeight: 600, color: __tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, item.name),
                  __h(__ui.Chip, { size: "small", variant: "tonal", color: item.type === "qbittorrent" ? "primary" : "warning" },
                    { default: () => (item.type === "qbittorrent" ? "qB" : "TR") }),
                ]),
                __h(__ui.Chip, { size: "small", variant: "tonal", color: item.low_space ? "error" : "success" },
                  { default: () => (item.low_space ? "低水位" : "空间正常") }),
              ]),
              __h("div", { style: { display: "flex", flexWrap: "wrap", gap: "14px", fontSize: "12px", color: __tokens.mutedText } }, [
                __h("span", null, "任务 " + __h("b", { style: { color: __tokens.text } }, String(item.torrent_count))),
                __h("span", null, "做种 " + __h("b", { style: { color: __tokens.text } }, String(item.seeding_count))),
                __h("span", null, "体积 " + __h("b", { style: { color: __tokens.text } }, (Number(item.total_size_gb) || 0).toFixed(2) + " GB")),
                __h("span", null, "剩余 " + __h("b", { style: { color: item.low_space ? __tokens.error : __tokens.text } },
                  (item.free_space_gb == null ? "不可用" : item.free_space_gb + " GB"))),
                __h("span", null, "↓ " + __fmtSpeed(item.download_speed) + " ↑ " + __fmtSpeed(item.upload_speed)),
              ]),
            ]))
          : __h("div", { style: { padding: "28px 0", textAlign: "center", fontSize: "13px", color: __tokens.mutedText } },
              "未发现可用下载器（请先在系统设置中启用 qBittorrent / Transmission 实例）");

        // 清理历史
        const histBlock = __h("div", { style: { display: "grid", gap: "8px" } }, [
          __h("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px" } }, [
            __h("h3", { style: { margin: 0, fontSize: "14px", fontWeight: 600, color: __tokens.text } }, "最近清理历史"),
            __h("span", { style: { fontSize: "12px", color: __tokens.mutedText } }, "共 " + history.value.length + " 条"),
          ]),
          history.value.length
            ? history.value.map((item, index) => __h("div", {
                key: String(index),
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: "12px", padding: "10px 12px", borderRadius: "10px",
                  border: "1px solid " + __tokens.border, background: __tokens.surface,
                },
              }, [
                __h("div", { style: { minWidth: 0, display: "grid", gap: "2px" } }, [
                  __h("div", { style: { fontSize: "13px", color: __tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                    String(item.name || "未知种子")),
                  __h("div", { style: { fontSize: "11px", color: __tokens.mutedText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                    __fmtTime(item.time) + " · " + String(item.downloader || "-") + " · " +
                    (Number(item.size_gb) || 0).toFixed(2) + " GB · " + String(item.rule_name || "-")),
                ]),
                __h(__ui.Chip, { size: "small", variant: "tonal", color: item.status === "success" ? "success" : "error" },
                  { default: () => (item.status === "success" ? "成功" : "失败") }),
              ]))
            : __h("div", { style: { padding: "22px 0", textAlign: "center", fontSize: "13px", color: __tokens.mutedText } }, "暂无清理历史记录"),
        ]);

        // 错误提示
        const errBlock = errs.length
          ? __h("div", { style: { display: "grid", gap: "6px" } }, errs.map((e) =>
              __h(__ui.Alert, { key: e, type: "error", variant: "tonal", density: "compact", style: { margin: 0 } },
                { default: () => String(e) })))
          : null;

        return __h(__ui.Dialog, {
          "model-value": true,
          "max-width": 960,
          width: "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => __h(__ui.Card, {
            style: {
              display: "flex", flexDirection: "column", maxHeight: "84dvh", overflow: "hidden",
              border: "1px solid " + __tokens.border, borderRadius: "16px",
              background: __tokens.surface, color: __tokens.text, padding: 0,
            },
          }, {
            default: () => [
              header,
              __h("main", {
                style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "20px", display: "grid", gap: "16px", alignContent: "start" },
              }, [
                errBlock,
                summary,
                dlCards,
                histBlock,
              ]),
            ],
          }),
        });
      };
    },
  });

  // 数据统计弹窗：点插件卡片「查看数据统计」时展示完整插件页面（原左侧导航页内容）。
  // 宿主用 plugin.statistics slot 提供 context.close()，用 ui.Dialog 承载完整页面。
  const __FullPageStatistics = __defineComponent({
    name: "SeedCleanerFullStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const mobile = __useMobile(640);
      const close = () => {
        if (props.context && typeof props.context.close === "function") props.context.close();
      };
      return () => {
        const isMobile = mobile.value;
        return __h(__ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1440,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          scrollable: true,
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => __h(__ui.Card, {
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : undefined,
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              overflow: "hidden",
              border: "1px solid " + __tokens.border, borderRadius: isMobile ? "14px" : "16px",
              background: __tokens.surface, color: __tokens.text, padding: 0,
            },
          }, {
            default: () => [
              __h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: isMobile ? "8px" : "12px", minHeight: isMobile ? "auto" : "56px",
                  padding: isMobile ? "10px 12px" : "12px 20px",
                  borderBottom: "1px solid " + __tokens.border, boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                __h("div", { style: { minWidth: 0 } }, [
                  __h("h2", { style: { margin: 0, fontSize: isMobile ? "15px" : "16px", fontWeight: 600, lineHeight: 1.2, color: __tokens.text } }, "保种删种管家"),
                  __h("div", { style: { marginTop: "3px", fontSize: isMobile ? "11px" : "12px", color: __tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "多维条件与正则清理规则、模拟干跑、磁盘低水位应急保盘"),
                ]),
                __h(__ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
              ]),
              __h("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: isMobile ? "8px 10px 10px" : "16px 20px 20px" } }, [__h(__HostPage, {})]),
            ],
          }),
        });
      };
    },
  });

  __ensureStyle();

  sdk.registerContribution({
    pluginId: __CC_PLUGIN_ID,
    slot: "plugin.statistics",
    key: "seedcleaner-statistics",
    order: __CC_META.order,
    component: __FullPageStatistics,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "seedcleaner", prefix: "sdc", name: "SdcDashboardWidget", order: 32,
  title: "保种管家", icon: "mdi-package-variant-closed-check",
  subtitle: () => "下载器保种概览",
  fetch: () => sdk.request("/plugins/seedcleaner/api/overview"),
  chips: (d) => [{ text: (d.errors && d.errors.length) ? "异常 " + d.errors.length : "正常", tone: (d.errors && d.errors.length) ? "warning" : "success" }],
  metrics: (d) => {
    const ds = Array.isArray(d.downloaders) ? d.downloaders : [];
    const seeding = ds.reduce((a, x) => a + (x.seeding_count || 0), 0);
    const size = ds.reduce((a, x) => a + (Number(x.total_size_gb) || 0), 0);
    return [
      { label: "下载器", value: ds.length },
      { label: "保种任务", value: seeding, tone: "success" },
      { label: "种子总数", value: ds.reduce((a, x) => a + (x.torrent_count || 0), 0) },
      { label: "占用空间", value: size.toFixed(1) + " GB" },
    ];
  },
  rows: (d) => (Array.isArray(d.downloaders) ? d.downloaders : []).slice(0, 6).map((x) => ({
    primary: x.name || "-", secondary: x.type || "",
    value: (x.seeding_count || 0) + " / " + (x.torrent_count || 0),
    tone: x.low_space ? "warning" : "success",
  })),
  empty: "暂无下载器快照",
  footer: (d) => "空间异常 " + ((d.errors && d.errors.length) || 0) + " 条",
});
  const __dwOn = __dwConfigGate(sdk, "seedcleaner");
  sdk.registerContribution({
    pluginId: "seedcleaner",
    slot: "dashboard.widget",
    key: "seedcleaner-dashboard",
    order: 32,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
