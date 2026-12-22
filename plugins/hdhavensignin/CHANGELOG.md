# 更新日志

本项目遵循语义化版本号（MAJOR.MINOR.PATCH），版本号从 `1.0.0` 起统一管理。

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
