# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理。

## [1.3.2] - 2026-12-24

- 组件样式加 .dw2-root 作用域隔离，修复与插件页面类名冲突；适配 CC 透明（glass）主题；去掉 12 秒全局轮询。

## [1.3.1] - 2026-12-24

- 去掉组件运行时 12 秒全局轮询，改为页面切换/插件列表更新时按需刷新；组件样式加 `.dw2-root` 作用域隔离，避免与插件页面类名冲突。

## [1.3.0] - 2026-12-24

- 组件卡片、操作栏等适配 CC 透明（glass）主题：随主题变量切换半透明背景与毛玻璃模糊效果。

## [1.2.21] - 2026-12-23

- 启用配置校验安全读取 context.config。

## [1.2.9] - 2026-12-22

- 修复 `_season_dir_key` 将 `DTS5.1`/`PS4` 等音轨与纯数字电影目录误判为季号的问题，电影类型跳过剧集组查询。
- 修复 `candidate.resolve()` 解引用软链接导致软链媒体库被误判为越界路径的问题。
- 修复 `storage_bindings` 隐藏导致无法配置及旧版 `root_path`/`storage_uid` 回退不可达的问题；移除未使用的 `scrape:read`/`scrape:history` 权限，并将同步目录扫描与 SQLite 读取移入线程。

## [1.2.8] - 2026-12-22

- 审计修复（1.2.7 剧集组沿用）：
  - **修复关键缺陷：`identity_hint` 漏传 tmdb `source_id`**——宿主 `_merge_identity_hint` 仅在 `source_key=tmdb and media_type=tv` 时保留 `episode_group_id`，缺少 source_id 会被丢弃导致功能无效；现连同整理记录的 `source_key/source_id` 一并提交。
  - `_season_dir_key` 无法判定季号时不再默认 S01（避免把电影路径误配到 S01 整理记录），改为返回空键。
  - 季目录识别支持中文「第 N 季」格式。
  - 索引加载加异常保护，读取失败降级为不沿用剧集组。
  - 索引过滤 `source_id` 为空的整理记录。

## [1.2.7] - 2026-12-22

- 对齐 MoviePilot `jxxghp/libraryscraper` v3.1.3（2026-12-21）：**电视剧刮削沿用整理记录中的剧集组**——整理记录（`organizer_history.media_summary`）里保存了每季入库时选的剧集组（`episode_group_id`），提交刮削任务时通过 `identity_hint.episode_group_id` 传给宿主，让季集 NFO 与图片编排和入库时的季集顺序一致（CineCircuit 宿主 `metadata_service._merge_identity_hint` 会在 tmdb+tv 下保留该字段）。
  - 实现方式：只读 `/config/cc.db` 的 `organizer_history`（与 savept / seed-upload-after-seed / magicflow 等插件做法一致），按「媒体目录 + 季号」建立索引；没有整理记录或 cc.db 不可读时自动降级为不传该字段。
  - 同一季有多条整理记录时，取最近一次带剧集组的记录。

## [1.2.6] - 2026-12-21

- 新增逐路径诊断统计（`path_diagnostics`）：分别记录每个削刮路径的存在性、媒体文件数、入队/重复/失败/跳过数，运行结果一目了然
- 扫到 0 文件时给出明确说明（文件尚未入库 / 路径配置有误 / 扩展名不受支持），并说明兜底会在后续周期自动重试；不再只打印含糊的「未发现需要刮削的目录」
- 每条路径结束后输出汇总日志，便于判断兜底扫描是否真正生效

## [1.2.5] - 2026-12-20

- 优化插件加载速度：复用已解析清单，缓存规则与常用模块，减少重复导入和文件读取。

## [1.2.4] - 2026-12-20

- 启用前校验「启用插件」开关与必填的「削刮路径」，未填写时无法启用并提示。
- 「削刮路径」仅包含注释或空行时同样提示至少填写一个有效目录。

## [1.2.3] - 2026-12-19

- 补充插件详细介绍与使用说明（显示在插件「关于」弹窗中）与完整更新日志
- 更换插件图标：mdi-file-find-outline → mdi-movie-search-outline（原图标不在 CineCircuit 内置图标集中，导致图标不显示）

## [1.2.2] - 2026-12-18

- 使用内置默认 storage_bindings 时输出警告，提示显式配置

## [1.2.1] - 2026-12-18

- 刮削队列返回 duplicate（重复提交）不再计为失败，新增 duplicate 计数并修正汇总状态
- 新增 storage_bindings 多本地存储映射（每行「容器根目录=本地存储 UID」，按根路径最长匹配），支持多个本地存储；未匹配路径计 skipped_outside_root
- 保留 mode 覆盖模式字段并记录 mode_ignored 警告（CineCircuit 刮削工作流无覆盖参数）

## [1.2.0] - 2026-12-18

- 对齐 MoviePilot libraryscraper v3.1.2 的路径扫描与刮削队列逻辑

## [1.1.0] - 2026-12-18

- 按 MoviePilot 原版重写配置表单与执行逻辑，配置项与默认值对齐原版

## [1.0.1] - 2026-12-18

- 修复初始版本问题，完善路径扫描与队列提交

## [1.0.0] - 2026-12-18

- 首个 CineCircuit 移植版本（移植自 jxxghp/libraryscraper）
