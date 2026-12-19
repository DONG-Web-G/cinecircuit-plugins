# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理；后续每次更新由 `tools/release_plugin.py` 自动递增版本号并追加对应日志。

## [2.0.4] - 2026-12-19

- 补全事件订阅：新增 metadata.scrape.completed 与 storage.acquired
- 配置页新增「刮削」「存储获取」两个通知类型可独立控制
- 纳入 release_plugin.py 版本管理体系
