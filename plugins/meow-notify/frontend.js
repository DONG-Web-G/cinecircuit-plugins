// CineCircuit frontend extension for the MeoW notification plugin.
// Mirrors the upstream plugin detail page (statistics + recent 30 deliveries +
// clear-with-confirmation + test send + reply test) and the overview widget.
export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, onUnmounted } = sdk.vue;
  const tokens = (sdk.ui && sdk.ui.tokens) || {};
  const ui = sdk.ui.components;
  const PLUGIN_ID = "meow-notify";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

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

  const api = (action, options) => sdk.request(BASE + action, options);
  const post = (action, body) => api(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });

  function isOk(item) {
    return !!(item && item.ok && !item.uncertain);
  }
  function statusLabel(item) {
    if (isOk(item)) return "已受理";
    return item && item.uncertain ? "未确认" : "失败";
  }
  function statusColor(item) {
    if (isOk(item)) return "success";
    return item && item.uncertain ? "warning" : "error";
  }
  function toneColor(tone) {
    if (tone === "success" || tone === "warning" || tone === "error" || tone === "info") return tone;
    return "primary";
  }
  function cssCard(extra) {
    return Object.assign({
      border: "1px solid " + tokens.border,
      background: tokens.surface,
      borderRadius: "10px",
    }, extra || {});
  }
  function labelStyle() {
    return { fontSize: "12px", color: tokens.mutedText, marginBottom: "4px" };
  }
  function valueStyle() {
    return { fontSize: "17px", fontWeight: 700, color: tokens.text, lineHeight: 1.35, wordBreak: "break-word" };
  }
  function summarize(snapshot) {
    const stats = (snapshot && snapshot.stats) || {};
    const total = Number(stats.total || 0);
    const failed = Number(stats.failed || 0);
    const today = Number(stats.day_count || 0);
    const todayText = stats.day_partial ? today + "+" : String(today);
    let rate = "—";
    if (total > 0) {
      rate = failed > 0
        ? Math.round((Number(stats.success || 0) / total) * 1000) / 10 + "%（" + failed + " 败）"
        : "100%";
    }
    const history = (snapshot && snapshot.history) || [];
    let cardCount = 0;
    history.forEach((item) => {
      const mode = String((item && item.mode) || "");
      if (mode !== "纯文本" && mode !== "摘要纯文本" && (mode || (item && item.height))) cardCount += 1;
    });
    const cardRatio = history.length ? Math.round((cardCount / history.length) * 100) + "%" : "—";
    return { today: todayText, total, failed, rate, cardRatio };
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
        } else if (res && res.success === false) {
          error.value = res.message || "加载 MeoW 状态失败";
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

  function renderChips(items) {
    if (!items.length) return h("span", { style: { color: tokens.mutedText } }, "暂无");
    return h("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
      items.map((entry) => h(ui.Chip, { key: entry.key, size: "small", variant: "tonal", color: toneColor(entry.color) },
        { default: () => entry.label })));
  }

  const MeowPage = defineComponent({
    name: "MeowNotifyPage",
    setup() {
      const mobile = useMobile(640);
      const state = useSnapshot(15000);
      const busy = ref("");

      const act = async (action, body, okText) => {
        if (busy.value) return;
        busy.value = action;
        try {
          const res = await post(action, body);
          const ok = !res || res.success !== false;
          sdk.ui.notify({
            title: ok ? "MeoW 消息通知" : "MeoW 操作失败",
            detail: (res && res.message) || (ok ? okText : "操作失败"),
            tone: ok ? "success" : "error",
          });
        } catch (err) {
          sdk.ui.notify({ title: "MeoW 操作失败", detail: (err && err.message) || String(err), tone: "error" });
        }
        busy.value = "";
        await state.load();
      };

      onMounted(() => state.start());
      if (typeof onUnmounted === "function") onUnmounted(() => state.stop());

      return () => {
        const snap = state.snapshot.value;
        if (!snap) {
          return h("div", { style: { padding: "24px", color: tokens.mutedText } },
            state.error.value || "正在加载 MeoW 推送状态…");
        }
        const s = summarize(snap);
        const stats = snap.stats || {};
        const history = snap.history || [];
        const pending = snap.pending;

        const header = h("div", {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "16px" },
        }, [
          h("div", null, [
            h("div", { style: { fontSize: "20px", fontWeight: 700, color: tokens.text } }, "MeoW 消息通知"),
            h("div", { style: { fontSize: "13px", color: tokens.mutedText, marginTop: "2px" } },
              "成功 " + stats.success + " · 失败 " + stats.failed + " · 最近推送 " + (stats.last_time || "-")),
          ]),
          h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px" } }, [
            h(ui.Button, { size: "small", variant: "tonal", loading: state.loading.value, onClick: () => state.refresh() },
              { default: () => "刷新" }),
            h(ui.Button, {
              size: "small", variant: "flat", color: "primary", loading: busy.value === "test",
              onClick: () => act("test", {}, "已发送 MeoW 图文排版测试"),
            }, { default: () => "发送图文测试" }),
            snap.agent_enabled && snap.ai_available
              ? h(ui.Button, {
                  size: "small", variant: "tonal", color: "primary", loading: busy.value === "agent_test",
                  onClick: () => act("agent_test", {}, "已发送一条可回复消息"),
                }, { default: () => "发送可回复测试" })
              : null,
          ]),
        ]);

        const notices = [];
        if (state.error.value) {
          notices.push(h(ui.Alert, { type: "error", variant: "tonal", density: "compact", style: { marginBottom: "12px" } },
            { default: () => "加载状态失败：" + state.error.value }));
        }
        if (!snap.ready) {
          notices.push(h(ui.Alert, { type: "warning", variant: "tonal", density: "compact", style: { marginBottom: "12px" } },
            { default: () => "MeoW 未就绪：请启用插件并填写有效的 MeoW 服务器地址与昵称。" }));
        }
        if (pending) {
          const count = Number(pending.count || 0);
          const prompt = count > 0
            ? "确认永久删除 " + count + " 条推送记录并重置统计？"
            : "确认重置成功 / 失败统计？";
          notices.push(h(ui.Alert, {
            type: "error", variant: "tonal", density: "comfortable", style: { marginBottom: "12px" },
          }, {
            default: () => h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" } }, [
              h("span", { style: { fontSize: "13px" } },
                prompt + "操作后无法恢复，请在 " + (snap.confirm_ttl || 60) + " 秒内确认。"),
              h("div", { style: { display: "flex", gap: "8px" } }, [
                h(ui.Button, {
                  size: "small", color: "error", variant: "flat", loading: busy.value === "clear_confirm",
                  onClick: () => act("clear_confirm", {}, "已清空推送记录"),
                }, { default: () => "确认删除" }),
                h(ui.Button, {
                  size: "small", variant: "text", loading: busy.value === "clear_cancel",
                  onClick: () => act("clear_cancel", {}, "已取消清空"),
                }, { default: () => "取消" }),
              ]),
            ]),
          }));
        }

        const summaryCards = [
          ["服务状态", snap.ready ? "运行中" : "未就绪", snap.ready ? "success" : "warning"],
          ["绑定昵称", snap.nickname || "未配置", "primary"],
          ["图文版式", snap.layout, "info"],
          ["成功 / 失败", stats.success + " / " + stats.failed, stats.failed ? "error" : "success"],
        ].map((entry) => h(ui.Card, {
          key: entry[0], variant: "tonal",
          style: cssCard({ padding: "12px 14px", background: tokens.mutedSurface }),
        }, {
          default: () => [
            h("div", { style: labelStyle() }, entry[0]),
            h("div", { style: Object.assign(valueStyle(), { fontSize: "16px" }) }, entry[1]),
          ],
        }));

        const metricCards = [
          ["今日推送", s.today],
          ["累计推送", String(s.total)],
          ["受理率", s.rate],
          ["图文占比", s.cardRatio],
        ].map((entry) => h(ui.Card, {
          key: entry[0], variant: "flat", style: cssCard({ padding: "12px 14px" }),
        }, {
          default: () => [
            h("div", { style: labelStyle() }, entry[0]),
            h("div", { style: valueStyle() }, entry[1]),
          ],
        }));

        const categoryEntries = Object.keys(snap.categories || {}).map((name) => ({
          key: name, label: name + " " + snap.categories[name], color: "primary",
        }));

        const configRows = [
          ["服务器", (snap.server_label || "节点") + " · " + (snap.server || "-")],
          ["排版模式", (snap.render_mode || "auto") + " · " + (snap.layout || "-")],
          ["多图优先", snap.image_priority === "image" ? "剧照/原图优先" : "海报优先"],
          ["字号 / 宽度", (snap.body_font_size || 11) + " px · 宽度 " + (snap.rich_width || 89) + "% · 卡片 " + (snap.card_width || 260) + " vp"],
          ["HTML 高度", snap.html_height ? snap.html_height + " px" : "自动估算"],
          ["Agent 可回复", snap.agent_enabled ? (snap.ai_available ? (snap.task_active ? "已启用 · 可回复任务活跃" : "已启用 · 等待首条可回复通知") : "已启用 · 助手不可用") : "未启用"],
        ].map((entry) => h("div", {
          key: entry[0],
          style: { display: "flex", gap: mobile.value ? "8px" : "12px", padding: "6px 0", borderBottom: "1px solid " + tokens.border, fontSize: mobile.value ? "12.5px" : "13px" },
        }, [
          h("span", { style: { color: tokens.mutedText, minWidth: mobile.value ? "78px" : "96px", flex: "0 0 auto" } }, entry[0]),
          h("span", { style: { color: tokens.text, wordBreak: "break-word" } }, entry[1]),
        ]));

        const cell = (text, extra) => h("td", Object.assign({
          padding: "7px 8px", borderBottom: "1px solid " + tokens.border, fontSize: "12px",
          color: tokens.text, verticalAlign: "top", wordBreak: "break-word",
        }, extra || {}), text);
        const headCell = (text) => h("th", {
          padding: "7px 8px", textAlign: "left", fontSize: "12px", color: tokens.mutedText,
          borderBottom: "1px solid " + tokens.border, whiteSpace: "nowrap",
        }, text);

        const historyMobile = history.length
          ? h("div", { style: { display: "grid", gap: "8px" } }, history.map((item, index) => h("div", {
              key: "m" + index,
              style: { padding: "9px 10px", borderRadius: "10px", border: "1px solid " + tokens.border, background: tokens.surface, display: "grid", gap: "4px" },
            }, [
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } }, [
                h("span", { style: { fontSize: "13px", fontWeight: 600, color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 } }, String(item.title || "-")),
                h(ui.Chip, { size: "small", variant: "tonal", color: statusColor(item), style: { flexShrink: 0 } },
                  { default: () => statusLabel(item) }),
              ]),
              h("div", { style: { display: "flex", flexWrap: "wrap", gap: "4px 8px", fontSize: "11.5px", color: tokens.mutedText } }, [
                h("span", null, String(item.time || "-")),
                h("span", null, String(item.category || "其它")),
                h("span", null, String(item.mode || "-") + (item.height ? " · " + item.height + "px" : "")),
              ]),
              item.detail && String(item.detail) !== "OK"
                ? h("div", { style: { fontSize: "11.5px", color: tokens.mutedText, wordBreak: "break-word" } }, String(item.detail))
                : null,
            ])))
          : h("div", { style: { padding: "18px 4px", color: tokens.mutedText, fontSize: "13px" } }, "暂无推送记录");

        const historyTable = history.length
          ? h("div", { style: { overflowX: "auto" } }, [
              h("table", { style: { width: "100%", borderCollapse: "collapse" } }, [
                h("thead", null, [h("tr", null, ["时间", "分类", "标题", "版式", "状态", "详情"].map(headCell))]),
                h("tbody", null, history.map((item, index) => h("tr", { key: String(index) }, [
                  cell(String(item.time || "-")),
                  cell(String(item.category || "其它")),
                  cell(String(item.title || "-")),
                  cell(String(item.mode || "-") + (item.height ? " · " + item.height + "px" : "")),
                  h("td", { style: { padding: "7px 8px", borderBottom: "1px solid " + tokens.border } }, [
                    h(ui.Chip, { size: "small", variant: "tonal", color: statusColor(item) },
                      { default: () => statusLabel(item) }),
                  ]),
                  cell(String(item.detail || "OK")),
                ]))),
              ]),
            ])
          : h("div", { style: { padding: "18px 4px", color: tokens.mutedText, fontSize: "13px" } }, "暂无推送记录");

        const historyToolbar = h("div", {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "10px" },
        }, [
          h("div", { style: { fontSize: "15px", fontWeight: 700, color: tokens.text } },
            "最近推送记录（最多 " + (snap.history_limit || 30) + " 条）"),
          (history.length || s.total > 0) && !pending
            ? h(ui.Button, {
                size: "small", color: "error", variant: "tonal", prependIcon: "mdi-delete-sweep-outline",
                loading: busy.value === "clear",
                onClick: () => act("clear", {}, "请按提示二次确认"),
              }, { default: () => "清空记录" })
            : null,
        ]);

        return h("div", { style: { padding: mobile.value ? "12px" : "20px", maxWidth: "1100px", margin: "0 auto" } }, [
          header,
          ...notices,
          h("div", { style: { display: "grid", gridTemplateColumns: mobile.value ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fit, minmax(190px, 1fr))", gap: mobile.value ? "8px" : "12px", marginBottom: mobile.value ? "10px" : "12px" } },
            summaryCards),
          h("div", { style: { display: "grid", gridTemplateColumns: mobile.value ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fit, minmax(170px, 1fr))", gap: mobile.value ? "8px" : "12px", marginBottom: mobile.value ? "10px" : "14px" } },
            metricCards),
          h(ui.Card, { variant: "flat", style: cssCard({ padding: "12px 14px", marginBottom: "14px" }) }, {
            default: () => [
              h("div", { style: labelStyle() }, "分类分布（最近记录）"),
              renderChips(categoryEntries),
            ],
          }),
          h(ui.Card, { variant: "flat", style: cssCard({ padding: "12px 14px", marginBottom: "14px" }) }, {
            default: () => [
              h("div", { style: Object.assign(labelStyle(), { marginBottom: "8px", fontWeight: 700, color: tokens.text, fontSize: "14px" }) }, "当前版式与配置"),
              ...configRows,
            ],
          }),
          h(ui.Card, { variant: "flat", style: cssCard({ padding: mobile.value ? "10px" : "14px" }) }, {
            default: () => [historyToolbar, mobile.value ? historyMobile : historyTable],
          }),
        ]);
      };
    },
  });

  const CompactPanel = defineComponent({
    name: "MeowNotifySummary",
    setup() {
      const mobile = useMobile(640);
      const state = useSnapshot(30000);
      onMounted(() => state.start());
      if (typeof onUnmounted === "function") onUnmounted(() => state.stop());
      return () => {
        const snap = state.snapshot.value;
        if (!snap) {
          return h("div", { style: { fontSize: "13px", color: tokens.mutedText } },
            state.error.value ? "MeoW 状态加载失败" : "正在加载 MeoW 推送概览…");
        }
        const s = summarize(snap);
        const stats = snap.stats || {};
        const history = (snap.history || []).slice(0, 4);
        const metrics = [
          ["今日 / 累计", s.today + " / " + s.total],
          ["受理率", s.rate],
          ["当前版式", snap.layout],
          ["图文占比", s.cardRatio],
        ].map((entry) => h("div", { key: entry[0], style: { padding: "8px 10px", borderRadius: "8px", background: tokens.mutedSurface, border: "1px solid " + tokens.border } }, [
          h("div", { style: labelStyle() }, entry[0]),
          h("div", { style: Object.assign(valueStyle(), { fontSize: "14px" }) }, entry[1]),
        ]));
        return h("div", { style: cssCard({ padding: mobile.value ? "12px" : "14px" }) }, [
          h("div", { style: { display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", marginBottom: "10px" } }, [
            h("div", null, [
              h("div", { style: { fontSize: "16px", fontWeight: 700, color: tokens.text } }, "MeoW 消息通知"),
              h("div", { style: { fontSize: "12px", color: tokens.mutedText, marginTop: "2px" } },
                snap.ready ? "服务运行中 · 成功 " + stats.success + " · 失败 " + stats.failed : "未就绪"),
            ]),
            h(ui.Chip, { size: "small", variant: "tonal", color: snap.ready ? "success" : "warning" },
              { default: () => (snap.ready ? snap.nickname || "运行中" : "未就绪") }),
          ]),
          h("div", { style: { display: "grid", gridTemplateColumns: mobile.value ? "repeat(2, minmax(0, 1fr))" : "repeat(auto-fit, minmax(130px, 1fr))", gap: "8px", marginBottom: "10px" } }, metrics),
          history.length
            ? h("div", { style: { display: "grid", gap: "6px" } }, history.map((item, index) => h("div", {
                key: String(index),
                style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "12px", padding: "6px 8px", borderRadius: "6px", background: tokens.mutedSurface },
              }, [
                h("span", { style: { color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                  String(item.title || "CineCircuit") + " · " + String(item.category || "其它")),
                h(ui.Chip, { size: "x-small", variant: "tonal", color: statusColor(item) },
                  { default: () => statusLabel(item) }),
              ])))
            : h("div", { style: { fontSize: "12px", color: tokens.mutedText } }, "暂无推送记录"),
        ]);
      };
    },
  });

  // 已移除 registerPage：不再注册独立插件页 / 左侧导航入口，
  // 避免插件库卡片出现「打开插件页面」按钮。统计弹窗与首页 widget 保留。
  void MeowPage;

  // Dashboard overview widget on the home page.
  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "dashboard.widget",
    key: "overview",
    order: 28,
    component: CompactPanel,
  });

  // PluginHost renders the plugin.statistics contribution inline, with no dialog
  // shell. Other plugins wrap their statistics view in ui.Dialog and call
  // context.close() on dismiss. MeoW must do the same, otherwise the panel is
  // rendered inline at the bottom of the plugin library page.
  const MeowStatisticsPanel = defineComponent({
    name: "MeowNotifyStatistics",
    props: { context: { type: Object, required: true } },
    setup(props) {
      const mobile = useMobile(640);
      const state = useSnapshot(30000);
      onMounted(() => state.start());
      if (typeof onUnmounted === "function") onUnmounted(() => state.stop());
      const metricCard = (label, value) => h("div", {
        style: {
          minWidth: 0, padding: mobile.value ? "10px 10px" : "15px 16px", borderRadius: "12px",
          border: "1px solid " + tokens.border, background: tokens.surface,
        },
      }, [
        h("div", { style: { fontSize: mobile.value ? "10.5px" : "11px", color: tokens.mutedText, fontWeight: 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, label),
        h("div", {
          style: {
            marginTop: mobile.value ? "4px" : "6px", fontSize: mobile.value ? "18px" : "24px", fontWeight: 600, lineHeight: 1.15,
            color: tokens.text, fontVariantNumeric: "tabular-nums",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          },
        }, value),
      ]);
      return () => {
        const snap = state.snapshot.value;
        const close = () => props.context.close();
        const body = [];
        let scrollBody = null;
        if (!snap) {
          body.push(h("div", { style: { padding: "36px 0", textAlign: "center", fontSize: "13px", color: tokens.mutedText } },
            state.error.value ? "MeoW 状态加载失败" : "正在加载 MeoW 推送概览…"));
        } else {
          const s = summarize(snap);
          const stats = snap.stats || {};
          const history = (snap.history || []).slice(0, 10);
          // 上半部固定区：统计卡片 + 服务状态条 + 标题行，不随记录滚动
          body.push(
            h("div", { style: { display: "grid", gridTemplateColumns: mobile.value ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))", gap: mobile.value ? "8px" : "12px" } }, [
              metricCard("今日推送", s.today),
              metricCard("累计推送", String(s.total)),
              metricCard("受理率", s.rate),
              metricCard("图文占比", s.cardRatio),
            ]),
            h("div", {
              style: {
                display: "flex", flexWrap: "wrap", alignItems: "center", gap: mobile.value ? "6px" : "10px",
                padding: mobile.value ? "9px 10px" : "12px 14px", borderRadius: "12px",
                border: "1px solid " + tokens.border, background: tokens.mutedSurface,
                fontSize: mobile.value ? "11.5px" : "12px", color: tokens.mutedText,
              },
            }, [
              h("span", null, "服务状态"),
              h(ui.Chip, { size: "small", variant: "tonal", color: snap.ready ? "success" : "warning" },
                { default: () => (snap.ready ? snap.nickname || "运行中" : "未就绪") }),
              h("span", null, "当前版式 " + (snap.layout || "-")),
              h("span", null, "成功 " + stats.success + " / 失败 " + stats.failed),
              h("span", null, "最近推送 " + (stats.last_time || "-")),
            ]),
            h("div", { style: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" } }, [
              h("h3", { style: { margin: 0, fontSize: mobile.value ? "13px" : "14px", fontWeight: 600, color: tokens.text } }, "最近推送记录"),
              h("span", { style: { fontSize: mobile.value ? "11px" : "12px", color: tokens.mutedText } },
                "最多 " + (snap.history_limit || 30) + " 条，显示最近 " + history.length + " 条"),
            ]),
          );
          // 下半部滚动区：仅记录列表独立滚动
          scrollBody = history.length
            ? h("div", { style: { display: "grid", gap: mobile.value ? "6px" : "8px" } }, history.map((item, index) => h("div", {
                key: String(index),
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: mobile.value ? "8px" : "12px", padding: mobile.value ? "8px 10px" : "10px 12px", borderRadius: "10px",
                  border: "1px solid " + tokens.border, background: tokens.surface,
                },
              }, [
                h("div", { style: { minWidth: 0, display: "grid", gap: "2px", flex: "1 1 auto" } }, [
                  h("div", {
                    style: { fontSize: mobile.value ? "12.5px" : "13px", color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                  }, String(item.title || "CineCircuit") + " · " + String(item.category || "其它")),
                  h("div", {
                    style: { fontSize: mobile.value ? "10.5px" : "11px", color: tokens.mutedText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                  }, String(item.time || "-") + " · " + String(item.mode || "-") + (item.height ? " · " + item.height + "px" : "") + " · " + String(item.detail || "OK")),
                ]),
                h(ui.Chip, { size: "small", variant: "tonal", color: statusColor(item), style: { flexShrink: 0 } },
                  { default: () => statusLabel(item) }),
              ])))
            : h("div", { style: { padding: "24px 0", textAlign: "center", fontSize: "13px", color: tokens.mutedText } }, "暂无推送记录");
        }
        const isMobile = mobile.value;
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 920,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            style: {
              display: "flex", flexDirection: "column",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "82dvh",
              height: isMobile ? "calc(100dvh - 24px)" : undefined,
              overflow: "hidden",
              border: "1px solid " + tokens.border, borderRadius: isMobile ? "14px" : "16px",
              background: tokens.surface, color: tokens.text, padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: isMobile ? "8px" : "12px", minHeight: isMobile ? "auto" : "80px",
                  padding: isMobile ? "10px 12px" : "18px 20px",
                  borderBottom: "1px solid " + tokens.border, boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: isMobile ? "15px" : "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "MeoW 消息通知 · 数据统计"),
                  h("div", { style: { marginTop: isMobile ? "2px" : "4px", fontSize: isMobile ? "11px" : "12px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                    snap ? (snap.ready ? "服务运行中 · 成功 " + (snap.stats && snap.stats.success) + " · 失败 " + (snap.stats && snap.stats.failed) : "未就绪") : "加载中…"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: state.loading.value, "aria-label": "刷新", onClick: () => state.refresh() }),
                  h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
                ]),
              ]),
              h("main", {
                style: { flex: "1 1 auto", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px 10px 12px" : "20px", display: "flex", flexDirection: "column", gap: isMobile ? "10px" : "16px" },
              }, [
                h("div", { style: { flex: "0 0 auto", display: "grid", gap: isMobile ? "10px" : "16px", alignContent: "start" } }, body),
                scrollBody
                  ? h("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", paddingRight: isMobile ? "2px" : "4px" } }, scrollBody)
                  : null,
              ]),
            ],
          })],
        });
      };
    },
  });
  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "meow-overview",
    order: 28,
    component: MeowStatisticsPanel,
  });
}
