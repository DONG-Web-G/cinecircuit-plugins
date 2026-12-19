"""Minimal requests-compatible shim on top of httpx.

The CineCircuit runtime ships httpx (not requests). The ported site handlers
use the small subset of the requests API implemented here.
"""
from __future__ import annotations

import json as _json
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


class Session:
    """Requests-like session backed by a fresh httpx client per request."""

    def __init__(self) -> None:
        self.headers: Dict[str, str] = {}
        self.proxies: Dict[str, str] = {}
        self.verify = True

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
        merged: Dict[str, str] = {}
        for key, value in (self.headers or {}).items():
            if value is not None:
                merged[str(key)] = str(value)
        if headers:
            for key, value in headers.items():
                if value is not None:
                    merged[str(key)] = str(value)
        proxy = _proxy_from(proxies) or _proxy_from(self.proxies)
        client_kwargs: Dict[str, Any] = {
            "headers": merged,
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
        # Drop cookies in headers duplicates not needed for the ported handlers.
        try:
            with httpx.Client(**client_kwargs) as client:
                response = client.request(method, url, **kwargs)
        except httpx.TimeoutException as exc:
            raise Timeout(str(exc)) from exc
        except httpx.HTTPError as exc:
            raise RequestException(str(exc)) from exc
        return Response(response)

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
