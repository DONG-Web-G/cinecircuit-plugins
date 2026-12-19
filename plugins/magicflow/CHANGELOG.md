# 更新日志

## [1.1.5] - 2026-12-20

- 修复兼容响应对象转换时带 `content-encoding: zstd/gzip` 头导致 httpx 二次解压失败、退化为普通 httpx.Response（仍缺 `.ok`）的问题：转换时移除 content-encoding/content-length/transfer-encoding 头

## [1.1.4] - 2026-12-20

- 修复 httpx.Response 本身没有 `.ok` 属性导致 MP 原版代码（站庆看板等）报 `'Response' object has no attribute 'ok'` 的问题：新增兼容响应类（补 `.ok` / `iter_content`），所有请求（httpx / curl_cffi）统一返回该类型

## [1.1.3] - 2026-12-20

- 修复 1.1.1 引入的模块快照恢复机制在插件升级时误拦截新版本模块加载（表现为「插件运行时代码清单与安装记录不一致」）：
  - 仅对一次性后台补跑线程（mf-* / *boot* / *resume*）恢复模块快照，不再包装常驻线程
  - 模块快照带代际标识，插件升级或重建后旧快照自动失效

## [1.1.2] - 2026-12-20

- 提升兼容层版本号，确保升级后兼容层重新注入、HTTP 请求层返回 httpx 兼容对象（修复「站庆看板」抓取报 `'Response' object has no attribute 'ok'`）

## [1.1.1] - 2026-12-20

- 修复 HTTP 请求层在 curl_cffi 分支返回的响应缺少 `.ok` 等 httpx 属性，导致「站庆看板」抓取等处报 `'Response' object has no attribute 'ok'` 的问题（统一转为 httpx.Response 兼容对象）
- 修复 CineCircuit 卸载插件模块后，后台定时任务 / 延迟补跑线程（标签维护、站点规则补跑等）再次导入子模块触发 `Could not interpret annotation Mapped[str]` / `KeyError 'cc_runtime_plugin_magicflow.*'` 失败的问题：后台任务执行期间自动恢复模块快照
- 豆瓣评分服务（magicflow-douban）不可用时增加 60 秒熔断，避免每个候选项评分查询都等待超时

## [1.1.0] - 2026-12-20

- 补齐 MoviePilot 能力在 CineCircuit 中的真实数据来源（原兼容桩返回空导致部分功能退化）：
  - 影视库识别（MediaServerOper / MediaServerChain）改读 CineCircuit 媒体库同步数据，推荐甄别可正确判断「已在影视库」
  - 订阅（SubscribeOper / SubscribeChain）接入 CineCircuit 订阅：已订阅列表、整季订阅、退订均可用
  - 整理历史（TransferHistoryOper）接入 CineCircuit 整理记录（按 info_hash），音乐入库后可识别已整理状态与目标目录
  - 下载历史（DownloadHistoryOper）接入整理记录与下载任务元数据，标签模型可识别 CineCircuit 自己下载的资源
  - 多源元数据识别（MediaChain）实现 TMDB（复用 CineCircuit 的 TMDB 配置）与 Bangumi 搜索/详情（含季集分布），死种补源/多源刮削可用
  - 豆瓣榜单（DoubanChain）实装（Top250 / 正在热映 / 热门 / 剧集），推荐甄别可按榜单与热映判断
  - 媒体服务器刷新（MediaServerHelper）接入 CineCircuit 媒体服务器刷新（Emby / 飞牛影视等）
  - 验证码 OCR（OcrHelper）接入 OCR 服务（OCR_HOST /captcha/image），天空等站点 OCR 签到可用

## [1.0.12] - 2026-12-20

- 修复弹窗内容区改为自适应后高度塌陷的问题：恢复内容区固定高度（88dvh - 60px）并保持无边距，工作台完整显示且底部无多余黑边

## [1.0.11] - 2026-12-20

- 修复深色主题下魔流弹窗底部出现大块黑边：紧凑布局页面高度改为铺满弹窗内容区（不再预留 48px 底部空隙），iframe 画布背景跟随主题色

## [1.0.10] - 2026-12-20

- 优化魔流弹窗边框：去掉弹窗内容区额外内边距，内嵌工作台直接贴合弹窗卡片边缘，呈现更窄更整洁的边框效果

## [1.0.9] - 2026-12-20

- 魔流界面主题跟随 CineCircuit 系统主题（浅色 / 深色 / 玻璃态自动适配），系统切换主题后魔流界面实时同步
- 修复「配置 → 紧凑模式」开关无效果的问题：此前内嵌页面固定按紧凑布局渲染，现在由配置项控制（开启才会紧凑显示，关闭恢复标准布局）

## [1.0.8] - 2026-12-20

- 数据统计弹窗改为与「Vue-PT监护室」一致的大尺寸（最大宽度 1440、高度 88dvh，顶部显示「魔流」标题与描述、右上角关闭按钮）
- 内嵌魔流工作台在弹窗内容区铺满显示

## [1.0.7] - 2026-12-20

- 修复魔流数据统计弹窗尺寸过小的问题：改为与「PT 站点保号状态」一致的自绘大弹窗（最大宽度 1280、高度 88dvh）
- 修复内嵌 iframe 缺少完整 Vuetify 组件样式，导致点击「设置」等弹窗定位错乱（弹到页面下方被裁剪）的问题
- 内嵌页面加载完整的 Vuetify 3.12.9 样式表，按钮、弹窗、表单等组件按原版样式正常显示

## [1.0.6] - 2026-12-19

- 修复 CC 插件配置弹窗保存时因旧配置含隐藏密钥字段而报“Unknown extension config fields”的问题：完整配置改为保存在插件数据目录，CC 主配置只保存弹窗声明的常用字段
- 调整配置弹窗说明文字，移除已删除的「打开插件页面」指引

## [1.0.5] - 2026-12-19

- 移除「打开插件页面」入口（不再注册插件页路由），将原魔流工作台完整内容合并到「数据统计」弹窗中直接显示
- 修复数据统计弹窗内嵌两层弹窗导致内容空白/只显示标题栏的问题，改为单层弹窗内铺满显示魔流工作台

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
