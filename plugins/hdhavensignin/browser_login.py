"""真实浏览器（Playwright）登录辅助：生成一次性 Cloudflare Turnstile token，并在页面里完成签到。

宿主运行环境若没有可用的 playwright/浏览器内核，本模块会抛出明确错误，插件随后
提示用户改用「粘贴 Cookie」的方式登录。

两类能力：
1. ``mint_turnstile_token``：只用真实浏览器生成一次性的 Turnstile token（保持向后兼容）；
2. ``run_browser_checkin``：用真实浏览器打开栖影站点，**自动在登录页填写账号密码并提交登录**
   （Turnstile 由浏览器环境自行完成），登录成功后携带浏览器 Cookie 调用签到 / 账号信息接口
   —— 相当于一个“仿真浏览器”完成与人工在浏览器里操作一致的全流程。
"""
from __future__ import annotations

import time
from typing import Any, Dict, Optional, Tuple

DEFAULT_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/128.0.0.0 Safari/537.36"
)


# ------------------------------------------------------------------ 基础探测
_AVAIL_CACHE: Optional[bool] = None


def playwright_available() -> bool:
    """快速探测：playwright 可导入且至少存在一个可用的浏览器可执行文件（结果缓存）。"""
    global _AVAIL_CACHE
    if _AVAIL_CACHE is not None:
        return _AVAIL_CACHE
    _AVAIL_CACHE = _probe_playwright()
    return _AVAIL_CACHE


def _probe_playwright() -> bool:
    try:
        import playwright  # noqa: F401
    except Exception:
        return False
    try:
        from playwright.sync_api import sync_playwright  # type: ignore
        import os

        with sync_playwright() as pw:
            exe = pw.chromium.executable_path
            if not exe or not os.path.exists(exe):
                return False
            browser = pw.chromium.launch(headless=True)
            try:
                browser.close()
            except Exception:
                pass
            return True
    except Exception:
        return False


def reset_availability_cache() -> None:
    """测试用：清空可用性缓存。"""
    global _AVAIL_CACHE
    _AVAIL_CACHE = None


# ------------------------------------------------------------------ 仅生成 token（兼容旧接口）
def mint_turnstile_token(site_key: str, base_url: str, timeout: int = 45) -> str:
    """在真实浏览器的登录页上下文中执行 turnstile.render，轮询拿到一次性 token。"""
    site_key = str(site_key or "").strip()
    base_url = str(base_url or "https://hdhaven.com").rstrip("/")
    if not site_key:
        raise ValueError("缺少 Turnstile site key")
    try:
        from playwright.sync_api import sync_playwright  # type: ignore
    except Exception as exc:  # pragma: no cover
        raise RuntimeError(
            "宿主环境没有安装 playwright，无法自动完成人机验证；请在配置里粘贴浏览器 Cookie 作为替代"
        ) from exc

    deadline = time.monotonic() + max(10, int(timeout or 45))
    with sync_playwright() as pw:
        try:
            browser = pw.chromium.launch(headless=True)
        except Exception as exc:  # pragma: no cover
            raise RuntimeError(f"无法启动浏览器内核：{exc}") from exc
        try:
            context = browser.new_context(
                viewport={"width": 1280, "height": 900},
                locale="zh-CN",
                user_agent=DEFAULT_UA,
            )
            page = context.new_page()
            page.goto(f"{base_url}/login", timeout=45000, wait_until="domcontentloaded")
            try:
                page.wait_for_function(
                    "() => typeof window.turnstile !== 'undefined'",
                    timeout=max(5, int((deadline - time.monotonic()) * 1000)),
                )
            except Exception as exc:
                raise RuntimeError("登录页未加载 Turnstile 脚本") from exc
            page.evaluate(
                """(key) => {
                    window.__hdhToken = "";
                    const host = document.createElement('div');
                    host.id = '__hdh_turnstile_host';
                    host.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:2147483647';
                    document.body.appendChild(host);
                    try {
                        window.turnstile.render(host, {
                            sitekey: key,
                            action: 'login',
                            callback: (token) => { window.__hdhToken = token || ''; },
                            'error-callback': (err) => { window.__hdhErr = String(err || ''); },
                        });
                    } catch (e) {
                        window.__hdhErr = String(e);
                    }
                }""",
                site_key,
            )
            token = ""
            while time.monotonic() < deadline:
                token = str(page.evaluate("() => window.__hdhToken || ''") or "")
                if token:
                    break
                time.sleep(0.5)
            if not token:
                err = str(page.evaluate("() => window.__hdhErr || ''") or "")
                raise RuntimeError(f"Turnstile 验证未通过{('：' + err) if err else ''}")
            return token
        finally:
            try:
                context.close()
            except Exception:
                pass
            try:
                browser.close()
            except Exception:
                pass


# ------------------------------------------------------------------ Cloudflare 盾处理（参考 MoviePilot 人人人守护者 AudiencesKeeper）
# 关键思路来自 AudiencesKeeper：
#   1. 导航要「容错」：403/503 可能正是进入挑战页，只要页面出现挑战提示就继续等待，
#      不把同域跳转当成成功；
#   2. 静态 Turnstile 组件存在 ≠ 被拦截：只有标题/挑战页元素/blocked 文本能判定挑战；
#   3. 等待自动通过，并有界点击 Turnstile（iframe checkbox → 坐标点击 → 组件容器）；
#   4. 用结构化页面快照（标题/挑战元素/是否已登录）判断是否真正通过，而不是只看 URL。

# 挑战页标题/阻断文案（中英文）：
CF_CHALLENGE_TITLE_PATTERNS = (
    "just a moment",
    "attention required",
    "checking your browser",
    "verify you are human",
    "cf-chl",
    "请稍候",
    "正在检查您的浏览器",
    "安全验证",
    "安全检查",
    "请完成安全验证",
    "人机验证",
    "无法访问此网站",
    "验证您是人类",
)
CF_BLOCKED_PATTERNS = (
    "access denied",
    "you have been blocked",
    "unable to access",
    "sorry, you have been blocked",
    "cf-error-details",
    "error 1020",
    "error 1035",
    "您已被屏蔽",
    "访问被拒绝",
)

CF_STATE_JS = r"""() => {
    const visible = el => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
    };
    // 挑战壳元素（5 秒盾 / 运行中提示）与 Turnstile 组件分开统计：
    // Turnstile 静态组件存在于正常业务页面（如登录页）时不算挑战本身。
    const shells = [...document.querySelectorAll('#challenge-stage, #challenge-running, #challenge-spinner, #cf-challenge-running, #cf-please-wait, #challenge-error-text, #cf-error-details')];
    const running = !!document.querySelector('#cf-challenge-running, #cf-please-wait, #challenge-spinner, #challenge-stage');
    const shellVisible = shells.some(visible);
    const turnstileWidgets = [...document.querySelectorAll('.cf-turnstile, iframe[src*="challenges.cloudflare.com"]')];
    const turnstileVisible = turnstileWidgets.some(visible);
    const tokens = [...document.querySelectorAll('[name="cf-turnstile-response"], #cf-token')];
    const tokenReady = tokens.some(el => !!(el.value || '').trim());
    const title = document.title || '';
    const titleChallenge = /just a moment|attention required|checking your browser|verify you are human|请稍候|正在检查您的浏览器|安全验证|安全检查|请完成安全验证|人机验证|验证您是人类/i.test(title);
    const bodyText = (document.body?.innerText || '').slice(0, 3000);
    const textChallenge = /just a moment|checking your browser|verify you are human|正在检查您的浏览器|请完成安全验证|验证您是人类|人机验证/i.test(bodyText);
    const html = (document.documentElement?.innerHTML || '').slice(0, 6000).toLowerCase();
    const blockedPage = /access denied|you have been blocked|cf-error-details|error 1020|error 1035|您已被屏蔽|访问被拒绝/.test(html)
        || /access denied|you have been blocked|您已被屏蔽|访问被拒绝/.test(bodyText.toLowerCase());
    const loginForm = !!document.querySelector('#username, input[name="username"], input[type="password"]');
    const nextData = !!document.querySelector('#__next, #__next_data, script#__NEXT_DATA__');
    return {
        title: title,
        url: location.href || '',
        shellVisible: shellVisible,
        running: running,
        turnstileVisible: turnstileVisible,
        turnstileWidgets: turnstileWidgets.length,
        tokenPresent: tokens.length > 0,
        tokenReady: tokenReady,
        titleChallenge: titleChallenge,
        textChallenge: textChallenge,
        blockedPage: blockedPage,
        loginForm: loginForm,
        nextData: nextData,
    };
}"""


def _cf_state(page: Any) -> Dict[str, Any]:
    """读取页面上的 Cloudflare 挑战状态（静态组件存在不算挑战本身）。"""
    try:
        return page.evaluate(CF_STATE_JS) or {}
    except Exception:
        return {}


def _has_cf_challenge(page: Any) -> bool:
    """页面当前是否仍处于 Cloudflare 挑战状态。

    注意：
    - ``blockedPage``（1020/1035 等「被拦截」页）无法靠等待/点击通过，必须明确
      报告为「被拦截」而不是当作「没有挑战」继续往下走；
    - 静态 Turnstile 组件存在于正常页面（登录页自带）时不算挑战：只有挑战标题、
      挑战壳元素、或 Turnstile 没有拿到 token 且页面本身没有业务内容时才判挑战。
    """
    try:
        state = _cf_state(page)
    except Exception:
        return False
    if state.get("blockedPage"):
        return True
    if state.get("titleChallenge") or state.get("running") or state.get("shellVisible"):
        return True
    if state.get("textChallenge"):
        return True
    # 正常业务页面（有登录表单/Next 数据）即使渲染了 Turnstile 组件也不算被拦截
    page_loaded = bool(state.get("loginForm") or state.get("nextData"))
    if state.get("turnstileVisible") and not state.get("tokenReady") and not page_loaded:
        return True
    return False


def _turnstile_state_text(page: Any) -> str:
    """读取 Turnstile iframe 的当前状态文本（用于日志提示）。"""
    try:
        for frame in page.frames:
            if "challenges.cloudflare.com" in (frame.url or ""):
                try:
                    txt = frame.evaluate(
                        "() => document.body ? document.body.innerText.replace(/\\s+/g,' ').trim().slice(0,80) : ''"
                    )
                    if txt:
                        return txt
                except Exception:
                    continue
    except Exception:
        pass
    return ""


def _goto_robust(page: Any, url: str, rounds: int = 3, timeout_ms: int = 25000) -> Tuple[bool, str]:
    """容错导航：403/503 若进入挑战页也视为「导航完成」，交给过盾流程处理。

    参考 AudiencesKeeper._goto_robust：HTTP 错误或超时不会因同域而算成功，
    但 403/503 且页面出现挑战提示时允许继续等待验证。

    注意：``wait_until="commit"`` 下 ``response.status`` 是**第一个**响应的状态码，
    301/302/303/304/307/308 都是正常重定向（页面最终会加载出来），不能当成失败；
    302 跳转失败重试反而会把正常页面搞丢。
    """
    last_err = "未取得页面响应"
    for i in range(rounds):
        try:
            response = page.goto(url, wait_until="commit", timeout=timeout_ms)
            try:
                page.wait_for_load_state("domcontentloaded", timeout=15000)
            except Exception:
                pass
            page.wait_for_timeout(1200)
            status = response.status if response else 0
            if 200 <= status < 400 or status == 0:
                # 200-3xx 正常/重定向，或拿不到响应对象（如 SPA 客户端跳转）都视为导航完成
                return True, f"导航完成（第 {i + 1} 次尝试，HTTP {status}）"
            if status in (403, 429, 503) and _has_cf_challenge(page):
                return True, f"已进入 Cloudflare 挑战页（HTTP {status}），等待验证"
            last_err = f"HTTP {status}"
        except Exception as exc:
            last_err = f"导航异常（{type(exc).__name__}）"
        if i + 1 < rounds:
            try:
                page.wait_for_timeout(1500)
            except Exception:
                break
    return False, last_err


def _solve_cf_challenge(page: Any, timeout_s: int = 45) -> bool:
    """轮询等待 Cloudflare 5 秒盾 / Turnstile 自动完成或触发点击，最长 timeout_s 秒。"""
    deadline = time.monotonic() + max(5, int(timeout_s or 45))
    last_click = 0.0
    clicks = 0
    while time.monotonic() < deadline:
        state = _cf_state(page)
        if state.get("blockedPage"):
            # 1020/1035 等被拦截页无法靠等待/点击通过
            return False
        if not _has_cf_challenge(page):
            page.wait_for_timeout(800)
            state = _cf_state(page)
            if state.get("blockedPage"):
                return False
            if not _has_cf_challenge(page):
                return True
        now = time.monotonic()
        if clicks < 4 and (now - last_click) >= 3.5:
            if _click_turnstile_if_present(page):
                clicks += 1
                last_click = now
        page.wait_for_timeout(1200)
    state = _cf_state(page)
    return not _has_cf_challenge(page) and not state.get("blockedPage")


def _click_turnstile_if_present(page: Any) -> bool:
    """尝试点击 Turnstile 复选框 / 挑战确认按钮。

    策略顺序（与 AudiencesKeeper 一致，按可靠性从高到低）：
    1. Turnstile iframe 内的真实 checkbox / label / 提交按钮（支持 ``#challenge-stage`` 托管挑战）；
    2. 按真实鼠标坐标点击组件左侧复选框区域；
    3. 页面上的「验证 / Verify / 确认」按钮（托管挑战的交互页）。
    注意：Playwright 同步 API 的 ``ElementHandle`` 没有 ``.click()``（应调用 frame/page /
    locator 的 click），跨实现（假 page/真实 Playwright）统一走 try/except。
    """
    # 策略 1：frame 内真实 checkbox / label / 提交按钮
    try:
        for frame in list(page.frames or []):
            url = str(getattr(frame, "url", "") or "")
            if "challenges.cloudflare.com" not in url:
                continue
            for selector in (
                "input[type=checkbox]",
                "label",
                ".ctp-checkbox-label",
                "#challenge-stage",
                "button[type=submit]",
                "button:has-text('Verify')",
                "button:has-text('验证')",
            ):
                try:
                    el = frame.query_selector(selector)
                    if el is None:
                        continue
                    try:
                        el.click(force=True)  # 假 page / 兼容 moe 实现
                    except Exception:
                        try:
                            frame.click(selector, timeout=1500)
                        except Exception:
                            page.click(selector, timeout=1500)
                    return True
                except Exception:
                    continue
    except Exception:
        pass
    # 策略 2：按真实鼠标坐标点击组件左侧复选框区域
    try:
        box = page.evaluate(
            """() => {
                const f = [...document.querySelectorAll('iframe')]
                    .find(x => (x.src || '').includes('challenges'));
                if (!f) return null;
                const r = f.getBoundingClientRect();
                return r.width > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
            }"""
        )
        if box:
            x, y = box["x"] + 28, box["y"] + box["h"] / 2
            page.mouse.move(x, y, steps=8)
            page.wait_for_timeout(150)
            page.mouse.click(x, y)
            return True
    except Exception:
        pass
    # 策略 3：托管挑战页上的确认按钮
    for selector in ("#challenge-stage button", "button[type=submit]", "button:has-text('验证')"):
        try:
            page.click(selector, timeout=1200)
            return True
        except Exception:
            continue
    return False


# ------------------------------------------------------------------ 过 Cloudflare 盾（独立入口）
def browser_clearance(
    *,
    base_url: str,
    proxy: Optional[str] = None,
    cookie: str = "",
    timeout: int = 60,
) -> Dict[str, Any]:
    """用真实浏览器访问栖影首页并完成 Cloudflare 挑战，返回浏览器里的全部 Cookie。

    参考 AudiencesKeeper._refresh_with_context：注入现有 Cookie → 容错导航 →
    检测挑战并等待/点击 Turnstile → 把上下文全部 Cookie（含 cf_clearance）收集回来。
    返回 ``{"ok": True, "cookie": "...", "has_cf_clearance": bool, "real_browser": True}``；
    失败时 ``{"ok": False, "error": "..."}``。
    """
    base_url = str(base_url or "https://hdhaven.com").rstrip("/")
    try:
        from playwright.sync_api import sync_playwright  # type: ignore
    except Exception as exc:
        return {"ok": False, "error": f"宿主环境没有安装 playwright：{exc}"}
    # 站点主机名从 base_url 推导（配置了自定义站点地址时不再硬编码 hdhaven.com）
    try:
        from urllib.parse import urlparse as _urlparse

        parsed = _urlparse(base_url)
        site_host = (parsed.hostname or "").lower()
        cookie_domain = "." + site_host if site_host and not site_host.startswith(".") else site_host
    except Exception:
        site_host = "hdhaven.com"
        cookie_domain = ".hdhaven.com"
    try:
        with sync_playwright() as pw:
            launch_kwargs: Dict[str, Any] = {"headless": True}
            if proxy:
                launch_kwargs["proxy"] = {"server": proxy}
            browser = pw.chromium.launch(**launch_kwargs)
            try:
                context = browser.new_context(
                    viewport={"width": 1440, "height": 900},
                    locale="zh-CN",
                    timezone_id="Asia/Shanghai",
                    user_agent=DEFAULT_UA,
                )
                context.add_init_script(
                    "Object.defineProperty(navigator,'webdriver',{get:()=>undefined});"
                )
                if cookie:
                    try:
                        items = []
                        for part in str(cookie).split(";"):
                            if "=" in part:
                                k, v = part.split("=", 1)
                                if k.strip() and site_host:
                                    items.append({
                                        "name": k.strip(), "value": v.strip(),
                                        "domain": cookie_domain, "path": "/",
                                        "secure": parsed.scheme == "https",
                                    })
                        if items:
                            context.add_cookies(items)
                    except Exception:
                        pass
                page = context.new_page()
                nav_ok, nav_msg = _goto_robust(page, f"{base_url}/", rounds=2)
                if not nav_ok:
                    return {"ok": False, "error": f"打开栖影首页失败（{nav_msg}）"}
                page.wait_for_timeout(1200)
                if _has_cf_challenge(page):
                    cf_ok = _solve_cf_challenge(page, timeout_s=min(45, max(15, int(timeout * 0.6))))
                    if not cf_ok:
                        state_txt = _turnstile_state_text(page)
                        state_now = _cf_state(page)
                        blocked = bool(state_now.get("blockedPage"))
                        return {
                            "ok": False,
                            "error": ("浏览器被 Cloudflare 拦截（Access Denied / 1020）" if blocked
                                      else "浏览器未能通过 Cloudflare 盾")
                            + (f"（{state_txt[:60]}）" if state_txt else "（等待超时）"),
                        }
                cookies = context.cookies()
                parts = []
                has_cf = False
                for item in cookies:
                    name = str(item.get("name") or "")
                    value = str(item.get("value") or "")
                    item_domain = str(item.get("domain") or "").lstrip(".").lower()
                    if not name:
                        continue
                    # 只保留本站域名（含子域）的 Cookie，避免把第三方（如 challenges.cloudflare.com）带进会话
                    if item_domain and site_host and not (item_domain == site_host or item_domain.endswith("." + site_host)):
                        continue
                    parts.append(f"{name}={value}")
                    if name == "cf_clearance" and value:
                        has_cf = True
                cookie_str = "; ".join(parts)
                if not cookie_str:
                    return {"ok": False, "error": "浏览器未取得任何 Cookie"}
                return {
                    "ok": True,
                    "cookie": cookie_str,
                    "has_cf_clearance": has_cf,
                    "real_browser": True,
                }
            finally:
                try:
                    context.close()
                except Exception:
                    pass
                try:
                    browser.close()
                except Exception:
                    pass
    except Exception as exc:  # 兜底：不抛出
        return {"ok": False, "error": f"浏览器过盾异常：{exc}"}


# ------------------------------------------------------------------ 完整仿真浏览器流程
def _click_turnstile(page: Any, deadline: float) -> bool:
    """尝试点击页面上的 Turnstile 复选框；通过则返回 True（token 会被页面自己写入）。"""
    while time.monotonic() < deadline:
        tok = page.evaluate(
            "() => { const i = document.querySelector('input[name=\"cf-turnstile-response\"]'); "
            "return i ? (i.value || '') : ''; }"
        )
        if tok:
            return True
        try:
            frames = [f for f in page.frames if "challenges.cloudflare.com" in f.url]
            if frames:
                frame = frames[0]
                for selector in ("label", ".ctp-checkbox-label", "input[type=checkbox]", "#challenge-stage"):
                    try:
                        frame.click(selector, timeout=1200)
                        break
                    except Exception:
                        continue
        except Exception:
            pass
        # 用坐标点击 Turnstile iframe 内的复选框（常见位置：左侧 ~28px，垂直居中）
        try:
            box = page.evaluate(
                """() => {
                    const f = [...document.querySelectorAll('iframe')].find(x => x.src.includes('challenges'));
                    if (!f) return null;
                    const r = f.getBoundingClientRect();
                    return { x: r.x, y: r.y, w: r.width, h: r.height };
                }"""
            )
            if box and box["w"] > 0:
                page.mouse.move(box["x"] + 28, box["y"] + box["h"] / 2, steps=4)
                page.mouse.click(box["x"] + 28, box["y"] + box["h"] / 2)
        except Exception:
            pass
        page.wait_for_timeout(1000)
    return False


def run_browser_checkin(
    *,
    base_url: str,
    username: str,
    password: str,
    mode: str = "normal",
    timeout: int = 90,
    headless: bool = True,
    proxy: Optional[str] = None,
    cookie: str = "",
    fetch_account: bool = True,
) -> Dict[str, Any]:
    """用真实浏览器完成「打开登录页 → 填账号密码 → 过 Turnstile → 登录 → 调签到接口」。

    返回：
    - 成功：{"ok": True, "cookie": "hdh_session=...", "checkin": {...}, "account": {...}?}
    - 失败：{"ok": False, "error": "...", "stage": "..."}
    不会抛出异常（除参数错误），便于插件把失败原因直接转成业务错误。
    """
    base_url = str(base_url or "https://hdhaven.com").rstrip("/")
    mode = "gambler" if str(mode or "").lower() == "gambler" else "normal"
    endpoint = "/api/account/checkin/gamble" if mode == "gambler" else "/api/account/checkin"
    deadline_total = time.monotonic() + max(30, int(timeout or 90))

    def _fail(stage: str, message: str, extra: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        out = {"ok": False, "stage": stage, "error": str(message or "未知错误")}
        if extra:
            out.update(extra)
        return out

    try:
        from playwright.sync_api import sync_playwright  # type: ignore
    except Exception as exc:
        return _fail("import", f"宿主环境没有安装 playwright：{exc}")

    try:
        with sync_playwright() as pw:
            launch_kwargs: Dict[str, Any] = {"headless": bool(headless)}
            if proxy:
                launch_kwargs["proxy"] = {"server": proxy}
            try:
                browser = pw.chromium.launch(**launch_kwargs)
            except Exception as exc:
                return _fail("launch", f"无法启动浏览器内核：{exc}")
            try:
                context = browser.new_context(
                    viewport={"width": 1280, "height": 900},
                    locale="zh-CN",
                    timezone_id="Asia/Shanghai",
                    user_agent=DEFAULT_UA,
                )
                # 反自动化标记的基础处理
                context.add_init_script(
                    "Object.defineProperty(navigator,'webdriver',{get:()=>undefined});"
                )
                # 已有 Cookie：注入浏览器上下文，跳过登录流程（与手工复制 Cookie 等价）
                if cookie:
                    try:
                        from urllib.parse import urlparse as _urlparse

                        _parsed = _urlparse(base_url)
                        _host = (_parsed.hostname or "hdhaven.com").lower()
                        _domain = "." + _host if not _host.startswith(".") else _host
                        _cookies = []
                        for _item in str(cookie).split(";"):
                            if "=" in _item:
                                _k, _v = _item.split("=", 1)
                                if _k.strip():
                                    _cookies.append(
                                        {
                                            "name": _k.strip(),
                                            "value": _v.strip(),
                                            "domain": _domain,
                                            "path": "/",
                                            "secure": _parsed.scheme == "https",
                                        }
                                    )
                        if _cookies:
                            context.add_cookies(_cookies)
                    except Exception:
                        pass
                page = context.new_page()
                target_url = f"{base_url}/" if cookie else f"{base_url}/login"
                nav_ok, nav_msg = _goto_robust(page, target_url, rounds=2)
                if not nav_ok:
                    return _fail("goto", f"打开页面失败（{nav_msg}）")
                page.wait_for_timeout(1200)

                # 过 Cloudflare 盾（5 秒盾 / Turnstile）：导航后可能直接面对挑战页，
                # 先等自动通过，再有界点击 Turnstile 复选框（参考人人人守护者）。
                if _has_cf_challenge(page):
                    cf_ok = _solve_cf_challenge(page, timeout_s=min(45, max(15, int(timeout * 0.5))))
                    if not cf_ok:
                        state_txt = _turnstile_state_text(page)
                        state_now = _cf_state(page)
                        blocked = bool(state_now.get("blockedPage"))
                        return _fail(
                            "cloudflare",
                            ("浏览器被 Cloudflare 拦截（Access Denied / 1020，出口 IP 可能被限制）" if blocked
                             else "浏览器未能通过 Cloudflare 盾")
                            + (f"（{state_txt[:60]}）" if state_txt else "（等待超时）")
                            + ("，出口 IP 可能被限制或需要人工验证" if not blocked else ""),
                        )
                    page.wait_for_timeout(1000)
                    if not cookie:
                        # 挑战通过后页面可能已跳转，重新打开登录页再填表
                        nav_ok2, _ = _goto_robust(page, target_url, rounds=2)
                        if not nav_ok2:
                            return _fail("goto", "过盾后重新打开登录页失败")
                        page.wait_for_timeout(1000)

                # 已有 Cookie 时不登录，直接走接口
                if not cookie:
                    try:
                        page.fill("#username", str(username))
                        page.fill("#password", str(password))
                    except Exception:
                        # 选择器兜底
                        try:
                            page.fill("input[name=username]", str(username))
                            page.fill("input[name=password]", str(password))
                        except Exception as exc:
                            return _fail("fill", f"找不到账号/密码输入框：{exc}")

                    # 等 Turnstile 通过（页面会自动渲染 widget，点一下复选框）
                    deadline = min(deadline_total, time.monotonic() + max(20, int(timeout * 0.6)))
                    token_ok = _click_turnstile(page, deadline)
                    if not token_ok:
                        # 有些情况页面自身会在几秒后自动通过，再给一次机会；
                        # 期间若又弹出 Cloudflare 挑战，用同样的方式处理。
                        for _ in range(2):
                            if _has_cf_challenge(page):
                                _solve_cf_challenge(page, timeout_s=25)
                            page.wait_for_timeout(1200)
                            token_ok = bool(
                                page.evaluate(
                                    "() => { const i = document.querySelector('input[name=\"cf-turnstile-response\"]'); return i ? (i.value || '') : ''; }"
                                )
                            )
                            if token_ok:
                                break
                    if not token_ok:
                        return _fail(
                            "turnstile",
                            "浏览器未能通过 Cloudflare Turnstile 人机验证（可能需要更长等待或手工验证）",
                        )

                    try:
                        page.click("button[type=submit]", timeout=5000)
                    except Exception:
                        try:
                            page.locator("button:has-text('登录')").first.click(timeout=5000)
                        except Exception as exc:
                            return _fail("submit", f"点击登录按钮失败：{exc}")
                    # 提交后可能再次触发 Cloudflare 挑战
                    page.wait_for_timeout(800)
                    if _has_cf_challenge(page):
                        if not _solve_cf_challenge(page, timeout_s=35):
                            return _fail("cloudflare", "提交登录后 Cloudflare 挑战未通过")
                    # 等登录完成：页面跳走 或 出现登录成功提示
                    login_deadline = min(deadline_total, time.monotonic() + 25)
                    logged = False
                    error_text = ""
                    while time.monotonic() < login_deadline:
                        try:
                            cur_url = page.url
                        except Exception:
                            cur_url = ""
                        if "/login" not in cur_url:
                            logged = True
                            break
                        txt = ""
                        try:
                            txt = page.inner_text("body")[:500]
                        except Exception:
                            pass
                        # 出现登录失败提示时无法成功，直接给出原因，不把「登录」按钮文字当成功
                        if any(w in txt for w in ("密码错误", "账号或密码", "登录失败", "验证失败", "请重试")):
                            error_text = txt[:100]
                            break
                        # 注意：登录页本身就有「登录」按钮文字，早期版本的「签到/积分」关键字又
                        # 会误匹配页脚；这里只认明确的已登录标志。
                        if any(w in txt for w in ("退出登录", "个人中心")):
                            logged = True
                            break
                        page.wait_for_timeout(800)
                    if not logged:
                        reason = "浏览器登录未成功（可能账号密码错误或被风控拦截）"
                        if error_text:
                            reason += f"：{error_text}"
                        return _fail("login", reason)

                # 用页面上下文发请求（带浏览器 Cookie），与真实浏览器访问一致
                def _page_fetch(path: str, method: str = "GET", payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
                    result = page.evaluate(
                        """async ({ path, method, payload }) => {
                            const opts = { method: method, headers: { 'accept': '*/*' }, credentials: 'include' };
                            if (payload !== null && payload !== undefined) {
                                opts.headers['content-type'] = 'application/json';
                                opts.body = JSON.stringify(payload);
                            }
                            try {
                                const r = await fetch(path, opts);
                                const text = await r.text();
                                let data = null;
                                try { data = JSON.parse(text); } catch (e) { data = null; }
                                return { status: r.status, text: text.slice(0, 4000), data: data };
                            } catch (e) {
                                return { status: 0, text: '', data: null, error: String(e) };
                            }
                        }""",
                        {"path": path, "method": method, "payload": payload},
                    )
                    return result or {}

                resp = _page_fetch(endpoint, "POST")
                status = int(resp.get("status") or 0)
                body_text = str(resp.get("text") or "")
                # 页面上下文请求若被 Cloudflare 拦截（fetch 拿到挑战页 HTML），先过盾再重试一次
                if status in (403, 503) and not isinstance(resp.get("data"), dict):
                    if _has_cf_challenge(page) or "just a moment" in body_text.lower() or "cf-chl" in body_text.lower():
                        if _solve_cf_challenge(page, timeout_s=40):
                            page.wait_for_timeout(1200)
                            resp = _page_fetch(endpoint, "POST")
                            status = int(resp.get("status") or 0)
                            body_text = str(resp.get("text") or "")
                if status == 409 or any(hint in body_text for hint in ("今日已签到", "已经签到", "已签到")):
                    checkin_data: Dict[str, Any] = {
                        "success": True,
                        "already_checked_in": True,
                        "status": "今日已签到",
                        "message": "今日已签到，无需重复签到",
                        "signin_points": 0,
                        "points_after": None,
                        "mode": mode,
                        "outcome": "",
                        "status_code": 200,
                    }
                else:
                    data = resp.get("data")
                    if not isinstance(data, dict):
                        return _fail("checkin", f"签到接口返回非 JSON（HTTP {status}）：{body_text[:160]}")
                    if status not in (200, 201) or not data.get("success"):
                        return _fail(
                            "checkin",
                            str(data.get("message") or data.get("error") or f"签到失败（HTTP {status}）"),
                        )
                    inner = data.get("data") if isinstance(data.get("data"), dict) else data
                    earned = inner.get("earned")
                    if earned is None:
                        earned = inner.get("reward")
                    if earned is None:
                        earned = inner.get("points")
                    gain = _safe_int(earned, default=5)
                    outcome = str(inner.get("outcome") or "").strip()
                    mode_text = "赌狗签到" if mode == "gambler" else "普通签到"
                    checkin_data = {
                        "success": True,
                        "already_checked_in": False,
                        "status": f"{mode_text}成功" if gain >= 0 else f"{mode_text}完成",
                        "message": (
                            f"{mode_text}成功：{outcome}（获得 {gain} 积分）"
                            if gain >= 0 and outcome
                            else (f"{mode_text}成功，获得 {gain} 积分" if gain >= 0 else
                                  (f"{mode_text}完成：{outcome}（积分 {gain}）" if outcome else f"{mode_text}完成，积分 {gain}"))
                        ),
                        "signin_points": gain,
                        "points_after": _to_int_or_none(inner.get("points")),
                        "mode": mode,
                        "outcome": outcome,
                        "status_code": status,
                    }

                account_data: Optional[Dict[str, Any]] = None
                if fetch_account:
                    me = _page_fetch("/api/auth/me", "GET")
                    me_data = me.get("data")
                    if isinstance(me_data, dict):
                        payload_obj = me_data.get("data") if isinstance(me_data.get("data"), dict) else me_data
                        level_obj = payload_obj.get("level") if isinstance(payload_obj.get("level"), dict) else {}
                        retention_obj = payload_obj.get("retention") if isinstance(payload_obj.get("retention"), dict) else {}
                        level_name = str(level_obj.get("name") or level_obj.get("key") or "")
                        is_member = bool(payload_obj.get("is_member"))
                        account_data = {
                            "id": payload_obj.get("id"),
                            "name": str(payload_obj.get("nickname") or payload_obj.get("username") or payload_obj.get("email") or ""),
                            "username": str(payload_obj.get("username") or ""),
                            "email": str(payload_obj.get("email") or ""),
                            "avatar": str(payload_obj.get("avatar_url") or ""),
                            "points": _safe_int(payload_obj.get("points"), default=0),
                            "level": "VIP" if is_member else (level_name or "普通用户"),
                            "level_name": level_name,
                            "is_vip": is_member,
                            "checkin_today": bool(payload_obj.get("checkin_today")),
                            "last_checkin": payload_obj.get("last_checkin"),
                            "user_number": payload_obj.get("user_number"),
                            "retention_state": str(retention_obj.get("state") or ""),
                            "retention_deadline": retention_obj.get("deadline"),
                            "status": "active" if retention_obj.get("state") == "active" else "normal",
                        }

                cookies = context.cookies()
                try:
                    from urllib.parse import urlparse as _urlparse2
                    _site_host = (_urlparse2(base_url).hostname or "hdhaven.com").lower()
                except Exception:
                    _site_host = "hdhaven.com"
                cookie_header = "; ".join(
                    f"{c.get('name')}={c.get('value')}"
                    for c in cookies
                    if (not c.get("domain"))
                    or (_site_host in str(c.get("domain") or "").lower())
                )
                return {
                    "ok": True,
                    "cookie": cookie_header or cookie,
                    "checkin": checkin_data,
                    "account": account_data,
                }
            finally:
                try:
                    context.close()
                except Exception:
                    pass
                try:
                    browser.close()
                except Exception:
                    pass
    except Exception as exc:  # 兜底：任何阶段出错都不抛出
        return _fail("browser", f"仿真浏览器执行异常：{exc}")


def _safe_int(value: Any, default: int = 0) -> int:
    try:
        if value is None:
            return default
        return int(float(str(value).strip()))
    except (TypeError, ValueError):
        return default


def _to_int_or_none(value: Any) -> Optional[int]:
    try:
        if value is None:
            return None
        return int(float(str(value).strip()))
    except (TypeError, ValueError):
        return None
