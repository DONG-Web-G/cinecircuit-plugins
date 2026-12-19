# 媒体库刮削

定时扫描指定媒体目录，将缺失元数据和图片的媒体提交到 CineCircuit 刮削工作流队列进行补齐。

## 功能特点

- 按 Cron 定时扫描配置的「削刮路径」，识别视频文件并提交到 CineCircuit 刮削队列
- 路径末尾可加 `#电视剧` / `#电影` 强制指定媒体类型（不加则按文件名自动识别）
- 支持「排除路径」跳过不需要处理的目录
- 支持多本地存储绑定（`storage_bindings`），按最长根路径匹配计算相对路径后提交
- 重复提交的路径记入 `duplicate`，不计为失败
- 支持「立即运行一次」手动触发
- 保留原版「覆盖模式」字段（CineCircuit 刮削工作流无覆盖参数，会标记 `mode_ignored`）

## 使用方法

1. 安装并启用插件。
2. 在 **削刮路径** 中填写扫描目录，每行一个，例如：

```text
/media1/links
/media2/links
/media1/links/电视剧#电视剧
```

3. 可选填写 **排除路径**（每行一个目录），命中的目录不参与扫描。
4. 配置 **本地存储绑定**（每行 `容器内根目录=本地存储 UID`），与 CineCircuit 站点/存储配置中的 UID 对应，例如：

```text
/media1/links=local-cc-series-seed
/media2/links=local-cc-seed
```

5. 设置 **执行周期**（Cron，默认 `0 0 */7 * *`，每 7 天 00:00 执行）。
6. 勾选 **立即运行一次** 并保存，可立即扫描一轮；在运行日志中确认扫描数、提交数、重复数与失败数。

## 配置说明

| 配置项 | 说明 | 默认值 |
| --- | --- | --- |
| 启用插件 | 总开关 | 关 |
| 立即运行一次 | 保存配置后立即执行一轮扫描 | 关 |
| 覆盖模式 | 不覆盖已有元数据 / 覆盖所有元数据和图片（CineCircuit 下不生效，仅兼容） | 不覆盖 |
| 执行周期 | Cron 表达式 | `0 0 */7 * *` |
| 削刮路径 | 每行一个目录，可加 `#电视剧` / `#电影` 指定类型 | 空 |
| 排除路径 | 每行一个目录，不参与扫描 | 空 |
| 本地存储 | CineCircuit 本地存储 UID（未配置 storage_bindings 时作为单存储回退） | `local-cc-series-seed` |
| 存储根目录 | 与本地存储对应的容器内根目录（单存储回退用） | `/media1/links` |
| 本地存储绑定 | 每行 `根目录=存储UID`，按最长前缀匹配 | `/media1/links=local-cc-series-seed`、`/media2/links=local-cc-seed` |

## 注意事项

- 刮削由 CineCircuit 的工作流队列异步执行，提交后请在 CineCircuit 任务/日志中查看进度。
- 「本地存储绑定」里的存储 UID 必须与 CineCircuit 中已有的本地存储一致；路径必须位于对应存储的 `root_path` 内，否则会被跳过（`skipped_outside_root`）。
- 未匹配任何绑定的路径会被跳过并抽样输出日志；此时请检查「本地存储绑定」配置。
- 「覆盖模式」在 CineCircuit 中不支持覆盖已有元数据，选择后会记录 `mode_ignored` 提示，实际覆盖行为由 CineCircuit 的元数据生成模式决定。
- 默认绑定仅作示例，正式使用建议按实际环境显式填写（使用内置默认值时会输出警告提示）。
- 重复扫描到已提交过的文件会计入 `duplicate`，属于正常现象，不会计为失败。

## 开发者与项目

- 维护者：DONG-Web-G（CineCircuit 插件库）
- [项目源代码与插件文档](https://github.com/DONG-Web-G/cinecircuit-plugins/tree/main/plugins/media-library-scraper)
