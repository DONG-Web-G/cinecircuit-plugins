# Emby 用户管理

基于 [4Nest/MoviePilot-Plugins 的 EmbyUserManager 1.3.0](https://github.com/4Nest/MoviePilot-Plugins/tree/a374640c37b6fcaf49d331ab2a6434e2e0985c5d/plugins.v2/embyusermanager) 移植，前端改编自同一提交的 [AppPage.vue](https://github.com/4Nest/MoviePilot-Plugins/blob/a374640c37b6fcaf49d331ab2a6434e2e0985c5d/frontend/embyusermanager/src/components/AppPage.vue) 和 [Config.vue](https://github.com/4Nest/MoviePilot-Plugins/blob/a374640c37b6fcaf49d331ab2a6434e2e0985c5d/frontend/embyusermanager/src/components/Config.vue)。适配 CineCircuit 1.6.3、插件 API v2。

## 安装与权限

1. 在 CC 媒体服务器设置中连接 Emby，确认 API Key 可读取用户和媒体库。多实例请使用不同的名称。
2. 在插件库添加 DONG-Web-G/cinecircuit-plugins，刷新并安装「Emby 用户管理」。核对插件来源和授权后启用。在「已安装」中直接点击插件卡片，打开「数据统计」弹窗，管理用户、查看订阅或处理审批。已安装的插件会从可安装列表中隐藏。
3. **账号写入默认关闭**。在卡片右上角菜单选择「配置」，点击「CC 设置」，按需分别开启「允许修改 Emby 账号」和「允许管理同名 CC 普通账号」。后者允许停用或删除同名 CC 普通账号、删除其订阅。操作前核对账号归属，重名不代表同一人。CC 管理员不参与本地账号联动。
4. 在「配置」里设置实例范围、名单及免审用户。点击「查看用户与审批」可进入数据统计，切换前请先保存更改。数据统计中的「准入与审批策略」共用同一份配置。名单按用户名精确匹配。停用账号与被禁用的 Emby 实例账号不能申请。管理员可从 CC 自己的管理入口恢复本地账号。

## 仪表盘组件

在「已安装」中选择 Emby 用户管理的「配置」，打开顶部的「打开组件」并保存。开关默认关闭。若仪表盘布局中隐藏了「插件组件」，请在布局编辑中将其显示。

- 圆环展示全部用户的准入分布。同名账号只计算一次，统计范围与「数据统计」中的用户列表一致，包含仅有本地记录的普通账号。
- 点击圆环查看全部用户，点击准入状态或「已关联 CC」打开对应的筛选结果。点击「待审批」可直接处理申请。关闭弹窗时刷新统计，也可点击右上角手动刷新。
- 仪表盘只接收汇总数字。未连接的实例会影响统计结果，请先检查右上角的实例连接情况。

[仪表盘组件预览](https://github.com/DONG-Web-G/cinecircuit-plugins/blob/main/docs/embyusermanager/dashboard.png) · [透明主题用户卡片预览](https://github.com/DONG-Web-G/cinecircuit-plugins/blob/main/docs/embyusermanager/users-glass.png)（均使用演示数据）

## 使用

- 用户列表合并同名账号。编辑时先选实例，再设置用户名、密码、隐藏、远程访问、下载、转码、播放并发和媒体库。创建时可以复制模板的整套权限，**包括管理员权限**。留空初始密码会在浏览器生成随机密码，成功后只展示一次。编辑时开启重置并留空会清除密码。
- 每个用户的订阅数量可点开查看明细。删除对话框列出清理范围，Emby 账号删除会覆盖所列实例。CC 账号和订阅需另行勾选。删除 CC 账号或清理订阅也会移除其待审申请。跨服务操作无法合并为一个事务，部分失败时请刷新核对。
- **CC 1.6.3 的名单和审批仅对本插件的消息命令生效**。CC 尚无原生 Emby 登录与订阅创建前拦截接口。原生网页及其他订阅入口仍按 CC 的规则运行。「禁登 CC」操作单独调用 CC 的本地停用功能。修改 Emby 用户名不会改动 CC 用户名和订阅归属。详见 [SDK 需求 #5](https://github.com/misthanl/cinecircuit-plugins/issues/5)。
- 普通用户应先用同名 CC 账号绑定 Telegram 或企业微信，向 CC 的消息渠道发送 `/emby_request movie 550`（电影）或 `/emby_request tv 1399 1`（剧集）。数字依次为 TMDB ID、季号。CC 需能查询 TMDB。收到排队回复后，任务每 60 秒检查一次，每轮最多处理 10 条新申请。管理员、免审账号及关闭审批时的合规申请会直接提交。失败原因见插件运行记录。
- 剧集申请使用 TMDB 默认季序。未收录该季或暂时无法获取季列表时不会创建订阅。已有同季或整剧订阅的用户无需重复申请。
- 打开订阅审批页可搜索、筛选、批量通过当前结果、标记手动入库、拒绝及清理历史。通过后以申请人的 CC 用户 ID 提交。手动入库仅记入插件审批历史，不建立活动订阅或改写 CC 原生历史。保留最近 200 条已处理记录，待审批不计入上限。
- Telegram 卡片可选。为 CC 管理员绑定 Telegram 用户 ID，在「配置」里的「CC 设置」填写**独立审批 Bot** 的 Token，并允许通知。不要复用 CC 或其他服务收消息的机器人，不要为此 Bot 配置 Webhook。先与专用 Bot 开始会话，在策略中开启卡片，Chat ID 留空时使用首个已绑定的可用管理员私聊。群组需指定 Chat ID。卡片和回调由定时任务轮询，可能延迟一轮，只有绑定的有效管理员可在原会话的原卡片上操作。

## 维护

插件调用 CC 1.6.3 的 AuthService、ConfigService、PluginStateGateway 和订阅写入服务，使用已配置的 Emby 连接。部分服务属于宿主内部接口，升级 CC 后应复测。插件不修改主程序文件或数据库结构。管理员页面通过 CC 鉴权，未开放公共 HTTP 接口。

前端源码和构建配置位于仓库的 `tools/embyusermanager`。在该目录使用 Node 22+ 和 pnpm 11 运行 `pnpm install --frozen-lockfile`、`pnpm build`。提供 Playwright 和 Chrome 后运行 `node smoke.cjs`。后端需 Python 3.12+ 和 httpx，在仓库根目录运行 `python -m unittest tools.test_embyusermanager`。发布使用仓库的 `tools/release_plugin.py`。

图标来自 Pictogrammers Material Design Icons 7.4.47，许可见包内 MDI-LICENSE.txt。
