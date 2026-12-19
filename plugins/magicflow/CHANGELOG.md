# 更新日志

## [1.0.4] - 2026-12-19

- 修复魔流数据统计弹窗/工作台页面内嵌 iframe 高度塌陷为 150px 导致只显示顶部标题、下方大片空白、点开设置等弹窗看不见的问题
- 内嵌 iframe 改为绝对定位铺满容器，并让容器随弹窗自适应高度
- 插件配置弹窗补齐常用设置项（调试日志、紧凑模式、通知开关、H&R/容量提醒阈值、日报时间、站点请求间隔），并兼容 CC 配置弹窗仅提交 schema 字段的保存方式（完整配置另存本地并自动恢复，避免任务/默认配置被清空）

## [1.0.2] - 2026-12-19

- 修复 CineCircuit 下载器配置名（qBittorrent / Transmission1）未归一为类型，导致“下载器不支持读取/写入全局参数”、全局限速设置失败的问题
- 修复插件数据库句柄在 CineCircuit 重载子模块后丢失，导致 H&R 账单存储一直处于 UNKNOWN（db_unavailable）的问题
- 修复 M-Team 站点域名被拼成 api.kp.m-team.cc 的地址错误；网络层优先使用浏览器 TLS 指纹（curl_cffi / HTTP2）并在直连失败时回落 CineCircuit 系统代理
- 停止未配置 IYUU 时全站辅种每 30 秒重复刷“站点映射为空”的警告日志；初始化后台任务记录文件避免无意义的读取警告
- 同步补充「开发者与项目」信息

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
