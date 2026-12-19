# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理。

## [1.0.0] - 2026-12-19

- 首个 CineCircuit 移植版本（移植自 madrays/MoviePilot-Plugins plugins.v3/nexusinvitee v3.0.0）
- 支持 NexusPHP、M-Team、Gazelle、TTG、UNIT3D、蝶粉、麒麟、憨憨、象岛等多体系站点邀请数据抓取
- 支持总览统计、药单汇总（剩余/可购买邀请、一键复制）、站点邀请状态与后宫成员表格展示
- 支持定时刷新（Cron）、手动「立即运行一次」与统计页「刷新数据」后台刷新
- 刷新失败保留旧数据并标注失败原因；支持刷新完成通知
