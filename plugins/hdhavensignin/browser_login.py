"""Playwright 轻量浏览器登录辅助：只用于生成一次性的 Cloudflare Turnstile token。

宿主运行环境若没有安装 playwright/浏览器内核，本模块会抛出明确错误，插件随后
提示用户改用「粘贴 Cookie」的方式登录。所有页面操作都是只读「打开登录页」+
调用页面里的 turnstile.render，不会提交账号密码到页面表单。
"""
from __future__ import annotations

import time
from typing import Optional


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
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/128.0.0.0 Safari/537.36"
                ),
            )
            page = context.new_page()
            page.goto(f"{base_url}/login", timeout=45000, wait_until="domcontentloaded")
            # 等 turnstile API 可用并显式渲染一个独立 widget 拿回调 token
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


_AVAIL_CACHE = None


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

        with sync_playwright() as pw:
            exe = pw.chromium.executable_path
            import os

            if not exe or not os.path.exists(exe):
                return False
            # 尝试启动一个轻量无头上下文来验证可运行
            browser = pw.chromium.launch(headless=True)
            try:
                browser.close()
            except Exception:
                pass
            return True
    except Exception:
        return False
