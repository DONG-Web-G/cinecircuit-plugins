"""仿真浏览器（HTTP 层）：浏览器 TLS/IP 指纹 + 真实浏览器请求头 + 请求节流。

用途：栖影的接口会校验 Chromium 专有请求头（sec-ch-ua / sec-fetch-* / UA），并可能对
非浏览器 TLS 指纹（如 python-httpx 默认指纹）直接返回 Cloudflare 403。本模块：

1. 优先使用 ``curl_cffi`` 的浏览器 TLS 指纹（impersonate 浏览器），没有该依赖时退回
   ``httpx`` 并尽量补齐浏览器头；
2. 统一产出与真实 Chrome 一致的请求头（视口/平台/UA 版本可配），并带 Referer/Origin；
3. 提供简单的请求节流（最小请求间隔），避免触发 429 / Cloudflare 风控。
"""
from __future__ import annotations

import random
import re
import time
from typing import Any, Dict, List, Optional, Tuple

from .common import LOGGER, has_cf_clearance_cookie


def extract_set_cookie_list(raw_headers: Any) -> List[str]:
    """从响应头对象中提取全部 Set-Cookie 头，避免 dict 转换导致多条 Set-Cookie 互相覆盖。"""
    if raw_headers is None:
        return []
    if hasattr(raw_headers, "get_list"):
        try:
            items = list(raw_headers.get_list("set-cookie") or [])
            if items:
                return [str(x) for x in items if x]
        except Exception:
            pass
    if hasattr(raw_headers, "multi_items"):
        try:
            items = [
                str(v)
                for k, v in raw_headers.multi_items()
                if str(k).lower() == "set-cookie" and v
            ]
            if items:
                return items
        except Exception:
            pass
    if hasattr(raw_headers, "getlist"):
        try:
            items = list(raw_headers.getlist("set-cookie") or [])
            if items:
                return [str(x) for x in items if x]
        except Exception:
            pass
    if isinstance(raw_headers, dict):
        val = raw_headers.get("set-cookie") or raw_headers.get("Set-Cookie")
        if isinstance(val, (list, tuple)):
            return [str(x) for x in val if x]
        if val:
            return [str(val)]
    elif hasattr(raw_headers, "get"):
        val = raw_headers.get("set-cookie") or raw_headers.get("Set-Cookie")
        if isinstance(val, (list, tuple)):
            return [str(x) for x in val if x]
        if val:
            return [str(val)]
    return []


def parse_set_cookie(raw: Any) -> List[Tuple[str, str, str]]:
    """解析响应头 Set-Cookie，返回 [(name, value, 属性小写)]，兼容列表与含 Expires 逗号的字符串。"""
    if not raw:
        return []
    if isinstance(raw, (list, tuple)):
        parts = [str(x) for x in raw]
    else:
        text = str(raw)
        parts = []
        current = ""
        for chunk in text.split(","):
            stripped = chunk.strip()
            if current and re.match(r"^[A-Za-z0-9!#$%&'*+.^_`|~-]+=", stripped):
                parts.append(current)
                current = chunk
            elif current:
                current += "," + chunk
            else:
                current = chunk
        if current:
            parts.append(current)
    parsed: List[Tuple[str, str, str]] = []
    for part in parts:
        attrs = part.split(";")
        segment = attrs[0].strip()
        if not segment or "=" not in segment:
            continue
        k, v = segment.split("=", 1)
        k = k.strip()
        if not k:
            continue
        attrs_lower = ";".join(attrs[1:]).lower()
        parsed.append((k, v.strip(), attrs_lower))
    return parsed


def is_cookie_deletion(name: str, value: str, attrs_lower: str) -> bool:
    """判断 Set-Cookie 是否在删除该 Cookie（空值 + Max-Age=0 / 1970 Expires）。"""
    del name
    if value:
        return False
    if "max-age=0" in attrs_lower:
        return True
    expires = ""
    for piece in attrs_lower.split(";"):
        piece = piece.strip()
        if piece.startswith("expires="):
            expires = piece[len("expires="):].strip()
            break
    return expires in {"thu, 01 jan 1970 00:00:00 gmt", "thu, 01 jan 1970 00:00:00 +0000"}


def detect_cf_challenge(status_code: int, headers: Optional[Dict[str, str]] = None, text: str = "") -> str:
    """识别 Cloudflare 挑战/阻断页，返回提示文本；不是挑战返回空字符串。

    参考人人人守护者的判定：标题/页面关键词、Turnstile 组件、挑战脚本、
    cf-chl 参数与 403/503 的 HTML 页面都算；业务 JSON（如 BROWSER_REQUIRED）不算。
    """
    lower = (text or "").lower()
    content_type = str((headers or {}).get("content-type", "")).lower()
    if "just a moment" in lower or "attention required" in lower:
        return "Cloudflare 人机验证（Just a moment / Attention Required）"
    if "checking your browser" in lower or "cf-challenge-running" in lower:
        return "Cloudflare 浏览器检查中（Checking your browser）"
    if "cf-turnstile" in lower or "challenges.cloudflare.com" in lower:
        # 静态组件存在不等于被拦截，需配合状态/HTML 一起判断
        if status_code in (403, 503) or "<html" in lower[:400]:
            return "Cloudflare Turnstile 验证"
    if "cf-chl" in lower or "cf_chl_" in lower:
        return "Cloudflare 挑战脚本（cf-chl）"
    if status_code in (403, 503) and "text/html" in content_type and "<" in (text or "")[:200]:
        return "Cloudflare 403/503 阻断页"
    if status_code == 503 and "cloudflare" in lower:
        return "Cloudflare 服务不可用（503）"
    return ""


# 常见 Chrome 版本（与 sec-ch-ua 版本号保持一致）
_CHROME_VERSIONS = ("128", "129", "130", "131")
_CHROME_PLATFORMS = {
    "windows": ("Windows", '"Windows"', "Win32"),
    "macos": ("macOS", '"macOS"', "MacIntel"),
    "linux": ("Linux", '"Linux"', "Linux x86_64"),
}

# 最小请求间隔（秒），避免短时间连发触发风控
DEFAULT_MIN_INTERVAL = 1.0


class BrowserProfile:
    """一个浏览器的可配置指纹画像（UA、sec-ch-ua、平台、语言、时区）。"""

    def __init__(
        self,
        *,
        chrome_version: str = "128",
        platform: str = "windows",
        language: str = "zh-CN",
        timezone: str = "Asia/Shanghai",
        viewport_width: int = 1280,
        viewport_height: int = 900,
    ) -> None:
        self.chrome_version = str(chrome_version or "128")
        self.platform = str(platform or "windows").lower()
        if self.platform not in _CHROME_PLATFORMS:
            self.platform = "windows"
        self.language = str(language or "zh-CN")
        self.timezone = str(timezone or "Asia/Shanghai")
        self.viewport_width = int(viewport_width or 1280)
        self.viewport_height = int(viewport_height or 900)

    @property
    def _platform_info(self) -> Tuple[str, str, str]:
        return _CHROME_PLATFORMS.get(self.platform, _CHROME_PLATFORMS["windows"])

    @property
    def user_agent(self) -> str:
        os_name, _ch_platform, _navigator = self._platform_info
        if os_name == "Windows":
            system = "Windows NT 10.0; Win64; x64"
        elif os_name == "macOS":
            system = "Macintosh; Intel Mac OS X 10_15_7"
        else:
            system = "X11; Linux x86_64"
        return (
            f"Mozilla/5.0 ({system}) AppleWebKit/537.36 (KHTML, like Gecko) "
            f"Chrome/{self.chrome_version}.0.0.0 Safari/537.36"
        )

    @property
    def sec_ch_ua(self) -> str:
        return (
            f'"Chromium";v="{self.chrome_version}", '
            f'"Not(A:Brand";v="24", '
            f'"Google Chrome";v="{self.chrome_version}"'
        )

    def headers(
        self,
        base_url: str,
        *,
        referer_path: str = "/",
        accept: str = "*/*",
        is_document: bool = False,
        extra: Optional[Dict[str, str]] = None,
    ) -> Dict[str, str]:
        """生成与浏览器一致的请求头。"""
        origin = base_url.rstrip("/")
        referer = origin + (referer_path or "/")
        headers: Dict[str, str] = {
            "User-Agent": self.user_agent,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"
            if is_document
            else accept,
            "Accept-Language": f"{self.language},zh;q=0.9,en;q=0.8" if self.language == "zh-CN" else f"{self.language},en;q=0.8",
            "Referer": referer,
            "Origin": origin,
            "sec-ch-ua": self.sec_ch_ua,
            "sec-ch-ua-mobile": "?0",
            "sec-ch-ua-platform": self._platform_info[1],
            "sec-fetch-dest": "document" if is_document else "empty",
            "sec-fetch-mode": "navigate" if is_document else "cors",
            "sec-fetch-site": "none" if is_document else "same-origin",
            "sec-fetch-user": "?1" if is_document else "",
            "upgrade-insecure-requests": "1" if is_document else "",
            "cache-control": "no-cache",
            "pragma": "no-cache",
        }
        # 去掉空值头
        headers = {k: v for k, v in headers.items() if v}
        if extra:
            headers.update({str(k): str(v) for k, v in extra.items()})
        return headers


class SimulatedBrowser:
    """仿真浏览器：带浏览器指纹/头的 HTTP 会话（可选用 curl_cffi）。

    - ``backend``: ``"curl_cffi"`` 表示使用浏览器 TLS 指纹；``"httpx"`` 表示普通 HTTP；
      ``None`` 表示自动探测（优先 curl_cffi）。
    - 失败时会自动把真实错误原样向上抛出（由调用方包装为业务错误）。
    """

    def __init__(
        self,
        *,
        base_url: str,
        proxy_url: Optional[str] = None,
        timeout: float = 20.0,
        profile: Optional[BrowserProfile] = None,
        backend: Optional[str] = None,
        min_interval: float = DEFAULT_MIN_INTERVAL,
    ) -> None:
        self.base_url = str(base_url or "https://hdhaven.com").rstrip("/")
        self.proxy_url = proxy_url
        self.timeout = float(timeout or 20.0)
        self.profile = profile or BrowserProfile()
        self.min_interval = max(0.0, float(min_interval or 0.0))
        self._last_request_at = 0.0
        self._session: Any = None
        self._backend = backend or self._detect_backend()
        self._cookie: str = ""

    @staticmethod
    def _detect_backend() -> str:
        try:
            import curl_cffi  # noqa: F401  # type: ignore

            return "curl_cffi"
        except Exception:
            return "httpx"

    @property
    def backend(self) -> str:
        return self._backend

    @property
    def using_tls_impersonation(self) -> bool:
        return self._backend == "curl_cffi"

    def set_cookie(self, cookie: str) -> None:
        self._cookie = str(cookie or "").strip()

    def _throttle(self) -> None:
        if self.min_interval <= 0:
            return
        wait = self.min_interval - (time.monotonic() - self._last_request_at)
        if wait > 0:
            time.sleep(wait + random.uniform(0.0, 0.3))

    def _make_session(self):
        if self._session is not None:
            return self._session
        if self._backend == "curl_cffi":
            from curl_cffi import requests as cffi_requests  # type: ignore

            session = cffi_requests.Session(impersonate="chrome")
            self._session = session
            return session
        try:
            import httpx  # type: ignore
        except Exception as exc:  # pragma: no cover
            raise RuntimeError(f"缺少 httpx 依赖：{exc}") from exc
        kwargs: Dict[str, Any] = {"timeout": self.timeout, "follow_redirects": False, "trust_env": False}
        if self.proxy_url:
            kwargs["proxy"] = self.proxy_url
        self._session = httpx.Client(**kwargs)
        return self._session

    def close(self) -> None:
        if self._session is not None:
            try:
                self._session.close()
            except Exception:
                pass
            self._session = None

    def _absorb_response_cookies(self, set_cookies: List[str], session_cookies: Any = None) -> None:
        """把响应的 Set-Cookie 与底层 session.cookies 合并回 self._cookie，确保 cookie_header() 暴露最新 cf_clearance。"""
        jar: Dict[str, str] = {}
        if self._cookie:
            for item in str(self._cookie).split(";"):
                if "=" not in item:
                    continue
                k, v = item.split("=", 1)
                k = k.strip()
                if k:
                    jar[k] = v.strip()
        if session_cookies is not None:
            try:
                if hasattr(session_cookies, "get_dict"):
                    for k, v in (session_cookies.get_dict() or {}).items():
                        ks = str(k or "").strip()
                        if ks:
                            jar[ks] = str(v or "").strip()
                elif hasattr(session_cookies, "items"):
                    for k, v in session_cookies.items():
                        ks = str(k or "").strip()
                        if ks:
                            jar[ks] = str(v or "").strip()
            except Exception:
                pass
        for k, v, attrs_lower in parse_set_cookie(set_cookies):
            if is_cookie_deletion(k, v, attrs_lower):
                jar.pop(k, None)
            else:
                jar[k] = v
        self._cookie = "; ".join(f"{k}={v}" for k, v in jar.items())

    def request(
        self,
        method: str,
        path: str,
        *,
        payload: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        is_document: bool = False,
        referer_path: str = "/",
    ) -> Tuple[int, Dict[str, Any], str]:
        """发起一次请求，返回 (status, headers, text)。"""
        url = self.base_url + ("/" + str(path).lstrip("/") if path else "/")
        req_headers = self.profile.headers(
            self.base_url,
            referer_path=referer_path,
            is_document=is_document,
            extra=dict(headers or {}),
        )
        if self._cookie:
            req_headers["Cookie"] = self._cookie
        self._throttle()
        session = self._make_session()
        try:
            if self._backend == "curl_cffi":
                kwargs: Dict[str, Any] = {
                    "headers": req_headers,
                    "timeout": self.timeout,
                    "allow_redirects": False,
                }
                if self.proxy_url:
                    kwargs["proxies"] = {"http": self.proxy_url, "https": self.proxy_url}
                if payload is not None:
                    kwargs["json"] = payload
                response = session.request(method.upper(), url, **kwargs)
                status = int(getattr(response, "status_code", 0) or 0)
                raw_resp_headers = getattr(response, "headers", None)
                resp_headers: Dict[str, Any] = {
                    str(k).lower(): str(v) for k, v in dict(raw_resp_headers or {}).items()
                }
                set_cookies = extract_set_cookie_list(raw_resp_headers)
                if set_cookies:
                    resp_headers["set-cookie"] = set_cookies if len(set_cookies) > 1 else set_cookies[0]
                self._absorb_response_cookies(set_cookies, getattr(session, "cookies", None))
                text = str(getattr(response, "text", "") or "")
                return status, resp_headers, text
            # httpx
            response = session.request(
                method.upper(),
                url,
                headers=req_headers,
                json=payload if payload is not None else None,
                follow_redirects=False,
            )
            resp_headers = {str(k).lower(): str(v) for k, v in response.headers.items()}
            set_cookies = extract_set_cookie_list(response.headers)
            if set_cookies:
                resp_headers["set-cookie"] = set_cookies if len(set_cookies) > 1 else set_cookies[0]
            self._absorb_response_cookies(set_cookies, getattr(session, "cookies", None))
            return int(response.status_code), resp_headers, response.text or ""
        finally:
            self._last_request_at = time.monotonic()

    def warmup(self, path: str = "/login") -> Tuple[int, Dict[str, str], str]:
        """先访问一次登录页（文档请求），让站点下发基础 Cookie 并模拟浏览器导航。

        除 /login 外同时尝试首页一次：Cloudflare 托管挑战/JS 检测脚本会在首页下发，
        拿到的 cf_clearance 等基础 Cookie 会被 ``_absorb_cookies`` 合并进会话。
        """
        status, headers, text = self.request("GET", path, is_document=True, referer_path="/")
        try:
            self.request("GET", "/", is_document=True, referer_path="/")
        except Exception:
            pass
        return status, headers, text

    def _header(self, headers: Dict[str, str], name: str) -> str:
        for key, value in (headers or {}).items():
            if str(key).lower() == name:
                return str(value)
        return ""

    def _redirect_path(self, status: int, headers: Dict[str, str]) -> str:
        """返回同源安全站内重定向路径（仅 / 开头）；跨域跳转返回空串（不跟随）。"""
        if status not in (301, 302, 303, 307, 308):
            return ""
        location = self._header(headers, "location").strip()
        if not location:
            return ""
        if location.startswith(self.base_url):
            location = location[len(self.base_url):]
        if not location:
            location = "/"
        if not location.startswith("/") or location.startswith("//"):
            return ""
        return location

    def _is_redirect_to_login(self, status: int, headers: Dict[str, str]) -> bool:
        """未登录访问首页时站点会 30x 跳转到 /login；导航到登录页即可。"""
        return "/login" in self._redirect_path(status, headers).lower()

    def fetch_clearance(
        self, base_url: str = "", timeout: float = 40.0, rounds: int = 3
    ) -> Tuple[bool, str]:
        """主动访问首页并等待 Cloudflare 下发 ``cf_clearance``。

        与人人人守护者的过盾思路一致：像浏览器一样导航一次，让站点完成挑战并下发
        clearance Cookie；这里只做「导航 + 等待 cf_clearance 出现」，真正的 JS 挑战
        由真实浏览器（Playwright）路径完成，HTTP 层只负责把可用的 clearance 合并进
        会话供后续接口请求复用。

        返回 ``(ok, message)``；ok 表示拿到 cf_clearance，或站点本身未触发挑战。
        """
        del base_url  # 会话已绑定 base_url（保留参数便于调用方统一传参）
        deadline = time.monotonic() + max(5.0, float(timeout or 40.0))
        last_status = 0
        last_hint = ""
        attempt = 0
        while time.monotonic() < deadline:
            attempt += 1
            try:
                status, headers, text = self.request(
                    "GET", "/", is_document=True, referer_path="/"
                )
                status = int(status or 0)
                # 未登录时的 30x 跳转（如首页 -> /login）跟随到站内路径；这也是一次
                # 正常的浏览器导航，登录页同样会下发 Cloudflare cookie / 触发挑战。
                # 只跟随同源站内路径，防止被重定向到外部站点。
                for _hop in range(2):
                    redirect_path = self._redirect_path(status, headers)
                    if not redirect_path:
                        break
                    if redirect_path.lower().startswith("/login"):
                        # 已在登录页（含 /login?next=...），这是目标页；直接请求它即可
                        target = redirect_path
                    elif redirect_path == "/":
                        break
                    else:
                        target = redirect_path if len(redirect_path) <= 120 else "/login?next=/"
                    status, headers, text = self.request(
                        "GET",
                        target,
                        is_document=True,
                        referer_path="/",
                    )
                    status = int(status or 0)
                    if target.lower().startswith("/login"):
                        break
                last_status = status
            except Exception as exc:
                last_hint = f"{type(exc).__name__}: {exc}"
                if attempt >= rounds:
                    break
                time.sleep(1.5)
                continue
            if has_cf_clearance_cookie(self.cookie_header()):
                LOGGER.info(
                    "[栖影仿真浏览器] Cloudflare 过盾成功：已获取 cf_clearance（HTTP %s）",
                    last_status,
                )
                return True, "已获取 cf_clearance"
            hint = detect_cf_challenge(last_status, headers, text)
            if not hint and 200 <= last_status < 400:
                # 页面正常且没触发挑战：站点当前不要求 clearance。
                LOGGER.debug(
                    "[栖影仿真浏览器] 访问站点正常（HTTP %s），未触发 Cloudflare 挑战", last_status
                )
                return True, "站点未触发 Cloudflare 挑战"
            last_hint = hint or f"HTTP {last_status}"
            if attempt >= rounds:
                break
            time.sleep(1.5)
        return False, f"未能通过 Cloudflare 挑战{('：' + last_hint) if last_hint else ''}"

    def cookie_header(self) -> str:
        return str(self._cookie or "")


def backend_capabilities() -> Dict[str, Any]:
    """返回仿真浏览器可用能力，用于页面/接口展示。"""
    try:
        import curl_cffi  # noqa: F401  # type: ignore

        return {"curl_cffi": True, "httpx": True}
    except Exception:
        try:
            import httpx  # noqa: F401  # type: ignore

            return {"curl_cffi": False, "httpx": True}
        except Exception:
            return {"curl_cffi": False, "httpx": False}
