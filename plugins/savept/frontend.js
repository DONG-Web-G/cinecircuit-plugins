// CineCircuit frontend extension for the Vue-PT监护室 (savept) plugin.
// Port of the MoviePilot Vue 3 single-page app (AppPage.vue + utils/savept.js).
const SAVEPT_CSS = "/* ═══════════════════════════════════════════\n   PT 监护室 — 自定义设计 v2\n   ═══════════════════════════════════════════ */\n\n.spt-root {\n  --spt-radius: 10px;\n  --spt-radius-sm: 6px;\n  --spt-radius-pill: 999px;\n  --spt-gap: 14px;\n  --spt-gap-sm: 10px;\n  --spt-color-healthy: #22c55e;\n  --spt-color-critical: #ef4444;\n  --spt-color-closed: #94a3b8;\n  --spt-color-anniv: #f59e0b;\n  --spt-color-info: #3b82f6;\n  --spt-transition: 0.2s cubic-bezier(0.4, 0, 0.2, 1);\n\n  display: flex;\n  flex-direction: column;\n  gap: var(--spt-gap);\n}\n.spt-fill{height:100%;min-height:0}\n.spt-fill .spt-fixed{flex:0 0 auto}\n.spt-fill .spt-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden}\n\n/* ═══ 融合头部卡片 ═══ */\n.spt-header {\n  border-radius: var(--spt-radius);\n  background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.06), rgba(var(--v-theme-primary), 0.02));\n  border: 1px solid rgba(var(--v-theme-primary), 0.12);\n  overflow: visible;\n}\n\n.spt-header__top {\n  display: flex;\n  align-items: center;\n  gap: 20px;\n  padding: 14px 18px;\n  flex-wrap: wrap;\n}\n\n/* 品牌 */\n.spt-header__brand {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  flex-shrink: 0;\n}\n\n.spt-pulse-icon {\n  width: 42px;\n  height: 42px;\n  border-radius: 12px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  color: rgb(var(--v-theme-primary));\n  background: rgba(var(--v-theme-primary), 0.12);\n  position: relative;\n}\n\n.spt-pulse-icon::after {\n  content: '';\n  position: absolute;\n  inset: -3px;\n  border-radius: 14px;\n  border: 2px solid rgba(var(--v-theme-primary), 0.25);\n  animation: spt-pulse 2s ease-in-out infinite;\n}\n\n@keyframes spt-pulse {\n  0%, 100% { opacity: 0; transform: scale(0.95); }\n  50% { opacity: 1; transform: scale(1.05); }\n}\n\n.spt-header__title {\n  font-size: 1.05rem;\n  font-weight: 700;\n  color: rgb(var(--v-theme-on-surface));\n  margin: 0;\n  letter-spacing: -0.01em;\n}\n\n.spt-header__desc {\n  font-size: 0.78rem;\n  color: rgba(var(--v-theme-on-surface), 0.5);\n  margin: 2px 0 0;\n}\n\n/* 生命体征 */\n.spt-vitals {\n  display: flex;\n  align-items: center;\n  gap: 0;\n  flex: 1;\n  min-width: 0;\n}\n\n.spt-vital {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 2px;\n  padding: 0 16px;\n}\n\n.spt-vital__value {\n  font-size: 1.2rem;\n  font-weight: 700;\n  line-height: 1;\n}\n\n.spt-vital__label {\n  font-size: 0.7rem;\n  color: rgba(var(--v-theme-on-surface), 0.45);\n  white-space: nowrap;\n}\n\n.spt-vital--total .spt-vital__value { color: rgb(var(--v-theme-primary)); }\n.spt-vital--healthy .spt-vital__value { color: var(--spt-color-healthy); }\n.spt-vital--owned .spt-vital__value { color: #16a34a; }\n.spt-vital--critical .spt-vital__value { color: var(--spt-color-critical); }\n.spt-vital--closed .spt-vital__value { color: var(--spt-color-closed); }\n.spt-vital--anniv .spt-vital__value { color: var(--spt-color-anniv); }\n\n.spt-vital__divider {\n  width: 1px;\n  height: 28px;\n  background: rgba(var(--v-border-color), var(--v-border-opacity));\n  flex-shrink: 0;\n}\n\n/* 头部右侧操作 */\n.spt-header__actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-shrink: 0;\n}\n\n.spt-meta-pill {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 4px;\n  min-height: 32px;\n  padding: 5px 10px;\n  border-radius: var(--spt-radius-pill);\n  background: rgba(var(--v-theme-on-surface), 0.05);\n  font-size: 0.75rem;\n  color: rgba(var(--v-theme-on-surface), 0.5);\n  white-space: nowrap;\n  box-sizing: border-box;\n}\n\n.spt-refresh-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-height: 32px;\n  padding: 5px 14px;\n  border-radius: var(--spt-radius-pill);\n  border: 1px solid rgba(var(--v-theme-primary), 0.3);\n  background: rgba(var(--v-theme-primary), 0.08);\n  color: rgb(var(--v-theme-primary));\n  font-size: 0.8rem;\n  font-weight: 500;\n  cursor: pointer;\n  transition: all var(--spt-transition);\n  white-space: nowrap;\n}\n\n.spt-refresh-btn:hover:not(:disabled) {\n  background: rgba(var(--v-theme-primary), 0.16);\n  border-color: rgba(var(--v-theme-primary), 0.5);\n}\n\n.spt-refresh-btn:disabled { opacity: 0.6; cursor: wait; }\n\n/* ═══ 筛选栏（头部内嵌） ═══ */\n.spt-header__filters {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 18px 14px;\n  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  flex-wrap: wrap;\n}\n\n/* 搜索框 */\n.spt-filters__search {\n  display: flex;\n  align-items: center;\n  position: relative;\n  flex-shrink: 0;\n}\n\n.spt-filters__search-icon {\n  position: absolute;\n  left: 10px;\n  color: rgba(var(--v-theme-on-surface), 0.35);\n  pointer-events: none;\n}\n\n.spt-filters__input {\n  min-height: 32px;\n  padding: 5px 32px;\n  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  border-radius: var(--spt-radius-pill);\n  background: rgba(var(--v-theme-on-surface), 0.03);\n  font-size: 0.82rem;\n  color: rgb(var(--v-theme-on-surface));\n  outline: none;\n  width: 180px;\n  transition: all var(--spt-transition);\n  box-sizing: border-box;\n}\n\n.spt-filters__input::placeholder { color: rgba(var(--v-theme-on-surface), 0.35); }\n.spt-filters__input:focus {\n  border-color: rgba(var(--v-theme-primary), 0.4);\n  background: rgb(var(--v-theme-surface));\n  box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.08);\n}\n\n.spt-filters__clear {\n  position: absolute;\n  right: 4px;\n  background: none;\n  border: none;\n  cursor: pointer;\n  color: rgba(var(--v-theme-on-surface), 0.35);\n  padding: 2px;\n  display: flex;\n  align-items: center;\n  transition: color var(--spt-transition);\n}\n.spt-filters__clear:hover { color: rgba(var(--v-theme-on-surface), 0.7); }\n\n/* 分割线 */\n.spt-filters__divider {\n  width: 1px;\n  height: 24px;\n  background: rgba(var(--v-border-color), var(--v-border-opacity));\n  flex-shrink: 0;\n}\n\n/* 年份选择器 */\n.spt-filters__group {\n  display: flex;\n  align-items: center;\n  position: relative;\n  flex-shrink: 0;\n}\n\n.spt-year-select {\n  position: relative;\n}\n\n.spt-filters__group-icon {\n  position: absolute;\n  left: 10px;\n  color: rgba(var(--v-theme-on-surface), 0.35);\n  pointer-events: none;\n  z-index: 1;\n}\n\n.spt-filters__select-btn {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 118px;\n  min-height: 32px;\n  padding: 5px 34px 5px 34px;\n  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  border-radius: var(--spt-radius-pill);\n  background: rgba(var(--v-theme-on-surface), 0.03);\n  font-size: 0.82rem;\n  color: rgb(var(--v-theme-on-surface));\n  cursor: pointer;\n  outline: none;\n  transition: all var(--spt-transition);\n  box-sizing: border-box;\n  white-space: nowrap;\n  text-align: center;\n}\n\n.spt-filters__select-label {\n  display: block;\n  width: 100%;\n  text-align: center;\n}\n\n.spt-filters__select-btn:hover,\n.spt-filters__select-btn--open {\n  border-color: rgba(var(--v-theme-primary), 0.4);\n  background: rgb(var(--v-theme-surface));\n  box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.08);\n}\n\n.spt-filters__select-chevron {\n  position: absolute;\n  right: 10px;\n  color: rgba(var(--v-theme-on-surface), 0.35);\n  transition: transform var(--spt-transition);\n}\n\n.spt-filters__select-chevron--open {\n  transform: rotate(180deg);\n}\n\n.spt-filters__dropdown {\n  position: absolute;\n  top: calc(100% + 6px);\n  left: 0;\n  min-width: 100%;\n  max-height: 240px;\n  padding: 6px;\n  border-radius: 12px;\n  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  background: rgb(var(--v-theme-surface));\n  box-shadow: 0 10px 30px rgba(var(--v-theme-on-surface), 0.12);\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  overflow-y: auto;\n  z-index: 200;\n  scrollbar-width: thin;\n  scrollbar-color: rgba(var(--v-theme-on-surface), 0.22) transparent;\n}\n\n.spt-filters__dropdown::-webkit-scrollbar {\n  width: 6px;\n}\n\n.spt-filters__dropdown::-webkit-scrollbar-thumb {\n  border-radius: 999px;\n  background: rgba(var(--v-theme-on-surface), 0.18);\n}\n\n.spt-filters__dropdown::-webkit-scrollbar-thumb:hover {\n  background: rgba(var(--v-theme-on-surface), 0.28);\n}\n\n.spt-filters__dropdown-item {\n  display: flex;\n  align-items: center;\n  width: 100%;\n  min-height: 32px;\n  padding: 0 10px;\n  border: none;\n  border-radius: 8px;\n  background: transparent;\n  color: rgba(var(--v-theme-on-surface), 0.68);\n  font-size: 0.8rem;\n  text-align: left;\n  cursor: pointer;\n  transition: all var(--spt-transition);\n}\n\n.spt-filters__dropdown-item:hover {\n  background: rgba(var(--v-theme-on-surface), 0.05);\n  color: rgba(var(--v-theme-on-surface), 0.92);\n}\n\n.spt-filters__dropdown-item--active {\n  background: rgba(var(--v-theme-primary), 0.1);\n  color: rgb(var(--v-theme-primary));\n}\n\n/* 胶囊按钮组 */\n.spt-filters__pills {\n  display: flex;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.spt-pill {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 4px;\n  min-height: 32px;\n  padding: 5px 12px;\n  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  border-radius: var(--spt-radius-pill);\n  background: transparent;\n  color: rgba(var(--v-theme-on-surface), 0.6);\n  font-size: 0.78rem;\n  font-weight: 500;\n  cursor: pointer;\n  transition: all var(--spt-transition);\n  white-space: nowrap;\n  line-height: 1.4;\n  box-sizing: border-box;\n}\n\n.spt-pill:hover {\n  background: rgba(var(--v-theme-on-surface), 0.05);\n  color: rgba(var(--v-theme-on-surface), 0.85);\n}\n\n.spt-pill--active {\n  background: rgba(var(--v-theme-primary), 0.1);\n  color: rgb(var(--v-theme-primary));\n  border-color: rgba(var(--v-theme-primary), 0.25);\n}\n\n.spt-pill--healthy.spt-pill--active {\n  background: rgba(34, 197, 94, 0.1);\n  color: var(--spt-color-healthy);\n  border-color: rgba(34, 197, 94, 0.25);\n}\n\n.spt-pill--critical.spt-pill--active {\n  background: rgba(239, 68, 68, 0.1);\n  color: var(--spt-color-critical);\n  border-color: rgba(239, 68, 68, 0.25);\n}\n\n.spt-pill--closed.spt-pill--active {\n  background: rgba(148, 163, 184, 0.1);\n  color: var(--spt-color-closed);\n  border-color: rgba(148, 163, 184, 0.25);\n}\n\n.spt-pill--anniv-toggle { border-style: dashed; }\n\n.spt-pill--anniv-active {\n  background: rgba(245, 158, 11, 0.1);\n  color: var(--spt-color-anniv);\n  border-color: rgba(245, 158, 11, 0.3);\n  border-style: solid;\n}\n\n.spt-filters__spacer { flex: 1; min-width: 8px; }\n\n.spt-filters__meta {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n  gap: 2px;\n  margin-left: auto;\n  font-size: 0.78rem;\n  color: rgba(var(--v-theme-on-surface), 0.45);\n  white-space: nowrap;\n}\n\n.spt-filters__meta-count b {\n  color: rgba(var(--v-theme-on-surface), 0.7);\n  font-weight: 600;\n}\n\n.spt-filters__meta-time {\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n  color: rgba(var(--v-theme-on-surface), 0.4);\n}\n\n/* ═══ 公告区域 ═══ */\n.spt-notices {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: var(--spt-gap-sm);\n}\n\n.spt-notice-card {\n  border-radius: var(--spt-radius);\n  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  background: rgb(var(--v-theme-surface));\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.spt-notice-card__title {\n  font-size: 0.84rem;\n  font-weight: 700;\n  line-height: 1.35;\n}\n\n.spt-notice-card__content {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.spt-notice-card__item {\n  font-size: 0.8rem;\n  line-height: 1.55;\n  color: rgba(var(--v-theme-on-surface), 0.68);\n}\n\n.spt-notice-tag {\n  display: inline-flex;\n  align-items: center;\n  padding: 1px 8px;\n  margin: 0 3px;\n  border-radius: var(--spt-radius-pill);\n  font-size: 0.72rem;\n  font-weight: 600;\n  line-height: 1.4;\n  vertical-align: baseline;\n}\n\n.spt-notice-tag--critical {\n  background: rgba(239, 68, 68, 0.12);\n  color: var(--spt-color-critical);\n}\n\n.spt-notice-tag--success {\n  background: rgba(34, 197, 94, 0.12);\n  color: var(--spt-color-healthy);\n}\n\n.spt-notice-tag--info {\n  background: rgba(245, 158, 11, 0.14);\n  color: #d97706;\n}\n\n.spt-notice-tag--error {\n  background: rgba(148, 163, 184, 0.16);\n  color: rgba(var(--v-theme-on-surface), 0.68);\n}\n\n.spt-notice-card__empty {\n  font-size: 0.78rem;\n  color: rgba(var(--v-theme-on-surface), 0.38);\n}\n\n.spt-notice-card--critical {\n  background: rgba(239, 68, 68, 0.04);\n  border-color: rgba(239, 68, 68, 0.14);\n}\n.spt-notice-card--critical .spt-notice-card__title {\n  color: var(--spt-color-critical);\n}\n\n.spt-notice-card--success {\n  background: rgba(34, 197, 94, 0.04);\n  border-color: rgba(34, 197, 94, 0.14);\n}\n.spt-notice-card--success .spt-notice-card__title {\n  color: var(--spt-color-healthy);\n}\n\n.spt-notice-card--info {\n  background: rgba(245, 158, 11, 0.05);\n  border-color: rgba(245, 158, 11, 0.16);\n}\n.spt-notice-card--info .spt-notice-card__title {\n  color: var(--spt-color-anniv);\n}\n\n.spt-notice-card--error {\n  background: rgba(148, 163, 184, 0.06);\n  border-color: rgba(148, 163, 184, 0.16);\n}\n.spt-notice-card--error .spt-notice-card__title {\n  color: rgba(var(--v-theme-on-surface), 0.58);\n}\n\n/* ═══ Toast ═══ */\n.spt-toast {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 14px;\n  border-radius: var(--spt-radius-sm);\n  font-size: 0.82rem;\n}\n\n.spt-toast--success {\n  background: rgba(34, 197, 94, 0.08);\n  color: var(--spt-color-healthy);\n  border: 1px solid rgba(34, 197, 94, 0.15);\n}\n\n.spt-toast--error {\n  background: rgba(239, 68, 68, 0.08);\n  color: var(--spt-color-critical);\n  border: 1px solid rgba(239, 68, 68, 0.15);\n}\n\n.spt-toast--info {\n  background: rgba(var(--v-theme-info), 0.08);\n  color: rgb(var(--v-theme-info));\n  border: 1px solid rgba(var(--v-theme-info), 0.15);\n}\n\n.spt-toast__close {\n  margin-left: auto;\n  background: none;\n  border: none;\n  cursor: pointer;\n  color: inherit;\n  opacity: 0.6;\n  display: flex;\n  transition: opacity var(--spt-transition);\n}\n.spt-toast__close:hover { opacity: 1; }\n\n.spt-slide-enter-active, .spt-slide-leave-active { transition: all 0.3s ease; }\n.spt-slide-enter-from, .spt-slide-leave-to { opacity: 0; transform: translateY(-8px); }\n\n/* 警告 */\n.spt-warning {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 10px 14px;\n  border-radius: var(--spt-radius-sm);\n  background: rgba(245, 158, 11, 0.08);\n  color: var(--spt-color-anniv);\n  border: 1px solid rgba(245, 158, 11, 0.15);\n  font-size: 0.82rem;\n}\n\n/* ═══ 年份分组 ═══ */\n.spt-year-group {\n  display: flex;\n  flex-direction: column;\n  gap: var(--spt-gap-sm);\n}\n\n.spt-year-group__header {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 0;\n  width: 100%;\n}\n\n.spt-year-group__toggle,\n.spt-year-group__chevron-btn {\n  background: none;\n  border: none;\n  color: inherit;\n  cursor: pointer;\n  padding: 0;\n  margin: 0;\n}\n\n.spt-year-group__toggle {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  text-align: left;\n}\n\n.spt-year-group__toggle:hover .spt-year-group__badge,\n.spt-year-group__toggle:focus-visible .spt-year-group__badge {\n  background: rgba(var(--v-theme-primary), 0.12);\n}\n\n.spt-year-group__toggle:focus-visible,\n.spt-year-group__chevron-btn:focus-visible {\n  outline: 2px solid rgba(var(--v-theme-primary), 0.45);\n  outline-offset: 4px;\n  border-radius: 10px;\n}\n\n.spt-year-group__badge {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 32px;\n  padding: 2px 10px;\n  border-radius: var(--spt-radius-pill);\n  background: rgba(var(--v-theme-primary), 0.08);\n  color: rgb(var(--v-theme-primary));\n  font-size: 0.82rem;\n  font-weight: 700;\n  transition: background var(--spt-transition);\n}\n\n.spt-year-group__suffix {\n  font-size: 0.8rem;\n  color: rgba(var(--v-theme-on-surface), 0.45);\n}\n\n.spt-year-group__count {\n  font-size: 0.75rem;\n  color: rgba(var(--v-theme-on-surface), 0.4);\n}\n\n.spt-year-group__chevron-btn {\n  margin-left: auto;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  border-radius: 999px;\n  transition: background var(--spt-transition);\n}\n\n.spt-year-group__chevron-btn:hover,\n.spt-year-group__chevron-btn:focus-visible {\n  background: rgba(var(--v-theme-on-surface), 0.05);\n}\n\n.spt-year-group__chevron {\n  color: rgba(var(--v-theme-on-surface), 0.35);\n  transition: transform var(--spt-transition), color var(--spt-transition);\n}\n\n.spt-year-group__chevron-btn:hover .spt-year-group__chevron,\n.spt-year-group__chevron-btn:focus-visible .spt-year-group__chevron {\n  color: rgba(var(--v-theme-on-surface), 0.6);\n}\n\n.spt-year-group__chevron--collapsed {\n  transform: rotate(-90deg);\n}\n\n/* ═══ 站点卡片网格 — 固定四列 ═══ */\n.spt-grid {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: var(--spt-gap-sm);\n}\n\n.spt-card {\n  display: block;\n  text-decoration: none;\n  color: inherit;\n  border-radius: var(--spt-radius);\n  background: rgb(var(--v-theme-surface));\n  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));\n  overflow: hidden;\n  transition: all var(--spt-transition);\n  position: relative;\n}\n\n.spt-card:hover {\n  border-color: rgba(var(--v-theme-on-surface), 0.18);\n  box-shadow: 0 4px 16px rgba(var(--v-theme-on-surface), 0.06);\n  transform: translateY(-1px);\n}\n\n.spt-card--healthy { background: rgba(34, 197, 94, 0.03); }\n\n.spt-card--critical { background: rgba(239, 68, 68, 0.03); }\n\n.spt-card--closed { opacity: 0.7; }\n.spt-card--closed:hover { opacity: 0.88; }\n.spt-card--closed .spt-card__icon {\n  filter: grayscale(1) saturate(0.2);\n}\n.spt-card--closed .spt-tag {\n  background: rgba(148, 163, 184, 0.1);\n  color: var(--spt-color-closed);\n}\n.spt-card--closed .spt-card__status-icon {\n  color: var(--spt-color-closed) !important;\n}\n\n.spt-card__body {\n  min-width: 0;\n  padding: 10px 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n/* 标签行 */\n.spt-card__badges {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 0;\n  min-width: 0;\n}\n\n.spt-card__badges-left {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  flex-wrap: wrap;\n}\n\n.spt-tag {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  vertical-align: middle;\n  gap: 3px;\n  padding: 1px 8px;\n  border-radius: var(--spt-radius-pill);\n  font-size: 0.68rem;\n  font-weight: 500;\n  white-space: nowrap;\n  line-height: 1.2;\n  flex-shrink: 0;\n  min-width: 0;\n  max-width: 100%;\n}\n\n.spt-tag__text {\n  display: block;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.spt-tag :deep(.v-icon),\n.spt-tag .v-icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  line-height: 1;\n  flex-shrink: 0;\n}\n\n.spt-tag--type {\n  background: rgba(var(--v-theme-on-surface), 0.06);\n  color: rgba(var(--v-theme-on-surface), 0.55);\n}\n\n.spt-tag--mp {\n  width: fit-content;\n  max-width: 100%;\n  padding-inline: 7px;\n  font-size: 0.66rem;\n}\n\n.spt-tag--mp-owned {\n  background: rgba(34, 197, 94, 0.12);\n  color: #16a34a;\n}\n\n.spt-tag--mp-available {\n  background: rgba(59, 130, 246, 0.12);\n  color: #2563eb;\n}\n\n.spt-tag--mp-unsupported {\n  background: rgba(148, 163, 184, 0.14);\n  color: #64748b;\n}\n\n.spt-tag--duration {\n  background: rgba(var(--v-theme-primary), 0.08);\n  color: rgb(var(--v-theme-primary));\n}\n\n.spt-card--anniversary-today {\n  background:\n    radial-gradient(circle at 12% 18%, rgba(250, 204, 21, 0.18), transparent 26%),\n    radial-gradient(circle at 88% 22%, rgba(244, 114, 182, 0.12), transparent 24%),\n    linear-gradient(135deg, rgba(245, 158, 11, 0.08), rgba(255, 255, 255, 0));\n}\n\n.spt-card__celebration {\n  position: absolute;\n  inset: 0;\n  pointer-events: none;\n  z-index: 0;\n  overflow: hidden;\n}\n\n.spt-card__celebration-canvas {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n}\n\n.spt-card__spark {\n  position: absolute;\n  pointer-events: none;\n  will-change: transform, opacity;\n}\n\n.spt-card__spark {\n  width: 6px;\n  height: 6px;\n  border-radius: 999px;\n  background: radial-gradient(circle, rgba(255, 255, 255, 0.95) 0%, rgba(250, 204, 21, 0.95) 45%, rgba(250, 204, 21, 0) 100%);\n  box-shadow: 0 0 10px rgba(250, 204, 21, 0.45);\n  animation: spt-celebration-spark 2.8s ease-in-out infinite;\n}\n\n.spt-card__spark--one { top: 10px; left: 92px; animation-delay: 0s; }\n.spt-card__spark--two { top: 16px; left: 136px; width: 5px; height: 5px; animation-delay: .6s; }\n.spt-card__spark--three { top: 30px; right: 46px; animation-delay: 1.15s; }\n.spt-card__spark--four { top: 42px; right: 90px; width: 4px; height: 4px; animation-delay: 1.75s; }\n\n.spt-card__body,\n.spt-card__status-icon {\n  position: relative;\n  z-index: 1;\n}\n\n.spt-tag--anniversary {\n  background: rgba(245, 158, 11, 0.1);\n  color: var(--spt-color-anniv);\n}\n\n.spt-tag--anniversary-today {\n  background: rgba(245, 158, 11, 0.16);\n  box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.08), 0 4px 14px rgba(245, 158, 11, 0.12);\n}\n\n@keyframes spt-celebration-spark {\n  0%, 100% { transform: translate3d(0, 0, 0) scale(0.65); opacity: 0; }\n  20% { opacity: .95; }\n  45% { transform: translate3d(4px, -6px, 0) scale(1); opacity: 1; }\n  75% { transform: translate3d(-3px, -11px, 0) scale(.8); opacity: .35; }\n}\n\n@keyframes spt-celebration-confetti {\n  0%, 100% { transform: translate3d(0, -4px, 0) rotate(-10deg) scaleY(.8); opacity: 0; }\n  18% { opacity: .95; }\n  55% { transform: translate3d(6px, 10px, 0) rotate(14deg) scaleY(1); opacity: .88; }\n  82% { transform: translate3d(-4px, 18px, 0) rotate(-8deg) scaleY(.92); opacity: 0; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .spt-card__spark,\n  .spt-card:hover .spt-card__status-icon,\n  .spt-pulse-icon::after {\n    animation: none !important;\n    transform: none !important;\n  }\n\n  .spt-card__spark {\n    opacity: 0 !important;\n  }\n}\n\n/* 主内容行 */\n.spt-card__main {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n\n.spt-card__icon {\n  width: 36px;\n  height: 36px;\n  object-fit: contain;\n  border-radius: 8px;\n  background: rgba(var(--v-theme-on-surface), 0.04);\n  padding: 4px;\n  flex-shrink: 0;\n}\n\n.spt-card__info {\n  flex: 1;\n  min-width: 0;\n}\n\n.spt-card__name-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.spt-card__name-dot {\n  width: 8px;\n  height: 8px;\n  border-radius: 50%;\n  flex-shrink: 0;\n  box-shadow: 0 0 0 3px rgba(var(--v-theme-on-surface), 0.04);\n}\n\n.spt-card__name {\n  font-size: 0.88rem;\n  font-weight: 600;\n  color: rgb(var(--v-theme-on-surface));\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  line-height: 1.3;\n}\n\n.spt-card--closed .spt-card__name {\n  color: rgba(var(--v-theme-on-surface), 0.62);\n}\n\n.spt-card--closed .spt-card__name-dot {\n  background: var(--spt-color-closed) !important;\n}\n\n.spt-card__sub {\n  font-size: 0.75rem;\n  color: rgba(var(--v-theme-on-surface), 0.45);\n  margin-top: 2px;\n}\n\n.spt-card__sub--mp {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  color: rgba(var(--v-theme-primary), 0.78);\n}\n\n.spt-card__mp-text {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  flex: 1 1 auto;\n}\n\n.spt-tag--mp {\n  margin-left: auto;\n}\n\n.spt-card--closed .spt-card__sub {\n  color: rgba(var(--v-theme-on-surface), 0.38);\n}\n\n/* 状态图标（卡片右侧） */\n.spt-card__status-icon {\n  position: absolute;\n  top: 12px;\n  right: 12px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 20px;\n  height: 20px;\n  min-width: 20px;\n  opacity: 0.9;\n  transition: all var(--spt-transition);\n}\n\n.spt-card:hover .spt-card__status-icon { transform: scale(1.15); }\n\n/* ═══ 空状态 ═══ */\n.spt-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 12px;\n  padding: 48px 20px;\n  color: rgba(var(--v-theme-on-surface), 0.4);\n  font-size: 0.9rem;\n}\n\n/* ═══ 返回顶部按钮 ═══ */\n\n/* ═══ 响应式 ═══ */\n@media (max-width: 1200px) {\n  .spt-grid { grid-template-columns: repeat(3, 1fr); }\n}\n\n@media (max-width: 900px) {\n  .spt-grid { grid-template-columns: repeat(2, 1fr); }\n\n  .spt-filters__meta {\n    margin-left: 0;\n    width: 100%;\n    flex: 0 0 100%;\n    display: flex;\n    flex-direction: row;\n    align-items: center;\n    justify-content: space-between;\n    gap: 12px;\n  }\n\n  .spt-filters__meta-time {\n    order: 2;\n    display: inline-flex;\n    align-items: center;\n    gap: 3px;\n    margin-left: auto;\n    flex: 0 0 auto;\n    text-align: right;\n    white-space: nowrap;\n  }\n\n  .spt-filters__meta-count {\n    order: 1;\n    margin-left: 0;\n    flex: 0 0 auto;\n    text-align: left;\n    white-space: nowrap;\n  }\n}\n\n@media (max-width: 768px) {\n  .spt-header__top {\n    display: grid;\n    grid-template-columns: minmax(0, 1fr) auto;\n    grid-template-areas:\n      'brand actions'\n      'vitals actions';\n    align-items: center;\n    gap: 12px 14px;\n  }\n\n  .spt-header__brand {\n    grid-area: brand;\n    min-width: 0;\n  }\n\n  .spt-header__brand > div:last-child {\n    min-width: 0;\n  }\n\n  .spt-header__title,\n  .spt-header__desc {\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n  }\n\n  .spt-vitals {\n    grid-area: vitals;\n    width: 100%;\n    overflow-x: hidden;\n    justify-content: space-between;\n  }\n\n  .spt-vital {\n    flex: 1 1 0;\n    min-width: 0;\n    padding: 0 8px;\n  }\n\n  .spt-vital__value {\n    font-size: 1rem;\n  }\n\n  .spt-vital__label {\n    font-size: 0.62rem;\n  }\n\n  .spt-vital__divider {\n    height: 22px;\n  }\n\n  .spt-header__actions {\n    grid-area: actions;\n    display: grid;\n    grid-auto-rows: min-content;\n    justify-items: end;\n    align-content: space-between;\n    gap: 8px;\n    align-self: stretch;\n    min-width: max-content;\n  }\n\n  .spt-refresh-btn {\n    order: 1;\n  }\n\n  .spt-meta-pill {\n    order: 2;\n    justify-self: end;\n  }\n\n  .spt-header__filters {\n    display: grid;\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    align-items: start;\n  }\n\n  .spt-filters__divider,\n  .spt-filters__spacer {\n    display: none;\n  }\n\n  .spt-filters__search {\n    width: 100%;\n    min-width: 0;\n    grid-column: 1 / -1;\n  }\n\n  .spt-year-select {\n    width: 100%;\n    min-width: 0;\n  }\n\n  .spt-filters__group {\n    min-width: 0;\n  }\n\n  .spt-filters__input,\n  .spt-filters__select-btn {\n    width: 100%;\n  }\n\n  .spt-filters__pills,\n  .spt-filters__meta {\n    grid-column: 1 / -1;\n  }\n\n  .spt-filters__pills {\n    flex-wrap: wrap;\n  }\n\n  .spt-filters__meta {\n    margin-left: 0;\n    width: 100%;\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    gap: 12px;\n  }\n\n  .spt-filters__meta-time {\n    order: 2;\n    display: inline-flex;\n    align-items: center;\n    gap: 3px;\n    margin-left: auto;\n    flex: 0 0 auto;\n    text-align: right;\n    white-space: nowrap;\n  }\n\n  .spt-filters__meta-count {\n    order: 1;\n    margin-left: 0;\n    flex: 0 0 auto;\n    text-align: left;\n    white-space: nowrap;\n  }\n\n  .spt-notices {\n    grid-template-columns: 1fr;\n  }\n\n  .spt-grid { grid-template-columns: 1fr; }\n\n  .spt-card {\n    align-items: stretch;\n  }\n\n  .spt-card__body {\n    padding: 10px 36px 10px 12px;\n    gap: 6px;\n  }\n\n  .spt-card__badges {\n    padding-right: 4px;\n  }\n\n  .spt-card__badges-left {\n    gap: 4px;\n    width: 100%;\n  }\n\n  .spt-tag {\n    padding: 1px 7px;\n    font-size: 0.64rem;\n    max-width: 100%;\n  }\n\n  .spt-tag--duration,\n  .spt-tag--anniversary {\n    max-width: 100%;\n  }\n\n  .spt-tag--anniversary {\n    flex: 0 1 auto;\n    min-width: 0;\n    max-width: 100%;\n    align-self: flex-start;\n  }\n\n  .spt-card__celebration {\n    inset: 0 6px 0 0;\n  }\n\n  .spt-card__celebration-canvas {\n    inset: 0;\n  }\n\n  .spt-card__spark--one { top: 8px; left: 84px; }\n  .spt-card__spark--two { top: 14px; left: 122px; }\n  .spt-card__spark--three { top: 24px; right: 42px; }\n  .spt-card__spark--four { top: 34px; right: 78px; }\n\n  .spt-card__main {\n    align-items: flex-start;\n    gap: 8px;\n  }\n\n  .spt-card__icon {\n    width: 32px;\n    height: 32px;\n    margin-top: 1px;\n  }\n\n  .spt-card__name {\n    font-size: 0.84rem;\n  }\n\n  .spt-card__sub {\n    font-size: 0.72rem;\n    line-height: 1.35;\n  }\n\n  .spt-card__sub--mp {\n    gap: 4px;\n    margin-top: 4px;\n  }\n\n  .spt-card__mp-text {\n    flex: 1 1 auto;\n  }\n\n  .spt-card__status-icon {\n    position: absolute;\n    top: 11px;\n    right: 10px;\n    width: 18px;\n    height: 18px;\n    min-width: 18px;\n    margin-right: 0;\n    opacity: 0.82;\n  }\n}\n\n@media (max-width: 480px) {\n  .spt-vitals {\n    gap: 0;\n  }\n\n  .spt-vital {\n    padding: 0 5px;\n  }\n\n  .spt-vital__value {\n    font-size: 0.92rem;\n  }\n\n  .spt-vital__label {\n    font-size: 0.56rem;\n  }\n\n  .spt-vital__divider {\n    height: 18px;\n  }\n\n  .spt-card__body {\n    padding-right: 34px;\n  }\n\n  .spt-card__celebration {\n    inset: 0 4px 0 0;\n  }\n\n  .spt-card__spark {\n    width: 5px;\n    height: 5px;\n  }\n\n  .spt-card__spark--one { top: 8px; left: 76px; }\n  .spt-card__spark--two { top: 13px; left: 110px; }\n  .spt-card__spark--three { top: 22px; right: 38px; }\n  .spt-card__spark--four { top: 30px; right: 70px; }\n\n  .spt-card__name {\n    font-size: 0.82rem;\n  }\n\n  .spt-card__sub {\n    font-size: 0.7rem;\n  }\n\n  .spt-card__status-icon {\n    top: 10px;\n    right: 8px;\n  }\n}\n.spt-back-top {\n  position: fixed;\n  right: 24px;\n  bottom: 24px;\n  width: 42px;\n  height: 42px;\n  border: none;\n  border-radius: 50%;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  background: rgb(var(--v-theme-primary));\n  color: rgb(var(--v-theme-on-primary));\n  opacity: 0.56;\n  cursor: pointer;\n  transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1);\n  z-index: 9999;\n}\n\n.spt-back-top:hover,\n.spt-back-top:focus-visible,\n.spt-back-top:active {\n  opacity: 1;\n}\n\n.spt-back-top:hover {\n  transform: translateY(-2px);\n}\n\n.spt-back-top:active {\n  transform: translateY(0);\n}\n\n@media (max-width: 480px) {\n  .spt-back-top {\n    right: 16px;\n    bottom: 16px;\n    width: 40px;\n    height: 40px;\n  }\n}\n\n.spt-fab-enter-active,\n.spt-fab-leave-active {\n  transition: opacity 0.2s ease, transform 0.2s ease;\n}\n\n.spt-fab-enter-from,\n.spt-fab-leave-to {\n  opacity: 0;\n  transform: translateY(8px) scale(0.92);\n}\n.spt-refresh-spinner {\n  display: inline-block;\n  width: 16px;\n  height: 16px;\n  box-sizing: border-box;\n  border: 2px solid currentColor;\n  border-right-color: transparent;\n  border-radius: 50%;\n  animation: spt-refresh-spin 0.8s linear infinite;\n}\n@keyframes spt-refresh-spin { to { transform: rotate(360deg); } }\n\n/* ═══ 移动端适配 ═══ */\n.spt-notices--compact { display: flex; flex-direction: column; gap: 6px; }\n.spt-notices-toggle { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 10px; border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); border-radius: var(--spt-radius); background: rgb(var(--v-theme-surface)); color: rgba(var(--v-theme-on-surface), 0.78); font-size: 0.8rem; font-weight: 600; cursor: pointer; text-align: left; box-sizing: border-box; }\n.spt-notices-toggle__icon { flex: 0 0 auto; display: inline-flex; color: rgb(var(--v-theme-primary)); }\n.spt-notices-toggle__text { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; font-size: 0.74rem; color: rgba(var(--v-theme-on-surface), 0.6); }\n.spt-notices-cards { display: grid; grid-template-columns: 1fr; gap: 8px; }\n@media (max-width: 640px) {\n  .spt-root { gap: 10px; }\n  .spt-header__top { padding: 10px 12px; gap: 8px 10px; }\n  .spt-pulse-icon { width: 34px; height: 34px; border-radius: 10px; }\n  .spt-header__title { font-size: 1rem; }\n  .spt-header__desc { display: none; }\n  .spt-header__filters { padding: 8px 12px 10px; gap: 6px; }\n  .spt-pill { min-height: 28px; padding: 4px 9px; font-size: 0.74rem; }\n  .spt-meta-pill, .spt-refresh-btn { min-height: 28px; padding: 4px 8px; font-size: 0.72rem; }\n  .spt-notice-card { padding: 9px 10px; gap: 5px; }\n  .spt-notice-card__title { font-size: 0.82rem; }\n  .spt-notice-card__content { gap: 4px; }\n  .spt-notice-card__item { font-size: 0.76rem; line-height: 1.5; }\n  .spt-card__body { padding: 10px 34px 10px 10px; }\n  .spt-toast { left: 10px; right: 10px; bottom: 10px; }\n}\n";

function injectSaveptStyle() {
  if (typeof document === "undefined") return;
  const id = "savept";
  document.querySelector('style[data-cinecircuit-plugin-style="' + id + '"]')?.remove();
  const style = document.createElement("style");
  style.dataset.cinecircuitPluginStyle = id;
  style.textContent = SAVEPT_CSS;
  document.head.appendChild(style);
}

// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.svp-dw,.svp-dw *{box-sizing:border-box}
.svp-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.svp-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.svp-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.svp-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.svp-dw-title{min-width:0;flex:0 1 auto}
.svp-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.svp-dw-spacer{flex:1 1 auto;min-width:2px}
.svp-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.svp-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.svp-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.svp-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.svp-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.svp-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.svp-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.svp-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.svp-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.svp-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.svp-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.svp-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.svp-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-shell{position:relative;min-width:0;overflow:hidden}
.svp-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.svp-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.svp-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.svp-dw-shell--active .svp-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.svp-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.svp-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.svp-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.svp-dw-row:last-child{border-bottom:0}
.svp-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.svp-dw-text--primary{color:rgb(var(--v-theme-primary))}
.svp-dw-text--success{color:rgb(var(--v-theme-success))}
.svp-dw-text--warning{color:rgb(var(--v-theme-warning))}
.svp-dw-text--error{color:rgb(var(--v-theme-error))}
.svp-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.svp-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.svp-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.svp-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svp-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.svp-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.svp-dw-row__sub{max-width:32%}}
@media(max-width:720px){.svp-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.svp-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("svp").join(prefix);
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
  const { defineComponent, h, ref, computed, reactive, onMounted, onUnmounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "savept";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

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

  injectSaveptStyle();

  const api = (action, options) => sdk.request(BASE + action, options);
  const post = (action, body) => api(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });

  // ------------------------------------------------------------------ utils
  function getStatusMeta(status) {
    switch (status) {
      case "healthy":
        return { label: "健康", color: "#22c55e", chip: "success", icon: "mdi-heart-pulse", cardClass: "savept-site-card--healthy" };
      case "critical":
        return { label: "病危", color: "#ef4444", chip: "error", icon: "mdi-alert-circle-outline", cardClass: "savept-site-card--critical" };
      case "closed":
        return { label: "死亡", color: "#94a3b8", chip: "grey", icon: "mdi-alert-octagon-outline", cardClass: "savept-site-card--closed" };
      default:
        return { label: "未知", color: "#94a3b8", chip: "grey", icon: "", cardClass: "" };
    }
  }

  function getMpStatusMeta(status) {
    switch (status) {
      case "owned":
        return { label: "MP已拥有", color: "#22c55e", icon: "mdi-check-circle-outline", chipClass: "owned" };
      case "available":
        return { label: "MP可添加", color: "#3b82f6", icon: "mdi-plus-circle-outline", chipClass: "available" };
      default:
        return { label: "MP未收录", color: "#94a3b8", icon: "mdi-help-circle-outline", chipClass: "unsupported" };
    }
  }

  function buildSiteKeywords(site) {
    return [site.name, site.search, site.year, site.status_text, site.site_type].filter(Boolean).join(" ").toLowerCase();
  }

  function buildNoticeSections(alerts) {
    const grouped = { critical: [], success: [], info: [], error: [] };
    for (const alert of alerts || []) {
      const level = alert && alert.level;
      const text = String((alert && alert.text) || "").trim();
      if (grouped[level] && text) grouped[level].push(text);
    }
    return [
      { key: "critical", title: "⚠️病危通知：", items: grouped.critical },
      { key: "success", title: "✅恢复公告：", items: grouped.success },
      { key: "info", title: "🎉站庆预告：", items: grouped.info },
      { key: "error", title: "🕯️死亡讣告：", items: grouped.error },
    ];
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function appendNoticeTextToken(tokens, text) {
    if (!text) return;
    const lastToken = tokens[tokens.length - 1];
    if (lastToken && lastToken.type === "text") {
      lastToken.text += text;
      return;
    }
    tokens.push({ type: "text", text });
  }

  function buildNoticeSiteNames(sites) {
    return Array.from(new Set((sites || []).map((site) => String((site && site.name) || "").trim()).filter(Boolean)))
      .sort((a, b) => b.length - a.length);
  }

  function detectNoticeSiteName(segmentText, siteNames) {
    const raw = String(segmentText || "");
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const colonMatch = raw.match(/^(.*?[：:]\s*)(.+)$/);
    const prefix = colonMatch ? colonMatch[1] : "";
    const body = colonMatch ? colonMatch[2] : raw;
    const trimmedBody = body.trimStart();
    const bodyLeadingWhitespace = body.slice(0, body.length - trimmedBody.length);

    const knownSite = siteNames.find((name) => new RegExp("^" + escapeRegExp(name) + "(?=\\s|$)").test(trimmedBody));
    if (knownSite) {
      return { prefix: prefix + bodyLeadingWhitespace, siteName: knownSite, suffix: trimmedBody.slice(knownSite.length) };
    }
    const heuristicMatch = trimmedBody.match(/^(.+?)(?=\s(?:已抢救|已|还有|抢救|于))/);
    if (heuristicMatch && heuristicMatch[1]) {
      const siteName = heuristicMatch[1].trim();
      if (siteName) {
        return { prefix: prefix + bodyLeadingWhitespace, siteName, suffix: trimmedBody.slice(heuristicMatch[1].length) };
      }
    }
    return null;
  }

  function tokenizeNoticeSegment(segmentText, siteNames) {
    const raw = String(segmentText || "");
    if (!raw) return [];
    const detected = detectNoticeSiteName(raw, siteNames);
    if (!detected) return [{ type: "text", text: raw }];
    const tokens = [];
    appendNoticeTextToken(tokens, detected.prefix);
    tokens.push({ type: "site", text: detected.siteName });
    appendNoticeTextToken(tokens, detected.suffix);
    return tokens;
  }

  function tokenizeNoticeText(text, sites) {
    const content = String(text || "");
    if (!content.trim()) return [];
    const siteNames = buildNoticeSiteNames(sites);
    const tokens = [];
    const segments = content.split(/(\s*\|\s*)/);
    for (const segment of segments) {
      if (!segment) continue;
      if (segment.includes("|")) {
        appendNoticeTextToken(tokens, segment);
        continue;
      }
      for (const token of tokenizeNoticeSegment(segment, siteNames)) {
        if (token.type === "text") appendNoticeTextToken(tokens, token.text);
        else tokens.push(token);
      }
    }
    return tokens;
  }

  // ------------------------------------------------------------- confetti
  const CELEBRATION_COLORS = ["#f59e0b", "#facc15", "#fb7185", "#22c55e", "#38bdf8"];

  function createConfettiInstance(canvas) {
    const ctx = canvas.getContext("2d");
    let particles = [];
    let raf = 0;
    function resize() {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function tick() {
      raf = 0;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      ctx.clearRect(0, 0, width, height);
      const next = [];
      for (const p of particles) {
        p.life += 1;
        if (p.life > p.ttl) continue;
        p.vy += p.gravity * 0.12;
        p.vx += p.drift * 0.12;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.rot += p.vr;
        const alpha = Math.max(0, 1 - p.life / p.ttl);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
        ctx.restore();
        next.push(p);
      }
      particles = next;
      if (particles.length) {
        raf = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    }
    function start() {
      if (!raf) raf = window.requestAnimationFrame(tick);
    }
    function burst(options) {
      resize();
      const count = options.particleCount;
      for (let i = 0; i < count; i += 1) {
        const angle = (options.angle + (Math.random() - 0.5) * options.spread) * Math.PI / 180;
        const velocity = options.startVelocity * (0.72 + Math.random() * 0.56);
        particles.push({
          x: options.origin.x * canvas.clientWidth,
          y: options.origin.y * canvas.clientHeight,
          vx: Math.cos(angle) * velocity,
          vy: -Math.sin(angle) * velocity,
          size: (4.5 + Math.random() * 4) * options.scalar,
          color: options.colors[Math.floor(Math.random() * options.colors.length)],
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.32,
          life: 0,
          ttl: options.ticks,
          gravity: options.gravity,
          drift: options.drift,
        });
      }
      start();
    }
    function reset() {
      particles = [];
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    }
    return { burst, reset };
  }

  // ------------------------------------------------------------------ page
  const SaveptPage = defineComponent({
    name: "SaveptPage",
    props: { context: { type: Object, required: false }, scrollBody: { type: Boolean, default: false } },
    setup(props) {
      const VIcon = resolveComponent("VIcon");
      const mobile = useMobile(640);
      const noticesExpanded = ref(false);

      const loading = ref(false);
      const message = reactive({ show: false, type: "info", text: "" });
      const summary = reactive({
        total: 0, healthy: 0, critical: 0, closed: 0, internal: 0, external: 0,
        today_anniv: 0, years: 0, mp_owned: 0, mp_available: 0, mp_unsupported: 0,
      });
      const alerts = ref([]);
      const sites = ref([]);
      const yearGroups = ref([]);
      const fetchedAt = ref("");
      const warning = ref("");
      const showBackToTop = ref(false);
      const backTopStyle = ref({ right: "24px", bottom: "24px" });
      const prefersReducedMotion = ref(false);

      const statusOptions = [
        { label: "全部", value: "全部" },
        { label: "健康", value: "健康" },
        { label: "病危", value: "病危" },
        { label: "死亡", value: "死亡" },
      ];
      const typeOptions = [
        { label: "全部", value: "全部" },
        { label: "内站", value: "内站" },
        { label: "外站", value: "外站" },
      ];
      const mpFilterOptions = [
        { label: "全部", value: "全部" },
        { label: "已拥有", value: "owned" },
        { label: "可添加", value: "available" },
        { label: "未收录", value: "unsupported" },
      ];
      const filters = reactive({
        keyword: "",
        year: "全部",
        mpStatus: "全部",
        status: "全部",
        type: "全部",
        anniversaryOnly: false,
      });

      let messageTimer = null;
      function clearMessageTimer() {
        if (messageTimer) {
          clearTimeout(messageTimer);
          messageTimer = null;
        }
      }
      function scheduleMessageClose(type) {
        clearMessageTimer();
        const timeout = type === "error" ? 5000 : 3000;
        messageTimer = setTimeout(() => {
          message.show = false;
          messageTimer = null;
        }, timeout);
      }
      function pushMessage(text, type) {
        message.text = text;
        message.type = type || "info";
        message.show = true;
        scheduleMessageClose(message.type);
      }

      let initializedType = false;
      function safeHttpUrl(value) {
        const text = String(value || "").trim();
        return /^https?:\/\//i.test(text) ? text : "";
      }

      function applySnapshot(data, showSuccess) {
        data = data || {};
        Object.assign(summary, {
          total: 0, healthy: 0, critical: 0, closed: 0, internal: 0, external: 0,
          today_anniv: 0, years: 0, mp_owned: 0, mp_available: 0, mp_unsupported: 0,
        }, data.summary || {});
        alerts.value = data.alerts || [];
        sites.value = data.sites || [];
        yearGroups.value = data.year_groups || [];
        fetchedAt.value = data.fetched_at || "";
        warning.value = data.warning || "";
        if (!initializedType) {
          initializedType = true;
          if (data.default_internal_only) filters.type = "内站";
        }
        if (showSuccess) pushMessage("数据已刷新", "success");
        scheduleSyncCelebrationConfetti();
      }

      async function loadData(showSuccess) {
        loading.value = true;
        try {
          const result = await api("sites", { method: "GET" });
          if (!result || !result.success) throw new Error((result && result.message) || "加载站点数据失败");
          applySnapshot(result.data, !!showSuccess);
        } catch (error) {
          pushMessage((error && error.message) || "加载站点数据失败", "error");
        } finally {
          loading.value = false;
        }
      }

      async function refreshData() {
        loading.value = true;
        try {
          const result = await post("refresh", {});
          if (!result || !result.success) throw new Error((result && result.message) || "刷新失败");
          applySnapshot(result.data, false);
          pushMessage(result.message || "刷新成功", "success");
        } catch (error) {
          pushMessage((error && error.message) || "刷新失败", "error");
        } finally {
          loading.value = false;
        }
      }

      const noticeSections = computed(() => buildNoticeSections(alerts.value));

      const yearOptions = computed(() => {
        const years = Array.from(new Set(yearGroups.value.map((item) => item.year)));
        const hasUnknownYear = sites.value.some((site) => !site.year || site.year === "0000");
        if (hasUnknownYear && !years.includes("0000")) years.push("0000");
        return ["全部", ...years];
      });

      const filteredSites = computed(() => sites.value.filter((site) => {
        if (filters.keyword) {
          const keywords = buildSiteKeywords(site);
          if (!keywords.includes(filters.keyword.trim().toLowerCase())) return false;
        }
        if (filters.year !== "全部" && (site.year || "0000") !== filters.year) return false;
        if (filters.mpStatus !== "全部") {
          const status = site.mp_status || "unsupported";
          if (status !== filters.mpStatus) return false;
        }
        if (filters.status !== "全部") {
          if (getStatusMeta(site.status).label !== filters.status) return false;
        }
        if (filters.type !== "全部" && site.site_type !== filters.type) return false;
        if (filters.anniversaryOnly && !(site.anniversary_flag === "yes" && site.status !== "closed")) return false;
        return true;
      }));

      const groupedSites = computed(() => {
        const groups = new Map();
        for (const site of filteredSites.value) {
          const year = site.year || "0000";
          if (!groups.has(year)) groups.set(year, []);
          groups.get(year).push(site);
        }
        return Array.from(groups.entries()).map(([year, items]) => ({ year, items }));
      });

      const collapsedYears = reactive({});
      function isYearGroupCollapsed(year) {
        return !!collapsedYears[year];
      }
      function toggleYearGroup(year) {
        collapsedYears[year] = !collapsedYears[year];
        scheduleSyncCelebrationConfetti();
      }

      const yearMenuOpen = ref(false);
      const yearMenuRef = ref(null);
      const mpStatusMenuOpen = ref(false);
      const mpStatusMenuRef = ref(null);
      const rootRef = ref(null);
      const scrollRef = ref(null);
      let scrollTarget = null;
      let restoreScrollTargetPosition = "";

      function toggleYearMenu() {
        yearMenuOpen.value = !yearMenuOpen.value;
      }
      function selectYear(year) {
        filters.year = year;
        yearMenuOpen.value = false;
      }
      function mpStatusOptionLabel(value) {
        const option = mpFilterOptions.find((item) => item.value === value);
        return option ? option.label : "全部";
      }
      function toggleMpStatusMenu() {
        mpStatusMenuOpen.value = !mpStatusMenuOpen.value;
      }
      function selectMpStatus(value) {
        filters.mpStatus = value;
        mpStatusMenuOpen.value = false;
      }
      function getAnniversaryDisplayText(text) {
        const raw = String(text || "").trim();
        if (!raw) return "";
        if (raw.includes("今天站庆")) return "🎉 今天站庆！";
        return raw.replace(/^emoji\s*站庆\s*/i, "").trim();
      }
      function isTodayAnniversaryText(text) {
        return getAnniversaryDisplayText(text) === "🎉 今天站庆！";
      }
      function handleDocumentClick(event) {
        if (yearMenuRef.value && !yearMenuRef.value.contains(event.target)) yearMenuOpen.value = false;
        if (mpStatusMenuRef.value && !mpStatusMenuRef.value.contains(event.target)) mpStatusMenuOpen.value = false;
      }

      function findScrollParent(element) {
        let current = element && element.parentElement;
        while (current) {
          const style = window.getComputedStyle(current);
          const overflowY = style.overflowY;
          if (overflowY === "auto" || overflowY === "scroll") {
            return current;
          }
          current = current.parentElement;
        }
        return window;
      }
      function handleScroll() {
        const scrollTop = scrollTarget === window
          ? (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0)
          : (scrollTarget && scrollTarget.scrollTop) || 0;
        showBackToTop.value = scrollTop > 10;
        if (scrollTarget && scrollTarget !== window) {
          const rect = scrollTarget.getBoundingClientRect();
          const rightInset = Math.max(window.innerWidth - rect.right, 0) + 24;
          const bottomInset = Math.max(window.innerHeight - rect.bottom, 0) + 24;
          backTopStyle.value = { right: rightInset + "px", bottom: bottomInset + "px" };
        } else {
          backTopStyle.value = { right: "24px", bottom: "24px" };
        }
      }
      function scrollToTop() {
        if (scrollTarget === window) {
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (scrollTarget && scrollTarget.scrollTo) scrollTarget.scrollTo({ top: 0, behavior: "smooth" });
      }

      function formatYearLabel(year) {
        if (!year || year === "0000") return "未知";
        return year;
      }
      function isUnknownYear(year) {
        return formatYearLabel(year) === "未知";
      }
      function yearOptionLabel(year) {
        if (year === "全部") return "全部年份";
        return isUnknownYear(year) ? "未知年份" : formatYearLabel(year) + " 年";
      }
      function statusMeta(site) {
        return getStatusMeta(site.status);
      }
      function mpStatusMeta(site) {
        return getMpStatusMeta(site.mp_status);
      }

      // --------------------------------------------------- celebration loop
      const celebrationCanvasRefs = new Map();
      const celebrationInstances = new Map();
      const celebrationTimers = new Map();

      function siteCelebrationKey(year, site) {
        return (year || site.year || "0000") + "-" + (site.name || site.url || "site");
      }
      function isCompactViewport() {
        return typeof window !== "undefined" && window.innerWidth <= 768;
      }
      function celebrationLoopDelay() {
        return isCompactViewport() ? 3600 : 2800;
      }
      function scheduleSyncCelebrationConfetti() {
        if (typeof window === "undefined") return;
        if (typeof window.requestAnimationFrame === "function") {
          window.requestAnimationFrame(() => syncCelebrationConfetti());
        } else {
          syncCelebrationConfetti();
        }
      }
      function setCelebrationCanvasRef(cardKey, element) {
        if (element) {
          celebrationCanvasRefs.set(cardKey, element);
          scheduleSyncCelebrationConfetti();
          return;
        }
        celebrationCanvasRefs.delete(cardKey);
      }
      function celebrationBurstOptions(side) {
        const compact = isCompactViewport();
        return {
          particleCount: compact ? (side === "left" ? 10 : 8) : (side === "left" ? 18 : 14),
          angle: side === "left" ? 52 : 128,
          spread: compact ? 44 : 60,
          startVelocity: compact ? 18 : 24,
          scalar: compact ? 0.72 : 0.92,
          ticks: compact ? 70 : 95,
          gravity: compact ? 1.08 : 0.96,
          drift: side === "left" ? 0.08 : -0.08,
          origin: side === "left"
            ? { x: compact ? 0.08 : 0.06, y: compact ? 0.94 : 0.92 }
            : { x: compact ? 0.92 : 0.94, y: compact ? 0.94 : 0.92 },
          colors: CELEBRATION_COLORS,
        };
      }
      function ensureCelebrationInstance(cardKey) {
        if (celebrationInstances.has(cardKey)) return celebrationInstances.get(cardKey);
        const canvas = celebrationCanvasRefs.get(cardKey);
        if (!canvas || prefersReducedMotion.value) return null;
        const instance = createConfettiInstance(canvas);
        celebrationInstances.set(cardKey, instance);
        return instance;
      }
      function stopCelebrationLoop(cardKey) {
        const timer = celebrationTimers.get(cardKey);
        if (timer) clearTimeout(timer);
        celebrationTimers.delete(cardKey);
      }
      function resetCelebrationConfetti(cardKey) {
        stopCelebrationLoop(cardKey);
        const instance = celebrationInstances.get(cardKey);
        if (instance) instance.reset();
      }
      function destroyCelebrationConfetti(cardKey) {
        resetCelebrationConfetti(cardKey);
        celebrationInstances.delete(cardKey);
      }
      function queueCelebrationLoop(cardKey) {
        stopCelebrationLoop(cardKey);
        const timer = window.setTimeout(() => startCelebrationLoop(cardKey), celebrationLoopDelay());
        celebrationTimers.set(cardKey, timer);
      }
      function startCelebrationLoop(cardKey) {
        stopCelebrationLoop(cardKey);
        if (prefersReducedMotion.value || document.visibilityState === "hidden") return;
        const confetti = ensureCelebrationInstance(cardKey);
        if (!confetti || !celebrationCanvasRefs.has(cardKey)) return;
        confetti.burst(celebrationBurstOptions("left"));
        confetti.burst(celebrationBurstOptions("right"));
        if (!prefersReducedMotion.value && document.visibilityState !== "hidden") {
          queueCelebrationLoop(cardKey);
        }
      }
      function activeCelebrationKeys() {
        const keys = [];
        for (const group of groupedSites.value) {
          if (isYearGroupCollapsed(group.year)) continue;
          for (const site of group.items) {
            if (isTodayAnniversaryText(site.anniversary_text)) {
              keys.push(siteCelebrationKey(group.year, site));
            }
          }
        }
        return keys;
      }
      function syncCelebrationConfetti() {
        if (typeof window === "undefined") return;
        const activeKeys = new Set(activeCelebrationKeys().filter((cardKey) => celebrationCanvasRefs.has(cardKey)));
        for (const cardKey of Array.from(celebrationTimers.keys())) {
          if (!activeKeys.has(cardKey)) stopCelebrationLoop(cardKey);
        }
        for (const cardKey of Array.from(celebrationInstances.keys())) {
          if (!activeKeys.has(cardKey)) destroyCelebrationConfetti(cardKey);
        }
        if (prefersReducedMotion.value || document.visibilityState === "hidden") {
          for (const cardKey of activeKeys) resetCelebrationConfetti(cardKey);
          return;
        }
        for (const cardKey of activeKeys) {
          if (!celebrationTimers.has(cardKey)) startCelebrationLoop(cardKey);
        }
      }

      function handleReducedMotionChange(event) {
        prefersReducedMotion.value = !!event.matches;
        syncCelebrationConfetti();
      }
      function handleVisibilityChange() {
        syncCelebrationConfetti();
      }
      let reducedMotionMediaQuery = null;

      onMounted(() => {
        document.addEventListener("click", handleDocumentClick);
        scrollTarget = props.scrollBody && scrollRef.value
          ? scrollRef.value
          : findScrollParent(rootRef.value);
        if (scrollTarget !== window && scrollTarget) {
          restoreScrollTargetPosition = scrollTarget.style.position || "";
          const computedPosition = window.getComputedStyle(scrollTarget).position;
          if (!computedPosition || computedPosition === "static") {
            scrollTarget.style.position = "relative";
          }
        }
        reducedMotionMediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        prefersReducedMotion.value = reducedMotionMediaQuery.matches;
        if (reducedMotionMediaQuery.addEventListener) {
          reducedMotionMediaQuery.addEventListener("change", handleReducedMotionChange);
        } else if (reducedMotionMediaQuery.addListener) {
          reducedMotionMediaQuery.addListener(handleReducedMotionChange);
        }
        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("resize", handleScroll, { passive: true });
        window.addEventListener("resize", syncCelebrationConfetti, { passive: true });
        if (scrollTarget === window) {
          window.addEventListener("scroll", handleScroll, { passive: true });
        } else if (scrollTarget) {
          scrollTarget.addEventListener("scroll", handleScroll, { passive: true });
        }
        handleScroll();
        loadData(false);
      });

      onUnmounted(() => {
        clearMessageTimer();
        document.removeEventListener("click", handleDocumentClick);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        if (reducedMotionMediaQuery) {
          if (reducedMotionMediaQuery.removeEventListener) {
            reducedMotionMediaQuery.removeEventListener("change", handleReducedMotionChange);
          } else if (reducedMotionMediaQuery.removeListener) {
            reducedMotionMediaQuery.removeListener(handleReducedMotionChange);
          }
        }
        for (const cardKey of Array.from(celebrationTimers.keys())) stopCelebrationLoop(cardKey);
        for (const cardKey of Array.from(celebrationInstances.keys())) destroyCelebrationConfetti(cardKey);
        celebrationCanvasRefs.clear();
        window.removeEventListener("resize", handleScroll);
        window.removeEventListener("resize", syncCelebrationConfetti);
        if (scrollTarget === window) {
          window.removeEventListener("scroll", handleScroll);
        } else if (scrollTarget) {
          scrollTarget.removeEventListener("scroll", handleScroll);
          if (restoreScrollTargetPosition !== undefined) {
            scrollTarget.style.position = restoreScrollTargetPosition;
          }
        }
      });

      // --------------------------------------------------------------- render
      function icon(name, size, extra) {
        return h(VIcon, Object.assign({ icon: name, size: size || 18 }, extra || {}));
      }

      function renderHeader() {
        const vitals = [
          { cls: "spt-vital--total", value: summary.total, label: "监护中" },
          { cls: "spt-vital--healthy", value: summary.healthy, label: "健康" },
          { cls: "spt-vital--owned", value: summary.mp_owned, label: "已拥有" },
          { cls: "spt-vital--critical", value: summary.critical, label: "病危" },
          { cls: "spt-vital--closed", value: summary.closed, label: "已关站" },
          { cls: "spt-vital--anniv", value: summary.today_anniv, label: "站庆" },
        ];
        const vitalNodes = [];
        vitals.forEach((item, index) => {
          if (index > 0) vitalNodes.push(h("div", { class: "spt-vital__divider", key: "div-" + index }));
          vitalNodes.push(h("div", { class: "spt-vital " + item.cls, key: item.cls }, [
            h("span", { class: "spt-vital__value" }, String(item.value == null ? 0 : item.value)),
            h("span", { class: "spt-vital__label" }, item.label),
          ]));
        });

        const yearItems = yearMenuOpen.value
          ? h("div", { class: "spt-filters__dropdown" }, yearOptions.value.map((y) => h("button", {
              key: y,
              class: "spt-filters__dropdown-item" + (filters.year === y ? " spt-filters__dropdown-item--active" : ""),
              onClick: (event) => { event.stopPropagation(); selectYear(y); },
            }, yearOptionLabel(y))))
          : null;

        const mpItems = mpStatusMenuOpen.value
          ? h("div", { class: "spt-filters__dropdown" }, mpFilterOptions.map((opt) => h("button", {
              key: opt.value,
              class: "spt-filters__dropdown-item" + (filters.mpStatus === opt.value ? " spt-filters__dropdown-item--active" : ""),
              onClick: (event) => { event.stopPropagation(); selectMpStatus(opt.value); },
            }, mpStatusOptionLabel(opt.value))))
          : null;

        const statusPills = h("div", { class: "spt-filters__pills" }, statusOptions.map((opt) => h("button", {
          key: opt.value,
          class: [
            "spt-pill",
            filters.status === opt.value ? "spt-pill--active" : "",
            filters.status === "健康" && opt.value === "健康" ? "spt-pill--healthy" : "",
            filters.status === "病危" && opt.value === "病危" ? "spt-pill--critical" : "",
            filters.status === "死亡" && opt.value === "死亡" ? "spt-pill--closed" : "",
          ].filter(Boolean).join(" "),
          onClick: () => { filters.status = opt.value; },
        }, opt.label)));

        const typePills = h("div", { class: "spt-filters__pills" }, [
          ...typeOptions.map((opt) => h("button", {
            key: opt.value,
            class: "spt-pill" + (filters.type === opt.value ? " spt-pill--active" : ""),
            onClick: () => { filters.type = opt.value; },
          }, opt.label)),
          h("button", {
            key: "anniv",
            class: "spt-pill spt-pill--anniv-toggle" + (filters.anniversaryOnly ? " spt-pill--anniv-active" : ""),
            onClick: () => { filters.anniversaryOnly = !filters.anniversaryOnly; },
          }, [icon("mdi-gift-outline", 14), "近期站庆"]),
        ]);

        return h("div", { class: "spt-header" }, [
          h("div", { class: "spt-header__top" }, [
            h("div", { class: "spt-header__brand" }, [
              h("div", { class: "spt-pulse-icon" }, [icon("mdi-heart-pulse", 22)]),
              h("div", null, [
                h("h1", { class: "spt-header__title" }, "PT 监护室"),
                h("p", { class: "spt-header__desc" }, "站点运行状态实时监护"),
              ]),
            ]),
            h("div", { class: "spt-vitals" }, vitalNodes),
            h("div", { class: "spt-header__actions" }, [
              h("span", { class: "spt-meta-pill" }, [icon("mdi-web", 14), summary.internal + "/" + summary.external + " 内外站"]),
              h("button", { class: "spt-refresh-btn", disabled: loading.value, onClick: refreshData }, [
                loading.value
                  ? h("span", { class: "spt-refresh-spinner", "aria-hidden": "true" })
                  : icon("mdi-refresh", 18),
                h("span", null, "刷新数据"),
              ]),
            ]),
          ]),
          h("div", { class: "spt-header__filters" }, [
            h("div", { class: "spt-filters__search" }, [
              icon("mdi-magnify", 18, { class: "spt-filters__search-icon" }),
              h("input", {
                type: "text",
                placeholder: "搜索站点名称...",
                class: "spt-filters__input",
                value: filters.keyword,
                onInput: (event) => { filters.keyword = event.target.value; },
              }),
              filters.keyword
                ? h("button", { class: "spt-filters__clear", onClick: () => { filters.keyword = ""; } }, [icon("mdi-close-circle-outline", 16)])
                : null,
            ]),
            h("div", { class: "spt-filters__divider" }),
            h("div", { class: "spt-filters__group spt-year-select", ref: yearMenuRef }, [
              h("button", {
                class: "spt-filters__select-btn" + (yearMenuOpen.value ? " spt-filters__select-btn--open" : ""),
                onClick: (event) => { event.stopPropagation(); toggleYearMenu(); },
              }, [
                icon("mdi-calendar", 16, { class: "spt-filters__group-icon" }),
                h("span", { class: "spt-filters__select-label" }, yearOptionLabel(filters.year)),
                icon("mdi-chevron-down", 16, {
                  class: "spt-filters__select-chevron" + (yearMenuOpen.value ? " spt-filters__select-chevron--open" : ""),
                }),
              ]),
              yearItems,
            ]),
            h("div", { class: "spt-filters__divider" }),
            h("div", { class: "spt-filters__group spt-year-select", ref: mpStatusMenuRef }, [
              h("button", {
                class: "spt-filters__select-btn" + (mpStatusMenuOpen.value ? " spt-filters__select-btn--open" : ""),
                onClick: (event) => { event.stopPropagation(); toggleMpStatusMenu(); },
              }, [
                icon("mdi-check-circle-outline", 16, { class: "spt-filters__group-icon" }),
                h("span", { class: "spt-filters__select-label" }, mpStatusOptionLabel(filters.mpStatus)),
                icon("mdi-chevron-down", 16, {
                  class: "spt-filters__select-chevron" + (mpStatusMenuOpen.value ? " spt-filters__select-chevron--open" : ""),
                }),
              ]),
              mpItems,
            ]),
            h("div", { class: "spt-filters__divider" }),
            statusPills,
            h("div", { class: "spt-filters__divider" }),
            typePills,
            h("div", { class: "spt-filters__spacer" }),
            h("div", { class: "spt-filters__meta" }, [
              fetchedAt.value
                ? h("span", { class: "spt-filters__meta-time" }, [icon("mdi-clock-outline", 14), fetchedAt.value])
                : null,
              h("span", { class: "spt-filters__meta-count" }, [
                "显示 ",
                h("b", null, String(filteredSites.value.length)),
                " / " + sites.value.length + " 个站点",
              ]),
            ]),
          ]),
        ]);
      }

      function renderNoticeCards() {
        return h("div", { class: "spt-notices" }, noticeSections.value.map((section) => h("div", {
          key: section.key,
          class: "spt-notice-card spt-notice-card--" + section.key,
        }, [
          h("div", { class: "spt-notice-card__title" }, section.title),
          section.items.length
            ? h("div", { class: "spt-notice-card__content" }, section.items.map((item, index) => h("div", {
                key: section.key + "-" + index,
                class: "spt-notice-card__item",
              }, tokenizeNoticeText(item, sites.value).map((token, tokenIndex) => (
                token.type === "site"
                  ? h("span", { key: tokenIndex, class: "spt-notice-tag spt-notice-tag--" + section.key }, token.text)
                  : h("span", { key: tokenIndex }, token.text)
              )))))
            : h("div", { class: "spt-notice-card__empty" }, "暂无公告"),
        ])));
      }

      function renderNotices() {
        if (!mobile.value) return renderNoticeCards();
        const sections = noticeSections.value || [];
        const active = sections.filter((section) => section.items && section.items.length);
        const summary = active.length
          ? active.map((section) => {
              const count = section.items.reduce((n, item) => n + String(item).split("|").filter((part) => part.trim()).length, 0);
              return String(section.title || "").replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, "") + " " + count;
            }).join(" · ")
          : "暂无通知公告";
        return h("div", { class: "spt-notices spt-notices--compact" }, [
          h("button", {
            class: "spt-notices-toggle",
            type: "button",
            "aria-expanded": noticesExpanded.value ? "true" : "false",
            onClick: () => { noticesExpanded.value = !noticesExpanded.value; },
          }, [
            h("span", { class: "spt-notices-toggle__icon" }, [icon("mdi-bell-outline", 16)]),
            h("span", { class: "spt-notices-toggle__text" }, summary),
            icon(noticesExpanded.value ? "mdi-chevron-up" : "mdi-chevron-down", 18),
          ]),
          noticesExpanded.value ? h("div", { class: "spt-notices-cards" }, [renderNoticeCards()]) : null,
        ]);
      }

      function renderSiteCard(group, site) {
        const today = isTodayAnniversaryText(site.anniversary_text);
        const meta = statusMeta(site);
        const mpMeta = mpStatusMeta(site);
        const cardKey = siteCelebrationKey(group.year, site);

        const celebration = today
          ? h("div", { class: "spt-card__celebration", "aria-hidden": "true" }, [
              h("canvas", {
                class: "spt-card__celebration-canvas",
                ref: (element) => setCelebrationCanvasRef(cardKey, element),
              }),
              h("span", { class: "spt-card__spark spt-card__spark--one" }),
              h("span", { class: "spt-card__spark spt-card__spark--two" }),
              h("span", { class: "spt-card__spark spt-card__spark--three" }),
              h("span", { class: "spt-card__spark spt-card__spark--four" }),
            ])
          : null;

        const badgesLeft = [
          h("span", { class: "spt-tag spt-tag--type" }, site.site_type),
          site.duration_text
            ? h("span", { class: "spt-tag spt-tag--duration" }, [
                icon("mdi-clock-outline", 12),
                h("span", { class: "spt-tag__text" }, site.duration_text),
              ])
            : null,
          site.anniversary_text
            ? h("span", {
                class: "spt-tag spt-tag--anniversary" + (today ? " spt-tag--anniversary-today" : ""),
              }, [
                today ? null : icon("mdi-gift-outline", 12),
                h("span", { class: "spt-tag__text" }, getAnniversaryDisplayText(site.anniversary_text)),
              ])
            : null,
        ];

        const mpRow = (site.mp_status || site.mp_site_name || site.mp_site_domain)
          ? h("div", { class: "spt-card__sub spt-card__sub--mp" }, [
              (site.mp_site_name || site.mp_site_domain)
                ? h("span", { class: "spt-card__mp-text" }, [
                    h("span", null, site.mp_site_name || site.name),
                    site.mp_site_domain ? " · " + site.mp_site_domain : null,
                  ])
                : null,
              site.mp_status
                ? h("span", { class: "spt-tag spt-tag--mp spt-tag--mp-" + mpMeta.chipClass }, [
                    icon(mpMeta.icon, 12),
                    site.mp_status_text || mpMeta.label,
                  ])
                : null,
            ])
          : null;

        const safeUrl = safeHttpUrl(site.url);
        const safeIcon = safeHttpUrl(site.icon);
        const cardProps = {
          key: group.year + "-" + site.name,
          class: "spt-card spt-card--" + (site.status || "unknown") + (today ? " spt-card--anniversary-today" : ""),
        };
        if (safeUrl) {
          cardProps.href = safeUrl;
          cardProps.target = "_blank";
          cardProps.rel = "noreferrer noopener";
        }
        return h(safeUrl ? "a" : "div", cardProps, [
          celebration,
          h("div", { class: "spt-card__body" }, [
            h("div", { class: "spt-card__badges" }, [h("div", { class: "spt-card__badges-left" }, badgesLeft)]),
            h("div", { class: "spt-card__main" }, [
              safeIcon
                ? h("img", { class: "spt-card__icon", src: safeIcon, alt: site.name, loading: "lazy" })
                : null,
              h("div", { class: "spt-card__info" }, [
                h("div", { class: "spt-card__name-row" }, [
                  h("span", { class: "spt-card__name-dot", style: { backgroundColor: meta.color } }),
                  h("div", { class: "spt-card__name" }, site.name),
                ]),
                h("div", { class: "spt-card__sub" }, [
                  "开站 " + (site.open_time || "未知"),
                  site.close_time && site.close_time !== "未知" ? " · 关站 " + site.close_time : null,
                ]),
                mpRow,
              ]),
            ]),
          ]),
          meta.icon
            ? h("div", { class: "spt-card__status-icon", style: { color: meta.color } }, [icon(meta.icon, 18)])
            : null,
        ]);
      }

      function renderYearGroups() {
        return groupedSites.value.map((group) => {
          const collapsed = isYearGroupCollapsed(group.year);
          return h("div", { key: group.year, class: "spt-year-group" }, [
            h("div", { class: "spt-year-group__header" }, [
              h("button", {
                type: "button",
                class: "spt-year-group__toggle" + (collapsed ? " spt-year-group__toggle--collapsed" : ""),
                onClick: () => toggleYearGroup(group.year),
              }, [
                h("div", { class: "spt-year-group__badge" }, formatYearLabel(group.year)),
                h("span", { class: "spt-year-group__suffix" }, isUnknownYear(group.year) ? "年份建站" : "年建站"),
                h("span", { class: "spt-year-group__count" }, group.items.length + " 个站点"),
              ]),
              h("button", {
                type: "button",
                class: "spt-year-group__chevron-btn" + (collapsed ? " spt-year-group__chevron-btn--collapsed" : ""),
                "aria-label": (collapsed ? "展开 " : "收起 ") + formatYearLabel(group.year) + " 年分组",
                onClick: () => toggleYearGroup(group.year),
              }, [
                icon("mdi-chevron-down", 18, {
                  class: "spt-year-group__chevron" + (collapsed ? " spt-year-group__chevron--collapsed" : ""),
                }),
              ]),
            ]),
            h("div", { class: "spt-grid", style: collapsed ? { display: "none" } : null },
              group.items.map((site) => renderSiteCard(group, site))),
          ]);
        });
      }

      function renderEmpty() {
        if (loading.value || filteredSites.value.length !== 0) return null;
        return h("div", { class: "spt-empty" }, [
          icon("mdi-eye-outline", 48, { color: "grey-lighten-1" }),
          h("p", null, "没有匹配的站点"),
          h("button", {
            class: "spt-pill",
            onClick: () => {
              filters.keyword = "";
              filters.year = "全部";
              filters.mpStatus = "全部";
              filters.status = "全部";
              filters.type = "全部";
              filters.anniversaryOnly = false;
            },
          }, "清除筛选"),
        ]);
      }

      function renderToast() {
        if (!message.show) return null;
        const iconName = message.type === "success"
          ? "mdi-check-circle"
          : message.type === "error" ? "mdi-alert-circle-outline" : "mdi-information-outline";
        return h("div", { class: "spt-toast spt-toast--" + message.type }, [
          icon(iconName, 18),
          h("span", null, message.text),
          h("button", { class: "spt-toast__close", onClick: () => { message.show = false; } }, [icon("mdi-close", 16)]),
        ]);
      }

      const backTopButton = () => showBackToTop.value
        ? h("button", {
            class: "spt-back-top",
            style: backTopStyle.value,
            "aria-label": "返回顶部",
            onClick: scrollToTop,
          }, [icon("mdi-chevron-up", 20)])
        : null;

      if (props.scrollBody) {
        return () => h("div", { ref: rootRef, class: "spt-root spt-fill" }, [
          h("div", { class: "spt-fixed" }, [
            renderHeader(),
            renderNotices(),
            renderToast(),
            warning.value
              ? h("div", { class: "spt-warning" }, [icon("mdi-alert-outline", 18), h("span", null, warning.value)])
              : null,
          ]),
          h("div", { ref: scrollRef, class: "spt-scroll" }, [
            ...renderYearGroups(),
            renderEmpty(),
            backTopButton(),
          ]),
        ]);
      }

      return () => h("div", { ref: rootRef, class: "spt-root" }, [
        renderHeader(),
        renderNotices(),
        renderToast(),
        warning.value
          ? h("div", { class: "spt-warning" }, [icon("mdi-alert-outline", 18), h("span", null, warning.value)])
          : null,
        ...renderYearGroups(),
        renderEmpty(),
        backTopButton(),
      ]);
    },
  });

  const SaveptPanel = defineComponent({
    name: "SaveptStatisticsPanel",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const ui = sdk.ui.components;
      const tokens = sdk.ui.tokens;
      const mobile = useMobile(640);
      const close = () => {
        if (props.context && typeof props.context.close === "function") props.context.close();
      };
      return () => {
        const isMobile = mobile.value;
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1440,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "88dvh",
              overflow: "hidden",
              border: "1px solid " + tokens.border, borderRadius: isMobile ? "14px" : "16px",
              background: tokens.surface, color: tokens.text, padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: isMobile ? "8px" : "12px", minHeight: isMobile ? "auto" : "56px",
                  padding: isMobile ? "10px 12px" : "12px 20px",
                  borderBottom: "1px solid " + tokens.border, boxSizing: "border-box",
                  flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: isMobile ? "15px" : "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "Vue-PT监护室"),
                  h("div", { style: { marginTop: "3px", fontSize: isMobile ? "11px" : "12px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "展示 PT 站点运行状态、病危通知与站庆预告"),
                ]),
                h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
              ]),
              h("div", {
                style: {
                  flex: "1 1 auto",
                  height: isMobile ? "calc(100dvh - 64px)" : "calc(88dvh - 60px)",
                  minHeight: 0,
                  overflow: isMobile ? "auto" : "hidden",
                  display: "flex", flexDirection: "column",
                  padding: isMobile ? "8px 10px 10px" : "16px 20px 20px",
                },
              }, [h(SaveptPage, { context: props.context, scrollBody: !isMobile })]),
            ],
          })],
        });
      };
    },
  });

  // 数据统计弹窗：点插件卡片「查看数据统计」时展示 PT 监护室完整页面（原插件页面内容）。
  // 宿主用 plugin.statistics slot 提供 context.close()，这里用 SaveptPanel 弹窗承载。
  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "savept-statistics",
    order: 36,
    component: SaveptPanel,
  });

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "savept", prefix: "svp", name: "SvpDashboardWidget", order: 31,
  title: "SavePT 站点索引", icon: "mdi-domain",
  subtitle: (d) => "抓取 " + (d.fetched_at || "-"),
  fetch: () => sdk.request("/plugins/savept/api/sites"),
  chips: (d) => [{ text: (d.summary && d.summary.years) ? d.summary.years + " 年" : "站点索引", tone: "primary" }],
  metrics: (d) => {
    const s = d.summary || {};
    return [
      { label: "站点总数", value: s.total || 0 },
      { label: "健康", value: s.healthy || 0, tone: "success" },
      { label: "告警", value: s.critical || 0, tone: s.critical ? "warning" : "default" },
      { label: "已关闭", value: s.closed || 0, tone: "muted" },
    ];
  },
  rows: (d) => (Array.isArray(d.alerts) ? d.alerts : []).slice(0, 6).map((x) => ({
    primary: x.text || "-", secondary: "",
    value: x.level || "提醒", tone: /critical|error|严重/i.test(String(x.level || "")) ? "error" : "warning",
  })),
  empty: "当前没有站点告警",
  footer: (d) => "内网 " + ((d.summary && d.summary.internal) || 0) + " · 外网 " + ((d.summary && d.summary.external) || 0) + " · 今日周年 " + ((d.summary && d.summary.today_anniv) || 0),
});
  const __dwOn = __dwConfigGate(sdk, "savept");
  sdk.registerContribution({
    pluginId: "savept",
    slot: "dashboard.widget",
    key: "savept-dashboard",
    order: 31,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
