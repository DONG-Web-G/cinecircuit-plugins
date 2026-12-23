"""CineCircuit 订阅提醒（移植自 thsrite/MoviePilot-Plugins subscribereminder v2.0.0）。

每个 Cron 周期读取订阅，查询当天播出的剧集与当天上映的电影，
按每 8 条一批调用 CineCircuit 系统通知推送提醒。
"""

from __future__ import annotations

import inspect
import re
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .manifest import manifest


def _consume_run_once(context: PluginContext) -> bool:
    """检查并复位一次性「立即运行一次」开关；宿主不支持时返回 False。"""
    try:
        sdk = getattr(context, "sdk", None)
        gateway = sdk.require("configuration") if sdk is not None else None
        if gateway is not None and hasattr(gateway, "consume_switch"):
            return bool(gateway.consume_switch("run_once"))
    except Exception:  # noqa: BLE001
        pass
    return False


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
    if not _normalize_config(context.config).get("enabled", False):
        errors.append("请先在插件配置中开启「启用插件」")
    return errors

NAMESPACE = "subscribereminder"
PLUGIN_VERSION = str(getattr(manifest, "version", "1.0.0") or "1.0.0")
LAST_RUN_KEY = "last_run"
SUBTYPE_VALUES = {"movie", "tv"}
# 与 MoviePilot MessageType 枚举一致，顺序也保持相同。
MSG_TYPES = (
    "Download",
    "Organize",
    "Subscribe",
    "SiteMessage",
    "MediaServer",
    "Manual",
    "Plugin",
    "Agent",
    "Other",
)

DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": False,
    "run_once": False,
    "onlyonce": False,
    "cron": "0 9 * * *",
    "time": 9,
    "subtype": ["movie", "tv"],
    "msgtype": "Plugin",
    "notification_enabled": True,
}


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


def _normalize_subtype(raw: Any) -> List[str]:
    if raw is None:
        return ["movie", "tv"]
    if isinstance(raw, str):
        values = [item.strip().casefold() for item in raw.replace("，", ",").split(",")]
    elif isinstance(raw, (list, tuple, set)):
        values = [str(item).strip().casefold() for item in raw]
    else:
        return ["movie", "tv"]
    result: List[str] = []
    for value in values:
        if value in SUBTYPE_VALUES and value not in result:
            result.append(value)
    return result


def _normalize_config(raw: Any) -> Dict[str, Any]:
    cfg = dict(DEFAULT_CONFIG)
    if not isinstance(raw, dict):
        return cfg
    cfg["enabled"] = _to_bool(raw.get("enabled"), False)
    cfg["run_once"] = _to_bool(raw.get("run_once"), False)
    cfg["onlyonce"] = _to_bool(raw.get("onlyonce"), False)
    cfg["cron"] = str(raw.get("cron") or DEFAULT_CONFIG["cron"]).strip() or DEFAULT_CONFIG["cron"]
    time_raw = raw.get("time", 9)
    try:
        hour = int(str(time_raw).strip())
    except (TypeError, ValueError):
        hour = 9
    cfg["time"] = hour if 0 <= hour <= 23 else 9
    cfg["subtype"] = _normalize_subtype(raw.get("subtype"))
    msgtype = str(raw.get("msgtype") or "Plugin").strip()
    cfg["msgtype"] = msgtype if msgtype in MSG_TYPES else "Plugin"
    cfg["notification_enabled"] = _to_bool(raw.get("notification_enabled"), True)
    return cfg


def _config_service() -> Any:
    from app.modules.config.service import ConfigService

    return ConfigService()


async def _load_subscriptions(context: Optional[PluginContext] = None) -> List[Dict[str, Any]]:
    """读取全部订阅（优先通过插件 SDK subscription_catalog，回退 ConfigService），失败时返回空列表。"""
    catalog = None
    if context is not None:
        sdk = getattr(context, "sdk", None)
        if sdk is not None and hasattr(sdk, "optional"):
            try:
                catalog = sdk.optional("subscription_catalog")
            except Exception:  # noqa: BLE001
                catalog = None
        if catalog is None:
            catalog = getattr(context, "subscription_catalog", None)
    if catalog is not None:
        for method_name in ("list", "list_subscriptions", "get_subscriptions", "all"):
            getter = getattr(catalog, method_name, None)
            if not callable(getter):
                continue
            try:
                result = getter()
                if inspect.isawaitable(result):
                    result = await result
            except Exception:  # noqa: BLE001
                continue
            items = result.get("items") if isinstance(result, dict) else result
            if isinstance(items, list):
                return [item for item in items if isinstance(item, dict)]
    try:
        service = _config_service()
    except Exception:  # noqa: BLE001
        return []
    for getter in (
        lambda: service.get_subscriptions(),
        lambda: service.get_subscriptions(None),
        lambda: service._subscriptions(None),
    ):
        try:
            result = getter()
        except Exception:  # noqa: BLE001
            continue
        if isinstance(result, list):
            return [item for item in result if isinstance(item, dict)]
    return []


def _sub_field(item: Dict[str, Any], *keys: Any) -> Any:
    for key in keys:
        value = item.get(key)
        if value not in (None, ""):
            return value
    return None


def _display_name(item: Dict[str, Any]) -> str:
    title = str(_sub_field(item, "title", "name", "identity_title_key") or "").strip()
    year = _sub_field(item, "year", "identity_year")
    if year:
        return f"{title} ({year})"
    return title

def _cron_match(expr: str, dt: datetime) -> bool:
    """判断 dt（本地时间）是否命中 5 段 Cron 表达式。"""
    parts = str(expr or "").strip().split()
    if len(parts) != 5:
        return False

    def in_field(field: str, value: int, lo: int, hi: int) -> bool:
        for item in field.split(","):
            item = item.strip()
            if not item:
                continue
            step = 1
            if "/" in item:
                item, step_s = item.split("/", 1)
                try:
                    step = int(step_s)
                except ValueError:
                    return False
                if step <= 0:
                    return False
            if item == "*":
                start, end = lo, hi
            elif "-" in item:
                a, b = item.split("-", 1)
                try:
                    start, end = int(a), int(b)
                except ValueError:
                    return False
            else:
                try:
                    start = int(item)
                except ValueError:
                    return False
                end = start if item else hi
            if start <= value <= end and (value - start) % step == 0:
                return True
        return False

    try:
        return (
            in_field(parts[0], dt.minute, 0, 59)
            and in_field(parts[1], dt.hour, 0, 23)
            and in_field(parts[2], dt.day, 1, 31)
            and in_field(parts[3], dt.month, 1, 12)
            and in_field(parts[4], (dt.weekday() + 1) % 7, 0, 6)
        )
    except Exception:  # noqa: BLE001
        return False


def _next_cron_time(expr: str, now: Optional[datetime] = None) -> Optional[datetime]:
    """计算下一次命中 Cron 的时间（分钟级搜索，最多向前找 366 天）。"""
    current = (now or datetime.now()).replace(second=0, microsecond=0) + timedelta(minutes=1)
    if len(str(expr or "").strip().split()) != 5:
        return None
    for _ in range(60 * 24 * 366):
        if _cron_match(expr, current):
            return current
        current += timedelta(minutes=1)
    return None


def _subscription_brief(item: Dict[str, Any]) -> Dict[str, Any]:
    """订阅摘要（给统计页展示）。"""
    media_type = str(_sub_field(item, "media_type", "type") or "").strip().lower()
    season = _sub_field(item, "season")
    try:
        season_num = _parse_season(season)
    except Exception:  # noqa: BLE001
        season_num = None
    year = _sub_field(item, "year", "identity_year")
    return {
        "title": str(_sub_field(item, "title", "name", "identity_title_key") or "").strip(),
        "name": _display_name(item),
        "year": str(year) if year else "",
        "media_type": media_type,
        "season": season_num,
        "enabled": _to_bool(item.get("enabled", True), True) is not False,
    }




_DATE_PART_RE = re.compile(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})")


def _date_part(value: Any) -> str:
    text = str(value or "").strip()
    if not text:
        return ""
    match = _DATE_PART_RE.match(text)
    if match:
        year, month, day = match.groups()
        return f"{int(year):04d}-{int(month):02d}-{int(day):02d}"
    return text.split("T", 1)[0].split(" ", 1)[0]


def _parse_season(value: Any) -> Optional[int]:
    """把订阅季数字段解析为整数。

    CineCircuit 的订阅 season 既可能是整数 1、字符串 "1"，也可能是带前缀的
    "S01"/"S1"/"Season 1" 等格式；旧实现直接 int() 会把带前缀的值判为失败并
    静默跳过整条订阅（当天有更新也不会提醒）。这里统一兼容常见写法。
    """
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if value >= 0 else None
    text = str(value).strip()
    if not text:
        return None
    if text.isdigit():
        number = int(text)
        return number if number >= 0 else None
    match = re.search(r"(?:season\s*)?s?(\d+)", text, re.IGNORECASE)
    if match:
        number = int(match.group(1))
        return number if number >= 0 else None
    return None


def _extract_episodes(detail: Any, season: int) -> List[Dict[str, Any]]:
    if not isinstance(detail, dict):
        return []
    seasons = detail.get("seasons")
    if isinstance(seasons, list):
        for item in seasons:
            if not isinstance(item, dict):
                continue
            raw_number = item.get("season_number")
            if raw_number is None:
                raw_number = item.get("season")
            if _parse_season(raw_number) != season:
                continue
            episodes = item.get("episodes")
            if isinstance(episodes, list) and episodes:
                return [ep for ep in episodes if isinstance(ep, dict)]
    episodes = detail.get("episodes")
    if isinstance(episodes, list):
        matched = []
        for ep in episodes:
            if not isinstance(ep, dict):
                continue
            sn = ep.get("season_number")
            if sn is None or _parse_season(sn) == season:
                matched.append(ep)
        if matched:
            return matched
    return []


class SubscribeReminderPlugin(PluginBase):
    manifest = manifest
    disabled_read_actions = ("status",)
    api_action_timeouts = {"status": 10}

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    # ------------------------------------------------------------ helpers
    @staticmethod
    def _state(context: PluginContext) -> Any:
        return context.state.scoped(NAMESPACE)

    async def _tv_reminder(
        self, context: PluginContext, item: Dict[str, Any], today: str
    ) -> Optional[Dict[str, Any]]:
        season_raw = _sub_field(item, "season")
        season = _parse_season(season_raw)
        if season is None:
            context.logger.warning(
                f"订阅 {_sub_field(item, 'title', 'name') or '未知'} 的季数 {season_raw!r} 无法解析，跳过电视剧提醒"
            )
            return None
        source_key = str(_sub_field(item, "source_key", "identity_source_key") or "").strip()
        source_id = str(_sub_field(item, "source_id", "identity_source_id") or "").strip()
        title = str(_sub_field(item, "title", "name", "identity_title_key") or "").strip()
        if not source_key or not (source_id or title):
            context.logger.warning(f"订阅 {title or source_id} 缺少有效媒体身份，跳过电视剧提醒")
            return None
        year = _sub_field(item, "year", "identity_year")
        payload: Dict[str, Any] = {
            "source_id": source_id,
            "title": title,
            "media_type": "tv",
            "include_seasons": True,
        }
        if year:
            payload["year"] = str(year)
        detail = await context.media.detail(source_key, payload)
        episodes = _extract_episodes(detail, season)
        number_set = set()
        for ep in episodes:
            if _date_part(ep.get("air_date")) != today:
                continue
            raw_num = ep.get("episode_number")
            if raw_num is None or isinstance(raw_num, bool):
                continue
            try:
                num = int(str(raw_num).strip())
            except (TypeError, ValueError):
                continue
            if num >= 0:
                number_set.add(num)
        numbers = sorted(number_set)
        if not numbers:
            return None
        episode_text = (
            f"E{numbers[0]:02d}-E{numbers[-1]:02d}"
            if len(numbers) > 1
            else f"E{numbers[0]:02d}"
        )
        image = _sub_field(item, "backdrop", "poster") or ""
        return {
            "name": _display_name(item),
            "season": f"S{season:02d}",
            "episode": episode_text,
            "image": image,
        }

    async def _movie_reminder(
        self, context: PluginContext, item: Dict[str, Any], today: str
    ) -> Optional[Dict[str, Any]]:
        source_key = str(_sub_field(item, "source_key", "identity_source_key") or "").strip()
        source_id = str(_sub_field(item, "source_id", "identity_source_id") or "").strip()
        title = str(_sub_field(item, "title", "name", "identity_title_key") or "").strip()
        if not source_key or not (source_id or title):
            context.logger.warning(f"订阅 {title or source_id} 缺少有效媒体身份，跳过电影提醒")
            return None
        year = _sub_field(item, "year", "identity_year")
        payload: Dict[str, Any] = {
            "source_id": source_id,
            "title": title,
            "media_type": "movie",
        }
        if year:
            payload["year"] = str(year)
        detail = await context.media.detail(source_key, payload)
        if not isinstance(detail, dict):
            return None
        release = _date_part(
            detail.get("release_date") or detail.get("air_date") or detail.get("premiere_date")
        )
        if release != today:
            return None
        image = _sub_field(item, "backdrop", "poster") or ""
        return {"name": _display_name(item), "image": image}

    async def _send_batches(
        self,
        context: PluginContext,
        items: List[Dict[str, Any]],
        title: str,
        prefix: str,
        include_episodes: bool = False,
    ) -> Dict[str, Any]:
        sent = 0
        skipped = 0
        last_error = ""
        for offset in range(0, len(items), 8):
            batch = items[offset : offset + 8]
            if include_episodes:
                text = "".join(
                    f"{prefix}{item['name']} {item['season']}{item['episode']}\n"
                    for item in batch
                )
            else:
                text = "".join(f"{prefix}{item['name']}\n" for item in batch)
            try:
                gateway = getattr(context, "notifications", None)
                if gateway is not None and hasattr(gateway, "enabled"):
                    try:
                        gateway.enabled = True
                    except (AttributeError, TypeError):
                        pass
                result = await context.notifications.send(title, text)
                if isinstance(result, dict) and result.get("skipped"):
                    skipped += 1
                    last_error = str(result.get("reason") or "skipped")
                else:
                    sent += 1
                context.logger.info(f"推送{title}：{text}")
            except Exception as error:  # noqa: BLE001
                last_error = str(error)
                context.logger.error(f"推送{title}失败：{error}")
        return {"sent": sent, "skipped": skipped, "error": last_error}

    # ------------------------------------------------------------ run
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        cfg = _normalize_config(dict(context.config or {}))
        trigger = str(getattr(context, "trigger", "manual") or "manual").strip().lower()
        now = datetime.now()
        run_once = _consume_run_once(context)
        if trigger == "scheduled" and not cfg["enabled"] and not run_once:
            # 未启用时定时唤醒返回 idle，宿主不会写入运行记录
            return {"status": "idle", "reason": "disabled"}
        if trigger == "scheduled" and not run_once and not str(cfg.get("cron") or "").strip():
            return {"status": "idle", "reason": "no_schedule"}
        today = now.date().isoformat()
        selected = set(cfg["subtype"])
        if not selected:
            if trigger == "scheduled":
                return {"status": "idle", "reason": "empty_subtype"}
            return {"status": "skipped", "reason": "empty_subtype"}

        subscriptions = await _load_subscriptions(context)
        tv_items: List[Dict[str, Any]] = []
        movie_items: List[Dict[str, Any]] = []
        failures = 0
        for item in subscriptions:
            if _to_bool(item.get("enabled", True), True) is False:
                continue
            media_type = str(_sub_field(item, "media_type", "type") or "").strip().lower()
            try:
                if media_type == "tv" and "tv" in selected:
                    result = await self._tv_reminder(context, item, today)
                    if result:
                        tv_items.append(result)
                elif media_type == "movie" and "movie" in selected:
                    result = await self._movie_reminder(context, item, today)
                    if result:
                        movie_items.append(result)
            except Exception as error:  # noqa: BLE001
                failures += 1
                context.logger.error(
                    f"订阅 {_sub_field(item, 'title', 'name') or '未知'} 更新查询失败：{error}"
                )

        summary: Dict[str, Any] = {
            "today": today,
            "subscriptions": len(subscriptions),
            "tv_count": len(tv_items),
            "movie_count": len(movie_items),
            "failures": failures,
            "tv_items": [f"{it['name']} {it['season']}{it['episode']}" for it in tv_items[:50]],
            "movie_items": [it["name"] for it in movie_items[:50]],
            "sent": 0,
            "skipped": 0,
            "error": "",
        }
        # 「通知发送」开关关闭时只统计、不推送（与配置页描述一致）
        if not cfg["notification_enabled"]:
            summary["notify_disabled"] = True
            context.logger.info("订阅提醒：已关闭“通知发送”，本次仅统计不推送")
        else:
            if tv_items:
                res = await self._send_batches(
                    context, tv_items, "电视剧更新", "📺︎", include_episodes=True
                )
                summary["sent"] += res["sent"]
                summary["skipped"] += res["skipped"]
                summary["error"] = summary["error"] or res["error"]
            if movie_items:
                res = await self._send_batches(context, movie_items, "电影更新", "📽︎")
                summary["sent"] += res["sent"]
                summary["skipped"] += res["skipped"]
                summary["error"] = summary["error"] or res["error"]

        if not tv_items and not movie_items:
            context.logger.info(f"订阅提醒：{today} 没有当天更新的订阅内容")
        elif cfg["notification_enabled"] and summary["skipped"] and not summary["sent"]:
            context.logger.warning(
                f"订阅提醒：通知未发送（{summary['error']}），请开启插件“通知发送”并配置系统通知渠道"
            )
        record = {
            "time": now.strftime("%Y-%m-%d %H:%M:%S"),
            "trigger": trigger,
            **{k: summary[k] for k in ("today", "subscriptions", "tv_count", "movie_count", "failures", "sent", "skipped", "error")},
            "tv_items": list(summary.get("tv_items") or [])[:50],
            "movie_items": list(summary.get("movie_items") or [])[:50],
        }
        try:
            self._state(context).set(LAST_RUN_KEY, record)
        except Exception:  # noqa: BLE001
            pass
        return {"status": "completed", **summary}

    # ------------------------------------------------------------ API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        if action == "status" and method == "GET":
            cfg = _normalize_config(dict(context.config or {}))
            last_run = None
            try:
                last_run = self._state(context).get(LAST_RUN_KEY)
            except Exception:  # noqa: BLE001
                last_run = None
            try:
                subscriptions = await _load_subscriptions(context)
            except Exception:  # noqa: BLE001
                subscriptions = []
            now = datetime.now()
            next_at = _next_cron_time(cfg.get("cron"), now) if cfg.get("enabled") else None
            last_runs: List[Dict[str, Any]] = []
            try:
                organizer = getattr(context, "organizer", None)
                history = None
                if organizer is not None and hasattr(organizer, "history"):
                    try:
                        history = organizer.history()
                        if inspect.isawaitable(history):
                            history = await history
                    except Exception:  # noqa: BLE001
                        history = None
                if history is None:
                    runs = getattr(context, "runs", None)
                    if runs is not None and hasattr(runs, "list"):
                        try:
                            history = runs.list(plugin_id=NAMESPACE, limit=20)
                            if inspect.isawaitable(history):
                                history = await history
                        except Exception:  # noqa: BLE001
                            history = None
                if isinstance(history, dict):
                    history = history.get("items") or []
                for entry in (history or []):
                    if not isinstance(entry, dict):
                        continue
                    pid = str(entry.get("plugin_id") or "")
                    if pid and pid != NAMESPACE:
                        continue
                    result = entry.get("result") if isinstance(entry.get("result"), dict) else {}
                    if str(result.get("status") or entry.get("status") or "") not in ("completed", "failed"):
                        continue
                    last_runs.append({
                        "time": str(result.get("finished_at") or entry.get("finished_at") or entry.get("started_at") or "").replace("T", " ")[:19],
                        "trigger": str(entry.get("trigger") or ""),
                        "status": str(entry.get("status") or ""),
                        "today": str(result.get("today") or ""),
                        "tv_count": int(result.get("tv_count") or 0),
                        "movie_count": int(result.get("movie_count") or 0),
                        "tv_items": list(result.get("tv_items") or [])[:50],
                        "movie_items": list(result.get("movie_items") or [])[:50],
                        "sent": int(result.get("sent") or 0),
                        "skipped": int(result.get("skipped") or 0),
                        "failures": int(result.get("failures") or 0),
                        "error": str(result.get("error") or ""),
                    })
                    if len(last_runs) >= 20:
                        break
            except Exception:  # noqa: BLE001
                last_runs = []
            last_runs.sort(key=lambda x: str(x.get("time") or ""), reverse=True)
            # 当前一次运行记录可能还没进历史：用 state 里的 last_run 补齐（即使时间相同也补齐缺失明细）
            if isinstance(last_run, dict) and last_run.get("time"):
                stamp = str(last_run.get("time") or "")
                for row in last_runs:
                    if str(row.get("time") or "") == stamp:
                        if not row.get("tv_items") and not row.get("movie_items"):
                            row["tv_items"] = list(last_run.get("tv_items") or [])[:50]
                            row["movie_items"] = list(last_run.get("movie_items") or [])[:50]
                        break
                else:
                    last_runs.insert(0, {
                        "time": stamp,
                        "trigger": str(last_run.get("trigger") or ""),
                        "status": "completed",
                        **{k: last_run.get(k, 0) for k in ("tv_count", "movie_count", "sent", "skipped", "failures")},
                        "today": str(last_run.get("today") or ""),
                        "error": str(last_run.get("error") or ""),
                        "tv_items": list(last_run.get("tv_items") or [])[:50],
                        "movie_items": list(last_run.get("movie_items") or [])[:50],
                    })
            briefs = [_subscription_brief(item) for item in subscriptions]
            return {
                "success": True,
                "message": "",
                "data": {
                    "config": cfg,
                    "last_run": last_run if isinstance(last_run, dict) else None,
                    "today": now.date().isoformat(),
                    "subscription_count": len(briefs),
                    "subscriptions": briefs,
                    "last_runs": last_runs[:20],
                    "next_checkin_at": next_at.strftime("%Y-%m-%d %H:%M:%S") if next_at else "",
                },
            }
        raise KeyError(f"未知操作：{action}")
