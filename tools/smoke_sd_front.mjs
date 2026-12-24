import { checkPanel } from "./smoke_panel.mjs";

const pageData = { success: true, data: {
  config: { enabled: true, cron: "59 23 * * *", dashboard_type: "today", notify_type: "inc" },
  today: "2026-12-19", saved_at: "2026-12-19 23:59:00", has_data: true, days: 3,
  total: { upload: "184.59 TB", download: "9.91 TB", seeding: "0", seeding_size: "0 B" },
  today_upload: { total_gb: 3160.32, items: [{ name: "馒头", value_gb: 3160.32 }, { name: "观众", value_gb: 0 }].filter((x) => x.value_gb > 0) },
  today_download: { total_gb: 430.08, items: [{ name: "馒头", value_gb: 430.08 }] },
  sites: [{ site_name: "馒头", domain: "kp.m-team.cc", username: "—", user_level: "—", upload: "183.09 TB", download: "9.42 TB", ratio: "19.429", bonus: "272,990.2", seeding: 0, seeding_size: "0 B", updated_day: "2026-12-19" }],
} };

await checkPanel("sitedailystatistic", { page: pageData }, ["站点每日数据统计", "通知：今日增量数据", "统计时间 59 23 * * *", "总上传量", "184.59 TB", "9.91 TB", "3160.32 GB", "430.08 GB", "馒头"]);
