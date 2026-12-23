// CineCircuit frontend extension for the seed-upload-after-seed plugin.
export function install(sdk) {
  const { defineComponent, h, ref, watch, onMounted, onUnmounted } = sdk.vue;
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

  function deleteScopeLabel(scope) {
    return {
      history: "仅删除历史记录",
      history_media: "删除历史记录和媒体库文件",
      history_source_media: "删除历史记录、源文件和媒体库文件",
      history_source_media_strm: "删除历史记录、源文件、媒体库文件、STRM",
    }[String(scope || "history_media")] || "删除历史记录和媒体库文件";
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
      if (typeof onUnmounted === "function") onUnmounted(() => state.stop());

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
              h("span", null, "联动删除整理记录 " + (snap.cleanup_history_enabled ? "已开启（" + deleteScopeLabel(snap.cleanup_delete_scope) + "）" : "未开启")),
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
                    "立即扫描下载器并评估保种到期的任务（预演检查，不实际移动文件）。"),
                ]),
                h(ui.Button, {
                  size: "small", variant: "tonal", color: "primary",
                  loading: scanning.value, disabled: clearing.value,
                  onClick: doScan,
                }, { default: () => (scanning.value ? "检查中…" : "立即检查") }),
              ]),
              (lastRun.cleanup_history && lastRun.cleanup_history.enabled)
                ? h("div", { style: { fontSize: "12px", color: tokens.mutedText } },
                    "联动删除整理记录：" + (lastRun.cleanup_history.error
                      ? "失败（" + lastRun.cleanup_history.error + "）"
                      : (lastRun.cleanup_history.dry_run
                        ? "预演（预计匹配 " + Number(lastRun.cleanup_history.matched || lastRun.cleanup_history.records || 0) + " 条，未执行删除）"
                        : "删除 " + Number(lastRun.cleanup_history.deleted || 0) + " 条，失败 " + Number(lastRun.cleanup_history.failed || 0) + " 条（" + deleteScopeLabel(lastRun.cleanup_history.scope) + "）")))
                : null,
              actionError.value
                ? h("div", { style: { fontSize: "12px", color: "rgb(var(--v-theme-error))" } }, actionError.value)
                : null,
              scanResult.value
                ? h("div", { style: { fontSize: "12px", color: tokens.mutedText } },
                    "扫描 " + Number(scanResult.value.scanned || 0) + " 个任务，保种中 " +
                    Number(scanResult.value.waiting || 0) + " 个，已移动 " +
                    Number(scanResult.value.moved || 0) + " 个，跳过 " +
                    Number(scanResult.value.skipped || 0) + " 个，失败 " +
                    Number(scanResult.value.failed || 0) + " 个" +
                    (Number(scanResult.value.tasks_deleted || 0) > 0
                      ? "，删除下载器任务 " + Number(scanResult.value.tasks_deleted || 0) + " 个"
                      : ""))
                : null,
              (Number(lastRun.tasks_deleted || 0) > 0)
                ? h("div", { style: { fontSize: "12px", color: tokens.mutedText } },
                    "已从下载器删除任务（保留文件）：" + Number(lastRun.tasks_deleted || 0) + " 个")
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


  // ------------------------------------------------------------------
  // 配置页：目录配置（逐行成对：本地保种目录 -> 115 上传目录）
  // 与 CineCircuit 网盘「整理 → 目录配置」一致：每行左保种目录、右上传目录，
  // 可添加 / 复制 / 上移 / 下移 / 删除；其余配置项仍用宿主 SchemaFields 渲染。
  // ------------------------------------------------------------------
  // 响应式样式：窄屏时名称/类型列可换行（仅影响宽度 < 620 的容器；这里用媒体查询兜底更宽的弹窗）
  if (typeof document !== "undefined" && !document.getElementById("seed-upload-after-seed-style")) {
    const st = document.createElement("style");
    st.id = "seed-upload-after-seed-style";
    st.textContent = [
      "@media (max-width: 760px){",
      ".seed-pair-head{flex-wrap:wrap}",
      ".seed-pair-head .seed-meta-name{flex:1 1 auto !important;min-width:0 !important}",
      ".seed-pair-head .seed-meta-type{flex:0 0 100% !important;min-width:0 !important}",
      ".seed-pair-head .seed-pair-actions{width:100%;justify-content:flex-end}",
      ".seed-pair-dirs{grid-template-columns:minmax(0, 1fr) !important;gap:8px !important}",
      ".seed-pair-dirs .seed-arrow-col{display:none !important}",
      ".seed-upload-config .seed-dir-card,.seed-upload-config .seed-cleanup-card{padding:12px !important;border-radius:12px !important}",
      ".seed-upload-config .seed-dir-head{flex-wrap:wrap}",
      ".seed-upload-config .seed-field-label{font-size:12px !important;margin-bottom:4px !important;white-space:normal !important;height:auto !important}",
      ".seed-cleanup-switch{height:auto !important}",
      "}",
      "@media (max-width: 420px){",
      ".seed-upload-config .seed-pair-head{row-gap:8px}",
      "}",
      ".seed-dir-collapse-btn:hover{border-color:rgb(var(--v-theme-primary))!important;color:rgb(var(--v-theme-primary))!important}",
    ].join("");
    document.head.appendChild(st);
  }

  function parsePairsText(text) {
    const result = [];
    const lines = String(text || "").replace(/，/g, ",").replace(/\r/g, "\n").split("\n");
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      let sep = "";
      for (const cand of ["=>", "->", "="]) {
        if (line.includes(cand)) { sep = cand; break; }
      }
      if (!sep) continue;
      const idx = line.indexOf(sep);
      const leftRaw = line.slice(0, idx).trim();
      const right = line.slice(idx + sep.length).trim().replace(/\\/g, "/");
      if (!right) continue;
      // 左边可能是 "名称 | 媒体类型 | /path" 或纯 "/path"
      const segs = leftRaw.split("|").map((x) => x.trim()).filter(Boolean);
      let name = "", mtype = "", left = "";
      const textSegs = [];
      for (const seg of segs) {
        if (seg.startsWith("/") || seg.includes(":/")) {
          left = seg.replace(/\\/g, "/");
          break;
        }
        textSegs.push(seg);
      }
      if (textSegs.length) {
        const first = textSegs[0];
        if (/^(movie|film|tv|series|show)$/i.test(first)) {
          mtype = /^(movie|film)$/i.test(first) ? "movie" : "tv";
          name = "";
        } else {
          name = first;
        }
        for (const seg of textSegs.slice(1)) {
          if (mtype) break;
          if (/^(movie|film|电影)$/i.test(seg)) mtype = "movie";
          else if (/^(tv|series|show|电视剧|动漫|番剧|anime)$/i.test(seg)) mtype = "tv";
        }
      }
      if (!left) left = leftRaw.replace(/\\/g, "/");
      if (left && right) result.push({ name: name, media_type: mtype, seed_dir: left, upload_dir: right });
    }
    return result;
  }

  function pairsToText(pairs) {
    return (pairs || []).filter((p) => p && (p.seed_dir || p.upload_dir)).map((p) => {
      const src = String(p.seed_dir || "").trim();
      const dst = String(p.upload_dir || "").trim();
      // 名称里不能出现解析分隔符（| 和 =>/->/=），避免破坏「名称 | 类型 | 源 => 目标」格式
      const name = String(p.name || "").replace(/\|/g, "/").replace(/=>|->|=/g, "-").trim();
      const mtype = String(p.media_type || "").trim();
      const prefix = [];
      if (name) prefix.push(name);
      if (mtype) prefix.push(mtype);
      return (prefix.length ? prefix.join(" | ") + " | " : "") + src + " => " + dst;
    }).join("\n");
  }


  // 与 CC 原生 icon-button 一致的圆形图标按钮（用 VIcon 渲染，避免 emoji 风格不统一）
  const vIcon = (name, size) => h("i", {
    class: "mdi " + name,
    style: { fontSize: (size || 18) + "px", lineHeight: 1, display: "inline-flex" },
  });

  // CC 风格本地目录选择器（复用 CC 的 /config/local-folders 接口）：
  // 面包屑 + 文件夹列表 + 底部「选择当前目录」，与截图一致。
  const LocalDirPicker = defineComponent({
    name: "SeedLocalDirPicker",
    props: {
      modelValue: { type: Boolean, default: false },
      title: { type: String, default: "选择本地目录" },
      initialPath: { type: String, default: "/" },
    },
    emits: ["update:modelValue", "select"],
    setup(props, { emit }) {
      const tokens = sdk.ui.tokens;
      const current = ref("");
      const parent = ref("");
      const folders = ref([]);
      const loading = ref(false);
      const error = ref("");
      let seq = 0;
      let lastSig = "";

      const normPath = (v) => {
        let text = String(v || "").trim().replace(/\\/g, "/");
        if (!text) return "/";
        if (!text.startsWith("/")) text = "/" + text;
        return text.replace(/\/+$/, "") || "/";
      };

      async function load(path) {
        const target = path || "/";
        const my = ++seq;
        loading.value = true;
        error.value = "";
        try {
          const res = await api("local-folders?path=" + encodeURIComponent(target), { method: "GET" });
          if (my !== seq) return;
          const data = (res && res.data) || res || {};
          current.value = normPath(data.current || target);
          parent.value = String(data.parent || "");
          const items = Array.isArray(data.folders) ? data.folders : [];
          folders.value = items.map((f) => ({
            name: String((f && (f.name || f.path)) || ""),
            path: normPath((f && f.path) || ""),
          })).filter((f) => f.path);
        } catch (err) {
          if (my !== seq) return;
          error.value = (err && err.message) || String(err || "目录读取失败");
          folders.value = [];
          current.value = normPath(target);
        } finally {
          if (my === seq) loading.value = false;
        }
      }

      // open state watcher via watch option below
      if (watch) {
        watch(() => props.modelValue, (open) => {
          if (open) load(props.initialPath || "/");
        }, { immediate: true });
      }

      const crumbs = () => {
        const parts = normPath(current.value || "/").split("/").filter(Boolean);
        const items = [{ name: "本地目录", path: "/" }];
        let acc = "";
        for (const name of parts) {
          acc += "/" + name;
          items.push({ name, path: acc || "/" });
        }
        return items;
      };

      const choose = (path) => {
        const picked = normPath(path || current.value || "/");
        emit("select", picked);
        emit("update:modelValue", false);
      };

      return () => {
        const close = () => emit("update:modelValue", false);
        const bc = crumbs();
        const list = [];
        const emptyState = (text, isError) => h("div", {
          style: {
            display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
            minHeight: "160px", textAlign: "center", fontSize: "13px",
            color: isError ? "rgb(var(--v-theme-error))" : tokens.mutedText,
            border: "1px dashed " + tokens.border, borderRadius: "10px",
            background: tokens.mutedSurface, padding: "0 12px",
          },
        }, text);
        if (loading.value) {
          list.push(emptyState("正在加载本地目录…", false));
        } else if (error.value) {
          list.push(emptyState(error.value, true));
        } else if (folders.value.length) {
          for (const f of folders.value) {
            // 与 CC 网盘「本地目录选择器」的 .folder-row 一致：底部细分隔线、左侧文件夹图标 + 名称、右侧选中图标
            list.push(h("article", {
              key: f.path,
              style: {
                display: "grid", gridTemplateColumns: "minmax(0, 1fr) 34px",
                alignItems: "center", gap: "8px",
                borderBottom: "1px solid " + tokens.border,
              },
            }, [
              h("button", {
                type: "button",
                style: {
                  display: "flex", alignItems: "center", gap: "9px", minWidth: 0, minHeight: "46px",
                  padding: "0 4px", background: "transparent", border: "none", cursor: "pointer",
                  color: tokens.text, fontSize: "13px", textAlign: "left",
                },
                title: f.name,
                onClick: () => load(f.path),
              }, [
                h("span", { style: { color: "rgb(var(--v-theme-primary))", display: "inline-flex", flexShrink: 0 } }, vIcon("mdi-folder-outline", 18)),
                h("span", { style: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, f.name),
              ]),
              h("button", {
                type: "button",
                title: "选择此目录",
                "aria-label": "选择此目录",
                style: {
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  width: "34px", height: "34px", borderRadius: "8px",
                  border: "none", background: "transparent",
                  color: "rgb(var(--v-theme-primary))", cursor: "pointer",
                },
                onClick: () => choose(f.path),
              }, [vIcon("mdi-check", 18)]),
            ]));
          }
        } else {
          list.push(emptyState("该目录下没有子目录", false));
        }

        return h(ui.Dialog, {
          "model-value": !!props.modelValue,
          "max-width": "720px",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            style: {
              display: "flex", flexDirection: "column", maxHeight: "78vh", overflow: "hidden",
              border: "1px solid " + tokens.border, borderRadius: "16px",
              background: tokens.surface, color: tokens.text, padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px",
                  padding: "14px 16px", borderBottom: "1px solid " + tokens.border,
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("div", { style: { fontSize: "11.5px", color: "rgb(var(--v-theme-primary))", fontWeight: 600, letterSpacing: "0.02em" } }, props.title || "选择本地目录"),
                  h("div", { style: { marginTop: "2px", fontSize: "15px", fontWeight: 600, color: tokens.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                    (crumbs().slice(-1)[0] || {}).name || "本地目录"),
                ]),
                h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
              ]),
              h("div", {
                style: { display: "flex", alignItems: "center", gap: "4px", flexWrap: "wrap", padding: "10px 16px", borderBottom: "1px solid " + tokens.border },
              }, [
                h(ui.Button, {
                  icon: "mdi-arrow-left", variant: "text", size: "small",
                  disabled: !parent.value || loading.value,
                  "aria-label": "返回上级目录",
                  onClick: () => { if (parent.value) load(parent.value); },
                }),
                ...bc.map((c, i) => {
                  const last = i === bc.length - 1;
                  return h("button", {
                    key: c.path,
                    type: "button",
                    style: {
                      border: "none", background: last ? "rgba(var(--v-theme-primary), 0.14)" : "transparent",
                      color: last ? "rgb(var(--v-theme-primary))" : tokens.mutedText,
                      borderRadius: "8px", padding: "4px 8px", fontSize: "12.5px", cursor: "pointer",
                      maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    },
                    title: c.path,
                    onClick: () => load(c.path),
                  }, c.name);
                }),
              ]),
              h("main", {
                style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "12px 16px" },
              }, list),
              h("footer", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px",
                  padding: "12px 16px", borderTop: "1px solid " + tokens.border,
                },
              }, [
                h("span", { style: { fontSize: "12.5px", color: tokens.mutedText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } },
                  current.value || "/"),
                h(ui.Button, {
                  color: "primary", variant: "flat", prependIcon: "mdi-check",
                  disabled: loading.value || !!error.value,
                  onClick: () => choose(current.value || "/"),
                }, { default: () => "选择当前目录" }),
              ]),
            ],
          })],
        });
      };
    },
  });

  const PairsConfigEditor = defineComponent({
    name: "SeedUploadConfigEditor",
    inheritAttrs: false,
    props: {
      modelValue: { type: Object, required: true },
      fields: { type: Array, default: () => [] },
      disabled: Boolean,
    },
    emits: ["update:modelValue"],
    setup(props, { emit, attrs }) {
      const tokens = sdk.ui.tokens;
      const SchemaFields = ui.SchemaFields;
      const mobile = useMobile(760);

      // 目录对编辑状态：一开始就用 modelValue.dir_pairs 解析成行（为空时保持为空，不注入硬编码示例行）
      const pairs = ref(parsePairsText(props.modelValue && props.modelValue.dir_pairs));
      const lastEmitted = ref(String((props.modelValue && props.modelValue.dir_pairs) || ""));
      // 重装/升级后配置可能被 CC 清空：若插件状态里有备份则可一键恢复
      const backupInfo = ref(null);
      const backupConfig = ref(null);
      const restoring = ref(false);
      const loadBackupInfo = async () => {
        try {
          const res = await api("page", { method: "GET" });
          const snap = (res && res.data) || {};
          const info = snap.config_backup || null;
          if (info && info.available) {
            backupInfo.value = info;
            backupConfig.value = info.config || null;
          } else {
            backupInfo.value = null;
            backupConfig.value = null;
          }
        } catch (err) {
          backupInfo.value = null;
          backupConfig.value = null;
        }
      };
      const doRestoreConfig = async () => {
        if (restoring.value) return;
        restoring.value = true;
        try {
          // 优先用 page 快照里的备份配置（GET page 在未启用插件时也可读，避免 POST 被“插件尚未启用”拦截）
          let restoredCfg = backupConfig.value;
          if (!restoredCfg) {
            // 兜底：插件已启用时调用恢复接口；未启用则提示刷新/启用
            const res = await api("restore_config", { method: "POST" });
            const data = (res && res.data) || {};
            if (data.restored && data.config) restoredCfg = data.config;
          }
          if (restoredCfg) {
            emit("update:modelValue", { ...props.modelValue, ...restoredCfg });
            notify("已填入备份配置", "已从插件状态备份恢复之前的配置，请点击「保存」生效。", "success");
          } else {
            notify("没有可恢复的配置", "插件状态里没有找到配置备份（或需要先启用插件）。", "warning");
          }
        } catch (err) {
          notify("恢复失败", (err && err.message) || String(err), "error");
        }
        restoring.value = false;
        await loadBackupInfo();
      };
      if (onMounted) onMounted(() => { loadBackupInfo(); });
      // 目录配置折叠（与 CC 网盘「整理 → 目录配置」一致：标题左侧有折叠按钮）
      // 打开配置页时默认折叠（用户要求），点箭头展开
      const dirCollapsed = ref(true);
      const picker = ref({ open: false, row: -1, key: "", title: "" });
      function openPicker(index, key, title) {
        const item = pairs.value[index] || {};
        picker.value = { open: true, row: index, key: key, title: title, initial: String(item[key] || "") };
      }
      function closePicker() {
        picker.value = { ...picker.value, open: false };
      }
      function onPickerSelect(path) {
        const row = picker.value.row;
        const key = picker.value.key;
        if (row >= 0 && key) updatePair(row, key, path);
        closePicker();
      }
      const syncFromModel = () => {
        const incoming = String((props.modelValue && props.modelValue.dir_pairs) || "");
        if (incoming !== lastEmitted.value) {
          lastEmitted.value = incoming;
          pairs.value = parsePairsText(incoming);
        }
      };

      function emitPairs(next) {
        pairs.value = next;
        const text = pairsToText(next);
        lastEmitted.value = text;
        emit("update:modelValue", { ...props.modelValue, dir_pairs: text });
      }
      function updatePair(index, key, value) {
        const next = pairs.value.map((p, i) => i === index ? { ...p, [key]: value } : p);
        emitPairs(next);
      }
      function addPair() {
        emitPairs([...pairs.value, { name: "", media_type: "", seed_dir: "", upload_dir: "" }]);
      }
      function copyPair(index) {
        const next = pairs.value.slice();
        next.splice(index + 1, 0, { ...pairs.value[index] });
        emitPairs(next);
      }
      function removePair(index) {
        emitPairs(pairs.value.filter((_, i) => i !== index));
      }
      function movePair(index, delta) {
        const target = index + delta;
        if (target < 0 || target >= pairs.value.length) return;
        const next = pairs.value.slice();
        const tmp = next[index]; next[index] = next[target]; next[target] = tmp;
        emitPairs(next);
      }

      function fieldByKey(key) {
        return (props.fields || []).filter((f) => f && f.key === key);
      }
      function updateField(next) {
        emit("update:modelValue", { ...props.modelValue, ...next });
      }
      function onSchemaUpdate(next) {
        // SchemaFields 处理其它字段时不要覆盖 dir_pairs（目录对由本组件维护）
        const merged = { ...next };
        if (merged.dir_pairs !== pairsToText(pairs.value)) merged.dir_pairs = pairsToText(pairs.value);
        emit("update:modelValue", merged);
      }

      const iconBtn = (icon, onClick, title, extra) => h(ui.Button, {
        icon: icon, size: "small", variant: "text", "aria-label": title, title: title,
        disabled: props.disabled,
        ...extra,
        onClick: onClick,
      });

      if (watch) { watch(() => props.modelValue && props.modelValue.dir_pairs, syncFromModel); }

        const sectionTitle = (title, desc, leading) => h("div", {
          style: { display: "flex", alignItems: "flex-start", gap: "10px", padding: "2px 2px 0", minWidth: 0 },
        }, [
          leading || null,
          h("div", {
            style: {
              width: "34px", height: "34px", borderRadius: "10px", flexShrink: 0,
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              background: "rgba(var(--v-theme-primary), 0.12)", color: "rgb(var(--v-theme-primary))",
            },
          }, "📁"),
          h("div", { style: { minWidth: 0 } }, [
            h("div", { style: { fontSize: "13px", fontWeight: 600, color: tokens.text } }, title),
            h("div", { style: { marginTop: "2px", fontSize: "11.5px", color: tokens.mutedText, lineHeight: 1.4 } }, desc),
          ]),
        ]);

      return () => {
        const cleanupCard = () => h("div", {
          class: "seed-cleanup-card",
          style: {
            border: "1px solid " + tokens.border,
            borderRadius: "14px",
            background: tokens.mutedSurface,
            padding: "14px",
            display: "grid",
            gap: "12px",
          },
        }, [
          sectionTitle("联动删除整理记录", "文件从本地保种目录移动到 115 上传目录完成后，自动删除该任务对应的本地硬链接整理记录（kind=local）。"),
          h("div", {
            style: { display: "flex", alignItems: "flex-end", gap: mobile.value ? "10px" : "12px", flexWrap: "wrap" },
          }, [
            h("div", { class: "seed-cleanup-switch", style: { display: "flex", alignItems: "center", height: "42px", flex: "0 0 auto" } }, [
              h("label", {
                class: "seed-switch-label",
                style: { display: "inline-flex", alignItems: "center", gap: "10px", cursor: props.disabled ? "default" : "pointer", userSelect: "none" },
              }, [
                h("button", {
                  type: "button",
                  role: "switch",
                  class: "seed-switch",
                  "aria-checked": (props.modelValue && props.modelValue.cleanup_history_enabled) ? "true" : "false",
                  "aria-label": "启用联动删除",
                  title: "启用联动删除",
                  disabled: props.disabled,
                  onClick: () => updateField({ cleanup_history_enabled: !(props.modelValue && props.modelValue.cleanup_history_enabled) }),
                  style: {
                    position: "relative", display: "inline-flex", alignItems: "center",
                    width: "40px", height: "22px", borderRadius: "11px", padding: "0 2px",
                    boxSizing: "border-box", border: "none", cursor: props.disabled ? "not-allowed" : "pointer",
                    background: (props.modelValue && props.modelValue.cleanup_history_enabled) ? "rgb(var(--v-theme-primary))" : "rgba(148, 163, 184, 0.35)",
                    transition: "background .15s ease", opacity: props.disabled ? 0.5 : 1,
                  },
                }, [
                  h("span", {
                    style: {
                      display: "block", width: "18px", height: "18px", borderRadius: "50%",
                      background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,.25)",
                      transform: (props.modelValue && props.modelValue.cleanup_history_enabled) ? "translateX(18px)" : "translateX(0px)",
                      transition: "transform .15s ease",
                    },
                  }),
                ]),
                h("span", { style: { fontSize: "13px", color: tokens.text } }, "启用联动删除"),
              ]),
            ]),
            h("div", { style: mobile.value ? { minWidth: "0", flex: "1 1 100%" } : { minWidth: "240px", flex: "1 1 260px" } }, [
              fieldLabel("删除范围（默认：删除历史记录和媒体库文件）"),
              boxed(h(ui.Select, {
                modelValue: (props.modelValue && props.modelValue.cleanup_delete_scope) || "history_media",
                items: [
                  { title: "仅删除历史记录", value: "history" },
                  { title: "删除历史记录和媒体库文件", value: "history_media" },
                  { title: "删除历史记录、源文件和媒体库文件", value: "history_source_media" },
                  { title: "删除历史记录、源文件、媒体库文件、STRM", value: "history_source_media_strm" },
                ],
                "onUpdate:modelValue": (v) => updateField({ cleanup_delete_scope: String(v || "history_media") }),
                disabled: props.disabled,
                variant: "plain",
                density: "compact",
                hideDetails: true,
                style: { flex: "1 1 auto", minWidth: 0 },
              })),
            ]),
          ]),
        ]);

        const fieldWrap = (key, extra) => {
          const f = fieldByKey(key);
          if (!f.length) return null;
          return h(SchemaFields, {
            modelValue: props.modelValue,
            disabled: props.disabled,
            pluginId: PLUGIN_ID,
            compact: true,
            fields: f,
            ...(extra || {}),
            "onUpdate:modelValue": onSchemaUpdate,
          });
        };

        // 统一字段标签样式：使用显式小标签 + 无浮动 label，避免不同控件高度/内边距不一致
        const fieldLabel = (text) => h("div", {
          class: "seed-field-label",
          style: {
            fontSize: "11px", fontWeight: 500, lineHeight: "16px",
            color: tokens.mutedText, marginBottom: "5px",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          },
        }, text);

        // 目录输入：既可手写路径，也可点击右侧按钮从 CC 目录选择器选择（兼容手写）
        const dirField = (opts) => h("div", { style: { minWidth: 0, flex: "1 1 0" } }, [
          fieldLabel(opts.label),
          h("div", {
            class: "seed-field-box",
            style: {
              display: "flex", alignItems: "center", gap: "4px",
              height: "42px", boxSizing: "border-box",
              border: "1px solid " + tokens.border, borderRadius: "10px",
              background: tokens.surface, padding: "0 4px 0 4px",
            },
          }, [
            h(ui.TextField, {
              placeholder: opts.placeholder,
              modelValue: opts.value || "",
              "onUpdate:modelValue": (v) => opts.onInput(String(v || "")),
              disabled: props.disabled,
              variant: "plain",
              density: "compact",
              hideDetails: true,
              style: { flex: "1 1 auto", minWidth: 0 },
              "prepend-inner-icon": opts.icon,
            }),
            h(ui.Button, {
              icon: "mdi-folder-search-outline",
              size: "x-small",
              variant: "text",
              color: "primary",
              title: "从目录选择器选择",
              "aria-label": "从目录选择器选择",
              disabled: props.disabled,
              onClick: opts.onPick,
              style: { width: "28px", height: "28px", minWidth: "28px", flexShrink: 0 },
            }),
          ]),
        ]);

        // 紧凑盒式输入：名称 / 媒体类型 共用同一外框语言（高度 42、圆角 10、边框、内边距一致）
        const boxed = (child, opts) => h("div", {
          class: "seed-field-box",
          style: {
            display: "flex", alignItems: "center",
            height: "42px", boxSizing: "border-box",
            border: "1px solid " + tokens.border, borderRadius: "10px",
            background: tokens.mutedSurface, padding: "0 6px",
            minWidth: 0,
            ...((opts && opts.style) || {}),
          },
        }, child);

        const rowCard = (item, index) => h("div", {
          key: index,
          style: {
            border: "1px solid " + tokens.border,
            borderRadius: "12px",
            background: tokens.surface,
            padding: mobile.value ? "10px" : "12px 14px",
            display: "grid",
            gap: mobile.value ? "10px" : "12px",
          },
        }, [
          // 第一行：序号 + 名称 + 媒体类型过滤 + 行操作按钮；用 flex 基线对齐，名称与下拉各占独立列
          h("div", {
            class: "seed-pair-head",
            style: { display: "flex", alignItems: "flex-end", gap: mobile.value ? "8px" : "10px", minWidth: 0, flexWrap: mobile.value ? "wrap" : "nowrap" },
          }, [
            h("span", {
              style: {
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: "28px", height: "42px", borderRadius: "8px", flexShrink: 0,
                background: tokens.mutedSurface, color: tokens.mutedText, fontSize: "12px", fontWeight: 600,
                boxSizing: "border-box",
              },
            }, String(index + 1)),
            h("div", { class: "seed-meta-name", style: { minWidth: mobile.value ? "0" : "140px", flex: "1 1 0" } }, [
              fieldLabel("名称"),
              boxed(h(ui.TextField, {
                modelValue: item.name || "",
                placeholder: "名称（如 电视剧 / 电影）",
                "onUpdate:modelValue": (v) => updatePair(index, "name", String(v || "")),
                disabled: props.disabled,
                variant: "plain",
                density: "compact",
                hideDetails: true,
                style: { flex: "1 1 auto", minWidth: 0, fontSize: "13px" },
              })),
            ]),
            h("div", { class: "seed-meta-type", style: mobile.value ? { minWidth: "0", flex: "0 0 100%" } : { minWidth: "140px", flex: "0 1 160px" } }, [
              fieldLabel("媒体类型过滤"),
              boxed(h(ui.Select, {
                modelValue: item.media_type || "",
                items: [
                  { title: "全部类型", value: "" },
                  { title: "电影", value: "movie" },
                  { title: "电视剧", value: "tv" },
                ],
                "onUpdate:modelValue": (v) => updatePair(index, "media_type", String(v || "")),
                disabled: props.disabled,
                variant: "plain",
                density: "compact",
                hideDetails: true,
                style: { flex: "1 1 auto", minWidth: 0 },
              })),
            ]),
            h("div", {
              class: "seed-pair-actions",
              style: { display: "flex", alignItems: "center", gap: "0px", flexShrink: 0, height: "42px", marginLeft: mobile.value ? "auto" : undefined },
            }, [
              iconBtn("mdi-content-copy", () => copyPair(index), "复制此行"),
              iconBtn("mdi-arrow-up", () => movePair(index, -1), "上移", { disabled: props.disabled || index === 0 }),
              iconBtn("mdi-arrow-down", () => movePair(index, 1), "下移", { disabled: props.disabled || index === pairs.value.length - 1 }),
              iconBtn("mdi-close", () => removePair(index), "删除此行", { color: "error" }),
            ]),
          ]),
          // 第二行：保种目录 → 上传目录，等高输入框 + 居中箭头
          h("div", {
            class: "seed-pair-dirs",
            style: {
              display: "grid",
              gap: mobile.value ? "6px" : "10px",
              gridTemplateColumns: mobile.value ? "minmax(0, 1fr)" : "minmax(0, 1fr) auto minmax(0, 1fr)",
              alignItems: "center",
            },
          }, [
            dirField({
              label: "本地保种目录",
              placeholder: "/media1/downloads/seed",
              value: item.seed_dir || "",
              icon: "mdi-folder-outline",
              onInput: (v) => updatePair(index, "seed_dir", String(v || "")),
              onPick: () => openPicker(index, "seed_dir", "本地保种目录"),
            }),
            mobile.value ? h("span", {
              class: "seed-arrow-mobile",
              style: {
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                color: tokens.mutedText, height: "18px", margin: "-2px 0",
              },
            }, vIcon("mdi-arrow-down", 18)) : null,
            mobile.value ? null : h("span", {
              class: "seed-arrow-col",
              style: {
                color: tokens.mutedText, lineHeight: "16px",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: "22px", height: "42px", paddingTop: "21px", boxSizing: "content-box", flexShrink: 0,
              },
            }, vIcon("mdi-arrow-right", 18)),
            dirField({
              label: "115 上传目录",
              placeholder: "/media1/downloads/115",
              value: item.upload_dir || "",
              icon: "mdi-cloud-upload-outline",
              onInput: (v) => updatePair(index, "upload_dir", String(v || "")),
              onPick: () => openPicker(index, "upload_dir", "115 上传目录"),
            }),
          ]),
        ]);

        const cfgEmpty = !String((props.modelValue && props.modelValue.dir_pairs) || "").trim()
          && !((props.modelValue && props.modelValue.downloaders) || []).length
          && !(props.modelValue && props.modelValue.enabled);
        const backupBanner = (cfgEmpty && backupInfo.value)
          ? h("div", {
              style: {
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap",
                padding: "10px 12px", borderRadius: "12px",
                border: "1px solid rgba(var(--v-theme-warning), 0.45)", background: "rgba(var(--v-theme-warning), 0.12)",
                fontSize: "12px", color: tokens.text,
              },
            }, [
              h("span", null, "检测到配置被清空（可能是重装/升级插件导致），插件状态里有配置备份（" + (backupInfo.value.saved_at || "-") + "），可一键恢复。"),
              h(ui.Button, {
                size: "small", variant: "flat", color: "warning",
                loading: restoring.value, disabled: props.disabled || restoring.value,
                onClick: doRestoreConfig,
              }, { default: () => "恢复上次配置" }),
            ])
          : null;

        return h("div", {
          class: "seed-upload-config",
          style: { display: "grid", gap: "14px", minWidth: 0 },
        }, [
          backupBanner,
          // 目录配置区块（与 CC 网盘「整理 → 目录配置」一致的卡片行，标题左侧可折叠/展开）
          h("div", {
            class: "seed-dir-card",
            style: {
              border: "1px solid " + tokens.border,
              borderRadius: "14px",
              background: tokens.mutedSurface,
              padding: "14px",
              display: "grid",
              gap: dirCollapsed.value ? "0px" : "12px",
            },
          }, [
            h("div", {
              class: "seed-dir-head",
              style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" },
            }, [
              sectionTitle(
                "目录配置",
                "每行左侧是本地保种目录，右侧是对应的 115 上传目录（CC 115 网盘「上传整理」监控的本地目录）。多行可共用同一保种目录：优先选媒体类型与任务一致的行，其次选未限制类型的行，再取目录最具体的行。",
                h(ui.Button, {
                  icon: dirCollapsed.value ? "mdi-chevron-down" : "mdi-chevron-up",
                  size: "small",
                  variant: "text",
                  class: "seed-dir-collapse-btn",
                  title: dirCollapsed.value ? "展开目录配置" : "折叠目录配置",
                  "aria-label": dirCollapsed.value ? "展开目录配置" : "折叠目录配置",
                  "aria-expanded": dirCollapsed.value ? "false" : "true",
                  style: { width: "34px", height: "34px", minWidth: "34px", padding: 0, color: tokens.mutedText },
                  onClick: () => { dirCollapsed.value = !dirCollapsed.value; },
                }),
              ),
              dirCollapsed.value
                ? null
                : h(ui.Button, {
                  size: "small",
                  variant: "tonal",
                  color: "primary",
                  prependIcon: "mdi-plus",
                  disabled: props.disabled,
                  onClick: addPair,
                }, { default: () => "添加目录" }),
            ]),
            dirCollapsed.value
              ? null
              : (pairs.value.length
                ? pairs.value.map((item, index) => rowCard(item, index))
                : h("div", {
                    style: { padding: "16px", textAlign: "center", fontSize: "12px", color: tokens.mutedText },
                  }, "还没有目录对应，点击「添加目录」新增一行。")),
          ]),

          cleanupCard(),

          // 常规设置字段（除目录对之外）
          ...(function () {
            const others = (props.fields || []).filter(
              (f) => f && f.key !== "dir_pairs" && f.key !== "cleanup_history_enabled" && f.key !== "cleanup_delete_scope"
            );
            // 把 enabled / notification_enabled / downloaders 等放前面，其余放后面，由 fields 顺序决定
            if (!others.length) return [];
            return [h(SchemaFields, {
              modelValue: props.modelValue,
              disabled: props.disabled,
              pluginId: PLUGIN_ID,
              fields: others,
              "onUpdate:modelValue": onSchemaUpdate,
            })];
          })(),

          h(LocalDirPicker, {
            modelValue: !!picker.value.open,
            title: picker.value.title || "选择本地目录",
            initialPath: picker.value.initial || "/",
            "onUpdate:modelValue": (v) => { if (!v) closePicker(); },
            onSelect: onPickerSelect,
          }),
        ]);
      };
    },
  });

  if (sdk.registerEditor) {
    sdk.registerEditor({
      domain: "plugin",
      key: PLUGIN_ID,
      component: PairsConfigEditor,
    });
  }

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "seed-upload-after-seed-overview",
    order: 40,
    component: SeedUploadPanel,
  });
}
