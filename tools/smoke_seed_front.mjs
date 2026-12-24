import { checkPanel } from "./smoke_panel.mjs";

const overview = { success: true, data: { downloaders: [
  { name: "qb-main", type: "qbittorrent", torrent_count: 2, seeding_count: 2, total_size_gb: 120.5, free_space_gb: 412.9, total_space_gb: 4489.49, download_speed: 2048, upload_speed: 1048576, low_space: false },
  { name: "tr-1", type: "transmission", torrent_count: 757, seeding_count: 700, total_size_gb: 3100.2, free_space_gb: 20, total_space_gb: 4000, download_speed: 0, upload_speed: 512, low_space: true },
], errors: [] } };
const config = { success: true, data: {
  enabled: true, notify: true, cron: "*/30 * * * *", protect_tags: ["保种", "辅种"], global_exclude_regex: "", only_completed: true,
  rules: [{ id: "r1", name: "达标清理", enabled: true, delete_files: true, require_transferred: true, allow_incomplete: false, metric_logic: "any", min_ratio: 2, min_seeding_hours: 72, states: ["seeding", "paused"], downloaders: [], name_regex: "", exclude_name_regex: "", save_path_regex: "", exclude_save_path_regex: "", tracker_regex: "", exclude_tracker_regex: "", tracker_msg_regex: "", category_regex: "", tag_regex: "", exclude_tag_regex: "" }],
  disk_guard: { enabled: true, free_space_threshold_gb: 50, target_free_space_gb: 100, min_protect_hours: 72, sort_by: "oldest_seeding", delete_files: true },
} };
const templates = { success: true, data: [{ id: "ratio_or_time", name: "达标清理", description: "分享率达到 2 或做种满 72 小时。", rule: {} }] };
const history = { success: true, data: [{ time: "2026-12-18 12:00:00", status: "success", rule_name: "达标清理", downloader: "qb-main", name: "Some.Movie.2020.2160p", size_gb: 12.3, reason: "分享率达标" }] };
const dry = { success: true, message: "干跑完成", data: { success: true, dry_run: true, message: "干跑完成", scanned_count: 10, candidate_count: 1, total_size_gb: 12.3, deleted: [], failed: [], errors: [], candidates: [{ hash: "h1", downloader: "qb-main", rule_name: "达标清理", name: "Some.Movie.2020.2160p", size_gb: 12.3, seeding_hours: 80, reason: "分享率达标" }] } };

await checkPanel("seedcleaner", { config, overview, templates, history, dry_run: dry }, ["保种删种管家", "多维条件与正则清理规则"]);
await checkPanel("seedcleaner", { overview }, ["qb-main", "tr-1", "759", "702", "3220.7 GB"], "dashboard.widget");
