"""CineCircuit 站点每日数据统计（移植自 xiangt920/MoviePilot-Plugins sitedailystatistic v4.0）。

每天按 Cron（默认 23:59）读取 CineCircuit 已保存的 PT 站点快照，保存当天站点数据，
生成今日上传/下载占比与站点明细，并按配置口径推送「站点数据统计」系统通知。
"""

from __future__ import annotations

import asyncio
import json
import re
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .manifest import manifest


def _required_field_errors(config: object) -> list[str]:
    values = config if isinstance(config, dict) else {}
    errors: list[str] = []
    for field in manifest.configuration_fields():
        if not field.required:
            continue
        value = values.get(field.key)
        if value is None or (isinstance(value, str) and not value.strip()) or (
            isinstance(value, (list, tuple, set, dict)) and not value
        ):
            if field.input_type in {"resource_select", "resource_multi_select", "select"}:
                errors.append(f"请选择「{field.label or field.key}」")
            else:
                errors.append(f"请填写「{field.label or field.key}」")
    return errors


def _enable_config_errors(context: PluginContext) -> list[str]:
    errors = _required_field_errors(getattr(context, "config", None))
    if not _normalize_config(context.config).get("enabled", True):
        errors.append("请先在插件配置中开启「启用定时统计」")
    return errors

NAMESPACE = "sitedailystatistic"
PLUGIN_VERSION = str(getattr(manifest, "version", "1.0.20"))
DAYS_KEY = "days"
MAX_DAYS = 60
NOTIFY_TYPES = {"", "inc", "all"}
DASHBOARD_TYPES = {"today", "total", "all"}

DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": True,
    "run_once": False,
    "onlyonce": False,
    "cron": "0 */6 * * *",
    "dashboard_type": "today",
    "notify_type": "",
    "notification_enabled": True,
}

SIZE_UNITS = {
    "B": 1.0,
    "K": 1024.0,
    "KB": 1024.0,
    "M": 1024.0**2,
    "MB": 1024.0**2,
    "G": 1024.0**3,
    "GB": 1024.0**3,
    "T": 1024.0**4,
    "TB": 1024.0**4,
    "P": 1024.0**5,
    "PB": 1024.0**5,
    "E": 1024.0**6,
    "EB": 1024.0**6,
}
_SIZE_RE = re.compile(r"^([0-9]*\.?[0-9]+)\s*([A-Za-z]*)$")


def _to_bool(value: Any, default: bool = False) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        text = value.strip().lower()
        if text in {"1", "true", "yes", "on", "y"}:
            return True
        if text in {"0", "false", "no", "off", "n", ""}:
            return False
    return default


def _parse_number(value: Any) -> float:
    if value is None or isinstance(value, bool):
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", "")
    try:
        return float(text)
    except (TypeError, ValueError):
        return 0.0


def _parse_size(value: Any) -> float:
    if value is None or isinstance(value, bool):
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", "")
    if not text:
        return 0.0
    match = _SIZE_RE.match(text)
    if not match:
        return 0.0
    number = float(match.group(1))
    unit = (match.group(2) or "B").upper()
    return number * SIZE_UNITS.get(unit, 1.0)


def _fmt_size(value: Any) -> str:
    try:
        number = float(value or 0)
    except (TypeError, ValueError):
        number = 0.0
    if number < 0:
        number = 0.0
    for unit in ("B", "KB", "MB", "GB", "TB", "PB"):
        if number < 1024.0 or unit == "PB":
            if unit == "B":
                return f"{int(number)} B"
            return f"{number:.2f} {unit}"
        number /= 1024.0
    return f"{number:.2f} PB"


def _gb(value: Any) -> float:
    return round(float(value or 0) / 1024.0 / 1024.0 / 1024.0, 1)


def _gb2(value: Any) -> float:
    return round(float(value or 0) / 1024.0 / 1024.0 / 1024.0, 2)


def _format_bonus(value: Any) -> str:
    try:
        return f"{float(value):,.1f}"
    except (TypeError, ValueError):
        return "0.0"


def _normalize_config(raw: Any) -> Dict[str, Any]:
    cfg = dict(DEFAULT_CONFIG)
    if not isinstance(raw, dict):
        return cfg
    cfg["enabled"] = _to_bool(raw.get("enabled"), True)
    cfg["run_once"] = _to_bool(raw.get("run_once"), False)
    cfg["onlyonce"] = _to_bool(raw.get("onlyonce"), False)
    cfg["cron"] = str(raw.get("cron") or DEFAULT_CONFIG["cron"]).strip() or DEFAULT_CONFIG["cron"]
    dashboard_type = str(raw.get("dashboard_type") or "today").strip().lower()
    cfg["dashboard_type"] = dashboard_type if dashboard_type in DASHBOARD_TYPES else "today"
    notify_type = str(raw.get("notify_type") or "").strip().lower()
    cfg["notify_type"] = notify_type if notify_type in NOTIFY_TYPES else ""
    cfg["notification_enabled"] = _to_bool(raw.get("notification_enabled"), True)
    return cfg


def _config_service() -> Any:
    from app.modules.config.service import ConfigService

    return ConfigService()


def _state(context: PluginContext) -> Any:
    return context.state.scoped(NAMESPACE)


def _state_get(context: PluginContext, key: str, default: Any = None) -> Any:
    try:
        value = _state(context).get(key)
    except Exception:  # noqa: BLE001
        return default
    return default if value is None else value


def _state_set(context: PluginContext, key: str, value: Any) -> None:
    try:
        _state(context).set(key, value)
    except Exception:  # noqa: BLE001
        pass


def _load_days(context: PluginContext) -> List[str]:
    days = _state_get(context, DAYS_KEY, [])
    if not isinstance(days, list):
        return []
    return sorted({str(day) for day in days if isinstance(day, str)})


def _load_day(context: PluginContext, date: str) -> Optional[Dict[str, Any]]:
    doc = _state_get(context, f"day:{date}", None)
    if isinstance(doc, dict) and isinstance(doc.get("sites"), list):
        return doc
    return None


def _latest_day_before(context: PluginContext, date: str) -> Optional[Dict[str, Any]]:
    for day in reversed(_load_days(context)):
        if day < date:
            doc = _load_day(context, day)
            if doc is not None:
                return doc
    return None


def _save_day(context: PluginContext, date: str, sites: List[Dict[str, Any]]) -> None:
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    doc = {"date": date, "saved_at": now, "sites": sites}
    _state_set(context, f"day:{date}", doc)
    days = [d for d in _load_days(context) if d != date]
    days.append(date)
    days.sort()
    for stale in days[:-MAX_DAYS]:
        try:
            _state(context).delete(f"day:{stale}")
        except Exception:  # noqa: BLE001
            pass
    days = days[-MAX_DAYS:]
    _state_set(context, DAYS_KEY, days)


def _safe_int(value: Any) -> int:
    try:
        return int(float(value or 0))
    except (TypeError, ValueError):
        return 0


class SiteDailyStatisticPlugin(PluginBase):
    manifest = manifest
    disabled_read_actions = ("page",)
    # 首次打开（无快照）会自动实时采集一次、手动刷新也会实时采集，给足时间（宿主上限 70s）。
    api_action_timeouts = {"page": 70, "refresh": 70}

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    # ------------------------------------------------------------ data
    @staticmethod
    def _normalize_gateway_item(item: Dict[str, Any], today: str) -> Optional[Dict[str, Any]]:
        """把官方站点网关 statistics/list_statistics 返回的条目转换为站点数据行。"""
        if not isinstance(item, dict):
            return None
        if item.get("enabled") is False:
            return None
        updated_day = today
        stamp = item.get("updated_at") or item.get("checked_at")
        if stamp:
            try:
                updated_day = datetime.fromtimestamp(float(stamp)).date().isoformat()
            except (TypeError, ValueError, OSError, OverflowError):
                updated_day = today
        upload = int(_parse_size(item.get("uploaded")))
        download = int(_parse_size(item.get("downloaded")))
        missing: List[str] = []
        if item.get("user_level") in (None, ""):
            missing.append("user_level")
        if item.get("seeding_count") is None or item.get("seeding_size") is None:
            missing.append("seeding")
        if item.get("bonus") in (None, ""):
            missing.append("bonus")
        return {
            "site_id": str(item.get("site_id") or ""),
            "site_name": str(item.get("site_name") or item.get("site_id") or "未知站点"),
            "domain": "",
            "username": str(item.get("username") or ""),
            "user_level": str(item.get("user_level") or ""),
            "upload": upload,
            "download": download,
            "ratio": _parse_number(item.get("ratio")),
            "bonus": _parse_number(item.get("bonus")),
            "seeding": _safe_int(item.get("seeding_count")),
            "seeding_size": int(_parse_size(item.get("seeding_size"))),
            "updated_day": updated_day,
            "check_ok": bool(upload or download) and str(item.get("status") or "") not in {"unavailable", "pending"},
            "missing_fields": missing,
            "raw": {
                "uploaded": item.get("uploaded"),
                "downloaded": item.get("downloaded"),
                "ratio": item.get("ratio"),
                "bonus": item.get("bonus"),
            },
        }

    @staticmethod
    def _merge_gateway_stats(row: Dict[str, Any], fresh: Dict[str, Any]) -> None:
        """把实时采集到的站点统计合并回已有站点行（保留合法数值 0，只跳过缺失字段）。"""
        fresh_missing = set(fresh.get("missing_fields") or [])
        for key in (
            "site_name", "username", "user_level", "upload", "download", "ratio",
            "bonus", "seeding", "seeding_size", "updated_day", "raw",
        ):
            if key in ("seeding", "seeding_size") and "seeding" in fresh_missing:
                continue
            if key == "bonus" and "bonus" in fresh_missing:
                continue
            if key == "user_level" and "user_level" in fresh_missing:
                continue
            value = fresh.get(key)
            if value not in (None, ""):
                row[key] = value
        if fresh.get("check_ok"):
            row["check_ok"] = True
        row["missing_fields"] = list(fresh.get("missing_fields") or [])

    async def _refresh_gateway_sites(
        self,
        context: PluginContext,
        sites: List[Dict[str, Any]],
        *,
        refresh_all: bool = False,
        timeout: float = 60.0,
    ) -> None:
        """调用官方 statistics(uid, refresh=True) 实时采集站点统计。

        refresh_all=True 时刷新全部站点（“刷新数据”按钮/定时任务）；
        否则只补齐字段缺失的站点（首次安装/快照缺值）。
        """
        sites_api = getattr(context, "sites", None)
        if sites_api is None or not hasattr(sites_api, "statistics"):
            return
        targets = [
            site for site in sites
            if str(site.get("site_id") or "").strip()
            and (refresh_all or site.get("missing_fields"))
        ]
        if not targets:
            return
        today = datetime.now().date().isoformat()
        semaphore = asyncio.Semaphore(4)

        async def refresh_one(site: Dict[str, Any]) -> None:
            uid = str(site.get("site_id")).strip()
            async with semaphore:
                try:
                    stats = await sites_api.statistics(uid, refresh=True)
                except Exception as err:  # noqa: BLE001
                    context.logger.warning(
                        "站点每日数据统计：刷新站点统计失败 %s - %s",
                        site.get("site_name"), err,
                    )
                    return
            if not isinstance(stats, dict):
                return
            fresh = self._normalize_gateway_item(stats, today)
            if fresh is not None:
                self._merge_gateway_stats(site, fresh)

        tasks = [asyncio.create_task(refresh_one(site)) for site in targets]
        done, pending = await asyncio.wait(tasks, timeout=timeout)
        for task in pending:
            task.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)

    async def _collect_gateway_sites(
        self,
        context: PluginContext,
        *,
        refresh: bool = False,
        backfill: bool = False,
        refresh_timeout: float = 60.0,
    ) -> List[Dict[str, Any]]:
        """通过 CC 官方插件网关读取站点统计；refresh/backfill 时实时采集。"""
        sites_api = getattr(context, "sites", None)
        if sites_api is None or not hasattr(sites_api, "list_statistics"):
            return []
        try:
            result = await sites_api.list_statistics()
        except Exception:  # noqa: BLE001
            return []
        items = result.get("items") if isinstance(result, dict) else result
        if not isinstance(items, list):
            return []
        today = datetime.now().date().isoformat()
        sites: List[Dict[str, Any]] = []
        for item in items:
            row = self._normalize_gateway_item(item, today)
            if row is not None:
                sites.append(row)
        if refresh or backfill:
            await self._refresh_gateway_sites(
                context, sites, refresh_all=refresh, timeout=refresh_timeout
            )
        sites.sort(key=lambda item: item.get("upload") or 0, reverse=True)
        return sites

    def _collect_config_sites(self) -> List[Dict[str, Any]]:
        """兼容旧版：直接读取 ConfigService 中保存的 PT 站点快照。"""
        try:
            rows = _config_service().get_source_instances(provider="pt", redact=False)
        except Exception as error:  # noqa: BLE001
            raise RuntimeError(f"读取站点快照失败：{error}") from error
        today = datetime.now().date().isoformat()
        sites: List[Dict[str, Any]] = []
        for row in rows if isinstance(rows, list) else []:
            if not isinstance(row, dict) or row.get("enabled") is False:
                continue
            cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
            last_check = cfg.get("last_check") if isinstance(cfg.get("last_check"), dict) else {}
            data = last_check.get("data") if isinstance(last_check.get("data"), dict) else {}
            # CineCircuit 新版把账号统计写入 last_check.account_statistics.values，
            # 而 last_check.data 仅保留上传/下载/分享率/魔力四项。用户名/等级/做种从这里取。
            account: Dict[str, Any] = {}
            acct = last_check.get("account_statistics")
            if isinstance(acct, dict):
                values = acct.get("values")
                if isinstance(values, dict) and values:
                    account = dict(values)
                else:
                    account = {
                        k: v for k, v in acct.items()
                        if k not in {"values", "field_updated_at", "attempted_at", "attempted_ok"}
                    }

            def _pick(key: str, *aliases: str) -> Any:
                # data 优先（保留原本正常的四项显示），缺失时回退账号统计
                for src in (data, account):
                    for name in (key, *aliases):
                        value = src.get(name)
                        if value not in (None, ""):
                            return value
                return None

            updated_day = today
            checked_at = last_check.get("checked_at")
            if checked_at:
                try:
                    updated_day = datetime.fromtimestamp(float(checked_at)).date().isoformat()
                except (TypeError, ValueError, OSError, OverflowError):
                    updated_day = today
            hostname = ""
            try:
                hostname = urlparse(str(cfg.get("base_url") or "")).hostname or ""
            except ValueError:
                hostname = ""
            sites.append({
                "site_name": str(row.get("name") or row.get("uid") or "未知站点"),
                "domain": hostname,
                "username": str(_pick("username", "user_name") or ""),
                "user_level": str(
                    _pick("user_level", "userLevel", "user_class", "level") or ""
                ),
                "upload": int(_parse_size(_pick("uploaded", "upload"))),
                "download": int(_parse_size(_pick("downloaded", "download"))),
                "ratio": _parse_number(_pick("ratio", "shareRatio")),
                "bonus": _parse_number(_pick("bonus")),
                "seeding": _safe_int(_pick("seeding", "seeding_count", "seedingCount", "seeders")),
                "seeding_size": int(
                    _parse_size(_pick("seeding_size", "seedingSize"))
                ),
                "updated_day": updated_day,
                "check_ok": bool(last_check.get("ok", bool(data))),
                "raw": {
                    "uploaded": data.get("uploaded"),
                    "downloaded": data.get("downloaded"),
                    "ratio": data.get("ratio"),
                    "bonus": data.get("bonus"),
                },
            })
        sites.sort(key=lambda item: item.get("upload") or 0, reverse=True)
        return sites

    async def _collect_sites(
        self,
        context: PluginContext,
        *,
        refresh: bool = False,
        backfill: bool = False,
        refresh_timeout: float = 60.0,
    ) -> List[Dict[str, Any]]:
        """读取站点数据：优先官方网关（可选实时采集），失败时回退本地 ConfigService 解析。"""
        sites = await self._collect_gateway_sites(
            context, refresh=refresh, backfill=backfill, refresh_timeout=refresh_timeout
        )
        if sites:
            return sites
        return self._collect_config_sites()

    @staticmethod
    def _fill_missing(sites: List[Dict[str, Any]], previous: Optional[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """对缺少数据的站点，沿用最近一次快照的数值（对应原版“以昨日数据填充今日”）。"""
        if not previous:
            return sites
        prev_map = {
            str(item.get("site_name")): item
            for item in previous.get("sites", [])
            if isinstance(item, dict)
        }
        filled: List[Dict[str, Any]] = []
        for site in sites:
            prev = prev_map.get(str(site.get("site_name")))
            item = dict(site)
            if prev:
                has_data = bool(item.get("check_ok")) and bool(
                    item.get("upload") or item.get("download")
                )
                if not has_data:
                    for key in ("upload", "download", "ratio", "bonus", "seeding", "seeding_size"):
                        prev_val = prev.get(key)
                        if prev_val not in (None, ""):
                            item[key] = prev_val
                        elif item.get(key) in (None, ""):
                            item[key] = 0
                    if not item.get("username"):
                        item["username"] = prev.get("username") or ""
                    if not item.get("user_level"):
                        item["user_level"] = prev.get("user_level") or ""
                    item["updated_day"] = prev.get("updated_day") or item.get("updated_day")
                    item["filled_from"] = prev.get("updated_day") or ""
                else:
                    missing_fields = set(item.get("missing_fields") or [])
                    for key in ("username", "user_level"):
                        if item.get(key) in (None, ""):
                            item[key] = prev.get(key) or ""
                    for key in ("seeding", "seeding_size"):
                        if "seeding" in missing_fields or item.get(key) in (None, ""):
                            prev_val = prev.get(key)
                            if prev_val not in (None, ""):
                                item[key] = prev_val
                            elif item.get(key) in (None, ""):
                                item[key] = 0
            filled.append(item)
        filled.sort(key=lambda item: item.get("upload") or 0, reverse=True)
        return filled

    @staticmethod
    def _build_notify(today_sites: List[Dict[str, Any]], yesterday_sites: List[Dict[str, Any]], today: str, notify_type: str) -> Tuple[str, str]:
        """按原版口径组装「站点数据统计」通知文本，返回 (title, text)。"""
        y_map = {
            str(site.get("site_name")): site
            for site in yesterday_sites
            if isinstance(site, dict)
        }
        messages: Dict[float, str] = {}
        inc_uploads = 0
        inc_downloads = 0
        for index, site in enumerate(today_sites):
            name = str(site.get("site_name") or "未知站点")
            upload = int(site.get("upload") or 0)
            download = int(site.get("download") or 0)
            updated_date = str(site.get("updated_day") or "")
            if notify_type == "inc":
                prev = y_map.get(name)
                if prev is None:
                    upload = 0
                    download = 0
                else:
                    upload = max(0, upload - int(prev.get("upload") or 0))
                    download = max(0, download - int(prev.get("download") or 0))
            if updated_date and updated_date != today:
                updated_text = f"（{updated_date}）"
            else:
                updated_text = ""
            if upload > 0 or download > 0:
                inc_uploads += upload
                inc_downloads += download
                messages[upload + (index / 1000)] = (
                    f"【{name}】{updated_text}\n"
                    + f"上传量：{_fmt_size(upload)}\n"
                    + f"下载量：{_fmt_size(download)}\n"
                    + "————————————"
                )
        if not inc_uploads and not inc_downloads:
            return "", ""
        sorted_messages = [messages[key] for key in sorted(messages.keys(), reverse=True)]
        sorted_messages.insert(
            0,
            "【汇总】\n"
            f"总上传：{_fmt_size(inc_uploads)}\n"
            f"总下载：{_fmt_size(inc_downloads)}\n"
            "————————————",
        )
        return "站点数据统计", "\n".join(sorted_messages)

    # ------------------------------------------------------------ run
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        cfg = _normalize_config(dict(context.config or {}))
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        run_once = False
        try:
            sdk = getattr(context, "sdk", None)
            configuration = sdk.require("configuration") if sdk is not None else None
            if configuration is not None and hasattr(configuration, "consume_switch"):
                run_once = bool(configuration.consume_switch("run_once"))
        except Exception:  # noqa: BLE001
            run_once = False
        if trigger == "scheduled" and not cfg["enabled"] and not run_once:
            return {"status": "skipped", "reason": "disabled"}

        today = datetime.now().date().isoformat()
        previous = _latest_day_before(context, today)
        try:
            sites = await self._collect_sites(context, refresh=True, refresh_timeout=60.0)
        except Exception as error:  # noqa: BLE001
            context.logger.error(f"站点每日数据统计：{error}")
            return {"status": "failed", "reason": str(error)}
        if not sites:
            context.logger.warning("站点每日数据统计：未读取到已启用的 PT 站点快照")
            return {"status": "skipped", "reason": "no_sites"}
        sites = self._fill_missing(sites, previous)
        _save_day(context, today, sites)

        result: Dict[str, Any] = {
            "status": "completed",
            "today": today,
            "sites": len(sites),
            "upload_total": sum(int(s.get("upload") or 0) for s in sites),
            "download_total": sum(int(s.get("download") or 0) for s in sites),
            "notified": False,
        }
        notify_type = cfg.get("notify_type") or ""
        if not cfg["notification_enabled"]:
            result["notify_disabled"] = True
            context.logger.info("站点每日数据统计：已关闭“通知发送”，本次不推送")
        elif notify_type:
            yesterday_doc = _load_day(context, (datetime.now().date() - timedelta(days=1)).isoformat())
            yesterday_sites = (yesterday_doc or {}).get("sites") or []
            title, text = self._build_notify(sites, yesterday_sites, today, notify_type)
            if title and text:
                try:
                    gateway = getattr(context, "notifications", None)
                    if gateway is not None and hasattr(gateway, "enabled"):
                        gateway.enabled = True
                    res = await context.notifications.send(title, text)
                    if isinstance(res, dict) and res.get("skipped"):
                        result["notified"] = False
                        result["notify_skipped"] = res.get("reason") or "skipped"
                        context.logger.warning(
                            "站点每日数据统计：通知未发送，请开启插件“通知发送”并配置系统通知渠道"
                        )
                    else:
                        result["notified"] = True
                except Exception as error:  # noqa: BLE001
                    context.logger.error(f"站点每日数据统计通知发送失败：{error}")
            else:
                context.logger.info(f"站点每日数据统计：{today} 没有可推送的上传/下载数据")
        return result

    # ------------------------------------------------------------ page data
    async def _build_page(self, context: PluginContext, *, allow_bootstrap: bool = True) -> Dict[str, Any]:
        cfg = _normalize_config(dict(context.config or {}))
        days = _load_days(context)
        latest_date = days[-1] if days else ""
        latest = _load_day(context, latest_date) if latest_date else None
        plugin_enabled = bool(cfg.get("enabled", True)) and bool(
            getattr(context, "plugin_enabled", getattr(context, "enabled", True))
        )
        if latest is None and allow_bootstrap and plugin_enabled:
            # 首次安装/首次打开（还没有任何快照且插件已启用）：实时采集一次并保存今日快照；
            # 禁用状态下不做实时抓取与写入（遵守 disabled_read_actions 无副作用约束）。
            today = datetime.now().date().isoformat()
            previous = _latest_day_before(context, today)
            first_sites: List[Dict[str, Any]] = []
            try:
                first_sites = await self._collect_sites(
                    context, refresh=True, refresh_timeout=50.0
                )
            except Exception as error:  # noqa: BLE001
                context.logger.error(f"站点每日数据统计：首次实时刷新失败：{error}")
            if first_sites:
                first_sites = self._fill_missing(first_sites, previous)
                _save_day(context, today, first_sites)
                days = _load_days(context)
                latest_date = today
                latest = _load_day(context, today)
        sites = (latest or {}).get("sites") or []
        yesterday = _load_day(
            context, (datetime.strptime(latest_date, "%Y-%m-%d").date() - timedelta(days=1)).isoformat()
        ) if latest_date else None
        yesterday_sites = (yesterday or {}).get("sites") or []
        y_map = {str(s.get("site_name")): s for s in yesterday_sites if isinstance(s, dict)}

        total_upload = sum(int(s.get("upload") or 0) for s in sites)
        total_download = sum(int(s.get("download") or 0) for s in sites)
        total_seed = sum(int(s.get("seeding") or 0) for s in sites)
        total_seed_size = sum(int(s.get("seeding_size") or 0) for s in sites)

        upload_items: List[Dict[str, Any]] = []
        download_items: List[Dict[str, Any]] = []
        table_rows: List[Dict[str, Any]] = []
        for site in sites:
            name = str(site.get("site_name") or "")
            prev = y_map.get(name)
            if prev is None:
                inc_upload = 0
                inc_download = 0
            else:
                inc_upload = max(0, int(site.get("upload") or 0) - int(prev.get("upload") or 0))
                inc_download = max(0, int(site.get("download") or 0) - int(prev.get("download") or 0))
            if inc_upload > 0:
                upload_items.append({"name": name, "value_gb": _gb2(inc_upload)})
            if inc_download > 0:
                download_items.append({"name": name, "value_gb": _gb2(inc_download)})
            table_rows.append({
                "site_name": name,
                "domain": site.get("domain") or "",
                "username": site.get("username") or "—",
                "user_level": site.get("user_level") or "—",
                "upload": _fmt_size(site.get("upload")),
                "download": _fmt_size(site.get("download")),
                "ratio": f"{_parse_number(site.get('ratio')):.3f}",
                "bonus": _format_bonus(site.get("bonus") or 0),
                "seeding": _safe_int(site.get("seeding")),
                "seeding_size": _fmt_size(site.get("seeding_size")),
                "updated_day": site.get("updated_day") or "",
            })
        upload_items.sort(key=lambda item: item["value_gb"], reverse=True)
        download_items.sort(key=lambda item: item["value_gb"], reverse=True)
        return {
            "config": cfg,
            "today": latest_date,
            "saved_at": (latest or {}).get("saved_at") or "",
            "has_data": bool(sites),
            "days": len(days),
            "total": {
                "upload": _fmt_size(total_upload),
                "download": _fmt_size(total_download),
                "seeding": f"{total_seed:,}",
                "seeding_size": _fmt_size(total_seed_size),
                "upload_bytes": total_upload,
                "download_bytes": total_download,
            },
            "today_upload": {
                "total_gb": round(sum(i["value_gb"] for i in upload_items), 2),
                "items": upload_items,
            },
            "today_download": {
                "total_gb": round(sum(i["value_gb"] for i in download_items), 2),
                "items": download_items,
            },
            "sites": table_rows,
        }

    # ------------------------------------------------------------ API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(request.action or "").strip().strip("/").lower()
        method = str(getattr(request, "method", "GET") or "GET").strip().upper()
        if action == "page" and method == "GET":
            return {"success": True, "message": "", "data": await self._build_page(context)}
        if action == "refresh" and method == "POST":
            today = datetime.now().date().isoformat()
            previous = _latest_day_before(context, today)
            try:
                # 点击“刷新数据”强制对全部站点实时采集账号统计，适用于任意用户的任意站点
                sites = await self._collect_sites(
                    context, refresh=True, refresh_timeout=60.0
                )
            except Exception as error:  # noqa: BLE001
                return {"success": False, "message": str(error)}
            if not sites:
                return {"success": False, "message": "未读取到已启用的 PT 站点快照，请先在站点管理中检查站点配置"}
            sites = self._fill_missing(sites, previous)
            _save_day(context, today, sites)
            data = await self._build_page(context, allow_bootstrap=False)
            return {"success": True, "message": f"已实时刷新 {len(sites)} 个站点数据", "data": data}
        raise KeyError(f"未知操作：{action}")
