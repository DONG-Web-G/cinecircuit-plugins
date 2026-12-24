# 海拉鲁字幕大师

基于 [ifsherlock/MoviePilot-Plugins 的 V2 版 0.1.109](https://github.com/ifsherlock/MoviePilot-Plugins/tree/565dcdfee7c9821d99b775234a107778f5016d29/plugins.v2/subtitlemanualupload) 移植，目标为 CineCircuit 1.6.3 插件 API v2。沿用上游桌面、手机和配置页面的 Vue 源码，接入 CC 插件库、统计弹窗、权限、配置和整理事件。

## 使用

1. 在 CC 插件库添加 `DONG-Web-G/cinecircuit-plugins`，更新索引，安装并信任「海拉鲁字幕大师」。确认权限后启用插件。
2. 在「插件库 → 已安装」点击「海拉鲁字幕大师」卡片打开数据统计页，首轮从 CC 已记录媒体目录读取视频。可按片名、文件名、电影或电视剧筛选。需要更新时点击「刷新媒体库清单」。额外 STRM 目录在插件设置中每行填写一个容器可见的绝对路径。
3. 选中电影或剧集，上传字幕或 ZIP、RAR、7Z。预览中核对集数、语言后缀和目标名，再点「写入字幕」。可锁定要跳过的目标。覆盖时保留首次备份，匹配历史支持恢复、调轴、单个删除和批量清空。删除和清空会直接修改媒体目录，请确认所选范围。
4. 在线搜索支持 SubHD、SubtitleCat、SubDL、射手网（伪）和 OpenSubtitles。后面三项需按各站要求配置密钥，OpenSubtitles 下载另需用户名和密码。凭据由 CC 保存，留空保留已配置值，勾选清除后保存才会删除。请只填写可信站点地址。代理开关使用 CC 插件进程的 HTTP/HTTPS 代理环境。
5. 按需开启入库自动搜索，设置语言和格式优先级、重试间隔、默认字幕、繁转简和 Emby 扫描。自动处理监听整理和同步完成事件，队列可查看进度、重试和清理历史。默认不启用自动写入。仪表盘统计可在设置中单独开启。

## 运行条件

- CC 扩展服务须能通过同一路径访问媒体，有读写字幕目录的权限。插件通过 CC 媒体目录获取目标，按本地文件操作字幕、备份和删除。相对事件路径只接受可唯一匹配的 CC 记录。STRM 旁写外挂字幕，不读取其中的流地址，不对其调轴。远程挂载的速度、事件和写入语义由文件系统决定。
- 缓存、自动队列和上传会话默认存放于 `/config/plugin-data/subtitlemanualupload`，可通过 `CC_HYRULE_DATA_DIR` 更改。临时上传分片 15 分钟过期，会话按 24 小时清理。单次最多 256 个文件，总计不超过 50 MiB。
- ZIP 使用标准库。RAR、7Z 依赖 unar 和 lsar，RAR 可使用 rarfile。默认仅检测依赖。选择容器内安装会尝试调用容器包管理器，需要相应权限。
- 智能调轴依赖扩展服务中的 FFmpeg、FFprobe、NumPy 和 pysubs2。WebRTC VAD 需要 webrtcvad-wheels，缺少时可使用 RMS。可选依赖见 requirements.txt，安装插件不会自动安装其中的原生库。缺少依赖时页面显示检测结果。
- Emby 轨道读取和写后刷新使用 CC 启用的 Emby 连接。优先触发外挂字幕扫描，找不到该计划任务时回退至全库刷新。连接读取使用 CC 1.6.3 的 ConfigService，升级主程序时需确认兼容性。

## 宿主差异

CC 目前未提供与原版 AutoSubv3 对应的服务发现和调用接口，AI 生成、翻译及任务控制会显示不可用。使用自动搜索时建议选择「只用在线匹配来源」。工作流和智能体无法直接注册第三方动作，已反馈 [CC SDK #8](https://github.com/misthanl/cinecircuit-plugins/issues/8)。

管理员可通过插件的 `POST /plugins/subtitlemanualupload/api/automation` 使用 `query_status`、`refresh_index`、`task_status`、`online_match` 和 `timeline_fix`。沿用 CC 登录与权限校验，不开放公共接口。在线匹配默认仅预检，执行需同时传入 `dry_run=false` 和 `confirm_write=true`。历史调轴需 `confirm_fix=true`。以下请求仅预检。

```json
{"action":"online_match","args":{"target_ids":["从 targets 接口获取的目标 ID"]}}
```

## 来源和验证

[前端源码与构建脚本](https://github.com/DONG-Web-G/cinecircuit-plugins/tree/main/tools/subtitlemanualupload) · [后端源码](https://github.com/DONG-Web-G/cinecircuit-plugins/tree/main/plugins/subtitlemanualupload) · [上游使用教程](https://github.com/ifsherlock/MoviePilot-Plugins/blob/main/docs/SubtitleManualUpload%E5%8A%9F%E8%83%BD%E4%BD%BF%E7%94%A8%E6%95%99%E5%AD%A6.md)

本插件依上游 GNU GPL v3 发布，修改记录见 CHANGELOG.md。繁简转换词表和图标各自的许可见 resources/tongwen/LICENSE 和 MDI-LICENSE.txt。保留上游作者 ifsherlock 的贡献和 ChineseSubFinder 来源说明。

在仓库根目录执行 `python -m unittest tools.test_subtitlemanualupload`。前端在 `tools/subtitlemanualupload` 下执行 `pnpm install --frozen-lockfile` 和 `pnpm build`。安装 Playwright 和 Chrome 后可用 `node smoke.cjs` 测试桌面与手机操作。该脚本使用临时媒体目录和模拟 CC 网关，不访问实际媒体库。前端构建和测试共用 cc-vue.json，列出 CC 1.6.3 向插件提供的 Vue 函数。
