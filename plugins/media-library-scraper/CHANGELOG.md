# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理。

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
