# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理；
后续每次更新由 `tools/release_plugin.py` 自动递增版本号并追加对应日志。

## [1.0.9] - 2026-12-19

- 点插件卡片直接显示数据统计（运行概览），不再弹配置页：新增 plugin.statistics 贡献 + statistics_page 能力，移除 configuration_only

## [1.0.8] - 2026-12-19

- 修复磁盘保盘在 delete_files=false 时会误删全部候选种子的严重问题
- 修复 completion_on=-1 导致做种时长被算成约50年
- 修复 Transmission 状态码5(等待做种)被误判为暂停导致清理暂停规则误删

## [1.0.7] - 2026-12-19

- 插件库卡片点击改为直接弹出配置弹窗（新增 configuration_only 能力标记），不再弹出空白的数据统计弹窗；功能与配置统一使用左侧导航完整页面

## [1.0.6] - 2026-12-19

- 修复插件页面跑到插件库列表底部的问题：移除 plugin.statistics contribution 内联渲染，改为仅通过左侧导航（新增 show_in_nav 开关）进入全屏页面

## [1.0.5] - 2026-12-19

- 前端：短路 MP 专属的 download/clients 与 system/setting/Downloaders 探测接口（CC 无此路由，改为静默返回空数组），消除规则配置弹窗的报错 toast

## [1.0.4] - 2026-12-19

- 前端 UI 还原：移除错误的 Vuetify 默认值覆盖（按钮圆角/输入框变体此前被误改为直角+filled），改为剥离 CC 宿主注入的 app-field 样式污染、恢复 inset 开关与圆角 chip，使原版 Vuetify 3 样式在 CC 中正确呈现

## [1.0.3] - 2026-12-19

- 后端 1:1 还原：通过 CC 下载器适配器直接读取 qBittorrent/Transmission 原始种子数据，补齐 tracker/trackerStats/tracker_msg/content_path 字段，使 tracker 正则、Tracker 消息正则与内容路径入库判定与原版一致
- Transmission 数字状态码正确映射为做种/暂停/下载等状态

## [1.0.2] - 2026-12-19

- 前端改为原版 MoviePilot dist Vue 组件逐字节移植（AppPage + 内嵌 Config + 原版 scoped CSS，概览/规则配置/干跑/历史/模板/正则测试全部为原版界面）

## [1.0.1] - 2026-12-19

- 前端改用宿主 Vuetify 组件并复用原插件 CSS，还原原版顶栏/下载器卡片/规则折叠编辑/表格/弹窗样式
- 配置页按原版分为全局与调度/清理规则/低水位保盘三个分区，文案与选项对齐原版

## [1.0.0] - 2026-12-19

- 首次发布：移植保种删种管家（完整清理引擎）
