# 订阅助手（增强版）· CineCircuit 适配检查与主程序改进建议

> 对照上游 MoviePilot 插件订阅助手（增强版）v0.8.1 逐项核对后的 CineCircuit（CC）适配现状。
> 适配版本：0.8.1.5。标记 ✅ 为已在 CineCircuit 中工作，⚠️ 为部分适配，❌ 为受 CineCircuit 主程序架构限制无法在插件侧实现（需要主程序提供接口）。

## 一、逐项功能对比

| 业务域 | 功能 | CineCircuit 适配状态 |
|---|---|---|
| 全局运行 | 总开关 / 通知开关 | ✅ 插件配置字段 + 通知网关 |
| 全局运行 | 立即运行一次（onlyonce）、重置数据（reset_task）、存量洗版回填（backfill_best_version_now） | ✅ 一次性开关由插件在执行后主动 `consume_switch` 复位 |
| 全局运行 | 通用/下载/元数据巡检周期、洗版检查 cron | ✅ 每分钟 `tick` 作业内按 `scheduler_state` 动态到期执行 |
| 订阅清理 | 下载前清理旧整理记录、删源文件、删整理记录、等旧 hash 释放 | ⚠️ `ResourceDownload` 阶段无法拦截；由 `DownloadAdded` 登记与 `TransferComplete`/`organizer.completed` 路径尝试使用，但下载前清理依赖主程序钩子，当前不生效 |
| 订阅清理 | 整理拦截阶段删除旧媒体库目标文件（TransferIntercept） | ❌ 主程序无 TransferIntercept 钩子，清理快照保留但不会消费 |
| 订阅清理 | 删除后自动补搜、清理整理记录范围/场景 | ✅ 由删种/整理流程调用 |
| 订阅待定 | 剧集待定（pending_judge）、下载待定（download_pending）、完成前观察（guard_veto） | ✅ 多来源合并；P 态映射为 CC 停用 + `_pending_cc_lifecycle`/`pending_sources` 判定 |
| 订阅待定 | 下载任务释放/保留（TransferComplete / 完成快照） | ✅ `organizer.completed` → TransferComplete 模拟 + 下载任务同步 |
| 订阅暂停 | 用户名自动暂停、上映前暂停、播出间隔暂停、影片上映暂停 | ✅ 元数据巡检/新增事件驱动 |
| 订阅暂停 | 无下载处理策略（暂停/完成/删除） | ✅ 通用巡检执行 |
| 订阅暂停 | 外部暂停接管与下载命中恢复 | ✅ 快照状态变化模拟 SubscribeModified + DownloadAdded 恢复 |
| 订阅补全 | 暂停订阅低频补搜（paused_probe） | ✅ 调度器 + 命中下载恢复 |
| 订阅补全 | 站点集数探测（site_total_probe） | ⚠️ 已接入 CineCircuit 订阅来源缓存只读扫描（`/config/cache/subscription-sources`），仅对 R/P 且有缓存的订阅产出证据；消费依赖 `SubscribeEpisodesRefresh` 模拟，仅真实集数变化时触发 |
| 订阅补全 | 站点完结信号（site_completion_evidence） | ⚠️ 同上，只记录证据与诊断，不主动扩总集数 |
| 订阅洗版 | 普通完成后自动创建洗版订阅（电影/全集/分集） | ✅ 完成事件触发 `BestVersionOrchestrator`，写 CC 订阅 |
| 订阅洗版 | 分集洗版转全集洗版 | ✅ 整理完成补偿检查 + mutation scope 原地更新 |
| 订阅洗版 | 并行下载隔离、按种子优先级基线回滚 | ✅ 依赖 TaskDataManager 与 CC 任务元数据 |
| 下载管理 | 下载超时删除、低进度保护、Tracker 关键字删种 | ✅ 下载器适配（qB/Transmission）+ 任务记录 |
| 下载管理 | 监听手动删种（manual_delete_listen） | ✅ CineCircuit `download.deleted` 事件 → 缺集恢复、删除指纹、自动补搜 |
| 下载管理 | 洗版下载串行（ResourceSelection 阻止重复下载） | ❌ 主程序选种阶段无插件钩子 |
| 下载管理 | 删除指纹防重选（ResourceSelection / ResourceSubmit） | ❌ 同上；删除指纹记录仍保存但选种阶段不拦截 |
| 识别增强 | 候选准入（Block/SoftBlock/Observe/Audit）、二次识别、风险通知 | ❌ 依赖 `ResourceSelection`/`ResourceSubmit` 链式事件，CC 插件进程不在主程序选种链路中 |
| 识别增强 | 策略配置 / 自定义 YAML 规则 / 审计日志 | ✅ 配置与规则解析、审计记录保留；仅不拦截候选 |
| 自动纠错 | 完成后快照、增集验证、重建订阅 | ✅ `SubscribeComplete` 模拟 + 元数据巡检 |
| 完结守卫 | 完成前检查（CompletionCheck） | ⚠️ 插件侧 `_run_guard_precheck` 预判可否决，但 CC 最终完成通过自带状态机，无法注入 `SubscribeCompletionCheck` 链式事件 |
| 远程命令 | `/subscribe_toggle` 切换订阅状态 | ⚠️ CC 无命令总线；提供等价 HTTP 接口 `POST /plugins/subscribeassistantenhanced/api/subscribe_toggle {"keyword": "名称或ID"}` |
| 通知 | 9 类插件通知模板、结构化富文本、链接 | ⚠️ 推送为纯文本（`notification_type="plugin"`），不支持主程序模板渲染；图片、标题、正文、跳转可用 |
| 配置页 | MoviePilot 配置页布局/分组/预览/YAML 编辑 | ✅ 内嵌 MP 原生组件 + CC 配置校验保存 |

## 二、需要 CineCircuit 主程序改进的接口（建议向主程序仓库提 Issue）

1. **插件链式事件钩子（最高优先级）**
   - 目标：让插件能参与主程序订阅选种与整理流程，等价于 MoviePilot 的 `ResourceSelection` / `ResourceDownload` / `ResourceSubmit` / `TransferIntercept`。
   - 现状：插件运行在独立扩展服务进程，仅能订阅 `subscription.created` / `organizer.completed` / `download.*` 等结果类事件，无法在候选选择、提交下载器、整理拦截前进行过滤/否决/清理。
   - 影响功能：识别增强候选准入、洗版下载串行、删除指纹防重选、下载前订阅清理、整理拦截清理。
   - 建议接口：主程序发布 `plugin.before_resource_select`（候选列表上下文，允许插件返回过滤结果/取消）、`plugin.before_resource_submit`（含 info_hash 与订阅归属，允许取消）、`plugin.before_transfer`（整理目标路径与订阅归属，允许清理旧文件），并支持超时与失败放行策略。

2. **订阅完成前检查钩子（`SubscribeCompletionCheck` 等价物）**
   - 目标：主程序判定订阅 `availability_status=complete` / 写入 `completed_episode` 前调用插件可取消的预检。
   - 现状：插件只能在 tick 中预判并尝试修改状态，存在与主程序状态机竞态的可能。
   - 建议接口：`plugin.subscribe_completion_check` 同步/异步回调，带订阅快照 + 媒体信息，插件可返回 `cancel + reason`。

3. **订阅集数刷新事件（`SubscribeEpisodesRefresh` 等价物）**
   - 目标：主程序刷新订阅总集数（TMDB 变更）时发布事件并允许插件修改 `current_total_episode` / 标记更新。
   - 现状：插件只能通过快照对比模拟，且只在 t+1min 的 tick 发现；站点集数探测无法在主程序刷新前产生效果。
   - 建议接口：`subscribe.episodes_refresh` 链式事件带可回写字段（`total_episode`、`updated`、`reason`）。

4. **插件命令总线 / 远程指令（`/subscribe_toggle` 等价物）**
   - 目标：支持插件注册斜杠命令或外部消息指令（如 Telegram bot 命令），CineCircuit 目前没有等价机制。
   - 建议接口：插件 manifest 声明 `commands`（`name`、`description`），宿主将用户命令路由到插件 `handle_command` 回调。

5. **插件下载任务与订阅的显式归属字段**
   - 目标：下载器任务元数据中稳定携带 `subscription_id` 与 `source_key/source_id`，不依赖标签推断。
   - 现状：`DownloadTaskMedia` 仅在部分路径写入，插件需按任务标签（`CineCircuit`）+ 标题/身份回退匹配，存在误判与漏判。
   - 建议：在 `downloader.list_tasks` 返回中显式给出 `subscription_id`、`subscription_acquisition_id`，并在 `download.added` / `download.deleted` 事件中携带同一字段。

6. **插件通知模板与富文本**
   - 目标：支持 MP 风格的插件通知模板变量与结构化字段（`notice_type`、`template_vars`、`mediainfo`、`link`）。
   - 现状：`notification_type="plugin"` 仅接受标题/正文/图片/链接纯文本。
   - 建议：`notifications.send` 接受 `template_vars` 与 `notice_type`，或在插件 `deliver_notification` 中开放结构化字段透传。

7. **订阅来源缓存访问接口**
   - 目标：插件只读访问当前订阅来源缓存（PT/Telegram/资源站）以复用站点集数与完结证据。
   - 现状：插件直接读取 `/config/cache/subscription-sources/*.json.gz` 文件（可用但属内部实现），且缓存文件路径/格式变化会破坏适配。
   - 建议：提供只读 SDK 或 HTTP（`GET /api/plugins/{id}/sdk/.../subscription-cache?source=...`），并公开候选条目 schema。

8. **下载器实例能力补齐**（Issue #22）
   - 目标：`DownloaderService`/适配器提供 `pause`/`resume`/`delete` 之外的批量操作（批量暂停/恢复/删除/标签/限速），并明确部分失败语义。
   - 现状：`find_task` 及按 hash 查询接口对 infohash 大小写敏感（qB 通常小写、部分实现/历史数据大写），同一 hash 因大小写不一致被误判为任务不存在，影响删种监控、手动删种事件、下载待定释放与洗版任务识别。
   - 建议：宿主统一 `casefold()`/小写比较，并保证 qBittorrent / Transmission 等适配器行为一致；补充各适配器 hash 大小写与字段差异文档。插件侧 `_ExecutedTorrents` 仅为规避，无法覆盖所有宿主路径。

> 以上 1~7 项已在 `misthanl/cinecircuit-docs` 提交 Issue #9~#15；代码审查（0.8.1.7）新增发现已提交 Issue #16~#20，共享 worker 模块隔离见 Issue #21，下载器能力补齐见 Issue #22：

9. **插件 API 长响应被截断 / 缺少随包前端静态资源通道**（Issue #16）
   - 现状：插件 API 返回的普通字符串被截断到 4000 字符，配置页内嵌 MoviePilot 前端产物只能依赖未公开的 `data:image/png;base64,` 前缀豁免规则传输。
   - 建议：提供 `handle_public_api` 二进制/静态资源通道，或 manifest 声明 `frontend_assets`；不要按内容截断字符串。

10. **插件状态存储配额与批量接口不足**（Issue #17）
    - 现状：单值 256 KiB、单 namespace 10,000 key、`get_many` 每批 20 个；缺少 `delete_prefix`/`prune` 批量清理接口与占用展示，插件只能自建 `__chunked__` 分块协议。
    - 建议：SDK 原生大对象分块/合并、`delete_prefix`/`prune`、`get_prefix`、状态占用统计。

11. **一次性动作开关缺少宿主级持久化复位或 action 字段类型**（Issue #18）
    - 现状：`configuration.consume_switch` 只返回值不持久化复位；插件每次 tick 重新 bootstrap，开关不主动消费会被重复触发。
    - 建议：`consume_switch` 持久化复位，或配置 schema 支持 `input_type: "action"` 按钮字段。

12. **下载器任务列表接口完善（分页 total / 来源类型 / 任务→整理记录映射）**（Issue #19）
    - 现状：`list_tasks` 只能按全局标签过滤并截断，缺 `source_kind`、`total` 与「任务→organizer_history」稳定映射，工具清理/下载器重启易被误判为手动删种。
    - 建议：分页 `offset/limit/total`、`source_kind`、`organizer.completed` 附带 `download_hash`/`subscription_id`、各适配器字段差异文档。

13. **`organizer.completed` 事件补充 `info_hash`/`subscription_id` 与只读整理历史查询接口**（Issue #20）
    - 现状：事件只有 `destination`/`item_name`/`items[]`，插件需模糊匹配 `organizer_history` 最近 200 条，可能误命中其他整理记录。
    - 建议：事件 payload 增加 `info_hash`、`subscription_id`、`source_key`、`source_id`、`season`、`episode`、`organizer_history_id`；提供只读 `organizer.history.list/by_hash` SDK。

14. **共享扩展进程的插件模块隔离 / 卸载清理契约缺失**（Issue #21）
    - 现状：CineCircuit 把所有插件放在同一个扩展 worker 进程运行，但 `sys.modules` 是全局共享的。多个插件各自注册同名 `app.*` 兼容伪模块时，后安装者覆盖先安装者；任一插件停用/卸载时按模块名批量 `pop`，会删除另一个插件仍在使用的模块，导致后续运行报 `No module named 'app.schemas'` 等错误。
    - 影响：多个含 MoviePilot 兼容层的插件（魔流、订阅助手增强版等）无法可靠共存；停用一个插件会破坏已启用插件；插件只能各自维护对象身份自愈，无法根治。
    - 建议：主程序为每个插件提供独立模块命名空间/子解释器或导入隔离上下文；至少提供生命周期钩子与 cleanup 契约，并明确禁止跨插件全局 `sys.modules` 清理。文档需说明扩展进程是共享的，以及插件可安全使用哪些模块名。

## 三、已知适配风险与规避

- **订阅状态竞态**：CC 订阅状态 `state` 仅支持 `S/C` 与 `enabled=false` 并存；插件将待定 P 映射为停用 + 生命周期版本校验（`_pending_cc_lifecycle`），若 CC 在此期间修改 `lifecycle_version`，待定会自然过期并按普通停用处理。
- **下载待定与手动删种**：CC 整理成功后自动从下载器移除任务；插件通过 `organizer_history` 成功记录返回完成态种子，避免误判手动删种；手动删种依赖 `download.deleted` 事件（CC 路由已发布），若下载器侧离线删除未经过 CC 路由则会在下次下载巡检按缺失处理。
