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
from typing import Any, Dict, Optional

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
                        _host = _parsed.hostname or "hdhaven.com"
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
                try:
                    page.goto(f"{base_url}/login" if not cookie else f"{base_url}/", timeout=45000, wait_until="domcontentloaded")
                except Exception as exc:
                    return _fail("goto", f"打开登录页失败：{exc}")
                page.wait_for_timeout(1500)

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
                        # 有些情况页面自身会在几秒后自动通过，再给一次机会
                        page.wait_for_timeout(2500)
                        token_ok = bool(
                            page.evaluate(
                                "() => { const i = document.querySelector('input[name=\"cf-turnstile-response\"]'); return i ? (i.value || '') : ''; }"
                            )
                        )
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
                    # 等登录完成：页面跳走 或 出现登录成功提示 / 用户名元素
                    login_deadline = min(deadline_total, time.monotonic() + 25)
                    logged = False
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
                        if any(w in txt for w in ("退出登录", "个人中心", "签到", "积分")):
                            logged = True
                            break
                        page.wait_for_timeout(800)
                    if not logged:
                        return _fail("login", "浏览器登录未成功（可能账号密码错误或被风控拦截）")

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
                cookie_header = "; ".join(
                    f"{c.get('name')}={c.get('value')}"
                    for c in cookies
                    if "hdhaven.com" in str(c.get("domain") or "") or not c.get("domain")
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
