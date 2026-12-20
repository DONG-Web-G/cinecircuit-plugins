# -*- coding: utf-8 -*-
"""``requests`` 最小替代（基于镜像自带的 httpx）。

CineCircuit 镜像内没有安装 ``requests``，原版魔流的 ``cloud_archive.py``（OpenList 云盘归档）
在首次发起请求时才 ``import requests``，会直接抛 ``ModuleNotFoundError``，
导致整个归档功能不可用。这里提供 ``requests.Session`` 的同形接口：

* ``session.headers`` 可 ``update()``，作为每次请求的默认请求头；
* ``get / post / put / delete / head / request`` 支持 ``params``、``data``、``json``、
  ``headers``、``timeout``（秒数或 ``(连接, 读取)`` 元组）；
* ``data`` 可传 ``bytes`` 或带 ``read()`` 的文件类对象（流式上传）；
* 返回 ``httpx.Response``，与 ``requests.Response`` 同样具备 ``status_code`` / ``json()``
  / ``text`` / ``content`` / ``ok`` / ``headers.get()``。
"""
from __future__ import annotations

from typing import Any, Optional, Tuple, Union

import httpx

TimeoutValue = Union[None, float, Tuple[Optional[float], Optional[float]]]


def _timeout(value: TimeoutValue) -> Optional[httpx.Timeout]:
    if value is None:
        return None
    if isinstance(value, (tuple, list)):
        connect = value[0] if len(value) > 0 else None
        read = value[1] if len(value) > 1 else None
        return httpx.Timeout(connect=connect, read=read, write=read, pool=connect)
    return httpx.Timeout(float(value))


class _FileBody:
    """把带 ``read()`` 的文件类对象适配成 httpx 可接受的字节块迭代器。

    httpx 只接受 ``bytes`` 或 ``Iterable[bytes]``；这里按 64 KiB 分块读取。
    若对象声明了 ``__len__``（如 ``_ProgressReader``），通过 ``tell/seek`` 让 httpx
    计算出 ``Content-Length``，避免退化为 chunked 传输。
    """

    def __init__(self, handle: Any) -> None:
        self._handle = handle

    def __iter__(self):
        while True:
            chunk = self._handle.read(64 * 1024)
            if not chunk:
                return
            yield chunk

    def tell(self) -> int:
        return 0

    def seek(self, offset: int, whence: int = 0) -> int:
        if whence == 2 and hasattr(self._handle, "__len__"):
            return int(self._handle.__len__())
        raise OSError("stream is not seekable")


class Session:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self.headers: dict[str, str] = dict(kwargs.pop("headers", None) or {})
        # 与 requests.Session 一致：遵循环境变量中的代理设置
        self._client = httpx.Client(follow_redirects=True)

    def request(
        self,
        method: str,
        url: str,
        params: Optional[dict[str, Any]] = None,
        data: Any = None,
        json: Any = None,
        headers: Optional[dict[str, str]] = None,
        timeout: TimeoutValue = None,
        **kwargs: Any,
    ) -> httpx.Response:
        merged = {str(k): str(v) for k, v in self.headers.items()}
        for key, value in (headers or {}).items():
            merged[str(key)] = str(value)
        # httpx 不允许同时传 content 与 json；requests 同样是二者取其一
        options: dict[str, Any] = {
            "params": params or None,
            "headers": merged,
            "timeout": _timeout(timeout),
        }
        if json is not None:
            options["json"] = json
        elif data is not None:
            if isinstance(data, (bytes, str)):
                options["content"] = data
            elif hasattr(data, "read"):
                options["content"] = _FileBody(data)
            else:
                options["content"] = data
        return self._client.request(method.upper(), url, **options)

    def get(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("GET", url, **kwargs)

    def post(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("POST", url, **kwargs)

    def put(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("PUT", url, **kwargs)

    def delete(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("DELETE", url, **kwargs)

    def head(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("HEAD", url, **kwargs)

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "Session":
        return self

    def __exit__(self, *exc: Any) -> None:
        self.close()


def request(method: str, url: str, **kwargs: Any) -> httpx.Response:
    with Session() as session:
        return session.request(method, url, **kwargs)


def get(url: str, **kwargs: Any) -> httpx.Response:
    return request("GET", url, **kwargs)


def post(url: str, **kwargs: Any) -> httpx.Response:
    return request("POST", url, **kwargs)


__all__ = ["Session", "request", "get", "post", "TimeoutValue"]
