"""Synchronous HTTP client for the Fengchao forum MoviePilot integration API."""
from __future__ import annotations

import random
import time
import uuid
from typing import Any, Dict, Optional

import httpx

from .common import (
    API_CONNECT_TIMEOUT_SECONDS,
    API_READ_TIMEOUT_SECONDS,
    API_RETRYABLE_STATUS_CODES,
    API_TRANSPORT_RETRY_DELAYS_SECONDS,
    LOGGER,
    PLUGIN_VERSION,
    api_request_is_retryable,
    api_retry_delay_seconds,
    resolve_api_base,
)


class FengchaoClient:
    """Port of the MoviePilot plugin's ``__api_request`` / ``__api_headers``."""

    def __init__(
        self,
        *,
        api_key: str,
        instance_id: str,
        use_proxy: bool = False,
        proxy_url: Optional[str] = None,
        host_version: str = "",
    ) -> None:
        self.api_key = str(api_key or "").strip()
        self.instance_id = str(instance_id or "")
        self.use_proxy = bool(use_proxy)
        self.proxy_url = proxy_url if (use_proxy and proxy_url) else None
        self.host_version = str(host_version or "")

    def _headers(self) -> Dict[str, str]:
        if not self.api_key:
            raise RuntimeError("未配置 MP 专用 API Key，请在论坛“隐秘的角落”生成并粘贴 API Key")
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": f"MoviePilot-FengchaoSignin/{PLUGIN_VERSION}",
            "X-MoviePilot-Instance-Id": self.instance_id,
            "X-MoviePilot-Plugin-Version": PLUGIN_VERSION,
            "X-MoviePilot-Version": self.host_version,
        }

    def _client(self) -> httpx.Client:
        timeout = httpx.Timeout(API_READ_TIMEOUT_SECONDS, connect=API_CONNECT_TIMEOUT_SECONDS)
        kwargs: Dict[str, Any] = {
            "timeout": timeout,
            "follow_redirects": False,
            "trust_env": False,
        }
        if self.proxy_url:
            kwargs["proxy"] = self.proxy_url
        return httpx.Client(**kwargs)

    def request(self, method: str, path: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        base_url = resolve_api_base()
        retryable = api_request_is_retryable(method, path)
        max_attempts = 1 + len(API_TRANSPORT_RETRY_DELAYS_SECONDS) if retryable else 1
        request_headers = self._headers()
        request_headers["X-MoviePilot-Request-Id"] = f"{self.instance_id}-{uuid.uuid4().hex}"
        if self.use_proxy and not self.proxy_url:
            LOGGER.warning("系统代理未配置")

        with self._client() as session:
            for attempt in range(max_attempts):
                started_monotonic = time.monotonic()
                try:
                    response = session.request(
                        method,
                        f"{base_url}{path}",
                        headers=request_headers,
                        json=payload,
                    )
                except httpx.ConnectTimeout as exc:
                    elapsed = time.monotonic() - started_monotonic
                    error = RuntimeError(
                        f"连接蜂巢论坛超时（实际 {elapsed:.1f} 秒；建连上限 {API_CONNECT_TIMEOUT_SECONDS} 秒）"
                    )
                    if attempt + 1 >= max_attempts:
                        raise error from exc
                    delay = api_retry_delay_seconds(None, attempt) + random.uniform(0, 0.5)
                    LOGGER.warning(
                        "蜂巢 API 传输失败，%.1f 秒后重试（%s/%s）：%s",
                        delay, attempt + 1, max_attempts, error,
                    )
                    time.sleep(delay)
                    continue
                except httpx.ReadTimeout as exc:
                    elapsed = time.monotonic() - started_monotonic
                    error = RuntimeError(
                        f"等待蜂巢论坛响应超时（实际 {elapsed:.1f} 秒；插件读取上限 {API_READ_TIMEOUT_SECONDS} 秒，可能被本机代理或网络提前中断）"
                    )
                    if attempt + 1 >= max_attempts:
                        raise error from exc
                    delay = api_retry_delay_seconds(None, attempt) + random.uniform(0, 0.5)
                    LOGGER.warning(
                        "蜂巢 API 传输失败，%.1f 秒后重试（%s/%s）：%s",
                        delay, attempt + 1, max_attempts, error,
                    )
                    time.sleep(delay)
                    continue
                except (httpx.ConnectError, httpx.NetworkError, httpx.ProtocolError, httpx.HTTPError) as exc:
                    error = RuntimeError("无法连接蜂巢论坛，请检查 DNS、IPv4 网络和代理设置")
                    if attempt + 1 >= max_attempts:
                        raise error from exc
                    delay = api_retry_delay_seconds(None, attempt) + random.uniform(0, 0.5)
                    LOGGER.warning(
                        "蜂巢 API 传输失败，%.1f 秒后重试（%s/%s）：%s",
                        delay, attempt + 1, max_attempts, error,
                    )
                    time.sleep(delay)
                    continue

                try:
                    if retryable and response.status_code in API_RETRYABLE_STATUS_CODES and attempt + 1 < max_attempts:
                        delay = api_retry_delay_seconds(response, attempt) + random.uniform(0, 0.5)
                        LOGGER.warning(
                            "蜂巢 API 返回可重试状态 HTTP %s，%.1f 秒后重试（%s/%s）",
                            response.status_code, delay, attempt + 1, max_attempts,
                        )
                        response.close()
                        time.sleep(delay)
                        continue

                    try:
                        result = response.json() or {}
                    except Exception as exc:
                        if retryable and attempt + 1 < max_attempts:
                            delay = api_retry_delay_seconds(response, attempt) + random.uniform(0, 0.5)
                            LOGGER.warning(
                                "蜂巢 API 返回非 JSON 网关响应 HTTP %s，%.1f 秒后重试（%s/%s）",
                                response.status_code, delay, attempt + 1, max_attempts,
                            )
                            response.close()
                            time.sleep(delay)
                            continue
                        content_type = str(response.headers.get("content-type") or "未知").split(";", 1)[0][:64]
                        response_request_id = str(
                            response.headers.get("x-request-id")
                            or response.headers.get("x-trace-id")
                            or response.headers.get("cf-ray")
                            or "无"
                        )[:80]
                        raise RuntimeError(
                            f"蜂巢论坛网关返回非 JSON 响应（HTTP {response.status_code}，Content-Type={content_type}，请求标识={response_request_id}）"
                        ) from exc
                    if not isinstance(result, dict):
                        result = {}
                    if response.status_code >= 400 or result.get("code") not in (None, 0):
                        raise RuntimeError(result.get("message") or f"论坛 API 请求失败（HTTP {response.status_code}）")
                    data = result.get("data")
                    return data if isinstance(data, dict) else ({} if data is None else data)
                finally:
                    response.close()

        raise RuntimeError("蜂巢 API 请求未完成")
