# -*- coding: utf-8 -*-
"""魔流 · runtime —— 运行时状态：缓存分层 / PV 配额 / 进程内锁。

（由原 `__init__.py` 拆分为 mixin，逐字搬运，行为不变。）

★ 三类内容，性质不同，别一起看：
  · **缓存分层**：``_cache_tier`` / ``_cache_get|set|del`` / ``live_cache`` —— 委托 ``dtier.TierCache``；
  · **PV 配额**：``_pv_ledger`` / ``_pv_budget`` / ``_pv_spend`` / ``_pv_allow`` ——
    12 文件 34 处调用。真账本是 L0 的 ``dtier.PvLedger``，这里只剩「站点覆盖 → 全局默认」
    的配置读取 + 一次算术（``used + want <= budget - RESERVE``）。**这是配额器（基础设施），
    不是业务**：它不判断「什么算一次 PV」「哪个站特殊」，``kind`` 由调用方给。
  · **进程内锁 / 快照**：``pv_snapshot`` / ``cache_status``。
"""

import time
from datetime import datetime
from typing import Any, Dict, List


from app.schemas import Response

from ..dtier import PvLedger, TierCache
from ..kvstore import cache_get, cache_set
from ..sitestore import slot_callbacks


from ..common import (
    PV_BUDGET_RESERVE,
    PV_CALL_LOG_MAX,
    PV_CALL_LOG_TTL,
    PV_DEFAULT_DAILY_BUDGET,
    PV_MIN_SAMPLE_INTERVAL_MIN,
    PV_SAMPLE_SHARE,
    PV_SAMPLING_KINDS,
    PV_SITE_DAILY_FALLBACK,
    mask_url_secrets,
)


def _filter_kind(records: List[Any], kind: str) -> List[Any]:
    """按 ``kind`` 过滤操作记录（逗号分隔多类型；空 = 全部）。

    ★ 兼容性说明：不用 store 侧的筛选参数——`MagicFlowStore` 进程级单例跨热重载存活，
    其 `journal` 可能还是旧类，新加的关键字参数会 TypeError。
    """
    wanted = [k.strip() for k in str(kind or "").split(",") if k.strip()]
    if not wanted:
        return list(records or [])
    return [r for r in (records or []) if str(getattr(r, "kind", "") or "") in wanted]


class RuntimeMixin:
    """runtime 功能集（原 MagicFlow 方法原样搬入）。"""

    # ------------------------------------------------------------- 数据分层(3.7.1)
    #  持久层 save_data(PluginData 表) / 缓存层 TierCache(内存+FileCache) / 进程态内存
    def _cache_base(self):
        """冷层缓存根目录(插件数据目录下 cache/);拿不到返回 None(退化纯内存)。"""
        try:
            return self.get_data_path() / "cache"
        except Exception:  # noqa: BLE001
            return None

    def _collect_ref(self):
        """采集模块（可能因启动早期未就绪而为 None）。"""
        return getattr(self, "collect", None)

    # ★ 12.6.0：原 kv（plugindata）的「缓存 / 日志」键 → 热层（按 region 分缓存位）。
    #   不是真值：丢了最多重建一次；MP 配了 Redis 就走 Redis，否则退化为内存/文件冷层。
    def _cache_tier(self, region: str) -> TierCache:
        """取（懒建）某个缓存位的 TierCache。"""
        boxes = getattr(self, "_tier_misc", None)
        if not isinstance(boxes, dict):
            boxes = self._tier_misc = {}
        name = str(region or "misc")
        cache = boxes.get(name)
        if cache is None:
            cache = TierCache(f"cache-{name}", base=self._cache_base())
            boxes[name] = cache
        return cache

    def _cache_get(self, region: str, key: str, ttl: float) -> Any:
        try:
            return self._cache_tier(region).get(key, ttl)
        except Exception:  # noqa: BLE001
            return None

    def _cache_set(self, region: str, key: str, value: Any, ttl: float) -> None:
        try:
            self._cache_tier(region).set(key, value, ttl)
        except Exception:  # noqa: BLE001
            pass

    def _cache_del(self, region: str, key: str) -> None:
        try:
            self._cache_tier(region).delete(key)
        except Exception:  # noqa: BLE001
            pass

    def _cache_collect(self) -> TierCache:
        """采集模块的规范化 URL 缓存（一轮一抓：同一 URL 全模块共享一份）。"""
        cache = getattr(self, "_tier_collect_obj", None)
        if cache is None:
            cache = self._tier_collect_obj = TierCache("collect", base=self._cache_base())
        return cache

    def _pv_ledger(self) -> PvLedger:
        """PV 账本（持久层：表 mf_site.pv_usage，随卸载保留/重装继承）。"""
        led = getattr(self, "_pv_ledger_obj", None)
        if led is None:
            _get, _save = slot_callbacks(self, "pv_usage")
            led = self._pv_ledger_obj = PvLedger(
                getter=lambda k: _get(),
                setter=lambda k, v: _save(value=v),
            )
        return led

    def _pv_budget(self, site_id) -> int:
        """站点 PV 日预算(0=不限)。站点覆盖值优先,否则全局默认。"""
        try:
            override = int((getattr(self, "_pv_budget_cfg", {}) or {}).get(str(int(site_id or 0)), 0) or 0)
        except Exception:  # noqa: BLE001
            override = 0
        if override > 0:
            return override
        try:
            return int(getattr(self, "_pv_default_budget", PV_DEFAULT_DAILY_BUDGET) or 0)
        except Exception:  # noqa: BLE001
            return 0

    def _pv_spend(self, site_id, kind: str, n: int = 1) -> int:
        """记一笔站点请求到账本,返回今日累计;异常不影响主流程。"""
        try:
            return self._pv_ledger().bump(site_id, kind, n)
        except Exception:  # noqa: BLE001
            return 0

    def _pv_allow(self, site_id, kind: str = "browse", want: int = 1) -> bool:
        """抓取前判断 PV 预算是否还够(预留 PV_BUDGET_RESERVE)。

        ★ 19.17.49：**采样 / 业务分区**。站点侧只有一个 PV 池,不区分用途——
        采样(用户栏 bar / 详情 live / 真列表 leeching)把池子吃光后,认领 / 取种 /
        RSS 会直接没页面可抓(12-13 PT时间 撞 500 就是这么发生的)。所以在**我们侧**
        给采样设子额度:采样最多占站点日上限的 ``PV_SAMPLE_SHARE``(默认一半),
        业务类只看总预算,永不被采样侵占。超采样的结果是「站点数据变旧」,
        而不是「下载功能瘫掉」。
        """
        kind = str(kind or "other")
        budget = int(self._pv_budget(site_id) or 0)
        # 站点没配预算时,按 PV_SITE_DAILY_FALLBACK 估一个上限 —— 不然分区无处可依
        cap = budget if budget > 0 else int(PV_SITE_DAILY_FALLBACK)
        n = max(int(want), 1)
        try:
            led = self._pv_ledger()
        except Exception:  # noqa: BLE001
            return True
        # ① 采样分区:先卡子额度(与预算是否显式配置无关)
        if kind in PV_SAMPLING_KINDS:
            sub = max(1, int(cap * float(PV_SAMPLE_SHARE)))
            used_s = 0
            try:
                for _k in PV_SAMPLING_KINDS:
                    used_s += int(led.today_kind(site_id, _k) or 0)
            except Exception:  # noqa: BLE001
                used_s = 0
            if used_s + n > sub:
                return False
        # ② 总预算(0 = 不限,但采样已受上面分区约束)
        if budget <= 0:
            return True
        try:
            used = led.today_total(site_id)
        except Exception:  # noqa: BLE001
            return True
        return (used + n) <= (budget - PV_BUDGET_RESERVE)

    def live_cache(self) -> TierCache:
        """站点实时数据缓存(内存热层 + FileCache 冷层；LiveStats 自动取用)。"""
        cache = getattr(self, "_tier_live_obj", None)
        if cache is None:
            cache = self._tier_live_obj = TierCache("live", base=self._cache_base())
        return cache

    def pv_snapshot(self, days: int = 7) -> Dict[str, Any]:
        """PV 账本快照(供 /pv 端点与看板)。站点名尽量补上。"""
        names: Dict[str, str] = {}
        try:
            # 19.17.26：站名映射含已下线站（PV 账本里还有它的历史行，别退化成裸 id）
            for row in self._list_sites_all() or []:
                names[str(row.get("id"))] = str(row.get("name") or row.get("domain") or "")
        except Exception:  # noqa: BLE001
            pass
        snap = self._pv_ledger().snapshot(days=days, name_of=lambda sid: names.get(str(sid), str(sid)))
        # 附上各站预算,方便前端显示「已用/预算」
        budgets = {}
        for day in snap.get("days", []):
            for sid in (day.get("sites") or {}):
                budgets[sid] = self._pv_budget(sid)
        # 把「已配置但今天还没花 PV」的站点也列出来(否则看不出预算是否生效)
        for sid, val in (getattr(self, "_pv_budget_cfg", {}) or {}).items():
            budgets.setdefault(str(sid), int(val))
        snap["budgets"] = budgets
        snap["pv_budget_default"] = int(getattr(self, "_pv_default_budget", 0) or 0)
        # ★ 19.17.49：分区审计 —— 直接回答「采样花了多少 / 业务还剩多少 / 几点会撞线」。
        #   12-13 撞 500 时这三项都只能靠 cProfile 反推，账本本身给不出答案。
        snap["audit"] = self._pv_audit(snap)
        snap["throttle"] = {
            "sample_share": float(PV_SAMPLE_SHARE),
            "site_cap_fallback": int(PV_SITE_DAILY_FALLBACK),
            "sample_kinds": sorted(PV_SAMPLING_KINDS),
            "min_interval_min": float(PV_MIN_SAMPLE_INTERVAL_MIN),
            "reserve": int(PV_BUDGET_RESERVE),
        }
        snap["cache"] = self.cache_status()
        return snap

    def _pv_audit(self, snap: Dict[str, Any]) -> Dict[str, Any]:
        """按站汇总「采样 / 业务 / 余量 / 预计撞线」。只读，逐项隔离。"""
        out: Dict[str, Any] = {}
        today = str(snap.get("today") or "")
        elapsed_h = 1.0
        try:
            midnight = time.mktime(time.strptime(today + " 00:00:00", "%Y-%m-%d %H:%M:%S"))
            elapsed_h = max(0.5, (time.time() - midnight) / 3600.0)
        except (TypeError, ValueError):
            elapsed_h = 1.0
        for day in (snap.get("days") or []):
            for sid, row in (day.get("sites") or {}).items():
                if not isinstance(row, dict):
                    continue
                kinds = row.get("kinds") or {}
                try:
                    sampling = sum(int(kinds.get(k) or 0) for k in PV_SAMPLING_KINDS)
                except (TypeError, ValueError):
                    sampling = 0
                total = int(row.get("total") or 0)
                try:
                    cap = int(self._pv_budget(sid) or 0) or int(PV_SITE_DAILY_FALLBACK)
                except (TypeError, ValueError):
                    cap = int(PV_SITE_DAILY_FALLBACK)
                item: Dict[str, Any] = {
                    "sampling_used": sampling,
                    "sampling_cap": max(1, int(cap * float(PV_SAMPLE_SHARE))),
                    "business_used": max(0, total - sampling),
                    "cap": cap,
                    "headroom": max(0, cap - total),
                }
                if str(day.get("day")) == today and total > 0:
                    rate = total / elapsed_h
                    if rate > 0 and total < cap:
                        item["eta_hit_h"] = round((cap - total) / rate, 1)
                # 只保留今天的分区明细（历史天没有分区意义，省 payload）
                if str(day.get("day")) == today:
                    out[str(sid)] = item
        return out

    def cache_status(self) -> Dict[str, Any]:
        """缓存层健康度:冷层是不是真的可用（FileCache/Redis），还是退化成了纯内存。"""
        out: Dict[str, Any] = {}
        for name in ("cand", "formula", "live", "official"):
            try:
                if name == "cand":
                    tc = self._cache_cands()
                elif name == "formula":
                    tc = self._cache_formula()
                elif name == "live":
                    tc = self.live_cache()
                else:
                    tc = self._cache_official()
                be = getattr(tc, "_backend", None)
                out[name] = {
                    "persistent": be is not None,
                    "backend": type(be).__name__ if be is not None else "memory-only",
                    "hot": len(getattr(tc, "_hot", {}) or {}),
                }
            except Exception as err:  # noqa: BLE001
                out[name] = {"persistent": False, "backend": f"error: {err}", "hot": 0}
        return out

    def _site_pv_blocked(self, site_id: int) -> float:
        """站点是否因「每日访问次数已达上限」被封(返回封到的时间戳,0=未封)。"""
        try:
            if getattr(self, "_live", None) is None:
                return 0.0
            return float(self._live.pv_blocked_until(int(site_id)))
        except Exception:  # noqa: BLE001
            return 0.0

    def _pv_block_reason(self, site_id: int) -> str:
        until = self._site_pv_blocked(site_id)
        if until <= time.time():
            return ""
        return time.strftime("%m-%d %H:%M", time.localtime(until))

    def _pv_calls_load(self) -> List[Dict[str, Any]]:
        raw = cache_get(self, "pv", "calls", PV_CALL_LOG_TTL)
        return [r for r in (raw or []) if isinstance(r, dict)] if isinstance(raw, list) else []

    def pv_call_record(self, *, site_id: Any = "", site_name: Any = "", domain: Any = "",
                       kind: Any = "", purpose: Any = "", url: Any = "", ok: bool = False,
                       status: Any = 0, ms: Any = 0, source: Any = "probe") -> None:
        """记一条**真实站点请求**（19.17.51）。

        与 PvLedger 的区别：账本是「采集出口的配额计数」，这里是「所有 RequestUtils
        调用明细」，两者口径不同，`/pv` 审计看账本、`/pv/report` 看明细。
        """
        try:
            rows = self._pv_calls_load()
            rows.append({
                "ts": time.time(),
                "day": time.strftime("%Y-%m-%d"),
                "site_id": str(site_id or ""),
                "site": str(site_name or domain or ""),
                "domain": str(domain or ""),
                "kind": str(kind or "other"),
                "purpose": str(purpose or "business"),
                "url": str(mask_url_secrets(url) or "")[:300],
                "ok": bool(ok),
                "status": int(status or 0),
                "ms": int(ms or 0),
                "source": str(source or "probe"),
            })
            if len(rows) > PV_CALL_LOG_MAX:
                rows = rows[-PV_CALL_LOG_MAX:]
            cache_set(self, "pv", "calls", rows, PV_CALL_LOG_TTL)
        except Exception:  # noqa: BLE001
            pass

    def pv_ui_visit(self) -> None:
        """★ 19.17.53：记一次「用户真的打开插件」，供 PV 报表判断展示类请求是否白烧。"""
        try:
            cache_set(self, "pv", "ui_visit2", {
                "ts": time.time(), "day": time.strftime("%Y-%m-%d"),
            }, 7 * 86400)
        except Exception:  # noqa: BLE001
            pass

    def pv_call_report(self, *, site_id: Any = "", kind: Any = "", purpose: Any = "",
                       days: int = 1, limit: int = 200) -> Dict[str, Any]:
        """全站点调用报表：按用途/类目/站点/小时汇总，并给最近明细（URL 已脱敏）。"""
        try:
            since = time.time() - max(1, int(days or 1)) * 86400.0
        except (TypeError, ValueError):
            since = time.time() - 86400.0
        sid = str(site_id or "").strip()
        kd = str(kind or "").strip()
        pp = str(purpose or "").strip()
        rows = []
        for r in reversed(self._pv_calls_load()):
            if float(r.get("ts") or 0) < since:
                continue
            # 19.17.54：历史记录里混进了本机自检调用，报表里不再展示。
            _dom = str(r.get("domain") or "")
            if _dom.startswith(("192.168.", "127.", "10.", "172.16.", "172.17.", "172.18.", "172.19.")) or _dom in ("localhost", "::1"):
                continue
            if sid and str(r.get("site_id") or "") != sid:
                continue
            if kd and str(r.get("kind") or "") != kd:
                continue
            if pp and str(r.get("purpose") or "") != pp:
                continue
            rows.append(r)
        by_kind: Dict[str, int] = {}
        by_purpose: Dict[str, int] = {}
        by_site: Dict[str, int] = {}
        by_site_purpose: Dict[str, Dict[str, int]] = {}
        hours = [0] * 24
        failed = 0
        ms_sum = 0
        # 19.17.53：旧记录里的 business 是「没分类」的同义词，读时归一到 automation。
        _legacy = {"business": "automation", "": "automation"}
        for r in rows:
            k = str(r.get("kind") or "other")
            raw_p = str(r.get("purpose") or "")
            p = _legacy.get(raw_p, raw_p)
            site = str(r.get("site") or r.get("domain") or r.get("site_id") or "未知")
            by_kind[k] = by_kind.get(k, 0) + 1
            by_purpose[p] = by_purpose.get(p, 0) + 1
            by_site[site] = by_site.get(site, 0) + 1
            box = by_site_purpose.setdefault(site, {})
            box[p] = box.get(p, 0) + 1
            try:
                hours[int(time.localtime(float(r.get("ts") or 0)).tm_hour)] += 1
            except (ValueError, OverflowError, TypeError):
                pass
            if not r.get("ok"):
                failed += 1
            ms_sum += int(r.get("ms") or 0)
        try:
            lim = max(1, min(int(limit or 200), 1000))
        except (TypeError, ValueError):
            lim = 200
        try:
            ui = cache_get(self, "pv", "ui_visit2", 7 * 86400)
        except Exception:  # noqa: BLE001
            ui = None
        display = int(by_purpose.get("display_prewarm", 0)) + int(by_purpose.get("claim_view", 0))
        return {
            "total": len(rows),
            "failed": failed,
            "avg_ms": round(ms_sum / float(len(rows)), 1) if rows else 0.0,
            "by_kind": dict(sorted(by_kind.items(), key=lambda kv: -kv[1])),
            "by_purpose": dict(sorted(by_purpose.items(), key=lambda kv: -kv[1])),
            "by_site": dict(sorted(by_site.items(), key=lambda kv: -kv[1])),
            "by_site_purpose": by_site_purpose,
            "hours": hours,
            "display_total": display,
            "ui_visit": ui if isinstance(ui, dict) else None,
            "calls": rows[:lim],
            "note": "账本(/pv.audit)只覆盖采集出口；本报表覆盖所有 RequestUtils 调用，两者口径不同",
            "at": time.time(),
        }

    def get_pv_report(self, site_id: Any = None, kind: Any = None, purpose: Any = None,
                      days: Any = None, limit: Any = None) -> Response:
        """GET /pv/report：全站点调用明细报表（只读，7 天滚动）。"""
        try:
            return Response(success=True, data=self.pv_call_report(
                site_id=site_id, kind=kind, purpose=purpose,
                days=int(days or 1), limit=int(limit or 200),
            ))
        except Exception as err:  # noqa: BLE001
            return Response(success=False, message=f"读取 PV 报表失败：{err}")

    def get_pv_ledger(self) -> Response:
        """站点 PV 账本:每站每天耗了多少配额(可按历史查询)。"""
        try:
            return Response(success=True, data=self.pv_snapshot(days=7))
        except Exception as err:  # noqa: BLE001
            return Response(success=False, message=f"读取 PV 账本失败:{err}")

    def set_pv_budget(self, payload: Dict[str, Any]) -> Response:
        """设置站点 PV 日预算:{default: int, sites: {site_id: int}};0=不限。"""
        try:
            if isinstance(payload, dict):
                if "default" in payload:
                    self._pv_default_budget = max(0, int(payload.get("default") or 0))
                sites = payload.get("sites")
                if isinstance(sites, dict):
                    cfg: Dict[str, int] = {}
                    for k, v in sites.items():
                        try:
                            if int(v or 0) > 0:
                                cfg[str(int(k))] = int(v)
                        except (TypeError, ValueError):
                            continue
                    self._pv_budget_cfg = cfg
                slot_callbacks(self, "pv_budget")[1](value=dict(self._pv_budget_cfg))
            return Response(success=True, data={
                "default": self._pv_default_budget,
                "sites": dict(self._pv_budget_cfg),
            })
        except Exception as err:  # noqa: BLE001
            return Response(success=False, message=f"设置 PV 预算失败:{err}")

    def store_stats(self) -> Dict[str, Any]:
        """状态存储概况（热层是否启用 + 冷备份文件），供 /status 与设置面板展示。"""
        hot = getattr(self, "_hot", None)
        out: Dict[str, Any] = {
            "hot": bool(hot is not None and hot.available()),
            "backend": "none",
            "region": "",
            "dirty": {},
            "files": {},
        }
        try:
            if hot is not None:
                st = hot.stats()
                out["backend"] = st.get("backend", "none")
                out["region"] = st.get("region", "")
                out["hot_keys"] = int(st.get("keys") or 0)
                out["hot_groups"] = dict(st.get("groups") or {})
                out["hot_writes"] = int(st.get("hot_writes") or 0)
        except Exception:  # noqa: BLE001
            pass
        try:
            store = getattr(self, "_store", None)
            if store is not None:
                out["dirty"] = store.hot_stats()
                base = self.get_data_path()
                for name in ("seen", "dead", "add_gate", "task_states", "operations", "recommend", "cloud"):
                    f = base / f"{name}.json"
                    out["files"][name] = {
                        "exists": f.exists(),
                        "bytes": f.stat().st_size if f.exists() else 0,
                        "mtime": f.stat().st_mtime if f.exists() else 0,
                    }
                try:
                    from ..persistence import get_gate_store
                    out["gate_keys"] = get_gate_store(base, getattr(self, "_hot", None)).count()
                except Exception as _ge:  # noqa: BLE001
                    out["gate_error"] = repr(_ge)
        except Exception:  # noqa: BLE001
            pass
        return out

    def debug_store(self, action: str = "", confirm: int = 0) -> Response:
        """诊断/维护状态存储。

        action:
          · 空        → 热层 + 冷备份健康度
          · flush     → 把内存快照写进热层 + JSON 冷备份（**写**：需 ``confirm=1``）
          · drop-hot  → **只清我们自己的热层键**（用于验证「热层丢 → 从 JSON 回灌」；**写**：需 ``confirm=1``）
        """
        from .debug import _dbg_guard_write  # noqa: WPS433

        action = str(action or "").strip().lower()
        if action in ("flush", "drop-hot", "drop", "clear-hot"):
            _g = _dbg_guard_write(f"debug_store({action})", confirm)
            if _g is not None:
                return _g
        store = getattr(self, "_store", None)
        hot = getattr(self, "_hot", None)
        if action == "flush":
            counts = store.flush_to_disk_and_hot() if store is not None else {}
            return Response(success=True, message="已落盘", data={"stores": counts, "store": self.store_stats()})
        if action in ("selftest", "test"):
            data = hot.selftest() if hot is not None else {"ok": False, "error": "no hot layer"}
            return Response(success=bool(data.get("ok")), message="热层自检", data=data)
        if action in ("drop-hot", "drop", "clear-hot"):
            if hot is None or not hot.available():
                return Response(success=False, message="热层未启用（MP 未配 Redis），状态本来就只在 JSON", data=self.store_stats())
            out = hot.drop_all_own_keys()
            return Response(success=bool(out.get("success")), message=f"已清热层键 {out.get('deleted', 0)} 个（JSON 仍在）", data=self.store_stats())
        return Response(success=True, message="OK", data=self.store_stats())

    def get_operations(self, task_id: str, kind: str = "", limit: int = 50) -> Response:
        """获取任务操作记录。

        ``kind``：按类型筛选（逗号分隔多类型，如 ``deletion,selection``；空 = 全部）。
        ``limit``：返回条数上限（默认 50）。

        ★ 筛选在**本层**做，不依赖 store 侧方法签名：`MagicFlowStore` 是进程级单例
        （跨热重载存活，见 persistence.py），热重载后 store 里的 `journal` 仍是**旧类**，
        给 `list_recent()` 新加的关键字参数在旧实例上会 TypeError。
        """
        if not self._store:
            return Response(success=True, data={"operations": [], "total": 0})
        try:
            cap = max(1, min(int(limit or 50), 500))
        except (TypeError, ValueError):
            cap = 50
        # ★ 先取足够大的窗口再筛再截断：若先按 cap 截断，类型筛选会取不到（旧的记录被截掉了）
        _win = max(cap, 500) if kind else cap
        records = _filter_kind(
            self._store.journal.list_by_task(task_id, limit=_win), kind)[:cap]
        operations = [r.to_dict() for r in records]
        return Response(success=True, data={"operations": operations, "total": len(operations),
                                            "kind": kind or "", "scope": "task"})

    def get_all_operations(self, kind: str = "", limit: int = 100) -> Response:
        """获取全部任务的操作记录（主页「操作记录」全局视图：跨任务 / 跨站点汇总）。

        ``kind``：按类型筛选（逗号分隔多类型；空 = 全部）；``limit``：条数上限（默认 100）。
        """
        if not self._store:
            return Response(success=True, data={"operations": [], "total": 0})
        try:
            cap = max(1, min(int(limit or 100), 1000))
        except (TypeError, ValueError):
            cap = 100
        _win = max(cap, 2000) if kind else cap
        records = _filter_kind(self._store.journal.list_recent(limit=_win), kind)[:cap]
        operations = [r.to_dict() for r in records]
        return Response(success=True, data={"operations": operations, "total": len(operations),
                                            "kind": kind or "", "scope": "all"})
