# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理。

## [1.4.4] - 2026-12-24

- 修复定时任务 Cron 时间/日期选择弹层中已选项对比度不足的问题：已选项改用蓝色高亮底色与加粗文字（深色/透明/浅色主题均可见）。

## [1.4.2] - 2026-12-24

- 修复组件图表样式 .hdh-* 与插件页类名冲突（.dw2-root 作用域隔离）。
- 统计页卡片/头部/表头适配 CC 透明（glass）主题。
- 去掉 12 秒全局轮询，改为页面切换时刷新。

## [1.4.1] - 2026-12-24

- 修复组件图表样式 `.hdh-bar/.hdh-card/.hdh-chip/.hdh-empty/.hdh-head` 与插件页类名冲突（组件样式统一 `.dw2-root` 作用域隔离）。
- 去掉 12 秒全局轮询，改为按需刷新。

## [1.4.0] - 2026-12-24

- 组件卡片、操作栏等适配 CC 透明（glass）主题：随主题变量切换半透明背景与毛玻璃模糊效果。

## [1.3.17] - 2026-12-23

- 今日已签到的定时唤醒改为 idle 静默返回，不再写入「今日已签到，跳过」运行记录。
- 清理未使用的局部变量；PLUGIN_VERSION 与 manifest 同步。

## [1.3.4] - 2026-12-23

- 数据统计页单屏布局：顶部账号胶囊 + 指标条 + 快捷操作，左栏 5 周签到日历与运行状态，右栏签到记录/运行记录 Tab 切换；窄屏自动回退滚动

## [1.3.3] - 2026-12-22

- 修复 `cf_solved`/`cf_clearance` 持久化检查位于 `checkin()`/`get_account_info()` 之前导致永不执行的 Bug，以及配置 Cookie 存在时始终忽略 `session_cookie` 中已过盾 `cf_clearance` 的问题。
- 修复 `SimulatedBrowser` 未吸收响应 `Set-Cookie` 及多个 `Set-Cookie` 响应头互相覆盖的问题。
- 补齐 `manifest.json` 的 `hdhavensignin.retry` 事件与 `event_consumer` 能力并放开重试延迟上限；修复签到奖励误用总积分余额、`cf` 接口超时配置、`onlyonce` 门控与非法 Cron 死循环问题。

## [1.3.2] - 2026-12-22

- 签到失败通知固定附加一句「未完成原因」提示：`未完成原因：站点检测到网络环境变化：请在与插件相同的代理节点下重新登录并完成人机验证，再更新 Cookie`，方便用户一眼判断失败后该怎么做（无需再对照站点的 `SESSION_VERIFY_REQUIRED` 报错原文）。

## [1.3.1] - 2026-12-22

- 识别站点「网络环境变化需二次验证」响应（HTTP 403 `SESSION_VERIFY_REQUIRED`，文案「网络环境已变化，请完成人机验证后继续」）：
  - `get_account_info`（`/api/auth/me`）与 `checkin` 均给出明确可操作提示：Cookie 仍有效但当前出口（代理/网络）与登录时不同，站点要求完成一次 Turnstile 二次验证（`/verify-session`）；
  - 提示用户在同一出口的浏览器打开 `https://hdhaven.com/verify-session` 完成验证后重新复制 Cookie，或改用 OPENAPI 授权。

## [1.3.0] - 2026-12-22

- **改为纯 Cookie 登录**：删除账号密码登录（配置项 `username` / `password` 已移除），只保留「会话 Cookie」配置（必填，含 `hdh_session`）。
  - 移除 `client.login()` / Turnstile token 获取（`mint_turnstile_token`）；`browser_login.run_browser_checkin` 账号密码登录流程一并移除；`browser_login.browser_clearance` 保留（真实浏览器过 Cloudflare 盾并回传含 `cf_clearance` 的 Cookie）。
  - 签到与账号刷新只用 Cookie：Cookie 失效（401）时提示重新复制 Cookie，不再尝试自动重新登录。
  - 配置更新后仍兼容旧数据：历史配置里的账号密码字段会被忽略。
  - 配置校验要求填写「会话 Cookie」。

## [1.2.2] - 2026-12-22

- 代码审查修复（Cloudflare 过盾相关）：
  - `_goto_robust` 修复：`wait_until="commit"` 下 301/302/303/304/307/308 重定向被误判为导航失败并重试的问题（302 跳转后页面已正常加载，误判会把正常页面搞丢）。
  - `Set-Cookie` 解析修复：`Expires=Thu, 01 Jan 1970 00:00:00 GMT` 中的逗号不再被 `split(",")` 拆坏；多条 Set-Cookie 正确拆分；删除标记（空值 + `Max-Age=0`/1970）不再写入会话。
  - 挑战判定增强：识别中文挑战标题（请稍候 / 正在检查您的浏览器 / 安全验证 / 人机验证等）与 `#__NEXT_DATA__`；只有挑战标题/壳元素/Turnstile 无 token 且页面无业务内容才算挑战，正常页面上的静态 Turnstile 组件不再误判。
  - 「被拦截」页（1020/1035 Access Denied / 您已被屏蔽）此前被当作「没有挑战」继续往下走，现明确判定为挑战并给出准确失败提示；`_solve_cf_challenge` 遇到拦截页直接判失败。
  - Turnstile 点击增强：兼容 Playwright 真实 `ElementHandle`（`el.click()` 不存在时退回 `frame.click()`/`page.click()`），支持 `#challenge-stage` 与确认按钮。
  - 过盾重试有上限：无有效 clearance 时最多 3 次，持有未过期 clearance 仍被挑战时最多刷新 1 次，避免死循环。
  - `cf_clearance` 判断统一为「存在非空值」：`cf_clearance=; Max-Age=0` 或空值不再当作有效 clearance。
  - `warmup()` 吸收首页 Set-Cookie 到会话；`_extract_session_cookie` 与 `_absorb_cookies` 共用同一套 Set-Cookie 解析。
  - `browser_clearance` / `run_browser_checkin` 去掉硬编码 `hdhaven.com`，按配置的站点域名过滤 Cookie（含子域）。
  - 浏览器登录成功判定收紧：只认「退出登录 / 个人中心」等明确标志（不再把登录页的「签到/积分」页脚文字当成功），并识别密码错误等失败提示。
  - 过盾失败时不再错误延长旧的 `cf_clearance` 有效期（20 分钟）。

## [1.2.1] - 2026-12-22

- 修复栖影未登录访问首页时返回 307 跳转 `/login` 被误判为过盾失败的问题：仿真浏览器过盾会跟随到登录页继续检测/等待 `cf_clearance`。
- 修复 `Set-Cookie: hdh_session=; Max-Age=0 / Expires=1970` 这类删除 Cookie 的响应被当成有效值写入会话的问题。
- 1.2.0 的过盾修复以本版本号重新发布，便于已安装 1.2.0 的宿主正常升级。

## [1.2.0] - 2026-12-22

- **借鉴 MoviePilot「人人人守护者（AudiencesKeeper）」的过 Cloudflare 盾方案**：
  - `browser_session.detect_cf_challenge`：统一识别挑战页（Just a moment / Attention Required / Checking your browser / Turnstile / cf-chl / 403·503 HTML 阻断页），业务 JSON（如 403 BROWSER_REQUIRED）不再误判；
  - `SimulatedBrowser.fetch_clearance`：仿真浏览器导航首页等待 `cf_clearance` 下发（HTTP 层过盾）；
  - `HDHavenClient`：遇到挑战页且未持有有效 clearance 时自动过盾（真实浏览器 `browser_clearance` 优先，其次仿真导航），拿到 Cookie 合并进会话后重试原请求一次；
  - `browser_login` 新增 `browser_clearance`，并移植 AudiencesKeeper 的容错导航 `_goto_robust`、挑战状态快照 `_cf_state/_has_cf_challenge`、轮询等待 `_solve_cf_challenge` 与 Turnstile 三策略点击 `_click_turnstile_if_present`；登录流程在导航后、提交后都会处理 Cloudflare 挑战；
  - 新增配置项「遇到 Cloudflare 盾自动过盾」（默认开）、API `POST /cf`（立即过盾并刷新 Cookie）、页面「通过 CF 盾」按钮与 CF 盾状态展示（是否持有 `cf_clearance`、最近过盾时间/结果）；
  - 状态记录 `cf_state`（last_time / last_success / last_success_time / last_failure_time / message），成功过盾后自动把含 `cf_clearance` 的 Cookie 写回会话。
- 修复：过盾后 401 重登会清空旧的过盾状态并重新按需过盾。

## [1.1.1] - 2026-12-22

- 修复仿真浏览器在已有 Cookie 模式下未把 Cookie 注入浏览器上下文的问题（现在会 `context.add_cookies` 后再请求接口）。
- 真实浏览器路径不再复用状态里可能过期的旧 Cookie：每次由浏览器重新登录刷新（配置里的 Cookie 仍优先生效）。
- 浏览器路径已带回账号信息时不再二次打开浏览器刷新账号，避免重复耗时。

## [1.1.0] - 2026-12-22

- **新增仿真浏览器**（`browser_session.py` + `browser_login.py`）：
  - HTTP 层仿真：模拟 Chrome 的完整请求头（UA / sec-ch-ua / sec-fetch-* / Referer / Origin / 语言 / 视口）与 TLS 指纹（`curl_cffi` 可用时用浏览器指纹，否则退回 `httpx`），并内置请求节流与 Cookie 合并（Set-Cookie 自动回写会话）。
  - 真实浏览器流程：宿主有可用的 Playwright 浏览器内核时，自动打开栖影登录页、填写账号密码、点击 Turnstile 验证、提交登录，之后用浏览器 Cookie 调用签到/账号接口完成整套流程（`run_browser_checkin`）。
  - 新增配置项「启用浏览器仿真」（默认开启）；页面「快捷操作」显示仿真浏览器状态（开关/TLS 指纹/真实浏览器可用）。
- 代码审查修复：
  - 修复 `_is_cloudflare_challenge` 误把业务 403 JSON（BROWSER_REQUIRED 等）判定为 Cloudflare 质询的问题（现只认 HTML 挑战页）。
  - 仅账号密码、未填 Cookie 时不再要求同时满足“账号+密码”才能用已保存的会话 Cookie（`_refresh_account` 补凭据校验，缺凭据给出明确提示）。
  - `base_url` 通过 `resolve_base_url` 校验（仅接受 http/https 地址，防止非法地址被写入请求）。
  - 清理未使用导入与死代码（common.py 的 PNG 解析、ISO 解析等）。

## [1.0.2] - 2026-12-22

- 登录前探测 playwright/浏览器是否真正可用（缓存结果）；不可用时不尝试启动浏览器，直接提示使用「会话 Cookie」，避免出现 “Connection closed while reading from the driver” 之类的底层错误。

## [1.0.1] - 2026-12-22

- Cookie 失效（401）时给出明确提示「请重新复制 Cookie」，不再悄悄尝试 Turnstile 登录。
- Turnstile 不可用时的提示文案更明确，引导使用「会话 Cookie」配置项。
- README/CHANGELOG 补充 Cookie 优先的使用说明。

## [1.0.0] - 2026-12-22

- 首次发布：栖影（HDHaven，https://hdhaven.com）每日自动签到插件。
- 支持普通签到与赌狗签到两种模式（赌狗签到有几率暴击多倍积分，也有几率扣除积分）。
- 登录使用账号密码 + Cloudflare Turnstile 人机验证，会话 Cookie（`hdh_session`）持久化在插件状态，下次运行自动复用。
- 优先支持在配置中粘贴浏览器 Cookie（含 `hdh_session`）免验证码登录；未填 Cookie 时尝试 Playwright 自动完成 Turnstile（需宿主环境已安装 playwright 与浏览器内核），不可用时给出明确提示。
- 每日定时签到（Cron，默认 08:30），支持失败重试次数与间隔；自动识别 401/409/429/403 BROWSER_REQUIRED/Cloudflare 质询等状态并做对应处理。
- 数据统计页展示账号信息（昵称、等级、积分、保号期限、今日签到状态）、最近签到记录与运行记录；支持立即签到、立即刷新账号信息。
- 签到结果可通过 CineCircuit 通知渠道推送；历史记录保留天数可配置。
