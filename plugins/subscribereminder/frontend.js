// CineCircuit frontend extension for 订阅提醒 (subscribereminder).
// Port of thsrite/MoviePilot-Plugins subscribereminder v2.0.0.
// The original plugin has no detail page; this popup shows the plugin status
// and last run summary with the host Vuetify components (MoviePilot style).
export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "subscribereminder";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

  const SrView = defineComponent({
    name: "SrView",
    setup() {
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
          else error.value = (res && res.message) || "加载订阅提醒状态失败";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载订阅提醒状态失败");
        } finally {
          loading.value = false;
        }
      }
      onMounted(load);

      const cfg = computed(() => (data.value && data.value.config) || {});
      const lastRun = computed(() => (data.value && data.value.last_run) || null);
      const subtypeText = computed(() => {
        const list = cfg.value.subtype || [];
        const names = [];
        if (list.includes("movie")) names.push("电影");
        if (list.includes("tv")) names.push("电视剧");
        return names.join(" / ") || "未选择";
      });

      function tag(icon, text, color) {
        return h(RC("VChip"), {
          size: "small", variant: "tonal", color: color || "default", prependIcon: icon,
          class: "mr-2 mb-1",
        }, { default: () => [String(text)] });
      }

      function renderSummary() {
        const c = cfg.value;
        const lr = lastRun.value;
        const runTime = lr ? lr.time || "-" : "-";
        const cards = [
          h(RC("VChip"), { size: "small", variant: "tonal", color: c.enabled ? "success" : "default", prependIcon: "mdi-power" },
            { default: () => [c.enabled ? "已启用" : "未启用"] }),
          tag("mdi-clock-outline", "每日 " + (c.cron || "0 9 * * *"), "primary"),
          tag("mdi-filter-variant", "订阅类型：" + subtypeText.value, "info"),
          tag("mdi-message-text-outline", "消息类型：" + (c.msgtype || "Plugin"), "default"),
          tag("mdi-bell-ring-outline", "通知发送：" + (c.notification_enabled ? "开启" : "关闭"), c.notification_enabled ? "success" : "warning"),
        ];
        return h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 0" } }, cards);
      }

      function renderLastRun() {
        const lr = lastRun.value;
        const body = [];
        if (!lr) {
          body.push(h("div", { style: { fontSize: "13px", color: "rgba(var(--v-theme-on-surface), 0.66)", lineHeight: 1.6 } },
            "暂无运行记录。启用插件并设置推送时间后，将按 Cron 定时推送当天订阅更新内容；也可在配置中勾选「立即运行一次」。"));
        } else {
          body.push(h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px 14px", fontSize: "13px", lineHeight: 1.6 } }, [
            h("span", null, ["运行时间：", h("b", null, String(lr.time || "-"))]),
            h("span", null, ["日期：", h("b", null, String(lr.today || "-"))]),
            h("span", null, ["订阅数：", h("b", null, String(lr.subscriptions ?? 0))]),
            h("span", null, ["电视剧更新：", h("b", null, String(lr.tv_count ?? 0))]),
            h("span", null, ["电影更新：", h("b", null, String(lr.movie_count ?? 0))]),
            h("span", null, ["已推送批次：", h("b", null, String(lr.sent ?? 0))]),
          ]));
          if (lr.skipped && !lr.sent) {
            body.push(h(RC("VAlert"), { type: "warning", variant: "tonal", density: "compact", class: "mt-2" }, {
              default: () => ["通知未发送（" + (lr.error || "skipped") + "）：请开启插件「通知发送」并在 CineCircuit 系统通知中启用可用渠道。"],
            }));
          }
          const tv = lr.tv_items || [];
          const movie = lr.movie_items || [];
          if (tv.length || movie.length) {
            const items = [];
            for (const name of tv) items.push(h(RC("VListItem"), { key: "tv:" + name, prependIcon: "mdi-television-classic", title: "📺︎ " + name, density: "compact" }));
            for (const name of movie) items.push(h(RC("VListItem"), { key: "mv:" + name, prependIcon: "mdi-movie-open-outline", title: "📽︎ " + name, density: "compact" }));
            body.push(h(RC("VList"), { density: "compact", class: "mt-2", style: { background: "transparent" } }, { default: () => items }));
          }
        }
        return h(RC("VCard"), { variant: "outlined", rounded: "lg", style: { padding: 0 } }, {
          default: () => [
            h("div", { style: { display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", borderBottom: "1px solid rgba(var(--v-theme-on-surface), 0.08)", fontSize: "14px", fontWeight: 600 } }, [
              h(RC("VIcon"), { icon: "mdi-history", size: "18", color: "primary" }),
              h("span", null, "最近一次运行"),
            ]),
            h("div", { style: { padding: "12px 14px" } }, body),
          ],
        });
      }

      return () => h("div", { style: { display: "flex", flexDirection: "column", gap: "12px", padding: "4px 2px" } }, [
        h("div", { style: { display: "flex", alignItems: "center", gap: "10px" } }, [
          h("div", {
            style: {
              display: "grid", placeItems: "center", width: "36px", height: "36px", flexShrink: 0,
              borderRadius: "8px", border: "1px solid rgba(var(--v-theme-primary), 0.16)",
              background: "rgba(var(--v-theme-primary), 0.1)", color: "rgb(var(--v-theme-primary))",
            },
          }, [h(RC("VIcon"), { icon: "mdi-bell-ring-outline", size: "20" })]),
          h("div", null, [
            h("div", { style: { fontSize: "18px", fontWeight: 700, lineHeight: 1.25 } }, "订阅提醒"),
            h("div", { style: { marginTop: "2px", fontSize: "12px", color: "rgba(var(--v-theme-on-surface), 0.6)" } }, "推送当天订阅更新内容。"),
          ]),
        ]),
        error.value ? h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact" }, { default: () => [error.value] }) : null,
        loading.value && !data.value
          ? h("div", { style: { fontSize: "13px", color: "rgba(var(--v-theme-on-surface), 0.6)", padding: "16px 0", textAlign: "center" } }, "正在加载…")
          : h("div", { style: { display: "flex", flexDirection: "column", gap: "10px" } }, [
              renderSummary(),
              h(RC("VAlert"), { type: "info", variant: "tonal", density: "compact" }, {
                default: () => ["默认每天9点推送，需开启（订阅）通知类型。每个 Cron 周期查询订阅季集/上映日期，每 8 条一批通过系统通知发送。"],
              }),
              renderLastRun(),
            ]),
      ]);
    },
  });

  const SrPanel = defineComponent({
    name: "SrStatisticsPanel",
    props: { context: { type: Object, required: false } },
    setup() {
      return () => h("div", { style: { padding: "4px 2px" } }, [h(SrView, {})]);
    },
  });

  sdk.registerPage({
    pluginId: PLUGIN_ID,
    route: "plugin-" + PLUGIN_ID,
    title: "订阅提醒",
    icon: "mdi-bell-ring-outline",
    section: "tools",
    order: 40,
    component: SrView,
  });
}
