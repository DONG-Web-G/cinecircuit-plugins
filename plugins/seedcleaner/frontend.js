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

// === CineCircuit dashboard widget v2 runtime ===
const __DW2_GRID_CSS = `
[data-dashboard-tile="extensions"] .dashboard-tile-content{container-type:size}
[data-extension-slot="dashboard.widget"]{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-auto-rows:minmax(250px,1fr);gap:12px!important;align-items:stretch!important;justify-content:stretch!important;width:100%!important;height:100%;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;padding:0;scrollbar-width:thin;scrollbar-color:rgba(var(--v-theme-on-surface),.2) transparent}
[data-extension-slot="dashboard.widget"]>.dw2-root{min-width:0;min-height:250px;width:100%;height:100%;box-sizing:border-box}
@container (max-width: 560px){[data-extension-slot="dashboard.widget"]{grid-template-columns:minmax(0,1fr)!important}}
@container (min-width: 561px) and (max-width: 940px){[data-extension-slot="dashboard.widget"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
`;
const __DW2_CSS = `
.__P__-card,.__P__-card *{box-sizing:border-box}
.__P__-card{--dw2-accent:__ACCENT__;--dw2-line:rgba(var(--v-theme-on-surface),.10);--dw2-hair:rgba(var(--v-theme-on-surface),.065);position:relative;height:100%;min-height:250px;display:flex;flex-direction:column;min-width:0;border-radius:14px;border:1px solid var(--dw2-line);background:rgb(var(--v-theme-surface));color:rgb(var(--v-theme-on-surface));box-shadow:none;overflow:hidden;transition:box-shadow .18s ease,border-color .18s ease;font-variant-numeric:tabular-nums;container-type:size;font-family:inherit}
.__P__-card:hover{box-shadow:0 8px 22px rgba(var(--v-theme-on-surface),.09);border-color:rgba(var(--v-theme-on-surface),.16)}
.__P__-head{display:flex;align-items:center;gap:9px;padding:13px 15px 8px;flex:0 0 auto;min-width:0}
.__P__-ico{width:28px;height:28px;border-radius:8px;flex:0 0 28px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--dw2-accent),.10);color:rgb(var(--dw2-accent))}
.__P__-titles{min-width:0;flex:1 1 auto}
.__P__-name{font-size:13px;font-weight:700;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.1px}
.__P__-sub{font-size:10.5px;line-height:1.35;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.__P__-chip{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:600;line-height:1.4;white-space:nowrap;flex:0 0 auto;color:rgba(var(--v-theme-on-surface),.55)}
.__P__-chip::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor}
.__P__-chip--success{color:rgb(var(--v-theme-success))}
.__P__-chip--warning{color:rgb(var(--v-theme-warning))}
.__P__-chip--error{color:rgb(var(--v-theme-error))}
.__P__-chip--primary{color:rgb(var(--dw2-accent))}
.__P__-actions{position:absolute;top:8px;right:9px;display:flex;align-items:center;gap:1px;padding:2px;border-radius:9px;background:rgb(var(--v-theme-surface));box-shadow:0 2px 8px rgba(var(--v-theme-on-surface),.10);opacity:0;pointer-events:none;transition:opacity .15s ease;z-index:3}
.__P__-card:hover .__P__-actions,.__P__-card:focus-within .__P__-actions{opacity:1;pointer-events:auto}
@media (hover:none){.__P__-actions{position:static;box-shadow:none;padding:0;opacity:1;pointer-events:auto}}
.__P__-btn{width:24px;height:24px;border-radius:7px;border:0;background:transparent;color:rgba(var(--v-theme-on-surface),.48);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;padding:0;transition:background .14s ease,color .14s ease}
.__P__-btn:hover{background:rgba(var(--v-theme-on-surface),.06);color:rgb(var(--v-theme-primary))}
.__P__-spin svg{animation:__P__-spin 1s linear infinite}
@keyframes __P__-spin{to{transform:rotate(360deg)}}
.__P__-hero{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:2px 15px 10px;flex:0 0 auto;min-width:0}
.__P__-hmain{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.__P__-hlab{font-size:10.5px;font-weight:500;line-height:1.35;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.__P__-hrow{display:flex;align-items:baseline;gap:6px;min-width:0}
.__P__-hval{font-size:26px;font-weight:700;line-height:1.15;letter-spacing:-.5px;color:rgb(var(--dw2-accent));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 0 auto;max-width:100%}
.__P__-hhint{font-size:10.5px;line-height:1.3;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0}
.__P__-hside{flex:0 0 auto;max-width:56%;display:flex;flex-direction:column;gap:1px;padding-left:12px;border-left:1px solid var(--dw2-hair);margin-bottom:2px}
.__P__-hsrow{display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;line-height:1.45}
.__P__-hslab{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.__P__-hsval{flex:0 0 auto;font-size:11.5px;font-weight:600;color:rgb(var(--v-theme-on-surface));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:64%;font-variant-numeric:tabular-nums}
.__P__-text--success{color:rgb(var(--v-theme-success))}
.__P__-text--warning{color:rgb(var(--v-theme-warning))}
.__P__-text--error{color:rgb(var(--v-theme-error))}
.__P__-text--primary{color:rgb(var(--dw2-accent))}
.__P__-text--muted{color:rgba(var(--v-theme-on-surface),.5)}
.__P__-text--default{color:rgb(var(--v-theme-on-surface))}
.__P__-secbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 15px;padding:8px 0 5px;border-top:1px solid var(--dw2-hair);font-size:10.5px;font-weight:600;line-height:1.35;color:rgba(var(--v-theme-on-surface),.52);flex:0 0 auto}
.__P__-secline{display:none}
.__P__-seccount{font-size:10.5px;font-weight:600;color:rgb(var(--dw2-accent));font-variant-numeric:tabular-nums}
.__P__-shell{position:relative;flex:1 1 0;min-height:0;margin:0 8px;overflow:hidden}
.__P__-rows{height:100%;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 3px;outline:none;display:flex;flex-direction:column}
.__P__-rows::-webkit-scrollbar{width:0;height:0;display:none}
.__P__-rows--more{mask-image:linear-gradient(to bottom,#000 calc(100% - 16px),transparent 100%);-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 16px),transparent 100%)}
.__P__-row{flex:1 0 auto;display:flex;align-items:center;gap:8px;min-width:0;min-height:36px;padding:5px 7px;background:transparent;border:0;border-bottom:1px solid var(--dw2-hair)}
.__P__-row:last-child{border-bottom:0}
.__P__-dot{width:6px;height:6px;border-radius:50%;flex:0 0 6px;background:rgb(var(--dw2-accent))}
.__P__-dot--success{background:rgb(var(--v-theme-success))}
.__P__-dot--warning{background:rgb(var(--v-theme-warning))}
.__P__-dot--error{background:rgb(var(--v-theme-error))}
.__P__-dot--muted{background:rgba(var(--v-theme-on-surface),.26)}
.__P__-rm{flex:1 1 auto;min-width:0}
.__P__-rp{font-size:11.5px;font-weight:500;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:rgb(var(--v-theme-on-surface))}
.__P__-rs{font-size:10px;line-height:1.35;color:rgba(var(--v-theme-on-surface),.46);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.__P__-rv{flex:0 0 auto;max-width:42%;font-size:11.5px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:rgba(var(--v-theme-on-surface),.62);font-variant-numeric:tabular-nums}
.__P__-rv--success{color:rgb(var(--v-theme-success))}
.__P__-rv--warning{color:rgb(var(--v-theme-warning))}
.__P__-rv--error{color:rgb(var(--v-theme-error))}
.__P__-rv--primary{color:rgb(var(--dw2-accent))}
.__P__-track{position:absolute;top:2px;right:0;bottom:2px;width:4px;border-radius:999px;background:transparent;pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .2s ease,visibility 0s linear .2s}
.__P__-shell--active .__P__-track{opacity:1;visibility:visible;transition:opacity .1s ease}
.__P__-thumb{position:absolute;left:0;width:4px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.25);pointer-events:auto;cursor:grab;min-height:18px}
.__P__-empty{height:100%;min-height:56px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:6px;text-align:center;font-size:11px;color:rgba(var(--v-theme-on-surface),.45);padding:8px 12px}
.__P__-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 15px;padding:8px 0 11px;border-top:1px solid var(--dw2-hair);font-size:10.5px;line-height:1.35;color:rgba(var(--v-theme-on-surface),.45);flex:0 0 auto;min-width:0}
.__P__-footl{min-width:0;flex:1 1 auto;display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden}
.__P__-footr{flex:0 0 auto;color:rgb(var(--v-theme-primary));font-weight:600;font-size:10.5px;text-decoration:none;display:inline-flex;align-items:center;gap:1px;cursor:pointer}
.__P__-footr:hover{opacity:.8}
.__P__-chart{display:flex;flex-direction:column;gap:5px;margin:0 15px;padding:9px 0 9px;border-top:1px solid var(--dw2-hair);flex:0 0 auto;min-width:0;min-height:0}
.__P__-chead{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.__P__-ctitle{font-size:10.5px;font-weight:500;line-height:1.3;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.__P__-cval{flex:0 0 auto;font-size:10.5px;font-weight:600;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.__P__-bars{display:flex;align-items:stretch;gap:6px;height:58px;min-height:0;flex:1 1 auto}
.__P__-bcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;gap:2px}
.__P__-btrack{flex:1 1 auto;min-height:0;display:flex;align-items:flex-end;justify-content:center}
.__P__-bar{width:100%;max-width:24px;min-height:3px;border-radius:4px 4px 2px 2px;background:rgb(var(--dw2-accent));transition:height .25s ease}
.__P__-bar--success{background:rgb(var(--v-theme-success))}
.__P__-bar--warning{background:rgb(var(--v-theme-warning))}
.__P__-bar--error{background:rgb(var(--v-theme-error))}
.__P__-bar--muted{background:rgba(var(--v-theme-on-surface),.20)}
.__P__-bar--zero{height:3px!important;background:rgba(var(--v-theme-on-surface),.12)}
.__P__-bval{font-size:9.5px;line-height:1.2;text-align:center;color:rgba(var(--v-theme-on-surface),.64);font-weight:600;white-space:nowrap;overflow:hidden;font-variant-numeric:tabular-nums}
.__P__-bval--zero{color:transparent}
.__P__-blab{font-size:9px;line-height:1.2;text-align:center;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.__P__-hbars{display:flex;flex-direction:column;gap:5px;flex:1 1 auto;min-height:0;justify-content:center}
.__P__-hbrow{display:flex;align-items:center;gap:8px;min-width:0}
.__P__-hblab{flex:0 0 64px;max-width:64px;font-size:10px;line-height:1.3;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.__P__-hbtrack{flex:1 1 auto;min-width:24px;height:6px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.07);overflow:hidden}
.__P__-hbfill{height:100%;border-radius:999px;background:rgb(var(--dw2-accent));min-width:4px}
.__P__-hbfill--success{background:rgb(var(--v-theme-success))}
.__P__-hbfill--warning{background:rgb(var(--v-theme-warning))}
.__P__-hbfill--error{background:rgb(var(--v-theme-error))}
.__P__-hbfill--muted{background:rgba(var(--v-theme-on-surface),.20)}
.__P__-hbfill--zero{width:0!important;min-width:0}
.__P__-hbval{flex:0 0 auto;font-size:10px;font-weight:600;line-height:1.3;color:rgba(var(--v-theme-on-surface),.72);white-space:nowrap;font-variant-numeric:tabular-nums;min-width:28px;text-align:right}
.__P__-donut{display:flex;align-items:center;gap:12px;flex:1 1 auto;min-height:0}
.__P__-dring{position:relative;flex:0 0 66px;width:66px;height:66px}
.__P__-dring svg{display:block;width:66px;height:66px;transform:rotate(-90deg)}
.__P__-dcenter{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;text-align:center;pointer-events:none}
.__P__-dcval{font-size:14px;font-weight:700;line-height:1.15;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;white-space:nowrap}
.__P__-dclab{font-size:8px;line-height:1.2;color:rgba(var(--v-theme-on-surface),.48);white-space:nowrap}
.__P__-dlegend{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}
.__P__-dlrow{display:flex;align-items:center;gap:6px;font-size:10px;line-height:1.35;min-width:0}
.__P__-dldot{width:6px;height:6px;border-radius:50%;flex:0 0 6px;background:rgb(var(--dw2-accent))}
.__P__-dldot--success{background:rgb(var(--v-theme-success))}
.__P__-dldot--warning{background:rgb(var(--v-theme-warning))}
.__P__-dldot--error{background:rgb(var(--v-theme-error))}
.__P__-dldot--muted{background:rgba(var(--v-theme-on-surface),.24)}
.__P__-dllab{flex:1 1 auto;min-width:0;color:rgba(var(--v-theme-on-surface),.58);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.__P__-dlval{flex:0 0 auto;font-weight:600;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
@container (max-width:280px){.__P__-hval{font-size:21px}.__P__-hside{max-width:52%;padding-left:8px;gap:0}.__P__-hsval{max-width:58%}.__P__-chip{display:none}.__P__-hhint{display:none}.__P__-hval{max-width:100%}}
@container (max-height:305px){.__P__-head{padding:11px 13px 5px;gap:8px}.__P__-ico{width:26px;height:26px;flex-basis:26px;border-radius:7px}.__P__-name{font-size:12.5px}.__P__-sub{font-size:10px}.__P__-hero{padding:1px 13px 8px;gap:10px}.__P__-hval{font-size:23px}.__P__-hlab{font-size:10px}.__P__-hside{padding-left:10px;gap:0}.__P__-hslab{font-size:10px}.__P__-hsval{font-size:11px}.__P__-secbar{margin:0 13px;padding:6px 0 4px;font-size:10px}.__P__-seccount{font-size:10px}.__P__-shell{margin:0 6px}.__P__-row{min-height:30px;padding:4px 6px;gap:7px}.__P__-rp{font-size:11px}.__P__-rs{font-size:9.5px}.__P__-rv{font-size:11px}.__P__-foot{margin:0 13px;padding:6px 0 9px;font-size:10px}.__P__-chart{margin:0 13px;padding:7px 0 8px}.__P__-card.__P__-haschart .__P__-secbar,.__P__-card.__P__-haschart .__P__-shell{display:none}.__P__-card.__P__-haschart .__P__-chart{flex:1 1 auto;justify-content:center}.__P__-card.__P__-haschart .__P__-bars{height:auto;min-height:34px}.__P__-card.__P__-haschart .__P__-dring{flex-basis:58px;width:58px;height:58px}.__P__-card.__P__-haschart .__P__-dring svg{width:58px;height:58px}.__P__-card.__P__-haschart .__P__-hblab{flex-basis:58px;max-width:58px}}

:root[data-theme=glass] .__P__-card{background:var(--app-surface,rgb(22 23 25 / var(--app-glass-opacity,.68)));border-color:var(--app-border,rgb(112 114 118 / .58));color:var(--app-text,#e7edf6);-webkit-backdrop-filter:blur(var(--app-glass-blur,18px)) saturate(100%);backdrop-filter:blur(var(--app-glass-blur,18px)) saturate(100%)}
:root[data-theme=glass] .__P__-card:hover{box-shadow:0 8px 22px rgba(0,0,0,.32);border-color:rgba(255,255,255,.20)}
:root[data-theme=glass] .__P__-actions{background:var(--app-overlay-surface,rgb(29 30 32 / .9));box-shadow:0 2px 8px rgba(0,0,0,.35)}
:root[data-theme=glass] .__P__-footr{color:rgb(var(--v-theme-primary))}
`;

function __dw2ScopeCss(css) {
  const out = [];
  let i = 0;
  const scoped = (sel) => sel.split(",").map((s) => {
    const t = s.trim();
    if (!t) return t;
    if (/^(\.dw2-root|\[data-dashboard-tile|:root\[)/.test(t) || t.startsWith("@")) return t;
    return ".dw2-root " + t;
  }).join(",");
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) { out.push(css.slice(i)); break; }
    const head = css.slice(i, open).trim();
    let depth = 1, j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
      j++;
    }
    const body = css.slice(open + 1, j - 1);
    if (head.startsWith("@keyframes")) {
      out.push(head + "{" + body + "}");
    } else if (head.startsWith("@media") || head.startsWith("@container") || head.startsWith("@supports")) {
      out.push(head + "{" + __dw2ScopeCss(body) + "}");
    } else {
      out.push(scoped(head) + "{" + body + "}");
    }
    i = j;
  }
  return out.join("");
}
function __dw2EnsureStyle(prefix, accent) {
  if (typeof document === "undefined") return;
  if (!document.getElementById("cc-dw2-grid-style")) {
    const g = document.createElement("style");
    g.id = "cc-dw2-grid-style";
    g.textContent = __DW2_GRID_CSS;
    document.head.appendChild(g);
  }
  const id = "cc-dw2-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = __dw2ScopeCss(String(__DW2_CSS).split("__P__").join(prefix).split("__ACCENT__").join(accent || "59,130,246"));
  document.head.appendChild(el);
}
const __dw2State = { items: [], ts: 0, inflight: null, subs: new Set(), bound: false };
function __dw2Refresh(sdk, force) {
  const now = Date.now();
  if (!force && __dw2State.items.length && now - __dw2State.ts < 5000) return Promise.resolve(__dw2State.items);
  if (__dw2State.inflight) return __dw2State.inflight;
  __dw2State.inflight = Promise.resolve(sdk.request("/plugins/"))
    .then((res) => {
      const items = (res && res.items) || [];
      __dw2State.items = Array.isArray(items) ? items : [];
      __dw2State.ts = Date.now();
      __dw2State.subs.forEach((fn) => { try { fn(__dw2State.items); } catch (_) {} });
      return __dw2State.items;
    })
    .catch(() => __dw2State.items)
    .finally(() => { __dw2State.inflight = null; });
  return __dw2State.inflight;
}
function __dw2BindGlobal(sdk) {
  if (__dw2State.bound || typeof window === "undefined") return;
  __dw2State.bound = true;
  // 不设常驻轮询定时器：只在页面切换（进入插件页/仪表盘）、插件列表被其他操作更新时刷新。
  // 之前 12 秒 setInterval + focus/visibility 反复拉 /plugins/，手机停在设置页时会持续触发请求。
  window.addEventListener("hashchange", () => { __dw2Refresh(sdk, true); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) __dw2Refresh(sdk, true); });
}
function __dw2Gate(sdk, pluginId) {
  const on = sdk.vue.ref(false);
  const apply = (items) => {
    const mine = (items || []).find((x) => x && x.id === pluginId);
    on.value = !!(mine && mine.config && mine.config.dashboard_widget === true);
  };
  apply(__dw2State.items);
  __dw2State.subs.add(apply);
  __dw2BindGlobal(sdk);
  __dw2Refresh(sdk, false);
  return on;
}
function __dw2Clean(v) {
  if (v == null) return "";
  const s = String(v);
  if (!s || s.includes("undefined") || s === "NaN" || s.includes("NaN%")) return "";
  return s;
}
function __dw2Time(run) {
  if (!run || typeof run !== "object") return "";
  const r = run.result || {};
  let s = r.finished_at || r.last_run_at || run.finished_at || run.started_at || "";
  if (!s) return "";
  s = String(s).trim();
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(s) && !/Z$|[+-]\d{2}:?\d{2}$/.test(s) && s.includes("T")) {
    s = s.replace("T", " ").slice(5, 16);
    return s;
  }
  if (/^\d{4}-\d{2}-\d{2} /.test(s)) return s.slice(5, 16);
  const d = new Date(/Z$|[+-]\d{2}:?\d{2}$/.test(s) ? s : s + "Z");
  if (isNaN(d.getTime())) return s.slice(0, 16);
  const p = (n) => String(n).padStart(2, "0");
  return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function __dw2Trigger(run) {
  const t = run && run.trigger;
  return t === "scheduled" ? "定时" : t === "manual" ? "手动" : t === "event" ? "事件" : (t || "");
}
const __DW2_ICONS = {"mdi-access-point-network":"M4.93,3.93C3.12,5.74 2,8.24 2,11C2,13.76 3.12,16.26 4.93,18.07L6.34,16.66C4.89,15.22 4,13.22 4,11C4,8.79 4.89,6.78 6.34,5.34L4.93,3.93M19.07,3.93L17.66,5.34C19.11,6.78 20,8.79 20,11C20,13.22 19.11,15.22 17.66,16.66L19.07,18.07C20.88,16.26 22,13.76 22,11C22,8.24 20.88,5.74 19.07,3.93M7.76,6.76C6.67,7.85 6,9.35 6,11C6,12.65 6.67,14.15 7.76,15.24L9.17,13.83C8.45,13.11 8,12.11 8,11C8,9.89 8.45,8.89 9.17,8.17L7.76,6.76M16.24,6.76L14.83,8.17C15.55,8.89 16,9.89 16,11C16,12.11 15.55,13.11 14.83,13.83L16.24,15.24C17.33,14.15 18,12.65 18,11C18,9.35 17.33,7.85 16.24,6.76M12,9A2,2 0 0,0 10,11A2,2 0 0,0 12,13A2,2 0 0,0 14,11A2,2 0 0,0 12,9M11,15V19H10A1,1 0 0,0 9,20H2V22H9A1,1 0 0,0 10,23H14A1,1 0 0,0 15,22H22V20H15A1,1 0 0,0 14,19H13V15H11Z","mdi-account":"M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z","mdi-account-box-multiple-outline":"M13.07 10.41A5 5 0 0 0 13.07 4.59A3.39 3.39 0 0 1 15 4A3.5 3.5 0 0 1 15 11A3.39 3.39 0 0 1 13.07 10.41M5.5 7.5A3.5 3.5 0 1 1 9 11A3.5 3.5 0 0 1 5.5 7.5M7.5 7.5A1.5 1.5 0 1 0 9 6A1.5 1.5 0 0 0 7.5 7.5M16 17V19H2V17S2 13 9 13 16 17 16 17M14 17C13.86 16.22 12.67 15 9 15S4.07 16.31 4 17M15.95 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13Z","mdi-account-check-outline":"M21.1,12.5L22.5,13.91L15.97,20.5L12.5,17L13.9,15.59L15.97,17.67L21.1,12.5M11,4A4,4 0 0,1 15,8A4,4 0 0,1 11,12A4,4 0 0,1 7,8A4,4 0 0,1 11,4M11,6A2,2 0 0,0 9,8A2,2 0 0,0 11,10A2,2 0 0,0 13,8A2,2 0 0,0 11,6M11,13C11.68,13 12.5,13.09 13.41,13.26L11.74,14.93L11,14.9C8.03,14.9 4.9,16.36 4.9,17V18.1H11.1L13,20H3V17C3,14.34 8.33,13 11,13Z","mdi-account-circle":"M12,19.2C9.5,19.2 7.29,17.92 6,16C6.03,14 10,12.9 12,12.9C14,12.9 17.97,14 18,16C16.71,17.92 14.5,19.2 12,19.2M12,5A3,3 0 0,1 15,8A3,3 0 0,1 12,11A3,3 0 0,1 9,8A3,3 0 0,1 12,5M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,6.47 17.5,2 12,2Z","mdi-account-clock-outline":"M16,14H17.5V16.82L19.94,18.23L19.19,19.53L16,17.69V14M17,12A5,5 0 0,0 12,17A5,5 0 0,0 17,22A5,5 0 0,0 22,17A5,5 0 0,0 17,12M17,10A7,7 0 0,1 24,17A7,7 0 0,1 17,24C14.21,24 11.8,22.36 10.67,20H1V17C1,14.34 6.33,13 9,13C9.6,13 10.34,13.07 11.12,13.2C12.36,11.28 14.53,10 17,10M10,17C10,16.3 10.1,15.62 10.29,15C9.87,14.93 9.43,14.9 9,14.9C6.03,14.9 2.9,16.36 2.9,17V18.1H10.09C10.03,17.74 10,17.37 10,17M9,4A4,4 0 0,1 13,8A4,4 0 0,1 9,12A4,4 0 0,1 5,8A4,4 0 0,1 9,4M9,5.9A2.1,2.1 0 0,0 6.9,8A2.1,2.1 0 0,0 9,10.1A2.1,2.1 0 0,0 11.1,8A2.1,2.1 0 0,0 9,5.9Z","mdi-account-cog-outline":"M10 4A4 4 0 0 0 6 8A4 4 0 0 0 10 12A4 4 0 0 0 14 8A4 4 0 0 0 10 4M10 6A2 2 0 0 1 12 8A2 2 0 0 1 10 10A2 2 0 0 1 8 8A2 2 0 0 1 10 6M17 12C16.84 12 16.76 12.08 16.76 12.24L16.5 13.5C16.28 13.68 15.96 13.84 15.72 14L14.44 13.5C14.36 13.5 14.2 13.5 14.12 13.6L13.16 15.36C13.08 15.44 13.08 15.6 13.24 15.68L14.28 16.5V17.5L13.24 18.32C13.16 18.4 13.08 18.56 13.16 18.64L14.12 20.4C14.2 20.5 14.36 20.5 14.44 20.5L15.72 20C15.96 20.16 16.28 20.32 16.5 20.5L16.76 21.76C16.76 21.92 16.84 22 17 22H19C19.08 22 19.24 21.92 19.24 21.76L19.4 20.5C19.72 20.32 20.04 20.16 20.28 20L21.5 20.5C21.64 20.5 21.8 20.5 21.8 20.4L22.84 18.64C22.92 18.56 22.84 18.4 22.76 18.32L21.72 17.5V16.5L22.76 15.68C22.84 15.6 22.92 15.44 22.84 15.36L21.8 13.6C21.8 13.5 21.64 13.5 21.5 13.5L20.28 14C20.04 13.84 19.72 13.68 19.4 13.5L19.24 12.24C19.24 12.08 19.08 12 19 12H17M10 13C7.33 13 2 14.33 2 17V20H11.67C11.39 19.41 11.19 18.77 11.09 18.1H3.9V17C3.9 16.36 7.03 14.9 10 14.9C10.43 14.9 10.87 14.94 11.3 15C11.5 14.36 11.77 13.76 12.12 13.21C11.34 13.08 10.6 13 10 13M18.04 15.5C18.84 15.5 19.5 16.16 19.5 17.04C19.5 17.84 18.84 18.5 18.04 18.5C17.16 18.5 16.5 17.84 16.5 17.04C16.5 16.16 17.16 15.5 18.04 15.5Z","mdi-account-group":"M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z","mdi-account-group-outline":"M12,5A3.5,3.5 0 0,0 8.5,8.5A3.5,3.5 0 0,0 12,12A3.5,3.5 0 0,0 15.5,8.5A3.5,3.5 0 0,0 12,5M12,7A1.5,1.5 0 0,1 13.5,8.5A1.5,1.5 0 0,1 12,10A1.5,1.5 0 0,1 10.5,8.5A1.5,1.5 0 0,1 12,7M5.5,8A2.5,2.5 0 0,0 3,10.5C3,11.44 3.53,12.25 4.29,12.68C4.65,12.88 5.06,13 5.5,13C5.94,13 6.35,12.88 6.71,12.68C7.08,12.47 7.39,12.17 7.62,11.81C6.89,10.86 6.5,9.7 6.5,8.5C6.5,8.41 6.5,8.31 6.5,8.22C6.2,8.08 5.86,8 5.5,8M18.5,8C18.14,8 17.8,8.08 17.5,8.22C17.5,8.31 17.5,8.41 17.5,8.5C17.5,9.7 17.11,10.86 16.38,11.81C16.5,12 16.63,12.15 16.78,12.3C16.94,12.45 17.1,12.58 17.29,12.68C17.65,12.88 18.06,13 18.5,13C18.94,13 19.35,12.88 19.71,12.68C20.47,12.25 21,11.44 21,10.5A2.5,2.5 0 0,0 18.5,8M12,14C9.66,14 5,15.17 5,17.5V19H19V17.5C19,15.17 14.34,14 12,14M4.71,14.55C2.78,14.78 0,15.76 0,17.5V19H3V17.07C3,16.06 3.69,15.22 4.71,14.55M19.29,14.55C20.31,15.22 21,16.06 21,17.07V19H24V17.5C24,15.76 21.22,14.78 19.29,14.55M12,16C13.53,16 15.24,16.5 16.23,17H7.77C8.76,16.5 10.47,16 12,16Z","mdi-account-lock-outline":"M10 12C12.21 12 14 10.21 14 8S12.21 4 10 4 6 5.79 6 8 7.79 12 10 12M10 6C11.11 6 12 6.9 12 8S11.11 10 10 10 8 9.11 8 8 8.9 6 10 6M12 20H2V17C2 14.33 7.33 13 10 13C11 13 12.38 13.19 13.71 13.56C13.41 14.12 13.23 14.74 13.21 15.39C12.23 15.1 11.11 14.9 10 14.9C7.03 14.9 3.9 16.36 3.9 17V18.1H12C12 18.13 12 18.17 12 18.2V20M20.8 17V15.5C20.8 14.1 19.4 13 18 13C16.6 13 15.2 14.1 15.2 15.5V17C14.6 17 14 17.6 14 18.2V21.7C14 22.4 14.6 23 15.2 23H20.7C21.4 23 22 22.4 22 21.8V18.3C22 17.6 21.4 17 20.8 17M19.5 17H16.5V15.5C16.5 14.7 17.2 14.2 18 14.2C18.8 14.2 19.5 14.7 19.5 15.5V17Z","mdi-account-multiple-outline":"M13.07 10.41A5 5 0 0 0 13.07 4.59A3.39 3.39 0 0 1 15 4A3.5 3.5 0 0 1 15 11A3.39 3.39 0 0 1 13.07 10.41M5.5 7.5A3.5 3.5 0 1 1 9 11A3.5 3.5 0 0 1 5.5 7.5M7.5 7.5A1.5 1.5 0 1 0 9 6A1.5 1.5 0 0 0 7.5 7.5M16 17V19H2V17S2 13 9 13 16 17 16 17M14 17C13.86 16.22 12.67 15 9 15S4.07 16.31 4 17M15.95 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13Z","mdi-account-off-outline":"M2.75,7L4.03,5.75L13.26,15L20,21.72L18.73,23L15.73,20H4V17C4,15.14 6.61,13.92 9.09,13.36L2.75,7M20,17V19.18L18.1,17.28V17C18.1,16.74 17.6,16.35 16.8,16L14,13.18C16.71,13.63 20,14.91 20,17M5.9,17V18.1H13.83L10.72,15C8.19,15.3 5.9,16.45 5.9,17M12,4A4,4 0 0,1 16,8C16,9.95 14.6,11.58 12.75,11.93L8.07,7.25C8.42,5.4 10.05,4 12,4M12,6A2,2 0 0,0 10,8A2,2 0 0,0 12,10A2,2 0 0,0 14,8A2,2 0 0,0 12,6Z","mdi-account-outline":"M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,6A2,2 0 0,0 10,8A2,2 0 0,0 12,10A2,2 0 0,0 14,8A2,2 0 0,0 12,6M12,13C14.67,13 20,14.33 20,17V20H4V17C4,14.33 9.33,13 12,13M12,14.9C9.03,14.9 5.9,16.36 5.9,17V18.1H18.1V17C18.1,16.36 14.97,14.9 12,14.9Z","mdi-account-plus":"M15,14C12.33,14 7,15.33 7,18V20H23V18C23,15.33 17.67,14 15,14M6,10V7H4V10H1V12H4V15H6V12H9V10M15,12A4,4 0 0,0 19,8A4,4 0 0,0 15,4A4,4 0 0,0 11,8A4,4 0 0,0 15,12Z","mdi-account-question-outline":"M20.5,14.5V16H19V14.5H20.5M18.5,9.5H17V9A3,3 0 0,1 20,6A3,3 0 0,1 23,9C23,9.97 22.5,10.88 21.71,11.41L21.41,11.6C20.84,12 20.5,12.61 20.5,13.3V13.5H19V13.3C19,12.11 19.6,11 20.59,10.35L20.88,10.16C21.27,9.9 21.5,9.47 21.5,9A1.5,1.5 0 0,0 20,7.5A1.5,1.5 0 0,0 18.5,9V9.5M9,13C11.67,13 17,14.34 17,17V20H1V17C1,14.34 6.33,13 9,13M9,4A4,4 0 0,1 13,8A4,4 0 0,1 9,12A4,4 0 0,1 5,8A4,4 0 0,1 9,4M9,14.9C6.03,14.9 2.9,16.36 2.9,17V18.1H15.1V17C15.1,16.36 11.97,14.9 9,14.9M9,5.9A2.1,2.1 0 0,0 6.9,8A2.1,2.1 0 0,0 9,10.1A2.1,2.1 0 0,0 11.1,8A2.1,2.1 0 0,0 9,5.9Z","mdi-account-search-outline":"M10,13C9.65,13.59 9.36,14.24 9.19,14.93C6.5,15.16 3.9,16.42 3.9,17V18.1H9.2C9.37,18.78 9.65,19.42 10,20H2V17C2,14.34 7.33,13 10,13M10,4A4,4 0 0,1 14,8C14,8.91 13.69,9.75 13.18,10.43C12.32,10.75 11.55,11.26 10.91,11.9L10,12A4,4 0 0,1 6,8A4,4 0 0,1 10,4M10,5.9A2.1,2.1 0 0,0 7.9,8A2.1,2.1 0 0,0 10,10.1A2.1,2.1 0 0,0 12.1,8A2.1,2.1 0 0,0 10,5.9M15.5,12C18,12 20,14 20,16.5C20,17.38 19.75,18.21 19.31,18.9L22.39,22L21,23.39L17.88,20.32C17.19,20.75 16.37,21 15.5,21C13,21 11,19 11,16.5C11,14 13,12 15.5,12M15.5,14A2.5,2.5 0 0,0 13,16.5A2.5,2.5 0 0,0 15.5,19A2.5,2.5 0 0,0 18,16.5A2.5,2.5 0 0,0 15.5,14Z","mdi-account-star-outline":"M15,4A4,4 0 0,1 19,8A4,4 0 0,1 15,12A4,4 0 0,1 11,8A4,4 0 0,1 15,4M15,5.9A2.1,2.1 0 0,0 12.9,8A2.1,2.1 0 0,0 15,10.1C16.16,10.1 17.1,9.16 17.1,8C17.1,6.84 16.16,5.9 15,5.9M15,13C17.67,13 23,14.33 23,17V20H7V17C7,14.33 12.33,13 15,13M15,14.9C12,14.9 8.9,16.36 8.9,17V18.1H21.1V17C21.1,16.36 17.97,14.9 15,14.9M5,13.28L2.5,14.77L3.18,11.96L1,10.08L3.87,9.83L5,7.19L6.11,9.83L9,10.08L6.8,11.96L7.45,14.77L5,13.28Z","mdi-account-switch-outline":"M16 9C22 9 22 13 22 13V15H16V13C16 13 16 11.31 14.85 9.8C14.68 9.57 14.47 9.35 14.25 9.14C14.77 9.06 15.34 9 16 9M8 11C11.5 11 11.94 12.56 12 13H4C4.06 12.56 4.5 11 8 11M8 9C2 9 2 13 2 13V15H14V13C14 13 14 9 8 9M9 17V19H15V17L18 20L15 23V21H9V23L6 20L9 17M8 3C8.55 3 9 3.45 9 4S8.55 5 8 5 7 4.55 7 4 7.45 3 8 3M8 1C6.34 1 5 2.34 5 4S6.34 7 8 7 11 5.66 11 4 9.66 1 8 1M16 1C14.34 1 13 2.34 13 4S14.34 7 16 7 19 5.66 19 4 17.66 1 16 1Z","mdi-account-sync-outline":"M11 4C8.8 4 7 5.8 7 8S8.8 12 11 12 15 10.2 15 8 13.2 4 11 4M11 6C12.1 6 13 6.9 13 8S12.1 10 11 10 9 9.1 9 8 9.9 6 11 6M11 13C8.3 13 3 14.3 3 17V20H12.5C12.2 19.4 12.1 18.8 12 18.1H4.9V17C4.9 16.4 8 14.9 11 14.9C11.5 14.9 12 15 12.5 15C12.8 14.4 13.1 13.8 13.6 13.3C12.6 13.1 11.7 13 11 13M18 20C16.6 20 15.5 18.9 15.5 17.5C15.5 17.1 15.6 16.7 15.8 16.4L14.7 15.3C14.3 15.9 14 16.7 14 17.5C14 19.7 15.8 21.5 18 21.5V23L20.2 20.8L18 18.5V20M18 13.5V12L15.8 14.2L18 16.4V15C19.4 15 20.5 16.1 20.5 17.5C20.5 17.9 20.4 18.3 20.2 18.6L21.3 19.7C21.7 19.1 22 18.3 22 17.5C22 15.3 20.2 13.5 18 13.5Z","mdi-alert":"M13 14H11V9H13M13 18H11V16H13M1 21H23L12 2L1 21Z","mdi-alert-circle-outline":"M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z","mdi-alert-octagon-outline":"M8.27,3L3,8.27V15.73L8.27,21H15.73C17.5,19.24 21,15.73 21,15.73V8.27L15.73,3M9.1,5H14.9L19,9.1V14.9L14.9,19H9.1L5,14.9V9.1M11,15H13V17H11V15M11,7H13V13H11V7","mdi-alert-outline":"M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16","mdi-animation-outline":"M4,2A2,2 0 0,0 2,4V14H4V4H14V2H4M8,6A2,2 0 0,0 6,8V18H8V8H18V6H8M20,12V20H12V12H20M20,10H12A2,2 0 0,0 10,12V20A2,2 0 0,0 12,22H20A2,2 0 0,0 22,20V12A2,2 0 0,0 20,10Z","mdi-animation-play-outline":"M4,2A2,2 0 0,0 2,4V14H4V4H14V2H4M8,6A2,2 0 0,0 6,8V18H8V8H18V6H8M20,12V20H12V12H20M20,10H12A2,2 0 0,0 10,12V20A2,2 0 0,0 12,22H20A2,2 0 0,0 22,20V12A2,2 0 0,0 20,10M14,13V19L18,16L14,13Z","mdi-api":"M7 7H5A2 2 0 0 0 3 9V17H5V13H7V17H9V9A2 2 0 0 0 7 7M7 11H5V9H7M14 7H10V17H12V13H14A2 2 0 0 0 16 11V9A2 2 0 0 0 14 7M14 11H12V9H14M20 9V15H21V17H17V15H18V9H17V7H21V9Z","mdi-archive-arrow-up-outline":"M20 21H4V10H6V19H18V10H20V21M3 3H21V9H3V3M5 5V7H19V5M10.5 17V14H8L12 10L16 14H13.5V17","mdi-archive-outline":"M20 21H4V10H6V19H18V10H20V21M3 3H21V9H3V3M9.5 11H14.5C14.78 11 15 11.22 15 11.5V13H9V11.5C9 11.22 9.22 11 9.5 11M5 5V7H19V5H5Z","mdi-arrow-down":"M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z","mdi-arrow-left":"M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z","mdi-arrow-right":"M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z","mdi-arrow-top-right":"M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z","mdi-arrow-u-left-top":"M20 13.5C20 17.09 17.09 20 13.5 20H6V18H13.5C16 18 18 16 18 13.5S16 9 13.5 9H7.83L10.91 12.09L9.5 13.5L4 8L9.5 2.5L10.92 3.91L7.83 7H13.5C17.09 7 20 9.91 20 13.5Z","mdi-arrow-up":"M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z","mdi-arrow-up-bold-outline":"M16,13V21H8V13H2L12,3L22,13H16M7,11H10V19H14V11H17L12,6L7,11Z","mdi-asterisk":"M21 13H14.4L19.1 17.7L17.7 19.1L13 14.4V21H11V14.3L6.3 19L4.9 17.6L9.4 13H3V11H9.6L4.9 6.3L6.3 4.9L11 9.6V3H13V9.4L17.6 4.8L19 6.3L14.3 11H21V13Z","mdi-at":"M12,15C12.81,15 13.5,14.7 14.11,14.11C14.7,13.5 15,12.81 15,12C15,11.19 14.7,10.5 14.11,9.89C13.5,9.3 12.81,9 12,9C11.19,9 10.5,9.3 9.89,9.89C9.3,10.5 9,11.19 9,12C9,12.81 9.3,13.5 9.89,14.11C10.5,14.7 11.19,15 12,15M12,2C14.75,2 17.1,3 19.05,4.95C21,6.9 22,9.25 22,12V13.45C22,14.45 21.65,15.3 21,16C20.3,16.67 19.5,17 18.5,17C17.3,17 16.31,16.5 15.56,15.5C14.56,16.5 13.38,17 12,17C10.63,17 9.45,16.5 8.46,15.54C7.5,14.55 7,13.38 7,12C7,10.63 7.5,9.45 8.46,8.46C9.45,7.5 10.63,7 12,7C13.38,7 14.55,7.5 15.54,8.46C16.5,9.45 17,10.63 17,12V13.45C17,13.86 17.16,14.22 17.46,14.53C17.76,14.84 18.11,15 18.5,15C18.92,15 19.27,14.84 19.57,14.53C19.87,14.22 20,13.86 20,13.45V12C20,9.81 19.23,7.93 17.65,6.35C16.07,4.77 14.19,4 12,4C9.81,4 7.93,4.77 6.35,6.35C4.77,7.93 4,9.81 4,12C4,14.19 4.77,16.07 6.35,17.65C7.93,19.23 9.81,20 12,20H17V22H12C9.25,22 6.9,21 4.95,19.05C3,17.1 2,14.75 2,12C2,9.25 3,6.9 4.95,4.95C6.9,3 9.25,2 12,2Z","mdi-auto-fix":"M7.5,5.6L5,7L6.4,4.5L5,2L7.5,3.4L10,2L8.6,4.5L10,7L7.5,5.6M19.5,15.4L22,14L20.6,16.5L22,19L19.5,17.6L17,19L18.4,16.5L17,14L19.5,15.4M22,2L20.6,4.5L22,7L19.5,5.6L17,7L18.4,4.5L17,2L19.5,3.4L22,2M13.34,12.78L15.78,10.34L13.66,8.22L11.22,10.66L13.34,12.78M14.37,7.29L16.71,9.63C17.1,10 17.1,10.65 16.71,11.04L5.04,22.71C4.65,23.1 4,23.1 3.63,22.71L1.29,20.37C0.9,20 0.9,19.35 1.29,18.96L12.96,7.29C13.35,6.9 14,6.9 14.37,7.29Z","mdi-backup-restore":"M12,3A9,9 0 0,0 3,12H0L4,16L8,12H5A7,7 0 0,1 12,5A7,7 0 0,1 19,12A7,7 0 0,1 12,19C10.5,19 9.09,18.5 7.94,17.7L6.5,19.14C8.04,20.3 9.94,21 12,21A9,9 0 0,0 21,12A9,9 0 0,0 12,3M14,12A2,2 0 0,0 12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12Z","mdi-bell-badge-outline":"M19 17V11.8C18.5 11.9 18 12 17.5 12H17V18H7V11C7 8.2 9.2 6 12 6C12.1 4.7 12.7 3.6 13.5 2.7C13.2 2.3 12.6 2 12 2C10.9 2 10 2.9 10 4V4.3C7 5.2 5 7.9 5 11V17L3 19V20H21V19L19 17M10 21C10 22.1 10.9 23 12 23S14 22.1 14 21H10M21 6.5C21 8.4 19.4 10 17.5 10S14 8.4 14 6.5 15.6 3 17.5 3 21 4.6 21 6.5","mdi-bell-check-outline":"M17.75 21.16L15 18.16L16.16 17L17.75 18.59L21.34 15L22.5 16.41L17.75 21.16M10 21H12.8C13.04 21.41 13.33 21.79 13.65 22.13C13.29 22.66 12.69 23 12 23C10.9 23 10 22.11 10 21M3 20V19L5 17V11C5 7.9 7.03 5.18 10 4.29V4C10 2.9 10.9 2 12 2C13.11 2 14 2.9 14 4V4.29C16.97 5.18 19 7.9 19 11V12.08L18 12L17 12.08V11C17 8.24 14.76 6 12 6C9.24 6 7 8.24 7 11V18H12C12 18.7 12.12 19.37 12.34 20H3Z","mdi-bell-outline":"M10 21H14C14 22.1 13.1 23 12 23S10 22.1 10 21M21 19V20H3V19L5 17V11C5 7.9 7 5.2 10 4.3V4C10 2.9 10.9 2 12 2S14 2.9 14 4V4.3C17 5.2 19 7.9 19 11V17L21 19M17 11C17 8.2 14.8 6 12 6S7 8.2 7 11V18H17V11Z","mdi-bell-plus-outline":"M12 2C10.9 2 10 2.9 10 4C10 4.1 10 4.19 10 4.29C7.12 5.14 5 7.82 5 11V17L3 19V20H12.35C12.12 19.36 12 18.68 12 18H7V11C7 8.24 9.24 6 12 6C14.76 6 17 8.24 17 11V12.09C17.33 12.03 17.67 12 18 12C18.34 12 18.67 12.03 19 12.09V11C19 7.82 16.88 5.14 14 4.29C14 4.19 14 4.1 14 4C14 2.9 13.11 2 12 2M17 14V17H14V19H17V22H19V19H22V17H19V14M10 21C10 22.11 10.9 23 12 23C12.66 23 13.28 22.67 13.65 22.13C13.33 21.79 13.05 21.41 12.81 21Z","mdi-bell-remove-outline":"M20.12 14.46L18 16.59L15.88 14.46L14.46 15.88L16.59 18L14.46 20.12L15.88 21.54L18 19.41L20.12 21.54L21.54 20.12L19.41 18L21.54 15.88M12 2C10.9 2 10 2.9 10 4C10 4.1 10 4.19 10 4.29C7.12 5.14 5 7.82 5 11V17L3 19V20H12.35C12.12 19.36 12 18.68 12 18H7V11A5 5 0 0 1 12 6A5 5 0 0 1 17 11V12.09C17.33 12.04 17.66 12 18 12C18.34 12 18.67 12.03 19 12.09V11C19 7.82 16.88 5.14 14 4.29C14 4.19 14 4.1 14 4C14 2.9 13.11 2 12 2M10 21C10 22.11 10.9 23 12 23C12.66 23 13.28 22.67 13.65 22.13C13.33 21.79 13.05 21.41 12.81 21Z","mdi-bell-ring-outline":"M10,21H14A2,2 0 0,1 12,23A2,2 0 0,1 10,21M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M17,11A5,5 0 0,0 12,6A5,5 0 0,0 7,11V18H17V11M19.75,3.19L18.33,4.61C20.04,6.3 21,8.6 21,11H23C23,8.07 21.84,5.25 19.75,3.19M1,11H3C3,8.6 3.96,6.3 5.67,4.61L4.25,3.19C2.16,5.25 1,8.07 1,11Z","mdi-blur":"M14,8.5A1.5,1.5 0 0,0 12.5,10A1.5,1.5 0 0,0 14,11.5A1.5,1.5 0 0,0 15.5,10A1.5,1.5 0 0,0 14,8.5M14,12.5A1.5,1.5 0 0,0 12.5,14A1.5,1.5 0 0,0 14,15.5A1.5,1.5 0 0,0 15.5,14A1.5,1.5 0 0,0 14,12.5M10,17A1,1 0 0,0 9,18A1,1 0 0,0 10,19A1,1 0 0,0 11,18A1,1 0 0,0 10,17M10,8.5A1.5,1.5 0 0,0 8.5,10A1.5,1.5 0 0,0 10,11.5A1.5,1.5 0 0,0 11.5,10A1.5,1.5 0 0,0 10,8.5M14,20.5A0.5,0.5 0 0,0 13.5,21A0.5,0.5 0 0,0 14,21.5A0.5,0.5 0 0,0 14.5,21A0.5,0.5 0 0,0 14,20.5M14,17A1,1 0 0,0 13,18A1,1 0 0,0 14,19A1,1 0 0,0 15,18A1,1 0 0,0 14,17M21,13.5A0.5,0.5 0 0,0 20.5,14A0.5,0.5 0 0,0 21,14.5A0.5,0.5 0 0,0 21.5,14A0.5,0.5 0 0,0 21,13.5M18,5A1,1 0 0,0 17,6A1,1 0 0,0 18,7A1,1 0 0,0 19,6A1,1 0 0,0 18,5M18,9A1,1 0 0,0 17,10A1,1 0 0,0 18,11A1,1 0 0,0 19,10A1,1 0 0,0 18,9M18,17A1,1 0 0,0 17,18A1,1 0 0,0 18,19A1,1 0 0,0 19,18A1,1 0 0,0 18,17M18,13A1,1 0 0,0 17,14A1,1 0 0,0 18,15A1,1 0 0,0 19,14A1,1 0 0,0 18,13M10,12.5A1.5,1.5 0 0,0 8.5,14A1.5,1.5 0 0,0 10,15.5A1.5,1.5 0 0,0 11.5,14A1.5,1.5 0 0,0 10,12.5M10,7A1,1 0 0,0 11,6A1,1 0 0,0 10,5A1,1 0 0,0 9,6A1,1 0 0,0 10,7M10,3.5A0.5,0.5 0 0,0 10.5,3A0.5,0.5 0 0,0 10,2.5A0.5,0.5 0 0,0 9.5,3A0.5,0.5 0 0,0 10,3.5M10,20.5A0.5,0.5 0 0,0 9.5,21A0.5,0.5 0 0,0 10,21.5A0.5,0.5 0 0,0 10.5,21A0.5,0.5 0 0,0 10,20.5M3,13.5A0.5,0.5 0 0,0 2.5,14A0.5,0.5 0 0,0 3,14.5A0.5,0.5 0 0,0 3.5,14A0.5,0.5 0 0,0 3,13.5M14,3.5A0.5,0.5 0 0,0 14.5,3A0.5,0.5 0 0,0 14,2.5A0.5,0.5 0 0,0 13.5,3A0.5,0.5 0 0,0 14,3.5M14,7A1,1 0 0,0 15,6A1,1 0 0,0 14,5A1,1 0 0,0 13,6A1,1 0 0,0 14,7M21,10.5A0.5,0.5 0 0,0 21.5,10A0.5,0.5 0 0,0 21,9.5A0.5,0.5 0 0,0 20.5,10A0.5,0.5 0 0,0 21,10.5M6,5A1,1 0 0,0 5,6A1,1 0 0,0 6,7A1,1 0 0,0 7,6A1,1 0 0,0 6,5M3,9.5A0.5,0.5 0 0,0 2.5,10A0.5,0.5 0 0,0 3,10.5A0.5,0.5 0 0,0 3.5,10A0.5,0.5 0 0,0 3,9.5M6,9A1,1 0 0,0 5,10A1,1 0 0,0 6,11A1,1 0 0,0 7,10A1,1 0 0,0 6,9M6,17A1,1 0 0,0 5,18A1,1 0 0,0 6,19A1,1 0 0,0 7,18A1,1 0 0,0 6,17M6,13A1,1 0 0,0 5,14A1,1 0 0,0 6,15A1,1 0 0,0 7,14A1,1 0 0,0 6,13Z","mdi-book-open-variant-outline":"M12 21.5C10.65 20.65 8.2 20 6.5 20C4.85 20 3.15 20.3 1.75 21.05C1.65 21.1 1.6 21.1 1.5 21.1C1.25 21.1 1 20.85 1 20.6V6C1.6 5.55 2.25 5.25 3 5C4.11 4.65 5.33 4.5 6.5 4.5C8.45 4.5 10.55 4.9 12 6C13.45 4.9 15.55 4.5 17.5 4.5C18.67 4.5 19.89 4.65 21 5C21.75 5.25 22.4 5.55 23 6V20.6C23 20.85 22.75 21.1 22.5 21.1C22.4 21.1 22.35 21.1 22.25 21.05C20.85 20.3 19.15 20 17.5 20C15.8 20 13.35 20.65 12 21.5M11 7.5C9.64 6.9 7.84 6.5 6.5 6.5C5.3 6.5 4.1 6.65 3 7V18.5C4.1 18.15 5.3 18 6.5 18C7.84 18 9.64 18.4 11 19V7.5M13 19C14.36 18.4 16.16 18 17.5 18C18.7 18 19.9 18.15 21 18.5V7C19.9 6.65 18.7 6.5 17.5 6.5C16.16 6.5 14.36 6.9 13 7.5V19M14 16.35C14.96 16 16.12 15.83 17.5 15.83C18.54 15.83 19.38 15.91 20 16.07V14.57C19.13 14.41 18.29 14.33 17.5 14.33C16.16 14.33 15 14.5 14 14.76V16.35M14 13.69C14.96 13.34 16.12 13.16 17.5 13.16C18.54 13.16 19.38 13.24 20 13.4V11.9C19.13 11.74 18.29 11.67 17.5 11.67C16.22 11.67 15.05 11.82 14 12.12V13.69M14 11C14.96 10.67 16.12 10.5 17.5 10.5C18.41 10.5 19.26 10.59 20 10.78V9.23C19.13 9.08 18.29 9 17.5 9C16.18 9 15 9.15 14 9.46V11Z","mdi-brain":"M21.33,12.91C21.42,14.46 20.71,15.95 19.44,16.86L20.21,18.35C20.44,18.8 20.47,19.33 20.27,19.8C20.08,20.27 19.69,20.64 19.21,20.8L18.42,21.05C18.25,21.11 18.06,21.14 17.88,21.14C17.37,21.14 16.89,20.91 16.56,20.5L14.44,18C13.55,17.85 12.71,17.47 12,16.9C11.5,17.05 11,17.13 10.5,17.13C9.62,17.13 8.74,16.86 8,16.34C7.47,16.5 6.93,16.57 6.38,16.56C5.59,16.57 4.81,16.41 4.08,16.11C2.65,15.47 1.7,14.07 1.65,12.5C1.57,11.78 1.69,11.05 2,10.39C1.71,9.64 1.68,8.82 1.93,8.06C2.3,7.11 3,6.32 3.87,5.82C4.45,4.13 6.08,3 7.87,3.12C9.47,1.62 11.92,1.46 13.7,2.75C14.12,2.64 14.56,2.58 15,2.58C16.36,2.55 17.65,3.15 18.5,4.22C20.54,4.75 22,6.57 22.08,8.69C22.13,9.8 21.83,10.89 21.22,11.82C21.29,12.18 21.33,12.54 21.33,12.91M16.33,11.5C16.9,11.57 17.35,12 17.35,12.57A1,1 0 0,1 16.35,13.57H15.72C15.4,14.47 14.84,15.26 14.1,15.86C14.35,15.95 14.61,16 14.87,16.07C20,16 19.4,12.87 19.4,12.82C19.34,11.39 18.14,10.27 16.71,10.33A1,1 0 0,1 15.71,9.33A1,1 0 0,1 16.71,8.33C17.94,8.36 19.12,8.82 20.04,9.63C20.09,9.34 20.12,9.04 20.12,8.74C20.06,7.5 19.5,6.42 17.25,6.21C16,3.25 12.85,4.89 12.85,5.81V5.81C12.82,6.04 13.06,6.53 13.1,6.56A1,1 0 0,1 14.1,7.56C14.1,8.11 13.65,8.56 13.1,8.56V8.56C12.57,8.54 12.07,8.34 11.67,8C11.19,8.31 10.64,8.5 10.07,8.56V8.56C9.5,8.61 9.03,8.21 9,7.66C8.92,7.1 9.33,6.61 9.88,6.56C10.04,6.54 10.82,6.42 10.82,5.79V5.79C10.82,5.13 11.07,4.5 11.5,4C10.58,3.75 9.59,4.08 8.59,5.29C6.75,5 6,5.25 5.45,7.2C4.5,7.67 4,8 3.78,9C4.86,8.78 5.97,8.87 7,9.25C7.5,9.44 7.78,10 7.59,10.54C7.4,11.06 6.82,11.32 6.3,11.13C5.57,10.81 4.75,10.79 4,11.07C3.68,11.34 3.68,11.9 3.68,12.34C3.68,13.08 4.05,13.77 4.68,14.17C5.21,14.44 5.8,14.58 6.39,14.57C6.24,14.31 6.11,14.04 6,13.76C5.81,13.22 6.1,12.63 6.64,12.44C7.18,12.25 7.77,12.54 7.96,13.08C8.36,14.22 9.38,15 10.58,15.13C11.95,15.06 13.17,14.25 13.77,13C14,11.62 15.11,11.5 16.33,11.5M18.33,18.97L17.71,17.67L17,17.83L18,19.08L18.33,18.97M13.68,10.36C13.7,9.83 13.3,9.38 12.77,9.33C12.06,9.29 11.37,9.53 10.84,10C10.27,10.58 9.97,11.38 10,12.19A1,1 0 0,0 11,13.19C11.57,13.19 12,12.74 12,12.19C12,11.92 12.07,11.65 12.23,11.43C12.35,11.33 12.5,11.28 12.66,11.28C13.21,11.31 13.68,10.9 13.68,10.36Z","mdi-broom":"M19.36,2.72L20.78,4.14L15.06,9.85C16.13,11.39 16.28,13.24 15.38,14.44L9.06,8.12C10.26,7.22 12.11,7.37 13.65,8.44L19.36,2.72M5.93,17.57C3.92,15.56 2.69,13.16 2.35,10.92L7.23,8.83L14.67,16.27L12.58,21.15C10.34,20.81 7.94,19.58 5.93,17.57Z","mdi-calendar":"M19,19H5V8H19M16,1V3H8V1H6V3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3H18V1M17,12H12V17H17V12Z","mdi-calendar-blank-outline":"M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3 3.9 3 5V19C3 20.11 3.9 21 5 21H19C20.11 21 21 20.11 21 19V5C21 3.9 20.11 3 19 3M19 19H5V9H19V19M19 7H5V5H19V7Z","mdi-calendar-check-outline":"M19 3H18V1H16V3H8V1H6V3H5C3.9 3 3 3.9 3 5V19C3 20.11 3.9 21 5 21H19C20.11 21 21 20.11 21 19V5C21 3.9 20.11 3 19 3M19 19H5V9H19V19M5 7V5H19V7H5M10.56 17.46L16.5 11.53L15.43 10.47L10.56 15.34L8.45 13.23L7.39 14.29L10.56 17.46Z","mdi-calendar-clock":"M15,13H16.5V15.82L18.94,17.23L18.19,18.53L15,16.69V13M19,8H5V19H9.67C9.24,18.09 9,17.07 9,16A7,7 0 0,1 16,9C17.07,9 18.09,9.24 19,9.67V8M5,21C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V11.1C22.24,12.36 23,14.09 23,16A7,7 0 0,1 16,23C14.09,23 12.36,22.24 11.1,21H5M16,11.15A4.85,4.85 0 0,0 11.15,16C11.15,18.68 13.32,20.85 16,20.85A4.85,4.85 0 0,0 20.85,16C20.85,13.32 18.68,11.15 16,11.15Z","mdi-calendar-clock-outline":"M6 1V3H5C3.89 3 3 3.89 3 5V19C3 20.1 3.89 21 5 21H11.1C12.36 22.24 14.09 23 16 23C19.87 23 23 19.87 23 16C23 14.09 22.24 12.36 21 11.1V5C21 3.9 20.11 3 19 3H18V1H16V3H8V1M5 5H19V7H5M5 9H19V9.67C18.09 9.24 17.07 9 16 9C12.13 9 9 12.13 9 16C9 17.07 9.24 18.09 9.67 19H5M16 11.15C18.68 11.15 20.85 13.32 20.85 16C20.85 18.68 18.68 20.85 16 20.85C13.32 20.85 11.15 18.68 11.15 16C11.15 13.32 13.32 11.15 16 11.15M15 13V16.69L18.19 18.53L18.94 17.23L16.5 15.82V13Z","mdi-calendar-month-outline":"M7 11H9V13H7V11M21 5V19C21 20.11 20.11 21 19 21H5C3.89 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3H6V1H8V3H16V1H18V3H19C20.11 3 21 3.9 21 5M5 7H19V5H5V7M19 19V9H5V19H19M15 13V11H17V13H15M11 13V11H13V13H11M7 15H9V17H7V15M15 17V15H17V17H15M11 17V15H13V17H11Z","mdi-calendar-plus-outline":"M13 13H16V15H13V18H11V15H8V13H11V10H13V13M21 5V19C21 20.11 20.11 21 19 21H5C3.89 21 3 20.1 3 19V5C3 3.89 3.89 3 5 3H6V1H8V3H16V1H18V3H19C20.11 3 21 3.9 21 5M5 5V7H19V5H5M19 19V9H5V19H19Z","mdi-calendar-range":"M9,10H7V12H9V10M13,10H11V12H13V10M17,10H15V12H17V10M19,3H18V1H16V3H8V1H6V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M19,19H5V8H19V19Z","mdi-calendar-search":"M15.5,12C18,12 20,14 20,16.5C20,17.38 19.75,18.21 19.31,18.9L22.39,22L21,23.39L17.88,20.32C17.19,20.75 16.37,21 15.5,21C13,21 11,19 11,16.5C11,14 13,12 15.5,12M15.5,14A2.5,2.5 0 0,0 13,16.5A2.5,2.5 0 0,0 15.5,19A2.5,2.5 0 0,0 18,16.5A2.5,2.5 0 0,0 15.5,14M19,8H5V19H9.5C9.81,19.75 10.26,20.42 10.81,21H5C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V13.03C20.5,12.22 19.8,11.54 19,11V8Z","mdi-camera-outline":"M20,4H16.83L15,2H9L7.17,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V6A2,2 0 0,0 20,4M20,18H4V6H8.05L9.88,4H14.12L15.95,6H20V18M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,12A5,5 0 0,0 12,7M12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15Z","mdi-cancel":"M12 2C17.5 2 22 6.5 22 12S17.5 22 12 22 2 17.5 2 12 6.5 2 12 2M12 4C10.1 4 8.4 4.6 7.1 5.7L18.3 16.9C19.3 15.5 20 13.8 20 12C20 7.6 16.4 4 12 4M16.9 18.3L5.7 7.1C4.6 8.4 4 10.1 4 12C4 16.4 7.6 20 12 20C13.9 20 15.6 19.4 16.9 18.3Z","mdi-cat":"M12,8L10.67,8.09C9.81,7.07 7.4,4.5 5,4.5C5,4.5 3.03,7.46 4.96,11.41C4.41,12.24 4.07,12.67 4,13.66L2.07,13.95L2.28,14.93L4.04,14.67L4.18,15.38L2.61,16.32L3.08,17.21L4.53,16.32C5.68,18.76 8.59,20 12,20C15.41,20 18.32,18.76 19.47,16.32L20.92,17.21L21.39,16.32L19.82,15.38L19.96,14.67L21.72,14.93L21.93,13.95L20,13.66C19.93,12.67 19.59,12.24 19.04,11.41C20.97,7.46 19,4.5 19,4.5C16.6,4.5 14.19,7.07 13.33,8.09L12,8M9,11A1,1 0 0,1 10,12A1,1 0 0,1 9,13A1,1 0 0,1 8,12A1,1 0 0,1 9,11M15,11A1,1 0 0,1 16,12A1,1 0 0,1 15,13A1,1 0 0,1 14,12A1,1 0 0,1 15,11M11,14H13L12.3,15.39C12.5,16.03 13.06,16.5 13.75,16.5A1.5,1.5 0 0,0 15.25,15H15.75A2,2 0 0,1 13.75,17C13,17 12.35,16.59 12,16V16H12C11.65,16.59 11,17 10.25,17A2,2 0 0,1 8.25,15H8.75A1.5,1.5 0 0,0 10.25,16.5C10.94,16.5 11.5,16.03 11.7,15.39L11,14Z","mdi-chart-box-outline":"M9 17H7V10H9V17M13 17H11V7H13V17M17 17H15V13H17V17M19 19H5V5H19V19.1M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3Z","mdi-chart-line":"M9 17H7V10H9V17M13 17H11V7H13V17M17 17H15V13H17V17M19 19H5V5H19V19.1M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3Z","mdi-chart-timeline-variant-shimmer":"M21 8C19.5 8 18.7 9.4 19.1 10.5L15.5 14.1C15.2 14 14.8 14 14.5 14.1L11.9 11.5C12.3 10.4 11.5 9 10 9C8.6 9 7.7 10.4 8.1 11.5L3.5 16C2.4 15.7 1 16.5 1 18C1 19.1 1.9 20 3 20C4.4 20 5.3 18.6 4.9 17.5L9.4 12.9C9.7 13 10.1 13 10.4 12.9L13 15.5C12.7 16.5 13.5 18 15 18C16.5 18 17.3 16.6 16.9 15.5L20.5 11.9C21.6 12.2 23 11.4 23 10C23 8.9 22.1 8 21 8M15 9L15.9 6.9L18 6L15.9 5.1L15 3L14.1 5.1L12 6L14.1 6.9L15 9M3.5 11L4 9L6 8.5L4 8L3.5 6L3 8L1 8.5L3 9L3.5 11Z","mdi-check":"M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z","mdi-check-all":"M0.41,13.41L6,19L7.41,17.58L1.83,12M22.24,5.58L11.66,16.17L7.5,12L6.07,13.41L11.66,19L23.66,7M18,7L16.59,5.58L10.24,11.93L11.66,13.34L18,7Z","mdi-check-circle":"M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z","mdi-check-circle-outline":"M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z","mdi-checkbox-blank-circle-outline":"M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z","mdi-checkbox-marked-circle-outline":"M20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4C12.76,4 13.5,4.11 14.2,4.31L15.77,2.74C14.61,2.26 13.34,2 12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12M7.91,10.08L6.5,11.5L11,16L21,6L19.59,4.58L11,13.17L7.91,10.08Z","mdi-checkbox-multiple-blank-outline":"M20,16V4H8V16H20M22,16A2,2 0 0,1 20,18H8C6.89,18 6,17.1 6,16V4C6,2.89 6.89,2 8,2H20A2,2 0 0,1 22,4V16M16,20V22H4A2,2 0 0,1 2,20V7H4V20H16Z","mdi-checkbox-multiple-marked-circle-outline":"M14,2A8,8 0 0,0 6,10A8,8 0 0,0 14,18A8,8 0 0,0 22,10H20C20,13.32 17.32,16 14,16A6,6 0 0,1 8,10A6,6 0 0,1 14,4C14.43,4 14.86,4.05 15.27,4.14L16.88,2.54C15.96,2.18 15,2 14,2M20.59,3.58L14,10.17L11.62,7.79L10.21,9.21L14,13L22,5M4.93,5.82C3.08,7.34 2,9.61 2,12A8,8 0 0,0 10,20C10.64,20 11.27,19.92 11.88,19.77C10.12,19.38 8.5,18.5 7.17,17.29C5.22,16.25 4,14.21 4,12C4,11.7 4.03,11.41 4.07,11.11C4.03,10.74 4,10.37 4,10C4,8.56 4.32,7.13 4.93,5.82Z","mdi-checkbox-multiple-marked-outline":"M20,16V10H22V16A2,2 0 0,1 20,18H8C6.89,18 6,17.1 6,16V4C6,2.89 6.89,2 8,2H16V4H8V16H20M10.91,7.08L14,10.17L20.59,3.58L22,5L14,13L9.5,8.5L10.91,7.08M16,20V22H4A2,2 0 0,1 2,20V7H4V20H16Z","mdi-chevron-double-left":"M18.41,7.41L17,6L11,12L17,18L18.41,16.59L13.83,12L18.41,7.41M12.41,7.41L11,6L5,12L11,18L12.41,16.59L7.83,12L12.41,7.41Z","mdi-chevron-double-right":"M5.59,7.41L7,6L13,12L7,18L5.59,16.59L10.17,12L5.59,7.41M11.59,7.41L13,6L19,12L13,18L11.59,16.59L16.17,12L11.59,7.41Z","mdi-chevron-down":"M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z","mdi-chevron-left":"M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z","mdi-chevron-right":"M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z","mdi-chevron-up":"M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z","mdi-circle-outline":"M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z","mdi-circle-small":"M12,10A2,2 0 0,0 10,12C10,13.11 10.9,14 12,14C13.11,14 14,13.11 14,12A2,2 0 0,0 12,10Z","mdi-clipboard-check-outline":"M19,3H14.82C14.4,1.84 13.3,1 12,1C10.7,1 9.6,1.84 9.18,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M12,3A1,1 0 0,1 13,4A1,1 0 0,1 12,5A1,1 0 0,1 11,4A1,1 0 0,1 12,3M7,7H17V5H19V19H5V5H7V7M7.5,13.5L9,12L11,14L15.5,9.5L17,11L11,17L7.5,13.5Z","mdi-clipboard-list-outline":"M19 3H14.82C14.4 1.84 13.3 1 12 1S9.6 1.84 9.18 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M12 3C12.55 3 13 3.45 13 4S12.55 5 12 5 11 4.55 11 4 11.45 3 12 3M7 7H17V5H19V19H5V5H7V7M12 17V15H17V17H12M12 11V9H17V11H12M8 12V9H7V8H9V12H8M9.25 14C9.66 14 10 14.34 10 14.75C10 14.95 9.92 15.14 9.79 15.27L8.12 17H10V18H7V17.08L9 15H7V14H9.25","mdi-clock-end":"M12,1C8.14,1 5,4.14 5,8A7,7 0 0,0 12,15C15.86,15 19,11.87 19,8C19,4.14 15.86,1 12,1M12,3.15C14.67,3.15 16.85,5.32 16.85,8C16.85,10.68 14.67,12.85 12,12.85A4.85,4.85 0 0,1 7.15,8A4.85,4.85 0 0,1 12,3.15M11,5V8.69L14.19,10.53L14.94,9.23L12.5,7.82V5M15,16V19H3V21H15V24L19,20M19,20V24H21V16H19","mdi-clock-outline":"M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z","mdi-clock-start":"M12,1C8.14,1 5,4.14 5,8A7,7 0 0,0 12,15C15.86,15 19,11.87 19,8C19,4.14 15.86,1 12,1M12,3.15C14.67,3.15 16.85,5.32 16.85,8C16.85,10.68 14.67,12.85 12,12.85A4.85,4.85 0 0,1 7.15,8A4.85,4.85 0 0,1 12,3.15M11,5V8.69L14.19,10.53L14.94,9.23L12.5,7.82V5M4,16V24H6V21H18V24L22,20L18,16V19H6V16","mdi-close":"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z","mdi-close-circle-outline":"M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2C6.47,2 2,6.47 2,12C2,17.53 6.47,22 12,22C17.53,22 22,17.53 22,12C22,6.47 17.53,2 12,2M14.59,8L12,10.59L9.41,8L8,9.41L10.59,12L8,14.59L9.41,16L12,13.41L14.59,16L16,14.59L13.41,12L16,9.41L14.59,8Z","mdi-cloud-check-outline":"M13 19C13 19.34 13.04 19.67 13.09 20H6.5C5 20 3.69 19.5 2.61 18.43C1.54 17.38 1 16.09 1 14.58C1 13.28 1.39 12.12 2.17 11.1S4 9.43 5.25 9.15C5.67 7.62 6.5 6.38 7.75 5.43S10.42 4 12 4C13.95 4 15.6 4.68 16.96 6.04C18.32 7.4 19 9.05 19 11C20.15 11.13 21.1 11.63 21.86 12.5C22.37 13.07 22.7 13.71 22.86 14.42C21.82 13.54 20.5 13 19 13C18.89 13 18.79 13 18.68 13C18.62 13 18.56 13 18.5 13H17V11C17 9.62 16.5 8.44 15.54 7.46C14.56 6.5 13.38 6 12 6S9.44 6.5 8.46 7.46C7.5 8.44 7 9.62 7 11H6.5C5.53 11 4.71 11.34 4.03 12.03C3.34 12.71 3 13.53 3 14.5S3.34 16.29 4.03 17C4.71 17.66 5.53 18 6.5 18H13.09C13.04 18.33 13 18.66 13 19M17.75 19.43L16.16 17.84L15 19L17.75 22L22.5 17.25L21.34 15.84L17.75 19.43Z","mdi-cloud-download":"M6.5 20Q4.22 20 2.61 18.43 1 16.85 1 14.58 1 12.63 2.17 11.1 3.35 9.57 5.25 9.15 5.83 7.13 7.39 5.75 8.95 4.38 11 4.08V12.15L9.4 10.6L8 12L12 16L16 12L14.6 10.6L13 12.15V4.08Q15.58 4.43 17.29 6.39 19 8.35 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 17.38 21.69 18.69 20.38 20 18.5 20Z","mdi-cloud-download-outline":"M6.5 20Q4.22 20 2.61 18.43 1 16.85 1 14.58 1 12.63 2.17 11.1 3.35 9.57 5.25 9.15 5.68 7.35 7.38 5.73 9.07 4.1 11 4.1 11.83 4.1 12.41 4.69 13 5.28 13 6.1V12.15L14.6 10.6L16 12L12 16L8 12L9.4 10.6L11 12.15V6.1Q9.1 6.45 8.05 7.94 7 9.43 7 11H6.5Q5.05 11 4.03 12.03 3 13.05 3 14.5 3 15.95 4.03 17 5.05 18 6.5 18H18.5Q19.55 18 20.27 17.27 21 16.55 21 15.5 21 14.45 20.27 13.73 19.55 13 18.5 13H17V11Q17 9.8 16.45 8.76 15.9 7.73 15 7V4.68Q16.85 5.55 17.93 7.26 19 9 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 17.38 21.69 18.69 20.38 20 18.5 20M12 11.05Z","mdi-cloud-off-outline":"M19.8 22.6L17.15 20H6.5Q4.2 20 2.6 18.4T1 14.5Q1 12.58 2.19 11.08 3.38 9.57 5.25 9.15 5.33 8.95 5.4 8.76 5.5 8.57 5.55 8.35L1.4 4.2L2.8 2.8L21.2 21.2M6.5 18H15.15L7.1 9.95Q7.05 10.23 7.03 10.5 7 10.73 7 11H6.5Q5.05 11 4.03 12.03 3 13.05 3 14.5 3 15.95 4.03 17 5.05 18 6.5 18M11.13 14M21.6 18.75L20.15 17.35Q20.58 17 20.79 16.54 21 16.08 21 15.5 21 14.45 20.27 13.73 19.55 13 18.5 13H17V11Q17 8.93 15.54 7.46 14.08 6 12 6 11.33 6 10.7 6.16 10.07 6.33 9.5 6.68L8.05 5.23Q8.93 4.63 9.91 4.31 10.9 4 12 4 14.93 4 16.96 6.04 19 8.07 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 16.5 22.63 17.31 22.25 18.15 21.6 18.75M14.83 12.03Z","mdi-cloud-outline":"M6.5 20Q4.22 20 2.61 18.43 1 16.85 1 14.58 1 12.63 2.17 11.1 3.35 9.57 5.25 9.15 5.88 6.85 7.75 5.43 9.63 4 12 4 14.93 4 16.96 6.04 19 8.07 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 17.38 21.69 18.69 20.38 20 18.5 20M6.5 18H18.5Q19.55 18 20.27 17.27 21 16.55 21 15.5 21 14.45 20.27 13.73 19.55 13 18.5 13H17V11Q17 8.93 15.54 7.46 14.08 6 12 6 9.93 6 8.46 7.46 7 8.93 7 11H6.5Q5.05 11 4.03 12.03 3 13.05 3 14.5 3 15.95 4.03 17 5.05 18 6.5 18M12 12Z","mdi-cloud-search-outline":"M21.86 12.5C21.1 11.63 20.15 11.13 19 11C19 9.05 18.32 7.4 16.96 6.04C15.6 4.68 13.95 4 12 4C10.42 4 9 4.47 7.75 5.43S5.67 7.62 5.25 9.15C4 9.43 2.96 10.08 2.17 11.1S1 13.28 1 14.58C1 16.09 1.54 17.38 2.61 18.43C3.69 19.5 5 20 6.5 20H18.5C19.75 20 20.81 19.56 21.69 18.69C22.56 17.81 23 16.75 23 15.5C23 14.35 22.62 13.35 21.86 12.5M20.27 17.27C19.79 17.76 19.2 18 18.5 18H6.5C5.53 18 4.71 17.66 4.03 17C3.34 16.29 3 15.47 3 14.5S3.34 12.71 4.03 12.03C4.71 11.34 5.53 11 6.5 11H7C7 9.62 7.5 8.44 8.46 7.46C9.44 6.5 10.62 6 12 6S14.56 6.5 15.54 7.46C16.5 8.44 17 9.62 17 11V13H18.5C19.2 13 19.79 13.24 20.27 13.73S21 14.8 21 15.5 20.76 16.79 20.27 17.27M16 12C16 9.79 14.21 8 12 8S8 9.79 8 12 9.79 16 12 16C12.74 16 13.43 15.79 14 15.43L16.57 18L18 16.57L15.43 14C15.79 13.43 16 12.74 16 12M12 14C10.9 14 10 13.11 10 12S10.9 10 12 10 14 10.9 14 12 13.11 14 12 14Z","mdi-cloud-sync-outline":"M13.03 18C13.08 18.7 13.24 19.38 13.5 20H6.5C5 20 3.69 19.5 2.61 18.43C1.54 17.38 1 16.09 1 14.58C1 13.28 1.39 12.12 2.17 11.1S4 9.43 5.25 9.15C5.67 7.62 6.5 6.38 7.75 5.43S10.42 4 12 4C13.95 4 15.6 4.68 16.96 6.04C18.32 7.4 19 9.05 19 11C19.04 11 19.07 11 19.1 11C18.36 11.07 17.65 11.23 17 11.5V11C17 9.62 16.5 8.44 15.54 7.46C14.56 6.5 13.38 6 12 6S9.44 6.5 8.46 7.46C7.5 8.44 7 9.62 7 11H6.5C5.53 11 4.71 11.34 4.03 12.03C3.34 12.71 3 13.53 3 14.5S3.34 16.29 4.03 17C4.71 17.66 5.53 18 6.5 18H13.03M19 13.5V12L16.75 14.25L19 16.5V15C20.38 15 21.5 16.12 21.5 17.5C21.5 17.9 21.41 18.28 21.24 18.62L22.33 19.71C22.75 19.08 23 18.32 23 17.5C23 15.29 21.21 13.5 19 13.5M19 20C17.62 20 16.5 18.88 16.5 17.5C16.5 17.1 16.59 16.72 16.76 16.38L15.67 15.29C15.25 15.92 15 16.68 15 17.5C15 19.71 16.79 21.5 19 21.5V23L21.25 20.75L19 18.5V20Z","mdi-cloud-upload-outline":"M6.5 20Q4.22 20 2.61 18.43 1 16.85 1 14.58 1 12.63 2.17 11.1 3.35 9.57 5.25 9.15 5.88 6.85 7.75 5.43 9.63 4 12 4 14.93 4 16.96 6.04 19 8.07 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 17.38 21.69 18.69 20.38 20 18.5 20H13Q12.18 20 11.59 19.41 11 18.83 11 18V12.85L9.4 14.4L8 13L12 9L16 13L14.6 14.4L13 12.85V18H18.5Q19.55 18 20.27 17.27 21 16.55 21 15.5 21 14.45 20.27 13.73 19.55 13 18.5 13H17V11Q17 8.93 15.54 7.46 14.08 6 12 6 9.93 6 8.46 7.46 7 8.93 7 11H6.5Q5.05 11 4.03 12.03 3 13.05 3 14.5 3 15.95 4.03 17 5.05 18 6.5 18H9V20M12 13Z","mdi-cog-outline":"M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M10,22C9.75,22 9.54,21.82 9.5,21.58L9.13,18.93C8.5,18.68 7.96,18.34 7.44,17.94L4.95,18.95C4.73,19.03 4.46,18.95 4.34,18.73L2.34,15.27C2.21,15.05 2.27,14.78 2.46,14.63L4.57,12.97L4.5,12L4.57,11L2.46,9.37C2.27,9.22 2.21,8.95 2.34,8.73L4.34,5.27C4.46,5.05 4.73,4.96 4.95,5.05L7.44,6.05C7.96,5.66 8.5,5.32 9.13,5.07L9.5,2.42C9.54,2.18 9.75,2 10,2H14C14.25,2 14.46,2.18 14.5,2.42L14.87,5.07C15.5,5.32 16.04,5.66 16.56,6.05L19.05,5.05C19.27,4.96 19.54,5.05 19.66,5.27L21.66,8.73C21.79,8.95 21.73,9.22 21.54,9.37L19.43,11L19.5,12L19.43,13L21.54,14.63C21.73,14.78 21.79,15.05 21.66,15.27L19.66,18.73C19.54,18.95 19.27,19.04 19.05,18.95L16.56,17.95C16.04,18.34 15.5,18.68 14.87,18.93L14.5,21.58C14.46,21.82 14.25,22 14,22H10M11.25,4L10.88,6.61C9.68,6.86 8.62,7.5 7.85,8.39L5.44,7.35L4.69,8.65L6.8,10.2C6.4,11.37 6.4,12.64 6.8,13.8L4.68,15.36L5.43,16.66L7.86,15.62C8.63,16.5 9.68,17.14 10.87,17.38L11.24,20H12.76L13.13,17.39C14.32,17.14 15.37,16.5 16.14,15.62L18.57,16.66L19.32,15.36L17.2,13.81C17.6,12.64 17.6,11.37 17.2,10.2L19.31,8.65L18.56,7.35L16.15,8.39C15.38,7.5 14.32,6.86 13.12,6.62L12.75,4H11.25Z","mdi-compass-outline":"M7,17L10.2,10.2L17,7L13.8,13.8L7,17M12,11.1A0.9,0.9 0 0,0 11.1,12A0.9,0.9 0 0,0 12,12.9A0.9,0.9 0 0,0 12.9,12A0.9,0.9 0 0,0 12,11.1M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4Z","mdi-connection":"M21.4 7.5C22.2 8.3 22.2 9.6 21.4 10.3L18.6 13.1L10.8 5.3L13.6 2.5C14.4 1.7 15.7 1.7 16.4 2.5L18.2 4.3L21.2 1.3L22.6 2.7L19.6 5.7L21.4 7.5M15.6 13.3L14.2 11.9L11.4 14.7L9.3 12.6L12.1 9.8L10.7 8.4L7.9 11.2L6.4 9.8L3.6 12.6C2.8 13.4 2.8 14.7 3.6 15.4L5.4 17.2L1.4 21.2L2.8 22.6L6.8 18.6L8.6 20.4C9.4 21.2 10.7 21.2 11.4 20.4L14.2 17.6L12.8 16.2L15.6 13.3Z","mdi-content-copy":"M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z","mdi-content-save-outline":"M17 3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V7L17 3M19 19H5V5H16.17L19 7.83V19M12 12C10.34 12 9 13.34 9 15S10.34 18 12 18 15 16.66 15 15 13.66 12 12 12M6 6H15V10H6V6Z","mdi-cookie-outline":"M20.87 10.5C20.6 10 20 10 20 10H18V9C18 8 17 8 17 8H15V7C15 6 14 6 14 6H13V4C13 3 12 3 12 3C7.03 3 3 7.03 3 12C3 16.97 7.03 21 12 21C16.97 21 21 16.97 21 12C21 11.5 20.96 11 20.87 10.5M11.32 18.96C12 18.82 12.5 18.22 12.5 17.5C12.5 16.67 11.83 16 11 16S9.5 16.67 9.5 17.5C9.5 18 9.76 18.47 10.16 18.74C7.54 18.04 5.5 15.81 5.09 13.12C5 12.61 5 12.11 5 11.62C5.07 12.39 5.71 13 6.5 13C7.33 13 8 12.33 8 11.5S7.33 10 6.5 10C5.82 10 5.25 10.46 5.07 11.08C5.47 8 7.91 5.5 11 5.07V6.5C11 7.33 11.67 8 12.5 8H13V8.5C13 9.33 13.67 10 14.5 10H16V10.5C16 11.33 16.67 12 17.5 12H19C19 16.08 15.5 19.36 11.32 18.96M9.5 9C8.67 9 8 8.33 8 7.5S8.67 6 9.5 6 11 6.67 11 7.5 10.33 9 9.5 9M13 12.5C13 13.33 12.33 14 11.5 14S10 13.33 10 12.5 10.67 11 11.5 11 13 11.67 13 12.5M18 14.5C18 15.33 17.33 16 16.5 16S15 15.33 15 14.5 15.67 13 16.5 13 18 13.67 18 14.5Z","mdi-cpu64-bit":"M9,3V5H7A2,2 0 0,0 5,7V9H3V11H5V13H3V15H5V17A2,2 0 0,0 7,19H9V21H11V19H13V21H15V19H17A2,2 0 0,0 19,17V15H21V13H19V11H21V9H19V7A2,2 0 0,0 17,5H15V3H13V5H11V3M8,9H11.5V10.5H8.5V11.25H10.5A1,1 0 0,1 11.5,12.25V14A1,1 0 0,1 10.5,15H8A1,1 0 0,1 7,14V10A1,1 0 0,1 8,9M12.5,9H14V11H15.5V9H17V15H15.5V12.5H12.5M8.5,12.75V13.5H10V12.75","mdi-database-check-outline":"M20 13.09V7C20 4.79 16.42 3 12 3S4 4.79 4 7V17C4 19.21 7.59 21 12 21C12.46 21 12.9 21 13.33 20.94C13.12 20.33 13 19.68 13 19L13 18.95C12.68 19 12.35 19 12 19C8.13 19 6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16C12.65 16 13.27 15.96 13.88 15.89C14.93 14.16 16.83 13 19 13C19.34 13 19.67 13.04 20 13.09M18 12.45C16.7 13.4 14.42 14 12 14S7.3 13.4 6 12.45V9.64C7.47 10.47 9.61 11 12 11S16.53 10.47 18 9.64V12.45M12 9C8.13 9 6 7.5 6 7S8.13 5 12 5 18 6.5 18 7 15.87 9 12 9M22.5 17.25L17.75 22L15 19L16.16 17.84L17.75 19.43L21.34 15.84L22.5 17.25Z","mdi-database-cog-outline":"M12 14C9.58 14 7.3 13.4 6 12.45V9.64C7.47 10.47 9.61 11 12 11S16.53 10.47 18 9.64V12.08C18.33 12.03 18.66 12 19 12C19.34 12 19.67 12.03 20 12.08V7C20 4.79 16.42 3 12 3S4 4.79 4 7V17C4 19.21 7.59 21 12 21C12.1 21 12.2 21 12.29 21C12.11 20.36 12 19.69 12 19C8.13 19 6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16C12.24 16 12.47 16 12.7 15.97C13.1 15.14 13.65 14.41 14.32 13.81C13.58 13.93 12.8 14 12 14M12 5C15.87 5 18 6.5 18 7S15.87 9 12 9 6 7.5 6 7 8.13 5 12 5M22.7 19.6V18.6L23.8 17.8C23.9 17.7 24 17.6 23.9 17.5L22.9 15.8C22.9 15.7 22.7 15.7 22.6 15.7L21.4 16.2C21.1 16 20.8 15.8 20.5 15.7L20.3 14.4C20.3 14.3 20.2 14.2 20.1 14.2H18.1C17.9 14.2 17.8 14.3 17.8 14.4L17.6 15.7C17.3 15.9 17.1 16 16.8 16.2L15.6 15.7C15.5 15.7 15.4 15.7 15.3 15.8L14.3 17.5C14.3 17.6 14.3 17.7 14.4 17.8L15.5 18.6V19.6L14.4 20.4C14.3 20.5 14.2 20.6 14.3 20.7L15.3 22.4C15.4 22.5 15.5 22.5 15.6 22.5L16.8 22C17 22.2 17.3 22.4 17.6 22.5L17.8 23.8C17.9 23.9 18 24 18.1 24H20.1C20.2 24 20.3 23.9 20.3 23.8L20.5 22.5C20.8 22.3 21 22.2 21.3 22L22.5 22.4C22.6 22.4 22.7 22.4 22.8 22.3L23.8 20.6C23.9 20.5 23.9 20.4 23.8 20.4L22.7 19.6M19 20.5C18.2 20.5 17.5 19.8 17.5 19S18.2 17.5 19 17.5 20.5 18.2 20.5 19 19.8 20.5 19 20.5Z","mdi-database-off-outline":"M2.39 1.73L1.11 3L4.21 6.1C4.08 6.39 4 6.69 4 7V17C4 19.21 7.59 21 12 21C14.3 21 16.38 20.5 17.84 19.73L20.84 22.73L22.11 21.46L2.39 1.73M6 9.64C6.76 10.07 7.7 10.42 8.76 10.65L12.11 14C12.07 14 12.04 14 12 14C9.58 14 7.3 13.4 6 12.45V9.64M12 19C8.13 19 6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16C12.68 16 13.34 15.95 14 15.87L16.34 18.23C15.33 18.65 13.87 19 12 19M8.64 5.44L7.06 3.86C8.42 3.33 10.13 3 12 3C16.42 3 20 4.79 20 7V16.8L18 14.8V14.77L18 14.78L16.45 13.25C17.05 13.03 17.58 12.76 18 12.45V9.64C16.97 10.22 15.61 10.65 14.06 10.86L12.19 9C15.94 8.94 18 7.5 18 7C18 6.5 15.87 5 12 5C10.66 5 9.54 5.18 8.64 5.44Z","mdi-database-outline":"M12 3C7.58 3 4 4.79 4 7V17C4 19.21 7.59 21 12 21S20 19.21 20 17V7C20 4.79 16.42 3 12 3M18 17C18 17.5 15.87 19 12 19S6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16S16.39 15.55 18 14.77V17M18 12.45C16.7 13.4 14.42 14 12 14C9.58 14 7.3 13.4 6 12.45V9.64C7.47 10.47 9.61 11 12 11C14.39 11 16.53 10.47 18 9.64V12.45M12 9C8.13 9 6 7.5 6 7S8.13 5 12 5C15.87 5 18 6.5 18 7S15.87 9 12 9Z","mdi-database-plus-outline":"M20 13.09V7C20 4.79 16.42 3 12 3S4 4.79 4 7V17C4 19.21 7.59 21 12 21C12.46 21 12.9 21 13.33 20.94C13.12 20.33 13 19.68 13 19L13 18.95C12.68 19 12.35 19 12 19C8.13 19 6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16C12.65 16 13.27 15.96 13.88 15.89C14.93 14.16 16.83 13 19 13C19.34 13 19.67 13.04 20 13.09M18 12.45C16.7 13.4 14.42 14 12 14S7.3 13.4 6 12.45V9.64C7.47 10.47 9.61 11 12 11S16.53 10.47 18 9.64V12.45M12 9C8.13 9 6 7.5 6 7S8.13 5 12 5 18 6.5 18 7 15.87 9 12 9M23 18V20H20V23H18V20H15V18H18V15H20V18H23Z","mdi-database-search-outline":"M11 18.95C7.77 18.72 6 17.45 6 17V14.77C7.13 15.32 8.5 15.69 10 15.87C10 15.21 10.04 14.54 10.21 13.89C8.5 13.67 6.97 13.16 6 12.45V9.64C7.43 10.45 9.5 10.97 11.82 11C11.85 10.97 11.87 10.93 11.9 10.9C14.1 8.71 17.5 8.41 20 10.03V7C20 4.79 16.42 3 12 3S4 4.79 4 7V17C4 19.21 7.59 21 12 21C12.34 21 12.68 21 13 20.97C12.62 20.72 12.24 20.44 11.9 20.1C11.55 19.74 11.25 19.36 11 18.95M12 5C15.87 5 18 6.5 18 7S15.87 9 12 9 6 7.5 6 7 8.13 5 12 5M20.31 17.9C20.75 17.21 21 16.38 21 15.5C21 13 19 11 16.5 11S12 13 12 15.5 14 20 16.5 20C17.37 20 18.19 19.75 18.88 19.32L22 22.39L23.39 21L20.31 17.9M16.5 18C15.12 18 14 16.88 14 15.5S15.12 13 16.5 13 19 14.12 19 15.5 17.88 18 16.5 18Z","mdi-database-sync-outline":"M12 16C12.41 16 12.81 15.97 13.21 15.94C13.4 15.18 13.72 14.46 14.16 13.83C13.47 13.94 12.74 14 12 14C9.58 14 7.3 13.4 6 12.45V9.64C7.47 10.47 9.61 11 12 11S16.53 10.47 18 9.64V11.19C18.5 11.07 19 11 19.55 11C19.7 11 19.85 11 20 11.03V7C20 4.79 16.42 3 12 3S4 4.79 4 7V17C4 19.21 7.59 21 12 21C12.66 21 13.31 20.96 13.92 20.88C13.57 20.29 13.31 19.64 13.16 18.94C12.79 19 12.41 19 12 19C8.13 19 6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16M12 5C15.87 5 18 6.5 18 7S15.87 9 12 9 6 7.5 6 7 8.13 5 12 5M23 17.5C23 18.32 22.75 19.08 22.33 19.71L21.24 18.62C21.41 18.28 21.5 17.9 21.5 17.5C21.5 16.12 20.38 15 19 15V16.5L16.75 14.25L19 12V13.5C21.21 13.5 23 15.29 23 17.5M19 18.5L21.25 20.75L19 23V21.5C16.79 21.5 15 19.71 15 17.5C15 16.68 15.25 15.92 15.67 15.29L16.76 16.38C16.59 16.72 16.5 17.1 16.5 17.5C16.5 18.88 17.62 20 19 20V18.5Z","mdi-delete-sweep-outline":"M15,16H19V18H15V16M15,8H22V10H15V8M15,12H21V14H15V12M11,10V18H5V10H11M13,8H3V18A2,2 0 0,0 5,20H11A2,2 0 0,0 13,18V8M14,5H11L10,4H6L5,5H2V7H14V5Z","mdi-disc":"M12,14C10.89,14 10,13.1 10,12C10,10.89 10.89,10 12,10C13.11,10 14,10.89 14,12A2,2 0 0,1 12,14M12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4Z","mdi-domain":"M18,15H16V17H18M18,11H16V13H18M20,19H12V17H14V15H12V13H14V11H12V9H20M10,7H8V5H10M10,11H8V9H10M10,15H8V13H10M10,19H8V17H10M6,7H4V5H6M6,11H4V9H6M6,15H4V13H6M6,19H4V17H6M12,7V3H2V21H22V7H12Z","mdi-dots-grid":"M12 16C13.1 16 14 16.9 14 18S13.1 20 12 20 10 19.1 10 18 10.9 16 12 16M12 10C13.1 10 14 10.9 14 12S13.1 14 12 14 10 13.1 10 12 10.9 10 12 10M12 4C13.1 4 14 4.9 14 6S13.1 8 12 8 10 7.1 10 6 10.9 4 12 4M6 16C7.1 16 8 16.9 8 18S7.1 20 6 20 4 19.1 4 18 4.9 16 6 16M6 10C7.1 10 8 10.9 8 12S7.1 14 6 14 4 13.1 4 12 4.9 10 6 10M6 4C7.1 4 8 4.9 8 6S7.1 8 6 8 4 7.1 4 6 4.9 4 6 4M18 16C19.1 16 20 16.9 20 18S19.1 20 18 20 16 19.1 16 18 16.9 16 18 16M18 10C19.1 10 20 10.9 20 12S19.1 14 18 14 16 13.1 16 12 16.9 10 18 10M18 4C19.1 4 20 4.9 20 6S19.1 8 18 8 16 7.1 16 6 16.9 4 18 4Z","mdi-dots-vertical":"M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z","mdi-download":"M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z","mdi-download-box-outline":"M8 17V15H16V17H8M16 10L12 14L8 10H10.5V7H13.5V10H16M5 3H19C20.11 3 21 3.9 21 5V19C21 20.11 20.11 21 19 21H5C3.9 21 3 20.11 3 19V5C3 3.9 3.9 3 5 3M5 5V19H19V5H5Z","mdi-download-network-outline":"M15,20A1,1 0 0,0 14,19H13V17H17A2,2 0 0,0 19,15V5A2,2 0 0,0 17,3H7A2,2 0 0,0 5,5V15A2,2 0 0,0 7,17H11V19H10A1,1 0 0,0 9,20H2V22H9A1,1 0 0,0 10,23H14A1,1 0 0,0 15,22H22V20H15M7,15V5H17V15H7M12,14L16,10H13V6H11V10H8L12,14Z","mdi-download-off-outline":"M22.11 21.46L2.39 1.73L1.11 3L7.11 9H5L12 16L13.06 14.95L16.11 18H5V20H18.11L20.84 22.73L22.11 21.46M11 5H13V9.8L15.6 12.4L19 9H15V3H9V5.8L11 7.8V5Z","mdi-download-outline":"M13,5V11H14.17L12,13.17L9.83,11H11V5H13M15,3H9V9H5L12,16L19,9H15V3M19,18H5V20H19V18Z","mdi-drag-vertical":"M9,3H11V5H9V3M13,3H15V5H13V3M9,7H11V9H9V7M13,7H15V9H13V7M9,11H11V13H9V11M13,11H15V13H13V11M9,15H11V17H9V15M13,15H15V17H13V15M9,19H11V21H9V19M13,19H15V21H13V19Z","mdi-earth":"M17.9,17.39C17.64,16.59 16.89,16 16,16H15V13A1,1 0 0,0 14,12H8V10H10A1,1 0 0,0 11,9V7H13A2,2 0 0,0 15,5V4.59C17.93,5.77 20,8.64 20,12C20,14.08 19.2,15.97 17.9,17.39M11,19.93C7.05,19.44 4,16.08 4,12C4,11.38 4.08,10.78 4.21,10.21L9,15V16A2,2 0 0,0 11,18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z","mdi-eye-check-outline":"M23.5,17L18.5,22L15,18.5L16.5,17L18.5,19L22,15.5L23.5,17M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.75,12.65 22.44,13.26 22.08,13.85C21.5,13.5 20.86,13.25 20.18,13.12L20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12C4.83,15.36 8.24,17.5 12,17.5L13.21,17.43C13.07,17.93 13,18.46 13,19V19.46L12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5Z","mdi-eye-off-outline":"M2,5.27L3.28,4L20,20.72L18.73,22L15.65,18.92C14.5,19.3 13.28,19.5 12,19.5C7,19.5 2.73,16.39 1,12C1.69,10.24 2.79,8.69 4.19,7.46L2,5.27M12,9A3,3 0 0,1 15,12C15,12.35 14.94,12.69 14.83,13L11,9.17C11.31,9.06 11.65,9 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.18,14.08 20.79,15.88 19,17.19L17.58,15.76C18.94,14.82 20.06,13.54 20.82,12C19.17,8.64 15.76,6.5 12,6.5C10.91,6.5 9.84,6.68 8.84,7L7.3,5.47C8.74,4.85 10.33,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C12.69,17.5 13.37,17.43 14,17.29L11.72,15C10.29,14.85 9.15,13.71 9,12.28L5.6,8.87C4.61,9.72 3.78,10.78 3.18,12Z","mdi-eye-outline":"M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z","mdi-file-cancel-outline":"M14,2L20,8V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2H14M18,20V9H13V4H6V20H18M11.5,10C14,10 16,12 16,14.5C16,17 14,19 11.5,19C9,19 7,17 7,14.5C7,12 9,10 11.5,10M11.5,11.5C10.94,11.5 10.42,11.65 10,11.92L14.08,16C14.35,15.58 14.5,15.06 14.5,14.5A3,3 0 0,0 11.5,11.5M8.5,14.5A3,3 0 0,0 11.5,17.5C12.06,17.5 12.58,17.35 13,17.08L8.92,13C8.65,13.42 8.5,13.94 8.5,14.5Z","mdi-file-chart-outline":"M14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2M18 20H6V4H13V9H18V20M9 13V19H7V13H9M15 15V19H17V15H15M11 11V19H13V11H11Z","mdi-file-code-outline":"M14 2H6C4.89 2 4 2.9 4 4V20C4 21.11 4.89 22 6 22H18C19.11 22 20 21.11 20 20V8L14 2M18 20H6V4H13V9H18V20M9.54 15.65L11.63 17.74L10.35 19L7 15.65L10.35 12.3L11.63 13.56L9.54 15.65M17 15.65L13.65 19L12.38 17.74L14.47 15.65L12.38 13.56L13.65 12.3L17 15.65Z","mdi-file-compare":"M10,18H6V16H10V18M10,14H6V12H10V14M10,1V2H6C4.89,2 4,2.89 4,4V20A2,2 0 0,0 6,22H10V23H12V1H10M20,8V20C20,21.11 19.11,22 18,22H14V20H18V11H14V9H18.5L14,4.5V2L20,8M16,14H14V12H16V14M16,18H14V16H16V18Z","mdi-file-document-outline":"M6,2A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2H6M6,4H13V9H18V20H6V4M8,12V14H16V12H8M8,16V18H13V16H8Z","mdi-file-edit-outline":"M10 20H6V4H13V9H18V12.1L20 10.1V8L14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H10V20M20.2 13C20.3 13 20.5 13.1 20.6 13.2L21.9 14.5C22.1 14.7 22.1 15.1 21.9 15.3L20.9 16.3L18.8 14.2L19.8 13.2C19.9 13.1 20 13 20.2 13M20.2 16.9L14.1 23H12V20.9L18.1 14.8L20.2 16.9Z","mdi-file-image-outline":"M14,2L20,8V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2H14M18,20V9H13V4H6V20H18M17,13V19H7L12,14L14,16M10,10.5A1.5,1.5 0 0,1 8.5,12A1.5,1.5 0 0,1 7,10.5A1.5,1.5 0 0,1 8.5,9A1.5,1.5 0 0,1 10,10.5Z","mdi-file-link-outline":"M14 2H6C4.89 2 4 2.9 4 4V20C4 21.11 4.89 22 6 22H18C19.11 22 20 21.11 20 20V8L14 2M18 20H6V4H13V9H18V20M11 19H10.75C9.45 19 7 18.22 7 15.25S9.45 11.5 10.75 11.5H11V13H10.75C10.38 13 8.5 13.13 8.5 15.25C8.5 17.44 10.5 17.5 10.75 17.5H11V19M14 16H10V14.5H14V16M13 11.5H13.25C14.55 11.5 17 12.28 17 15.25S14.55 19 13.25 19H13V17.5H13.25C13.62 17.5 15.5 17.37 15.5 15.25C15.5 13.06 13.5 13 13.25 13H13V11.5Z","mdi-file-move-outline":"M14 2H6C4.9 2 4 2.9 4 4V20C4 20.41 4.12 20.8 4.34 21.12C4.41 21.23 4.5 21.33 4.59 21.41C4.95 21.78 5.45 22 6 22H13.53C13 21.42 12.61 20.75 12.35 20H6V4H13V9H18V12C18.7 12 19.37 12.12 20 12.34V8L14 2M18 23L23 18.5L20 15.8L18 14V17H14V20H18V23Z","mdi-file-multiple-outline":"M16 0H8C6.9 0 6 .9 6 2V18C6 19.1 6.9 20 8 20H20C21.1 20 22 19.1 22 18V6L16 0M20 18H8V2H15V7H20V18M4 4V22H20V24H4C2.9 24 2 23.1 2 22V4H4Z","mdi-file-outline":"M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z","mdi-file-plus-outline":"M13.81 22H6C4.89 22 4 21.11 4 20V4C4 2.9 4.89 2 6 2H14L20 8V13.09C19.67 13.04 19.34 13 19 13S18.33 13.04 18 13.09V9H13V4H6V20H13.09C13.21 20.72 13.46 21.39 13.81 22M23 18H20V15H18V18H15V20H18V23H20V20H23V18Z","mdi-file-replace-outline":"M14,3L12,1H4A2,2 0 0,0 2,3V15A2,2 0 0,0 4,17H11V19L15,16L11,13V15H4V3H14M21,10V21A2,2 0 0,1 19,23H8A2,2 0 0,1 6,21V19H8V21H19V12H14V7H8V13H6V7A2,2 0 0,1 8,5H16L21,10Z","mdi-file-tree":"M3,3H9V7H3V3M15,10H21V14H15V10M15,17H21V21H15V17M13,13H7V18H13V20H7L5,20V9H7V11H13V13Z","mdi-file-tree-outline":"M12 13H7V18H12V20H5V10H7V11H12V13M8 4V6H4V4H8M10 2H2V8H10V2M20 11V13H16V11H20M22 9H14V15H22V9M20 18V20H16V18H20M22 16H14V22H22V16Z","mdi-file-video-outline":"M14,2L20,8V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2H14M18,20V9H13V4H6V20H18M16,18L13.5,16.3V18H8V13H13.5V14.7L16,13V18Z","mdi-filmstrip":"M18,9H16V7H18M18,13H16V11H18M18,17H16V15H18M8,9H6V7H8M8,13H6V11H8M8,17H6V15H8M18,3V5H16V3H8V5H6V3H4V21H6V19H8V21H16V19H18V21H20V3H18Z","mdi-filmstrip-box-multiple":"M4,6H2V20A2,2 0 0,0 4,22H18V20H4V6M20,2H8A2,2 0 0,0 6,4V16A2,2 0 0,0 8,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2M10,15H8V13H10V15M10,11H8V9H10V11M10,7H8V5H10V7M20,15H18V13H20V15M20,11H18V9H20V11M20,7H18V5H20V7Z","mdi-filter-check-outline":"M13 19.88C13.04 20.18 12.94 20.5 12.72 20.71C12.32 21.1 11.69 21.1 11.3 20.71L7.29 16.7C7.06 16.47 6.96 16.16 7 15.87V10.75L2.21 4.62C1.87 4.19 1.95 3.56 2.38 3.22C2.57 3.08 2.78 3 3 3H17C17.22 3 17.43 3.08 17.62 3.22C18.05 3.56 18.13 4.19 17.79 4.62L13 10.75V19.88M5.04 5L9 10.07V15.58L11 17.58V10.05L14.96 5H5.04M17.75 21L15 18L16.16 16.84L17.75 18.43L21.34 14.84L22.5 16.25L17.75 21","mdi-filter-cog-outline":"M22.77 19.32L21.7 18.5C21.72 18.33 21.74 18.17 21.74 18S21.73 17.67 21.7 17.5L22.76 16.68C22.85 16.6 22.88 16.47 22.82 16.36L21.82 14.63C21.76 14.5 21.63 14.5 21.5 14.5L20.27 15C20 14.82 19.73 14.65 19.42 14.53L19.23 13.21C19.22 13.09 19.11 13 19 13H17C16.87 13 16.76 13.09 16.74 13.21L16.55 14.53C16.25 14.66 15.96 14.82 15.7 15L14.46 14.5C14.35 14.5 14.22 14.5 14.15 14.63L13.15 16.36C13.09 16.47 13.11 16.6 13.21 16.68L14.27 17.5C14.25 17.67 14.24 17.83 14.24 18S14.25 18.33 14.27 18.5L13.21 19.32C13.12 19.4 13.09 19.53 13.15 19.64L14.15 21.37C14.21 21.5 14.34 21.5 14.46 21.5L15.7 21C15.96 21.18 16.24 21.35 16.55 21.47L16.74 22.79C16.76 22.91 16.86 23 17 23H19C19.11 23 19.22 22.91 19.24 22.79L19.43 21.47C19.73 21.34 20 21.18 20.27 21L21.5 21.5C21.63 21.5 21.76 21.5 21.83 21.37L22.83 19.64C22.89 19.53 22.86 19.4 22.77 19.32M18 19.5C17.16 19.5 16.5 18.83 16.5 18S17.17 16.5 18 16.5 19.5 17.17 19.5 18 18.83 19.5 18 19.5M17.62 3.22C17.43 3.08 17.22 3 17 3H3C2.78 3 2.57 3.08 2.38 3.22C1.95 3.56 1.87 4.19 2.21 4.62L7 10.75V15.87C6.96 16.16 7.06 16.47 7.29 16.7L11.3 20.71C11.4 20.81 11.5 20.88 11.65 20.93C11.22 20 11 19 11 18C11 16.17 11.72 14.41 13 13.1V10.75L17.79 4.62C18.13 4.19 18.05 3.56 17.62 3.22M11 10.05V17.58L9 15.58V10.06L5.04 5H14.96L11 10.05Z","mdi-filter-minus-outline":"M15 17H23V19H15V17M13 19.88C13.04 20.18 12.94 20.5 12.72 20.71C12.32 21.1 11.69 21.1 11.3 20.71L7.29 16.7C7.06 16.47 6.96 16.16 7 15.87V10.75L2.21 4.62C1.87 4.19 1.95 3.56 2.38 3.22C2.57 3.08 2.78 3 3 3V3H17V3C17.22 3 17.43 3.08 17.62 3.22C18.05 3.56 18.13 4.19 17.79 4.62L13 10.75V19.88M5.04 5L9 10.07V15.58L11 17.58V10.05L14.96 5H5.04Z","mdi-filter-multiple-outline":"M3.47 5C3.25 5 3.04 5.08 2.87 5.21C2.43 5.55 2.35 6.18 2.69 6.61L2.69 6.62L7 12.14V18.05L10.64 21.71C11 22.1 11.66 22.1 12.05 21.71L12.05 21.71C12.44 21.32 12.44 20.69 12.06 20.3L9 17.22V11.45L4.27 5.39C4.08 5.14 3.78 5 3.47 5M21.62 3.22C21.43 3.08 21.22 3 21 3H7C6.78 3 6.57 3.08 6.38 3.22C5.95 3.56 5.87 4.19 6.21 4.62L11 10.75V15.87C10.96 16.16 11.06 16.47 11.29 16.7L15.3 20.71C15.69 21.1 16.32 21.1 16.71 20.71C16.94 20.5 17.04 20.18 17 19.88V10.75L21.79 4.62C22.13 4.19 22.05 3.56 21.62 3.22M15 10.05V17.58L13 15.58V10.06L9.04 5H18.96L15 10.05Z","mdi-filter-off-outline":"M2.39 1.73L1.11 3L9 10.89V15.87C8.96 16.16 9.06 16.47 9.29 16.7L13.3 20.71C13.69 21.1 14.32 21.1 14.71 20.71C14.94 20.5 15.04 20.18 15 19.88V16.89L20.84 22.73L22.11 21.46L15 14.35V14.34L13 12.35L11 10.34L4.15 3.5L2.39 1.73M6.21 3L8.2 5H16.96L13.11 9.91L15 11.8V10.75L19.79 4.62C20.13 4.19 20.05 3.56 19.62 3.22C19.43 3.08 19.22 3 19 3H6.21M11 12.89L13 14.89V17.58L11 15.58V12.89Z","mdi-filter-outline":"M15,19.88C15.04,20.18 14.94,20.5 14.71,20.71C14.32,21.1 13.69,21.1 13.3,20.71L9.29,16.7C9.06,16.47 8.96,16.16 9,15.87V10.75L4.21,4.62C3.87,4.19 3.95,3.56 4.38,3.22C4.57,3.08 4.78,3 5,3V3H19V3C19.22,3 19.43,3.08 19.62,3.22C20.05,3.56 20.13,4.19 19.79,4.62L15,10.75V19.88M7.04,5L11,10.06V15.58L13,17.58V10.05L16.96,5H7.04Z","mdi-filter-plus-outline":"M15 17H18V14H20V17H23V19H20V22H18V19H15V17M13 19.88C13.04 20.18 12.94 20.5 12.72 20.71C12.32 21.1 11.69 21.1 11.3 20.71L7.29 16.7C7.06 16.47 6.96 16.16 7 15.87V10.75L2.21 4.62C1.87 4.19 1.95 3.56 2.38 3.22C2.57 3.08 2.78 3 3 3V3H17V3C17.22 3 17.43 3.08 17.62 3.22C18.05 3.56 18.13 4.19 17.79 4.62L13 10.75V19.88M5.04 5L9 10.07V15.58L11 17.58V10.05L14.96 5H5.04Z","mdi-filter-remove-outline":"M14.73,20.83L17.58,18L14.73,15.17L16.15,13.76L19,16.57L21.8,13.76L23.22,15.17L20.41,18L23.22,20.83L21.8,22.24L19,19.4L16.15,22.24L14.73,20.83M13,19.88C13.04,20.18 12.94,20.5 12.71,20.71C12.32,21.1 11.69,21.1 11.3,20.71L7.29,16.7C7.06,16.47 6.96,16.16 7,15.87V10.75L2.21,4.62C1.87,4.19 1.95,3.56 2.38,3.22C2.57,3.08 2.78,3 3,3V3H17V3C17.22,3 17.43,3.08 17.62,3.22C18.05,3.56 18.13,4.19 17.79,4.62L13,10.75V19.88M5.04,5L9,10.06V15.58L11,17.58V10.05L14.96,5H5.04Z","mdi-filter-variant":"M6,13H18V11H6M3,6V8H21V6M10,18H14V16H10V18Z","mdi-flask-outline":"M5,19A1,1 0 0,0 6,20H18A1,1 0 0,0 19,19C19,18.79 18.93,18.59 18.82,18.43L13,8.35V4H11V8.35L5.18,18.43C5.07,18.59 5,18.79 5,19M6,22A3,3 0 0,1 3,19C3,18.4 3.18,17.84 3.5,17.37L9,7.81V6A1,1 0 0,1 8,5V4A2,2 0 0,1 10,2H14A2,2 0 0,1 16,4V5A1,1 0 0,1 15,6V7.81L20.5,17.37C20.82,17.84 21,18.4 21,19A3,3 0 0,1 18,22H6M13,16L14.34,14.66L16.27,18H7.73L10.39,13.39L13,16M12.5,12A0.5,0.5 0 0,1 13,12.5A0.5,0.5 0 0,1 12.5,13A0.5,0.5 0 0,1 12,12.5A0.5,0.5 0 0,1 12.5,12Z","mdi-folder-alert-outline":"M15,12H17V17H15V12M15,18H17V20H15V18M16,9C17.07,9 18.09,9.24 19,9.67V8H3V18H9.29C9.1,17.36 9,16.69 9,16A7,7 0 0,1 16,9M23,16A7,7 0 0,1 16,23C13.62,23 11.5,21.81 10.25,20H3C1.89,20 1,19.1 1,18V6C1,4.89 1.89,4 3,4H9L11,6H19A2,2 0 0,1 21,8V11.1C22.24,12.36 23,14.09 23,16M16,11A5,5 0 0,0 11,16A5,5 0 0,0 16,21A5,5 0 0,0 21,16A5,5 0 0,0 16,11Z","mdi-folder-arrow-down":"M22 8V13.81C21.12 13.3 20.1 13 19 13C15.69 13 13 15.69 13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8M20 16H18V20H16L19 23L22 20H20V16Z","mdi-folder-arrow-down-outline":"M22 8V13.81C21.39 13.46 20.72 13.22 20 13.09V8H4V18H13.09C13.04 18.33 13 18.66 13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8M20 16H18V20H16L19 23L22 20H20V16Z","mdi-folder-arrow-right":"M13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8V13.81C21.12 13.3 20.1 13 19 13C15.69 13 13 15.69 13 19M23 19L20 16V18H16V20H20V22L23 19Z","mdi-folder-check-outline":"M13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8V13.81C21.39 13.46 20.72 13.22 20 13.09V8H4V18H13.09C13.04 18.33 13 18.66 13 19M21.34 15.84L17.75 19.43L16.16 17.84L15 19L17.75 22L22.5 17.25L21.34 15.84Z","mdi-folder-cog-outline":"M4 4C2.89 4 2 4.89 2 6V18C2 19.11 2.9 20 4 20H12V18H4V8H20V12H22V8C22 6.89 21.1 6 20 6H12L10 4M18 14C17.87 14 17.76 14.09 17.74 14.21L17.55 15.53C17.25 15.66 16.96 15.82 16.7 16L15.46 15.5C15.35 15.5 15.22 15.5 15.15 15.63L14.15 17.36C14.09 17.47 14.11 17.6 14.21 17.68L15.27 18.5C15.25 18.67 15.24 18.83 15.24 19C15.24 19.17 15.25 19.33 15.27 19.5L14.21 20.32C14.12 20.4 14.09 20.53 14.15 20.64L15.15 22.37C15.21 22.5 15.34 22.5 15.46 22.5L16.7 22C16.96 22.18 17.24 22.35 17.55 22.47L17.74 23.79C17.76 23.91 17.86 24 18 24H20C20.11 24 20.22 23.91 20.24 23.79L20.43 22.47C20.73 22.34 21 22.18 21.27 22L22.5 22.5C22.63 22.5 22.76 22.5 22.83 22.37L23.83 20.64C23.89 20.53 23.86 20.4 23.77 20.32L22.7 19.5C22.72 19.33 22.74 19.17 22.74 19C22.74 18.83 22.73 18.67 22.7 18.5L23.76 17.68C23.85 17.6 23.88 17.47 23.82 17.36L22.82 15.63C22.76 15.5 22.63 15.5 22.5 15.5L21.27 16C21 15.82 20.73 15.65 20.42 15.53L20.23 14.21C20.22 14.09 20.11 14 20 14M19 17.5C19.83 17.5 20.5 18.17 20.5 19C20.5 19.83 19.83 20.5 19 20.5C18.16 20.5 17.5 19.83 17.5 19C17.5 18.17 18.17 17.5 19 17.5Z","mdi-folder-information-outline":"M21 11.1V8C21 6.9 20.1 6 19 6H11L9 4H3C1.9 4 1 4.9 1 6V18C1 19.1 1.9 20 3 20H10.2C11.4 21.8 13.6 23 16 23C19.9 23 23 19.9 23 16C23 14.1 22.2 12.4 21 11.1M9.3 18H3V8H19V9.7C18.1 9.2 17.1 9 16 9C12.1 9 9 12.1 9 16C9 16.7 9.1 17.4 9.3 18M16 21C13.2 21 11 18.8 11 16S13.2 11 16 11 21 13.2 21 16 18.8 21 16 21M17 14H15V12H17V14M17 20H15V15H17V20Z","mdi-folder-move-outline":"M20 18H4V8H20V18M12 6L10 4H4C2.9 4 2 4.89 2 6V18C2 19.11 2.9 20 4 20H20C21.11 20 22 19.11 22 18V8C22 6.9 21.11 6 20 6H12M11 14V12H15V9L19 13L15 17V14H11Z","mdi-folder-multiple-outline":"M22,4A2,2 0 0,1 24,6V16A2,2 0 0,1 22,18H6A2,2 0 0,1 4,16V4A2,2 0 0,1 6,2H12L14,4H22M2,6V20H20V22H2A2,2 0 0,1 0,20V11H0V6H2M6,6V16H22V6H6Z","mdi-folder-multiple-plus-outline":"M22 4C23.1 4 24 4.9 24 6V16C24 17.1 23.1 18 22 18H6C4.9 18 4 17.1 4 16V4C4 2.9 4.9 2 6 2H12L14 4H22M2 6V20H20V22H2C.9 22 0 21.1 0 20V6H2M6 6V16H22V6H6M14 10H16V8H18V10H20V12H18V14H16V12H14V10Z","mdi-folder-outline":"M20,18H4V8H20M20,6H12L10,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V8C22,6.89 21.1,6 20,6Z","mdi-folder-play-outline":"M22 8V13.81C21.39 13.46 20.72 13.22 20 13.09V8H4V18H13.09C13.04 18.33 13 18.66 13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8M17 22L22 19L17 16V22Z","mdi-folder-plus-outline":"M13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8V13.81C21.39 13.46 20.72 13.22 20 13.09V8H4V18H13.09C13.04 18.33 13 18.66 13 19M20 18V15H18V18H15V20H18V23H20V20H23V18H20Z","mdi-folder-remove-outline":"M13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8V13.81C21.39 13.46 20.72 13.22 20 13.09V8H4V18H13.09C13.04 18.33 13 18.66 13 19M22.54 16.88L21.12 15.47L19 17.59L16.88 15.47L15.47 16.88L17.59 19L15.47 21.12L16.88 22.54L19 20.41L21.12 22.54L22.54 21.12L20.41 19L22.54 16.88Z","mdi-folder-search-outline":"M16.5,12C19,12 21,14 21,16.5C21,17.38 20.75,18.21 20.31,18.9L23.39,22L22,23.39L18.88,20.32C18.19,20.75 17.37,21 16.5,21C14,21 12,19 12,16.5C12,14 14,12 16.5,12M16.5,14A2.5,2.5 0 0,0 14,16.5A2.5,2.5 0 0,0 16.5,19A2.5,2.5 0 0,0 19,16.5A2.5,2.5 0 0,0 16.5,14M19,8H3V18H10.17C10.34,18.72 10.63,19.39 11,20H3C1.89,20 1,19.1 1,18V6C1,4.89 1.89,4 3,4H9L11,6H19A2,2 0 0,1 21,8V11.81C20.42,11.26 19.75,10.81 19,10.5V8Z","mdi-folder-sync-outline":"M10,4L12,6H20A2,2 0 0,1 22,8V11.5C21.38,11.24 20.7,11.07 20,11V8H4V18H13C13.07,18.7 13.24,19.38 13.5,20H4C2.89,20 2,19.1 2,18V6C2,4.89 2.89,4 4,4H10M19,12V13.5A4,4 0 0,1 23,17.5C23,18.32 22.75,19.08 22.33,19.71L21.24,18.62C21.41,18.28 21.5,17.9 21.5,17.5A2.5,2.5 0 0,0 19,15V16.5L16.75,14.25L16.72,14.22C16.78,14.17 16.85,14.13 19,12M19,23V21.5A4,4 0 0,1 15,17.5C15,16.68 15.25,15.92 15.67,15.29L16.76,16.38C16.59,16.72 16.5,17.1 16.5,17.5A2.5,2.5 0 0,0 19,20V18.5L21.25,20.75L21.28,20.78C21.22,20.83 21.15,20.87 19,23Z","mdi-folder-upload-outline":"M20 18H4V8H20M20 6H12L10 4H4A2 2 0 0 0 2 6V18A2 2 0 0 0 4 20H20A2 2 0 0 0 22 18V8A2 2 0 0 0 20 6M16 17H14V13H11L15 9L19 13H16Z","mdi-folder-zip-outline":"M20 6H12L10 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6M20 18H16V16H14V18H4V8H14V10H16V8H20V18M16 12V10H18V12H16M14 12H16V14H14V12M18 16H16V14H18V16Z","mdi-form-select":"M15 5H18L16.5 7L15 5M5 2H19C20.11 2 21 2.9 21 4V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V4C3 2.9 3.9 2 5 2M5 4V8H19V4H5M5 20H19V10H5V20M7 12H17V14H7V12M7 16H17V18H7V16Z","mdi-form-textbox":"M17,7H22V17H17V19A1,1 0 0,0 18,20H20V22H17.5C16.95,22 16,21.55 16,21C16,21.55 15.05,22 14.5,22H12V20H14A1,1 0 0,0 15,19V5A1,1 0 0,0 14,4H12V2H14.5C15.05,2 16,2.45 16,3C16,2.45 16.95,2 17.5,2H20V4H18A1,1 0 0,0 17,5V7M2,7H13V9H4V15H13V17H2V7M20,15V9H17V15H20Z","mdi-format-letter-case":"M20.06,18C20,17.83 19.91,17.54 19.86,17.11C19.19,17.81 18.38,18.16 17.45,18.16C16.62,18.16 15.93,17.92 15.4,17.45C14.87,17 14.6,16.39 14.6,15.66C14.6,14.78 14.93,14.1 15.6,13.61C16.27,13.12 17.21,12.88 18.43,12.88H19.83V12.24C19.83,11.75 19.68,11.36 19.38,11.07C19.08,10.78 18.63,10.64 18.05,10.64C17.53,10.64 17.1,10.76 16.75,11C16.4,11.25 16.23,11.54 16.23,11.89H14.77C14.77,11.46 14.92,11.05 15.22,10.65C15.5,10.25 15.93,9.94 16.44,9.71C16.95,9.5 17.5,9.36 18.13,9.36C19.11,9.36 19.87,9.6 20.42,10.09C20.97,10.58 21.26,11.25 21.28,12.11V16C21.28,16.8 21.38,17.42 21.58,17.88V18H20.06M17.66,16.88C18.11,16.88 18.54,16.77 18.95,16.56C19.35,16.35 19.65,16.07 19.83,15.73V14.16H18.7C16.93,14.16 16.04,14.63 16.04,15.57C16.04,16 16.19,16.3 16.5,16.53C16.8,16.76 17.18,16.88 17.66,16.88M5.46,13.71H9.53L7.5,8.29L5.46,13.71M6.64,6H8.36L13.07,18H11.14L10.17,15.43H4.82L3.86,18H1.93L6.64,6Z","mdi-format-list-bulleted":"M7,5H21V7H7V5M7,13V11H21V13H7M4,4.5A1.5,1.5 0 0,1 5.5,6A1.5,1.5 0 0,1 4,7.5A1.5,1.5 0 0,1 2.5,6A1.5,1.5 0 0,1 4,4.5M4,10.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 4,13.5A1.5,1.5 0 0,1 2.5,12A1.5,1.5 0 0,1 4,10.5M7,19V17H21V19H7M4,16.5A1.5,1.5 0 0,1 5.5,18A1.5,1.5 0 0,1 4,19.5A1.5,1.5 0 0,1 2.5,18A1.5,1.5 0 0,1 4,16.5Z","mdi-format-list-bulleted-square":"M3,4H7V8H3V4M9,5V7H21V5H9M3,10H7V14H3V10M9,11V13H21V11H9M3,16H7V20H3V16M9,17V19H21V17H9","mdi-format-list-checks":"M3,5H9V11H3V5M5,7V9H7V7H5M11,7H21V9H11V7M11,15H21V17H11V15M5,20L1.5,16.5L2.91,15.09L5,17.17L9.59,12.59L11,14L5,20Z","mdi-format-list-group":"M5 5V19H7V21H3V3H7V5H5M20 7H7V9H20V7M20 11H7V13H20V11M20 15H7V17H20V15Z","mdi-format-list-numbered":"M7,13V11H21V13H7M7,19V17H21V19H7M7,7V5H21V7H7M3,8V5H2V4H4V8H3M2,17V16H5V20H2V19H4V18.5H3V17.5H4V17H2M4.25,10A0.75,0.75 0 0,1 5,10.75C5,10.95 4.92,11.14 4.79,11.27L3.12,13H5V14H2V13.08L4,11H2V10H4.25Z","mdi-format-text-variant-outline":"M11 3C10.18 3 9.44 3.5 9.14 4.27L3.64 18.27C3.12 19.58 4.09 21 5.5 21H7.75C8.59 21 9.33 20.5 9.62 19.7L10.26 18H13.74L14.38 19.7C14.67 20.5 15.42 21 16.25 21H18.5C19.91 21 20.88 19.58 20.36 18.27L14.86 4.27C14.56 3.5 13.82 3 13 3M11 5H13L18.5 19H16.25L15.12 16H8.87L7.75 19H5.5M12 7.67L9.62 14H14.37Z","mdi-format-title":"M5,4V7H10.5V19H13.5V7H19V4H5Z","mdi-fullscreen":"M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z","mdi-fullscreen-exit":"M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z","mdi-gift-outline":"M22,12V20A2,2 0 0,1 20,22H4A2,2 0 0,1 2,20V12A1,1 0 0,1 1,11V8A2,2 0 0,1 3,6H6.17C6.06,5.69 6,5.35 6,5A3,3 0 0,1 9,2C10,2 10.88,2.5 11.43,3.24V3.23L12,4L12.57,3.23V3.24C13.12,2.5 14,2 15,2A3,3 0 0,1 18,5C18,5.35 17.94,5.69 17.83,6H21A2,2 0 0,1 23,8V11A1,1 0 0,1 22,12M4,20H11V12H4V20M20,20V12H13V20H20M9,4A1,1 0 0,0 8,5A1,1 0 0,0 9,6A1,1 0 0,0 10,5A1,1 0 0,0 9,4M15,4A1,1 0 0,0 14,5A1,1 0 0,0 15,6A1,1 0 0,0 16,5A1,1 0 0,0 15,4M3,8V10H11V8H3M13,8V10H21V8H13Z","mdi-github":"M12,2A10,10 0 0,0 2,12C2,16.42 4.87,20.17 8.84,21.5C9.34,21.58 9.5,21.27 9.5,21C9.5,20.77 9.5,20.14 9.5,19.31C6.73,19.91 6.14,17.97 6.14,17.97C5.68,16.81 5.03,16.5 5.03,16.5C4.12,15.88 5.1,15.9 5.1,15.9C6.1,15.97 6.63,16.93 6.63,16.93C7.5,18.45 8.97,18 9.54,17.76C9.63,17.11 9.89,16.67 10.17,16.42C7.95,16.17 5.62,15.31 5.62,11.5C5.62,10.39 6,9.5 6.65,8.79C6.55,8.54 6.2,7.5 6.75,6.15C6.75,6.15 7.59,5.88 9.5,7.17C10.29,6.95 11.15,6.84 12,6.84C12.85,6.84 13.71,6.95 14.5,7.17C16.41,5.88 17.25,6.15 17.25,6.15C17.8,7.5 17.45,8.54 17.35,8.79C18,9.5 18.38,10.39 18.38,11.5C18.38,15.32 16.04,16.16 13.81,16.41C14.17,16.72 14.5,17.33 14.5,18.26C14.5,19.6 14.5,20.68 14.5,21C14.5,21.27 14.66,21.59 15.17,21.5C19.14,20.16 22,16.42 22,12A10,10 0 0,0 12,2Z","mdi-grain":"M10,12A2,2 0 0,0 8,14A2,2 0 0,0 10,16A2,2 0 0,0 12,14A2,2 0 0,0 10,12M6,8A2,2 0 0,0 4,10A2,2 0 0,0 6,12A2,2 0 0,0 8,10A2,2 0 0,0 6,8M6,16A2,2 0 0,0 4,18A2,2 0 0,0 6,20A2,2 0 0,0 8,18A2,2 0 0,0 6,16M18,8A2,2 0 0,0 20,6A2,2 0 0,0 18,4A2,2 0 0,0 16,6A2,2 0 0,0 18,8M14,16A2,2 0 0,0 12,18A2,2 0 0,0 14,20A2,2 0 0,0 16,18A2,2 0 0,0 14,16M18,12A2,2 0 0,0 16,14A2,2 0 0,0 18,16A2,2 0 0,0 20,14A2,2 0 0,0 18,12M14,8A2,2 0 0,0 12,10A2,2 0 0,0 14,12A2,2 0 0,0 16,10A2,2 0 0,0 14,8M10,4A2,2 0 0,0 8,6A2,2 0 0,0 10,8A2,2 0 0,0 12,6A2,2 0 0,0 10,4Z","mdi-harddisk":"M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M12,4A6,6 0 0,0 6,10C6,13.31 8.69,16 12.1,16L11.22,13.77C10.95,13.29 11.11,12.68 11.59,12.4L12.45,11.9C12.93,11.63 13.54,11.79 13.82,12.27L15.74,14.69C17.12,13.59 18,11.9 18,10A6,6 0 0,0 12,4M12,9A1,1 0 0,1 13,10A1,1 0 0,1 12,11A1,1 0 0,1 11,10A1,1 0 0,1 12,9M7,18A1,1 0 0,0 6,19A1,1 0 0,0 7,20A1,1 0 0,0 8,19A1,1 0 0,0 7,18M12.09,13.27L14.58,19.58L17.17,18.08L12.95,12.77L12.09,13.27Z","mdi-heart-pulse":"M7.5,4A5.5,5.5 0 0,0 2,9.5C2,10 2.09,10.5 2.22,11H6.3L7.57,7.63C7.87,6.83 9.05,6.75 9.43,7.63L11.5,13L12.09,11.58C12.22,11.25 12.57,11 13,11H21.78C21.91,10.5 22,10 22,9.5A5.5,5.5 0 0,0 16.5,4C14.64,4 13,4.93 12,6.34C11,4.93 9.36,4 7.5,4V4M3,12.5A1,1 0 0,0 2,13.5A1,1 0 0,0 3,14.5H5.44L11,20C12,20.9 12,20.9 13,20L18.56,14.5H21A1,1 0 0,0 22,13.5A1,1 0 0,0 21,12.5H13.4L12.47,14.8C12.07,15.81 10.92,15.67 10.55,14.83L8.5,9.5L7.54,11.83C7.39,12.21 7.05,12.5 6.6,12.5H3Z","mdi-help-circle-outline":"M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z","mdi-history":"M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3","mdi-home":"M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z","mdi-identifier":"M10 7V9H9V15H10V17H6V15H7V9H6V7H10M16 7C17.11 7 18 7.9 18 9V15C18 16.11 17.11 17 16 17H12V7M16 9H14V15H16V9Z","mdi-image-broken-variant":"M21,5V11.59L18,8.58L14,12.59L10,8.59L6,12.59L3,9.58V5A2,2 0 0,1 5,3H19A2,2 0 0,1 21,5M18,11.42L21,14.43V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V12.42L6,15.41L10,11.41L14,15.41","mdi-image-filter-hdr":"M14,6L10.25,11L13.1,14.8L11.5,16C9.81,13.75 7,10 7,10L1,18H23L14,6Z","mdi-image-multiple-outline":"M21,17H7V3H21M21,1H7A2,2 0 0,0 5,3V17A2,2 0 0,0 7,19H21A2,2 0 0,0 23,17V3A2,2 0 0,0 21,1M3,5H1V21A2,2 0 0,0 3,23H19V21H3M15.96,10.29L13.21,13.83L11.25,11.47L8.5,15H19.5L15.96,10.29Z","mdi-image-outline":"M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M13.96,12.29L11.21,15.83L9.25,13.47L6.5,17H17.5L13.96,12.29Z","mdi-image-search-outline":"M15.5,9C16.2,9 16.79,8.76 17.27,8.27C17.76,7.79 18,7.2 18,6.5C18,5.83 17.76,5.23 17.27,4.73C16.79,4.23 16.2,4 15.5,4C14.83,4 14.23,4.23 13.73,4.73C13.23,5.23 13,5.83 13,6.5C13,7.2 13.23,7.79 13.73,8.27C14.23,8.76 14.83,9 15.5,9M19.31,8.91L22.41,12L21,13.41L17.86,10.31C17.08,10.78 16.28,11 15.47,11C14.22,11 13.16,10.58 12.3,9.7C11.45,8.83 11,7.77 11,6.5C11,5.27 11.45,4.2 12.33,3.33C13.2,2.45 14.27,2 15.5,2C16.77,2 17.83,2.45 18.7,3.33C19.58,4.2 20,5.27 20,6.5C20,7.33 19.78,8.13 19.31,8.91M16.5,18H5.5L8.25,14.5L10.22,16.83L12.94,13.31L16.5,18M18,13L20,15V20C20,20.55 19.81,21 19.41,21.4C19,21.79 18.53,22 18,22H4C3.45,22 3,21.79 2.6,21.4C2.21,21 2,20.55 2,20V6C2,5.47 2.21,5 2.6,4.59C3,4.19 3.45,4 4,4H9.5C9.2,4.64 9.03,5.31 9,6H4V20H18V13Z","mdi-image-size-select-large":"M21,15H23V17H21V15M21,11H23V13H21V11M23,19H21V21C22,21 23,20 23,19M13,3H15V5H13V3M21,7H23V9H21V7M21,3V5H23C23,4 22,3 21,3M1,7H3V9H1V7M17,3H19V5H17V3M17,19H19V21H17V19M3,3C2,3 1,4 1,5H3V3M9,3H11V5H9V3M5,3H7V5H5V3M1,11V19A2,2 0 0,0 3,21H15V11H1M3,19L5.5,15.79L7.29,17.94L9.79,14.72L13,19H3Z","mdi-image-sync-outline":"M13.18 19C13.35 19.72 13.64 20.39 14.03 21H5C3.9 21 3 20.11 3 19V5C3 3.9 3.9 3 5 3H19C20.11 3 21 3.9 21 5V11.18C20.5 11.07 20 11 19.5 11C19.33 11 19.17 11 19 11.03V5H5V19H13.18M11.21 15.83L9.25 13.47L6.5 17H13.03C13.14 15.54 13.73 14.22 14.64 13.19L13.96 12.29L11.21 15.83M19 13.5V12L16.75 14.25L19 16.5V15C20.38 15 21.5 16.12 21.5 17.5C21.5 17.9 21.41 18.28 21.24 18.62L22.33 19.71C22.75 19.08 23 18.32 23 17.5C23 15.29 21.21 13.5 19 13.5M19 20C17.62 20 16.5 18.88 16.5 17.5C16.5 17.1 16.59 16.72 16.76 16.38L15.67 15.29C15.25 15.92 15 16.68 15 17.5C15 19.71 16.79 21.5 19 21.5V23L21.25 20.75L19 18.5V20Z","mdi-import":"M14,12L10,8V11H2V13H10V16M20,18V6C20,4.89 19.1,4 18,4H6A2,2 0 0,0 4,6V9H6V6H18V18H6V15H4V18A2,2 0 0,0 6,20H18A2,2 0 0,0 20,18Z","mdi-inbox-outline":"M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19Z","mdi-information-outline":"M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z","mdi-ip-network-outline":"M15,20A1,1 0 0,0 14,19H13V17H17A2,2 0 0,0 19,15V5A2,2 0 0,0 17,3H7A2,2 0 0,0 5,5V15A2,2 0 0,0 7,17H11V19H10A1,1 0 0,0 9,20H2V22H9A1,1 0 0,0 10,23H14A1,1 0 0,0 15,22H22V20H15M7,15V5H17V15H7M10,6H8V14H10V6M14,6H11V14H13V12H14A2,2 0 0,0 16,10V8A2,2 0 0,0 14,6M14,10H13V8H14V10Z","mdi-key-outline":"M21 18H15V15H13.3C12.2 17.4 9.7 19 7 19C3.1 19 0 15.9 0 12S3.1 5 7 5C9.7 5 12.2 6.6 13.3 9H24V15H21V18M17 16H19V13H22V11H11.9L11.7 10.3C11 8.3 9.1 7 7 7C4.2 7 2 9.2 2 12S4.2 17 7 17C9.1 17 11 15.7 11.7 13.7L11.9 13H17V16M7 15C5.3 15 4 13.7 4 12S5.3 9 7 9 10 10.3 10 12 8.7 15 7 15M7 11C6.4 11 6 11.4 6 12S6.4 13 7 13 8 12.6 8 12 7.6 11 7 11Z","mdi-key-variant":"M22,18V22H18V19H15V16H12L9.74,13.74C9.19,13.91 8.61,14 8,14A6,6 0 0,1 2,8A6,6 0 0,1 8,2A6,6 0 0,1 14,8C14,8.61 13.91,9.19 13.74,9.74L22,18M7,5A2,2 0 0,0 5,7A2,2 0 0,0 7,9A2,2 0 0,0 9,7A2,2 0 0,0 7,5Z","mdi-keyboard-outline":"M4,5A2,2 0 0,0 2,7V17A2,2 0 0,0 4,19H20A2,2 0 0,0 22,17V7A2,2 0 0,0 20,5H4M4,7H20V17H4V7M5,8V10H7V8H5M8,8V10H10V8H8M11,8V10H13V8H11M14,8V10H16V8H14M17,8V10H19V8H17M5,11V13H7V11H5M8,11V13H10V11H8M11,11V13H13V11H11M14,11V13H16V11H14M17,11V13H19V11H17M8,14V16H16V14H8Z","mdi-lan":"M10,2C8.89,2 8,2.89 8,4V7C8,8.11 8.89,9 10,9H11V11H2V13H6V15H5C3.89,15 3,15.89 3,17V20C3,21.11 3.89,22 5,22H9C10.11,22 11,21.11 11,20V17C11,15.89 10.11,15 9,15H8V13H16V15H15C13.89,15 13,15.89 13,17V20C13,21.11 13.89,22 15,22H19C20.11,22 21,21.11 21,20V17C21,15.89 20.11,15 19,15H18V13H22V11H13V9H14C15.11,9 16,8.11 16,7V4C16,2.89 15.11,2 14,2H10M10,4H14V7H10V4M5,17H9V20H5V17M15,17H19V20H15V17Z","mdi-lan-disconnect":"M4,1C2.89,1 2,1.89 2,3V7C2,8.11 2.89,9 4,9H1V11H13V9H10C11.11,9 12,8.11 12,7V3C12,1.89 11.11,1 10,1H4M4,3H10V7H4V3M14,13C12.89,13 12,13.89 12,15V19C12,20.11 12.89,21 14,21H11V23H23V21H20C21.11,21 22,20.11 22,19V15C22,13.89 21.11,13 20,13H14M3.88,13.46L2.46,14.88L4.59,17L2.46,19.12L3.88,20.54L6,18.41L8.12,20.54L9.54,19.12L7.41,17L9.54,14.88L8.12,13.46L6,15.59L3.88,13.46M14,15H20V19H14V15Z","mdi-layers-outline":"M12,18.54L19.37,12.8L21,14.07L12,21.07L3,14.07L4.62,12.81L12,18.54M12,16L3,9L12,2L21,9L12,16M12,4.53L6.26,9L12,13.47L17.74,9L12,4.53Z","mdi-layers-triple-outline":"M12 16.54L19.37 10.8L21 12.07L12 19.07L3 12.07L4.62 10.81L12 16.54M12 14L3 7L12 0L21 7L12 14M12 2.53L6.26 7L12 11.47L17.74 7L12 2.53M12 21.47L19.37 15.73L21 17L12 24L3 17L4.62 15.74L12 21.47","mdi-lightning-bolt-outline":"M11 9.47V11H14.76L13 14.53V13H9.24L11 9.47M13 1L6 15H11V23L18 9H13V1Z","mdi-link-variant":"M10.59,13.41C11,13.8 11,14.44 10.59,14.83C10.2,15.22 9.56,15.22 9.17,14.83C7.22,12.88 7.22,9.71 9.17,7.76V7.76L12.71,4.22C14.66,2.27 17.83,2.27 19.78,4.22C21.73,6.17 21.73,9.34 19.78,11.29L18.29,12.78C18.3,11.96 18.17,11.14 17.89,10.36L18.36,9.88C19.54,8.71 19.54,6.81 18.36,5.64C17.19,4.46 15.29,4.46 14.12,5.64L10.59,9.17C9.41,10.34 9.41,12.24 10.59,13.41M13.41,9.17C13.8,8.78 14.44,8.78 14.83,9.17C16.78,11.12 16.78,14.29 14.83,16.24V16.24L11.29,19.78C9.34,21.73 6.17,21.73 4.22,19.78C2.27,17.83 2.27,14.66 4.22,12.71L5.71,11.22C5.7,12.04 5.83,12.86 6.11,13.65L5.64,14.12C4.46,15.29 4.46,17.19 5.64,18.36C6.81,19.54 8.71,19.54 9.88,18.36L13.41,14.83C14.59,13.66 14.59,11.76 13.41,10.59C13,10.2 13,9.56 13.41,9.17Z","mdi-link-variant-off":"M2,5.27L3.28,4L20,20.72L18.73,22L13.9,17.17L11.29,19.78C9.34,21.73 6.17,21.73 4.22,19.78C2.27,17.83 2.27,14.66 4.22,12.71L5.71,11.22C5.7,12.04 5.83,12.86 6.11,13.65L5.64,14.12C4.46,15.29 4.46,17.19 5.64,18.36C6.81,19.54 8.71,19.54 9.88,18.36L12.5,15.76L10.88,14.15C10.87,14.39 10.77,14.64 10.59,14.83C10.2,15.22 9.56,15.22 9.17,14.83C8.12,13.77 7.63,12.37 7.72,11L2,5.27M12.71,4.22C14.66,2.27 17.83,2.27 19.78,4.22C21.73,6.17 21.73,9.34 19.78,11.29L18.29,12.78C18.3,11.96 18.17,11.14 17.89,10.36L18.36,9.88C19.54,8.71 19.54,6.81 18.36,5.64C17.19,4.46 15.29,4.46 14.12,5.64L10.79,8.97L9.38,7.55L12.71,4.22M13.41,9.17C13.8,8.78 14.44,8.78 14.83,9.17C16.2,10.54 16.61,12.5 16.06,14.23L14.28,12.46C14.23,11.78 13.94,11.11 13.41,10.59C13,10.2 13,9.56 13.41,9.17Z","mdi-list-status":"M16.5 11L13 7.5L14.4 6.1L16.5 8.2L20.7 4L22.1 5.4L16.5 11M11 7H2V9H11V7M21 13.4L19.6 12L17 14.6L14.4 12L13 13.4L15.6 16L13 18.6L14.4 20L17 17.4L19.6 20L21 18.6L18.4 16L21 13.4M11 15H2V17H11V15Z","mdi-loading":"M12,4V2A10,10 0 0,0 2,12H4A8,8 0 0,1 12,4Z","mdi-lock-alert-outline":"M10 17C8.9 17 8 16.1 8 15C8 13.9 8.9 13 10 13C11.1 13 12 13.9 12 15S11.1 17 10 17M16 20V10H4V20H16M16 8C17.1 8 18 8.9 18 10V20C18 21.1 17.1 22 16 22H4C2.9 22 2 21.1 2 20V10C2 8.9 2.9 8 4 8H5V6C5 3.2 7.2 1 10 1S15 3.2 15 6V8H16M10 3C8.3 3 7 4.3 7 6V8H13V6C13 4.3 11.7 3 10 3M22 7H20V13H22V7M22 15H20V17H22V15Z","mdi-lock-check-outline":"M14 15C14 16.11 13.11 17 12 17C10.89 17 10 16.1 10 15C10 13.89 10.89 13 12 13C13.11 13 14 13.9 14 15M13.09 20C13.21 20.72 13.46 21.39 13.81 22H6C4.89 22 4 21.1 4 20V10C4 8.89 4.89 8 6 8H7V6C7 3.24 9.24 1 12 1S17 3.24 17 6V8H18C19.11 8 20 8.9 20 10V13.09C19.67 13.04 19.34 13 19 13C18.66 13 18.33 13.04 18 13.09V10H6V20H13.09M9 8H15V6C15 4.34 13.66 3 12 3S9 4.34 9 6V8M21.34 15.84L17.75 19.43L16.16 17.84L15 19L17.75 22L22.5 17.25L21.34 15.84Z","mdi-lock-outline":"M12,17C10.89,17 10,16.1 10,15C10,13.89 10.89,13 12,13A2,2 0 0,1 14,15A2,2 0 0,1 12,17M18,20V10H6V20H18M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z","mdi-login-variant":"M19,3H5C3.89,3 3,3.89 3,5V9H5V5H19V19H5V15H3V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M10.08,15.58L11.5,17L16.5,12L11.5,7L10.08,8.41L12.67,11H3V13H12.67L10.08,15.58Z","mdi-logout":"M17 7L15.59 8.41L18.17 11H8V13H18.17L15.59 15.58L17 17L22 12M4 5H12V3H4C2.9 3 2 3.9 2 5V19C2 20.1 2.9 21 4 21H12V19H4V5Z","mdi-magnify":"M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z","mdi-magnify-minus-outline":"M15.5,14H14.71L14.43,13.73C15.41,12.59 16,11.11 16,9.5A6.5,6.5 0 0,0 9.5,3A6.5,6.5 0 0,0 3,9.5A6.5,6.5 0 0,0 9.5,16C11.11,16 12.59,15.41 13.73,14.43L14,14.71V15.5L19,20.5L20.5,19L15.5,14M9.5,14C7,14 5,12 5,9.5C5,7 7,5 9.5,5C12,5 14,7 14,9.5C14,12 12,14 9.5,14M7,9H12V10H7V9Z","mdi-magnify-plus-outline":"M15.5,14L20.5,19L19,20.5L14,15.5V14.71L13.73,14.43C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.43,13.73L14.71,14H15.5M9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14M12,10H10V12H9V10H7V9H9V7H10V9H12V10Z","mdi-magnify-scan":"M17 22V20H20V17H22V20.5C22 20.89 21.84 21.24 21.54 21.54C21.24 21.84 20.89 22 20.5 22H17M7 22H3.5C3.11 22 2.76 21.84 2.46 21.54C2.16 21.24 2 20.89 2 20.5V17H4V20H7V22M17 2H20.5C20.89 2 21.24 2.16 21.54 2.46C21.84 2.76 22 3.11 22 3.5V7H20V4H17V2M7 2V4H4V7H2V3.5C2 3.11 2.16 2.76 2.46 2.46C2.76 2.16 3.11 2 3.5 2H7M10.5 6C13 6 15 8 15 10.5C15 11.38 14.75 12.2 14.31 12.9L17.57 16.16L16.16 17.57L12.9 14.31C12.2 14.75 11.38 15 10.5 15C8 15 6 13 6 10.5C6 8 8 6 10.5 6M10.5 8C9.12 8 8 9.12 8 10.5C8 11.88 9.12 13 10.5 13C11.88 13 13 11.88 13 10.5C13 9.12 11.88 8 10.5 8Z","mdi-map-marker-outline":"M12,6.5A2.5,2.5 0 0,1 14.5,9A2.5,2.5 0 0,1 12,11.5A2.5,2.5 0 0,1 9.5,9A2.5,2.5 0 0,1 12,6.5M12,2A7,7 0 0,1 19,9C19,14.25 12,22 12,22C12,22 5,14.25 5,9A7,7 0 0,1 12,2M12,4A5,5 0 0,0 7,9C7,10 7,12 12,18.71C17,12 17,10 17,9A5,5 0 0,0 12,4Z","mdi-map-marker-radius-outline":"M12 4C14.2 4 16 5.8 16 8C16 10.1 13.9 13.5 12 15.9C10.1 13.4 8 10.1 8 8C8 5.8 9.8 4 12 4M12 2C8.7 2 6 4.7 6 8C6 12.5 12 19 12 19S18 12.4 18 8C18 4.7 15.3 2 12 2M12 6C10.9 6 10 6.9 10 8S10.9 10 12 10 14 9.1 14 8 13.1 6 12 6M20 19C20 21.2 16.4 23 12 23S4 21.2 4 19C4 17.7 5.2 16.6 7.1 15.8L7.7 16.7C6.7 17.2 6 17.8 6 18.5C6 19.9 8.7 21 12 21S18 19.9 18 18.5C18 17.8 17.3 17.2 16.2 16.7L16.8 15.8C18.8 16.6 20 17.7 20 19Z","mdi-memory":"M17,17H7V7H17M21,11V9H19V7C19,5.89 18.1,5 17,5H15V3H13V5H11V3H9V5H7C5.89,5 5,5.89 5,7V9H3V11H5V13H3V15H5V17A2,2 0 0,0 7,19H9V21H11V19H13V21H15V19H17A2,2 0 0,0 19,17V15H21V13H19V11M13,13H11V11H13M15,9H9V15H15V9Z","mdi-message-badge-outline":"M22 7V16C22 17.1 21.1 18 20 18H6L2 22V4C2 2.9 2.9 2 4 2H14.1C14 2.3 14 2.7 14 3S14 3.7 14.1 4H4V16H20V7.9C20.7 7.8 21.4 7.4 22 7M16 3C16 4.7 17.3 6 19 6S22 4.7 22 3 20.7 0 19 0 16 1.3 16 3Z","mdi-message-text-clock-outline":"M22 12.41V4C22 2.9 21.11 2 20 2H4C2.9 2 2 2.89 2 4V22L6 18H9.29C10.15 20.89 12.83 23 16 23C19.86 23 23 19.87 23 16C23 14.69 22.63 13.46 22 12.41M5.17 16L4 17.17V4H20V10.26C18.86 9.47 17.5 9 16 9C14.1 9 12.37 9.77 11.11 11H6V13H9.69C9.25 13.91 9 14.93 9 16H5.17M16 20.85C13.32 20.85 11.15 18.68 11.15 16S13.32 11.15 16 11.15C18.67 11.15 20.85 13.32 20.85 16S18.67 20.85 16 20.85M18 9H6V7H18V9M16.5 15.82L18.94 17.23L18.19 18.53L15 16.69V13H16.5V15.82Z","mdi-message-text-outline":"M20,2A2,2 0 0,1 22,4V16A2,2 0 0,1 20,18H6L2,22V4C2,2.89 2.9,2 4,2H20M4,4V17.17L5.17,16H20V4H4M6,7H18V9H6V7M6,11H15V13H6V11Z","mdi-minus":"M19,13H5V11H19V13Z","mdi-minus-circle-outline":"M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M7,13H17V11H7","mdi-monitor":"M21,16H3V4H21M21,2H3C1.89,2 1,2.89 1,4V16A2,2 0 0,0 3,18H10V20H8V22H16V20H14V18H21A2,2 0 0,0 23,16V4C23,2.89 22.1,2 21,2Z","mdi-monitor-arrow-down-variant":"M17 14L22 9L20.6 7.6L18 10.2V3H16V10.2L13.4 7.6L12 9L17 14M23 14V16C23 17.1 22.1 18 21 18H14V20H16V22H8V20H10V18H3C1.9 18 1 17.1 1 16V4C1 2.9 1.9 2 3 2H12V4H3V16H21V14H23Z","mdi-monitor-screenshot":"M9,6H5V10H7V8H9M19,10H17V12H15V14H19M21,16H3V4H21M21,2H3C1.89,2 1,2.89 1,4V16A2,2 0 0,0 3,18H10V20H8V22H16V20H14V18H21A2,2 0 0,0 23,16V4C23,2.89 22.1,2 21,2","mdi-movie-check-outline":"M13 19C13 19.34 13.04 19.67 13.09 20H4C2.9 20 2 19.11 2 18V6C2 4.89 2.9 4 4 4H5L7 8H10L8 4H10L12 8H15L13 4H15L17 8H20L18 4H22V13.81C21.39 13.46 20.72 13.22 20 13.09V10H5.76L4 6.47V18H13.09C13.04 18.33 13 18.66 13 19M21.34 15.84L17.75 19.43L16.16 17.84L15 19L17.75 22L22.5 17.25L21.34 15.84Z","mdi-movie-filter-outline":"M10 11L9.06 13.06L7 14L9.06 14.94L10 17L10.94 14.94L13 14L10.94 13.06M18 4L20 8H17L15 4H13L15 8H12L10 4H8L10 8H7L5 4H4C2.91 4 2 4.9 2 6L2 18C2 19.1 2.91 20 4 20H20C21.11 20 22 19.1 22 18V4H18M20 18H4V6.47L5.77 10H16L15.37 11.37L14 12L15.37 12.63L16 14L16.63 12.63L18 12L16.63 11.37L16 10H20V18Z","mdi-movie-off-outline":"M2.39 1.73L1.11 3L2.65 4.54C2.25 4.9 2 5.42 2 6V18C2 19.11 2.9 20 4 20H18.11L20.84 22.73L22.11 21.46L2.39 1.73M4 18V6.47L5.76 10H8.11L16.11 18H4M8.8 5.6L8 4H10L12 8H15L13 4H15L17 8H20L18 4H22V18C22 18.24 21.96 18.47 21.88 18.68L20 16.8V10H13.2L8.8 5.6Z","mdi-movie-open-cog-outline":"M14.75 7.46L12 3.93L13.97 3.54L16.71 7.07L14.75 7.46M21.62 6.1L20.84 2.18L16.91 2.96L19.65 6.5L21.62 6.1M11.81 8.05L9.07 4.5L7.1 4.91L9.85 8.44L11.81 8.05M4.16 5.5L3.18 5.69C2.1 5.9 1.39 6.96 1.61 8.04L2 10L6.9 9.03L4.16 5.5M4 20V12H20V12.08C20.71 12.18 21.38 12.39 22 12.69V10H2V20C2 21.11 2.9 22 4 22H12.68C12.39 21.38 12.18 20.71 12.08 20H4M23.8 20.4C23.9 20.4 23.9 20.5 23.8 20.6L22.8 22.3C22.7 22.4 22.6 22.4 22.5 22.4L21.3 22C21 22.2 20.8 22.3 20.5 22.5L20.3 23.8C20.3 23.9 20.2 24 20.1 24H18.1C18 24 17.9 23.9 17.8 23.8L17.6 22.5C17.3 22.4 17 22.2 16.8 22L15.6 22.5C15.5 22.5 15.4 22.5 15.3 22.4L14.3 20.7C14.2 20.6 14.3 20.5 14.4 20.4L15.5 19.6V18.6L14.4 17.8C14.3 17.7 14.3 17.6 14.3 17.5L15.3 15.8C15.4 15.7 15.5 15.7 15.6 15.7L16.8 16.2C17.1 16 17.3 15.9 17.6 15.7L17.8 14.4C17.8 14.3 17.9 14.2 18.1 14.2H20.1C20.2 14.2 20.3 14.3 20.3 14.4L20.5 15.7C20.8 15.8 21.1 16 21.4 16.2L22.6 15.7C22.7 15.7 22.9 15.7 22.9 15.8L23.9 17.5C24 17.6 23.9 17.7 23.8 17.8L22.7 18.6V19.6L23.8 20.4M20.5 19C20.5 18.2 19.8 17.5 19 17.5S17.5 18.2 17.5 19 18.2 20.5 19 20.5 20.5 19.8 20.5 19Z","mdi-movie-open-edit-outline":"M14.75 7.46L12 3.93L13.97 3.54L16.71 7.07L14.75 7.46M21.62 6.1L20.84 2.18L16.91 2.96L19.65 6.5L21.62 6.1M4 12H18.13L20.13 10H2V20C2 21.11 2.9 22 4 22H11V20H4V12M11.81 8.05L9.07 4.5L7.1 4.91L9.85 8.44L11.81 8.05M4.16 5.5L3.18 5.69C2.1 5.9 1.39 6.96 1.61 8.04L2 10L6.9 9.03L4.16 5.5M13 19.96V22H15.04L21.17 15.88L19.13 13.83L13 19.96M22.85 13.47L21.53 12.15C21.33 11.95 21 11.95 20.81 12.15L19.83 13.13L21.87 15.17L22.85 14.19C23.05 14 23.05 13.67 22.85 13.47Z","mdi-movie-open-outline":"M20.84 2.18L16.91 2.96L19.65 6.5L21.62 6.1L20.84 2.18M13.97 3.54L12 3.93L14.75 7.46L16.71 7.07L13.97 3.54M9.07 4.5L7.1 4.91L9.85 8.44L11.81 8.05L9.07 4.5M4.16 5.5L3.18 5.69C2.1 5.9 1.39 6.96 1.61 8.04L2 10L6.9 9.03L4.16 5.5M20 12V20H4V12H20M22 10H2V20C2 21.11 2.9 22 4 22H20C21.11 22 22 21.11 22 20V10Z","mdi-movie-outline":"M5.76,10H20V18H4V6.47M22,4H18L20,8H17L15,4H13L15,8H12L10,4H8L10,8H7L5,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V4Z","mdi-movie-search":"M11.03 20H4C2.9 20 2 19.1 2 18L2 6C2 4.9 2.9 4 4 4H5L7 8H10L8 4H10L12 8H15L13 4H15L17 8H20L18 4H22V13.05C20.85 11.22 18.82 10 16.5 10C12.92 10 10 12.92 10 16.5C10 17.79 10.38 19 11.03 20M23.39 22L22 23.39L18.88 20.32C18.19 20.75 17.37 21 16.5 21C14 21 12 19 12 16.5S14 12 16.5 12 21 14 21 16.5C21 17.38 20.75 18.21 20.31 18.9L23.39 22M19 16.5C19 15.12 17.88 14 16.5 14S14 15.12 14 16.5 15.12 19 16.5 19 19 17.88 19 16.5Z","mdi-movie-search-outline":"M11 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4H5L7 8H10L8 4H10L12 8H15L13 4H15L17 8H20L18 4H22V13C21.5 12.2 20.8 11.5 20 11V10H5.8L4 6.5V18H10.2C10.4 18.7 10.6 19.4 11 20M20.3 18.9C20.7 18.2 21 17.4 21 16.5C21 14 19 12 16.5 12S12 14 12 16.5 14 21 16.5 21C17.4 21 18.2 20.8 18.9 20.3L22 23.4L23.4 22L20.3 18.9M16.5 19C15.1 19 14 17.9 14 16.5S15.1 14 16.5 14 19 15.1 19 16.5 17.9 19 16.5 19Z","mdi-music":"M21,3V15.5A3.5,3.5 0 0,1 17.5,19A3.5,3.5 0 0,1 14,15.5A3.5,3.5 0 0,1 17.5,12C18.04,12 18.55,12.12 19,12.34V6.47L9,8.6V17.5A3.5,3.5 0 0,1 5.5,21A3.5,3.5 0 0,1 2,17.5A3.5,3.5 0 0,1 5.5,14C6.04,14 6.55,14.12 7,14.34V6L21,3Z","mdi-network-outline":"M15,20A1,1 0 0,0 14,19H13V17H17A2,2 0 0,0 19,15V5A2,2 0 0,0 17,3H7A2,2 0 0,0 5,5V15A2,2 0 0,0 7,17H11V19H10A1,1 0 0,0 9,20H2V22H9A1,1 0 0,0 10,23H14A1,1 0 0,0 15,22H22V20H15M7,15V5H17V15H7Z","mdi-opacity":"M17.66,8L12,2.35L6.34,8C4.78,9.56 4,11.64 4,13.64C4,15.64 4.78,17.75 6.34,19.31C7.9,20.87 9.95,21.66 12,21.66C14.05,21.66 16.1,20.87 17.66,19.31C19.22,17.75 20,15.64 20,13.64C20,11.64 19.22,9.56 17.66,8M6,14C6,12 6.62,10.73 7.76,9.6L12,5.27L16.24,9.65C17.38,10.77 18,12 18,14H6Z","mdi-open-in-new":"M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z","mdi-package-variant":"M2,10.96C1.5,10.68 1.35,10.07 1.63,9.59L3.13,7C3.24,6.8 3.41,6.66 3.6,6.58L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.66,6.72 20.82,6.88 20.91,7.08L22.36,9.6C22.64,10.08 22.47,10.69 22,10.96L21,11.54V16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V10.96C2.7,11.13 2.32,11.14 2,10.96M12,4.15V4.15L12,10.85V10.85L17.96,7.5L12,4.15M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V12.69L14,15.59C13.67,15.77 13.3,15.76 13,15.6V19.29L19,15.91M13.85,13.36L20.13,9.73L19.55,8.72L13.27,12.35L13.85,13.36Z","mdi-package-variant-closed":"M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z","mdi-package-variant-closed-check":"M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z","mdi-page-first":"M18.41,16.59L13.82,12L18.41,7.41L17,6L11,12L17,18L18.41,16.59M6,6H8V18H6V6Z","mdi-page-last":"M5.59,7.41L10.18,12L5.59,16.59L7,18L13,12L7,6L5.59,7.41M16,6H18V18H16V6Z","mdi-palette-outline":"M12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2C17.5,2 22,6 22,11A6,6 0 0,1 16,17H14.2C13.9,17 13.7,17.2 13.7,17.5C13.7,17.6 13.8,17.7 13.8,17.8C14.2,18.3 14.4,18.9 14.4,19.5C14.5,20.9 13.4,22 12,22M12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C12.3,20 12.5,19.8 12.5,19.5C12.5,19.3 12.4,19.2 12.4,19.1C12,18.6 11.8,18.1 11.8,17.5C11.8,16.1 12.9,15 14.3,15H16A4,4 0 0,0 20,11C20,7.1 16.4,4 12,4M6.5,10C7.3,10 8,10.7 8,11.5C8,12.3 7.3,13 6.5,13C5.7,13 5,12.3 5,11.5C5,10.7 5.7,10 6.5,10M9.5,6C10.3,6 11,6.7 11,7.5C11,8.3 10.3,9 9.5,9C8.7,9 8,8.3 8,7.5C8,6.7 8.7,6 9.5,6M14.5,6C15.3,6 16,6.7 16,7.5C16,8.3 15.3,9 14.5,9C13.7,9 13,8.3 13,7.5C13,6.7 13.7,6 14.5,6M17.5,10C18.3,10 19,10.7 19,11.5C19,12.3 18.3,13 17.5,13C16.7,13 16,12.3 16,11.5C16,10.7 16.7,10 17.5,10Z","mdi-panorama-wide-angle":"M12 4C8 4 5.2 4.6 3 5C2.5 7 2 8.9 2 12C2 15 2.5 17 3 19C5.2 19.4 8 20 12 20C16 20 18.9 19.4 21 19C21.6 17 22 15 22 12C22 9 21.5 6.9 21 5C18.9 4.6 16 4 12 4Z","mdi-pause":"M14,19H18V5H14M6,19H10V5H6V19Z","mdi-pause-circle-outline":"M13,16V8H15V16H13M9,16V8H11V16H9M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4Z","mdi-pencil-outline":"M14.06,9L15,9.94L5.92,19H5V18.08L14.06,9M17.66,3C17.41,3 17.15,3.1 16.96,3.29L15.13,5.12L18.88,8.87L20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18.17,3.09 17.92,3 17.66,3M14.06,6.19L3,17.25V21H6.75L17.81,9.94L14.06,6.19Z","mdi-play":"M8,5.14V19.14L19,12.14L8,5.14Z","mdi-play-box-multiple-outline":"M4 6H2V20C2 21.1 2.9 22 4 22H18V20H4V6M20 4V16H8V4H20M20 2H8C6.9 2 6 2.9 6 4V16C6 17.1 6.9 18 8 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2M12 14.5V5.5L18 10L12 14.5Z","mdi-play-box-outline":"M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M10,8V16L15,12L10,8Z","mdi-play-circle-outline":"M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M10,16.5L16,12L10,7.5V16.5Z","mdi-play-network-outline":"M15,20A1,1 0 0,0 14,19H13V17H17A2,2 0 0,0 19,15V5A2,2 0 0,0 17,3H7A2,2 0 0,0 5,5V15A2,2 0 0,0 7,17H11V19H10A1,1 0 0,0 9,20H2V22H9A1,1 0 0,0 10,23H14A1,1 0 0,0 15,22H22V20H15M7,15V5H17V15H7M10,14V6L15,10L10,14Z","mdi-play-outline":"M8.5,8.64L13.77,12L8.5,15.36V8.64M6.5,5V19L17.5,12","mdi-playlist-play":"M3 10H14V12H3V10M3 6H14V8H3V6M3 14H10V16H3V14M16 13V21L22 17L16 13Z","mdi-plus":"M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z","mdi-plus-circle-outline":"M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M13,7H11V11H7V13H11V17H13V13H17V11H13V7Z","mdi-plus-minus":"M11,4V9H6V11H11V16H13V11H18V9H13V4H11M6,18V20H18V18H6Z","mdi-power":"M16.56,5.44L15.11,6.89C16.84,7.94 18,9.83 18,12A6,6 0 0,1 12,18A6,6 0 0,1 6,12C6,9.83 7.16,7.94 8.88,6.88L7.44,5.44C5.36,6.88 4,9.28 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12C20,9.28 18.64,6.88 16.56,5.44M13,3H11V13H13","mdi-priority-high":"M14,19H22V17H14V19M14,13.5H22V11.5H14V13.5M14,8H22V6H14V8M2,12.5C2,8.92 4.92,6 8.5,6H9V4L12,7L9,10V8H8.5C6,8 4,10 4,12.5C4,15 6,17 8.5,17H12V19H8.5C4.92,19 2,16.08 2,12.5Z","mdi-progress-clock":"M13,2.03V2.05L13,4.05C17.39,4.59 20.5,8.58 19.96,12.97C19.5,16.61 16.64,19.5 13,19.93V21.93C18.5,21.38 22.5,16.5 21.95,11C21.5,6.25 17.73,2.5 13,2.03M11,2.06C9.05,2.25 7.19,3 5.67,4.26L7.1,5.74C8.22,4.84 9.57,4.26 11,4.06V2.06M4.26,5.67C3,7.19 2.25,9.04 2.05,11H4.05C4.24,9.58 4.8,8.23 5.69,7.1L4.26,5.67M2.06,13C2.26,14.96 3.03,16.81 4.27,18.33L5.69,16.9C4.81,15.77 4.24,14.42 4.06,13H2.06M7.1,18.37L5.67,19.74C7.18,21 9.04,21.79 11,22V20C9.58,19.82 8.23,19.25 7.1,18.37M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z","mdi-pulse":"M3,13H5.79L10.1,4.79L11.28,13.75L14.5,9.66L17.83,13H21V15H17L14.67,12.67L9.92,18.73L8.94,11.31L7,15H3V13Z","mdi-puzzle-check-outline":"M23.5 17L18.5 22L15 18.5L16.5 17L18.5 19L22 15.5L23.5 17M22 13.5L22 13.8C21.37 13.44 20.67 13.19 19.94 13.07C19.75 12.45 19.18 12 18.5 12H17V7H12V5.5C12 4.67 11.33 4 10.5 4C9.67 4 9 4.67 9 5.5V7H4L4 9.12C5.76 9.8 7 11.5 7 13.5C7 15.5 5.75 17.2 4 17.88V20H6.12C6.8 18.25 8.5 17 10.5 17C11.47 17 12.37 17.3 13.12 17.8L13 19C13 20.09 13.29 21.12 13.8 22H13.2V21.7C13.2 20.21 12 19 10.5 19C9 19 7.8 20.21 7.8 21.7V22H4C2.9 22 2 21.1 2 20V16.2H2.3C3.79 16.2 5 15 5 13.5C5 12 3.79 10.8 2.3 10.8H2V7C2 5.9 2.9 5 4 5H7.04C7.28 3.3 8.74 2 10.5 2C12.26 2 13.72 3.3 13.96 5H17C18.1 5 19 5.9 19 7V10.04C20.7 10.28 22 11.74 22 13.5Z","mdi-puzzle-outline":"M22,13.5C22,15.26 20.7,16.72 19,16.96V20A2,2 0 0,1 17,22H13.2V21.7A2.7,2.7 0 0,0 10.5,19C9,19 7.8,20.21 7.8,21.7V22H4A2,2 0 0,1 2,20V16.2H2.3C3.79,16.2 5,15 5,13.5C5,12 3.79,10.8 2.3,10.8H2V7A2,2 0 0,1 4,5H7.04C7.28,3.3 8.74,2 10.5,2C12.26,2 13.72,3.3 13.96,5H17A2,2 0 0,1 19,7V10.04C20.7,10.28 22,11.74 22,13.5M17,15H18.5A1.5,1.5 0 0,0 20,13.5A1.5,1.5 0 0,0 18.5,12H17V7H12V5.5A1.5,1.5 0 0,0 10.5,4A1.5,1.5 0 0,0 9,5.5V7H4V9.12C5.76,9.8 7,11.5 7,13.5C7,15.5 5.75,17.2 4,17.88V20H6.12C6.8,18.25 8.5,17 10.5,17C12.5,17 14.2,18.25 14.88,20H17V15Z","mdi-puzzle-remove-outline":"M13.2 22V21.7C13.2 20.21 12 19 10.5 19C9 19 7.8 20.21 7.8 21.7V22H4C2.9 22 2 21.11 2 20V16.2H2.3C3.79 16.2 5 15 5 13.5S3.79 10.8 2.3 10.8H2V7C2 5.9 2.9 5 4 5H7.04C7.28 3.3 8.74 2 10.5 2S13.72 3.3 13.96 5H17C18.11 5 19 5.9 19 7V10.04C20.7 10.28 22 11.74 22 13.5C22 13.6 22 13.7 21.97 13.79C21.35 13.44 20.67 13.2 19.93 13.08C19.75 12.46 19.18 12 18.5 12H17V7H12V5.5C12 4.67 11.33 4 10.5 4S9 4.67 9 5.5V7H4V9.12C5.76 9.8 7 11.5 7 13.5S5.75 17.2 4 17.88V20H6.12C6.8 18.25 8.5 17 10.5 17C11.47 17 12.37 17.3 13.12 17.81C13.04 18.19 13 18.59 13 19C13 20.1 13.3 21.12 13.81 22H13.2M21.12 15.46L19 17.59L16.88 15.46L15.47 16.88L17.59 19L15.47 21.12L16.88 22.54L19 20.41L21.12 22.54L22.54 21.12L20.41 19L22.54 16.88L21.12 15.46Z","mdi-qrcode-scan":"M4,4H10V10H4V4M20,4V10H14V4H20M14,15H16V13H14V11H16V13H18V11H20V13H18V15H20V18H18V20H16V18H13V20H11V16H14V15M16,15V18H18V15H16M4,20V14H10V20H4M6,6V8H8V6H6M16,6V8H18V6H16M6,16V18H8V16H6M4,11H6V13H4V11M9,11H13V15H11V13H9V11M11,6H13V10H11V6M2,2V6H0V2A2,2 0 0,1 2,0H6V2H2M22,0A2,2 0 0,1 24,2V6H22V2H18V0H22M2,18V22H6V24H2A2,2 0 0,1 0,22V18H2M22,22V18H24V22A2,2 0 0,1 22,24H18V22H22Z","mdi-quality-high":"M14.5,13.5H16.5V10.5H14.5M18,14A1,1 0 0,1 17,15H16.25V16.5H14.75V15H14A1,1 0 0,1 13,14V10A1,1 0 0,1 14,9H17A1,1 0 0,1 18,10M11,15H9.5V13H7.5V15H6V9H7.5V11.5H9.5V9H11M19,4H5C3.89,4 3,4.89 3,6V18A2,2 0 0,0 5,20H19A2,2 0 0,0 21,18V6C21,4.89 20.1,4 19,4Z","mdi-radar":"M19.07,4.93L17.66,6.34C19.1,7.79 20,9.79 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12C4,7.92 7.05,4.56 11,4.07V6.09C8.16,6.57 6,9.03 6,12A6,6 0 0,0 12,18A6,6 0 0,0 18,12C18,10.34 17.33,8.84 16.24,7.76L14.83,9.17C15.55,9.9 16,10.9 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12C8,10.14 9.28,8.59 11,8.14V10.28C10.4,10.63 10,11.26 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12C14,11.26 13.6,10.62 13,10.28V2H12A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,9.24 20.88,6.74 19.07,4.93Z","mdi-redo":"M18.4,10.6C16.55,9 14.15,8 11.5,8C6.85,8 2.92,11.03 1.54,15.22L3.9,16C4.95,12.81 7.95,10.5 11.5,10.5C13.45,10.5 15.23,11.22 16.62,12.38L13,16H22V7L18.4,10.6Z","mdi-refresh":"M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z","mdi-refresh-auto":"M11 8H13V14H11V8M15 1H9V3H15V1M12 20C8.13 20 5 16.87 5 13S8.13 6 12 6C15.54 6 18.45 8.62 18.93 12.03C19.65 12.08 20.34 12.23 21 12.5C20.87 10.57 20.16 8.81 19.03 7.39L20.45 5.97C20 5.46 19.55 5 19.04 4.56L17.62 6C16.07 4.74 14.12 4 12 4C7.03 4 3 8.03 3 13S7.03 22 12 22C12.34 22 12.67 22 13 21.94C12.63 21.35 12.35 20.69 12.18 20C12.12 20 12.06 20 12 20M22 18.5V14.5L20.83 15.67C20.11 14.95 19.11 14.5 18 14.5C15.79 14.5 14 16.29 14 18.5S15.79 22.5 18 22.5C19.68 22.5 21.12 21.47 21.71 20H20C19.54 20.61 18.82 21 18 21C16.62 21 15.5 19.88 15.5 18.5S16.62 16 18 16C18.69 16 19.32 16.28 19.77 16.73L18 18.5H22Z","mdi-refresh-circle":"M12 2A10 10 0 1 0 22 12A10 10 0 0 0 12 2M18 11H13L14.81 9.19A3.94 3.94 0 0 0 12 8A4 4 0 1 0 15.86 13H17.91A6 6 0 1 1 12 6A5.91 5.91 0 0 1 16.22 7.78L18 6Z","mdi-rename":"M15 16L11 20H21V16H15M12.06 7.19L3 16.25V20H6.75L15.81 10.94L12.06 7.19M18.71 8.04C19.1 7.65 19.1 7 18.71 6.63L16.37 4.29C16.17 4.09 15.92 4 15.66 4C15.41 4 15.15 4.1 14.96 4.29L13.13 6.12L16.88 9.87L18.71 8.04Z","mdi-restart":"M12,4C14.1,4 16.1,4.8 17.6,6.3C20.7,9.4 20.7,14.5 17.6,17.6C15.8,19.5 13.3,20.2 10.9,19.9L11.4,17.9C13.1,18.1 14.9,17.5 16.2,16.2C18.5,13.9 18.5,10.1 16.2,7.7C15.1,6.6 13.5,6 12,6V10.6L7,5.6L12,0.6V4M6.3,17.6C3.7,15 3.3,11 5.1,7.9L6.6,9.4C5.5,11.6 5.9,14.4 7.8,16.2C8.3,16.7 8.9,17.1 9.6,17.4L9,19.4C8,19 7.1,18.4 6.3,17.6Z","mdi-restore":"M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z","mdi-robot-outline":"M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z","mdi-routes":"M11,10H5L3,8L5,6H11V3L12,2L13,3V4H19L21,6L19,8H13V10H19L21,12L19,14H13V20A2,2 0 0,1 15,22H9A2,2 0 0,1 11,20V10Z","mdi-rss":"M6.18,15.64A2.18,2.18 0 0,1 8.36,17.82C8.36,19 7.38,20 6.18,20C5,20 4,19 4,17.82A2.18,2.18 0 0,1 6.18,15.64M4,4.44A15.56,15.56 0 0,1 19.56,20H16.73A12.73,12.73 0 0,0 4,7.27V4.44M4,10.1A9.9,9.9 0 0,1 13.9,20H11.07A7.07,7.07 0 0,0 4,12.93V10.1Z","mdi-scale-balance":"M12,3C10.73,3 9.6,3.8 9.18,5H3V7H4.95L2,14C1.53,16 3,17 5.5,17C8,17 9.56,16 9,14L6.05,7H9.17C9.5,7.85 10.15,8.5 11,8.83V20H2V22H22V20H13V8.82C13.85,8.5 14.5,7.85 14.82,7H17.95L15,14C14.53,16 16,17 18.5,17C21,17 22.56,16 22,14L19.05,7H21V5H14.83C14.4,3.8 13.27,3 12,3M12,5A1,1 0 0,1 13,6A1,1 0 0,1 12,7A1,1 0 0,1 11,6A1,1 0 0,1 12,5M5.5,10.25L7,14H4L5.5,10.25M18.5,10.25L20,14H17L18.5,10.25Z","mdi-seed-outline":"M17.2,5V5C17.8,5 18.4,5 18.9,5.1C19.1,7.4 19.1,12 16.4,15.2C14.4,17.7 11,19 6.4,19C6,19 5.5,19 5.1,19C4.9,14.4 5.8,10.8 7.9,8.5C10.4,5.6 14.4,5 17.2,5M17.2,3C11.7,3 1.6,5.1 3.2,20.8C4.3,20.9 5.4,21 6.4,21C24.3,21 20.7,3.3 20.7,3.3C20.7,3.3 19.3,3 17.2,3M17,7C7,7 7,17 7,17C11,9 17,7 17,7Z","mdi-select":"M4,3H5V5H3V4A1,1 0 0,1 4,3M20,3A1,1 0 0,1 21,4V5H19V3H20M15,5V3H17V5H15M11,5V3H13V5H11M7,5V3H9V5H7M21,20A1,1 0 0,1 20,21H19V19H21V20M15,21V19H17V21H15M11,21V19H13V21H11M7,21V19H9V21H7M4,21A1,1 0 0,1 3,20V19H5V21H4M3,15H5V17H3V15M21,15V17H19V15H21M3,11H5V13H3V11M21,11V13H19V11H21M3,7H5V9H3V7M21,7V9H19V7H21Z","mdi-selection-remove":"M20 20V17H22V20C22 21.11 21.1 22 20 22H17V20H20M2 20V17H4V20H7V22H4C2.9 22 2 21.1 2 20M10 20H14V22H10V20M14.59 8L12 10.59L9.41 8L8 9.41L10.59 12L8 14.59L9.41 16L12 13.41L14.59 16L16 14.59L13.41 12L16 9.41L14.59 8M20 10H22V14H20V10M2 10H4V14H2V10M2 4C2 2.89 2.9 2 4 2H7V4H4V7H2V4M22 4V7H20V4H17V2H20C21.1 2 22 2.9 22 4M10 2H14V4H10V2Z","mdi-send-check-outline":"M2 3V10L17 12L2 14V21L23 12M4 6.03L11.53 9.25L4 8.25M11.53 14.75L4 17.97V15.75M22 15.5L18.5 19L16.5 17L15 18.5L18.5 22L23.5 17Z","mdi-send-outline":"M4 6.03L11.5 9.25L4 8.25L4 6.03M11.5 14.75L4 17.97V15.75L11.5 14.75M2 3L2 10L17 12L2 14L2 21L23 12L2 3Z","mdi-server-network":"M13,19H14A1,1 0 0,1 15,20H22V22H15A1,1 0 0,1 14,23H10A1,1 0 0,1 9,22H2V20H9A1,1 0 0,1 10,19H11V17H4A1,1 0 0,1 3,16V12A1,1 0 0,1 4,11H20A1,1 0 0,1 21,12V16A1,1 0 0,1 20,17H13V19M4,3H20A1,1 0 0,1 21,4V8A1,1 0 0,1 20,9H4A1,1 0 0,1 3,8V4A1,1 0 0,1 4,3M9,7H10V5H9V7M9,15H10V13H9V15M5,5V7H7V5H5M5,13V15H7V13H5Z","mdi-server-network-off":"M13,19H14A1,1 0 0,1 15,20H15.73L13,17.27V19M22,20V21.18L20.82,20H22M21,22.72L19.73,24L17.73,22H15A1,1 0 0,1 14,23H10A1,1 0 0,1 9,22H2V20H9A1,1 0 0,1 10,19H11V17H4A1,1 0 0,1 3,16V12A1,1 0 0,1 4,11H6.73L4.73,9H4A1,1 0 0,1 3,8V7.27L1,5.27L2.28,4L21,22.72M4,3H20A1,1 0 0,1 21,4V8A1,1 0 0,1 20,9H9.82L7,6.18V5H5.82L3.84,3C3.89,3 3.94,3 4,3M20,11A1,1 0 0,1 21,12V16A1,1 0 0,1 20,17H17.82L11.82,11H20M9,7H10V5H9V7M9,15H10V14.27L9,13.27V15M5,13V15H7V13H5Z","mdi-server-network-outline":"M13 13V15H14C14.6 15 15 15.4 15 16H22V18H15C15 18.6 14.6 19 14 19H10C9.4 19 9 18.6 9 18H2V16H9C9 15.4 9.4 15 10 15H11V13H3.2C2.5 13 2 12.3 2 11.4V6.6C2 5.7 2.5 5 3.2 5H20.8C21.5 5 22 5.7 22 6.6V11.4C22 12.3 21.5 13 20.8 13H13M9 10V8H10V10H9M5 8H7V10H5V8M20 7H4V11H20V7Z","mdi-server-outline":"M2 4.6V9.4C2 10.3 2.5 11 3.2 11H20.9C21.5 11 22.1 10.3 22.1 9.4V4.6C22 3.7 21.5 3 20.8 3H3.2C2.5 3 2 3.7 2 4.6M10 8V6H9V8H10M5 8H7V6H5V8M20 9H4V5H20V9M2 14.6V19.4C2 20.3 2.5 21 3.2 21H20.9C21.5 21 22.1 20.3 22.1 19.4V14.6C22.1 13.7 21.6 13 20.9 13H3.2C2.5 13 2 13.7 2 14.6M10 18V16H9V18H10M5 18H7V16H5V18M20 19H4V15H20V19Z","mdi-shape-outline":"M11,13.5V21.5H3V13.5H11M9,15.5H5V19.5H9V15.5M12,2L17.5,11H6.5L12,2M12,5.86L10.08,9H13.92L12,5.86M17.5,13C20,13 22,15 22,17.5C22,20 20,22 17.5,22C15,22 13,20 13,17.5C13,15 15,13 17.5,13M17.5,15A2.5,2.5 0 0,0 15,17.5A2.5,2.5 0 0,0 17.5,20A2.5,2.5 0 0,0 20,17.5A2.5,2.5 0 0,0 17.5,15Z","mdi-shield-account-outline":"M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,3.18L19,6.3V11.22C19,12.92 18.5,14.65 17.65,16.17C16,14.94 13.26,14.5 12,14.5C10.74,14.5 8,14.94 6.35,16.17C5.5,14.65 5,12.92 5,11.22V6.3L12,3.18M12,6A3.5,3.5 0 0,0 8.5,9.5A3.5,3.5 0 0,0 12,13A3.5,3.5 0 0,0 15.5,9.5A3.5,3.5 0 0,0 12,6M12,8A1.5,1.5 0 0,1 13.5,9.5A1.5,1.5 0 0,1 12,11A1.5,1.5 0 0,1 10.5,9.5A1.5,1.5 0 0,1 12,8M12,16.5C13.57,16.5 15.64,17.11 16.53,17.84C15.29,19.38 13.7,20.55 12,21C10.3,20.55 8.71,19.38 7.47,17.84C8.37,17.11 10.43,16.5 12,16.5Z","mdi-shield-alert-outline":"M21,11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1L21,5V11M12,21C15.75,20 19,15.54 19,11.22V6.3L12,3.18L5,6.3V11.22C5,15.54 8.25,20 12,21M11,7H13V13H11V7M11,15H13V17H11V15Z","mdi-shield-check-outline":"M21,11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1L21,5V11M12,21C15.75,20 19,15.54 19,11.22V6.3L12,3.18L5,6.3V11.22C5,15.54 8.25,20 12,21M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9","mdi-shield-key-outline":"M21,11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1L21,5V11M12,21C15.75,20 19,15.54 19,11.22V6.3L12,3.18L5,6.3V11.22C5,15.54 8.25,20 12,21M12,6A3,3 0 0,1 15,9C15,10.31 14.17,11.42 13,11.83V14H15V16H13V18H11V11.83C9.83,11.42 9,10.31 9,9A3,3 0 0,1 12,6M12,8A1,1 0 0,0 11,9A1,1 0 0,0 12,10A1,1 0 0,0 13,9A1,1 0 0,0 12,8Z","mdi-shield-outline":"M21,11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1L21,5V11M12,21C15.75,20 19,15.54 19,11.22V6.3L12,3.18L5,6.3V11.22C5,15.54 8.25,20 12,21Z","mdi-shield-search":"M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M17.86,19.31C16.23,21.22 14.28,22.45 12,23C9.44,22.39 7.3,20.93 5.58,18.63C3.86,16.34 3,13.8 3,11V5L12,1L21,5V11C21,13.39 20.36,15.61 19.08,17.67L16.17,14.76C16.69,13.97 17,13 17,12A5,5 0 0,0 12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17C13,17 13.97,16.69 14.76,16.17L17.86,19.31Z","mdi-sort-alphabetical-ascending":"M19 17H22L18 21L14 17H17V3H19M11 13V15L7.67 19H11V21H5V19L8.33 15H5V13M9 3H7C5.9 3 5 3.9 5 5V11H7V9H9V11H11V5C11 3.9 10.11 3 9 3M9 7H7V5H9Z","mdi-sort-alphabetical-descending":"M19 7H22L18 3L14 7H17V21H19M11 13V15L7.67 19H11V21H5V19L8.33 15H5V13M9 3H7C5.9 3 5 3.9 5 5V11H7V9H9V11H11V5C11 3.9 10.11 3 9 3M9 7H7V5H9Z","mdi-sort-ascending":"M19 17H22L18 21L14 17H17V3H19M2 17H12V19H2M6 5V7H2V5M2 11H9V13H2V11Z","mdi-sort-clock-ascending-outline":"M20 17H23L19 21L15 17H18V3H20V17M8 5C4.14 5 1 8.13 1 12C1 15.87 4.13 19 8 19C11.86 19 15 15.87 15 12C15 8.13 11.87 5 8 5M8 7.15C10.67 7.15 12.85 9.32 12.85 12C12.85 14.68 10.68 16.85 8 16.85C5.32 16.85 3.15 14.68 3.15 12C3.15 9.32 5.32 7.15 8 7.15M7 9V12.69L10.19 14.53L10.94 13.23L8.5 11.82V9","mdi-sort-clock-descending-outline":"M18 7H15L19 3L23 7H20V21H18V7M8 5C4.14 5 1 8.13 1 12C1 15.87 4.13 19 8 19C11.86 19 15 15.87 15 12C15 8.13 11.87 5 8 5M8 7.15C10.67 7.15 12.85 9.32 12.85 12C12.85 14.68 10.68 16.85 8 16.85C5.32 16.85 3.15 14.68 3.15 12C3.15 9.32 5.32 7.15 8 7.15M7 9V12.69L10.19 14.53L10.94 13.23L8.5 11.82V9","mdi-sort-descending":"M19 7H22L18 3L14 7H17V21H19M2 17H12V19H2M6 5V7H2V5M2 11H9V13H2V11Z","mdi-sort-variant":"M3,13H15V11H3M3,6V8H21V6M3,18H9V16H3V18Z","mdi-source-branch":"M13,14C9.64,14 8.54,15.35 8.18,16.24C9.25,16.7 10,17.76 10,19A3,3 0 0,1 7,22A3,3 0 0,1 4,19C4,17.69 4.83,16.58 6,16.17V7.83C4.83,7.42 4,6.31 4,5A3,3 0 0,1 7,2A3,3 0 0,1 10,5C10,6.31 9.17,7.42 8,7.83V13.12C8.88,12.47 10.16,12 12,12C14.67,12 15.56,10.66 15.85,9.77C14.77,9.32 14,8.25 14,7A3,3 0 0,1 17,4A3,3 0 0,1 20,7C20,8.34 19.12,9.5 17.91,9.86C17.65,11.29 16.68,14 13,14M7,18A1,1 0 0,0 6,19A1,1 0 0,0 7,20A1,1 0 0,0 8,19A1,1 0 0,0 7,18M7,4A1,1 0 0,0 6,5A1,1 0 0,0 7,6A1,1 0 0,0 8,5A1,1 0 0,0 7,4M17,6A1,1 0 0,0 16,7A1,1 0 0,0 17,8A1,1 0 0,0 18,7A1,1 0 0,0 17,6Z","mdi-source-repository":"M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M12.75,13.5C15.5,13.5 16.24,11.47 16.43,10.4C17.34,10.11 18,9.26 18,8.25C18,7 17,6 15.75,6C14.5,6 13.5,7 13.5,8.25C13.5,9.19 14.07,10 14.89,10.33C14.67,11 14,12 12,12C10.62,12 9.66,12.35 9,12.84V8.87C9.87,8.56 10.5,7.73 10.5,6.75C10.5,5.5 9.5,4.5 8.25,4.5C7,4.5 6,5.5 6,6.75C6,7.73 6.63,8.56 7.5,8.87V15.13C6.63,15.44 6,16.27 6,17.25C6,18.5 7,19.5 8.25,19.5C9.5,19.5 10.5,18.5 10.5,17.25C10.5,16.32 9.94,15.5 9.13,15.18C9.41,14.5 10.23,13.5 12.75,13.5M8.25,16.5A0.75,0.75 0 0,1 9,17.25A0.75,0.75 0 0,1 8.25,18A0.75,0.75 0 0,1 7.5,17.25A0.75,0.75 0 0,1 8.25,16.5M8.25,6A0.75,0.75 0 0,1 9,6.75A0.75,0.75 0 0,1 8.25,7.5A0.75,0.75 0 0,1 7.5,6.75A0.75,0.75 0 0,1 8.25,6M15.75,7.5A0.75,0.75 0 0,1 16.5,8.25A0.75,0.75 0 0,1 15.75,9A0.75,0.75 0 0,1 15,8.25A0.75,0.75 0 0,1 15.75,7.5Z","mdi-speedometer":"M12,16A3,3 0 0,1 9,13C9,11.88 9.61,10.9 10.5,10.39L20.21,4.77L14.68,14.35C14.18,15.33 13.17,16 12,16M12,3C13.81,3 15.5,3.5 16.97,4.32L14.87,5.53C14,5.19 13,5 12,5A8,8 0 0,0 4,13C4,15.21 4.89,17.21 6.34,18.65H6.35C6.74,19.04 6.74,19.67 6.35,20.06C5.96,20.45 5.32,20.45 4.93,20.07V20.07C3.12,18.26 2,15.76 2,13A10,10 0 0,1 12,3M22,13C22,15.76 20.88,18.26 19.07,20.07V20.07C18.68,20.45 18.05,20.45 17.66,20.06C17.27,19.67 17.27,19.04 17.66,18.65V18.65C19.11,17.2 20,15.21 20,13C20,12 19.81,11 19.46,10.1L20.67,8C21.5,9.5 22,11.18 22,13Z","mdi-star":"M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z","mdi-storefront-outline":"M5.06 3C4.63 3 4.22 3.14 3.84 3.42S3.24 4.06 3.14 4.5L2.11 8.91C1.86 10 2.06 10.95 2.72 11.77L3 12.05V19C3 19.5 3.2 20 3.61 20.39S4.5 21 5 21H19C19.5 21 20 20.8 20.39 20.39S21 19.5 21 19V12.05L21.28 11.77C21.94 10.95 22.14 10 21.89 8.91L20.86 4.5C20.73 4.06 20.5 3.7 20.13 3.42C19.77 3.14 19.38 3 18.94 3H5.06M18.89 4.97L19.97 9.38C20.06 9.81 19.97 10.2 19.69 10.55C19.44 10.86 19.13 11 18.75 11C18.44 11 18.17 10.9 17.95 10.66C17.73 10.43 17.61 10.16 17.58 9.84L16.97 5L18.89 4.97M5.06 5H7.03L6.42 9.84C6.3 10.63 5.91 11 5.25 11C4.84 11 4.53 10.86 4.31 10.55C4.03 10.2 3.94 9.81 4.03 9.38L5.06 5M9.05 5H11V9.7C11 10.05 10.89 10.35 10.64 10.62C10.39 10.88 10.08 11 9.7 11C9.36 11 9.07 10.88 8.84 10.59S8.5 10 8.5 9.66V9.5L9.05 5M13 5H14.95L15.5 9.5C15.58 9.92 15.5 10.27 15.21 10.57C14.95 10.87 14.61 11 14.2 11C13.89 11 13.61 10.88 13.36 10.62C13.11 10.35 13 10.05 13 9.7V5M7.45 12.05C8.08 12.67 8.86 13 9.8 13C10.64 13 11.38 12.67 12 12.05C12.69 12.67 13.45 13 14.3 13C15.17 13 15.92 12.67 16.55 12.05C17.11 12.67 17.86 13 18.8 13H19.03V19H5V13H5.25C6.16 13 6.89 12.67 7.45 12.05Z","mdi-subtitles-outline":"M20,4A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4H20M20,18V6H4V18H20M6,10H8V12H6V10M6,14H14V16H6V14M16,14H18V16H16V14M10,10H18V12H10V10Z","mdi-svg":"M5.13,10.71H8.87L6.22,8.06C5.21,8.06 4.39,7.24 4.39,6.22A1.83,1.83 0 0,1 6.22,4.39C7.24,4.39 8.06,5.21 8.06,6.22L10.71,8.87V5.13C10,4.41 10,3.25 10.71,2.54C11.42,1.82 12.58,1.82 13.29,2.54C14,3.25 14,4.41 13.29,5.13V8.87L15.95,6.22C15.95,5.21 16.76,4.39 17.78,4.39C18.79,4.39 19.61,5.21 19.61,6.22C19.61,7.24 18.79,8.06 17.78,8.06L15.13,10.71H18.87C19.59,10 20.75,10 21.46,10.71C22.18,11.42 22.18,12.58 21.46,13.29C20.75,14 19.59,14 18.87,13.29H15.13L17.78,15.95C18.79,15.95 19.61,16.76 19.61,17.78A1.83,1.83 0 0,1 17.78,19.61C16.76,19.61 15.95,18.79 15.95,17.78L13.29,15.13V18.87C14,19.59 14,20.75 13.29,21.46C12.58,22.18 11.42,22.18 10.71,21.46C10,20.75 10,19.59 10.71,18.87V15.13L8.06,17.78C8.06,18.79 7.24,19.61 6.22,19.61C5.21,19.61 4.39,18.79 4.39,17.78C4.39,16.76 5.21,15.95 6.22,15.95L8.87,13.29H5.13C4.41,14 3.25,14 2.54,13.29C1.82,12.58 1.82,11.42 2.54,10.71C3.25,10 4.41,10 5.13,10.71Z","mdi-swap-vertical":"M9,3L5,7H8V14H10V7H13M16,17V10H14V17H11L15,21L19,17H16Z","mdi-sync":"M12,18A6,6 0 0,1 6,12C6,11 6.25,10.03 6.7,9.2L5.24,7.74C4.46,8.97 4,10.43 4,12A8,8 0 0,0 12,20V23L16,19L12,15M12,4V1L8,5L12,9V6A6,6 0 0,1 18,12C18,13 17.75,13.97 17.3,14.8L18.76,16.26C19.54,15.03 20,13.57 20,12A8,8 0 0,0 12,4Z","mdi-tag-multiple-outline":"M21.4 11.6L12.4 2.6C12 2.2 11.5 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.5 2.2 12 2.6 12.4L11.6 21.4C12 21.8 12.5 22 13 22C13.5 22 14 21.8 14.4 21.4L21.4 14.4C21.8 14 22 13.5 22 13C22 12.5 21.8 12 21.4 11.6M13 20L4 11V4H11L20 13M6.5 5C7.3 5 8 5.7 8 6.5S7.3 8 6.5 8 5 7.3 5 6.5 5.7 5 6.5 5M10.1 8.9L11.5 7.5L17 13L15.6 14.4L10.1 8.9M7.6 11.4L9 10L13 14L11.6 15.4L7.6 11.4Z","mdi-tag-outline":"M21.41 11.58L12.41 2.58A2 2 0 0 0 11 2H4A2 2 0 0 0 2 4V11A2 2 0 0 0 2.59 12.42L11.59 21.42A2 2 0 0 0 13 22A2 2 0 0 0 14.41 21.41L21.41 14.41A2 2 0 0 0 22 13A2 2 0 0 0 21.41 11.58M13 20L4 11V4H11L20 13M6.5 5A1.5 1.5 0 1 1 5 6.5A1.5 1.5 0 0 1 6.5 5Z","mdi-tag-text-outline":"M21.4 11.6L12.4 2.6C12 2.2 11.5 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.5 2.2 12 2.6 12.4L11.6 21.4C12 21.8 12.5 22 13 22C13.5 22 14 21.8 14.4 21.4L21.4 14.4C21.8 14 22 13.5 22 13C22 12.5 21.8 12 21.4 11.6M13 20L4 11V4H11L20 13M6.5 5C7.3 5 8 5.7 8 6.5S7.3 8 6.5 8 5 7.3 5 6.5 5.7 5 6.5 5M10.1 8.9L11.5 7.5L17 13L15.6 14.4L10.1 8.9M7.6 11.4L9 10L13 14L11.6 15.4L7.6 11.4Z","mdi-television-classic":"M8.16,3L6.75,4.41L9.34,7H4C2.89,7 2,7.89 2,9V19C2,20.11 2.89,21 4,21H20C21.11,21 22,20.11 22,19V9C22,7.89 21.11,7 20,7H14.66L17.25,4.41L15.84,3L12,6.84L8.16,3M4,9H17V19H4V9M19.5,9A1,1 0 0,1 20.5,10A1,1 0 0,1 19.5,11A1,1 0 0,1 18.5,10A1,1 0 0,1 19.5,9M19.5,12A1,1 0 0,1 20.5,13A1,1 0 0,1 19.5,14A1,1 0 0,1 18.5,13A1,1 0 0,1 19.5,12Z","mdi-television-guide":"M21,17V5H3V17H21M21,3A2,2 0 0,1 23,5V17A2,2 0 0,1 21,19H16V21H8V19H3A2,2 0 0,1 1,17V5A2,2 0 0,1 3,3H21M5,7H11V11H5V7M5,13H11V15H5V13M13,7H19V9H13V7M13,11H19V15H13V11Z","mdi-television-off":"M0.5,2.77L1.78,1.5L21,20.72L19.73,22L16.73,19H16V21H8V19H3A2,2 0 0,1 1,17V5C1,4.5 1.17,4.07 1.46,3.73L0.5,2.77M21,17V5H7.82L5.82,3H21A2,2 0 0,1 23,5V17C23,17.85 22.45,18.59 21.7,18.87L19.82,17H21M3,17H14.73L3,5.27V17Z","mdi-television-play":"M21,17V5H3V17H21M21,3A2,2 0 0,1 23,5V17A2,2 0 0,1 21,19H16V21H8V19H3A2,2 0 0,1 1,17V5A2,2 0 0,1 3,3H21M5,7H11V11H5V7M5,13H11V15H5V13M13,7H19V9H13V7M13,11H19V15H13V11Z","mdi-text-box-edit-outline":"M10 21H5C3.89 21 3 20.11 3 19V5C3 3.89 3.89 3 5 3H19C20.11 3 21 3.89 21 5V10.33C20.7 10.21 20.37 10.14 20.04 10.14C19.67 10.14 19.32 10.22 19 10.37V5H5V19H10.11L10 19.11V21M7 9H17V7H7V9M7 17H12.11L14 15.12V15H7V17M7 13H16.12L17 12.12V11H7V13M21.7 13.58L20.42 12.3C20.21 12.09 19.86 12.09 19.65 12.3L18.65 13.3L20.7 15.35L21.7 14.35C21.91 14.14 21.91 13.79 21.7 13.58M12 22H14.06L20.11 15.93L18.06 13.88L12 19.94V22Z","mdi-text-box-outline":"M5,3C3.89,3 3,3.89 3,5V19C3,20.11 3.89,21 5,21H19C20.11,21 21,20.11 21,19V5C21,3.89 20.11,3 19,3H5M5,5H19V19H5V5M7,7V9H17V7H7M7,11V13H17V11H7M7,15V17H14V15H7Z","mdi-text-box-search-outline":"M15.5,12C18,12 20,14 20,16.5C20,17.38 19.75,18.21 19.31,18.9L22.39,22L21,23.39L17.88,20.32C17.19,20.75 16.37,21 15.5,21C13,21 11,19 11,16.5C11,14 13,12 15.5,12M15.5,14A2.5,2.5 0 0,0 13,16.5A2.5,2.5 0 0,0 15.5,19A2.5,2.5 0 0,0 18,16.5A2.5,2.5 0 0,0 15.5,14M5,3H19C20.11,3 21,3.89 21,5V13.03C20.5,12.23 19.81,11.54 19,11V5H5V19H9.5C9.81,19.75 10.26,20.42 10.81,21H5C3.89,21 3,20.11 3,19V5C3,3.89 3.89,3 5,3M7,7H17V9H7V7M7,11H12.03C11.23,11.5 10.54,12.19 10,13H7V11M7,15H9.17C9.06,15.5 9,16 9,16.5V17H7V15Z","mdi-text-long":"M4,5H20V7H4V5M4,9H20V11H4V9M4,13H20V15H4V13M4,17H14V19H4V17Z","mdi-text-search":"M19.31 18.9L22.39 22L21 23.39L17.88 20.32C17.19 20.75 16.37 21 15.5 21C13 21 11 19 11 16.5C11 14 13 12 15.5 12C18 12 20 14 20 16.5C20 17.38 19.75 18.21 19.31 18.9M15.5 19C16.88 19 18 17.88 18 16.5C18 15.12 16.88 14 15.5 14C14.12 14 13 15.12 13 16.5C13 17.88 14.12 19 15.5 19M21 4V6H3V4H21M3 16V14H9V16H3M3 11V9H21V11H18.97C17.96 10.37 16.77 10 15.5 10C14.23 10 13.04 10.37 12.03 11H3Z","mdi-timeline-clock-outline":"M4 2V8H2V2H4M2 22V16H4V22H2M5 12C5 13.11 4.11 14 3 14C1.9 14 1 13.11 1 12C1 10.9 1.9 10 3 10C4.11 10 5 10.9 5 12M16 4C20.42 4 24 7.58 24 12C24 16.42 20.42 20 16 20C12.4 20 9.36 17.62 8.35 14.35L6 12L8.35 9.65C9.36 6.38 12.4 4 16 4M16 6C12.69 6 10 8.69 10 12C10 15.31 12.69 18 16 18C19.31 18 22 15.31 22 12C22 8.69 19.31 6 16 6M15 13V8H16.5V12.2L19.5 14L18.68 15.26L15 13Z","mdi-timer-refresh-outline":"M11 8H13V14H11V8M15 1H9V3H15V1M12 20C8.13 20 5 16.87 5 13S8.13 6 12 6C15.54 6 18.45 8.62 18.93 12.03C19.65 12.08 20.34 12.23 21 12.5C20.87 10.57 20.16 8.81 19.03 7.39L20.45 5.97C20 5.46 19.55 5 19.04 4.56L17.62 6C16.07 4.74 14.12 4 12 4C7.03 4 3 8.03 3 13S7.03 22 12 22C12.34 22 12.67 22 13 21.94C12.63 21.35 12.35 20.69 12.18 20C12.12 20 12.06 20 12 20M22 18.5V14.5L20.83 15.67C20.11 14.95 19.11 14.5 18 14.5C15.79 14.5 14 16.29 14 18.5S15.79 22.5 18 22.5C19.68 22.5 21.12 21.47 21.71 20H20C19.54 20.61 18.82 21 18 21C16.62 21 15.5 19.88 15.5 18.5S16.62 16 18 16C18.69 16 19.32 16.28 19.77 16.73L18 18.5H22Z","mdi-timer-sand":"M6,2H18V8H18V8L14,12L18,16V16H18V22H6V16H6V16L10,12L6,8V8H6V2M16,16.5L12,12.5L8,16.5V20H16V16.5M12,11.5L16,7.5V4H8V7.5L12,11.5M10,6H14V6.75L12,8.75L10,6.75V6Z","mdi-timer-sync-outline":"M11 8H13V14H11V8M12 20C8.13 20 5 16.87 5 13S8.13 6 12 6C15.19 6 17.88 8.14 18.72 11.05C19 11 19.24 11 19.5 11C19.94 11 20.38 11.05 20.8 11.13C20.5 9.74 19.89 8.46 19.03 7.39L20.45 5.97C20 5.46 19.55 5 19.04 4.56L17.62 6C16.07 4.74 14.12 4 12 4C7.03 4 3 8.03 3 13S7.03 22 12 22C12.87 22 13.7 21.87 14.5 21.65C14.05 21.11 13.7 20.5 13.45 19.85C13 19.95 12.5 20 12 20M15 1H9V3H15V1M19 13.5V12L16.75 14.25L19 16.5V15C20.38 15 21.5 16.12 21.5 17.5C21.5 17.9 21.41 18.28 21.24 18.62L22.33 19.71C22.75 19.08 23 18.32 23 17.5C23 15.29 21.21 13.5 19 13.5M19 20C17.62 20 16.5 18.88 16.5 17.5C16.5 17.1 16.59 16.72 16.76 16.38L15.67 15.29C15.25 15.92 15 16.68 15 17.5C15 19.71 16.79 21.5 19 21.5V23L21.25 20.75L19 18.5V20Z","mdi-tools":"M21.71 20.29L20.29 21.71A1 1 0 0 1 18.88 21.71L7 9.85A3.81 3.81 0 0 1 6 10A4 4 0 0 1 2.22 4.7L4.76 7.24L5.29 6.71L6.71 5.29L7.24 4.76L4.7 2.22A4 4 0 0 1 10 6A3.81 3.81 0 0 1 9.85 7L21.71 18.88A1 1 0 0 1 21.71 20.29M2.29 18.88A1 1 0 0 0 2.29 20.29L3.71 21.71A1 1 0 0 0 5.12 21.71L10.59 16.25L7.76 13.42M20 2L16 4V6L13.83 8.17L15.83 10.17L18 8H20L22 4Z","mdi-translate":"M12.87,15.07L10.33,12.56L10.36,12.53C12.1,10.59 13.34,8.36 14.07,6H17V4H10V2H8V4H1V6H12.17C11.5,7.92 10.44,9.75 9,11.35C8.07,10.32 7.3,9.19 6.69,8H4.69C5.42,9.63 6.42,11.17 7.67,12.56L2.58,17.58L4,19L9,14L12.11,17.11L12.87,15.07M18.5,10H16.5L12,22H14L15.12,19H19.87L21,22H23L18.5,10M15.88,17L17.5,12.67L19.12,17H15.88Z","mdi-translate-variant":"M11 1H3C1.9 1 1 1.9 1 3V15L4 12H9V11C9 8.8 10.79 7 13 7V3C13 1.9 12.1 1 11 1M11 4L9.5 4C9.16 5.19 8.54 6.3 7.68 7.26L7.66 7.28L8.92 8.53L8.55 9.54L7 8L4.5 10.5L3.81 9.77L6.34 7.28C5.72 6.59 5.22 5.82 4.86 5H5.85C6.16 5.6 6.54 6.17 7 6.68C7.72 5.88 8.24 4.97 8.57 4L3 4V3H6.5V2H7.5V3H11V4M21 9H13C11.9 9 11 9.9 11 11V18C11 19.1 11.9 20 13 20H20L23 23V11C23 9.9 22.1 9 21 9M19.63 19L18.78 16.75H15.22L14.38 19H12.88L16.25 10H17.75L21.13 19H19.63M17 12L18.22 15.25H15.79L17 12Z","mdi-trash-can-outline":"M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z","mdi-tray-arrow-down":"M2 12H4V17H20V12H22V17C22 18.11 21.11 19 20 19H4C2.9 19 2 18.11 2 17V12M12 15L17.55 9.54L16.13 8.13L13 11.25V2H11V11.25L7.88 8.13L6.46 9.55L12 15Z","mdi-tray-remove":"M2.39 1.73L1.11 3L4.21 6.1C4.08 6.39 4 6.69 4 7V17C4 19.21 7.59 21 12 21C14.3 21 16.38 20.5 17.84 19.73L20.84 22.73L22.11 21.46L2.39 1.73M6 9.64C6.76 10.07 7.7 10.42 8.76 10.65L12.11 14C12.07 14 12.04 14 12 14C9.58 14 7.3 13.4 6 12.45V9.64M12 19C8.13 19 6 17.5 6 17V14.77C7.61 15.55 9.72 16 12 16C12.68 16 13.34 15.95 14 15.87L16.34 18.23C15.33 18.65 13.87 19 12 19M8.64 5.44L7.06 3.86C8.42 3.33 10.13 3 12 3C16.42 3 20 4.79 20 7V16.8L18 14.8V14.77L18 14.78L16.45 13.25C17.05 13.03 17.58 12.76 18 12.45V9.64C16.97 10.22 15.61 10.65 14.06 10.86L12.19 9C15.94 8.94 18 7.5 18 7C18 6.5 15.87 5 12 5C10.66 5 9.54 5.18 8.64 5.44Z","mdi-trophy-outline":"M18 2C17.1 2 16 3 16 4H8C8 3 6.9 2 6 2H2V11C2 12 3 13 4 13H6.2C6.6 15 7.9 16.7 11 17V19.08C8 19.54 8 22 8 22H16C16 22 16 19.54 13 19.08V17C16.1 16.7 17.4 15 17.8 13H20C21 13 22 12 22 11V2H18M6 11H4V4H6V11M16 11.5C16 13.43 15.42 15 12 15C8.59 15 8 13.43 8 11.5V6H16V11.5M20 11H18V4H20V11Z","mdi-tune-variant":"M8 13C6.14 13 4.59 14.28 4.14 16H2V18H4.14C4.59 19.72 6.14 21 8 21S11.41 19.72 11.86 18H22V16H11.86C11.41 14.28 9.86 13 8 13M8 19C6.9 19 6 18.1 6 17C6 15.9 6.9 15 8 15S10 15.9 10 17C10 18.1 9.1 19 8 19M19.86 6C19.41 4.28 17.86 3 16 3S12.59 4.28 12.14 6H2V8H12.14C12.59 9.72 14.14 11 16 11S19.41 9.72 19.86 8H22V6H19.86M16 9C14.9 9 14 8.1 14 7C14 5.9 14.9 5 16 5S18 5.9 18 7C18 8.1 17.1 9 16 9Z","mdi-tune-vertical":"M7 3H5V9H7V3M19 3H17V13H19V3M3 13H5V21H7V13H9V11H3V13M15 7H13V3H11V7H9V9H15V7M11 21H13V11H11V21M15 15V17H17V21H19V17H21V15H15Z","mdi-tune-vertical-variant":"M8 12.14V2H6V12.14C4.28 12.59 3 14.14 3 16S4.28 19.41 6 19.86V22H8V19.86C9.72 19.41 11 17.86 11 16S9.72 12.59 8 12.14M7 14C8.1 14 9 14.9 9 16S8.1 18 7 18C5.9 18 5 17.1 5 16S5.9 14 7 14M18 2H16V4.14C14.28 4.59 13 6.14 13 8S14.28 11.41 16 11.86V22H18V11.86C19.72 11.41 21 9.86 21 8S19.72 4.59 18 4.14V2M17 6C18.1 6 19 6.9 19 8S18.1 10 17 10C15.9 10 15 9.1 15 8S15.9 6 17 6Z","mdi-update":"M21,10.12H14.22L16.96,7.3C14.23,4.6 9.81,4.5 7.08,7.2C4.35,9.91 4.35,14.28 7.08,17C9.81,19.7 14.23,19.7 16.96,17C18.32,15.65 19,14.08 19,12.1H21C21,14.08 20.12,16.65 18.36,18.39C14.85,21.87 9.15,21.87 5.64,18.39C2.14,14.92 2.11,9.28 5.62,5.81C9.13,2.34 14.76,2.34 18.27,5.81L21,3V10.12M12.5,8V12.25L16,14.33L15.28,15.54L11,13V8H12.5Z","mdi-upload":"M9,16V10H5L12,3L19,10H15V16H9M5,20V18H19V20H5Z","mdi-video-outline":"M15,8V16H5V8H15M16,6H4A1,1 0 0,0 3,7V17A1,1 0 0,0 4,18H16A1,1 0 0,0 17,17V13.5L21,17.5V6.5L17,10.5V7A1,1 0 0,0 16,6Z","mdi-view-dashboard-edit-outline":"M21 13.1C20.9 13.1 20.7 13.2 20.6 13.3L19.6 14.3L21.7 16.4L22.7 15.4C22.9 15.2 22.9 14.8 22.7 14.6L21.4 13.3C21.3 13.2 21.2 13.1 21 13.1M19.1 14.9L13 20.9V23H15.1L21.2 16.9L19.1 14.9M21 3H13V9H21V3M19 7H15V5H19V7M13 18.06V11H21V11.1C20.24 11.1 19.57 11.5 19.19 11.89L18.07 13H15V16.07L13 18.06M11 3H3V13H11V3M9 11H5V5H9V11M11 20.06V15H3V21H11V20.06M9 19H5V17H9V19Z","mdi-view-dashboard-outline":"M19,5V7H15V5H19M9,5V11H5V5H9M19,13V19H15V13H19M9,17V19H5V17H9M21,3H13V9H21V3M11,3H3V13H11V3M21,11H13V21H21V11M11,15H3V21H11V15Z","mdi-view-grid-outline":"M3 11H11V3H3M5 5H9V9H5M13 21H21V13H13M15 15H19V19H15M3 21H11V13H3M5 15H9V19H5M13 3V11H21V3M19 9H15V5H19Z","mdi-view-grid-plus-outline":"M3 21H11V13H3M5 15H9V19H5M3 11H11V3H3M5 5H9V9H5M13 3V11H21V3M19 9H15V5H19M18 16H21V18H18V21H16V18H13V16H16V13H18Z","mdi-view-list-outline":"M3 5V19H20V5H3M7 7V9H5V7H7M5 13V11H7V13H5M5 15H7V17H5V15M18 17H9V15H18V17M18 13H9V11H18V13M18 9H9V7H18V9Z","mdi-waves":"M21 8C19.5 8 18.7 9.4 19.1 10.5L15.5 14.1C15.2 14 14.8 14 14.5 14.1L11.9 11.5C12.3 10.4 11.5 9 10 9C8.6 9 7.7 10.4 8.1 11.5L3.5 16C2.4 15.7 1 16.5 1 18C1 19.1 1.9 20 3 20C4.4 20 5.3 18.6 4.9 17.5L9.4 12.9C9.7 13 10.1 13 10.4 12.9L13 15.5C12.7 16.5 13.5 18 15 18C16.5 18 17.3 16.6 16.9 15.5L20.5 11.9C21.6 12.2 23 11.4 23 10C23 8.9 22.1 8 21 8M15 9L15.9 6.9L18 6L15.9 5.1L15 3L14.1 5.1L12 6L14.1 6.9L15 9M3.5 11L4 9L6 8.5L4 8L3.5 6L3 8L1 8.5L3 9L3.5 11Z","mdi-weather-night":"M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z","mdi-weather-sunny":"M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,6.65C6.9,7.16 6.36,7.78 5.94,8.5C5.5,9.24 5.25,10 5.11,10.79L3.34,7M3.36,17L5.12,13.23C5.26,14 5.53,14.78 5.95,15.5C6.37,16.24 6.91,16.86 7.5,17.37L3.36,17M20.65,7L18.88,10.79C18.74,10 18.47,9.23 18.05,8.5C17.63,7.78 17.1,7.15 16.5,6.64L20.65,7M20.64,17L16.5,17.36C17.09,16.85 17.62,16.22 18.04,15.5C18.46,14.77 18.73,14 18.87,13.21L20.64,17M12,22L9.59,18.56C10.33,18.83 11.14,19 12,19C12.82,19 13.63,18.83 14.37,18.56L12,22Z","mdi-web":"M16.36,14C16.44,13.34 16.5,12.68 16.5,12C16.5,11.32 16.44,10.66 16.36,10H19.74C19.9,10.64 20,11.31 20,12C20,12.69 19.9,13.36 19.74,14M14.59,19.56C15.19,18.45 15.65,17.25 15.97,16H18.92C17.96,17.65 16.43,18.93 14.59,19.56M14.34,14H9.66C9.56,13.34 9.5,12.68 9.5,12C9.5,11.32 9.56,10.65 9.66,10H14.34C14.43,10.65 14.5,11.32 14.5,12C14.5,12.68 14.43,13.34 14.34,14M12,19.96C11.17,18.76 10.5,17.43 10.09,16H13.91C13.5,17.43 12.83,18.76 12,19.96M8,8H5.08C6.03,6.34 7.57,5.06 9.4,4.44C8.8,5.55 8.35,6.75 8,8M5.08,16H8C8.35,17.25 8.8,18.45 9.4,19.56C7.57,18.93 6.03,17.65 5.08,16M4.26,14C4.1,13.36 4,12.69 4,12C4,11.31 4.1,10.64 4.26,10H7.64C7.56,10.66 7.5,11.32 7.5,12C7.5,12.68 7.56,13.34 7.64,14M12,4.03C12.83,5.23 13.5,6.57 13.91,8H10.09C10.5,6.57 11.17,5.23 12,4.03M18.92,8H15.97C15.65,6.75 15.19,5.55 14.59,4.44C16.43,5.07 17.96,6.34 18.92,8M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z","mdi-web-off":"M9.4 4.44C9.19 4.83 9 5.23 8.84 5.64L10.37 7.17C10.78 6.05 11.33 5 12 4.03C12.83 5.23 13.5 6.57 13.91 8H11.2L13.2 10H14.34C14.4 10.41 14.44 10.84 14.47 11.27L16.44 13.24C16.47 12.83 16.5 12.42 16.5 12C16.5 11.32 16.44 10.66 16.36 10H19.74C19.9 10.64 20 11.31 20 12S19.9 13.36 19.74 14H17.2L20.5 17.28C21.44 15.75 22 13.94 22 12C22 6.5 17.5 2 12 2C10.06 2 8.25 2.56 6.72 3.5L8.18 5C8.57 4.77 9 4.58 9.4 4.44M18.92 8H15.97C15.65 6.75 15.19 5.55 14.59 4.44C16.43 5.07 17.96 6.34 18.92 8M2.39 1.73L1.11 3L4.06 5.95C2.77 7.63 2 9.73 2 12C2 17.5 6.5 22 12 22C14.28 22 16.37 21.23 18.06 19.95L20.84 22.73L22.11 21.46L2.39 1.73M5.5 7.37L6.11 8H5.08C5.2 7.78 5.34 7.58 5.5 7.37M4.26 14C4.1 13.36 4 12.69 4 12S4.1 10.64 4.26 10H7.64C7.56 10.66 7.5 11.32 7.5 12S7.56 13.34 7.64 14H4.26M5.08 16H8C8.35 17.25 8.8 18.45 9.4 19.56C7.57 18.93 6.03 17.65 5.08 16M9.5 12C9.5 11.8 9.5 11.61 9.53 11.42L12.11 14H9.66C9.56 13.34 9.5 12.68 9.5 12M12 19.96C11.17 18.76 10.5 17.43 10.09 16H13.91C13.5 17.43 12.83 18.76 12 19.96M14.59 19.56C14.96 18.88 15.26 18.15 15.5 17.41L16.62 18.5C16 18.95 15.32 19.31 14.59 19.56Z","mdi-wechat":"M9.5,4C5.36,4 2,6.69 2,10C2,11.89 3.08,13.56 4.78,14.66L4,17L6.5,15.5C7.39,15.81 8.37,16 9.41,16C9.15,15.37 9,14.7 9,14C9,10.69 12.13,8 16,8C16.19,8 16.38,8 16.56,8.03C15.54,5.69 12.78,4 9.5,4M6.5,6.5A1,1 0 0,1 7.5,7.5A1,1 0 0,1 6.5,8.5A1,1 0 0,1 5.5,7.5A1,1 0 0,1 6.5,6.5M11.5,6.5A1,1 0 0,1 12.5,7.5A1,1 0 0,1 11.5,8.5A1,1 0 0,1 10.5,7.5A1,1 0 0,1 11.5,6.5M16,9C12.69,9 10,11.24 10,14C10,16.76 12.69,19 16,19C16.67,19 17.31,18.92 17.91,18.75L20,20L19.38,18.13C20.95,17.22 22,15.71 22,14C22,11.24 19.31,9 16,9M14,11.5A1,1 0 0,1 15,12.5A1,1 0 0,1 14,13.5A1,1 0 0,1 13,12.5A1,1 0 0,1 14,11.5M18,11.5A1,1 0 0,1 19,12.5A1,1 0 0,1 18,13.5A1,1 0 0,1 17,12.5A1,1 0 0,1 18,11.5Z","mdi-wrench-outline":"M22.61,19L13.53,9.91C14.46,7.57 14,4.81 12.09,2.91C9.79,0.61 6.21,0.4 3.66,2.26L7.5,6.11L6.08,7.5L2.25,3.69C0.39,6.23 0.6,9.82 2.9,12.11C4.76,13.97 7.47,14.46 9.79,13.59L18.9,22.7C19.29,23.09 19.92,23.09 20.31,22.7L22.61,20.4C23,20 23,19.39 22.61,19M19.61,20.59L10.15,11.13C9.54,11.58 8.86,11.85 8.15,11.95C6.79,12.15 5.36,11.74 4.32,10.7C3.37,9.76 2.93,8.5 3,7.26L6.09,10.35L10.33,6.11L7.24,3C8.5,2.95 9.73,3.39 10.68,4.33C11.76,5.41 12.17,6.9 11.92,8.29C11.8,9 11.5,9.66 11.04,10.25L20.5,19.7L19.61,20.59Z"};
function __dw2ToneCss(tone) {
  if (tone === "success") return "rgb(var(--v-theme-success))";
  if (tone === "warning") return "rgb(var(--v-theme-warning))";
  if (tone === "error") return "rgb(var(--v-theme-error))";
  if (tone === "muted") return "rgba(var(--v-theme-on-surface),.30)";
  if (tone === "primary") return "rgb(var(--v-theme-primary))";
  return "rgb(var(--dw2-accent))";
}
function __dw2ChartNode(spec, P, h) {
  if (!spec || typeof spec !== "object") return null;
  const clean = (v) => __dw2Clean(v);
  const fmt = (v) => {
    if (v == null || v === "") return "-";
    const n = Number(v);
    if (!isFinite(n)) return String(v);
    if (Math.abs(n) >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
    return String(Math.round(n * 10) / 10);
  };
  const titleRow = (title, caption) => h("div", { class: P + "-chead" }, [
    h("span", { class: P + "-ctitle", title: clean(title) }, clean(title)),
    caption ? h("span", { class: P + "-cval" }, clean(caption)) : null,
  ]);
  if (spec.type === "bars") {
    const raw = Array.isArray(spec.items) ? spec.items.slice(-7) : [];
    if (!raw.length) return null;
    const vals = raw.map((x) => Math.max(0, Number(x && x.value) || 0));
    const max = Math.max.apply(null, vals.concat([1]));
    const cols = raw.map((x, i) => {
      const v = vals[i];
      const pct = v > 0 ? Math.max(8, Math.round((v / max) * 100)) : 0;
      const tone = x && x.tone;
      const lab = clean(x && x.label);
      const disp = x && x.display != null ? clean(x.display) : fmt(v) + (spec.unit ? " " + spec.unit : "");
      return h("div", { class: P + "-bcol", title: lab + (lab ? " · " : "") + disp }, [
        h("div", { class: P + "-btrack" }, [
          h("div", {
            class: P + "-bar" + (tone && tone !== "primary" ? " " + P + "-bar--" + tone : "") + (v <= 0 ? " " + P + "-bar--zero" : ""),
            style: { height: pct + "%" },
          }),
        ]),
        spec.showValues === false ? null : h("div", { class: P + "-bval" + (v <= 0 ? " " + P + "-bval--zero" : "") }, v <= 0 ? "0" : disp),
        h("div", { class: P + "-blab", title: lab }, lab),
      ]);
    });
    return h("div", { class: P + "-chart" }, [titleRow(spec.title || "", spec.caption), h("div", { class: P + "-bars" }, cols)]);
  }
  if (spec.type === "hbars") {
    const raw = Array.isArray(spec.items) ? spec.items.slice(0, 4) : [];
    if (!raw.length) return null;
    const vals = raw.map((x) => Math.max(0, Number(x && x.value) || 0));
    const max = Math.max.apply(null, vals.concat([1]));
    const rows = raw.map((x, i) => {
      const v = vals[i];
      const pct = v > 0 ? Math.max(6, Math.round((v / max) * 100)) : 0;
      const tone = x && x.tone;
      const lab = clean(x && x.label);
      const disp = x && x.display != null ? clean(x.display) : fmt(v) + (spec.unit ? " " + spec.unit : "");
      return h("div", { class: P + "-hbrow", title: lab + " · " + disp }, [
        h("span", { class: P + "-hblab" }, lab),
        h("div", { class: P + "-hbtrack" }, [
          h("div", {
            class: P + "-hbfill" + (tone && tone !== "primary" ? " " + P + "-hbfill--" + tone : "") + (v <= 0 ? " " + P + "-hbfill--zero" : ""),
            style: { width: pct + "%" },
          }),
        ]),
        h("span", { class: P + "-hbval" }, disp),
      ]);
    });
    return h("div", { class: P + "-chart" }, [titleRow(spec.title || "", spec.caption), h("div", { class: P + "-hbars" }, rows)]);
  }
  if (spec.type === "donut") {
    const segs = (Array.isArray(spec.segments) ? spec.segments : [])
      .filter((x) => x)
      .map((x) => ({ label: clean(x.label), value: Math.max(0, Number(x.value) || 0), tone: x.tone || "primary" }));
    const total = segs.reduce((a, x) => a + x.value, 0);
    if (!segs.length || total <= 0) return null;
    const R = 27, C = 2 * Math.PI * R, SW = 8;
    const visible = segs.filter((x) => x.value > 0);
    const gap = visible.length > 1 ? 1.6 : 0;
    let acc = 0;
    const circles = visible.map((x) => {
      const len = Math.max(0.5, (x.value / total) * C - gap);
      const dash = len.toFixed(2) + " " + (C - len).toFixed(2);
      const off = (-acc).toFixed(2);
      acc += (x.value / total) * C;
      return h("circle", {
        cx: 33, cy: 33, r: R, fill: "none", "stroke-width": SW,
        stroke: __dw2ToneCss(x.tone),
        "stroke-dasharray": dash,
        "stroke-dashoffset": off,
      });
    });
    const center = spec.center && (spec.center.value != null || spec.center.label)
      ? h("div", { class: P + "-dcenter" }, [
          spec.center.value != null ? h("div", { class: P + "-dcval" }, clean(spec.center.value)) : null,
          spec.center.label ? h("div", { class: P + "-dclab" }, clean(spec.center.label)) : null,
        ]) : null;
    const legend = h("div", { class: P + "-dlegend" }, segs.map((x) =>
      h("div", { class: P + "-dlrow" }, [
        h("span", { class: P + "-dldot" + (x.tone !== "primary" ? " " + P + "-dldot--" + x.tone : "") }),
        h("span", { class: P + "-dllab" }, x.label),
        h("span", { class: P + "-dlval" }, fmt(x.value)),
      ])
    ));
    return h("div", { class: P + "-chart" }, [
      titleRow(spec.title || ""),
      h("div", { class: P + "-donut" }, [
        h("div", { class: P + "-dring" }, [
          h("svg", { viewBox: "0 0 66 66", width: 66, height: 66, "aria-hidden": "true" }, [
            h("circle", { cx: 33, cy: 33, r: R, fill: "none", "stroke-width": SW, stroke: "rgba(var(--v-theme-on-surface),.08)" }),
          ].concat(circles)),
          center,
        ]),
        legend,
      ]),
    ]);
  }
  return null;
}

function __dw2CreateWidget(sdk, opts) {
  const { defineComponent, h, ref, onMounted, onUnmounted, nextTick } = sdk.vue;
  const ico = (name, size) => {
    const s = size || 14;
    const d = __DW2_ICONS[name] || __DW2_ICONS["mdi-puzzle-outline"] || "M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z";
    return h("svg", {
      viewBox: "0 0 24 24", width: s, height: s, "aria-hidden": "true",
      style: { width: s + "px", height: s + "px", display: "block", fill: "currentColor", flex: "0 0 auto" },
    }, [h("path", { d })]);
  };
  const P = opts.prefix;
  return defineComponent({
    name: opts.name,
    props: { context: { type: Object, required: false } },
    setup() {
      const data = ref(null);
      const meta = ref(null);
      const error = ref("");
      const loading = ref(false);
      const top = ref(0);
      const height = ref(0);
      const rowsEl = ref(null);
      const shellEl = ref(null);
      const timerHide = { id: null, timer: null, sub: null, ro: null };

      function updateThumb(ev) {
        const el = (ev && (ev.currentTarget || ev.target)) || rowsEl.value;
        if (!el || !el.clientHeight) { height.value = 0; return; }
        const visible = el.clientHeight;
        const total = el.scrollHeight;
        if (total <= visible + 2) { el.classList.remove(P + "-rows--more"); top.value = 0; height.value = 0; return; }
        el.classList.toggle(P + "-rows--more", (total - visible - el.scrollTop) > 12);
        height.value = Math.max(16, Math.min(100, (visible / total) * 100));
        top.value = (el.scrollTop / (total - visible)) * (100 - height.value);
        const shell = el.closest && el.closest("." + P + "-shell");
        if (shell) {
          shell.classList.add(P + "-shell--active");
          if (timerHide.id) clearTimeout(timerHide.id);
          timerHide.id = setTimeout(() => shell.classList.remove(P + "-shell--active"), 900);
          if (timerHide.id && typeof timerHide.id.unref === "function") timerHide.id.unref();
        }
      }
      function onThumbDown(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        const el = rowsEl.value;
        if (!el) return;
        const startY = ev.clientY;
        const startTop = el.scrollTop;
        const move = (e2) => {
          const ratio = (el.scrollHeight - el.clientHeight) / Math.max(1, el.clientHeight);
          el.scrollTop = startTop + (e2.clientY - startY) * (ratio * 3.2);
          updateThumb(el);
        };
        const up = () => {
          window.removeEventListener("mousemove", move);
          window.removeEventListener("mouseup", up);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
      }
      async function load() {
        loading.value = true;
        try {
          const items = await __dw2Refresh(sdk, false);
          meta.value = items.find((x) => x && x.id === opts.id) || null;
          let raw = {};
          if (!meta.value || meta.value.enabled !== false || opts.allowDisabledFetch) {
            raw = await opts.fetch(sdk, meta.value);
          }
          let d = opts.normalize ? opts.normalize(raw) : ((raw && raw.data) || raw || {});
          if (!d || typeof d !== "object") d = { value: d };
          try { Object.defineProperty(d, "__meta", { value: meta.value, enumerable: false }); } catch (_) { d.__meta = meta.value; }
          data.value = d;
          error.value = "";
          nextTick(() => updateThumb(null));
        } catch (e) {
          if (meta.value && meta.value.enabled === false) {
            data.value = {};
            error.value = "";
          } else {
            error.value = __dw2Clean((e && e.message) || e || "加载失败");
          }
        } finally {
          loading.value = false;
        }
      }
      timerHide.sub = (items) => {
        const m = items.find((x) => x && x.id === opts.id) || null;
        if (m !== meta.value) { meta.value = m; }
      };
      onMounted(() => {
        __dw2EnsureStyle(P, opts.accent);
        __dw2State.subs.add(timerHide.sub);
        __dw2BindGlobal(sdk);
        load();
        if (typeof ResizeObserver !== "undefined") {
          try {
            timerHide.ro = new ResizeObserver(() => updateThumb(null));
            if (shellEl.value) timerHide.ro.observe(shellEl.value);
          } catch (_) {}
        }
        timerHide.timer = setInterval(load, opts.interval || 60000);
        if (timerHide.timer && typeof timerHide.timer.unref === "function") timerHide.timer.unref();
      });
      onUnmounted(() => {
        if (timerHide.timer) clearInterval(timerHide.timer);
        if (timerHide.id) clearTimeout(timerHide.id);
        if (timerHide.ro) { try { timerHide.ro.disconnect(); } catch (_) {} timerHide.ro = null; }
        __dw2State.subs.delete(timerHide.sub);
      });

      function safeCall(fn, arg, fallback) {
        try { const v = fn ? fn(arg) : fallback; return v == null ? fallback : v; } catch (_) { return fallback; }
      }
      return () => {
        const d = data.value || {};
        const m = meta.value;
        const enabled = !m || m.enabled !== false;
        const metrics = safeCall(opts.metrics, d, []) || [];
        const rows = safeCall(opts.rows, d, []) || [];
        const allChips = safeCall(opts.chips, d, []) || [];
        const foot = __dw2Clean(safeCall(opts.footer, d, ""));
        const subText = __dw2Clean(safeCall(opts.subtitle, d, "")) || opts.section || "运行概览";
        let chip = allChips.length ? allChips[0] : null;
        if (!enabled) chip = { text: "已停用", tone: "warning" };
        const hasPage = !!opts.hasPage;
        const chartSpec = enabled ? safeCall(opts.chart, d, null) : null;
        const chartNode = __dw2ChartNode(chartSpec, P, h);
        const hasRows = rows.length > 0;
        const cardCls = P + "-card" + (chartNode ? " " + P + "-haschart" : "") + (hasRows ? " " + P + "-hasrows" : "");
        return h("div", { class: "dw2-root " + P + "-root" }, [
          h("div", { class: cardCls }, [
            h("div", { class: P + "-head" }, [
              h("span", { class: P + "-ico" }, [ico(opts.icon, 16)]),
              h("div", { class: P + "-titles" }, [
                h("div", { class: P + "-name", title: opts.title }, opts.title),
                h("div", { class: P + "-sub", title: subText }, subText),
              ]),
              chip && chip.text ? h("span", { class: P + "-chip " + P + "-chip--" + (chip.tone || "primary") }, String(chip.text)) : null,
              h("div", { class: P + "-actions" }, [
                h("button", { type: "button", class: P + "-btn" + (loading.value ? " " + P + "-spin" : ""), title: "刷新数据", "aria-label": "刷新数据", onClick: () => load() }, [ico("mdi-refresh", 14)]),
                h("a", { class: P + "-btn", href: hasPage ? "#/plugin-" + opts.id : "#/plugins", title: hasPage ? "打开插件页面" : "前往插件配置", "aria-label": hasPage ? "打开插件页面" : "前往插件配置" }, [ico(hasPage ? "mdi-arrow-top-right" : "mdi-cog-outline", 14)]),
              ]),
            ]),
            (() => {
              const m0 = metrics[0] || { label: "状态", value: "-", hint: "" };
              const side = metrics.slice(1, 4);
              return h("div", { class: P + "-hero" }, [
                h("div", { class: P + "-hmain" }, [
                  h("div", { class: P + "-hlab" }, __dw2Clean(m0.label) || "概览"),
                  h("div", { class: P + "-hrow" }, [
                    h("div", { class: P + "-hval" + (m0.tone ? " " + P + "-text--" + m0.tone : ""), title: __dw2Clean(m0.value) }, __dw2Clean(m0.value) || "-"),
                    __dw2Clean(m0.hint) ? h("div", { class: P + "-hhint", title: __dw2Clean(m0.hint) }, __dw2Clean(m0.hint)) : null,
                  ]),
                ]),
                side.length ? h("div", { class: P + "-hside" }, side.map((sm) =>
                  h("div", { class: P + "-hsrow" }, [
                    h("span", { class: P + "-hslab", title: __dw2Clean(sm && sm.label) }, __dw2Clean(sm && sm.label) || "-"),
                    h("span", { class: P + "-hsval" + (sm && sm.tone ? " " + P + "-text--" + sm.tone : ""), title: __dw2Clean(sm && sm.value) }, __dw2Clean(sm && sm.value) || "-"),
                  ])
                )) : null,
              ]);
            })(),
            chartNode,
            hasRows ? h("div", { class: P + "-secbar" }, [
              h("span", String(opts.section || "最近动态")),
              h("span", { class: P + "-secline" }),
              h("span", { class: P + "-seccount" }, String(rows.length)),
            ]) : null,
            (hasRows || !chartNode) ? h("div", { class: P + "-shell", ref: shellEl }, [
              rows.length ? h("div", {
                ref: rowsEl,
                class: P + "-rows",
                tabIndex: 0,
                onScroll: updateThumb,
                onWheel: () => setTimeout(() => updateThumb(rowsEl.value), 16),
              }, rows.map((r) => h("div", { class: P + "-row" }, [
                h("span", { class: P + "-dot" + (r.tone ? " " + P + "-dot--" + r.tone : "") }),
                h("div", { class: P + "-rm" }, [
                  h("div", { class: P + "-rp", title: __dw2Clean(r.primary) }, __dw2Clean(r.primary) || "-"),
                  r.secondary ? h("div", { class: P + "-rs", title: __dw2Clean(r.secondary) }, __dw2Clean(r.secondary)) : null,
                ]),
                r.value != null && r.value !== "" ? h("span", { class: P + "-rv" + (r.tone ? " " + P + "-rv--" + r.tone : ""), title: __dw2Clean(r.value) }, __dw2Clean(r.value)) : null,
              ]))) : h("div", { class: P + "-empty" }, [
                ico(error.value ? "mdi-alert-circle-outline" : "mdi-tray-remove", 18),
                h("span", error.value ? error.value : (enabled ? (opts.empty || "暂无记录") : "插件未启用，配置开启后可查看运行数据")),
              ]),
              h("div", { class: P + "-track" }, [
                h("div", {
                  class: P + "-thumb",
                  style: { top: top.value + "%", height: height.value + "%", display: height.value > 0 ? null : "none" },
                  onMousedown: onThumbDown,
                }),
              ]),
            ]) : null,
            h("div", { class: P + "-foot" }, [
              h("div", { class: P + "-footl" }, [ico("mdi-clock-outline", 12), h("span", { style: { overflow: "hidden", textOverflow: "ellipsis" } }, foot || "CineCircuit 仪表盘组件")]),
              h("a", { class: P + "-footr", href: hasPage ? "#/plugin-" + opts.id : "#/plugins" }, [String(hasPage ? "查看详情" : "插件配置"), ico("mdi-chevron-right", 12)]),
            ]),
          ]),
        ]);
      };
    },
  });
}
function __dw2Runs(sdk, pid) {
  return Promise.all([
    sdk.request("/plugins/" + pid + "/runs?limit=20"),
    __dw2Refresh(sdk, false),
  ]).then(([rRes, items]) => {
    const mine = (items || []).find((x) => x && x.id === pid) || {};
    const itemsList = (rRes && rRes.items) || (rRes && rRes.data && rRes.data.items) || [];
    const list = Array.isArray(itemsList) ? itemsList : [];
    const latest = list[0] || {};
    const res = latest.result || {};
    const ok = list.filter((r) => r && (r.status === "completed" || r.display_status === "completed")).length;
    const bad = list.filter((r) => r && r.status && r.status !== "completed" && r.status !== "running").length;
    return { runs: list, latest, result: res, config: mine.config || {}, enabled: mine.enabled !== false, ok, bad };
  });
}
function __dw2RunRows(d) {
  return (d.runs || []).slice(0, 8).map((r) => {
    const res = r.result || {};
    const failed = r.status === "failed" || r.status === "error" || r.display_status === "failed" || res.status === "failed" || res.status === "error" || !!r.error;
    const okRun = !failed && (r.status === "completed" || r.display_status === "completed");
    const summary = __dw2Clean(r.summary || res.summary || r.error || res.message || (okRun ? "执行完成" : "执行未完成"));
    return {
      primary: __dw2Trigger(r) + "运行 · " + (__dw2Time(r) || "-"),
      secondary: summary.length > 44 ? summary.slice(0, 44) + "…" : summary,
      value: r.status === "running" ? "运行中" : okRun ? "成功" : "失败",
      tone: r.status === "running" ? "primary" : okRun ? "success" : "error",
    };
  });
}

// Make the selected cron time/date item clearly visible (CC only adds a 0.12 overlay).
function __ccCronActiveStyle() {
  if (typeof document === "undefined") return;
  if (document.getElementById("cc-cron-active-style")) return;
  const el = document.createElement("style");
  el.id = "cc-cron-active-style";
  el.textContent = ".v-overlay--active.v-menu .v-list .v-list-item.v-list-item--active,.v-overlay--active.v-menu .v-list-item.v-list-item--active{background:var(--app-selection-soft,rgba(142,178,255,.22))!important;color:var(--app-selection-active,#8eb2ff)!important;font-weight:700!important}.v-overlay--active.v-menu .v-list-item--active .v-list-item__overlay{opacity:0!important}:root[data-theme=\"glass\"] .v-overlay--active.v-menu .v-list .v-list-item.v-list-item--active,:root[data-theme=\"glass\"] .v-overlay--active.v-menu .v-list-item.v-list-item--active{background:#1c3153!important;color:#d8e6ff!important}";
  document.head.appendChild(el);
}

export function install(sdk) {
  try { __ccCronActiveStyle(); } catch (e) {}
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

  const __dwW = __dw2CreateWidget(sdk, { id: "seedcleaner", prefix: "sdc", name: "SdcDashboardWidget", title: "保种管家", icon: "mdi-package-variant-closed-check",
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
  footer: (d) => "空间异常 " + ((d.errors && d.errors.length) || 0) + " 条", accent: "5,150,105", section: "清理动态", hasPage: true, order: 40, chart: (d) => {
  const ds = Array.isArray(d && d.downloaders) ? d.downloaders : [];
  const items = ds.map((x) => ({ label: (x && x.name) || "-", value: Number(x && x.seeding_count) || 0, tone: "success" }));
  return items.length ? { type: "hbars", title: "各下载器保种数", items } : null;
} });
  const __dwOn = __dw2Gate(sdk, "seedcleaner");
  sdk.registerContribution({
    pluginId: "seedcleaner",
    slot: "dashboard.widget",
    key: "seedcleaner-dashboard-widget",
    order: 40,
    when: () => __dwOn.value === true,
    component: __dwW,
  });
}
