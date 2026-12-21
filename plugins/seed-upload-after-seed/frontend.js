// CineCircuit frontend extension for the seed-upload-after-seed plugin.
export function install(sdk) {
  const { defineComponent, h, ref, onMounted, onUnmounted } = sdk.vue;
  const tokens = sdk.ui.tokens;
  const ui = sdk.ui.components;
  const PLUGIN_ID = "seed-upload-after-seed";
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

  const api = (action, options) => sdk.request(BASE + action, options);
  const post = (action, body) => api(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });

  function notify(title, detail, tone) {
    if (sdk.ui && typeof sdk.ui.notify === "function") {
      sdk.ui.notify({ title, detail, tone: tone || "success" });
    }
  }

  function statusLabel(item) {
    const stage = String((item && item.stage) || "");
    return {
      waiting: "保种中",
      moved: "已移动",
      queued: "已提交",
      done: "已完成",
      failed: "失败",
      dry_run: "预演",
      skipped: "已跳过",
    }[stage] || stage || "-";
  }

  function statusColor(item) {
    const stage = String((item && item.stage) || "");
    return {
      waiting: "info",
      moved: "success",
      queued: "primary",
      done: "success",
      failed: "error",
      dry_run: "warning",
      skipped: "default",
    }[stage] || "primary";
  }

  function formatDuration(seconds) {
    const value = Number(seconds || 0);
    if (!value) return "0 分钟";
    const hours = value / 3600;
    if (hours >= 24) return (hours / 24).toFixed(1) + " 天";
    if (hours >= 1) return hours.toFixed(1) + " 小时";
    return Math.round(value / 60) + " 分钟";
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

  const SeedUploadPanel = defineComponent({
    name: "SeedUploadAfterSeedStatistics",
    props: { context: { type: Object, required: true } },
    setup(props) {
      const mobile = useMobile(640);
      const state = useSnapshot(15000);
      const scanning = ref(false);
      const scanResult = ref(null);
      const clearing = ref(false);
      const confirmClear = ref(false);
      const actionError = ref("");

      onMounted(() => state.start());
      onUnmounted(() => state.stop());

      const doScan = async () => {
        if (scanning.value || clearing.value) return;
        scanning.value = true;
        actionError.value = "";
        try {
          const res = await post("scan", {});
          if (res && res.success === false) {
            actionError.value = res.message || "扫描失败";
          } else {
            scanResult.value = (res && res.data) || {};
            await state.load();
          }
        } catch (err) {
          actionError.value = (err && err.message) || String(err);
        }
        scanning.value = false;
      };

      const doClearHistory = async () => {
        if (clearing.value || scanning.value) return;
        if (!confirmClear.value) {
          confirmClear.value = true;
          return;
        }
        clearing.value = true;
        actionError.value = "";
        confirmClear.value = false;
        try {
          const res = await post("clear_history", {});
          if (res && res.success === false) {
            actionError.value = res.message || "清除记录失败";
          } else {
            const cleared = Number((res && res.data && res.data.cleared) || 0);
            notify("保种到期移到 115", "已清除 " + cleared + " 条记录", "success");
            await state.load();
          }
        } catch (err) {
          actionError.value = (err && err.message) || String(err);
        }
        clearing.value = false;
      };

      const metricCard = (label, value) => h("div", {
        style: {
          minWidth: 0, padding: mobile.value ? "10px 10px" : "15px 16px", borderRadius: "12px",
          border: "1px solid " + tokens.border, background: tokens.surface,
        },
      }, [
        h("div", { style: { fontSize: mobile.value ? "10.5px" : "11px", color: tokens.mutedText, fontWeight: 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, label),
        h("div", {
          style: {
            marginTop: mobile.value ? "4px" : "6px", fontSize: mobile.value ? "20px" : "24px", fontWeight: 600, lineHeight: 1.15,
            color: tokens.text, fontVariantNumeric: "tabular-nums",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          },
        }, value),
      ]);

      return () => {
        const snap = state.snapshot.value;
        const close = () => props.context.close();
        const body = [];
        if (!snap) {
          body.push(h("div", {
            style: { padding: "36px 0", textAlign: "center", fontSize: "13px", color: tokens.mutedText },
          }, state.error.value ? "状态加载失败：" + state.error.value : "正在加载移动概览…"));
        } else {
          const counts = snap.counts || {};
          const history = (snap.history || []).slice(0, 30);
          const lastRun = snap.last_run || {};
          const waiting = snap.waiting || [];
          body.push(h("div", { style: { display: "grid", gap: mobile.value ? "10px" : "16px", flex: "0 0 auto" } }, [
            h("div", {
              style: { display: "grid", gridTemplateColumns: mobile.value ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))", gap: mobile.value ? "8px" : "12px" },
            }, [
              metricCard("已移动", String(counts.moved || 0)),
              metricCard("保种等待中", String(counts.waiting || 0)),
              metricCard("已跟踪任务", String(counts.tracked || 0)),
              metricCard("运行模式", snap.dry_run ? "预演" : "实际移动"),
            ]),
            h("div", {
              style: {
                display: "flex", flexWrap: "wrap", alignItems: "center", gap: mobile.value ? "6px" : "10px",
                padding: mobile.value ? "9px 10px" : "12px 14px", borderRadius: "12px",
                border: "1px solid " + tokens.border, background: tokens.mutedSurface,
                fontSize: mobile.value ? "11.5px" : "12px", color: tokens.mutedText,
              },
            }, [
              h("span", null, "运行状态"),
              h(ui.Chip, { size: "small", variant: "tonal", color: snap.enabled ? "success" : "warning" },
                { default: () => (snap.enabled ? "运行中" : "未启用") }),
              h("span", null, "下载器 " + ((snap.downloaders || []).join("、") || "未选择")),
              h("span", null, "目录对应 " + ((snap.dir_pairs || []).map((p) => (p.seed_dir || "") + " → " + (p.upload_dir || "")).join("；") || "未设置")),
              h("span", null, "最短保种 " + (snap.min_seed_hours || 72) + " 小时"),
              h("span", null, "模式 " + (snap.dry_run ? "仅预演" : "实际移动")),
              h("span", null, "最近运行 " + (lastRun.time || "-")),
            ]),
            h("div", {
              style: {
                display: "grid", gap: mobile.value ? "8px" : "10px", padding: mobile.value ? "10px 10px" : "14px 16px", borderRadius: "12px",
                border: "1px solid " + tokens.border, background: tokens.surface,
              },
            }, [
              h("div", {
                style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("div", { style: { fontSize: "13px", fontWeight: 600, color: tokens.text } }, "立即检查"),
                  h("div", { style: { marginTop: "3px", fontSize: "11px", color: tokens.mutedText } },
                    "立即扫描下载器并评估保种到期的任务（按当前预演/实际设置）。"),
                ]),
                h(ui.Button, {
                  size: "small", variant: "tonal", color: "primary",
                  loading: scanning.value, disabled: clearing.value,
                  onClick: doScan,
                }, { default: () => (scanning.value ? "检查中…" : "立即检查") }),
              ]),
              actionError.value
                ? h("div", { style: { fontSize: "12px", color: "rgb(var(--v-theme-error))" } }, actionError.value)
                : null,
              scanResult.value
                ? h("div", { style: { fontSize: "12px", color: tokens.mutedText } },
                    "扫描 " + Number(scanResult.value.scanned || 0) + " 个任务，保种中 " +
                    Number(scanResult.value.waiting || 0) + " 个，已移动 " +
                    Number(scanResult.value.moved || 0) + " 个，跳过 " +
                    Number(scanResult.value.skipped || 0) + " 个，失败 " +
                    Number(scanResult.value.failed || 0) + " 个")
                : null,
            ]),
            waiting.length
              ? h("div", {
                  style: {
                    display: "grid", gap: "6px", padding: mobile.value ? "10px 10px" : "12px 14px", borderRadius: "12px",
                    border: "1px solid " + tokens.border, background: tokens.surface,
                  },
                }, [
                  h("div", { style: { fontSize: "13px", fontWeight: 600, color: tokens.text } }, "保种等待中（" + waiting.length + "）"),
                  h("div", { style: { display: "grid", gap: "6px", maxHeight: "180px", overflowY: "auto" } },
                    waiting.slice(0, 30).map((item, index) => h("div", {
                      key: String(index),
                      style: {
                        display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px",
                        padding: "7px 10px", borderRadius: "8px", border: "1px solid " + tokens.border, background: tokens.mutedSurface,
                      },
                    }, [
                      h("div", { style: { minWidth: 0, fontSize: "12px", color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                        String(item.name || "-") + " · " + String(item.downloader_name || "")),
                      h("span", { style: { fontSize: "11px", color: tokens.mutedText, flexShrink: 0 } },
                        "已保种 " + formatDuration(item.seed_seconds)),
                    ])))
                ])
              : null,
          ]),
          h("div", { style: { display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0, gap: "10px" } }, [
            h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } }, [
              h("h3", { style: { margin: 0, fontSize: "14px", fontWeight: 600, color: tokens.text } }, "最近移动记录"),
              h("div", { style: { display: "flex", alignItems: "center", gap: "10px", flex: "0 0 auto", flexWrap: "wrap" } }, [
                h("span", { style: { fontSize: mobile.value ? "11px" : "12px", color: tokens.mutedText } },
                  "显示最近 " + history.length + " 条"),
                h(ui.Button, {
                  size: "small", variant: "tonal",
                  color: confirmClear.value ? "error" : "warning",
                  loading: clearing.value,
                  disabled: !history.length || clearing.value || scanning.value,
                  onClick: doClearHistory,
                }, {
                  default: () => {
                    if (clearing.value) return "清除中…";
                    return confirmClear.value ? "再次点击确认清除" : "清除记录";
                  },
                }),
              ]),
            ]),
            history.length
              ? h("div", {
                  style: {
                    flex: "1 1 auto", minHeight: 0, overflowY: "auto",
                    display: "grid", gap: "8px", alignContent: "start", paddingRight: "4px",
                  },
                }, history.map((item, index) => h("div", {
                  key: String(index),
                  style: {
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    gap: mobile.value ? "8px" : "12px", padding: mobile.value ? "8px 10px" : "10px 12px", borderRadius: "10px",
                    border: "1px solid " + tokens.border, background: tokens.surface,
                  },
                }, [
                  h("div", { style: { minWidth: 0, display: "grid", gap: "2px" } }, [
                    h("div", {
                      style: { fontSize: "13px", color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                    }, String(item.name || "-") + " · " + String(item.downloader_name || "-")),
                    h("div", {
                      style: { fontSize: "11px", color: tokens.mutedText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                    }, String(item.time || "-") + " · " + String(item.detail || "-")),
                  ]),
                  h(ui.Chip, { size: "small", variant: "tonal", color: statusColor(item), style: { flexShrink: 0 } },
                    { default: () => statusLabel(item) }),
                ])))
              : h("div", { style: { flex: "1 1 auto", minHeight: 0, padding: "24px 0", textAlign: "center", fontSize: "13px", color: tokens.mutedText } }, "暂无移动记录"),
          ]),
          );
        }
        const isMobile = mobile.value;
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 900,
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
                  h("h2", { style: { margin: 0, fontSize: isMobile ? "15px" : "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "保种到期移到 115 上传目录 · 数据统计"),
                  h("div", { style: { marginTop: isMobile ? "2px" : "4px", fontSize: isMobile ? "11px" : "12px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                    snap
                      ? (snap.enabled ? "定时巡检下载器 · 已移动 " + (snap.counts && snap.counts.moved || 0) + " 个任务" : "插件未启用")
                      : "加载中…"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "2px", flex: "0 0 auto" } }, [
                  h(ui.Button, { icon: "mdi-refresh", variant: "text", size: "small", loading: state.loading.value, "aria-label": "刷新", onClick: () => state.refresh() }),
                  h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
                ]),
              ]),
              h("main", {
                style: { flex: "1 1 auto", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px 10px 12px" : "20px", display: "flex", flexDirection: "column", gap: isMobile ? "10px" : "16px" },
              }, body),
            ],
          })],
        });
      };
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "seed-upload-after-seed-overview",
    order: 40,
    component: SeedUploadPanel,
  });
}
