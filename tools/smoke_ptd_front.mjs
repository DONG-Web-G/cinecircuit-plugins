import { checkPanel } from "./smoke_panel.mjs";

const sample = {
  success: true,
  data: {
    generated_at: "2026-12-19 00:40:00",
    summary: { all: 2, retained: 1, unretained: 1, unknown: 0, stale: 0 },
    rows: [
      { site_name: "馒头", site_url: "https://kp.m-team.cc/", status: "retained", stale: false, current_level: "Power User", retained_level: "User（保号等级）", current_data: "183.09 TB / 9.42 TB / 19.43", retained_data: "50 GB / 0 B / 1.05", summary: "已保号", update_text: "2026-12-18 23:00:00", join_at: "2024-01-01T00:00:00", upload: 183090000000000, ratio: 19.43, current_fields: [{ label: "上传", value: "183.09 TB", met: true }, { label: "下载", value: "9.42 TB", met: true }], levels: [{ name: "User（保号等级）", reached: true, is_retention: true, requirement: "上传 50 GB；下载 0 B" }, { name: "Power User", reached: true, is_retention: false, requirement: "上传 100 GB" }] },
      { site_name: "观众", site_url: "https://audiences.me/", status: "unretained", stale: false, current_level: "User", retained_level: "Member（保号等级）", current_data: "1 GB / 0 B / 0.5", retained_data: "20 GB / 0 B / 1.05", summary: "目标：上传 19 GB", update_text: "2026-12-18 20:00:00", join_at: "2025-06-01T00:00:00", upload: 1000000000, ratio: 0.5, current_fields: [{ label: "上传", value: "1 GB", met: false }], levels: [{ name: "Member（保号等级）", reached: false, is_retention: true, requirement: "上传 20 GB" }] },
    ],
  },
};


await checkPanel("ptdepilermp", { page: sample }, ["已保号 1", "未保号 1", "50%", "重新计算", "馒头", "观众", "打开未保号站点(1)", "Power User", "User（保号等级）", "目标：上传 19 GB"]);
