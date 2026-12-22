// CineCircuit frontend extension for the qB upload cleanup plugin.
export function install(sdk) {
  const { defineComponent, h, ref, onMounted, onUnmounted } = sdk.vue;
  const tokens = sdk.ui.tokens;
  const ui = sdk.ui.components;
  const PLUGIN_ID = "qb-upload-cleanup";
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
    const status = String((item && item.status) || "");
    return {
      removed: "已移除",
      failed: "失败",
      skipped: "已跳过",
      dry_run: "预演",
    }[status] || status || "-";
  }

  function statusColor(item) {
    const status = String((item && item.status) || "");
    return {
      removed: "success",
      failed: "error",
      skipped: "warning",
      dry_run: "info",
    }[status] || "primary";
  }

  function formatSize(bytes) {
    const value = Number(bytes || 0);
    if (!value) return "-";
    if (value >= 1073741824) return (value / 1073741824).toFixed(2) + " GB";
    if (value >= 1048576) return (value / 1048576).toFixed(1) + " MB";
    if (value >= 1024) return Math.round(value / 1024) + " KB";
    return value + " B";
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

  const QbUploadCleanupPanel = defineComponent({
    name: "QbUploadCleanupStatistics",
    props: { context: { type: Object, required: true } },
    setup(props) {
      const mobile = useMobile(640);
      const state = useSnapshot(15000);
      const scanning = ref(false);
      const cleaning = ref(false);
      const scanResult = ref(null);
      const confirmClean = ref(false);
      const confirmClear = ref(false);
      const clearing = ref(false);
      const actionError = ref("");

      onMounted(() => state.start());
      onUnmounted(() => state.stop());

      const doScan = async () => {
        if (scanning.value || cleaning.value) return;
        scanning.value = true;
        actionError.value = "";
        confirmClean.value = false;
        confirmClear.value = false;
        try {
          const res = await post("scan", {});
          if (res && res.success === false) {
            actionError.value = res.message || "扫描失败";
          } else {
            scanResult.value = (res && res.data) || { candidates: [], scanned: 0 };
          }
        } catch (err) {
          actionError.value = (err && err.message) || String(err);
        }
        scanning.value = false;
      };

      const doCleanup = async () => {
        if (cleaning.value || scanning.value) return;
        if (!confirmClean.value) {
          confirmClean.value = true;
          return;
        }
        cleaning.value = true;
        actionError.value = "";
        confirmClean.value = false;
        confirmClear.value = false;
        try {
          const res = await post("cleanup", {});
          if (res && res.success === false) {
            actionError.value = res.message || "清理失败";
          } else {
            const data = (res && res.data) || {};
            if (data.dry_run) {
              notify(
                "qB 上传联动清理",
                "预演完成：匹配 " + Number(data.dry_run_count || 0) + " 个任务（未实际删除）",
                "info"
              );
            } else {
              const removed = Number(data.removed || 0);
              const failed = Number(data.failed || 0);
              notify(
                "qB 上传联动清理",
                "清理完成：移除 " + removed + " 个任务" + (failed ? "，失败 " + failed + " 个" : ""),
                failed ? "warning" : "success"
              );
            }
            scanResult.value = null;
            await state.load();
          }
        } catch (err) {
          actionError.value = (err && err.message) || String(err);
        }
        cleaning.value = false;
      };

      const doClearHistory = async () => {
        if (clearing.value || cleaning.value || scanning.value) return;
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
            notify("qB 上传联动清理", "已清除 " + cleared + " 条清理记录", "success");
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
          }, state.error.value ? "状态加载失败：" + state.error.value : "正在加载清理概览…"));
        } else {
          const stats = snap.stats || {};
          const history = (snap.history || []).slice(0, 30);
          const lastRun = snap.last_run || {};
          const downloaderText = (snap.downloader_names || []).join("、") || "未选择";
          const tagText = (snap.required_tags || []).join("、") || "不限制";
          const rootText = (snap.scan_roots || []).join("、") || "不限制";
          const candidates = (scanResult.value && scanResult.value.candidates) || [];
          const canClean = candidates.length > 0 && !cleaning.value && !scanning.value;

          body.push(h("div", { style: { display: "grid", gap: mobile.value ? "10px" : "16px", flex: "0 0 auto" } }, [
            h("div", {
              style: { display: "grid", gridTemplateColumns: mobile.value ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))", gap: mobile.value ? "8px" : "12px" },
            }, [
              metricCard("累计清理", String(stats.removed || 0)),
              metricCard("今日清理", String(stats.day_count || 0)),
              metricCard("失败次数", String(stats.failed || 0)),
              metricCard("监听事件", String(stats.events || 0)),
            ]),
            h("div", {
              style: {
                display: "flex", flexWrap: "wrap", alignItems: "center", gap: mobile.value ? "6px" : "10px",
                padding: mobile.value ? "9px 10px" : "12px 14px", borderRadius: "12px",
                border: "1px solid " + tokens.border, background: tokens.mutedSurface,
                fontSize: mobile.value ? "11.5px" : "12px", color: tokens.mutedText,
              },
            }, [
              h("span", null, "监听状态"),
              h(ui.Chip, { size: "small", variant: "tonal", color: snap.enabled ? "success" : "warning" },
                { default: () => (snap.enabled ? "运行中" : "未启用") }),
              h("span", null, "下载器 " + downloaderText),
              h("span", null, "标签 " + tagText),
              h("span", null, "范围 " + rootText),
              h("span", null, "模式 " + (snap.dry_run ? "仅预演" : "实时清理")),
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
                  h("div", { style: { fontSize: "13px", fontWeight: 600, color: tokens.text } }, "残留任务扫描"),
                  h("div", { style: { marginTop: "3px", fontSize: "11px", color: tokens.mutedText } },
                    "扫描已完成但本地文件已全部丢失的 qB 任务，可先扫描预览再清理。"),
                ]),
                h("div", { style: { display: "flex", alignItems: "center", gap: "6px", flex: "0 0 auto", flexWrap: "wrap" } }, [
                  h(ui.Button, {
                    size: "small", variant: "tonal", color: "primary",
                    loading: scanning.value, disabled: cleaning.value,
                    onClick: doScan,
                  }, { default: () => (scanning.value ? "扫描中…" : "扫描残留任务") }),
                  h(ui.Button, {
                    size: "small", variant: "tonal",
                    color: confirmClean.value ? "error" : "warning",
                    loading: cleaning.value,
                    disabled: !canClean,
                    onClick: doCleanup,
                  }, {
                    default: () => {
                      if (cleaning.value) return "清理中…";
                      if (!confirmClean.value) return candidates.length ? "立即清理 " + candidates.length + " 个" : "立即清理";
                      return "再次点击确认清理 " + candidates.length + " 个";
                    },
                  }),
                ]),
              ]),
              actionError.value
                ? h("div", { style: { fontSize: "12px", color: "rgb(var(--v-theme-error))" } }, actionError.value)
                : null,
              scanResult.value
                ? h("div", { style: { display: "grid", gap: "6px" } }, [
                    h("div", { style: { fontSize: "12px", color: tokens.mutedText } },
                      "共扫描 " + Number(scanResult.value.scanned || 0) + " 个任务，发现 " +
                      candidates.length + " 个可清理任务" +
                      (candidates.length ? "" : "（本地文件均正常）")),
                    candidates.length
                      ? h("div", {
                          style: {
                            display: "grid", gap: "6px", maxHeight: "220px", overflowY: "auto",
                            paddingRight: "4px", alignContent: "start",
                          },
                        }, candidates.slice(0, 50).map((item, index) => h("div", {
                            key: String(item.hash || index),
                            style: {
                              display: "flex", alignItems: "center", justifyContent: "space-between",
                              gap: "12px", padding: "8px 10px", borderRadius: "8px",
                              border: "1px solid " + tokens.border, background: tokens.mutedSurface,
                            },
                          }, [
                            h("div", { style: { minWidth: 0, display: "grid", gap: "2px" } }, [
                              h("div", {
                                style: { fontSize: "12px", color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                              }, String(item.name || item.hash || "-")),
                              h("div", {
                                style: { fontSize: "11px", color: tokens.mutedText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                              }, String(item.downloader_name || "") + " · " + String(item.save_path || "") + " · " + formatSize(item.size)),
                            ]),
                            h(ui.Chip, { size: "small", variant: "tonal", color: "warning", style: { flexShrink: 0 } },
                              { default: () => "缺失 " + Number(item.files_missing || 0) + "/" + Number(item.files_total || 0) + " 文件" }),
                          ])))
                      : null,
                  ])
                : null,
            ]),
          ]),
          h("div", { style: { display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0, gap: "10px" } }, [
            h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" } }, [
              h("h3", { style: { margin: 0, fontSize: "14px", fontWeight: 600, color: tokens.text } }, "最近清理记录"),
              h("div", { style: { display: "flex", alignItems: "center", gap: mobile.value ? "6px" : "10px", flex: "0 0 auto", flexWrap: "wrap", marginLeft: mobile.value ? "0" : "auto" } }, [
                h("span", { style: { fontSize: mobile.value ? "11px" : "12px", color: tokens.mutedText } },
                  "最多 " + (snap.history_limit || 50) + " 条，显示最近 " + history.length + " 条"),
                h(ui.Button, {
                  size: "small", variant: "tonal",
                  color: confirmClear.value ? "error" : "warning",
                  loading: clearing.value,
                  disabled: !history.length || clearing.value || cleaning.value || scanning.value,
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
                    }, String(item.torrent || "-") + " · " + String(item.downloader_name || "-")),
                    h("div", {
                      style: { fontSize: "11px", color: tokens.mutedText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
                    }, String(item.time || "-") + " · " + String(item.detail || "-")),
                  ]),
                  h(ui.Chip, { size: "small", variant: "tonal", color: statusColor(item), style: { flexShrink: 0 } },
                    { default: () => statusLabel(item) }),
                ])))
              : h("div", { style: { flex: "1 1 auto", minHeight: 0, padding: "24px 0", textAlign: "center", fontSize: "13px", color: tokens.mutedText } }, "暂无清理记录"),
          ]),
          );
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
                  h("h2", { style: { margin: 0, fontSize: isMobile ? "15px" : "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "qB 上传联动清理 · 数据统计"),
                  h("div", { style: { marginTop: isMobile ? "2px" : "4px", fontSize: isMobile ? "11px" : "12px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                    snap
                      ? (snap.enabled ? "监听上传完成事件 · 已移除 " + (snap.stats && snap.stats.removed || 0) + " 个任务" : "插件未启用")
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
    key: "qb-upload-cleanup-overview",
    order: 30,
    component: QbUploadCleanupPanel,
  });
}
