# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理；
后续每次更新由 `tools/release_plugin.py` 自动递增版本号并追加对应日志。

## [1.0.3] - 2026-12-19

- 修复 run_once 一次性任务在 cron 留空时被静默跳过
- 修复 _decode_history_payload 的 bytes 字面量解析死代码
- 修复 _match_site 域名回退在共享注册域时打错标签

## [1.0.2] - 2026-12-19

- 移除左侧导航栏入口：删除 show_in_nav 开关与 navigation.visibility_config_key，插件页面不再出现在左侧「工具」导航，仅保留插件库卡片访问

## [1.0.1] - 2026-12-19

- 修复插件页面跑到插件库列表底部：移除 plugin.statistics contribution，新增 show_in_nav 导航入口

## [1.0.0] - 2026-12-19

- 移植下载任务分类与标签 v2.9：站点标签/剧名标签/自动分类/未使用标签清理/Tracker映射/前缀识别
- 配置页对齐原版字段并使用下载器资源多选与 Cron 定时任务，弹窗展示最近运行统计
