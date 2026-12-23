"""Minimal requests-compatible shim on top of httpx.

The CineCircuit runtime ships httpx (not requests). The ported site handlers
use the small subset of the requests API implemented here.
"""
from __future__ import annotations

import json as _json
import time
from typing import Any, Dict, Optional
from urllib.parse import urljoin

import httpx


class RequestException(Exception):
    """Base error compatible with requests.RequestException."""


class HTTPError(RequestException):
    pass


class ConnectionError(RequestException):  # noqa: A001
    pass


class Timeout(RequestException):
    pass


class SessionError(RequestException):
    pass


class _Exceptions:
    RequestException = RequestException
    HTTPError = HTTPError
    ConnectionError = ConnectionError
    Timeout = Timeout


exceptions = _Exceptions()


def _build_timeout(timeout: Any) -> httpx.Timeout:
    if timeout is None:
        return httpx.Timeout(30.0, connect=10.0)
    if isinstance(timeout, (tuple, list)):
        connect = float(timeout[0]) if len(timeout) > 0 and timeout[0] else 10.0
        read = float(timeout[1]) if len(timeout) > 1 and timeout[1] else 30.0
        return httpx.Timeout(read, connect=connect)
    value = float(timeout)
    return httpx.Timeout(value, connect=min(value, 10.0))


def _proxy_from(proxies: Any) -> Optional[str]:
    if not proxies:
        return None
    if isinstance(proxies, str):
        return proxies
    if isinstance(proxies, dict):
        return proxies.get("https") or proxies.get("http") or None
    return None


class Response:
    """Requests-like response proxy over httpx.Response."""

    def __init__(self, response: httpx.Response) -> None:
        self._response = response
        self.status_code = int(response.status_code)
        self.content = response.content
        self.headers = response.headers
        self.url = str(response.url)
        self.reason = response.reason_phrase
        self._encoding = str(response.charset_encoding or "")

    @property
    def encoding(self) -> str:
        return self._encoding

    @encoding.setter
    def encoding(self, value: Any) -> None:
        self._encoding = str(value or "")

    @property
    def apparent_encoding(self) -> str:
        for candidate in ("utf-8", "gb18030", "gbk", "big5"):
            try:
                self.content.decode(candidate)
                return candidate
            except Exception:  # noqa: BLE001
                continue
        return "utf-8"

    @property
    def text(self) -> str:
        encoding = self._encoding or self.apparent_encoding or "utf-8"
        try:
            return self.content.decode(encoding, errors="replace")
        except LookupError:
            return self.content.decode("utf-8", errors="replace")

    def json(self) -> Any:
        return _json.loads(self.text)

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise HTTPError(f"HTTP {self.status_code} for url {self.url}")


def _parse_cookie_header(header_value: str) -> Dict[str, str]:
    pairs: Dict[str, str] = {}
    for chunk in str(header_value or "").split(";"):
        item = chunk.strip()
        if not item or "=" not in item:
            continue
        key, val = item.split("=", 1)
        key = key.strip()
        if key:
            pairs[key] = val.strip()
    return pairs


class Session:
    """Requests-like session backed by httpx with a persistent cookie jar.

    内置瞬时故障重试：连接错误 / 超时 / 429 / 5xx 自动退避重试；
    Cloudflare 验证页属于确定性拦截，不重试（也不绕过），直接返回给调用方判定。
    """

    # 重试策略：最多重试次数与退避时间（秒）
    MAX_RETRIES = 3
    RETRY_BACKOFF = (0.6, 1.5, 3.0)
    RETRY_STATUS_CODES = (429, 500, 502, 503, 504)

    def __init__(self) -> None:
        self.headers: Dict[str, str] = {}
        self.proxies: Dict[str, str] = {}
        self.cookies: httpx.Cookies = httpx.Cookies()
        self.verify = True

    def _merge_cookies_header(self, merged: Dict[str, str], method: str, url: str) -> None:
        if not len(self.cookies):
            return
        cookie_key = next((k for k in merged if k.lower() == "cookie"), None)
        if cookie_key is None:
            return
        try:
            probe = httpx.Request(method, url)
            self.cookies.set_cookie_header(probe)
            jar_header = probe.headers.get("cookie")
        except Exception:  # noqa: BLE001
            jar_header = None
        if not jar_header:
            return
        combined = _parse_cookie_header(merged.get(cookie_key, ""))
        combined.update(_parse_cookie_header(jar_header))
        merged[cookie_key] = "; ".join(f"{k}={v}" for k, v in combined.items())

    @staticmethod
    def _is_cf_challenge(response: Response) -> bool:
        """判断响应是否为 Cloudflare 验证页（确定性拦截，不重试）。"""
        if response.status_code not in (403, 429, 503):
            return False
        body = (response.text or "")[:8000].lower()
        return any(
            marker in body
            for marker in (
                "just a moment",
                "checking your browser",
                "cf-browser-verification",
                "challenge-platform",
                "cf_chl_opt",
                "attention required! | cloudflare",
            )
        )

    def _request_once(
        self,
        method: str,
        url: str,
        *,
        headers: Optional[Dict[str, Any]] = None,
        timeout: Any = None,
        proxies: Any = None,
        verify: Any = None,
        follow_redirects: bool = True,
        **kwargs: Any,
    ) -> Response:
        merged: Dict[str, str] = {}
        for key, value in (self.headers or {}).items():
            if value is not None:
                merged[str(key)] = str(value)
        if headers:
            for key, value in headers.items():
                if value is not None:
                    merged[str(key)] = str(value)
        self._merge_cookies_header(merged, method, url)
        proxy = _proxy_from(proxies) or _proxy_from(self.proxies)
        client_kwargs: Dict[str, Any] = {
            "headers": merged,
            "cookies": self.cookies,
            "timeout": _build_timeout(timeout),
            "follow_redirects": follow_redirects,
            "trust_env": False,
        }
        if proxy:
            client_kwargs["proxy"] = proxy
        if verify is not None:
            client_kwargs["verify"] = bool(verify)
        if "allow_redirects" in kwargs:
            client_kwargs["follow_redirects"] = bool(kwargs.pop("allow_redirects"))
        try:
            with httpx.Client(**client_kwargs) as client:
                response = client.request(method, url, **kwargs)
                self.cookies.update(client.cookies)
        except httpx.TimeoutException as exc:
            raise Timeout(str(exc)) from exc
        except httpx.HTTPError as exc:
            raise RequestException(str(exc)) from exc
        return Response(response)

    def _request(
        self,
        method: str,
        url: str,
        *,
        headers: Optional[Dict[str, Any]] = None,
        timeout: Any = None,
        proxies: Any = None,
        verify: Any = None,
        follow_redirects: bool = True,
        **kwargs: Any,
    ) -> Response:
        attempt = 0
        while True:
            try:
                response = self._request_once(
                    method,
                    url,
                    headers=headers,
                    timeout=timeout,
                    proxies=proxies,
                    verify=verify,
                    follow_redirects=follow_redirects,
                    **kwargs,
                )
            except (Timeout, ConnectionError, RequestException):
                if attempt >= self.MAX_RETRIES:
                    raise
                time.sleep(self.RETRY_BACKOFF[min(attempt, len(self.RETRY_BACKOFF) - 1)])
                attempt += 1
                continue
            # 5xx / 限流属瞬时故障，可重试；Cloudflare 验证页不重试
            if (
                response.status_code in self.RETRY_STATUS_CODES
                and not self._is_cf_challenge(response)
                and attempt < self.MAX_RETRIES
            ):
                time.sleep(self.RETRY_BACKOFF[min(attempt, len(self.RETRY_BACKOFF) - 1)])
                attempt += 1
                continue
            return response

    def get(self, url: str, **kwargs: Any) -> Response:
        return self._request("GET", url, **kwargs)

    def post(self, url: str, **kwargs: Any) -> Response:
        return self._request("POST", url, **kwargs)

    def head(self, url: str, **kwargs: Any) -> Response:
        return self._request("HEAD", url, **kwargs)

    def close(self) -> None:
        return None


def get(url: str, **kwargs: Any) -> Response:
    return Session().get(url, **kwargs)


def post(url: str, **kwargs: Any) -> Response:
    return Session().post(url, **kwargs)


__all__ = [
    "Session",
    "Response",
    "RequestException",
    "HTTPError",
    "Timeout",
    "ConnectionError",
    "SessionError",
    "exceptions",
    "get",
    "post",
    "urljoin",
]
