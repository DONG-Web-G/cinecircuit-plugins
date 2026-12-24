import { checkPanel } from "./smoke_panel.mjs";

const status = { success: true, data: { today: "2026-12-19", subscription_count: 2, config: { enabled: true, cron: "0 9 * * *", subtype: ["movie", "tv"], msgtype: "Plugin", notification_enabled: true }, last_run: { time: "2026-12-19 09:00:00", today: "2026-12-19", subscriptions: 2, tv_count: 1, movie_count: 1, sent: 2, skipped: 0, tv_items: ["雪中悍刀行 (2026) S01E03-E04"], movie_items: ["流浪地球 (2019)"] } } };

await checkPanel("subscribereminder", { status }, ["推送当天订阅更新内容", "已启用", "推送时间 0 9 * * *", "类型 电影 / 电视剧", "雪中悍刀行 (2026) S01E03-E04", "流浪地球 (2019)", "已推送批次"]);
