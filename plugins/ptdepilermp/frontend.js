// CineCircuit frontend extension for PT 站点保号状态 (ptdepilermp).
// Port of zyt0339/MoviePilot-Plugins PTDepilerMp detail page and dashboard.
// Uses the host Vuetify components (VCard / VTable / VChip / VBtn / VSelect / VList)
// so the page looks and behaves like the MoviePilot original.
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
  const PtdStatistics = defineComponent({
    name: "PtdStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const RC = (name) => resolveComponent(name);
      const mobile = useMobile(640);
      const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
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
                h("span", { style: { fontSize: isMobile ? "15px" : "16px", fontWeight: 600 } }, "PT 站点保号状态 · 数据统计"),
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
                default: () => [h(PtdView, { scrollBody: !isMobile })],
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
    key: "ptdepilermp-statistics",
    order: 37,
    component: PtdStatistics,
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "dashboard.widget",
    key: "ptdepilermp-dashboard",
    order: 37,
    component: PtdPanel,
  });
}
