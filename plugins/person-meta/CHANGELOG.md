# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理。

## [1.1.4] - 2026-12-19

- 补充插件详细介绍与使用说明（显示在插件「关于」弹窗中）与完整更新日志

## [1.1.3] - 2026-12-18

- process_checkpoint 增加异常保护：单条处理异常记为 failed 后继续执行，不再取消整批

## [1.1.2] - 2026-12-18

- 人物 TMDB ID 增加纯数字校验：跳过形如 `nm…` 的无效编号（部分媒体服务器把 IMDb 编号误存进 TMDB ID），改由豆瓣数据源兜底，减少 404 请求

## [1.1.1] - 2026-12-18

- 新增订阅 sync.completed 同步完成事件
- 延迟刷新事件加 survive_restart=True，容器/插件重启后不丢失

## [1.1.0] - 2026-12-18

- 按 MoviePilot 原版重写配置表单与执行逻辑，配置项与默认值对齐原版

## [1.0.0] - 2026-12-18

- 首个 CineCircuit 移植版本（基于 CineCircuit 官方 cast-profile-enricher 适配，对应 MP jxxghp/personmeta）
