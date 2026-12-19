# 更新日志

## [1.0.1] - 2026-12-19

- 修复前端页面路由未按 CineCircuit 规范声明（应为 `plugin-magicflow`）导致前端扩展加载失败，并连带影响其它插件数据统计页面的问题
- 同步补充「开发者与项目」信息

## [1.0.0] - 2026-12-19

- 首次发布 CineCircuit 完整移植版（1:1 移植自 MoviePilot-Plugins 魔流 19.17.69；CineCircuit 插件版本号从 1.0.0 起）
- 内置 MoviePilot 运行兼容层（站点/下载器/搜索/事件/调度/数据库/配置/通知全部映射到 CineCircuit）
- 工作台前端 1:1 内嵌（MoviePilot 联邦前端 + Vue 3 + Vuetify 3），支持主页面、数据统计弹窗与仪表盘卡片
- 站点数据直接读取 CineCircuit PT 站点配置；下载器直接使用 CineCircuit 的 qBittorrent / Transmission 配置
- 站点搜索与最新种由 CineCircuit PT 搜索引擎提供（NexusPHP / M-Team / HTML 等）
- 插件内部定时调度器按原版 get_service() 的服务定义运行（任务刷流/检查、静默托管、H&R 保种、站点规则刷新、推荐甄别等）
