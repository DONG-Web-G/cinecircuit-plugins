// CineCircuit frontend extension for the seed-upload-after-seed plugin.
// === CineCircuit unified dashboard widget runtime ===
const __DW_CSS = `
.seu-dw,.seu-dw *{box-sizing:border-box}
.seu-dw{width:100%;min-width:0;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums;container-type:inline-size}
.seu-dw-card{position:relative;border-radius:14px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.10),rgba(var(--v-theme-primary),0) 52%),rgb(var(--v-theme-surface));overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.03)}
.seu-dw-head{display:flex;align-items:center;gap:8px;padding:10px 12px 9px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.07);min-width:0}
.seu-dw-ico{width:28px;height:28px;border-radius:9px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.07));color:rgb(var(--v-theme-primary))}
.seu-dw-title{min-width:0;flex:0 1 auto}
.seu-dw-name{font-size:13.5px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.seu-dw-spacer{flex:1 1 auto;min-width:2px}
.seu-dw-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:650;line-height:1.45;white-space:nowrap;flex:0 0 auto;background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.68)}
.seu-dw-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.seu-dw-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.seu-dw-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.seu-dw-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.seu-dw-btn{width:26px;height:26px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.12);background:rgba(var(--v-theme-on-surface),.035);color:rgba(var(--v-theme-on-surface),.68);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;flex:0 0 auto;padding:0;transition:background .12s ease,border-color .12s ease,color .12s ease}
.seu-dw-btn:hover{background:rgba(var(--v-theme-primary),.10);border-color:rgba(var(--v-theme-primary),.40);color:rgb(var(--v-theme-primary))}
.seu-dw-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;padding:9px 12px}
.seu-dw-metric{min-width:0;padding:7px 9px;border-radius:10px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.08)}
.seu-dw-metric--success{background:rgba(var(--v-theme-success),.07);border-color:rgba(var(--v-theme-success),.18)}
.seu-dw-metric--warning{background:rgba(var(--v-theme-warning),.08);border-color:rgba(var(--v-theme-warning),.20)}
.seu-dw-metric--error{background:rgba(var(--v-theme-error),.07);border-color:rgba(var(--v-theme-error),.18)}
.seu-dw-metric__label{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.60);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-metric__value{font-size:17px;font-weight:800;line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-metric__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-shell{position:relative;min-width:0;overflow:hidden}
.seu-dw-rows{max-height:164px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:0 12px}
.seu-dw-rows::-webkit-scrollbar{width:0;height:0;display:none}
.seu-dw-track{position:absolute;top:3px;right:3px;bottom:3px;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:2;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.seu-dw-shell--active .seu-dw-track{opacity:1;visibility:visible;transition:opacity .12s ease}
.seu-dw-thumb{position:absolute;left:0;width:7px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.40);pointer-events:auto;cursor:grab;min-height:16px}
.seu-dw-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.seu-dw-row{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);font-size:12px}
.seu-dw-row:last-child{border-bottom:0}
.seu-dw-row__main{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-row__sub{flex:0 1 auto;max-width:44%;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.50);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-row__val{flex:0 0 auto;font-weight:700;font-size:11.5px;white-space:nowrap}
.seu-dw-text--primary{color:rgb(var(--v-theme-primary))}
.seu-dw-text--success{color:rgb(var(--v-theme-success))}
.seu-dw-text--warning{color:rgb(var(--v-theme-warning))}
.seu-dw-text--error{color:rgb(var(--v-theme-error))}
.seu-dw-text--muted{color:rgba(var(--v-theme-on-surface),.55)}
.seu-dw-empty{padding:20px 12px;text-align:center;font-size:12px;color:rgba(var(--v-theme-on-surface),.55)}
.seu-dw-error{padding:8px 12px;font-size:11.5px;color:rgb(var(--v-theme-error));background:rgba(var(--v-theme-error),.08)}
.seu-dw-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid rgba(var(--v-theme-on-surface),.07);font-size:10.5px;color:rgba(var(--v-theme-on-surface),.52);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-dw-extra{padding:0 12px 10px}
@container (max-width:520px){.seu-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.seu-dw-row__sub{max-width:32%}}
@media(max-width:720px){.seu-dw-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.seu-dw-row__sub{max-width:32%}}
`;
function __dwEnsureStyle(prefix, css) {
  if (typeof document === "undefined") return;
  const id = "cc-dw-style-" + prefix;
  if (document.getElementById(id)) return;
  const el = document.createElement("style");
  el.id = id;
  el.textContent = String(css).split("seu").join(prefix);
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
  const { defineComponent, h, ref, watch, onMounted, onUnmounted, resolveComponent } = sdk.vue;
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

  // ---- 统计页样式（单屏 v2）----
  const SEED_STATS_CSS = `.seu-root,.seu-root *{box-sizing:border-box}
.seu-root{display:flex;flex-direction:column;gap:10px;min-height:0;height:100%;flex:1 1 auto;color:rgb(var(--v-theme-on-surface));font-variant-numeric:tabular-nums}
.seu-root *,.seu-root *::before,.seu-root *::after{box-sizing:border-box}
.seu-card{background:rgb(var(--v-theme-surface));border:1px solid rgba(var(--v-theme-on-surface),.10);border-radius:12px;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.seu-grow{flex:1 1 auto;min-height:0}
.seu-head{display:flex;align-items:center;gap:8px;padding:9px 12px 0;flex:0 0 auto}
.seu-head__icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(var(--v-theme-primary),.12);color:rgb(var(--v-theme-primary));flex-shrink:0}
.seu-head__title{font-size:13px;font-weight:700;white-space:nowrap}
.seu-body{padding:8px 12px 10px;min-height:0}
.seu-spacer{flex:1 1 auto;min-width:0}
.seu-top{position:relative;flex:0 0 auto;padding:10px 14px;border-radius:12px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:radial-gradient(120% 160% at 0% 0%,rgba(var(--v-theme-primary),.14),rgba(var(--v-theme-primary),0) 55%),rgb(var(--v-theme-surface))}
.seu-top__row{display:flex;align-items:center;gap:10px;min-width:0}
.seu-ico{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:linear-gradient(140deg,rgba(var(--v-theme-primary),.22),rgba(var(--v-theme-primary),.06));color:rgb(var(--v-theme-primary))}
.seu-who{min-width:0;flex:1 1 auto}
.seu-who__name{font-size:15px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-who__sub{font-size:11px;color:rgba(var(--v-theme-on-surface),.6);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.seu-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;font-size:10.5px;line-height:1.5;font-weight:600;white-space:nowrap;max-width:100%}
.seu-chip--primary{background:rgba(var(--v-theme-primary),.13);color:rgb(var(--v-theme-primary))}
.seu-chip--success{background:rgba(var(--v-theme-success),.13);color:rgb(var(--v-theme-success))}
.seu-chip--warning{background:rgba(var(--v-theme-warning),.15);color:rgb(var(--v-theme-warning))}
.seu-chip--error{background:rgba(var(--v-theme-error),.13);color:rgb(var(--v-theme-error))}
.seu-chip--info{background:rgba(var(--v-theme-info),.13);color:rgb(var(--v-theme-info))}
.seu-chip--default{background:rgba(var(--v-theme-on-surface),.07);color:rgba(var(--v-theme-on-surface),.62)}
.seu-chip--outline{background:transparent;border:1px solid rgba(var(--v-theme-on-surface),.18);color:rgba(var(--v-theme-on-surface),.62)}
.seu-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
.seu-fact{min-width:0;padding:6px 9px;border-radius:9px;background:rgba(var(--v-theme-on-surface),.035);border:1px solid rgba(var(--v-theme-on-surface),.10);display:flex;flex-direction:column;gap:1px}
.seu-fact__label{display:flex;align-items:center;gap:4px;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-fact__value{font-size:16px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-fact__hint{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-bar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:9px}
.seu-bar__meta{margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;font-size:11px;color:rgba(var(--v-theme-on-surface),.42)}
.seu-bar__meta b{font-weight:600;color:rgba(var(--v-theme-on-surface),.62)}
.seu-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:10px;align-items:stretch}
.seu-grid>*{min-width:0;min-height:0}
.seu-col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.seu-col>.seu-card{flex:0 1 auto;min-height:0}
.seu-col>.seu-card--pairs{flex:0 1 auto;min-height:0}
.seu-col>.seu-card--pairs .seu-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}
.seu-col>.seu-card--pairs .seu-scrollshell{flex:0 1 auto;min-height:0}
.seu-col>.seu-card--pairs .seu-pair-list{flex:0 1 auto;min-height:0}
.seu-col>.seu-card.seu-grow,.seu-col>.seu-card.seu-records{flex:1 1 auto;min-height:0}
.seu-col>.seu-card.seu-grow:not(.seu-records){min-height:150px}
.seu-col>.seu-card.seu-grow:not(.seu-records) .seu-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:8px 12px 10px}
.seu-col>.seu-card.seu-grow:not(.seu-records) .seu-scrollshell{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow:hidden}
.seu-col>.seu-card.seu-grow:not(.seu-records) .seu-wait-list{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;max-height:none}
.seu-col>.seu-card.seu-grow:not(.seu-records) .seu-wait{flex:1 0 auto}
.seu-pair-list{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;overflow-y:auto;overflow-x:hidden;padding-right:2px}
.seu-pair-list--scroll{max-height:120px}
.seu-pair-list::-webkit-scrollbar{width:10px;height:10px}
.seu-pair-list::-webkit-scrollbar-track{background:rgba(var(--v-theme-on-surface),.10);border-radius:999px}
.seu-pair-list::-webkit-scrollbar-thumb{background:rgba(var(--v-theme-on-surface),.55);border-radius:999px;border:2px solid transparent;background-clip:padding-box}
.seu-pair-list::-webkit-scrollbar-thumb:hover{background:rgba(var(--v-theme-on-surface),.70)}
.seu-kv{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.seu-kv__item{min-width:0;padding:6px 8px;border-radius:9px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);display:flex;flex-direction:column;gap:1px}
.seu-kv__label{font-size:10px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-kv__value{font-size:12px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}
.seu-kv__sub{font-size:10px;color:rgba(var(--v-theme-on-surface),.42);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-records{display:flex;flex-direction:column;min-height:0}
.seu-records .seu-body{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:8px 0 0}
.seu-records .seu-scrollshell{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.seu-records .seu-scrollshell>.seu-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding-right:12px}
.seu-records .seu-scrollshell>.seu-thumbtrack{top:4px;bottom:4px;right:2px}
.seu-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;border-top:1px solid rgba(var(--v-theme-on-surface),.10);scrollbar-width:none}
.seu-scroll::-webkit-scrollbar{width:0;height:0;display:none}
.seu-table{width:100%;border-collapse:collapse;font-size:12px}
.seu-table th{text-align:left;font-weight:600;font-size:11px;color:rgba(var(--v-theme-on-surface),.62);padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.10);white-space:nowrap;position:sticky;top:0;z-index:1;background:rgb(var(--v-theme-surface))}
.seu-table td{padding:6px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.06);vertical-align:middle}
.seu-table tbody tr:hover{background:rgba(var(--v-theme-on-surface),.035)}
.seu-table tbody tr:last-child td{border-bottom:0}
.seu-table__time{white-space:nowrap;color:rgba(var(--v-theme-on-surface),.62);font-size:11px}
.seu-table__name{color:rgb(var(--v-theme-on-surface));overflow-wrap:anywhere;line-height:1.4}
.seu-table__meta{display:block;font-size:10.5px;color:rgba(var(--v-theme-on-surface),.42);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seu-table__msg{color:rgba(var(--v-theme-on-surface),.62);line-height:1.4;overflow-wrap:anywhere}
.seu-empty{padding:20px 12px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px}
.seu-loading{padding:38px 16px;text-align:center;color:rgba(var(--v-theme-on-surface),.62);font-size:13px}
.seu-alert{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;line-height:1.45}
.seu-alert--info{background:rgba(var(--v-theme-info),.11);color:rgb(var(--v-theme-info))}
.seu-alert--error{background:rgba(var(--v-theme-error),.11);color:rgb(var(--v-theme-error))}
.seu-alert--warning{background:rgba(var(--v-theme-warning),.12);color:rgb(var(--v-theme-warning))}
.seu-alert__list{display:flex;flex-direction:column;gap:5px;flex:0 0 auto}
.seu-wait{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;border-radius:8px;border:1px solid rgba(var(--v-theme-on-surface),.10);background:rgba(var(--v-theme-on-surface),.035);min-width:0}
.seu-wait>div{min-width:0;flex:1 1 auto;overflow:hidden}
.seu-wait__name,.seu-wait__sub{display:block}
.seu-wait__name{font-size:12px;color:rgb(var(--v-theme-on-surface));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.seu-wait__sub{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.seu-wait__dur{font-size:10.5px;color:rgba(var(--v-theme-on-surface),.62);white-space:nowrap;flex-shrink:0}
.seu-wait-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;overflow-y:auto;overflow-x:hidden;padding-right:2px;outline:none}
.seu-scrollshell{position:relative;min-width:0;max-width:100%}
.seu-scrollshell--pair{max-height:120px}
.seu-scrollshell--wait{min-height:0}
.seu-scrollshell>.seu-pair-list{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;overflow-y:auto;overflow-x:hidden;min-width:0}
.seu-scrollshell>.seu-wait-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;overflow-y:auto;overflow-x:hidden;min-width:0}
.seu-scrollshell--pair>.seu-pair-list{max-height:120px}
.seu-scrollshell--wait>.seu-wait-list{max-height:none}
.seu-thumbtrack{position:absolute;top:2px;right:2px;bottom:2px;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.08);pointer-events:none;z-index:3;opacity:0;visibility:hidden;transition:opacity .18s ease,visibility 0s linear .18s}
.seu-scrollshell--active .seu-thumbtrack{opacity:1;visibility:visible;transition:opacity .12s ease}
.seu-thumb{position:absolute;left:0;width:8px;border-radius:999px;background:rgba(var(--v-theme-on-surface),.42);pointer-events:auto;cursor:grab;min-height:16px}
.seu-thumb:hover{background:rgba(var(--v-theme-on-surface),.62)}
.seu-scrollshell .seu-pair-list,.seu-scrollshell .seu-wait-list{scrollbar-width:none}
.seu-scrollshell .seu-pair-list::-webkit-scrollbar,.seu-scrollshell .seu-wait-list::-webkit-scrollbar{width:0;height:0;display:none}
.seu-scrollshell--pair>div.seu-pair-list,.seu-scrollshell--wait>div.seu-wait-list{padding-right:12px}
.seu-wait-list--scroll{max-height:none}
.seu-wait-list--scroll:focus-visible{box-shadow:0 0 0 2px rgba(var(--v-theme-primary),.35);border-radius:8px}
.seu-wait-list::-webkit-scrollbar{width:10px;height:10px}
.seu-wait-list::-webkit-scrollbar-track{background:rgba(var(--v-theme-on-surface),.10);border-radius:999px}
.seu-wait-list::-webkit-scrollbar-thumb{background:rgba(var(--v-theme-on-surface),.55);border-radius:999px;border:2px solid transparent;background-clip:padding-box}
.seu-wait-list::-webkit-scrollbar-thumb:hover{background:rgba(var(--v-theme-on-surface),.45)}
@media (max-width:860px){
.seu-root{height:auto!important;flex:0 0 auto}
.seu-grid{grid-template-columns:minmax(0,1fr);flex:0 0 auto}
.seu-grow{flex:0 0 auto}
.seu-scroll{max-height:330px}
}
@media (max-width:640px){
.seu-root{gap:8px}
.seu-top{padding:9px 11px}
.seu-who__name{font-size:14px}
.seu-ico{width:34px;height:34px}
.seu-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.seu-fact{padding:5px 8px}
.seu-fact__value{font-size:14px}
.seu-table th,.seu-table td{padding:5px 8px}
}`;

  function injectSeedStatsCss() {
    if (typeof document === "undefined") return;
    let el = document.getElementById("seu-stats-style");
    if (!el) { el = document.createElement("style"); el.id = "seu-stats-style"; document.head.appendChild(el); }
    el.textContent = SEED_STATS_CSS;
  }

  const SeedUploadPanel = defineComponent({
    name: "SeedUploadAfterSeedStatistics",
    props: { context: { type: Object, required: true } },
    setup(props) {
      injectSeedStatsCss();
      const VIcon = resolveComponent("VIcon");
      const mobile = useMobile(640);
      const state = useSnapshot(15000);
      const scanning = ref(false);
      const scanResult = ref(null);
      const clearing = ref(false);
      const confirmClear = ref(false);
      const actionError = ref("");
      const activeTab = ref("history");
      const pairScroll = ref(null);
      const waitScroll = ref(null);
      const pairThumb = ref(0);
      const waitThumb = ref(0);
      const pairThumbH = ref(100);
      const waitThumbH = ref(100);
      const recordScroll = ref(null);
      const recordThumb = ref(0);
      const recordThumbH = ref(100);

      function updateThumb(el, scrollTopRef, thumbRef, thumbHRef) {
        if (!el) return;
        const visible = el.clientHeight;
        const total = el.scrollHeight;
        if (total <= visible + 1) { thumbRef.value = 0; thumbHRef.value = 0; return; }
        const ratio = visible / total;
        thumbHRef.value = Math.max(18, Math.min(100, ratio * 100));
        const maxScroll = total - visible;
        const pct = maxScroll > 0 ? el.scrollTop / maxScroll : 0;
        const travel = 100 - thumbHRef.value;
        thumbRef.value = pct * travel;
      }
      function scrollEl(ev, fallbackRef) {
        const t = ev && (ev.currentTarget || ev.target);
        return (t && typeof t.scrollTop === "number") ? t : (fallbackRef && fallbackRef.value) || null;
      }
      const thumbTimers = new WeakMap();
      const activeThumbTimers = new Set();
      function showThumb(el) {
        const shell = el && typeof el.closest === "function" ? el.closest(".seu-scrollshell") : null;
        if (!shell || !shell.classList) return;
        shell.classList.add("seu-scrollshell--active");
        const prev = thumbTimers.get(shell);
        if (prev) { clearTimeout(prev); activeThumbTimers.delete(prev); }
        const timer = setTimeout(() => {
          shell.classList.remove("seu-scrollshell--active");
          thumbTimers.delete(shell);
          activeThumbTimers.delete(timer);
        }, 900);
        thumbTimers.set(shell, timer);
        activeThumbTimers.add(timer);
      }
      function onPairScroll(ev) { const el = scrollEl(ev, pairScroll); updateThumb(el, pairThumb, pairThumb, pairThumbH); showThumb(el); }
      function onWaitScroll(ev) { const el = scrollEl(ev, waitScroll); updateThumb(el, waitThumb, waitThumb, waitThumbH); showThumb(el); }
      function onRecordScroll(ev) { const el = scrollEl(ev, recordScroll); updateThumb(el, recordThumb, recordThumb, recordThumbH); showThumb(el); }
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
          updateThumb(el, topRef, topRef, hRef);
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

      onMounted(() => {
        state.start();
        refreshThumbs();
        if (typeof window !== "undefined") window.addEventListener("resize", refreshThumbs);
      });
      if (typeof onUnmounted === "function") onUnmounted(() => {
        state.stop();
        activeThumbTimers.forEach((t) => clearTimeout(t));
        activeThumbTimers.clear();
        if (typeof window !== "undefined") window.removeEventListener("resize", refreshThumbs);
      });
      // 数据或列表渲染后更新自定义滚动条滑块位置
      function refreshThumbs() {
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => {
            updateThumb(pairScroll.value, pairThumb, pairThumb, pairThumbH);
            updateThumb(waitScroll.value, waitThumb, waitThumb, waitThumbH);
            updateThumb(recordScroll.value, recordThumb, recordThumb, recordThumbH);
          });
        }
      }
      if (watch) {
        try { watch(() => (state.snapshot && state.snapshot.value ? (state.snapshot.value.dir_pairs || []).length + ":" + (state.snapshot.value.waiting || []).length + ":" + (state.snapshot.value.history || []).length : 0), () => refreshThumbs(), { flush: "post" }); } catch (e) {}
      }

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 15, style: style || null });
      }

      function chip(text, color) {
        return h("span", { class: "seu-chip seu-chip--" + (color || "default") }, text);
      }

      function fmtTime(text) {
        const s = String(text || "");
        if (!s) return "—";
        return s.length >= 16 ? s.slice(5, 16) : s;
      }

      function triggerLabel(t) {
        return { event: "事件触发", manual: "手动执行", scheduled: "定时执行", system: "系统" }[String(t || "")] || String(t || "—");
      }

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

      function fact(iconName, label, value, hint, color) {
        return h("div", { class: "seu-fact", title: hint || null }, [
          h("div", { class: "seu-fact__label" }, [
            icon(iconName, 12, { color: color || "rgb(var(--v-theme-primary))" }),
            h("span", null, label),
          ]),
          h("div", { class: "seu-fact__value" }, value),
          hint ? h("div", { class: "seu-fact__hint" }, hint) : null,
        ]);
      }

      function kv(label, value, sub) {
        return h("div", { class: "seu-kv__item", title: sub || null }, [
          h("div", { class: "seu-kv__label" }, label),
          h("div", { class: "seu-kv__value" }, value),
          sub ? h("div", { class: "seu-kv__sub" }, sub) : null,
        ]);
      }

      function renderTop(snap) {
        const counts = snap.counts || {};
        const lastRun = snap.last_run || {};
        const dl = (snap.downloaders || []).join("、") || "未选择";
        const busyNow = scanning.value;
        return h("div", { class: "seu-top" }, [
          h("div", { class: "seu-top__row" }, [
            h("div", { class: "seu-ico" }, [icon("mdi-seed-outline", 20)]),
            h("div", { class: "seu-who" }, [
              h("div", { class: "seu-who__name" }, "保种到期移到 115 上传目录"),
              h("div", { class: "seu-who__sub" }, "保种满时自动移动到 115 上传目录 · 下载器 " + dl + " · 最近运行 " + fmtTime(lastRun.time)),
              h("div", { class: "seu-chips" }, [
                chip(snap.enabled ? "运行中" : "未启用", snap.enabled ? "success" : "warning"),
                chip(snap.dry_run ? "仅预演" : "实际移动", snap.dry_run ? "info" : "primary"),
                chip(snap.cleanup_history_enabled ? "联动删除记录" : "不联动删除", snap.cleanup_history_enabled ? "success" : "default"),
              ]),
            ]),
            h("span", { class: "seu-chip seu-chip--outline", style: { flexShrink: "0" } }, "服务时间 " + fmtTime(snap.server_time)),
          ]),
          h("div", { class: "seu-strip" }, [
            fact("mdi-check-circle-outline", "已移动", String(counts.moved || 0), "已完成到期移动", "rgb(var(--v-theme-success))"),
            fact("mdi-timer-sand", "保种等待中", String(counts.waiting || 0), "最短保种 " + Number(snap.min_seed_hours || 0) + " 小时", "rgb(var(--v-theme-warning))"),
            fact("mdi-database-outline", "已跟踪任务", String(counts.tracked || 0), "已纳入巡检的任务", "rgb(var(--v-theme-info))"),
            fact("mdi-clock-outline", "巡检间隔", String(snap.check_interval_minutes || 0) + " 分钟", "上次 " + triggerLabel(lastRun.trigger) + " " + fmtTime(lastRun.time), "rgb(var(--v-theme-primary))"),
          ]),
          h("div", { class: "seu-bar" }, [
            h(ui.Button, {
              size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-radar",
              loading: scanning.value, onClick: doScan,
            }, () => (scanning.value ? "检查中…" : "立即检查")),
            h("div", { class: "seu-bar__meta" }, [
              h("span", null, "目录对 ", h("b", null, String((snap.dir_pairs || []).length) + " 组")),
              h("span", null, "联动删除 ", h("b", null, snap.cleanup_history_enabled ? deleteScopeLabel(snap.cleanup_delete_scope) : "未开启")),
            ]),
          ]),
        ]);
      }

      function renderAlerts(snap) {
        const items = [];
        const lastRun = snap.last_run || {};
        if (actionError.value) items.push(h("div", { class: "seu-alert seu-alert--error" }, [icon("mdi-alert-circle-outline"), h("span", null, actionError.value)]));
        if (state.error.value) items.push(h("div", { class: "seu-alert seu-alert--error" }, [icon("mdi-alert-circle-outline"), h("span", null, "状态加载失败：" + state.error.value)]));
        if (lastRun.cleanup_history && lastRun.cleanup_history.enabled) {
          const ch = lastRun.cleanup_history;
          const text = ch.error
            ? "联动删除整理记录：失败（" + ch.error + "）"
            : (ch.dry_run ? "联动删除整理记录：预演（预计匹配 " + Number(ch.matched || ch.records || 0) + " 条，未执行删除）" : "联动删除整理记录：删除 " + Number(ch.deleted || 0) + " 条，失败 " + Number(ch.failed || 0) + " 条");
          items.push(h("div", { class: "seu-alert " + (ch.error ? "seu-alert--error" : "seu-alert--info") }, [icon("mdi-link-variant", 14), h("span", null, text)]));
        }
        if (scanResult.value) {
          items.push(h("div", { class: "seu-alert seu-alert--info" }, [icon("mdi-information-outline", 14), h("span", null,
            "扫描 " + Number(scanResult.value.scanned || 0) + " 个任务，保种中 " + Number(scanResult.value.waiting || 0) +
            " 个，已移动 " + Number(scanResult.value.moved || 0) + " 个，跳过 " + Number(scanResult.value.skipped || 0) +
            " 个，失败 " + Number(scanResult.value.failed || 0) + " 个" +
            (Number(scanResult.value.tasks_deleted || 0) > 0 ? "，删除下载器任务 " + Number(scanResult.value.tasks_deleted || 0) + " 个" : ""))]));
        }
        return items.length ? h("div", { class: "seu-alert__list" }, items) : null;
      }

      function renderConfig(snap) {
        const pairs = snap.dir_pairs || [];
        const lastRun = snap.last_run || {};
        const scrollPairs = pairs.length > 2;
        return h("div", { class: "seu-card seu-card--pairs" }, [
          h("div", { class: "seu-head" }, [
            h("span", { class: "seu-head__icon" }, [icon("mdi-tune-variant", 14)]),
            h("span", { class: "seu-head__title" }, "目录对应与策略"),
            h("div", { class: "seu-spacer" }),
            h("span", { class: "seu-chip seu-chip--outline" }, scrollPairs ? "目录对 " + pairs.length + " 组 · 可滚动" : "目录对 " + pairs.length + " 组"),
          ]),
          h("div", { class: "seu-body" }, [
            h("div", { class: "seu-kv" }, [
              kv("下载器", (snap.downloaders || []).join("、") || "未选择", "巡检来源"),
              kv("最短保种", Number(snap.min_seed_hours || 0) + " 小时", "满时后才移动"),
              kv("巡检间隔", Number(snap.check_interval_minutes || 0) + " 分钟", "定时检查"),
              kv("运行模式", snap.dry_run ? "仅预演" : "实际移动", "dry_run=" + String(!!snap.dry_run)),
              kv("联动删除整理记录", snap.cleanup_history_enabled ? "已开启" : "未开启", snap.cleanup_history_enabled ? deleteScopeLabel(snap.cleanup_delete_scope) : "移动后不删除历史"),
              kv("最近运行", fmtTime(lastRun.time) || "—", "扫描 " + Number(lastRun.scanned || 0) + " · 等待 " + Number(lastRun.waiting || 0) + " · 移动 " + Number(lastRun.moved || 0) + " · 跳过 " + Number(lastRun.skipped || 0) + " · 失败 " + Number(lastRun.failed || 0)),
            ]),
            h("div", { class: "seu-scrollshell" + (scrollPairs ? " seu-scrollshell--pair" : ""), style: scrollPairs ? null : { maxHeight: "none" } }, [
              h("div", {
                class: "seu-pair-list",
                ref: pairScroll,
                tabIndex: scrollPairs ? 0 : null,
                
                onScroll: onPairScroll,
                onWheel: onPairScroll,
              }, pairs.map((p, idx) => h("div", { class: "seu-wait", key: String(idx) }, [
                h("div", { style: { minWidth: 0 } }, [
                  h("div", { class: "seu-wait__name" }, String(p.name || p.media_type || "目录对 " + (idx + 1))),
                  h("div", { class: "seu-wait__sub", title: String(p.seed_dir || "") + " → " + String(p.upload_dir || "") }, String(p.seed_dir || "") + " → " + String(p.upload_dir || "")),
                ]),
                h("span", { class: "seu-chip seu-chip--outline" }, String(p.media_type || "—")),
              ]))),
              scrollPairs ? h("div", { class: "seu-thumbtrack" }, [
                h("div", { class: "seu-thumb", style: scrollThumbStyle(pairThumb, pairThumbH), onMousedown: (ev) => thumbDrag(ev, pairScroll, pairThumb, pairThumbH), onTouchstart: (ev) => thumbDrag(ev, pairScroll, pairThumb, pairThumbH) }),
              ]) : null,
            ]),
          ]),
        ]);
      }

      function renderWaiting(snap) {
        const waiting = (snap.waiting || []);
        const scrollable = waiting.length > 2;
        return h("div", { class: "seu-card seu-grow" }, [
          h("div", { class: "seu-head" }, [
            h("span", { class: "seu-head__icon" }, [icon("mdi-timer-sand", 14)]),
            h("span", { class: "seu-head__title" }, "保种等待中"),
            h("div", { class: "seu-spacer" }),
            h("span", { class: "seu-chip seu-chip--outline" }, scrollable ? "共 " + waiting.length + " 个 · 可滚动" : "共 " + waiting.length + " 个"),
          ]),
          h("div", { class: "seu-body" }, [
            h("div", { class: "seu-scrollshell" + (scrollable ? " seu-scrollshell--wait" : "") }, [
              h("div", {
                class: "seu-wait-list" + (scrollable ? " seu-wait-list--scroll" : ""),
                ref: waitScroll,
                tabIndex: scrollable ? 0 : null,
                onScroll: onWaitScroll,
                onWheel: onWaitScroll,
              }, waiting.length
                ? waiting.slice(0, 30).map((item, index) => h("div", { key: String(index), class: "seu-wait" }, [
                    h("div", { style: { minWidth: 0 } }, [
                      h("div", { class: "seu-wait__name" }, String(item.name || "-")),
                      h("div", { class: "seu-wait__sub" }, String(item.downloader_name || "") + " · " + String(item.save_path || "")),
                    ]),
                    h("span", { class: "seu-wait__dur" }, "已保种 " + formatDuration(item.seed_seconds)),
                  ]))
                : h("div", { class: "seu-empty" }, [icon("mdi-timer-sand", 22), h("span", null, "暂无等待中的保种任务")])),
              scrollable ? h("div", { class: "seu-thumbtrack" }, [
                h("div", { class: "seu-thumb", style: scrollThumbStyle(waitThumb, waitThumbH), onMousedown: (ev) => thumbDrag(ev, waitScroll, waitThumb, waitThumbH), onTouchstart: (ev) => thumbDrag(ev, waitScroll, waitThumb, waitThumbH) }),
              ]) : null,
            ]),
          ]),
        ]);
      }

      function renderRecords(snap) {
        const history = (snap.history || []).slice(0, 50);
        const isMobile = mobile.value;
        return h("div", { class: "seu-card seu-grow seu-records" }, [
          h("div", { class: "seu-head" }, [
            h("span", { class: "seu-head__icon" }, [icon("mdi-history", 14)]),
            h("span", { class: "seu-head__title" }, "移动记录"),
            h("div", { class: "seu-spacer" }),
            h("span", { class: "seu-chip seu-chip--outline" }, "显示 " + history.length + " 条"),
            h(ui.Button, {
              size: "x-small", variant: "text", color: confirmClear.value ? "error" : "default",
              loading: clearing.value, disabled: !history.length || clearing.value || scanning.value,
              onClick: doClearHistory, style: { textTransform: "none" },
            }, () => (clearing.value ? "清除中…" : (confirmClear.value ? "确认清除？" : "清除记录"))),
          ]),
          h("div", { class: "seu-body" }, [
            history.length
              ? h("div", { class: "seu-scrollshell" }, [
                  h("div", { class: "seu-scroll", ref: recordScroll, onScroll: onRecordScroll, onWheel: onRecordScroll }, [
                  h("table", { class: "seu-table" }, [
                    h("thead", null, [h("tr", null, [
                      h("th", null, "时间"),
                      isMobile ? null : h("th", null, "任务"),
                      h("th", null, "状态"),
                      isMobile ? null : h("th", null, "说明"),
                    ])]),
                    h("tbody", null, history.map((item, index) => h("tr", { key: String(index) }, [
                      h("td", { class: "seu-table__time" }, fmtTime(item.time)),
                      isMobile ? null : h("td", null, [
                        h("div", { class: "seu-table__name" }, String(item.name || "-")),
                        h("div", { class: "seu-table__meta" }, String(item.downloader_name || "-") + (item.destination ? " · " + String(item.destination) : "")),
                      ]),
                      h("td", null, [h(ui.Chip, { size: "x-small", variant: "tonal", color: statusColor(item) }, () => statusLabel(item))]),
                      isMobile ? null : h("td", { class: "seu-table__msg" }, String(item.detail || "—")),
                    ]))),
                  ]),
                  ]),
                  h("div", { class: "seu-thumbtrack" }, [
                    h("div", { class: "seu-thumb", style: scrollThumbStyle(recordThumb, recordThumbH), onMousedown: (ev) => thumbDrag(ev, recordScroll, recordThumb, recordThumbH), onTouchstart: (ev) => thumbDrag(ev, recordScroll, recordThumb, recordThumbH) }),
                  ]),
                ])
              : h("div", { class: "seu-empty" }, [icon("mdi-clipboard-text-clock-outline", 26), h("span", null, "暂无移动记录")]),
          ]),
        ]);
      }

      return () => {
        const snap = state.snapshot.value;
        const close = () => { if (props.context && typeof props.context.close === "function") props.context.close(); };
        const isMobile = mobile.value;
        const body = [];
        if (!snap) {
          body.push(h("div", { class: "seu-card seu-loading" }, state.error.value ? "状态加载失败：" + state.error.value : "正在加载移动概览…"));
        } else {
          body.push(renderTop(snap));
          body.push(renderAlerts(snap));
          body.push(h("div", { class: "seu-grid" }, [
            h("div", { class: "seu-col" }, [renderConfig(snap), renderWaiting(snap)]),
            h("div", { class: "seu-col" }, [renderRecords(snap)]),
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
              height: isMobile ? "calc(100dvh - 24px)" : "min(92dvh, 800px)",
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
                  h("h2", { style: { margin: 0, fontSize: "15px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "保种到期移到 115 上传目录 · 数据统计"),
                  h("div", { style: { marginTop: "2px", fontSize: "11px", color: tokens.mutedText, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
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
                style: { flex: "1 1 auto", minHeight: 0, overflow: "hidden", padding: isMobile ? "10px 10px 12px" : "12px", display: "flex", flexDirection: "column" },
              }, [h("div", { class: "seu-root" }, body)]),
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

  const __dwWidget = __dwCreateWidget(sdk, {
  id: "seed-upload-after-seed", prefix: "seu", name: "SeuDashboardWidget", order: 25,
  title: "保种到期移到 115", icon: "mdi-folder-move-outline",
  subtitle: (d) => (Array.isArray(d.dir_pairs) ? d.dir_pairs.length : 0) + " 组目录联动 · 每 " + (d.check_interval_minutes || 0) + " 分钟巡检",
  fetch: () => sdk.request("/plugins/seed-upload-after-seed/api/page"),
  chips: (d) => [
    { text: d.dry_run ? "试运行" : "正式运行", tone: d.dry_run ? "warning" : "success" },
    { text: (d.counts && d.counts.waiting) ? "等待 " + d.counts.waiting : "无等待", tone: (d.counts && d.counts.waiting) ? "primary" : "default" },
  ],
  metrics: (d) => {
    const c = d.counts || {};
    return [
      { label: "等待中", value: c.waiting || 0, tone: c.waiting ? "warning" : "default" },
      { label: "已移动", value: c.moved || 0, tone: "success" },
      { label: "跟踪中", value: c.tracked || 0 },
      { label: "目录对", value: Array.isArray(d.dir_pairs) ? d.dir_pairs.length : 0 },
    ];
  },
  rows: (d) => (Array.isArray(d.waiting) ? d.waiting : []).slice(0, 6).map((x) => ({
    primary: x.name || "-", secondary: x.downloader_name || x.save_path || "",
    value: x.seed_seconds ? (x.seed_seconds / 3600).toFixed(1) + "h" : "-", tone: "primary",
  })),
  empty: "当前没有等待迁移的保种任务",
  footer: (d) => {
    const r = d.last_run || {};
    return r.time ? "最近巡检 " + r.time + " · 扫描 " + (r.scanned || 0) + " / 移动 " + (r.moved || 0) : "暂无巡检记录";
  },
});
  const __dwOn = __dwConfigGate(sdk, "seed-upload-after-seed");
  sdk.registerContribution({
    pluginId: "seed-upload-after-seed",
    slot: "dashboard.widget",
    key: "seed-upload-after-seed-dashboard",
    order: 25,
    when: () => __dwOn.value === true,
    component: __dwWidget,
  });
}
