// CineCircuit frontend extension for the 栖影签到 (hdhavensignin) plugin.
// 数据统计页：账号信息卡（昵称/等级/积分/保号期限/今日签到状态）+ 快捷操作 + 签到记录表 + 运行记录。
const HDH_CSS = [
  ".hdh-root { display: flex; flex-direction: column; gap: 14px; color: rgb(var(--v-theme-on-surface)); }",
  ".hdh-surface { background-color: rgb(var(--v-theme-surface)); color: rgb(var(--v-theme-on-surface)); border: 1px solid rgba(var(--v-theme-on-surface), 0.12); border-radius: 10px; }",
  ".hdh-glass { background-color: rgba(var(--v-theme-surface), 0.72); color: rgb(var(--v-theme-on-surface)); border: 1px solid rgba(var(--v-theme-on-surface), 0.10); border-radius: 10px; }",
  ".hdh-pa3 { padding: 12px; }",
  ".hdh-row { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 0; }",
  ".hdh-col-12 { grid-column: span 12; min-width: 0; }",
  ".hdh-col-8 { grid-column: span 8; min-width: 0; }",
  ".hdh-col-4 { grid-column: span 4; min-width: 0; }",
  "@media (max-width: 960px) { .hdh-col-8, .hdh-col-4 { grid-column: span 12; } }",
  ".hdh-title { font-weight: 700; font-size: 15px; }",
  ".hdh-section-title { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }",
  ".hdh-spacer { flex: 1 1 auto; }",
  ".hdh-caption { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); }",
  ".hdh-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 12px; line-height: 1.5; font-weight: 500; margin: 0 4px 4px 0; white-space: nowrap; }",
  ".hdh-chip--success { background-color: rgba(var(--v-theme-success), 0.12); color: rgb(var(--v-theme-success)); }",
  ".hdh-chip--error { background-color: rgba(var(--v-theme-error), 0.12); color: rgb(var(--v-theme-error)); }",
  ".hdh-chip--info { background-color: rgba(var(--v-theme-info), 0.12); color: rgb(var(--v-theme-info)); }",
  ".hdh-chip--primary { background-color: rgba(var(--v-theme-primary), 0.12); color: rgb(var(--v-theme-primary)); }",
  ".hdh-chip--warning { background-color: rgba(var(--v-theme-warning), 0.14); color: rgb(var(--v-theme-warning)); }",
  ".hdh-chip--default { background-color: rgba(var(--v-theme-on-surface), 0.08); color: rgba(var(--v-theme-on-surface), 0.72); }",
  ".hdh-chip--small { padding: 1px 7px; font-size: 11px; }",
  ".hdh-identity { display: flex; align-items: center; gap: 14px; }",
  ".hdh-avatar { width: 64px; height: 64px; border-radius: 50%; flex-shrink: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; background-color: rgba(var(--v-theme-on-surface), 0.08); color: rgb(var(--v-theme-primary)); }",
  ".hdh-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }",
  ".hdh-name { font-size: 20px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }",
  ".hdh-sub { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); margin-top: 3px; }",
  ".hdh-chips { display: flex; flex-wrap: wrap; align-items: center; margin-top: 6px; }",
  ".hdh-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }",
  "@media (max-width: 600px) { .hdh-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }",
  ".hdh-stat { padding: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 0; }",
  ".hdh-stat-value { font-size: 18px; font-weight: 700; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }",
  ".hdh-stat-label { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); margin-top: 4px; }",
  ".hdh-actions { display: flex; flex-wrap: wrap; gap: 8px; }",
  ".hdh-table-card { overflow: hidden; }",
  ".hdh-table-head { display: flex; align-items: center; padding: 12px 14px; gap: 8px; }",
  ".hdh-table-scroll { max-height: 380px; overflow: auto; scrollbar-width: thin; }",
  ".hdh-table { width: 100%; border-collapse: collapse; font-size: 13px; }",
  ".hdh-table th { text-align: left; font-weight: 500; font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.7); padding: 8px 12px; border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12); white-space: nowrap; position: sticky; top: 0; background-color: rgb(var(--v-theme-surface)); }",
  ".hdh-table td { padding: 8px 12px; border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08); vertical-align: middle; }",
  ".hdh-table tbody tr:hover { background-color: rgba(var(--v-theme-on-surface), 0.04); }",
  ".hdh-nowrap { white-space: nowrap; }",
  ".hdh-alert { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 8px; font-size: 13px; background-color: rgba(var(--v-theme-info), 0.12); color: rgb(var(--v-theme-info)); }",
  ".hdh-alert--error { background-color: rgba(var(--v-theme-error), 0.12); color: rgb(var(--v-theme-error)); }",
  ".hdh-empty { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); padding: 10px 0; }",
  ".hdh-loading { font-size: 13px; color: rgba(var(--v-theme-on-surface), 0.6); padding: 24px; text-align: center; }",
  ".hdh-divider { height: 1px; background-color: rgba(var(--v-theme-on-surface), 0.12); border: 0; margin: 0; }",
  ".hdh-tip { font-size: 12px; color: rgba(var(--v-theme-on-surface), 0.6); line-height: 1.5; }",
].join("\n");

function injectHdhavenStyle() {
  if (typeof document === "undefined") return;
  const id = "hdhavensignin";
  document.querySelector('style[data-cinecircuit-plugin-style="' + id + '"]')?.remove();
  const style = document.createElement("style");
  style.dataset.cinecircuitPluginStyle = id;
  style.textContent = HDH_CSS;
  document.head.appendChild(style);
}

export function install(sdk) {
  const { defineComponent, h, ref, computed, onMounted, resolveComponent } = sdk.vue;
  const PLUGIN_ID = "hdhavensignin";
  const BASE = "/plugins/" + PLUGIN_ID + "/api/";

  injectHdhavenStyle();

  const HdhavenPage = defineComponent({
    name: "HdhavenSigninPage",
    setup() {
      const VIcon = resolveComponent("VIcon");
      const loading = ref(true);
      const loadError = ref("");
      const busy = ref("");
      const data = ref({
        history: [],
        runs: [],
        account: {},
        accountUpdatedAt: "",
        lastCheckinAt: "",
        signinMode: "normal",
        retry: {},
        schedule: {},
        browserEmulation: {},
      });

      function icon(name, size, style) {
        return h(VIcon, { icon: name, size: size || 18, style: style || null });
      }

      function chip(text, opts) {
        const o = opts || {};
        return h("span", { class: "hdh-chip hdh-chip--" + (o.color || "default") + (o.small ? " hdh-chip--small" : ""), title: o.title || null }, o.children || [text]);
      }

      async function load() {
        loading.value = true;
        loadError.value = "";
        try {
          const result = await sdk.request(BASE + "page", { method: "GET" });
          if (!result || !result.success) {
            throw new Error((result && result.message) || "加载栖影签到数据失败");
          }
          const payload = result.data || {};
          data.value = {
            history: Array.isArray(payload.history) ? payload.history : [],
            runs: Array.isArray(payload.runs) ? payload.runs : [],
            account: payload.account && typeof payload.account === "object" ? payload.account : {},
            accountUpdatedAt: payload.accountUpdatedAt || "",
            lastCheckinAt: payload.lastCheckinAt || "",
            signinMode: payload.signinMode || "normal",
            retry: payload.retry && typeof payload.retry === "object" ? payload.retry : {},
            schedule: payload.schedule && typeof payload.schedule === "object" ? payload.schedule : {},
            browserEmulation: payload.browserEmulation && typeof payload.browserEmulation === "object" ? payload.browserEmulation : {},
            cf: payload.cf && typeof payload.cf === "object" ? payload.cf : {},
          };
        } catch (err) {
          loadError.value = (err && err.message) || "加载栖影签到数据失败";
        } finally {
          loading.value = false;
        }
      }

      async function doCheckin() {
        if (busy.value) return;
        busy.value = "checkin";
        try {
          const res = await sdk.request(BASE + "checkin", { method: "POST" });
          const ok = !!(res && res.success);
          if (sdk.ui && typeof sdk.ui.notify === "function") {
            sdk.ui.notify({ title: ok ? "栖影签到完成" : "栖影签到失败", detail: (res && (res.message || (res.data && res.data.summary))) || "", tone: ok ? "success" : "error" });
          }
          await load();
        } catch (err) {
          if (sdk.ui && typeof sdk.ui.notify === "function") {
            sdk.ui.notify({ title: "栖影签到失败", detail: (err && err.message) || "", tone: "error" });
          }
        } finally {
          busy.value = "";
        }
      }

      async function doRefresh() {
        if (busy.value) return;
        busy.value = "refresh";
        try {
          const res = await sdk.request(BASE + "refresh", { method: "POST" });
          const ok = !!(res && res.success);
          if (sdk.ui && typeof sdk.ui.notify === "function") {
            sdk.ui.notify({ title: ok ? "已刷新账号信息" : "刷新失败", detail: (res && res.message) || "", tone: ok ? "success" : "error" });
          }
          await load();
        } catch (err) {
          if (sdk.ui && typeof sdk.ui.notify === "function") {
            sdk.ui.notify({ title: "刷新失败", detail: (err && err.message) || "", tone: "error" });
          }
        } finally {
          busy.value = "";
        }
      }

      async function doCfRefresh() {
        if (busy.value) return;
        busy.value = "cf";
        try {
          const res = await sdk.request(BASE + "cf", { method: "POST" });
          const ok = !!(res && res.success);
          if (sdk.ui && typeof sdk.ui.notify === "function") {
            sdk.ui.notify({ title: ok ? "已通过 Cloudflare 盾" : "过盾失败", detail: (res && res.message) || "", tone: ok ? "success" : "error" });
          }
          await load();
        } catch (err) {
          if (sdk.ui && typeof sdk.ui.notify === "function") {
            sdk.ui.notify({ title: "过盾失败", detail: (err && err.message) || "", tone: "error" });
          }
        } finally {
          busy.value = "";
        }
      }

      const account = computed(() => data.value.account || {});
      const hasAccount = computed(() => Object.keys(account.value).length > 0);
      const historyList = computed(() =>
        (data.value.history || []).filter((item) => item && typeof item === "object")
          .slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      );
      const historyRows = computed(() => historyList.value.slice(0, 60));
      const runsList = computed(() =>
        (data.value.runs || []).filter((item) => item && typeof item === "object")
          .slice().sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")))
      );
      const runsRows = computed(() => runsList.value.slice(0, 20));

      function modeLabel(mode) {
        return String(mode || "") === "gambler" ? "赌狗签到" : "普通签到";
      }

      function renderIdentity() {
        const acc = account.value;
        const name = String(acc.name || acc.username || acc.email || "栖影用户");
        const avatar = String(acc.avatar || "");
        const levelText = String(acc.level || acc.level_name || "普通用户");
        const isVip = !!acc.is_vip;
        const checkinToday = !!acc.checkin_today;
        const headerChips = [
          chip(levelText, { color: isVip ? "warning" : "primary" }),
          chip(checkinToday ? "今日已签到" : "今日未签到", { color: checkinToday ? "success" : "default" }),
        ];
        const infoChips = [];
        if (acc.user_number !== undefined && acc.user_number !== null && acc.user_number !== "") {
          infoChips.push(chip("编号 " + String(acc.user_number), { color: "default" }));
        }
        if (acc.email) infoChips.push(chip(String(acc.email), { color: "default" }));
        if (acc.retention_deadline) {
          infoChips.push(chip("保号期限 " + String(acc.retention_deadline).slice(0, 10), { color: acc.retention_state === "active" ? "success" : "warning" }));
        }
        if (acc.last_checkin) infoChips.push(chip("最近签到 " + String(acc.last_checkin).slice(0, 10), { color: "info" }));
        return h("div", { class: "hdh-glass hdh-pa3" }, [
          h("div", { class: "hdh-identity" }, [
            h("div", { class: "hdh-avatar" }, [avatar ? h("img", { src: avatar, alt: name, loading: "lazy" }) : icon("mdi-account", 34)]),
            h("div", { style: { minWidth: 0, flex: "1 1 auto" } }, [
              h("div", { class: "hdh-name" }, name),
              h("div", { class: "hdh-sub" }, acc.username ? "@" + String(acc.username) : (acc.email || "栖影 HDHaven")),
              h("div", { class: "hdh-chips" }, headerChips),
            ]),
          ]),
          infoChips.length ? h("div", { class: "hdh-chips", style: { marginTop: "10px" } }, infoChips) : null,
          h("div", { class: "hdh-caption", style: { marginTop: "8px" } },
            "数据更新：" + (data.value.accountUpdatedAt || "—")),
        ]);
      }

      function renderStats() {
        const acc = account.value;
        const items = [
          { label: "积分", value: acc.points !== undefined && acc.points !== null ? String(acc.points) : "—" },
          { label: "等级", value: String(acc.level || "—") },
          { label: "今日签到", value: acc.checkin_today ? "已签到" : "未签到" },
          { label: "上次签到", value: acc.last_checkin ? String(acc.last_checkin).slice(0, 10) : "—" },
        ];
        return h("div", { class: "hdh-glass hdh-pa3" }, [
          h("div", { class: "hdh-section-title" }, [
            icon("mdi-chart-box-outline", 18, { color: "rgb(var(--v-theme-primary))" }),
            h("span", { class: "hdh-title" }, "账号数据"),
            h("div", { class: "hdh-spacer" }),
          ]),
          h("div", { class: "hdh-stats" }, items.map((item) =>
            h("div", { class: "hdh-stat" }, [
              h("div", { class: "hdh-stat-value" }, item.value),
              h("div", { class: "hdh-stat-label" }, item.label),
            ])
          )),
        ]);
      }

      function renderActions() {
        return h("div", { class: "hdh-glass hdh-pa3" }, [
          h("div", { class: "hdh-section-title" }, [
            icon("mdi-play-circle-outline", 18, { color: "rgb(var(--v-theme-primary))" }),
            h("span", { class: "hdh-title" }, "快捷操作"),
            h("div", { class: "hdh-spacer" }),
            chip("当前模式：" + modeLabel(data.value.signinMode), { color: data.value.signinMode === "gambler" ? "warning" : "primary", small: true }),
            chip(
              data.value.browserEmulation && data.value.browserEmulation.enabled ? "仿真浏览器：开" : "仿真浏览器：关",
              { color: data.value.browserEmulation && data.value.browserEmulation.enabled ? "success" : "default", small: true }
            ),
            data.value.browserEmulation && data.value.browserEmulation.enabled
              ? chip(
                  (data.value.browserEmulation.backend === "curl_cffi" ? "TLS 指纹" : "HTTP 头仿真") +
                  (data.value.browserEmulation.realBrowserAvailable ? " · 可用真实浏览器" : ""),
                  { color: "info", small: true }
                )
              : null,
            data.value.cf && data.value.cf.hasCfClearance
              ? chip("cf_clearance 有效", { color: "success", small: true })
              : chip("无 cf_clearance", { color: "default", small: true }),
          ]),
          h("div", { class: "hdh-actions" }, [
            h(sdk.ui.components.Button, {
              color: "primary", variant: "flat", size: "small", prependIcon: "mdi-calendar-check-outline",
              loading: busy.value === "checkin", disabled: !!busy.value, onClick: doCheckin,
            }, () => "立即签到"),
            h(sdk.ui.components.Button, {
              variant: "outlined", size: "small", prependIcon: "mdi-refresh",
              loading: busy.value === "refresh", disabled: !!busy.value, onClick: doRefresh,
            }, () => "刷新账号信息"),
            h(sdk.ui.components.Button, {
              variant: "outlined", size: "small", prependIcon: "mdi-shield-key-outline",
              loading: busy.value === "cf", disabled: !!busy.value, onClick: doCfRefresh,
            }, () => "通过 CF 盾"),
          ]),
          h("div", { class: "hdh-tip", style: { marginTop: "10px" } },
            "下次签到：" + (data.value.schedule && data.value.schedule.nextCheckinAt ? data.value.schedule.nextCheckinAt : "未安排") +
            (data.value.schedule && data.value.schedule.retryAt ? " · 重试：" + data.value.schedule.retryAt : "")),
          data.value.cf && data.value.cf.lastTime
            ? h("div", { class: "hdh-tip", style: { marginTop: "4px" } },
                "CF 盾：" + (data.value.cf.lastSuccess ? "最近成功 " : "最近失败 ") + data.value.cf.lastTime +
                (data.value.cf.message ? " · " + data.value.cf.message : ""))
            : null,
        ]);
      }

      function renderHistory() {
        const rows = historyRows.value;
        const body = rows.length
          ? h("div", { class: "hdh-table-scroll" }, [
              h("table", { class: "hdh-table" }, [
                h("thead", null, [h("tr", null, [
                  h("th", null, "时间"),
                  h("th", null, "状态"),
                  h("th", null, "模式"),
                  h("th", null, "积分变化"),
                  h("th", null, "说明"),
                ])]),
                h("tbody", null, rows.map((record) => {
                  const stateText = String(record.status || "未知");
                  const bad = stateText.includes("失败");
                  return h("tr", null, [
                    h("td", { class: "hdh-nowrap" }, String(record.date || "")),
                    h("td", null, [chip(stateText, { color: bad ? "error" : "success", small: true })]),
                    h("td", { class: "hdh-nowrap" }, modeLabel(record.mode)),
                    h("td", { class: "hdh-nowrap" }, record.reward !== undefined && record.reward !== null ? String(record.reward) : "—"),
                    h("td", null, String(record.message || "—")),
                  ]);
                })),
              ]),
            ])
          : h("div", { class: "hdh-empty" }, "暂无签到记录");
        return h("div", { class: "hdh-surface hdh-table-card" }, [
          h("div", { class: "hdh-table-head" }, [
            icon("mdi-history", 16, { color: "rgb(var(--v-theme-primary))" }),
            h("span", { class: "hdh-title" }, "签到记录"),
            h("div", { class: "hdh-spacer" }),
            chip("最近 " + rows.length + " / 共 " + historyList.value.length, { color: "default", small: true }),
          ]),
          h("hr", { class: "hdh-divider" }),
          body,
        ]);
      }

      function renderRuns() {
        const rows = runsRows.value;
        if (!rows.length) return null;
        return h("div", { class: "hdh-surface hdh-table-card" }, [
          h("div", { class: "hdh-table-head" }, [
            icon("mdi-pulse", 16, { color: "rgb(var(--v-theme-primary))" }),
            h("span", { class: "hdh-title" }, "最近运行记录"),
            h("div", { class: "hdh-spacer" }),
            chip("最近 " + rows.length + " 条", { color: "default", small: true }),
          ]),
          h("hr", { class: "hdh-divider" }),
          h("div", { class: "hdh-table-scroll" }, [
            h("table", { class: "hdh-table" }, [
              h("thead", null, [h("tr", null, [
                h("th", null, "时间"),
                h("th", null, "状态"),
                h("th", null, "摘要"),
                h("th", null, "触发"),
              ])]),
              h("tbody", null, rows.map((record) => {
                const ok = String(record.status || "ok") !== "failed";
                const triggerText = { manual: "手动执行", scheduled: "定时执行", retry: "失败重试", event: "事件触发" }[String(record.trigger || "")] || String(record.trigger || "—");
                return h("tr", null, [
                  h("td", { class: "hdh-nowrap" }, String(record.time || "")),
                  h("td", null, [chip(ok ? "成功" : "失败", { color: ok ? "success" : "error", small: true })]),
                  h("td", null, String(record.summary || "—")),
                  h("td", { class: "hdh-nowrap" }, triggerText),
                ]);
              })),
            ]),
          ]),
        ]);
      }

      onMounted(load);

      return () => {
        if (loading.value && !hasAccount.value && !historyList.value.length) {
          return h("div", { class: "hdh-root" }, [
            h("div", { class: "hdh-surface hdh-loading" }, "正在读取栖影签到数据…"),
          ]);
        }
        if (loadError.value && !hasAccount.value) {
          return h("div", { class: "hdh-root" }, [
            h("div", { class: "hdh-alert hdh-alert--error" }, [
              icon("mdi-alert-circle-outline", 18),
              h("span", null, loadError.value),
            ]),
            h(sdk.ui.components.Button, { variant: "tonal", size: "small", prependIcon: "mdi-refresh", onClick: load }, () => "重试"),
          ]);
        }
        return h("div", { class: "hdh-root" }, [
          renderIdentity(),
          hasAccount.value ? renderStats() : h("div", { class: "hdh-alert" }, [
            icon("mdi-information-outline", 18),
            h("span", null, "尚未获取到账号信息：完成首次签到或点击「刷新账号信息」后显示。"),
          ]),
          renderActions(),
          renderRuns(),
          renderHistory(),
        ]);
      };
    },
  });

  const HdhavenStatisticsPanel = defineComponent({
    name: "HdhavenSigninStatisticsPanel",
    props: { context: { type: Object, required: false } },
    setup(props) {
      const ui = sdk.ui.components;
      const tokens = sdk.ui.tokens;
      const close = () => {
        if (props.context && typeof props.context.close === "function") props.context.close();
      };
      return () => h(ui.Dialog, {
        "model-value": true,
        "max-width": 1080,
        width: "calc(100vw - 16px)",
        "onUpdate:modelValue": (open) => { if (!open) close(); },
      }, {
        default: () => [h(ui.Card, {
          style: {
            display: "flex", flexDirection: "column", maxHeight: "92dvh", overflow: "hidden",
            border: "1px solid " + tokens.border, borderRadius: "16px",
            background: tokens.surface, color: tokens.text, padding: 0,
          },
        }, {
          default: () => [
            h("header", {
              style: {
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: "12px", minHeight: "56px", padding: "12px 16px",
                borderBottom: "1px solid " + tokens.border, boxSizing: "border-box",
                flex: "0 0 auto",
              },
            }, [
              h("div", { style: { minWidth: 0 } }, [
                h("h2", { style: { margin: 0, fontSize: "16px", fontWeight: 600, lineHeight: 1.2, color: tokens.text } }, "栖影签到"),
                h("div", { style: { marginTop: "3px", fontSize: "12px", color: tokens.mutedText } }, "栖影 HDHaven 每日签到、账号数据与签到记录"),
              ]),
              h(ui.Button, { icon: "mdi-close", variant: "text", size: "small", "aria-label": "关闭", onClick: close }),
            ]),
            h("div", {
              style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "12px" },
            }, [h(HdhavenPage)]),
          ],
        })],
      });
    },
  });

  sdk.registerContribution({
    pluginId: PLUGIN_ID,
    slot: "plugin.statistics",
    key: "hdhavensignin-statistics",
    order: 48,
    component: HdhavenStatisticsPanel,
  });
}
