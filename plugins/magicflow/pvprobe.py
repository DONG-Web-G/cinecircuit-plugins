# -*- coding: utf-8 -*-
"""魔流 · 全站点请求探针（19.17.51）。

背景：PV 账本（``collect.Budget`` / ``PvLedger``）只覆盖走采集出口的请求，
认领详情、签到适配器、公式页、RSS、辅种等直连 ``RequestUtils`` 的路径全都
不在账里。于是「今天到底打了站点多少次」只能靠猜。

本模块在插件初始化时给 ``RequestUtils.get_res`` / ``post_res`` 装一层只读探针：
每次真实请求都记一条明细（站点、类目、用途、URL 脱敏、状态、耗时）到插件的
PV 调用明细账。探针**不拦截、不改写返回值**，原先的 PV 闸门逻辑保持不变；
``/pv`` 的预算审计仍以 PvLedger 为准，报表以本明细账为准（口径在 UI 上写明）。

调用方可在构造 RequestUtils 后给请求加 ``pv_kind`` / ``pv_purpose`` / ``pv_source``
关键字（在 get_res/post_res 上传入即可，探针会吃掉，不会传给宿主方法）。
"""

from __future__ import annotations

import threading
import time
from typing import Any, Dict, Tuple
from urllib.parse import urlparse

_LOCAL = threading.local()

_KIND_MARKERS = (
    ("details.php", "details"),
    ("claim.php", "claim"),
    ("viewclaims.php", "claim"),
    ("userdetails.php", "userdetails"),
    ("torrents.php", "seeding"),
    ("ajax.php", "ajax"),
    ("download.php", "download"),
    ("/api/", "api"),
    ("rss", "rss"),
    ("login.php", "login"),
    ("rules.php", "rules"),
    ("index.php", "bar"),
)

_SAMPLING = frozenset({"bar", "live", "leeching"})
_PURPOSES = frozenset({"sampling", "claim_view", "display_prewarm", "automation", "user_action"})


def _host_of(url: Any) -> str:
    text = str(url or "").strip()
    if not text:
        return ""
    if "://" not in text:
        text = "http://" + text
    try:
        return str(urlparse(text).hostname or "").lower()
    except Exception:  # noqa: BLE001
        return ""


def _local_host(host: str) -> bool:
    """本机/内网地址不是站点请求（接口自检、内部调用），不进 PV 报表。"""
    h = str(host or "").lower()
    if not h or h in ("localhost", "::1"):
        return True
    if h.startswith(("127.", "192.168.", "10.")):
        return True
    if h.startswith("172."):
        try:
            return 16 <= int(h.split(".", 2)[1]) <= 31
        except (IndexError, ValueError):
            return True
    return False


def _bare(host: str) -> str:
    h = str(host or "").lower()
    for p in ("tracker.", "www.", "m."):
        if h.startswith(p) and len(h) > len(p) + 3:
            h = h[len(p):]
    return h


def _infer_kind(url: Any) -> str:
    text = str(url or "").lower()
    for marker, kind in _KIND_MARKERS:
        if marker in text:
            return kind
    if "getusertorrentlistajax" in text:
        return "seeding"
    return "other"


def _purpose(kind: str, given: Any = None) -> str:
    g = str(given or "").strip()
    if g in _PURPOSES:
        return g
    if kind in _SAMPLING:
        return "sampling"
    # 19.17.53：不再把所有未标记调用一股脑叫 business —— 那是「看不懂」的根源。
    return "automation"


def _site_of(plugin: Any, host: str) -> Tuple[str, str]:
    """返回 (site_id, site_name)；未匹配到配置站点时 site_id=''、name=域名。"""
    bare = _bare(host)
    if not bare:
        return "", ""
    try:
        hook = getattr(plugin, "_pv_site_map", None)
        if not isinstance(hook, dict) or time.time() - float(hook.get("at") or 0) > 300:
            mp: Dict[str, Tuple[str, str]] = {}
            for row in (plugin._list_sites_all() or []):
                if not isinstance(row, dict):
                    continue
                sid = str(row.get("id") or "")
                name = str(row.get("name") or row.get("domain") or sid)
                for key in (row.get("domain"), row.get("url")):
                    h = _bare(_host_of(key))
                    if h:
                        mp[h] = (sid, name)
            hook = {"at": time.time(), "map": mp}
            plugin._pv_site_map = hook
        hit = (hook.get("map") or {}).get(bare)
        if hit:
            return str(hit[0]), str(hit[1])
    except Exception:  # noqa: BLE001
        pass
    return "", bare


def _wrap(plugin: Any, cls: Any, name: str) -> None:
    if not isinstance(cls, type):
        return
    if getattr(cls, "_mf_pv_probe_" + name, False):
        return
    orig = getattr(cls, name, None)
    if not callable(orig):
        return

    def wrapped(self, *args, **kwargs):
        # 热重载后 plugin 实例会换；wrapper 始终从类上取当前实例。
        cur_plugin = getattr(cls, "_mf_pv_plugin", plugin)
        # post_res 内部可能再调 get_res：嵌套那一层不重复记，只记最外层真实请求。
        if getattr(_LOCAL, "in_call", False):
            return orig(self, *args, **kwargs)
        kind = str(kwargs.pop("pv_kind", "") or getattr(self, "_mf_pv_kind", "") or "")
        purpose = kwargs.pop("pv_purpose", None) or getattr(self, "_mf_pv_purpose", None)
        source = str(kwargs.pop("pv_source", "") or getattr(self, "_mf_pv_source", "") or "probe")
        url = kwargs.get("url")
        if url is None and args:
            url = args[0]
        host = _host_of(url)
        if _local_host(host):
            # 本机/内网调用先做原请求，但不记 PV 明细。
            return orig(self, *args, **kwargs)
        sid, sname = _site_of(cur_plugin, host)
        k = kind or _infer_kind(url)
        p = _purpose(k, purpose)
        began = time.perf_counter()
        _LOCAL.in_call = True
        ok = False
        status = 0
        try:
            res = orig(self, *args, **kwargs)
            try:
                ok = bool(getattr(res, "ok", False))
                status = int(getattr(res, "status_code", 0) or getattr(res, "status", 0) or 0)
            except Exception:  # noqa: BLE001
                pass
            return res
        except Exception:
            ok = False
            raise
        finally:
            _LOCAL.in_call = False
            try:
                ms = int((time.perf_counter() - began) * 1000)
                hook = getattr(cur_plugin, "pv_call_record", None)
                if callable(hook):
                    hook(
                        site_id=sid, site_name=sname, domain=_bare(host), kind=k,
                        purpose=p, url=url, ok=ok, status=status, ms=ms, source=source,
                    )
            except Exception:  # noqa: BLE001
                pass

    wrapped.__name__ = name
    wrapped.__doc__ = "MagicFlow PV probe wrapper"
    setattr(cls, name, wrapped)
    setattr(cls, "_mf_pv_probe_" + name, True)


def install(plugin: Any) -> None:
    """幂等安装；只记不改。任何异常都吞掉，绝不影响宿主请求。"""
    try:
        classes = []
        try:
            from app.sdk.network import RequestUtils as R1  # noqa: WPS433

            classes.append(R1)
        except Exception:  # noqa: BLE001
            pass
        try:
            from app.utils.http import RequestUtils as R2  # noqa: WPS433

            classes.append(R2)
        except Exception:  # noqa: BLE001
            pass
        seen = set()
        for cls in classes:
            if id(cls) in seen or not isinstance(cls, type):
                continue
            seen.add(id(cls))
            if getattr(cls, "_mf_pv_probe_owner", None) is not plugin:
                _wrap(plugin, cls, "get_res")
                _wrap(plugin, cls, "post_res")
                try:
                    cls._mf_pv_probe_owner = plugin
                except Exception:  # noqa: BLE001
                    pass
            try:
                cls._mf_pv_plugin = plugin
            except Exception:  # noqa: BLE001
                pass
    except Exception:  # noqa: BLE001
        pass
