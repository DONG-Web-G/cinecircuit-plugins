// CineCircuit frontend extension for 后宫管理系统 (nexusinvitee).
// Port of madrays/MoviePilot-Plugins plugins.v3/nexusinvitee detail page & dashboard.
export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, onUnmounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "nexusinvitee";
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
      if (typeof onUnmounted === "function") {
        onUnmounted(() => {
          if (mq.removeEventListener) mq.removeEventListener("change", onChange);
          else if (mq.removeListener) mq.removeListener(onChange);
        });
      }
    }
    return mobile;
  }

  const CSS = `
.ni-root{display:flex;flex-direction:column;gap:12px}
.ni-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ni-card{border-radius:10px}
.ni-card .v-card-text{padding:12px 8px;text-align:center}
.ni-card-title{font-size:12px;opacity:.75;margin-bottom:4px}
.ni-card-value{font-size:22px;font-weight:700;line-height:1.2}
.ni-warn .ni-card-value,.ni-warn .ni-card-title{color:rgb(var(--v-theme-warning))}
.ni-danger .ni-card-value,.ni-danger .ni-card-title{color:rgb(var(--v-theme-error))}
.ni-muted .ni-card-value,.ni-muted .ni-card-title{opacity:.65}
.ni-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.ni-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ni-presc{display:flex;flex-direction:column;gap:8px}
.ni-presc-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ni-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:12px;background:rgba(var(--v-theme-on-surface),.07)}
.ni-site{border-radius:10px}
.ni-site-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ni-site-name{font-size:15px;font-weight:700}
.ni-site-reason{font-size:12px;opacity:.8;overflow-wrap:anywhere}
.ni-site-stats{font-size:12px;opacity:.8;margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 12px}
.ni-table-wrap{overflow-x:auto;border-radius:8px;margin-top:6px}
.ni-table{width:100%;border-collapse:collapse;min-width:980px;font-size:12px}
.ni-table th{white-space:nowrap;text-align:left;font-weight:700;padding:6px 8px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.18)}
.ni-table td{padding:5px 8px;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08);vertical-align:middle}
.ni-nowrap{white-space:nowrap}
.ni-green{color:rgb(var(--v-theme-success))}
.ni-warning{color:rgb(var(--v-theme-warning))}
.ni-error{color:rgb(var(--v-theme-error))}
.ni-grey{opacity:.6}
.ni-empty{text-align:center;padding:22px;opacity:.7;font-size:13px}
.ni-meta{font-size:12px;opacity:.65;text-align:right}
.ni-fill{height:100%;min-height:0}
.ni-fill .ni-fixed{flex:0 0 auto;display:flex;flex-direction:column;gap:10px}
.ni-fill .ni-scroll{flex:1 1 auto;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:10px;padding-right:2px}
.ni-fill .ni-scroll > *{flex:0 0 auto}
.ni-fill .ni-scroll{scrollbar-width:thin;scrollbar-color:rgba(var(--v-theme-on-surface),.38) transparent}
.ni-fill .ni-scroll::-webkit-scrollbar{width:9px;height:9px}
.ni-fill .ni-scroll::-webkit-scrollbar-track{background:rgba(var(--v-theme-on-surface),.06);border-radius:6px}
.ni-fill .ni-scroll::-webkit-scrollbar-thumb{background:rgba(var(--v-theme-on-surface),.38);border-radius:6px;border:2px solid transparent;background-clip:padding-box}
.ni-dash{display:flex;flex-direction:column;gap:8px;padding:4px 2px}
@media(max-width:700px){.ni-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){
  .ni-root{gap:8px}
  .ni-toolbar{gap:6px;align-items:center;flex-wrap:nowrap}
  .ni-statusline{flex:1 1 auto;min-width:0;font-size:11.5px;line-height:1.35;color:rgba(var(--v-theme-on-surface),.72);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .ni-toolbar .ni-actions{width:auto;flex:0 0 auto;gap:6px;flex-wrap:nowrap}
  .ni-cards{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
  .ni-card{border-radius:8px}
  .ni-card .v-card-text{padding:8px 2px}
  .ni-card-title{font-size:10.5px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ni-card-value{font-size:18px}
  .ni-presc{gap:6px}
  .ni-presc-head{gap:4px 6px}
  .ni-presc-head strong{font-size:13px!important}
  .ni-pill{font-size:11px;padding:2px 8px}
  .ni-site-head{gap:6px}
  .ni-site-name{font-size:14px}
  .ni-site .v-card-text{padding:10px}
  .ni-site-reason{font-size:11.5px}
  .ni-site-stats{gap:2px 8px;font-size:11.5px;margin-top:2px}
  .ni-table-wrap{margin-top:4px;overflow-x:visible}
  .ni-table--invitees{min-width:0!important;width:100%}
  .ni-table--invitees thead{display:none}
  .ni-table--invitees,.ni-table--invitees tbody,.ni-table--invitees tr,.ni-table--invitees td{display:block;width:100%}
  .ni-table--invitees tr{padding:6px 0;border-bottom:1px solid rgba(var(--v-theme-on-surface),.08)}
  .ni-table--invitees tr:last-child{border-bottom:0}
  .ni-table--invitees td{display:flex;gap:8px;padding:2px 0;border:0;white-space:normal!important;font-size:12px;line-height:1.4;overflow-wrap:anywhere}
  .ni-table--invitees td::before{content:attr(data-label);flex:0 0 74px;color:rgba(var(--v-theme-on-surface),.58)}
  .ni-table--presc{min-width:0!important;width:100%;table-layout:fixed}
  .ni-table--presc td{white-space:normal!important;overflow-wrap:anywhere;padding:5px 6px}
  .ni-table--presc td:first-child{width:36%}
  .ni-table--presc td:nth-child(2){width:20%}
  .ni-table--presc td:nth-child(3){width:44%}
  .ni-meta{text-align:left}
  .ni-empty{padding:16px 10px}
  .ni-dash{padding:0}
}
`;

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("ni-style")) return;
    const el = document.createElement("style");
    el.id = "ni-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  function textOf(value, fallback) {
    if (value === null || value === undefined) return fallback === undefined ? "—" : fallback;
    const s = String(value).trim();
    return s || (fallback === undefined ? "—" : fallback);
  }

  function safeUrl(u) {
    const s = String(u || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function healthClass(invitee) {
    const health = invitee && invitee.ratio_health;
    if (health === "excellent" || health === "good") return "ni-green";
    if (health === "warning") return "ni-warning";
    if (health === "danger") return "ni-error";
    return "ni-grey";
  }

  const INVITEE_HEADERS = ["用户名", "邮箱", "上传量", "下载量", "分享率", "做种数", "做种体积", "加成", "最后报告", "状态"];

  function renderInvitees(invitees) {
    if (!Array.isArray(invitees) || !invitees.length) {
      return h("div", { class: "ni-empty" }, "暂无后宫成员数据");
    }
    const head = h("thead", null, [
      h("tr", null, INVITEE_HEADERS.map((name) => h("th", { key: name }, name))),
    ]);
    const body = h("tbody", null, invitees.map((it, idx) => {
      const disabled = String(it.enabled || "").toLowerCase() === "no";
      const statusText = disabled ? "已禁用" : textOf(it.status, "正常");
      const profileUrl = safeUrl(it.profile_url);
      const cols = [
        { label: INVITEE_HEADERS[0], class: "ni-nowrap", content: profileUrl
          ? h("a", { href: profileUrl, target: "_blank", rel: "noopener noreferrer", style: { color: "inherit", textDecoration: "underline" } }, textOf(it.username))
          : textOf(it.username) },
        { label: INVITEE_HEADERS[1], class: "ni-nowrap", content: textOf(it.email) },
        { label: INVITEE_HEADERS[2], class: "ni-nowrap", content: textOf(it.uploaded) },
        { label: INVITEE_HEADERS[3], class: "ni-nowrap", content: textOf(it.downloaded) },
        { label: INVITEE_HEADERS[4], class: "ni-nowrap " + healthClass(it), content: textOf(it.ratio) },
        { label: INVITEE_HEADERS[5], class: "ni-nowrap", content: textOf(it.seeding) },
        { label: INVITEE_HEADERS[6], class: "ni-nowrap", content: textOf(it.seeding_size) },
        { label: INVITEE_HEADERS[7], class: "ni-nowrap", content: textOf(it.seed_bonus !== undefined ? it.seed_bonus : (it.bonus !== undefined ? it.bonus : it.magic)) },
        { label: INVITEE_HEADERS[8], class: "ni-nowrap", content: textOf(it.last_seed_report !== undefined ? it.last_seed_report : it.last_report) },
        { label: INVITEE_HEADERS[9], class: "ni-nowrap " + (disabled ? "ni-error" : "ni-green"), content: statusText },
      ];
      return h("tr", { key: (it.username || "") + "-" + idx }, cols.map((col, ci) => h("td", { key: "c" + ci, class: col.class, "data-label": col.label }, col.content)));
    }));
    return h("div", { class: "ni-table-wrap" }, [h("table", { class: "ni-table ni-table--invitees" }, [head, body])]);
  }

  function statusChip(canInvite, error) {
    const RC = resolveComponent;
    if (error) return h(RC("VChip"), { size: "x-small", color: "error", variant: "tonal" }, { default: () => ["获取失败"] });
    if (canInvite) return h(RC("VChip"), { size: "x-small", color: "success", variant: "tonal" }, { default: () => ["可邀请"] });
    return h(RC("VChip"), { size: "x-small", color: "grey", variant: "tonal" }, { default: () => ["不可邀请"] });
  }

  function renderSite(site) {
    const RC = resolveComponent;
    const siteUrl = safeUrl(site.url);
    const statsParts = [
      "永久邀请 " + (site.permanent_count || 0),
      "临时邀请 " + (site.temporary_count || 0),
      "后宫成员 " + (site.invite_count || 0),
    ];
    if (site.low_ratio) statsParts.push("低分享率 " + site.low_ratio);
    if (site.banned) statsParts.push("已禁用 " + site.banned);
    if (site.no_data) statsParts.push("无数据 " + site.no_data);
    const extraParts = [];
    if (site.is_mteam) {
      if (site.user_role) extraParts.push("用户等级 " + site.user_role);
      if (site.bonus) extraParts.push("魔力值 " + Number(site.bonus).toFixed(1));
      if (site.mt_buyable) extraParts.push("可购买临时邀请 " + site.mt_buyable);
    } else if (site.bonus) {
      extraParts.push("魔力值 " + Number(site.bonus).toFixed(1));
      if (site.can_buy_permanent) extraParts.push("可购买永久 " + site.can_buy_permanent);
      if (site.can_buy_temporary) extraParts.push("可购买临时 " + site.can_buy_temporary);
    }
    return h(RC("VCard"), { variant: "outlined", rounded: "lg", class: "ni-site", key: site.site }, {
      default: () => [
        h(RC("VCardText"), null, {
          default: () => [
            h("div", { class: "ni-site-head" }, [
              h("span", { class: "ni-site-name" }, site.site),
              statusChip(site.can_invite, site.error),
              siteUrl ? h("a", { href: siteUrl, target: "_blank", rel: "noopener noreferrer", style: { fontSize: "12px", color: "inherit", textDecoration: "underline" } }, "打开站点") : null,
              site.last_update ? h("span", { class: "ni-pill" }, "更新 " + site.last_update) : null,
            ]),
            site.reason ? h("div", { class: "ni-site-reason", style: { marginTop: "4px" } }, "说明：" + site.reason) : null,
            h("div", { class: "ni-site-stats" }, statsParts.map((t, i) => h("span", { key: "s" + i }, t))),
            extraParts.length ? h("div", { class: "ni-site-stats" }, extraParts.map((t, i) => h("span", { key: "e" + i }, t))) : null,
            site.is_mteam ? h("div", { class: "ni-site-stats", style: { opacity: 0.7 } }, "M-Team 每 80000 魔力可购买一个临时邀请") : null,
            renderInvitees(site.invitees),
          ],
        }),
      ],
    });
  }

  const NiView = defineComponent({
    name: "NiView",
    props: { compact: { type: Boolean, default: false }, scrollBody: { type: Boolean, default: false } },
    setup(props) {
      const RC = resolveComponent;
      const mobile = useMobile(640);
      const loading = ref(false);
      const refreshing = ref(false);
      const error = ref("");
      const message = ref("");
      const payload = ref({});
      let pollTimer = null;
      let pollResolve = null;
      let disposed = false;

      const summary = computed(() => payload.value.summary || {});
      const sites = computed(() => Array.isArray(payload.value.sites) ? payload.value.sites : []);
      const prescription = computed(() => payload.value.prescription || { total: {}, details: [] });
      const dataRefreshing = computed(() => !!payload.value.refreshing);

      function cancelPoll() {
        if (pollTimer) {
          clearTimeout(pollTimer);
          pollTimer = null;
        }
        if (pollResolve) {
          const resolve = pollResolve;
          pollResolve = null;
          resolve();
        }
      }

      function sleep(ms) {
        return new Promise((resolve) => {
          if (disposed) {
            resolve();
            return;
          }
          pollResolve = resolve;
          pollTimer = setTimeout(() => {
            pollTimer = null;
            pollResolve = null;
            resolve();
          }, ms);
        });
      }

      async function load(silent) {
        if (disposed) return;
        if (!silent) loading.value = true;
        try {
          const res = await api("page", { method: "GET" });
          if (disposed) return;
          payload.value = (res && res.data) || {};
          refreshing.value = !!payload.value.refreshing;
          error.value = payload.value.last_error || "";
        } catch (e) {
          if (!disposed && !silent) error.value = String((e && e.message) || e || "加载失败");
        } finally {
          if (!disposed && !silent) loading.value = false;
        }
      }

      async function doRefresh() {
        if (refreshing.value || disposed) return;
        refreshing.value = true;
        error.value = "";
        message.value = "已提交刷新任务…";
        try {
          const res = await api("refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          if (disposed) return;
          if (res && res.success === false) {
            message.value = "";
            error.value = res.message || "刷新失败";
            return;
          }
          message.value = (res && res.message) || "已开始刷新";
          const started = Date.now();
          for (let i = 0; i < 70; i++) {
            await sleep(1500);
            if (disposed) return;
            await load(true);
            if (disposed) return;
            if (!refreshing.value) break;
            if (Date.now() - started > 105000) break;
          }
          if (!disposed) {
            message.value = "" + new Date().toLocaleTimeString() + " 已更新";
          }
        } catch (e) {
          if (!disposed) {
            message.value = "";
            error.value = String((e && e.message) || e || "刷新失败");
          }
        } finally {
          if (!disposed) refreshing.value = false;
        }
      }

      async function copyPrescription() {
        const text = payload.value.prescription_text || "";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            message.value = "药单已复制";
            return;
          }
        } catch (e) { /* 非安全上下文回退 execCommand */ }
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand && document.execCommand("copy");
          document.body.removeChild(ta);
          message.value = ok ? "药单已复制" : "复制失败，请手动选择文本复制";
        } catch (e) {
          message.value = "复制失败，请手动选择文本复制";
        }
      }

      onMounted(() => { ensureStyle(); load(false); });
      if (typeof onUnmounted === "function") {
        onUnmounted(() => {
          disposed = true;
          cancelPoll();
        });
      }

      function renderCards() {
        const s = summary.value;
        const items = [
          { title: "站点数量", value: s.sites || 0, cls: "" },
          { title: "后宫成员", value: s.invitees || 0, cls: "" },
          { title: "永久邀请", value: s.permanent || 0, cls: "" },
          { title: "临时邀请", value: s.temporary || 0, cls: "" },
          { title: "低分享率", value: s.low_ratio || 0, cls: "ni-warn" },
          { title: "已禁用", value: s.banned || 0, cls: "ni-danger" },
          { title: "无数据", value: s.no_data || 0, cls: "ni-muted" },
        ];
        return h("div", { class: "ni-cards" }, items.map((it) => h(RC("VCard"), { key: it.title, variant: "tonal", class: "ni-card " + it.cls }, {
          default: () => [
            h(RC("VCardText"), null, {
              default: () => [
                h("div", { class: "ni-card-title" }, it.title),
                h("div", { class: "ni-card-value" }, String(it.value)),
              ],
            }),
          ],
        })));
      }

      function renderPrescription() {
        const presc = prescription.value || {};
        const total = presc.total || {};
        const details = Array.isArray(presc.details) ? presc.details : [];
        const rows = details.length ? details.map((d) => h("tr", { key: d.site }, [
          h("td", null, d.site),
          h("td", { class: "ni-nowrap" }, d.error ? "获取失败" : String(d.remain || 0)),
          h("td", { class: "ni-nowrap" }, d.error ? d.error : String(d.can_buy || 0)),
        ])) : [h("tr", { key: "__empty" }, [h("td", { colspan: 3, class: "ni-empty" }, "暂无药单数据")])];
        return h(RC("VCard"), { variant: "outlined", rounded: "lg" }, {
          default: () => [
            h(RC("VCardText"), null, {
              default: () => [
                h("div", { class: "ni-presc" }, [
                  h("div", { class: "ni-presc-head" }, [
                    h("strong", { style: { fontSize: "14px" } }, "药单信息"),
                    h("span", { class: "ni-pill" }, "总剩余: " + (total.remain || 0)),
                    h("span", { class: "ni-pill" }, "总可购买: " + (total.can_buy || 0)),
                    total.failed ? h("span", { class: "ni-pill ni-error" }, "失败: " + total.failed) : null,
                    h(RC("VBtn"), { size: "x-small", variant: "tonal", prependIcon: "mdi-content-copy", onClick: copyPrescription }, { default: () => ["复制药单"] }),
                    h(RC("VBtn"), { size: "x-small", variant: "tonal", prependIcon: "mdi-refresh", loading: refreshing.value, disabled: refreshing.value, onClick: () => load(false) }, { default: () => ["重新加载"] }),
                  ]),
                  h("div", { class: "ni-table-wrap" }, [
                    h("table", { class: "ni-table ni-table--presc", style: { minWidth: "420px" } }, [
                      h("thead", null, [h("tr", null, [h("th", null, "站点"), h("th", null, "剩余"), h("th", null, "可购买")])]),
                      h("tbody", null, rows),
                    ]),
                  ]),
                ]),
              ],
            }),
          ],
        });
      }

      function headerBlock() {
        const s = summary.value;
        const refreshBtn = h(RC("VBtn"), { size: "small", variant: "flat", color: "primary", rounded: "lg", prependIcon: "mdi-refresh", loading: refreshing.value || dataRefreshing.value, disabled: refreshing.value || dataRefreshing.value, onClick: doRefresh }, { default: () => ["刷新数据"] });
        const statusText = "共 " + (s.sites || 0) + " 个站点，最后更新: " + (payload.value.last_update || "未刷新");
        return [
          h(RC("VCardText"), { style: { flex: "0 0 auto", display: "flex", flexDirection: "column", gap: mobile.value ? "8px" : "10px", padding: mobile.value ? "8px 10px 0" : undefined } }, {
            default: () => [
              mobile.value
                ? h("div", { class: "ni-toolbar" }, [
                    h("div", { class: "ni-statusline" }, statusText),
                    h("div", { class: "ni-actions" }, [
                      message.value ? h("span", { style: { fontSize: "11px", opacity: .75, whiteSpace: "nowrap" } }, message.value) : null,
                      refreshBtn,
                    ]),
                  ])
                : h("div", { class: "ni-toolbar" }, [
                    h("div", { class: "ni-actions" }, [
                      h(RC("VAlert"), { type: "info", variant: "tonal", density: "compact", style: { flex: "1 1 auto" } }, {
                        default: () => [statusText],
                      }),
                    ]),
                    h("div", { class: "ni-actions" }, [
                      message.value ? h("span", { style: { fontSize: "12px", opacity: .75 } }, message.value) : null,
                      refreshBtn,
                    ]),
                  ]),
              renderCards(),
              renderPrescription(),
              error.value ? h(RC("VAlert"), { type: "warning", variant: "tonal", density: "compact" }, { default: () => [error.value] }) : null,
            ],
          }),
        ];
      }

      function siteList() {
        if (loading.value && !sites.value.length) {
          return [h("div", { class: "ni-empty" }, "正在加载后宫数据…")];
        }
        if (!sites.value.length) {
          return [h("div", { class: "ni-empty" }, "暂无数据，请在配置中选择要管理的站点并运行一次（或点击上方「刷新数据」）")];
        }
        return sites.value.map(renderSite);
      }

      return () => {
        ensureStyle();
        if (props.scrollBody) {
          return h("div", { class: "ni-root ni-fill" }, [
            h("div", { class: "ni-fixed" }, headerBlock()),
            h("div", { class: "ni-scroll" }, siteList()),
          ]);
        }
        return h("div", { class: "ni-root" }, [
          h("div", null, headerBlock()),
          ...siteList(),
        ]);
      };
    },
  });

  const NiPanel = defineComponent({
    name: "NiPanel",
    props: { context: { type: Object, required: false } },
    setup() {
      const RC = resolveComponent;
      const data = ref({});
      const error = ref("");
      async function load() {
        try {
          const res = await api("dashboard", { method: "GET" });
          data.value = (res && res.data) || {};
          error.value = "";
        } catch (e) {
          error.value = String((e && e.message) || e || "加载失败");
        }
      }
      onMounted(() => { ensureStyle(); load(); });
      return () => {
        const summary = data.value.summary || {};
        const presc = data.value.prescription || {};
        const total = presc.total || {};
        const details = Array.isArray(presc.details) ? presc.details : [];
        return h("div", { class: "ni-dash" }, [
          h("div", { class: "ni-toolbar" }, [
            h("strong", { style: { fontSize: "14px" } }, "后宫管理系统"),
            h(RC("VBtn"), { size: "x-small", variant: "text", icon: "mdi-refresh", onClick: load }),
          ]),
          h("div", { class: "ni-site-stats", style: { marginTop: 0 } }, [
            h("span", null, "站点 " + (summary.sites || 0)),
            h("span", null, "成员 " + (summary.invitees || 0)),
            h("span", null, "永久邀请 " + (summary.permanent || 0)),
            h("span", null, "临时邀请 " + (summary.temporary || 0)),
            summary.low_ratio ? h("span", { class: "ni-warning" }, "低分享率 " + summary.low_ratio) : null,
            summary.banned ? h("span", { class: "ni-error" }, "禁用 " + summary.banned) : null,
          ]),
          h("div", { class: "ni-site-stats", style: { marginTop: 0 } }, [
            h("span", { class: "ni-pill" }, "总剩余: " + (total.remain || 0)),
            h("span", { class: "ni-pill" }, "总可购买: " + (total.can_buy || 0)),
            total.failed ? h("span", { class: "ni-pill ni-error" }, "失败: " + total.failed) : null,
            data.value.last_update ? h("span", { style: { fontSize: "12px", opacity: .65 } }, "更新: " + data.value.last_update) : null,
          ]),
          error.value ? h("div", { class: "ni-error", style: { fontSize: "12px" } }, error.value) : null,
          details.length ? h("div", { class: "ni-table-wrap" }, [
            h("table", { class: "ni-table ni-table--presc", style: { minWidth: "320px" } }, [
              h("thead", null, [h("tr", null, [h("th", null, "站点"), h("th", null, "剩余"), h("th", null, "可购买")])]),
              h("tbody", null, details.map((d) => h("tr", { key: d.site }, [
                h("td", null, d.site),
                h("td", { class: "ni-nowrap" }, d.error ? "获取失败" : String(d.remain || 0)),
                h("td", { class: "ni-nowrap" }, d.error ? d.error : String(d.can_buy || 0)),
              ]))),
            ]),
          ]) : null,
        ]);
      };
    },
  });

  const NiStatistics = defineComponent({
    name: "NiStatistics",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const RC = resolveComponent;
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
                h("span", { style: { fontSize: isMobile ? "15px" : "16px", fontWeight: 600 } }, "后宫管理系统 · 数据统计"),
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
                default: () => [h(NiView, { scrollBody: !isMobile })],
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
    key: "nexusinvitee-statistics",
    order: 42,
    component: NiStatistics,
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "dashboard.widget",
    key: "nexusinvitee-dashboard",
    order: 42,
    component: NiPanel,
  });
}
