// CineCircuit frontend extension for 下载任务分类与标签 (downloadsitetag).
// Port of cikezhu/MoviePilot-Plugins downloadsitetag v2.9.
// The original plugin has no detail page; this popup shows the plugin status
// and last run statistics with the host Vuetify components (MoviePilot style).
export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "downloadsitetag";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

  const CSS = `
.dst-tag-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dst-card-head{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid rgba(var(--v-theme-on-surface),0.08);font-size:14px;font-weight:600}
.dst-card-body{padding:12px 14px}
.dst-stats{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:13px;line-height:1.6}
.dst-stats b{font-variant-numeric:tabular-nums}
.dst-table{width:100%;border-collapse:collapse;font-size:12.5px}
.dst-table th{text-align:left;padding:8px 10px;white-space:nowrap;font-weight:600;color:rgba(var(--v-theme-on-surface),0.68);border-bottom:1px solid rgba(var(--v-theme-on-surface),0.1)}
.dst-table td{padding:8px 10px;white-space:nowrap;border-bottom:1px solid rgba(var(--v-theme-on-surface),0.06);font-variant-numeric:tabular-nums}
.dst-table tbody tr:last-child td{border-bottom:0}
.dst-hint{font-size:13px;color:rgba(var(--v-theme-on-surface),0.62);line-height:1.6}
`;

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("dst-style")) return;
    const el = document.createElement("style");
    el.id = "dst-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  const DstView = defineComponent({
    name: "DstView",
    setup() {
      ensureStyle();
      const RC = (name) => resolveComponent(name);
      const loading = ref(true);
      const error = ref("");
      const data = ref(null);

      async function load() {
        loading.value = true;
        error.value = "";
        try {
          const res = await sdk.request(BASE + "status", { method: "GET" });
          if (res && res.success) data.value = res.data || {};
          else error.value = (res && res.message) || "加载插件状态失败";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载插件状态失败");
        } finally {
          loading.value = false;
        }
      }
      onMounted(load);

      const cfg = computed(() => (data.value && data.value.config) || {});
      const lastRun = computed(() => (data.value && data.value.last_run) || null);

      function tag(text, color, icon) {
        return h(RC("VChip"), {
          size: "small", variant: "tonal", color: color || "default",
          prependIcon: icon || undefined,
        }, { default: () => [String(text)] });
      }

      function renderTopbar() {
        const c = cfg.value;
        const available = (data.value && data.value.available_downloaders) || [];
        const selected = c.downloaders && c.downloaders.length ? c.downloaders.join("、") : "全部已启用下载器";
        return h("div", { style: { display: "flex", alignItems: "center", gap: "10px" } }, [
          h("div", {
            style: {
              display: "grid", placeItems: "center", width: "36px", height: "36px", flexShrink: 0,
              borderRadius: "8px", border: "1px solid rgba(var(--v-theme-primary), 0.16)",
              background: "rgba(var(--v-theme-primary), 0.1)", color: "rgb(var(--v-theme-primary))",
            },
          }, [h(RC("VIcon"), { icon: "mdi-tag-multiple-outline", size: "20" })]),
          h("div", null, [
            h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 8px" } }, [
              h("h2", { style: { margin: 0, fontSize: "18px", fontWeight: 700, lineHeight: 1.25 } }, "下载任务分类与标签"),
              tag(c.enabled ? "已启用" : "未启用", c.enabled ? "success" : "default", "mdi-power"),
            ]),
            h("div", { style: { marginTop: "2px", fontSize: "12px", color: "rgba(var(--v-theme-on-surface), 0.6)" } },
              "自动给下载任务分类与打站点标签、剧集名称标签" + (available.length ? " · 可用下载器：" + available.join("、") : "")),
          ]),
          h("div", { style: { marginLeft: "auto" } }, [
            h(RC("VBtn"), {
              size: "small", variant: "text", icon: "mdi-refresh", loading: loading.value,
              "aria-label": "刷新", onClick: load,
            }),
          ]),
        ]);
      }

      function renderSummary() {
        const c = cfg.value;
        const chips = [
          tag(c.cron ? "定时任务：" + c.cron : "定时任务：禁用（仅手动/立即运行）", c.cron ? "primary" : "default", "mdi-calendar-clock"),
          tag("自动站点标签：" + (c.enabled_tag ? "开" : "关"), c.enabled_tag ? "success" : "default", "mdi-tag-outline"),
          tag("自动剧名标签：" + (c.enabled_media_tag ? "开" : "关"), c.enabled_media_tag ? "success" : "default", "mdi-movie-open-outline"),
          tag("自动设置分类：" + (c.enabled_category ? "开" : "关"), c.enabled_category ? "success" : "default", "mdi-folder-outline"),
          tag("自动删除未使用标签：" + (c.enabled_del_tags ? "开" : "关"), c.enabled_del_tags ? "success" : "default", "mdi-tag-remove-outline"),
          tag("下载器：" + (c.downloaders && c.downloaders.length ? c.downloaders.join("、") : "全部已启用下载器"), "info", "mdi-download-network-outline"),
          tag("站点前缀：" + (c.site_prefix || "无"), "default", "mdi-tag-text-outline"),
          tag("剧名前缀：" + (c.media_prefix || "无"), "default", "mdi-tag-text-outline"),
          tag("内置默认映射：" + (c.use_default_mappings ? "开" : "关"), c.use_default_mappings ? "success" : "default", "mdi-map-outline"),
        ];
        return h("div", { class: "dst-tag-row" }, chips);
      }

      function renderLastRun() {
        const lr = lastRun.value;
        const body = [];
        if (!lr) {
          body.push(h("div", { class: "dst-hint" },
            "暂无运行记录。启用插件并设置定时任务后，将按 Cron 扫描已启用的下载器补全任务标签与分类；也可在配置中勾选「补全下载历史的标签与分类(一次性任务)」立即执行。"));
        } else {
          body.push(h("div", { class: "dst-stats" }, [
            h("span", null, ["运行时间：", h("b", null, String(lr.time || "-"))]),
            h("span", null, ["任务总数：", h("b", null, String(lr.torrents ?? 0))]),
            h("span", null, ["处理任务：", h("b", null, String(lr.tagged ?? 0))]),
            h("span", null, ["新增标签：", h("b", null, String(lr.tags_added ?? 0))]),
            h("span", null, ["设置分类：", h("b", null, String(lr.categories_set ?? 0))]),
            h("span", null, ["移除旧标签：", h("b", null, String(lr.tags_removed ?? 0))]),
            h("span", null, ["删除未使用标签：", h("b", null, String(lr.unused_tags_removed ?? 0))]),
          ]));
          const rows = lr.downloaders || [];
          if (rows.length) {
            body.push(h("div", { style: { marginTop: "10px", overflowX: "auto" } }, [
              h("table", { class: "dst-table" }, [
                h("thead", null, [h("tr", null, ["下载器", "类型", "任务数", "处理", "新增标签", "设置分类", "移除旧标签", "删除未使用标签"].map((t) => h("th", { key: t }, t)))]),
                h("tbody", null, rows.map((row, idx) => h("tr", { key: String(row.name || idx) }, [
                  h("td", null, String(row.name || "-")),
                  h("td", null, String(row.type || "-")),
                  h("td", null, String(row.torrents ?? 0)),
                  h("td", null, String(row.tagged ?? 0)),
                  h("td", null, String(row.tags_added ?? 0)),
                  h("td", null, String(row.categories_set ?? 0)),
                  h("td", null, String(row.tags_removed ?? 0)),
                  h("td", null, String(row.unused_tags_removed ?? 0)),
                ]))),
              ]),
            ]));
          }
          const errors = lr.errors || [];
          if (errors.length) {
            body.push(h(RC("VAlert"), { type: "warning", variant: "tonal", density: "compact", class: "mt-3" }, {
              default: () => [h("div", { style: { lineHeight: 1.6 } }, errors.map((line, i) => h("div", { key: i }, "• " + String(line))))],
            }));
          }
        }
        return h(RC("VCard"), { variant: "outlined", rounded: "lg", style: { padding: 0 } }, {
          default: () => [
            h("div", { class: "dst-card-head" }, [
              h(RC("VIcon"), { icon: "mdi-history", size: "18", color: "primary" }),
              h("span", null, "最近一次运行"),
            ]),
            h("div", { class: "dst-card-body" }, body),
          ],
        });
      }

      return () => {
        const children = [renderTopbar()];
        if (error.value) children.push(h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact" }, { default: () => [error.value] }));
        if (loading.value && !data.value) {
          children.push(h("div", { style: { fontSize: "13px", color: "rgba(var(--v-theme-on-surface), 0.6)", padding: "16px 0", textAlign: "center" } }, "正在加载…"));
        } else {
          children.push(renderSummary());
          children.push(h(RC("VAlert"), { type: "info", variant: "tonal", density: "compact" }, {
            default: () => ["定时任务：支持计划任务与固定间隔，主要针对辅种刷流等种子补全站点信息；没有对应需求可留空 Cron 禁用。CineCircuit 用 Cron 表达：留空=禁用，如 5 4 * * * 每天 04:05、*/30 * * * * 每 30 分钟。"],
          }));
          children.push(renderLastRun());
        }
        return h("div", { style: { display: "flex", flexDirection: "column", gap: "12px", padding: "4px 2px" } }, children);
      };
    },
  });

  const DstPanel = defineComponent({
    name: "DstStatisticsPanel",
    props: { context: { type: Object, required: false } },
    setup() {
      return () => h("div", { style: { padding: "4px 2px" } }, [h(DstView, {})]);
    },
  });

  sdk.registerPage({
    pluginId: PLUGIN_ID,
    route: "plugin-" + PLUGIN_ID,
    title: "下载任务分类与标签",
    icon: "mdi-tag-multiple-outline",
    section: "tools",
    order: 42,
    component: DstView,
  });
}
