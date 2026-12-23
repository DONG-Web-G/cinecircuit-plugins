// CineCircuit frontend extension for the qB upload cleanup plugin.
// 数据统计页（单屏）：顶部状态 + 4 指标条 + 操作条；左侧监听范围/扫描结果，右侧清理记录列表（内部滚动）。
export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, onUnmounted, resolveComponent, watch } = sdk.vue;
  const tokens = sdk.ui.tokens;
  const ui = sdk.ui.components;
  const PLUGIN_ID = "qb-upload-cleanup";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

  const CSS = `.qbc-root{display:flex;flex-direction:column;gap:10px;min-height:0;height:100%;flex:1 1 auto;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.qbc-root *,.qbc-root *::before,.qbc-root *::after{box-sizing:border-box}
.qbc-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.qbc-grow{flex:1 1 auto;min-height:0}
.qbc-head{display:flex;align-items:center;gap:8px;padding:9px 12px 0;flex:0 0 auto}
.qbc-head__icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.qbc-head__title{font-size:13px;font-weight:700;white-space:nowrap}
.qbc-body{padding:8px 12px 10px;min-height:0}
.qbc-spacer{flex:1 1 auto;min-width:0}
.qbc-top{position:relative;flex:0 0 auto;padding:10px 14px;border-radius:12px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.qbc-top__row{display:flex;align-items:center;gap:10px;min-width:0}
.qbc-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.qbc-who{min-width:0;flex:1 1 auto}
.qbc-who__name{font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.6);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.qbc-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;font-weight:600;white-space:nowrap;max-width:100%}
.qbc-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.qbc-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.qbc-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.qbc-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.qbc-chip--info{background:rgba(var(--v-theme-info),.13);color:rgb(var(--v-theme-info))}
.qbc-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.62)}
.qbc-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.62)}
.qbc-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
.qbc-fact{min-width:0;padding:6px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.10);display:flex;flex-direction:column;gap:1px}
.qbc-fact__label{display:flex;align-items:center;gap:4px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-fact__value{font-size:16px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-bar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:9px}
.qbc-bar__meta{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:11px;color:rgba(var(--v-theme-on-surface),.42)}
.qbc-bar__meta b{font-weight:600;color:rgba(var(--v-theme-on-surface),.62)}
.qbc-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,.72fr) minmax(0,1.28fr);gap:10px;align-items:stretch}
.qbc-grid>*{min-width:0;min-height:0}
.qbc-col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.qbc-col>.qbc-card{flex:0 1 auto;min-height:0}
.qbc-col>.qbc-card:not(.qbc-records){flex:1 1 auto}
.qbc-col>.qbc-card:not(.qbc-records) .qbc-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}
.qbc-kv{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.qbc-col>.qbc-card:not(.qbc-records) .qbc-kv{flex:1 1 auto;grid-auto-rows:1fr}
.qbc-kv__item{min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);display:flex;flex-direction:column;justify-content:center;gap:1px}
.qbc-kv__label{font-size:10px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-kv__value{font-size:12px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}
.qbc-kv__sub{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-records .qbc-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:8px 0 0}
.qbc-scrollshell{position:relative;min-width:0;max-width:100%}
.qbc-records .qbc-scrollshell{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden}
.qbc-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;border-top:1px solid rgba(var(--v-theme-on-surface),.10)}
.qbc-scrollshell>.qbc-scroll{padding-right:12px}
.qbc-thumbtrack{position:absolute;top:2px;right:2px;bottom:2px;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:3;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.qbc-scrollshell--active .qbc-thumbtrack{opacity:1;visibility:visible;transition:opacity .12s ease}
.qbc-thumb{position:absolute;left:0;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.42);pointer-events:auto;cursor:grab;min-height:16px}
.qbc-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.qbc-scroll::-webkit-scrollbar,.qbc-cand-list::-webkit-scrollbar{width:0;height:0;display:none}
.qbc-table{width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed}
.qbc-table th:nth-child(1),.qbc-table td:nth-child(1){width:76px}
.qbc-table th:nth-child(2),.qbc-table td:nth-child(2){width:44%}
.qbc-table th:nth-child(3),.qbc-table td:nth-child(3){width:72px}
.qbc-table th{text-align:left;font-weight:600;font-size:11px;color:rgba(var(--v-theme-on-surface),.62);padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.10);white-space:nowrap;position:sticky;top:0;z-index:1;background:rgb(var(--v-theme-surface))}
.qbc-table td{padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);vertical-align:middle;min-width:0}
.qbc-table tbody tr:hover{background:rgba(var(--v-theme-on-surface),.035)}
.qbc-table tbody tr:last-child td{border-bottom:0}
.qbc-table__time{white-space:nowrap;color:rgba(var(--v-theme-on-surface),.62);font-size:11px}
.qbc-table__name{color:rgb(var(--v-theme-on-surface));line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-table__meta{display:block;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.42);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-table__msg{color:rgba(var(--v-theme-on-surface),.62);line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbc-empty{padding:20px 12px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px}
.qbc-loading{padding:38px 16px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:13px}
.qbc-alert{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;line-height:1.45}
.qbc-alert--info{background:rgba(var(--v-theme-info),.11);color:rgb(var(--v-theme-info))}
.qbc-alert--error{background:rgba(var(--v-theme-error),.11);color:rgb(var(--v-theme-error))}
.qbc-alert--warning{background:rgba(var(--v-theme-warning),.12);color:rgb(var(--v-theme-warning))}
.qbc-alert__list{display:flex;flex-direction:column;gap:5px;flex:0 0 auto}
.qbc-cand{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);min-width:0}
.qbc-cand>div{min-width:0;flex:1 1 auto;overflow:hidden}
.qbc-cand__name{font-size:12px;color:rgb(var(--v-theme-on-surface));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.qbc-cand__sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.qbc-cand-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;max-height:150px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding-right:12px}
@media (max-width:860px){
.qbc-root{height:auto!important;flex:0 0 auto}
.qbc-grid{grid-template-columns:minmax(0,1fr);flex:0 0 auto}
.qbc-col>.qbc-card:not(.qbc-records){flex:0 0 auto}
.qbc-grow{flex:0 0 auto}
.qbc-scroll{max-height:330px}
}
@media (max-width:640px){
.qbc-root{gap:8px}
.qbc-top{padding:9px 11px}
.qbc-who__name{font-size:14px}
.qbc-ico{width:34px;height:34px}
.qbc-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.qbc-fact{padding:5px 8px}
.qbc-fact__value{font-size:14px}
.qbc-table th,.qbc-table td{padding:5px 8px}
.qbc-table th:nth-child(2),.qbc-table td:nth-child(2){width:72px}
.qbc-table th:nth-child(3),.qbc-table td:nth-child(3){width:auto}
}`;

  function injectCss() {
    if (typeof document === "undefined") return;
    let el = document.getElementById("qbc-style");
    if (!el) { el = document.createElement("style"); el.id = "qbc-style"; document.head.appendChild(el); }
    el.textContent = CSS;
  }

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

  function fmtTime(text) {
    const s = String(text || "");
    if (!s) return "—";
    return s.length >= 16 ? s.slice(5, 16) : s;
  }

  function triggerLabel(t) {
    return { event: "事件触发", manual: "手动执行", scheduled: "定时执行", system: "系统" }[String(t || "")] || String(t || "—");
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
      injectCss();
      const VIcon = resolveComponent("VIcon");
      const mobile = useMobile(640);
      const state = useSnapshot(15000);
      const scanning = ref(false);
      const cleaning = ref(false);
      const scanResult = ref(null);
      const confirmClean = ref(false);
      const confirmClear = ref(false);
      const clearing = ref(false);
      const actionError = ref("");

      const recordScroll = ref(null);
      const recordThumb = ref(0);
      const recordThumbH = ref(100);
      const candScroll = ref(null);
      const candThumb = ref(0);
      const candThumbH = ref(100);

      function updateThumb(el, topRef, hRef) {
        if (!el) return;
        const visible = el.clientHeight;
        const total = el.scrollHeight;
        if (total <= visible + 1) { topRef.value = 0; hRef.value = 0; return; }
        const ratio = visible / total;
        hRef.value = Math.max(18, Math.min(100, ratio * 100));
        const maxScroll = total - visible;
        const pct = maxScroll > 0 ? el.scrollTop / maxScroll : 0;
        topRef.value = pct * (100 - hRef.value);
      }
      function scrollEl(ev, fallbackRef) {
        const t = ev && (ev.currentTarget || ev.target);
        return (t && typeof t.scrollTop === "number") ? t : (fallbackRef && fallbackRef.value) || null;
      }
      const thumbTimers = new WeakMap();
      const activeThumbTimers = new Set();
      function showThumb(el) {
        const shell = el && typeof el.closest === "function" ? el.closest(".qbc-scrollshell") : null;
        if (!shell || !shell.classList) return;
        shell.classList.add("qbc-scrollshell--active");
        const prev = thumbTimers.get(shell);
        if (prev) { clearTimeout(prev); activeThumbTimers.delete(prev); }
        const timer = setTimeout(() => {
          shell.classList.remove("qbc-scrollshell--active");
          thumbTimers.delete(shell);
          activeThumbTimers.delete(timer);
        }, 900);
        thumbTimers.set(shell, timer);
        activeThumbTimers.add(timer);
      }
      function onRecordScroll(ev) {
        const el = scrollEl(ev, recordScroll);
        updateThumb(el, recordThumb, recordThumbH);
        showThumb(el);
      }
      function onCandScroll(ev) {
        const el = scrollEl(ev, candScroll);
        updateThumb(el, candThumb, candThumbH);
        showThumb(el);
      }
      function thumbDrag(ev, elRef, topRef, hRef) {
        const el = elRef && elRef.value;
        const track = ev && ev.currentTarget && ev.currentTarget.parentElement;
        if (!el || !track) return;
        ev.preventDefault();
        showThumb(el);
        const rect = track.getBoundingClientRect();
        if (!rect.height) return;
        const startY = (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY) || 0;
        const startTop = topRef.value || 0;
        const move = (e2) => {
          const y = (e2.touches && e2.touches[0] ? e2.touches[0].clientY : e2.clientY) || 0;
          const deltaPct = ((y - startY) / rect.height) * 100;
          const maxTop = Math.max(0, 100 - (hRef.value || 10));
          const next = Math.max(0, Math.min(maxTop, startTop + deltaPct));
          const maxScroll = el.scrollHeight - el.clientHeight;
          el.scrollTop = maxScroll > 0 ? (next / maxTop) * maxScroll : 0;
          updateThumb(el, topRef, hRef);
          showThumb(el);
        };
        const end = () => {
          showThumb(el);
          if (typeof window !== "undefined") {
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", end);
            window.removeEventListener("touchmove", move);
            window.removeEventListener("touchend", end);
          }
        };
        if (typeof window !== "undefined") {
          window.addEventListener("mousemove", move);
          window.addEventListener("mouseup", end);
          window.addEventListener("touchmove", move, { passive: false });
          window.addEventListener("touchend", end);
        }
      }
      function scrollThumbStyle(topRef, hRef) {
        return { top: topRef.value + "%", height: hRef.value + "%", display: hRef.value > 0 ? null : "none" };
      }
      function refreshThumbs() {
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => {
            updateThumb(recordScroll.value, recordThumb, recordThumbH);
            updateThumb(candScroll.value, candThumb, candThumbH);
          });
        }
      }

      onMounted(() => {
        state.start();
        refreshThumbs();
        if (typeof window !== "undefined") window.addEventListener("resize", refreshThumbs);
      });
      onUnmounted(() => {
        state.stop();
        activeThumbTimers.forEach((t) => clearTimeout(t));
        activeThumbTimers.clear();
        if (typeof window !== "undefined") window.removeEventListener("resize", refreshThumbs);
      });
      if (watch) {
        try {
          watch(() => (state.snapshot.value ? (state.snapshot.value.history || []).length : 0) + ":" + (scanResult.value ? (scanResult.value.candidates || []).length : 0), () => refreshThumbs(), { flush: "post" });
        } catch (e) {}
      }

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 15, style: style || null });
      }

      function chip(text, color) {
        return h("span", { class: "qbc-chip qbc-chip--" + (color || "default") }, text);
      }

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

      function fact(iconName, label, value, hint, color) {
        return h("div", { class: "qbc-fact", title: hint || null }, [
          h("div", { class: "qbc-fact__label" }, [
            icon(iconName, 12, { color: color || "rgb(var(--v-theme-primary))" }),
            h("span", null, label),
          ]),
          h("div", { class: "qbc-fact__value" }, value),
          hint ? h("div", { class: "qbc-fact__hint" }, hint) : null,
        ]);
      }

      function kv(label, value, sub) {
        return h("div", { class: "qbc-kv__item", title: sub || null }, [
          h("div", { class: "qbc-kv__label" }, label),
          h("div", { class: "qbc-kv__value" }, value),
          sub ? h("div", { class: "qbc-kv__sub" }, sub) : null,
        ]);
      }

      function renderTop(snap) {
        const stats = snap.stats || {};
        const lastRun = snap.last_run || {};
        const dl = (snap.downloader_names || []).join("、") || "未选择";
        const busyNow = scanning.value || cleaning.value;
        const candidates = (scanResult.value && scanResult.value.candidates) || [];
        const statusChips = [
          chip(snap.enabled ? "运行中" : "未启用", snap.enabled ? "success" : "warning"),
          chip(snap.dry_run ? "仅预演" : "实时清理", snap.dry_run ? "info" : "primary"),
          chip(snap.notification_enabled ? "通知已开" : "通知已关", snap.notification_enabled ? "success" : "default"),
        ].filter(Boolean);
        return h("div", { class: "qbc-top" }, [
          h("div", { class: "qbc-top__row" }, [
            h("div", { class: "qbc-ico" }, [icon("mdi-delete-sweep-outline", 20)]),
            h("div", { class: "qbc-who" }, [
              h("div", { class: "qbc-who__name" }, "qB 上传联动清理"),
              h("div", { class: "qbc-who__sub" }, "上传到 115 并删源后，自动移除 qB 残留任务 · 下载器 " + dl + " · 最近运行 " + fmtTime(lastRun.time)),
              h("div", { class: "qbc-chips" }, statusChips),
            ]),
            h("span", { class: "qbc-chip qbc-chip--outline", style: { flexShrink: "0" } }, "服务时间 " + fmtTime(snap.server_time)),
          ]),
          h("div", { class: "qbc-strip" }, [
            fact("mdi-check-circle-outline", "累计清理", String(stats.removed || 0), "共处理 " + Number(stats.total || 0) + " 次", "rgb(var(--v-theme-success))"),
            fact("mdi-calendar-today", "今日清理", String(stats.day_count || 0), "最近运行 " + fmtTime(lastRun.time), "rgb(var(--v-theme-primary))"),
            fact("mdi-alert-circle-outline", "失败次数", String(stats.failed || 0), Number(stats.failed || 0) ? "请查看记录" : "无失败", Number(stats.failed || 0) ? "rgb(var(--v-theme-error))" : "rgb(var(--v-theme-warning))"),
            fact("mdi-pulse", "监听事件", String(stats.events || 0), "实时监听上传事件", "rgb(var(--v-theme-info))"),
          ]),
          h("div", { class: "qbc-bar" }, [
            h(ui.Button, {
              size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-radar",
              loading: scanning.value, disabled: cleaning.value, onClick: doScan,
            }, () => (scanning.value ? "扫描中…" : "扫描残留任务")),
            h(ui.Button, {
              size: "small", variant: "tonal", color: confirmClean.value ? "error" : (candidates.length && !busyNow ? "warning" : "default"), prependIcon: "mdi-broom",
              loading: cleaning.value, disabled: !candidates.length || busyNow,
              onClick: doCleanup,
            }, () => {
              if (cleaning.value) return "清理中…";
              if (!confirmClean.value) return candidates.length ? "立即清理 " + candidates.length + " 个" : "立即清理";
              return "再次点击确认清理 " + candidates.length + " 个";
            }),
            h("div", { class: "qbc-bar__meta" }, [
              h("span", null, "标签 ", h("b", null, (snap.required_tags || []).join("、") || "不限制")),
              h("span", null, "上次 " + triggerLabel(lastRun.trigger) + " " + fmtTime(lastRun.time)),
            ]),
          ]),
        ]);
      }

      function renderAlerts() {
        const items = [];
        if (actionError.value) items.push(h("div", { class: "qbc-alert qbc-alert--error" }, [icon("mdi-alert-circle-outline"), h("span", null, actionError.value)]));
        if (state.error.value) items.push(h("div", { class: "qbc-alert qbc-alert--error" }, [icon("mdi-alert-circle-outline"), h("span", null, "状态加载失败：" + state.error.value)]));
        return items.length ? h("div", { class: "qbc-alert__list" }, items) : null;
      }

      function renderConfig(snap) {
        const lastRun = snap.last_run || {};
        const roots = (snap.scan_roots || []);
        return h("div", { class: "qbc-card" }, [
          h("div", { class: "qbc-head" }, [
            h("span", { class: "qbc-head__icon" }, [icon("mdi-tune-variant", 14)]),
            h("span", { class: "qbc-head__title" }, "监听范围"),
          ]),
          h("div", { class: "qbc-body" }, [
            h("div", { class: "qbc-kv" }, [
              kv("下载器", (snap.downloader_names || []).join("、") || "未选择", "完成事件来源"),
              kv("必需标签", (snap.required_tags || []).join("、") || "不限制", "命中标签才处理"),
              kv("排除标签", (snap.exclude_tags || []).join("、") || "无", "命中则不处理"),
              kv("扫描范围", roots.length ? roots.join("  ·  ") : "不限制", "本地源目录检查"),
              kv("运行模式", snap.dry_run ? "仅预演" : "实时清理", "dry_run=" + String(!!snap.dry_run)),
              kv("最近运行", fmtTime(lastRun.time) || "—", "扫描 " + Number(lastRun.scanned || 0) + " · 候选 " + Number(lastRun.candidates || 0) + " · 移除 " + Number(lastRun.removed || 0) + " · 失败 " + Number(lastRun.failed || 0)),
            ]),
          ]),
        ]);
      }

      function renderScan(snap) {
        const candidates = (scanResult.value && scanResult.value.candidates) || [];
        if (!scanResult.value) return null;
        const scanned = Number(scanResult.value.scanned || 0);
        return h("div", { class: "qbc-card" }, [
          h("div", { class: "qbc-head" }, [
            h("span", { class: "qbc-head__icon" }, [icon("mdi-radar", 14)]),
            h("span", { class: "qbc-head__title" }, "扫描结果"),
            h("div", { class: "qbc-spacer" }),
            h("span", { class: "qbc-chip qbc-chip--" + (candidates.length ? "warning" : "success") }, "发现 " + candidates.length + " 个可清理"),
          ]),
          h("div", { class: "qbc-body" }, [
            h("div", { style: { fontSize: "11px", color: "rgba(var(--v-theme-on-surface),.62)", marginBottom: "6px" } },
              "共扫描 " + scanned + " 个任务" + (candidates.length ? "，以下任务本地文件已全部丢失：" : "，本地文件均正常")),
            candidates.length
              ? h("div", { class: "qbc-scrollshell" }, [
                  h("div", {
                    class: "qbc-cand-list", ref: candScroll, tabIndex: 0,
                    onScroll: onCandScroll, onWheel: onCandScroll,
                  }, candidates.slice(0, 50).map((item, index) => h("div", {
                    key: String(item.hash || index), class: "qbc-cand",
                  }, [
                    h("div", { style: { minWidth: 0 } }, [
                      h("div", { class: "qbc-cand__name" }, String(item.name || item.hash || "-")),
                      h("div", { class: "qbc-cand__sub" }, String(item.downloader_name || "") + " · " + String(item.save_path || "") + " · " + formatSize(item.size)),
                    ]),
                    chip("缺失 " + Number(item.files_missing || 0) + "/" + Number(item.files_total || 0), "warning"),
                  ]))),
                  h("div", { class: "qbc-thumbtrack" }, [
                    h("div", {
                      class: "qbc-thumb", style: scrollThumbStyle(candThumb, candThumbH),
                      onMousedown: (ev) => thumbDrag(ev, candScroll, candThumb, candThumbH),
                      onTouchstart: (ev) => thumbDrag(ev, candScroll, candThumb, candThumbH),
                    }),
                  ]),
                ])
              : null,
          ]),
        ]);
      }

      function renderRecords(snap) {
        const history = (snap.history || []).slice(0, 50);
        const isMobile = mobile.value;
        return h("div", { class: "qbc-card qbc-grow qbc-records" }, [
          h("div", { class: "qbc-head" }, [
            h("span", { class: "qbc-head__icon" }, [icon("mdi-history", 14)]),
            h("span", { class: "qbc-head__title" }, "清理记录"),
            h("div", { class: "qbc-spacer" }),
            h("span", { class: "qbc-chip qbc-chip--outline" }, "显示 " + history.length + " / 最多 " + (snap.history_limit || 50)),
            h(ui.Button, {
              size: "x-small", variant: "text", color: confirmClear.value ? "error" : "default",
              loading: clearing.value, disabled: !history.length || clearing.value || scanning.value || cleaning.value,
              onClick: doClearHistory, style: { textTransform: "none" },
            }, () => (clearing.value ? "清除中…" : (confirmClear.value ? "确认清除？" : "清除记录"))),
          ]),
          h("div", { class: "qbc-body" }, [
            history.length
              ? h("div", { class: "qbc-scrollshell" }, [
                  h("div", {
                    class: "qbc-scroll", ref: recordScroll, tabIndex: 0,
                    onScroll: onRecordScroll, onWheel: onRecordScroll,
                  }, [
                    h("table", { class: "qbc-table" }, [
                      h("thead", null, [h("tr", null, [
                        h("th", null, "时间"),
                        isMobile ? null : h("th", null, "任务"),
                        h("th", null, "状态"),
                        isMobile ? null : h("th", null, "说明"),
                      ])]),
                      h("tbody", null, history.map((item, index) => h("tr", { key: String(index) }, [
                        h("td", { class: "qbc-table__time" }, fmtTime(item.time)),
                        isMobile ? null : h("td", null, [
                          h("div", { class: "qbc-table__name", title: String(item.torrent || "-") }, String(item.torrent || "-")),
                          h("div", { class: "qbc-table__meta", title: String(item.downloader_name || "-") + " · " + String(item.save_path || "") + " · " + formatSize(item.size) }, String(item.downloader_name || "-") + " · " + String(item.save_path || "") + " · " + formatSize(item.size)),
                        ]),
                        h("td", null, [h(ui.Chip, { size: "x-small", variant: "tonal", color: statusColor(item) }, () => statusLabel(item))]),
                        isMobile ? null : h("td", { class: "qbc-table__msg", title: String(item.detail || "") }, String(item.detail || "—")),
                      ]))),
                    ]),
                  ]),
                  h("div", { class: "qbc-thumbtrack" }, [
                    h("div", {
                      class: "qbc-thumb", style: scrollThumbStyle(recordThumb, recordThumbH),
                      onMousedown: (ev) => thumbDrag(ev, recordScroll, recordThumb, recordThumbH),
                      onTouchstart: (ev) => thumbDrag(ev, recordScroll, recordThumb, recordThumbH),
                    }),
                  ]),
                ])
              : h("div", { class: "qbc-empty" }, [icon("mdi-clipboard-text-clock-outline", 26), h("span", null, "暂无清理记录")]),
          ]),
        ]);
      }

      return () => {
        const snap = state.snapshot.value;
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const isMobile = mobile.value;
        const body = [];
        if (!snap) {
          body.push(h("div", { class: "qbc-card qbc-loading" }, state.error.value ? "状态加载失败：" + state.error.value : "正在加载清理概览…"));
        } else {
          body.push(renderTop(snap));
          body.push(renderAlerts());
          body.push(h("div", { class: "qbc-grid" }, [
            h("div", { class: "qbc-col" }, [renderConfig(snap), renderScan(snap)]),
            h("div", { class: "qbc-col" }, [renderRecords(snap)]),
          ]));
        }
        return h(ui.Dialog, {
          "model-value": true,
          "max-width": isMobile ? "100%" : 1120,
          width: isMobile ? "calc(100vw - 16px)" : "calc(100vw - 32px)",
          "onUpdate:modelValue": (open) => { if (!open) close(); },
        }, {
          default: () => [h(ui.Card, {
            style: {
              display: "flex", flexDirection: "column",
              height: isMobile ? "calc(100dvh - 24px)" : "min(92dvh, 780px)",
              maxHeight: isMobile ? "calc(100dvh - 24px)" : "92dvh",
              overflow: "hidden",
              border: "1px solid " + tokens.border, borderRadius: isMobile ? "14px" : "16px",
              background: tokens.surface, color: tokens.text, padding: 0,
            },
          }, {
            default: () => [
              h("header", {
                style: {
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  gap: "12px", minHeight: "50px", padding: isMobile ? "10px 12px" : "10px 16px",
                  borderBottom: "1px solid " + tokens.border, boxSizing: "border-box", flex: "0 0 auto",
                },
              }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "qB 上传联动清理 · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "11px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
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
                style: { flex: "1 1 auto", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px 10px 12px" : "12px", display: "flex", flexDirection: "column" },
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
