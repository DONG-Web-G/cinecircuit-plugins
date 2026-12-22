"""HTTP client for the HDHaven (栖影) web API.

站点为 Next.js 前端 + JSON REST API：
- 登录：POST /api/auth/login {username, password, turnstile_token}，成功后下发
  ``hdh_session`` Cookie，后续请求凭 Cookie 鉴权。
- 账号信息：GET /api/auth/me
- 普通签到：POST /api/account/checkin
- 赌狗签到：POST /api/account/checkin/gamble（有几率暴击多倍积分，也有几率扣分）

站点会校验 Chromium 专有请求头（sec-ch-ua / sec-fetch-*），缺失时返回 403。
"""
from __future__ import annotations

import json
import re
import time
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urljoin

from .browser_session import BrowserProfile, SimulatedBrowser, detect_cf_challenge
from .common import (
    ALREADY_CHECKED_IN_HINTS,
    DEFAULT_BASE_URL,
    DEFAULT_HEADERS,
    LOGGER,
    PLUGIN_VERSION,
    has_cf_clearance_cookie,
    REQUEST_TIMEOUT_SECONDS,
)


class HDHavenError(RuntimeError):
    """HDHaven request / business / auth error."""

    def __init__(self, message: str, code: str = "", status_code: int = 0, payload: Any = None):
        super().__init__(message)
        self.code = str(code or "")
        self.status_code = int(status_code or 0)
        self.payload = payload


def _is_cloudflare_challenge(status_code: int, headers: Dict[str, str], text: str) -> bool:
    """识别 Cloudflare 质询/阻断页面（非 JSON 业务响应）。

    注意：只有回到 HTML 挑战页才算质询；业务 JSON（如 403 BROWSER_REQUIRED）不算。
    """
    return bool(detect_cf_challenge(status_code, headers, text))


class HDHavenClient:
    """HDHaven API 请求与账号鉴权客户端（同步实现，由插件通过 asyncio.to_thread 调用）。"""

    def __init__(
        self,
        *,
        base_url: str = "",
        username: str = "",
        password: str = "",
        cookie: str = "",
        use_proxy: bool = False,
        proxy_url: Optional[str] = None,
        timeout: float = REQUEST_TIMEOUT_SECONDS,
        browser_login: Optional[Any] = None,
        emulate_browser: bool = True,
        browser_profile: Optional[BrowserProfile] = None,
    ) -> None:
        self.base_url = (base_url or DEFAULT_BASE_URL).rstrip("/")
        self.username = str(username or "").strip()
        self.password = str(password or "").strip()
        self.cookie = str(cookie or "").strip()
        self.use_proxy = bool(use_proxy)
        self.proxy_url = proxy_url if (use_proxy and proxy_url) else None
        self.timeout = float(timeout or REQUEST_TIMEOUT_SECONDS)
        self._browser_login = browser_login  # callable(site_key, base_url) -> str (turnstile token)
        self._turnstile_site_key = ""
        self._session_cookie = ""
        self._http = None
        self.emulate_browser = bool(emulate_browser)
        # 过 Cloudflare 盾（learned from 人人人守护者 AudiencesKeeper）：
        # 遇到挑战页时用（真实）浏览器导航一次拿 cf_clearance 合并进会话再重试；
        # 没有真实浏览器时退化为 HTTP 仿真「首页导航」尝试拿 clearance。
        self.cf_solver: Optional[Any] = None  # callable(base_url, cookie) -> dict(cookie, has_cf_clearance, real_browser)
        self.cf_auto_disabled = False  # 配置关闭「遇到 Cloudflare 盾自动过盾」时置 True
        self.cf_solved = False
        self.cf_clearance = False
        self.cf_clearance_until: Optional[float] = None
        self.cf_solve_attempts = 0  # 未持有有效 clearance 时的过盾尝试次数（上限 3）
        self.cf_refresh_attempts = 0  # 已持有未过期 clearance 仍被挑战时的刷新次数（上限 1）
        self._profile = browser_profile or BrowserProfile()
        self._sim: Optional[SimulatedBrowser] = (
            SimulatedBrowser(
                base_url=self.base_url,
                proxy_url=self.proxy_url,
                timeout=self.timeout,
                profile=self._profile,
            )
            if self.emulate_browser
            else None
        )
        self._session_cookies: Dict[str, str] = {}

    # ------------------------------------------------------------------ HTTP 客户端
    def _headers(self, extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
        if self._sim is not None:
            return dict(extra or {})
        headers = dict(DEFAULT_HEADERS)
        headers["User-Agent"] = f"{DEFAULT_HEADERS['User-Agent']} CineCircuit/{PLUGIN_VERSION}"
        headers["Referer"] = f"{self.base_url}/"
        headers["Origin"] = self.base_url
        cookie = self.cookie or self._session_cookie
        if cookie:
            headers["Cookie"] = cookie
        if extra:
            headers.update(extra)
        return headers

    def _client(self):
        if self._http is None:
            try:
                import httpx  # type: ignore
            except Exception as exc:  # pragma: no cover
                raise HDHavenError(f"缺少 httpx 依赖：{exc}", code="dependency_missing") from exc
            kwargs: Dict[str, Any] = {"timeout": self.timeout, "follow_redirects": False, "trust_env": False}
            if self.proxy_url:
                kwargs["proxy"] = self.proxy_url
            self._http = httpx.Client(**kwargs)
        return self._http

    def warmup(self) -> None:
        """仿真浏览器先访问一次登录页（拿到基础 Cookie，模拟真实浏览器导航）。"""
        if self._sim is None:
            return
        try:
            self._sim.set_cookie(self._cookie_header())
            _status, headers, _text = self._sim.warmup("/login")
            self._absorb_cookies(headers)
        except Exception as exc:
            LOGGER.debug("栖影仿真浏览器预热失败（忽略）：%s", exc)

    def close(self) -> None:
        if self._http is not None:
            try:
                self._http.close()
            except Exception:
                pass
            self._http = None
        if self._sim is not None:
            self._sim.close()

    @property
    def browser_backend(self) -> str:
        """返回当前 HTTP 请求后端：curl_cffi（浏览器 TLS 指纹）或 httpx。"""
        if self._sim is not None:
            return self._sim.backend
        return "httpx"

    def _cookie_header(self) -> str:
        parts: Dict[str, str] = {}
        raw = self.cookie or self._session_cookie
        if raw:
            for item in str(raw).split(";"):
                if "=" in item:
                    k, v = item.split("=", 1)
                    if k.strip():
                        parts[k.strip()] = v.strip()
        for k, v in self._session_cookies.items():
            parts[k] = v
        return "; ".join(f"{k}={v}" for k, v in parts.items())

    def _request(
        self,
        method: str,
        path: str,
        *,
        payload: Optional[Dict[str, Any]] = None,
        extra_headers: Optional[Dict[str, str]] = None,
        allow_redirects: bool = False,
        is_document: bool = False,
        allow_cf_solve: bool = True,
    ) -> Tuple[int, Dict[str, str], str]:
        status, headers, text = self._request_once(
            method,
            path,
            payload=payload,
            extra_headers=extra_headers,
            allow_redirects=allow_redirects,
            is_document=is_document,
        )
        if allow_cf_solve and self._should_solve_cf(status, headers, text):
            solved = self._solve_cf_challenge(status, text)
            if solved:
                # 过盾成功后用新的 clearance Cookie 重试一次原请求
                return self._request_once(
                    method,
                    path,
                    payload=payload,
                    extra_headers=extra_headers,
                    allow_redirects=allow_redirects,
                    is_document=is_document,
                )
        return status, headers, text

    def _should_solve_cf(self, status: int, headers: Dict[str, str], text: str) -> bool:
        """是否对本次响应尝试过盾（带次数上限，避免死循环）。

        - 未持有有效 clearance：最多过盾 3 次；
        - 已持有未过期 clearance 仍被挑战（可能是 clearance 与出口 IP/UA 不匹配）：
          允许刷新 1 次，之后不再反复过盾（避免死循环与无意义导航）。
        """
        if self.cf_auto_disabled:
            return False
        if not _is_cloudflare_challenge(status, headers, text):
            return False
        if self._has_valid_clearance():
            return self.cf_refresh_attempts < 1
        return self.cf_solve_attempts < 3

    def _has_valid_clearance(self) -> bool:
        return bool(self.cf_clearance_until and time.time() < self.cf_clearance_until)

    def _solve_cf_challenge(self, status: int = 0, text: str = "") -> bool:
        """过 Cloudflare 盾：导航一次拿 cf_clearance 合并进会话，成功返回 True。

        优先级：真实浏览器（Playwright 完成 JS 挑战 / Turnstile）→ HTTP 仿真首页导航。
        拿到 clearance 后会把 Cookie 合并进 ``self._session_cookies``，下次请求自动携带。
        """
        hint = detect_cf_challenge(status, {}, text) if (status or text) else ""
        LOGGER.info("[栖影签到] 检测到 Cloudflare 挑战%s，尝试过盾…", f"（{hint}）" if hint else "")
        if self._has_valid_clearance():
            self.cf_refresh_attempts += 1
        else:
            self.cf_solve_attempts += 1
        cookie_in = self._cookie_header()
        has_cf = False
        used_real = False
        if self.cf_solver is not None:
            try:
                result = self.cf_solver(self.base_url, cookie_in)
                if isinstance(result, dict):
                    new_cookie = str(result.get("cookie") or "")
                    has_cf = bool(result.get("has_cf_clearance"))
                    used_real = bool(result.get("real_browser"))
                    if new_cookie:
                        self._merge_cookie_string(new_cookie)
            except Exception as exc:
                LOGGER.warning("[栖影签到] 浏览器过盾失败：%s", exc)
        sim_ok = False
        if not has_cf and self._sim is not None:
            try:
                # 先带上当前 Cookie，再模拟浏览器导航首页（等价于 AudiencesKeeper 的
                # 「导航一次 + 等挑战自动通过」），让站点重新下发 cf_clearance。
                self._sim.set_cookie(self._cookie_header())
                sim_ok, msg = self._sim.fetch_clearance(self.base_url, timeout=30)
                got_cookie = str(self._sim.cookie_header() or "")
                if got_cookie:
                    self._merge_cookie_string(got_cookie)
                merged = self._cookie_header()
                if sim_ok:
                    if has_cf_clearance_cookie(merged):
                        has_cf = True
                    LOGGER.info("[栖影签到] HTTP 仿真过盾结果：%s", msg)
                else:
                    LOGGER.info("[栖影签到] HTTP 仿真过盾失败：%s", msg)
            except Exception as exc:
                LOGGER.debug("[栖影签到] HTTP 仿真过盾异常：%s", exc)
        self.cf_clearance = has_cf_clearance_cookie(self._cookie_header())
        self.cf_solved = bool(has_cf or self.cf_clearance or sim_ok)
        if self.cf_clearance:
            # 只有拿到新的 cf_clearance 才重新计算有效期
            self.cf_clearance_until = time.time() + 20 * 60
        elif not self.cf_solved:
            # 过盾失败且没有有效 clearance：清掉旧的过期时间，下次请求仍可重新尝试
            self.cf_clearance_until = None
        LOGGER.info(
            "[栖影签到] 过盾%s | cf_clearance=%s | 真实浏览器=%s | 第 %s 次",
            "成功" if self.cf_solved else "失败",
            self.cf_clearance,
            used_real,
            self.cf_solve_attempts,
        )
        return self.cf_solved

    def _merge_cookie_string(self, cookie: str) -> None:
        """把浏览器返回的 Cookie 字符串合并进会话（保留已有键，新键覆盖）。"""
        for item in str(cookie or "").split(";"):
            if "=" not in item:
                continue
            k, v = item.split("=", 1)
            k = k.strip()
            if k:
                self._session_cookies[k] = v.strip()

    def _request_once(
        self,
        method: str,
        path: str,
        *,
        payload: Optional[Dict[str, Any]] = None,
        extra_headers: Optional[Dict[str, str]] = None,
        allow_redirects: bool = False,
        is_document: bool = False,
    ) -> Tuple[int, Dict[str, str], str]:
        if self._sim is not None:
            self._sim.set_cookie(self._cookie_header())
            try:
                status, headers, text = self._sim.request(
                    method,
                    path,
                    payload=payload,
                    headers=extra_headers,
                    is_document=is_document,
                )
            except Exception as exc:
                raise HDHavenError(f"请求栖影失败：{exc}", code="network_error") from exc
            self._absorb_cookies(headers)
            return status, headers, text
        url = urljoin(self.base_url + "/", path.lstrip("/"))
        try:
            response = self._client().request(
                method.upper(),
                url,
                headers=self._headers(extra_headers),
                json=payload if payload is not None else None,
                follow_redirects=allow_redirects,
            )
        except Exception as exc:
            raise HDHavenError(f"请求栖影失败：{exc}", code="network_error") from exc
        self._absorb_cookies({str(k).lower(): str(v) for k, v in response.headers.items()})
        return response.status_code, dict(response.headers), response.text or ""

    @staticmethod
    def _parse_set_cookie(raw: Any) -> List[Tuple[str, str, str]]:
        """解析响应头 Set-Cookie，返回 [(name, value, 属性小写)]。

        注意：``Expires=Thu, 01 Jan 1970 00:00:00 GMT`` 本身含有逗号，不能直接用
        ``split(",")`` 拆多条 Set-Cookie（会把 1970 删除标记拆坏）。这里按「下一段以
        ``name=`` 开头」判断新 Cookie 边界；``server``/``cf-ray``/``cf-cache-status``
        等 HTTP 头使用「: 」分隔，不会被误当成新 Cookie。
        """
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

    @staticmethod
    def _is_cookie_deletion(name: str, value: str, attrs_lower: str) -> bool:
        """判断 Set-Cookie 是否在删除该 Cookie（空值 + Max-Age=0 / 1970 Expires）。"""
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

    def _absorb_cookies(self, headers: Dict[str, str]) -> None:
        """把响应头 Set-Cookie 合并进会话 Cookie（浏览器同款行为）。"""
        for k, v, attrs_lower in self._parse_set_cookie(
            headers.get("set-cookie") or headers.get("Set-Cookie") or ""
        ):
            if self._is_cookie_deletion(k, v, attrs_lower):
                self._session_cookies.pop(k, None)
                continue
            self._session_cookies[k] = v

    @staticmethod
    def _parse_json(text: str) -> Optional[Dict[str, Any]]:
        try:
            data = json.loads(text)
            return data if isinstance(data, dict) else None
        except Exception:
            return None

    def _check_response(self, path: str, status: int, headers: Dict[str, str], text: str) -> Dict[str, Any]:
        if _is_cloudflare_challenge(status, headers, text):
            raise HDHavenError("栖影触发 Cloudflare 安全验证，请稍后重试", code="cf_blocked", status_code=status)
        if status == 429:
            raise HDHavenError("栖影请求过于频繁（429 限流）", code="rate_limited", status_code=429)
        if status == 403 and "BROWSER_REQUIRED" in text:
            raise HDHavenError(
                "栖影网页接口限制程序访问（BROWSER_REQUIRED），请到站点个人中心 OPENAPI 授权页面查看",
                code="browser_required",
                status_code=403,
            )
        data = self._parse_json(text)
        if data is None:
            message = text.strip()[:200] if text.strip() else f"HTTP {status}"
            raise HDHavenError(f"栖影接口 {path} 返回非 JSON 响应（HTTP {status}）：{message}", status_code=status)
        return data

    # ------------------------------------------------------------------ 登录 / Cookie
    def _fetch_turnstile_site_key(self) -> str:
        if self._turnstile_site_key:
            return self._turnstile_site_key
        status, headers, text = self._request("GET", "/api/auth/registration-config")
        data = self._check_response("/api/auth/registration-config", status, headers, text)
        site_key = str((data.get("data") or {}).get("turnstile_site_key") or "").strip()
        if not site_key:
            raise HDHavenError(
                "无法获取栖影 Cloudflare site key（registration-config 未返回 turnstile_site_key）",
                code="site_key_not_found",
            )
        self._turnstile_site_key = site_key
        return site_key

    def _solve_turnstile(self, site_key: str) -> str:
        """获取一次性 Turnstile token：优先使用宿主配置的浏览器求解器。"""
        if not self._browser_login:
            raise HDHavenError(
                "栖影登录需要 Cloudflare Turnstile 人机验证，当前宿主环境无法自动完成；"
                "请在浏览器登录栖影后，复制请求里的 Cookie（含 hdh_session）填入插件配置的「会话 Cookie」。",
                code="turnstile_unavailable",
            )
        try:
            token = self._browser_login(site_key, self.base_url)
        except HDHavenError:
            raise
        except Exception as exc:
            raise HDHavenError(f"Turnstile 人机验证失败：{exc}", code="turnstile_failed") from exc
        token = str(token or "").strip()
        if not token:
            raise HDHavenError("Turnstile 人机验证返回空 token", code="turnstile_failed")
        return token

    def login(self) -> str:
        """账号密码 + Turnstile 登录，成功后把会话 Cookie 保存在 self._session_cookie。"""
        if not self.username or not self.password:
            raise HDHavenError("未配置栖影账号或密码", code="missing_credentials")
        site_key = self._fetch_turnstile_site_key()
        token = self._solve_turnstile(site_key)
        status, headers, text = self._request(
            "POST",
            "/api/auth/login",
            payload={
                "username": self.username,
                "password": self.password,
                "turnstile_token": token,
            },
        )
        if _is_cloudflare_challenge(status, headers, text):
            raise HDHavenError("栖影登录触发 Cloudflare 安全验证", code="cf_blocked", status_code=status)
        data = self._parse_json(text)
        if data is None:
            message = text.strip()[:200]
            raise HDHavenError(f"栖影登录返回非 JSON 响应（HTTP {status}）：{message}", code="login_failed", status_code=status)
        if status not in (200, 201) or not data.get("success"):
            message = str(data.get("message") or data.get("error") or "用户名或密码错误")
            raise HDHavenError(f"栖影登录失败：{message}", code="login_failed", status_code=status, payload=data)
        cookie = self._extract_session_cookie(headers, self._cookie_header())
        if cookie:
            self._session_cookie = cookie
        else:
            # 未从 Set-Cookie 解析到 hdh_session 时继续用账号密码尝试（部分环境 Cookie 由服务端写入）
            LOGGER.debug("栖影登录成功但未在响应头里找到 hdh_session Cookie")
        return self._session_cookie

    @classmethod
    def _extract_session_cookie(cls, headers: Dict[str, str], session_cookie: str = "") -> str:
        """从 Set-Cookie 里取出会话 Cookie（与 _absorb_cookies 同一套解析，兼容 Expires 逗号）。"""
        pairs: List[str] = []
        for k, v, attrs_lower in cls._parse_set_cookie(
            headers.get("set-cookie") or headers.get("Set-Cookie") or ""
        ):
            if cls._is_cookie_deletion(k, v, attrs_lower):
                continue
            pairs.append(f"{k}={v}")
        if pairs:
            return "; ".join(pairs)
        return session_cookie

    @property
    def has_auth(self) -> bool:
        return bool(self.cookie or self._session_cookie)

    # ------------------------------------------------------------------ 账号信息
    def get_account_info(self) -> Dict[str, Any]:
        status, headers, text = self._request("GET", "/api/auth/me")
        data = self._check_response("/api/auth/me", status, headers, text)
        if status != 200:
            message = str(data.get("message") or data.get("error") or f"HTTP {status}")
            raise HDHavenError(f"获取栖影账号信息失败：{message}", code="account_failed", status_code=status)
        payload = data.get("data") if isinstance(data.get("data"), dict) else data
        level_obj = payload.get("level") if isinstance(payload.get("level"), dict) else {}
        retention_obj = payload.get("retention") if isinstance(payload.get("retention"), dict) else {}
        level_name = str(level_obj.get("name") or level_obj.get("key") or "")
        is_member = bool(payload.get("is_member"))
        return {
            "id": payload.get("id"),
            "name": str(payload.get("nickname") or payload.get("username") or payload.get("email") or ""),
            "username": str(payload.get("username") or ""),
            "email": str(payload.get("email") or ""),
            "avatar": str(payload.get("avatar_url") or ""),
            "points": safe_int_value(payload.get("points")),
            "level": "VIP" if is_member else (level_name or "普通用户"),
            "level_name": level_name,
            "is_vip": is_member,
            "checkin_today": bool(payload.get("checkin_today")),
            "last_checkin": payload.get("last_checkin"),
            "user_number": payload.get("user_number"),
            "retention_state": str(retention_obj.get("state") or ""),
            "retention_deadline": retention_obj.get("deadline"),
            "status": "active" if retention_obj.get("state") == "active" else "normal",
        }

    # ------------------------------------------------------------------ 签到
    def checkin(self, mode: str = "normal") -> Dict[str, Any]:
        """执行签到。mode: normal（普通签到）或 gambler（赌狗签到）。"""
        is_gambler = str(mode or "normal").strip().lower() == "gambler"
        endpoint = "/api/account/checkin/gamble" if is_gambler else "/api/account/checkin"
        mode_text = "赌狗签到" if is_gambler else "普通签到"
        status, headers, text = self._request("POST", endpoint)
        if _is_cloudflare_challenge(status, headers, text):
            raise HDHavenError("栖影签到触发 Cloudflare 安全验证，请稍后重试", code="cf_blocked", status_code=status)
        if status == 429:
            raise HDHavenError("栖影请求过于频繁（429 限流）", code="rate_limited", status_code=429)
        if status == 403 and "BROWSER_REQUIRED" in text:
            raise HDHavenError(
                "栖影网页接口限制程序访问（BROWSER_REQUIRED），请到站点个人中心 OPENAPI 授权页面查看",
                code="browser_required",
                status_code=403,
            )
        if status == 401:
            raise HDHavenError("栖影登录会话已失效，请重新登录", code="session_expired", status_code=401)
        if status == 409 or any(hint in text for hint in ALREADY_CHECKED_IN_HINTS):
            return {
                "success": True,
                "already_checked_in": True,
                "status": "今日已签到",
                "message": f"今日已{mode_text}，无需重复签到",
                "signin_points": 0,
                "points_change": 0,
                "points_after": None,
                "mode": "gambler" if is_gambler else "normal",
                "outcome": "",
                "status_code": 200,
            }
        data = self._parse_json(text)
        if data is None:
            if status in (200, 201):
                return {
                    "success": True,
                    "already_checked_in": False,
                    "status": f"{mode_text}成功",
                    "message": f"{mode_text}成功",
                    "signin_points": 0,
                    "points_change": 0,
                    "points_after": None,
                    "mode": "gambler" if is_gambler else "normal",
                    "outcome": "",
                    "status_code": status,
                }
            message = text.strip()[:200]
            raise HDHavenError(
                f"{mode_text}失败：栖影返回非 JSON 响应（HTTP {status}）{message}",
                code="checkin_failed",
                status_code=status,
            )
        if status not in (200, 201) or not data.get("success"):
            message = str(data.get("message") or data.get("error") or f"{mode_text}失败（HTTP {status}）")
            raise HDHavenError(message, code="checkin_failed", status_code=status, payload=data)
        inner = data.get("data") if isinstance(data.get("data"), dict) else data
        earned_raw = inner.get("earned")
        if earned_raw is None:
            earned_raw = inner.get("reward")
        if earned_raw is None:
            earned_raw = inner.get("points")
        gain = safe_int_value(earned_raw, default=5)
        points_after = inner.get("points")
        outcome = str(inner.get("outcome") or "").strip()
        if gain < 0:
            message = f"{mode_text}完成：{outcome}（积分 {gain}）" if outcome else f"{mode_text}完成，积分 {gain}"
            status_text = f"{mode_text}完成"
        else:
            message = f"{mode_text}成功：{outcome}（获得 {gain} 积分）" if outcome else f"{mode_text}成功，获得 {gain} 积分"
            status_text = f"{mode_text}成功"
        return {
            "success": True,
            "already_checked_in": False,
            "status": status_text,
            "message": message,
            "signin_points": gain,
            "points_change": gain,
            "points_after": safe_int_value(points_after, default=None) if points_after is not None else None,
            "mode": "gambler" if is_gambler else "normal",
            "outcome": outcome,
            "status_code": status,
        }


def safe_int_value(value: Any, default: Optional[int] = 0) -> Optional[int]:
    try:
        if value is None:
            return default
        return int(float(str(value).strip()))
    except (TypeError, ValueError):
        return default
