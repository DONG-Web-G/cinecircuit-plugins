// CineCircuit frontend extension for 保种删种管家 (seedcleaner).
// Port of 4Nest/MoviePilot-Plugins seedcleaner AppPage / Config (Vue) pages.
// Reuses the original plugin CSS (scoped data-v attributes stripped) and renders
// the same Vuetify component structure as the MoviePilot frontend.
export function install(sdk) {
  const { defineComponent, h, ref, reactive, computed, onMounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "seedcleaner";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";
  const api = (action, options) => sdk.request(BASE + action, options);
  const get = (action) => api(action, { method: "GET" });
  const post = (action, body) => api(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  const del = (action) => api(action, { method: "DELETE" });

  const SEED_APP_CSS = __APP_CSS__;
  const SEED_CONFIG_CSS = __CONFIG_CSS__;
  const EXTRA_CSS = `
.seed-tabs-wrap{margin:2px 0 12px;border-bottom:1px solid rgba(var(--v-theme-on-surface),0.08)}
.seed-tabs-wrap .v-tab{text-transform:none;letter-spacing:0;font-size:13px;min-width:0;padding:0 14px}
.seed-form-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px 12px}
.seed-form-grid--2{grid-template-columns:repeat(2,minmax(0,1fr))}
.seed-form-grid--3{grid-template-columns:repeat(3,minmax(0,1fr))}
.seed-rule-panel__title{display:flex;align-items:center;gap:8px;width:100%;min-width:0}
.seed-rule-panel__name{font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.seed-rule-panel__actions{margin-left:auto;display:flex;align-items:center;gap:4px}
.seed-table-card table{width:100%;border-collapse:collapse}
.seed-table-card th{font-size:12px;font-weight:600;text-align:left;white-space:nowrap;color:rgba(var(--v-theme-on-surface),0.72)}
.seed-table-card td{padding:8px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),0.07);font-size:12.5px;vertical-align:middle}
.seed-table-card th{padding:8px 10px;border-bottom:1px solid rgba(var(--v-theme-on-surface),0.1);background:rgba(var(--v-theme-on-surface),0.02)}
.seed-table-card tbody tr:hover{background:rgba(var(--v-theme-on-surface),0.035)}
.seed-table-card tbody tr:last-child td{border-bottom:0}
.seed-rule-detail{padding:4px 0 2px}
.seed-empty-box .v-icon{margin-bottom:6px;opacity:.45}
.seed-dl-counts{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}
.seed-inline-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.seed-rule-text{font-size:12px;color:rgba(var(--v-theme-on-surface),0.68);line-height:1.5}
.seed-regex-out{margin-top:4px}
@media (max-width:720px){.seed-form-grid--3{grid-template-columns:repeat(2,minmax(0,1fr))}.seed-form-grid--2{grid-template-columns:minmax(0,1fr)}}
`;

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("sc-style")) return;
    const el = document.createElement("style");
    el.id = "sc-style";
    el.textContent = SEED_APP_CSS + "\n" + SEED_CONFIG_CSS + "\n" + EXTRA_CSS;
    document.head.appendChild(el);
  }

  const RULE_TEXT_FIELDS = [
    ["name_regex", "种子名称包含正则"], ["exclude_name_regex", "种子名称排除正则"],
    ["save_path_regex", "保存路径包含正则"], ["exclude_save_path_regex", "保存路径排除正则"],
    ["tracker_regex", "Tracker 包含正则"], ["exclude_tracker_regex", "Tracker 排除正则"],
    ["tracker_msg_regex", "Tracker 状态/报错正则", "unregistered|not registered|torrent not found|deleted|banned|不存在|已删除"],
    ["category_regex", "分类正则"], ["tag_regex", "标签包含正则"], ["exclude_tag_regex", "标签排除正则"],
  ];
  const RULE_NUM_FIELDS = [
    ["min_ratio", "最小分享率"], ["max_ratio", "最大分享率"],
    ["min_seeding_hours", "最少做种小时"], ["min_added_hours", "最少添加小时"],
    ["min_size_gb", "最小体积 GB"], ["max_size_gb", "最大体积 GB"],
    ["max_upspeed_kbps", "最大上传 KB/s（筛冷种）"], ["max_delete_per_run", "单轮上限（0 不限）"],
  ];
  const SORT_OPTIONS = [
    { title: "做种最久优先", value: "oldest_seeding" },
    { title: "体积最大优先", value: "largest_size" },
    { title: "上传最慢优先", value: "lowest_upspeed" },
    { title: "分享率最高优先", value: "highest_ratio" },
  ];
  const STATE_LABELS = {
    seeding: "做种中", paused: "已暂停", stalled: "做种停滞", error: "错误/死种",
    downloading: "下载中", other: "其他",
  };

  function splitList(value) {
    if (Array.isArray(value)) return value;
    return String(value || "").split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
  }
  function numOrNull(v) {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function toEditableRule(rule) {
    const r = Object.assign({}, rule || {});
    r.downloaders = Array.isArray(r.downloaders) ? r.downloaders.join(",") : String(r.downloaders || "");
    r.states = Array.isArray(r.states) ? r.states.join(",") : String(r.states || "");
    for (const [k] of RULE_NUM_FIELDS) r[k] = r[k] === null || r[k] === undefined ? "" : String(r[k]);
    for (const [k] of RULE_TEXT_FIELDS) r[k] = r[k] || "";
    r.enabled = r.enabled !== false;
    r.delete_files = r.delete_files !== false;
    r.require_transferred = r.require_transferred !== false;
    r.allow_incomplete = r.allow_incomplete === true;
    r.metric_logic = r.metric_logic === "any" ? "any" : "all";
    r.max_delete_per_run = r.max_delete_per_run === "0" ? "" : r.max_delete_per_run;
    if (!r.id) r.id = "rule_" + Math.random().toString(36).slice(2, 8);
    return r;
  }
  function fromEditableRule(rule) {
    const out = {};
    for (const [k] of RULE_TEXT_FIELDS) out[k] = String(rule[k] || "");
    for (const [k] of RULE_NUM_FIELDS) out[k] = numOrNull(rule[k]);
    out.id = rule.id || "";
    out.name = rule.name || "未命名规则";
    out.enabled = !!rule.enabled;
    out.delete_files = !!rule.delete_files;
    out.require_transferred = !!rule.require_transferred;
    out.allow_incomplete = !!rule.allow_incomplete;
    out.metric_logic = rule.metric_logic === "any" ? "any" : "all";
    out.downloaders = splitList(rule.downloaders);
    out.states = splitList(rule.states).map((s) => s.toLowerCase());
    out.max_delete_per_run = Math.max(0, Math.floor(Number(rule.max_delete_per_run) || 0));
    return out;
  }
  function fmtSpeed(v) {
    const n = Number(v || 0);
    if (n >= 1048576) return (n / 1048576).toFixed(2) + " MB/s";
    if (n >= 1024) return (n / 1024).toFixed(1) + " KB/s";
    return n.toFixed(0) + " B/s";
  }
  function fmtGb(v) {
    if (v === null || v === undefined || v === "") return "不可用";
    const n = Number(v);
    return Number.isFinite(n) ? n.toFixed(n >= 100 ? 1 : 2) + " GB" : "不可用";
  }

  const ScPage = defineComponent({
    name: "ScPage",
    props: { context: { type: Object, required: false } },
    setup() {
      ensureStyle();
      const RC = (name) => resolveComponent(name);
      const tab = ref("rules");
      const loading = ref(false);
      const message = reactive({ text: "", error: false });
      const overview = ref({ downloaders: [], errors: [] });
      const config = reactive({
        enabled: false, notify: true, cron: "*/30 * * * *", protect_tags: "",
        global_exclude_regex: "", only_completed: true, rules: [], disk_guard: {},
      });
      const templates = ref([]);
      const history = ref([]);
      const historyQuery = ref("");
      const result = ref(null);
      const dryFilter = ref("");
      const regex = reactive({ pattern: "", text: "", res: null, testing: false });
      const busy = reactive({ dry: false, run: false, save: false, load: false });
      const expandedRules = ref([]);
      const confirmRun = ref(false);
      const confirmClear = ref(false);

      function flash(text, isError) {
        message.text = text || "";
        message.error = !!isError;
      }

      function applyConfig(data) {
        if (!data) return;
        config.enabled = !!data.enabled;
        config.notify = data.notify !== false;
        config.cron = data.cron || "*/30 * * * *";
        config.protect_tags = Array.isArray(data.protect_tags) ? data.protect_tags.join(",") : String(data.protect_tags || "");
        config.global_exclude_regex = data.global_exclude_regex || "";
        config.only_completed = data.only_completed !== false;
        config.rules = (data.rules || []).map(toEditableRule);
        const g = data.disk_guard || {};
        config.disk_guard = {
          enabled: !!g.enabled,
          free_space_threshold_gb: g.free_space_threshold_gb ?? 50,
          target_free_space_gb: g.target_free_space_gb ?? 100,
          min_protect_hours: g.min_protect_hours ?? 72,
          sort_by: g.sort_by || "oldest_seeding",
          delete_files: g.delete_files !== false,
        };
      }

      async function loadAll() {
        loading.value = true;
        try {
          const [cfgRes, ovRes, tplRes, hisRes] = await Promise.all([
            get("config"), get("overview"), get("templates"), get("history"),
          ]);
          applyConfig(cfgRes && cfgRes.data);
          if (ovRes && ovRes.data) overview.value = { downloaders: ovRes.data.downloaders || [], errors: ovRes.data.errors || [] };
          templates.value = (tplRes && tplRes.data) || [];
          history.value = (hisRes && hisRes.data) || [];
        } catch (e) {
          flash("加载失败：" + String((e && e.message) || e), true);
        } finally {
          loading.value = false;
        }
      }
      async function refreshOverview() {
        try {
          const res = await get("overview");
          if (res && res.data) overview.value = { downloaders: res.data.downloaders || [], errors: res.data.errors || [] };
        } catch (e) { flash("刷新概况失败：" + String((e && e.message) || e), true); }
      }
      async function refreshAll() {
        busy.load = true;
        try {
          await Promise.all([loadAll(), refreshOverview()]);
        } finally { busy.load = false; }
      }
      async function saveConfig() {
        busy.save = true;
        try {
          const payload = {
            enabled: config.enabled,
            notify: config.notify,
            cron: config.cron,
            protect_tags: splitList(config.protect_tags),
            global_exclude_regex: config.global_exclude_regex,
            only_completed: config.only_completed,
            rules: config.rules.map(fromEditableRule),
            disk_guard: {
              enabled: !!config.disk_guard.enabled,
              free_space_threshold_gb: numOrNull(config.disk_guard.free_space_threshold_gb) ?? 0,
              target_free_space_gb: numOrNull(config.disk_guard.target_free_space_gb) ?? 0,
              min_protect_hours: numOrNull(config.disk_guard.min_protect_hours) ?? 0,
              sort_by: config.disk_guard.sort_by || "oldest_seeding",
              delete_files: config.disk_guard.delete_files !== false,
            },
          };
          const res = await post("config", payload);
          if (res && res.success) { applyConfig(res.data); flash(res.message || "配置已保存"); }
          else flash((res && res.message) || "配置保存失败", true);
        } catch (e) { flash("配置保存失败：" + String((e && e.message) || e), true); }
        finally { busy.save = false; }
      }
      async function importTemplate(tpl) {
        try {
          const res = await post("templates_import", { ids: [tpl.id] });
          if (res && res.success) { applyConfig(res.data); flash(res.message || "已导入"); }
          else flash((res && res.message) || "模板导入失败", true);
        } catch (e) { flash("模板导入失败：" + String((e && e.message) || e), true); }
      }
      async function runAction(kind) {
        if (kind === "dry") busy.dry = true; else busy.run = true;
        flash(kind === "dry" ? "正在干跑预览…" : "正在执行清理…");
        try {
          const res = await post(kind === "dry" ? "dry_run" : "run", {});
          result.value = (res && res.data) || null;
          flash((res && res.message) || (res && res.success ? "完成" : "失败"), !(res && res.success));
          tab.value = "preview";
          if (kind === "run") {
            const hisRes = await get("history");
            history.value = (hisRes && hisRes.data) || [];
          }
          await refreshOverview();
        } catch (e) { flash("执行失败：" + String((e && e.message) || e), true); }
        finally { busy.dry = false; busy.run = false; confirmRun.value = false; }
      }
      async function clearHistory() {
        try {
          const res = await del("history");
          history.value = [];
          confirmClear.value = false;
          flash((res && res.message) || "清理历史已清空");
        } catch (e) { flash("清空失败：" + String((e && e.message) || e), true); }
      }
      async function testRegex() {
        regex.testing = true;
        try {
          const res = await post("regex_test", { pattern: regex.pattern, text: regex.text });
          regex.res = { ok: !!(res && res.success), message: (res && res.message) || "", data: (res && res.data) || null };
        } catch (e) {
          regex.res = { ok: false, message: String((e && e.message) || e), data: null };
        } finally { regex.testing = false; }
      }
      function addRule() {
        const rule = toEditableRule({
          id: "rule_" + Date.now().toString(36), name: "新清理规则", enabled: true,
          delete_files: true, require_transferred: true, allow_incomplete: false,
          metric_logic: "all", states: "seeding,paused,stalled",
        });
        config.rules.push(rule);
        expandedRules.value = expandedRules.value.concat([rule.id]);
      }
      function copyRule(idx) {
        const src = config.rules[idx];
        const copy = toEditableRule(Object.assign({}, src, {
          id: "rule_" + Date.now().toString(36),
          name: (src.name || "未命名规则") + " 副本",
        }));
        config.rules.splice(idx + 1, 0, copy);
        expandedRules.value = expandedRules.value.concat([copy.id]);
      }
      function removeRule(idx) {
        const rule = config.rules[idx];
        if (typeof window !== "undefined" && typeof window.confirm === "function" && !window.confirm("确认删除规则「" + (rule.name || "") + "」？")) return;
        config.rules.splice(idx, 1);
      }

      const filteredHistory = computed(() => {
        const q = String(historyQuery.value || "").trim().toLowerCase();
        if (!q) return history.value;
        return history.value.filter((item) =>
          String(item.name || "").toLowerCase().includes(q) ||
          String(item.rule_name || "").toLowerCase().includes(q) ||
          String(item.reason || "").toLowerCase().includes(q)
        );
      });

      const resultRows = computed(() => {
        const r = result.value;
        if (!r) return [];
        const deleted = r.deleted || [];
        const failed = r.failed || [];
        const has = (list, item) => list.some((x) => x.hash === item.hash && x.downloader === item.downloader);
        return deleted.concat(failed).concat((r.candidates || []).filter((c) => !has(deleted, c) && !has(failed, c)));
      });
      const filteredResultRows = computed(() => {
        const q = String(dryFilter.value || "").trim().toLowerCase();
        if (!q) return resultRows.value;
        return resultRows.value.filter((item) =>
          String(item.name || "").toLowerCase().includes(q) ||
          String(item.rule_name || "").toLowerCase().includes(q) ||
          String(item.reason || "").toLowerCase().includes(q)
        );
      });
      function resultStatus(item) {
        const r = result.value || {};
        if ((r.deleted || []).some((d) => d.hash === item.hash && d.downloader === item.downloader)) return ["已删除", "success"];
        if ((r.failed || []).some((f) => f.hash === item.hash && f.downloader === item.downloader)) return ["失败", "error"];
        return ["命中", "warning"];
      }

      onMounted(() => { loadAll(); });

      /* ── Render helpers ───────────────────────────────────────── */
      function vbtn(props, text, icon) {
        const p = Object.assign({ size: "small", variant: "tonal", rounded: "lg" }, props || {});
        if (icon && !p.prependIcon) p.prependIcon = icon;
        const children = text === null || text === undefined ? undefined : { default: () => [String(text)] };
        return h(RC("VBtn"), p, children);
      }
      function vtext(model, key, label, opts) {
        const o = opts || {};
        return h(RC("VTextField"), Object.assign({
          modelValue: model[key] === undefined || model[key] === null ? "" : String(model[key]),
          "onUpdate:modelValue": (v) => { model[key] = v === null || v === undefined ? "" : v; },
          label, variant: "outlined", density: "compact", hideDetails: "auto",
        }, o.props || {}));
      }
      function vselect(value, options, label, onChange, opts) {
        const o = opts || {};
        return h(RC("VSelect"), Object.assign({
          modelValue: value, "onUpdate:modelValue": onChange,
          items: options, itemTitle: "title", itemValue: "value",
          label, variant: "outlined", density: "compact", hideDetails: "auto",
        }, o.props || {}));
      }
      function vswitch(model, key, label, desc) {
        return h(RC("VSwitch"), {
          modelValue: !!model[key],
          "onUpdate:modelValue": (v) => { model[key] = v; },
          label, color: "primary", density: "compact", hideDetails: "auto",
          messages: desc ? desc : undefined, persistentMessages: false,
        });
      }
      function toggleTile(model, key, title, desc) {
        const active = !!model[key];
        return h("div", { class: "seed-toggle-tile" + (active ? " is-active" : "") }, [
          h("div", { class: "seed-toggle-tile__top" }, [
            h("div", { class: "seed-toggle-tile__title" }, title),
            h(RC("VSwitch"), {
              modelValue: active, "onUpdate:modelValue": (v) => { model[key] = v; },
              color: "primary", density: "compact", hideDetails: true, "aria-label": title,
            }),
          ]),
          h("div", { class: "seed-toggle-tile__desc" }, desc),
        ]);
      }

      /* ── Topbar ───────────────────────────────────────────────── */
      function renderTopbar() {
        const guard = config.disk_guard || {};
        const tags = [];
        tags.push(h("span", {
          class: "seed-tag seed-tag--clickable" + (config.enabled ? " is-active" : ""), key: "cron",
          onClick: () => { tab.value = "rules"; },
        }, [
          h(RC("VIcon"), { icon: "mdi-calendar-clock", size: "13" }),
          h("span", null, config.enabled ? "巡检：" + (config.cron || "-") : "巡检已关闭"),
        ]));
        tags.push(h("span", {
          class: "seed-tag seed-tag--clickable", key: "rules",
          onClick: () => { tab.value = "rules"; },
        }, [
          h(RC("VIcon"), { icon: "mdi-format-list-checks", size: "13" }),
          h("span", null, "规则 " + config.rules.length),
        ]));
        tags.push(h("span", {
          class: "seed-tag seed-tag--clickable" + (guard.enabled ? " is-warning" : ""), key: "guard",
          onClick: () => { tab.value = "rules"; },
        }, [
          h(RC("VIcon"), { icon: "mdi-harddisk", size: "13" }),
          h("span", null, guard.enabled ? "保盘：<" + (guard.free_space_threshold_gb ?? 50) + "GB" : "保盘已关闭"),
        ]));
        return h("div", { class: "seed-topbar" }, [
          h("div", { class: "seed-topbar__left" }, [
            h("div", { class: "seed-topbar__icon" }, [h(RC("VIcon"), { icon: "mdi-broom", size: "20" })]),
            h("div", { class: "seed-topbar__heading" }, [
              h("div", { class: "seed-topbar__title-row" }, [h("h2", null, "保种管家")].concat(tags)),
            ]),
          ]),
          h("div", { class: "seed-topbar__actions" }, [
            vbtn({ variant: "text", size: "small", loading: busy.load, onClick: refreshAll, "aria-label": "刷新数据" }, null, "mdi-refresh"),
            vbtn({ variant: "tonal", size: "small", prependIcon: "mdi-flask-outline", loading: busy.dry, disabled: busy.dry || busy.run, onClick: () => runAction("dry") }, busy.dry ? "干跑中…" : "干跑预览", "mdi-flask-outline"),
            vbtn({ variant: "tonal", color: "warning", size: "small", prependIcon: "mdi-delete-sweep-outline", disabled: busy.run || busy.dry, onClick: () => { confirmRun.value = true; } }, busy.run ? "清理中…" : "立即清理", "mdi-delete-sweep-outline"),
          ]),
        ]);
      }

      /* ── Overview (downloaders) ───────────────────────────────── */
      function renderDownloaderCard(d, idx) {
        const isTr = String(d.type || "").toLowerCase().includes("transmission");
        const low = !!d.low_space;
        const spaceText = d.free_space_gb === null || d.free_space_gb === undefined ? "不可用" : d.free_space_gb + " GB";
        const totalText = d.total_space_gb === null || d.total_space_gb === undefined ? "不可用" : d.total_space_gb + " GB";
        return h("div", { class: "seed-dl-card", key: d.name || idx }, [
          h("div", { class: "seed-dl-card__head" }, [
            h("div", { class: "seed-dl-card__avatar " + (isTr ? "is-tr" : "is-qb") }, [
              h(RC("VIcon"), { icon: isTr ? "mdi-swap-horizontal" : "mdi-download-box-outline", size: "19" }),
            ]),
            h("div", { class: "seed-dl-card__identity" }, [
              h("div", { class: "seed-dl-card__name-line" }, [
                h("span", { class: "seed-dl-card__name", title: d.name || "" }, d.name || "-"),
                h("span", { class: "seed-chip" }, isTr ? "Transmission" : "qBittorrent"),
                low ? h("span", { class: "seed-status is-error" }, [h("i"), "低水位"]) : null,
              ]),
              h("div", { class: "seed-dl-card__meta" }, "任务 " + Number(d.torrent_count || 0) + " · 做种/暂停 " + Number(d.seeding_count || 0)),
            ]),
            h("span", { class: "seed-status " + (d.free_space_gb === null || d.free_space_gb === undefined ? "is-error" : low ? "is-error" : "is-success") }, [
              h("i"),
              d.free_space_gb === null || d.free_space_gb === undefined ? "不可用" : low ? "低水位" : "空间正常",
            ]),
          ]),
          h("div", { class: "seed-dl-card__stats" }, [
            h("div", { class: "seed-dl-counts" }, [
              h("span", null, ["任务 ", h("b", null, String(d.torrent_count || 0))]),
              h("span", { class: "seed-dot" }, "·"),
              h("span", null, ["做种 ", h("b", null, String(d.seeding_count || 0))]),
              h("span", { class: "seed-dot" }, "·"),
              h("span", null, "种子体积 " + fmtGb(d.total_size_gb)),
            ]),
          ]),
          h("div", { class: "seed-dl-card__stats" }, [
            h("span", null, ["剩余 ", h("b", null, spaceText), " / 共 ", h("b", null, totalText)]),
            h("span", { class: "seed-dl-card__speed" }, [
              h(RC("VIcon"), { icon: "mdi-arrow-down", size: "12", color: "primary" }),
              h("span", null, fmtSpeed(d.download_speed)),
              h(RC("VIcon"), { icon: "mdi-arrow-up", size: "12", color: "success" }),
              h("span", null, fmtSpeed(d.upload_speed)),
            ]),
          ]),
        ]);
      }
      function renderOverview() {
        const dls = overview.value.downloaders || [];
        const errs = overview.value.errors || [];
        const totalTasks = dls.reduce((acc, d) => acc + Number(d.torrent_count || 0), 0);
        const totalSeeding = dls.reduce((acc, d) => acc + Number(d.seeding_count || 0), 0);
        return h("section", { class: "seed-section" }, [
          h("div", { class: "seed-section__head" }, [
            h("div", { class: "seed-section__title" }, [
              h(RC("VIcon"), { icon: "mdi-server-network-outline", size: "17", color: "primary" }),
              h("span", null, "下载器实时概况"),
              h("span", { class: "seed-rule-text", style: { fontWeight: 400, marginLeft: "6px" } }, "空间按下载器接口或可访问路径实时读取"),
            ]),
            h("span", { class: "seed-counter", title: "任务 / 做种" }, [
              h(RC("VIcon"), { icon: "mdi-movie-open-outline", size: "14" }),
              h("span", null, "任务 " + totalTasks + " · 做种 " + totalSeeding),
            ]),
          ]),
          dls.length
            ? h("div", { class: "seed-dl-grid" }, dls.map(renderDownloaderCard))
            : h("div", { class: "seed-empty-box" }, [
                h(RC("VIcon"), { icon: "mdi-server-off", size: "34" }),
                h("div", { class: "text-subtitle-1 font-weight-bold" }, loading.value ? "正在加载下载器概况…" : "未发现可用下载器"),
                h("div", { class: "text-body-2 text-medium-emphasis mt-1" }, "请先在系统设置中启用 qBittorrent 或 Transmission 实例"),
              ]),
          errs.length ? h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact", class: "mt-3" }, { default: () => [errs.join("；")] }) : null,
        ]);
      }

      /* ── Rules tab ────────────────────────────────────────────── */
      function rulePanel(rule, idx) {
        const rc = {};
        for (const [k] of RULE_NUM_FIELDS) rc[k] = rule[k];
        for (const [k] of RULE_TEXT_FIELDS) rc[k] = rule[k];
        const title = h("div", { class: "seed-rule-panel__title" }, [
          h(RC("VIcon"), { icon: "mdi-format-list-checks", size: "17", color: rule.enabled === false ? undefined : "primary" }),
          h("span", { class: "seed-rule-panel__name" }, (idx + 1) + ". " + (rule.name || "未命名规则")),
          h("span", { class: "seed-mini-chip " + (rule.enabled === false ? "" : "is-success") }, rule.enabled === false ? "已停用" : "已启用"),
          h("span", { class: "seed-mini-chip is-info" }, rule.metric_logic === "any" ? "任一达标 OR" : "全部满足 AND"),
          rule.delete_files ? h("span", { class: "seed-mini-chip" }, "连同源文件删除") : null,
          rule.require_transferred ? h("span", { class: "seed-mini-chip" }, "仅已整理入库") : null,
          h("div", { class: "seed-rule-panel__actions" }, [
            vbtn({
              size: "x-small", variant: "text", prependIcon: "mdi-content-copy",
              onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); copyRule(idx); },
            }, "复制规则", "mdi-content-copy"),
            vbtn({
              size: "x-small", variant: "text", color: "error", prependIcon: "mdi-delete-outline",
              onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); removeRule(idx); },
            }, "删除规则", "mdi-delete-outline"),
          ]),
        ]);
        const fields = [];
        fields.push(h("div", { class: "seed-form-grid seed-form-grid--3", style: { marginBottom: "10px" } }, [
          vswitch(rule, "enabled", "启用规则"),
          vswitch(rule, "delete_files", "连同源文件删除"),
          vswitch(rule, "require_transferred", "仅已整理入库"),
          vswitch(rule, "allow_incomplete", "允许未完成任务"),
        ]));
        fields.push(h("div", { class: "seed-subhead", style: { marginBottom: "6px" } }, "基本条件"));
        fields.push(h("div", { class: "seed-form-grid seed-form-grid--2", style: { marginBottom: "10px" } }, [
          vtext(rule, "name", "规则名称"),
          vtext(rule, "downloaders", "限定下载器（空为全部）", { props: { placeholder: "留空表示全部下载器，多个用逗号分隔" } }),
          vselect(rule.metric_logic, [{ title: "全部满足 AND", value: "all" }, { title: "任一达标 OR", value: "any" }], "数值条件逻辑", (v) => { rule.metric_logic = v; }),
          vtext(rule, "states", "允许状态（空为不限）", { props: { placeholder: "seeding,paused,stalled" } }),
        ]));
        fields.push(h("div", { class: "seed-subhead", style: { marginBottom: "6px" } }, "数值达标条件"));
        fields.push(h("div", { class: "seed-form-grid seed-form-grid--2", style: { marginBottom: "10px" } },
          RULE_NUM_FIELDS.map(([k, label]) => vtext(rule, k, label, { props: { type: "number" } }))
        ));
        fields.push(h("div", { class: "seed-subhead", style: { marginBottom: "6px" } }, "正则匹配条件"));
        fields.push(h("div", { class: "seed-form-grid seed-form-grid--2" },
          RULE_TEXT_FIELDS.map(([k, label, placeholder]) => vtext(rule, k, label, { props: placeholder ? { placeholder } : {} }))
        ));
        const key = rule.id || String(idx);
        return h(RC("VExpansionPanel"), { key, value: key, class: "seed-rule-panel" }, {
          default: () => [
            h(RC("VExpansionPanelTitle"), { class: "py-2" }, { default: () => [title] }),
            h(RC("VExpansionPanelText"), null, { default: () => [h("div", { class: "seed-rule-detail" }, fields)] }),
          ],
        });
      }

      function renderRules() {
        const guard = config.disk_guard || {};
        return h("div", { class: "seed-config", style: { background: "transparent", gap: "12px", display: "flex", flexDirection: "column" } }, [
          /* 全局与调度 */
          h("div", { class: "seed-section-card" }, [
            h("div", { class: "seed-section-card__head" }, [
              h(RC("VIcon"), { icon: "mdi-tune-variant", size: "16", color: "primary" }),
              h("span", null, "全局与调度"),
            ]),
            h("div", { class: "seed-toggle-grid", style: { marginBottom: "10px" } }, [
              toggleTile(config, "enabled", "启用定时巡检", "按 Cron 周期扫描已启用下载器的做种任务并执行淘汰策略"),
              toggleTile(config, "notify", "清理汇总通知", "有种子被移除时通过系统通知渠道推送统计报告"),
              toggleTile(config, "only_completed", "仅清理已完成", "强制跳过下载中或未完成进度 100% 的种子"),
            ]),
            h("div", { class: "seed-form-grid seed-form-grid--2" }, [
              vtext(config, "cron", "巡检 Cron（例如 */30 * * * *）"),
              vtext(config, "global_exclude_regex", "全局排除名称正则（大小写不敏感）", { props: { placeholder: "例如：-(HDArea|EPiC|WiKi|FRDS)$" } }),
              vtext(config, "protect_tags", "全局保护标签（逗号分隔，命中永不删除）"),
            ]),
          ]),
          /* 清理规则 */
          h("div", { class: "seed-section-card" }, [
            h("div", { class: "seed-section-card__head" }, [
              h(RC("VIcon"), { icon: "mdi-format-list-checks", size: "16", color: "primary" }),
              h("span", null, "清理规则"),
              h("span", { class: "seed-rule-text", style: { fontWeight: 400, marginLeft: "4px" } }, "规则自上而下匹配，同一种子只命中一次；数值条件支持 AND / OR 切换。"),
              h("span", { style: { marginLeft: "auto" } }, [
                vbtn({ size: "small", variant: "tonal", color: "primary", prependIcon: "mdi-plus", onClick: addRule }, "添加规则", "mdi-plus"),
              ]),
            ]),
            config.rules.length
              ? h(RC("VExpansionPanels"), {
                  multiple: true,
                  modelValue: expandedRules.value,
                  "onUpdate:modelValue": (v) => { expandedRules.value = Array.isArray(v) ? v : (v ? [v] : []); },
                }, { default: () => config.rules.map(rulePanel) })
              : h("div", { class: "seed-empty-rules" }, [
                  h(RC("VIcon"), { icon: "mdi-format-list-bulleted", size: "32", style: { opacity: 0.4, marginBottom: "6px" } }),
                  h("div", { class: "text-subtitle-2 font-weight-bold" }, "暂无清理规则"),
                  h("div", { class: "seed-rule-text mt-1" }, "可点击右上角「添加规则」，或在「预设模板」中导入预设模板"),
                ]),
          ]),
          /* 低水位保盘 */
          h("div", { class: "seed-section-card" }, [
            h("div", { class: "seed-section-card__head" }, [
              h(RC("VIcon"), { icon: "mdi-harddisk", size: "16", color: "primary" }),
              h("span", null, "磁盘低水位应急保盘"),
              h("span", { class: "seed-rule-text", style: { fontWeight: 400, marginLeft: "4px" } }, "仅在剩余空间低于阈值时启动，仍强制校验已完成、已入库、无保护标签与最低保护时长。"),
            ]),
            h("div", { class: "seed-form-grid seed-form-grid--2", style: { marginBottom: "10px" } }, [
              vswitch(guard, "enabled", "启用保盘"),
              vswitch(guard, "delete_files", "应急淘汰时连同源文件删除（关闭则仅移除任务）"),
            ]),
            h("div", { class: "seed-form-grid seed-form-grid--2" }, [
              vtext(guard, "free_space_threshold_gb", "触发阈值：剩余空间低于 GB", { props: { type: "number" } }),
              vtext(guard, "target_free_space_gb", "恢复目标：预计剩余空间达到 GB", { props: { type: "number" } }),
              vtext(guard, "min_protect_hours", "最低做种保护时长（小时）", { props: { type: "number" } }),
              vselect(guard.sort_by, SORT_OPTIONS, "淘汰排序策略", (v) => { guard.sort_by = v || "oldest_seeding"; }),
            ]),
          ]),
          /* 底部操作 */
          h("div", { class: "seed-config__footer", style: { position: "static", border: "1px solid rgba(var(--v-theme-on-surface),0.08)", borderRadius: "12px", padding: "10px 14px" } }, [
            vbtn({ color: "primary", variant: "flat", prependIcon: "mdi-content-save-outline", loading: busy.save, disabled: busy.save, onClick: saveConfig }, busy.save ? "保存中…" : "保存配置", "mdi-content-save-outline"),
            vbtn({ variant: "text", prependIcon: "mdi-refresh", onClick: refreshAll }, "重新加载", "mdi-refresh"),
            h(RC("VSpacer")),
            h("span", { class: "seed-rule-text" }, "修改规则后建议先执行「干跑预览」确认命中范围"),
          ]),
        ]);
      }

      /* ── Templates tab ────────────────────────────────────────── */
      function renderTemplates() {
        const list = templates.value || [];
        return h("div", { class: "seed-section" }, [
          h(RC("VAlert"), { type: "info", variant: "tonal", density: "compact", class: "mb-3" }, {
            default: () => ["导入高频规则模板：已存在的同名模板不会重复导入；导入后建议先执行「干跑预览」确认命中范围。"],
          }),
          list.length
            ? h("div", { class: "seed-tpl-grid" }, list.map((tpl) => h("div", { class: "seed-tpl-card", key: tpl.id }, [
                h("div", { class: "seed-tpl-card__head", style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                  h(RC("VIcon"), { icon: "mdi-file-document-outline", size: "17", color: "primary" }),
                  h("strong", null, tpl.name || tpl.id),
                ]),
                h("div", { class: "seed-tpl-desc" }, tpl.description || ""),
                h("div", { style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                  vbtn({ variant: "tonal", color: "primary", prependIcon: "mdi-import", onClick: () => importTemplate(tpl) }, "导入此模板", "mdi-import"),
                ]),
              ])))
            : h("div", { class: "seed-empty-box" }, [
                h(RC("VIcon"), { icon: "mdi-file-document-outline", size: "32" }),
                h("div", { class: "text-body-2 text-medium-emphasis" }, "暂无可用的预设模板"),
              ]),
        ]);
      }

      /* ── Regex tab ────────────────────────────────────────────── */
      function renderRegex() {
        const r = regex.res;
        let out = null;
        if (r) {
          const data = r.data || {};
          const valid = r.ok && data.valid;
          out = h("div", { class: "seed-panel-box seed-regex-out" }, [
            h("div", { style: { fontSize: "13px", fontWeight: 600, color: valid ? "rgb(var(--v-theme-success))" : "rgb(var(--v-theme-error))" } },
              r.ok
                ? (valid ? (data.matched ? "匹配成功：" + (data.match || "") : "表达式合法，但未命中待测文本。") : "非法正则：" + (r.message || data.error || ""))
                : (r.message || "测试失败")),
            data.groups && data.groups.length ? h("div", { class: "seed-rule-text mt-1" }, "捕获组：" + data.groups.join(" | ")) : null,
          ]);
        }
        return h("div", { class: "seed-section" }, [
          h(RC("VAlert"), { type: "info", variant: "tonal", density: "compact", class: "mb-3" }, {
            default: () => ["正则表达式实时测试：后端使用 Python re 引擎，与实际清理规则完全一致；输入即自动测试。"],
          }),
          h("div", { class: "seed-section-card" }, [
            h("div", { class: "seed-form-grid seed-form-grid--2" }, [
              vtext(regex, "pattern", "正则表达式", { props: { placeholder: "unregistered|not registered|不存在" } }),
              vtext(regex, "text", "待测试文本", { props: { placeholder: "Tracker 返回：Unregistered torrent" } }),
            ]),
            h("div", { class: "seed-inline-actions mt-3" }, [
              vbtn({ variant: "flat", color: "primary", prependIcon: "mdi-play", loading: regex.testing, onClick: testRegex }, "立即测试", "mdi-play"),
            ]),
            out,
          ]),
        ]);
      }

      /* ── Preview / result tab ─────────────────────────────────── */
      function renderResult() {
        const r = result.value;
        if (!r) {
          return h("div", { class: "seed-section" }, [
            h("div", { class: "seed-empty-box" }, [
              h(RC("VIcon"), { icon: "mdi-flask-outline", size: "36" }),
              h("div", { class: "text-subtitle-1 font-weight-bold" }, "先模拟干跑，再执行清理"),
              h("div", { class: "text-body-2 text-medium-emphasis mt-1 mb-3", style: { maxWidth: "560px" } },
                "实时扫描已启用下载器的任务快照，完整校验保护标签、入库锁、多维规则与低水位保盘策略，不会调用删除接口。"),
              vbtn({ variant: "flat", color: "primary", prependIcon: "mdi-play-circle-outline", loading: busy.dry, disabled: busy.dry, onClick: () => runAction("dry") }, "开始模拟干跑", "mdi-play-circle-outline"),
            ]),
          ]);
        }
        const rows = filteredResultRows.value;
        const isDry = r.dry_run === true || r.success === true && r.dry_run !== false;
        return h("div", { class: "seed-section" }, [
          h("div", { class: "seed-panel-box", style: { display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" } }, [
            h("div", { class: "seed-inline-actions" }, [
              h("span", { class: "seed-status " + (r.success ? "is-success" : "is-error") }, [h("i"), r.success ? (isDry ? "干跑完成" : "清理完成") : "失败"]),
              h("span", { class: "seed-rule-text" }, r.message || ""),
              h("span", { class: "seed-counter" }, "扫描 " + Number(r.scanned_count || 0)),
              h("span", { class: "seed-counter" }, "命中 " + Number(r.candidate_count || 0)),
              h("span", { class: "seed-counter" }, "预计释放 " + Number(r.total_size_gb || 0) + " GB"),
              Number(r.deleted_count || (r.deleted || []).length || 0) > 0 ? h("span", { class: "seed-counter" }, "已删除 " + Number(r.deleted_count || (r.deleted || []).length)) : null,
              Number(r.failed_count || (r.failed || []).length || 0) > 0 ? h("span", { class: "seed-counter" }, "失败 " + Number(r.failed_count || (r.failed || []).length)) : null,
            ]),
            h("div", { class: "seed-inline-actions" }, [
              h("div", { class: "seed-history-search" }, [
                h(RC("VTextField"), {
                  modelValue: dryFilter.value, "onUpdate:modelValue": (v) => { dryFilter.value = v || ""; },
                  placeholder: "筛选种子或规则...", prependInnerIcon: "mdi-magnify", variant: "outlined", density: "compact", hideDetails: "auto", clearable: true,
                }),
              ]),
              vbtn({ variant: "tonal", prependIcon: "mdi-refresh", loading: busy.dry, onClick: () => runAction("dry") }, "重新干跑", "mdi-refresh"),
            ]),
          ]),
          r.errors && r.errors.length ? h(RC("VAlert"), { type: "error", variant: "tonal", density: "compact", class: "mb-2" }, { default: () => [r.errors.join("；")] }) : null,
          rows.length
            ? h("div", { class: "seed-table-card" }, [
                h(RC("VTable"), { hover: true, density: "compact" }, {
                  default: () => [
                    h("thead", null, [h("tr", null, ["状态", "规则", "下载器", "种子名称", "体积 GB", "做种小时", "命中原因"].map((t) => h("th", { key: t }, t)))]),
                    h("tbody", null, rows.map((item, idx) => {
                      const st = resultStatus(item);
                      return h("tr", { key: (item.hash || "") + idx }, [
                        h("td", { class: "col-nowrap" }, [h("span", { class: "seed-status " + (st[1] === "error" ? "is-error" : st[1] === "success" ? "is-success" : "") }, [h("i"), st[0]])]),
                        h("td", { class: "col-nowrap" }, [h("span", { class: "rule-name-text" }, item.rule_name || "-")]),
                        h("td", { class: "col-nowrap" }, [h("span", { class: "nowrap-text" }, item.downloader || "-")]),
                        h("td", { class: "col-torrent" }, [h("span", { class: "torrent-name", title: item.name || "" }, item.name || "-")]),
                        h("td", { class: "col-num" }, String(item.size_gb ?? "-")),
                        h("td", { class: "col-num" }, String(item.seeding_hours ?? "-")),
                        h("td", { class: "reason-text" }, (item.reason || "") + (item.error ? " · " + item.error : "")),
                      ]);
                    })),
                  ],
                }),
              ])
            : h("div", { class: "seed-empty-box" }, [
                h(RC("VIcon"), { icon: "mdi-check-decagram-outline", size: "32" }),
                h("div", { class: "text-subtitle-2 font-weight-bold" }, dryFilter.value ? "没有匹配当前筛选条件的候选种子" : "没有种子命中清理条件"),
                h("div", { class: "seed-rule-text mt-1" }, dryFilter.value ? "可清空筛选关键词查看全部结果" : "当前所有做种任务均处于安全保留状态"),
                dryFilter.value ? h("div", { class: "mt-3" }, [vbtn({ variant: "tonal", onClick: () => { dryFilter.value = ""; } }, "重置筛选", null)]) : null,
              ]),
        ]);
      }

      /* ── History tab ──────────────────────────────────────────── */
      function renderHistory() {
        const list = filteredHistory.value;
        return h("div", { class: "seed-section" }, [
          h("div", { class: "seed-section__head" }, [
            h("div", { class: "seed-section__title" }, [
              h(RC("VIcon"), { icon: "mdi-history", size: "17", color: "primary" }),
              h("span", null, "清理记录"),
              h("span", { class: "seed-rule-text", style: { fontWeight: 400, marginLeft: "6px" } }, "最近 " + history.value.length + " 条"),
            ]),
            h("div", { class: "seed-inline-actions" }, [
              h("div", { class: "seed-history-search" }, [
                h(RC("VTextField"), {
                  modelValue: historyQuery.value, "onUpdate:modelValue": (v) => { historyQuery.value = v || ""; },
                  placeholder: "筛选种子或规则...", prependInnerIcon: "mdi-magnify", variant: "outlined", density: "compact", hideDetails: "auto", clearable: true,
                }),
              ]),
              vbtn({ variant: "tonal", color: "error", prependIcon: "mdi-delete-sweep-outline", disabled: !history.value.length, onClick: () => { confirmClear.value = true; } }, "清空历史", "mdi-delete-sweep-outline"),
            ]),
          ]),
          list.length
            ? h("div", { class: "seed-table-card" }, [
                h(RC("VTable"), { hover: true, density: "compact" }, {
                  default: () => [
                    h("thead", null, [h("tr", null, ["时间", "状态", "规则", "下载器", "种子名称", "体积 GB", "原因"].map((t) => h("th", { key: t }, t)))]),
                    h("tbody", null, list.map((item, idx) => h("tr", { key: idx }, [
                      h("td", { class: "col-time" }, [h("span", { class: "time-text" }, item.time || "-")]),
                      h("td", { class: "col-nowrap" }, [h("span", { class: "seed-status " + (item.status === "success" ? "is-success" : "is-error") }, [h("i"), item.status === "success" ? "成功" : "失败"])]),
                      h("td", { class: "col-nowrap" }, [h("span", { class: "rule-name-text" }, item.rule_name || "-")]),
                      h("td", { class: "col-nowrap" }, [h("span", { class: "nowrap-text" }, item.downloader || "-")]),
                      h("td", { class: "col-torrent" }, [h("span", { class: "torrent-name", title: item.name || "" }, item.name || "-")]),
                      h("td", { class: "col-num" }, String(item.size_gb ?? "-")),
                      h("td", { class: "reason-text" }, (item.reason || "") + (item.error ? " · " + item.error : "")),
                    ]))),
                  ],
                }),
              ])
            : h("div", { class: "seed-empty-box" }, [
                h(RC("VIcon"), { icon: "mdi-history", size: "32" }),
                h("div", { class: "text-subtitle-2 font-weight-bold" }, history.value.length ? "未匹配到相关历史记录" : "暂无清理历史记录"),
                h("div", { class: "seed-rule-text mt-1" }, history.value.length ? "可调整搜索关键词查看其他记录" : "执行清理后，命中的种子删除记录会展示在这里"),
                historyQuery.value ? h("div", { class: "mt-3" }, [vbtn({ variant: "tonal", onClick: () => { historyQuery.value = ""; } }, "重置筛选", null)]) : null,
              ]),
        ]);
      }

      /* ── Dialogs ──────────────────────────────────────────────── */
      function confirmDialogs() {
        return [
          h(RC("VDialog"), {
            modelValue: confirmRun.value, maxWidth: 560, width: "calc(100vw - 32px)",
            "onUpdate:modelValue": (v) => { confirmRun.value = v; },
          }, {
            default: () => [h(RC("VCard"), { class: "seed-dialog", style: { padding: 0 } }, {
              default: () => [
                h("div", { class: "seed-dialog__header" }, [
                  h("div", { style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                    h(RC("VIcon"), { icon: "mdi-alert-outline", size: "20", color: "warning" }),
                    h("span", null, "确认立即执行真实清理？"),
                  ]),
                  vbtn({ variant: "text", size: "small", onClick: () => { confirmRun.value = false; }, "aria-label": "关闭" }, null, "mdi-close"),
                ]),
                h("div", { class: "seed-dialog__body" }, [
                  h(RC("VAlert"), { type: "warning", variant: "tonal", density: "compact" }, {
                    default: () => ["将按当前启用规则直接删除命中的下载器任务；开启「连同源文件删除」的规则所删数据不可恢复。建议执行前先通过「干跑预览」核对命中列表。"],
                  }),
                ]),
                h("div", { class: "seed-dialog__footer", style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                  h(RC("VSpacer")),
                  vbtn({ variant: "text", onClick: () => { confirmRun.value = false; } }, "取消", null),
                  vbtn({ variant: "flat", color: "error", prependIcon: "mdi-delete-outline", loading: busy.run, onClick: () => runAction("run") }, "确认清理", "mdi-delete-outline"),
                ]),
              ],
            })],
          }),
          h(RC("VDialog"), {
            modelValue: confirmClear.value, maxWidth: 480, width: "calc(100vw - 32px)",
            "onUpdate:modelValue": (v) => { confirmClear.value = v; },
          }, {
            default: () => [h(RC("VCard"), { class: "seed-dialog", style: { padding: 0 } }, {
              default: () => [
                h("div", { class: "seed-dialog__header" }, [
                  h("div", { style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                    h(RC("VIcon"), { icon: "mdi-history", size: "20", color: "primary" }),
                    h("span", null, "清空清理历史"),
                  ]),
                  vbtn({ variant: "text", size: "small", onClick: () => { confirmClear.value = false; }, "aria-label": "关闭" }, null, "mdi-close"),
                ]),
                h("div", { class: "seed-dialog__body" }, [
                  h("div", { class: "seed-rule-text" }, "仅清空插件内的历史审计记录，不影响下载器任务或媒体库文件。"),
                ]),
                h("div", { class: "seed-dialog__footer", style: { display: "flex", alignItems: "center", gap: "8px" } }, [
                  h(RC("VSpacer")),
                  vbtn({ variant: "text", onClick: () => { confirmClear.value = false; } }, "取消", null),
                  vbtn({ variant: "flat", color: "error", onClick: clearHistory }, "确认清空", null),
                ]),
              ],
            })],
          }),
        ];
      }

      const tabs = [
        { key: "rules", label: "规则配置", icon: "mdi-tune-variant" },
        { key: "templates", label: "预设模板", icon: "mdi-file-document-multiple-outline" },
        { key: "regex", label: "正则测试", icon: "mdi-regex" },
        { key: "preview", label: "干跑预览", icon: "mdi-flask-outline" },
        { key: "history", label: "清理记录", icon: "mdi-history" },
      ];

      return () => h("div", { class: "seed-page" }, [
        renderTopbar(),
        message.text
          ? h(RC("VAlert"), {
              type: message.error ? "error" : "success", variant: "tonal", density: "compact",
              closable: true, class: "mb-3", onClickClose: () => { message.text = ""; },
            }, { default: () => [message.text] })
          : null,
        tab.value === "rules" ? renderOverview() : null,
        h("div", { class: "seed-tabs-wrap" }, [
          h(RC("VTabs"), {
            modelValue: tab.value,
            "onUpdate:modelValue": (v) => { if (v) tab.value = v; },
            color: "primary", density: "compact", showArrows: true,
          }, {
            default: () => tabs.map((t) => h(RC("VTab"), { key: t.key, value: t.key, prependIcon: t.icon }, { default: () => [t.label] })),
          }),
        ]),
        tab.value === "rules" ? renderRules()
          : tab.value === "templates" ? renderTemplates()
          : tab.value === "regex" ? renderRegex()
          : tab.value === "preview" ? renderResult()
          : renderHistory(),
        confirmDialogs(),
      ]);
    },
  });

  const ScPanel = defineComponent({
    name: "ScPanel",
    props: { context: { type: Object, required: false } },
    setup() {
      return () => h("div", { style: { padding: "4px 2px" } }, [h(ScPage, {})]);
    },
  });

  sdk.registerPage({
    pluginId: PLUGIN_ID,
    route: "plugin-" + PLUGIN_ID,
    title: "保种管家",
    icon: "mdi-broom",
    section: "tools",
    order: 38,
    component: ScPage,
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "seedcleaner-overview",
    order: 38,
    component: ScPanel,
  });
}
