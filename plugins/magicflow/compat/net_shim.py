# -*- coding: utf-8 -*-
"""网络/配置工具兼容实现：settings / RequestUtils / StringUtils / SiteUtils。"""
from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse, urlunparse

from .rt import cc_proxy_url, cc_system_settings, host_state


class _Settings:
    """MP ``settings`` 的只读代理（从 CC 系统设置/插件目录取值）。"""

    @property
    def PROXY(self) -> Optional[Dict[str, str]]:
        url = cc_proxy_url()
        if not url:
            return None
        return {"http": url, "https": url}

    @property
    def PROXY_SERVER(self) -> str:
        return cc_proxy_url()

    @property
    def TEMP_PATH(self) -> Path:
        p = host_state().ensure_dirs() / "temp"
        try:
            p.mkdir(parents=True, exist_ok=True)
        except Exception:
            pass
        return p

    @property
    def CACHE_PATH(self) -> Path:
        p = host_state().ensure_dirs() / "cache"
        try:
            p.mkdir(parents=True, exist_ok=True)
        except Exception:
            pass
        return p

    def __getattr__(self, name: str) -> Any:
        # 其余字段尽量从 CC 系统设置里找（大小写不敏感）
        try:
            sys_settings = cc_system_settings()
            for k, v in sys_settings.items():
                if str(k).lower() == str(name).lower():
                    return v
        except Exception:
            pass
        return None


settings = _Settings()


def get_runtime_setting(key: str, default: Any = None) -> Any:
    try:
        val = cc_system_settings().get(key)
        return default if val is None else val
    except Exception:
        return default


# ------------------------------------------------------------------ RequestUtils
def _normalize_proxies(proxies: Any) -> Optional[str]:
    if not proxies:
        return None
    if isinstance(proxies, str):
        return proxies.strip() or None
    if isinstance(proxies, dict):
        for key in ("https", "http", "all", "all://"):
            val = proxies.get(key)
            if val:
                return str(val).strip() or None
        for val in proxies.values():
            if val:
                return str(val).strip() or None
    return None


def _timeout_value(timeout: Any) -> Any:
    if timeout is None:
        return 20.0
    if isinstance(timeout, (tuple, list)) and len(timeout) == 2:
        try:
            return (float(timeout[0]), float(timeout[1]))
        except Exception:
            return 20.0
    try:
        return float(timeout)
    except Exception:
        return 20.0


try:
    import httpx as _httpx_mod

    class CompatResponse(_httpx_mod.Response):
        """httpx.Response 扩展：补上 requests 风格的 ``.ok`` / ``iter_content``（MP 原版代码依赖）。"""

        @property
        def ok(self) -> bool:
            try:
                return 200 <= int(self.status_code) < 400
            except Exception:
                return False

        def iter_content(self, chunk_size: int = 1024, decode_unicode: bool = False):
            for chunk in self.iter_bytes(chunk_size):
                if decode_unicode:
                    yield chunk.decode(self.encoding or "utf-8", errors="replace")
                else:
                    yield chunk
except Exception:  # pragma: no cover
    _httpx_mod = None
    CompatResponse = None  # type: ignore


def _ensure_compat_response(resp: Any, method: str = "GET", url: str = "") -> Any:
    """把 httpx / curl_cffi 的响应统一转成带 ``.ok`` 的 CompatResponse。"""
    if resp is None or CompatResponse is None:
        return resp
    try:
        if isinstance(resp, CompatResponse):
            return resp
        headers = None
        raw_headers = getattr(resp, "headers", None)
        if raw_headers is not None:
            headers = []
            for key, value in raw_headers.items():
                # content 已经是解码后的字节；保留 content-encoding 会让 httpx 再次解压而报错
                if str(key).lower() in ("content-encoding", "content-length", "transfer-encoding"):
                    continue
                headers.append((key, value))
        out = CompatResponse(
            int(getattr(resp, "status_code", 0) or 0),
            headers=headers,
            content=getattr(resp, "content", b"") or b"",
            request=_httpx_mod.Request(str(method or "GET").upper(), str(url or "http://localhost/")),
        )
        try:
            enc = getattr(resp, "encoding", None)
            if enc:
                out.encoding = enc
        except Exception:
            pass
        return out
    except Exception:
        return resp


def _to_httpx_response(resp: Any, method: str = "GET", url: str = "") -> Any:
    return _ensure_compat_response(resp, method, url)


class RequestUtils:
    """基于 httpx 的 MP ``RequestUtils`` 同构实现。"""

    def __init__(
        self,
        cookies: Any = None,
        ua: Any = None,
        headers: Optional[Dict[str, Any]] = None,
        timeout: Any = None,
        referer: Any = None,
        proxies: Any = None,
        **kwargs: Any,
    ) -> None:
        self._cookies = str(cookies).strip() if cookies else ""
        self._ua = str(ua).strip() if ua else ""
        self._headers: Dict[str, str] = {}
        if isinstance(headers, dict):
            for k, v in headers.items():
                if v is None:
                    continue
                self._headers[str(k)] = str(v)
        self._timeout = timeout
        self._referer = str(referer).strip() if referer else ""
        self._proxies = proxies

    def _build_headers(self, extra: Optional[Dict[str, Any]] = None) -> Dict[str, str]:
        h: Dict[str, str] = {}
        if self._ua:
            h["User-Agent"] = self._ua
        else:
            h.setdefault(
                "User-Agent",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
            )
        if self._cookies:
            h["Cookie"] = self._cookies
        if self._referer:
            h["Referer"] = self._referer
        for k, v in self._headers.items():
            if v is not None:
                h[k] = v
        if isinstance(extra, dict):
            for k, v in extra.items():
                if v is None:
                    continue
                h[str(k)] = str(v)
        return h

    def _send_once(
        self,
        method: str,
        url: str,
        headers: Dict[str, str],
        timeout: Any,
        proxy: Optional[str],
        params: Any,
        data: Any,
        json_body: Any,
        files: Any,
        content: Any,
        follow: bool,
        verify: bool,
    ) -> Any:
        """优先用 curl_cffi（浏览器 TLS 指纹，避免 Cloudflare 重置），其次 httpx(http2)，最后普通 httpx。"""
        timeout_val = _timeout_value(timeout)
        try:
            from curl_cffi import requests as cffi_requests  # type: ignore
        except Exception:
            cffi_requests = None
        if cffi_requests is not None:
            kw: Dict[str, Any] = {
                "headers": headers,
                "allow_redirects": bool(follow),
                "verify": verify,
                "impersonate": "chrome",
            }
            if isinstance(timeout_val, (tuple, list)) and len(timeout_val) == 2:
                kw["timeout"] = (float(timeout_val[0]), float(timeout_val[1]))
            else:
                kw["timeout"] = float(timeout_val)
            if proxy:
                kw["proxies"] = {"http": proxy, "https": proxy}
            if params is not None:
                kw["params"] = params
            if data is not None:
                kw["data"] = data
            if json_body is not None:
                kw["json"] = json_body
            if files is not None:
                kw["files"] = files
            if content is not None:
                kw["content"] = content
            resp = cffi_requests.request(method.upper(), str(url), **kw)
            return _to_httpx_response(resp, method, str(url))

        import httpx

        last_err: Optional[Exception] = None
        for http2 in (True, False):
            try:
                with httpx.Client(
                    timeout=timeout_val,
                    follow_redirects=bool(follow),
                    verify=verify,
                    proxy=proxy,
                    trust_env=False,
                    http2=http2,
                ) as client:
                    return client.request(
                        method.upper(), str(url), headers=headers, params=params,
                        data=data, json=json_body, files=files, content=content,
                    )
            except ImportError as err:
                last_err = err
                continue
            except TypeError as err:
                # 旧版 httpx 不接受 http2/proxy 参数
                last_err = err
                try:
                    with httpx.Client(
                        timeout=timeout_val,
                        follow_redirects=bool(follow),
                        verify=verify,
                        trust_env=False,
                    ) as client:
                        return client.request(
                            method.upper(), str(url), headers=headers, params=params,
                            data=data, json=json_body, files=files, content=content,
                        )
                except Exception as err2:  # noqa: BLE001
                    last_err = err2
                break
            except Exception as err:  # noqa: BLE001
                if http2:
                    last_err = err
                    continue
                raise
        if last_err is not None:
            raise last_err
        raise RuntimeError("无可用的 HTTP 客户端")

    def request(self, method: str, url: str, raise_exception: bool = False, **kwargs: Any) -> Any:
        headers = self._build_headers(kwargs.pop("headers", None))
        timeout = kwargs.pop("timeout", None) or self._timeout
        proxies = kwargs.pop("proxies", None)
        proxy = _normalize_proxies(proxies if proxies is not None else self._proxies)
        params = kwargs.pop("params", None)
        data = kwargs.pop("data", None)
        json_body = kwargs.pop("json", None)
        files = kwargs.pop("files", None)
        content = kwargs.pop("content", None)
        follow = kwargs.pop("allow_redirects", kwargs.pop("follow_redirects", True))
        verify = kwargs.pop("verify", False)
        attempts: List[Optional[str]] = [proxy]
        fallback = cc_proxy_url()
        if fallback and fallback != proxy:
            attempts.append(fallback)  # 直连被重置/阻断时回落 CC 系统代理
        last_err: Optional[Exception] = None
        for current_proxy in attempts:
            try:
                result = self._send_once(
                    method, url, headers, timeout, current_proxy, params, data,
                    json_body, files, content, bool(follow), bool(verify),
                )
                return _ensure_compat_response(result, method, str(url))
            except Exception as err:  # noqa: BLE001
                last_err = err
        if raise_exception and last_err is not None:
            raise last_err
        try:
            from .rt import LOGGER

            LOGGER.debug(f"请求失败 {method} {url}: {last_err}")
        except Exception:
            pass
        return None

    def get_res(self, url: str, params: Any = None, headers: Any = None,
                timeout: Any = None, raise_exception: bool = False, **kwargs: Any) -> Any:
        return self.request("GET", url, raise_exception=raise_exception, params=params,
                            headers=headers, timeout=timeout, **kwargs)

    def post_res(self, url: str, data: Any = None, json: Any = None, params: Any = None,
                 headers: Any = None, timeout: Any = None,
                 raise_exception: bool = False, **kwargs: Any) -> Any:
        return self.request("POST", url, raise_exception=raise_exception, data=data, json=json,
                            params=params, headers=headers, timeout=timeout, **kwargs)

    def put_res(self, url: str, data: Any = None, json: Any = None, params: Any = None,
                headers: Any = None, timeout: Any = None,
                raise_exception: bool = False, **kwargs: Any) -> Any:
        return self.request("PUT", url, raise_exception=raise_exception, data=data, json=json,
                            params=params, headers=headers, timeout=timeout, **kwargs)

    def delete_res(self, url: str, params: Any = None, headers: Any = None,
                   timeout: Any = None, raise_exception: bool = False, **kwargs: Any) -> Any:
        return self.request("DELETE", url, raise_exception=raise_exception, params=params,
                            headers=headers, timeout=timeout, **kwargs)

    def get_json(self, url: str, params: Any = None, headers: Any = None,
                 timeout: Any = None, **kwargs: Any) -> Any:
        res = self.get_res(url, params=params, headers=headers, timeout=timeout, **kwargs)
        if res is None:
            return None
        try:
            if res.status_code != 200:
                return None
            return res.json()
        except Exception:
            return None

    def post_json(self, url: str, data: Any = None, params: Any = None, headers: Any = None,
                  timeout: Any = None, **kwargs: Any) -> Any:
        res = self.post_res(url, json=data, params=params, headers=headers, timeout=timeout, **kwargs)
        if res is None:
            return None
        try:
            if res.status_code != 200:
                return None
            return res.json()
        except Exception:
            return None


class StringUtils:
    @staticmethod
    def url_equal(url1: Any, url2: Any) -> bool:
        try:
            u1 = str(url1 or "").strip()
            u2 = str(url2 or "").strip()
            if not u1 or not u2:
                return False
            if "://" not in u1:
                u1 = "http://" + u1
            if "://" not in u2:
                u2 = "http://" + u2
            h1 = (urlparse(u1).hostname or "").lower()
            h2 = (urlparse(u2).hostname or "").lower()
            if h1.upper().startswith("WWW."):
                h1 = h1[4:]
            if h2.upper().startswith("WWW."):
                h2 = h2[4:]
            return bool(h1) and h1 == h2
        except Exception:
            return False

    @staticmethod
    def str_to_list(text: Any, sep: str = ",") -> list:
        if not text:
            return []
        return [x.strip() for x in str(text).split(sep) if x.strip()]


class SiteUtils:
    @staticmethod
    def is_logged_in(html: Any) -> bool:
        text = str(html or "")
        if not text:
            return False
        low = text.lower()
        # 有退出/用户详情入口 → 通常已登录
        if any(k in low for k in ("logout.php", "logging.php?action=logout", "退出登录", "userdetails.php")):
            return True
        # 出现登录表单 → 已掉登录
        if re.search(r'<input[^>]+name=["\']?(?:username|password|loginkey)', low):
            return False
        if "登录" in text and ("密码" in text or "password" in low):
            return False
        return True
