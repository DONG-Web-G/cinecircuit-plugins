import { checkPanel } from "./smoke_panel.mjs";

const status = { success: true, data: {
  available_downloaders: ["qBittorrent", "Transmission1"],
  config: { enabled: true, cron: "5 4 * * *", enabled_tag: true, enabled_media_tag: true, enabled_category: true, enabled_del_tags: true, downloaders: ["qBittorrent"], site_prefix: "站-", media_prefix: "剧-", use_default_mappings: true },
  last_run: { time: "2026-12-19 04:05:00", trigger: "scheduled", torrents: 757, tagged: 12, tags_added: 14, categories_set: 3, tags_removed: 2, unused_tags_removed: 1, errors: ["Transmission1 连接失败：timeout"], downloaders: [
    { name: "qBittorrent", type: "qbittorrent", torrents: 2, tagged: 2, tags_added: 4, categories_set: 2, tags_removed: 1, unused_tags_removed: 1 },
    { name: "Transmission1", type: "transmission", torrents: 757, tagged: 10, tags_added: 10, categories_set: 0, tags_removed: 1, unused_tags_removed: 0 },
  ] },
} };

await checkPanel("downloadsitetag", { runs: { items: [{ id: 1, status: "completed", result: status.data.last_run }] } }, ["下载任务分类与标签", "自动打标", "最近种子 | 757", "新增标签 | 14", "设置分类 | 3", "累计运行 | 1", "执行完成"], "dashboard.widget");
