"""PT 站点保号状态：基于 CineCircuit 已保存的 PT 站点快照计算等级与保号状态。"""

from __future__ import annotations

import time
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .manifest import manifest
from .rules import (
    RequirementResult,
    RuleRepository,
    SiteLevelResult,
    evaluate_requirement,
    parse_size,
)

NAMESPACE = "ptdepilermp"
LOCAL_TZ = ZoneInfo("Asia/Shanghai")

_SIZE_UNITS = ("B", "KB", "MB", "GB", "TB", "PB", "EB")


def _str_filesize(size: Any) -> str:
    """等价于 MoviePilot StringUtils.str_filesize（1024 进制，保留两位小数）。"""
    try:
        value = float(size)
    except (TypeError, ValueError):
        return "0 B"
    if value < 0:
        value = 0.0
    for unit in _SIZE_UNITS[:-1]:
        if value < 1024:
            if unit == "B":
                return f"{int(value)} B"
            return f"{value:.2f} {unit}"
        value /= 1024.0
    return f"{value:.2f} {_SIZE_UNITS[-1]}"


def _to_number(value: Any) -> Optional[float]:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return float(value)
    text = str(value).strip().replace(",", "")
    if not text:
        return None
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def _split_lines(value: Any) -> List[str]:
    if isinstance(value, (list, tuple, set)):
        raw = [str(item) for item in value]
    else:
        raw = str(value or "").replace("\r", "\n").replace("，", "\n").split("\n")
    result: List[str] = []
    seen = set()
    for item in raw:
        text = item.strip()
        key = text.casefold()
        if text and key not in seen:
            seen.add(key)
            result.append(text)
    return result


def _resolve_donor_site_names(values: List[str]) -> List[str]:
    """将配置中的站点资源 ID（uid）解析为站点名称，同时兼容直接填写的站点名称。"""
    raw = [str(item).strip() for item in (values or []) if str(item).strip()]
    if not raw:
        return []
    uid_to_name: Dict[str, str] = {}
    try:
        from app.modules.config.service import ConfigService

        rows = ConfigService().get_source_instances(provider="pt", redact=False) or []
        for row in rows:
            uid = str(row.get("uid") or "").strip()
            name = str(row.get("name") or "").strip()
            if uid and name:
                uid_to_name[uid] = name
    except Exception:
        uid_to_name = {}
    result: List[str] = []
    for value in raw:
        name = uid_to_name.get(value) or value
        if name and name not in result:
            result.append(name)
    return result


class PtDepilerPlugin(PluginBase):
    """使用 CineCircuit 站点快照计算 PT 等级与保号状态。"""

    manifest = manifest
    disabled_read_actions = ("page",)
    api_action_timeouts = {"page": 30, "refresh": 60}

    def __init__(self) -> None:
        self._repository = RuleRepository()

    # ------------------------------------------------------------------ 配置
    @staticmethod
    def _settings(config: Dict[str, Any]) -> Dict[str, Any]:
        raw_donors = _split_lines(config.get("donor_sites"))
        return {
            "cron": str(config.get("cron") or "").strip(),
            "donor_sites": _resolve_donor_site_names(raw_donors),
        }

    # ------------------------------------------------------------- 数据来源
    @staticmethod
    def _load_sites() -> List[Dict[str, Any]]:
        """读取 CineCircuit 已启用的 PT 站点及其最新快照。"""
        try:
            from app.modules.config.service import ConfigService

            rows = ConfigService().get_source_instances(provider="pt", redact=False) or []
        except Exception:
            return []
        sites: List[Dict[str, Any]] = []
        for item in rows:
            if not isinstance(item, dict):
                continue
            if item.get("enabled") is False:
                continue
            cfg = dict(item.get("config") or {})
            name = str(item.get("name") or "").strip()
            if not name:
                continue
            sites.append(
                {
                    "name": name,
                    "url": str(cfg.get("base_url") or cfg.get("url") or "").strip(),
                    "config": cfg,
                }
            )
        return sites

    @staticmethod
    def _snapshot_user(config: Dict[str, Any]) -> Dict[str, Any]:
        """把 CineCircuit last_check 快照转换为规则计算所需的用户数据。"""
        last_check = config.get("last_check")
        if not isinstance(last_check, dict):
            last_check = {}
        data = last_check.get("data")
        if not isinstance(data, dict):
            data = {}
        updated_day = None
        updated_time = None
        checked_at = _to_number(last_check.get("checked_at"))
        if checked_at and checked_at > 0:
            if checked_at > 1e12:
                checked_at = checked_at / 1000.0
            try:
                moment = datetime.fromtimestamp(checked_at, tz=LOCAL_TZ)
                updated_day = moment.strftime("%Y-%m-%d")
                updated_time = moment.strftime("%H:%M:%S")
            except (OverflowError, OSError, ValueError):
                updated_day = None
                updated_time = None
        ok = last_check.get("ok")
        err_msg = ""
        if ok is False:
            err_msg = str(last_check.get("message") or "站点数据刷新失败")
        elif not data:
            err_msg = str(last_check.get("message") or "尚未获取站点数据")
        uploaded = parse_size(data.get("uploaded")) if data.get("uploaded") not in (None, "") else None
        downloaded = parse_size(data.get("downloaded")) if data.get("downloaded") not in (None, "") else None
        ratio = _to_number(data.get("ratio"))
        bonus = _to_number(data.get("bonus"))
        return {
            "user_level": data.get("user_level") or None,
            "join_at": data.get("join_at") or None,
            "upload": uploaded,
            "download": downloaded,
            "ratio": ratio,
            "bonus": bonus,
            "seeding": _to_number(data.get("seeding")),
            "leeching": _to_number(data.get("leeching")),
            "seeding_size": parse_size(data.get("seeding_size"))
            if data.get("seeding_size") not in (None, "")
            else None,
            "updated_day": updated_day,
            "updated_time": updated_time,
            "err_msg": err_msg,
        }

    @staticmethod
    def _safe_site_url(value: Any) -> Optional[str]:
        site_url = str(value or "").strip()
        if not site_url:
            return None
        try:
            parsed = urlparse(site_url)
        except (TypeError, ValueError):
            return None
        if (
            parsed.scheme.lower() not in {"http", "https"}
            or not parsed.netloc
            or parsed.username
            or parsed.password
        ):
            return None
        return site_url

    @staticmethod
    def _snapshot_is_stale(user: Dict[str, Any]) -> bool:
        if not user or user.get("err_msg"):
            return True
        try:
            snapshot_day = datetime.strptime(
                str(user.get("updated_day") or ""), "%Y-%m-%d"
            ).date()
        except (TypeError, ValueError):
            return True
        today = datetime.now(tz=LOCAL_TZ).date()
        return today - snapshot_day > timedelta(days=7)

    # --------------------------------------------------------------- 计算
    def _calculate_rows(self, donor_sites: List[str]) -> List[Dict[str, Any]]:
        self._repository.reload()
        donor_keys = {name.casefold() for name in donor_sites}
        rows: List[Dict[str, Any]] = []
        for site in self._load_sites():
            site_name = str(site.get("name") or "")
            site_key = site_name.strip().casefold()
            user = self._snapshot_user(site.get("config") or {})
            user["is_donor"] = site_key in donor_keys
            rule_id, rule = self._repository.match(site_name)
            result = self._repository.evaluate_site(user, rule_id, rule)
            rows.append(
                {
                    "site_name": site_name,
                    "site_url": self._safe_site_url(site.get("url")),
                    "user": user,
                    "rule": rule,
                    "result": result,
                    "stale": self._snapshot_is_stale(user),
                }
            )
        return rows

    # ----------------------------------------------------------- 格式化
    @staticmethod
    def _size(value: Any) -> str:
        if value is None:
            return "数据不足"
        try:
            parsed = parse_size(value)
            return _str_filesize(parsed) if parsed is not None else "数据不足"
        except (TypeError, ValueError):
            return "数据不足"

    @staticmethod
    def _number(value: Any) -> str:
        if value is None:
            return "数据不足"
        try:
            return f"{float(value):,.2f}"
        except (TypeError, ValueError):
            return "数据不足"

    @staticmethod
    def _duration(value: Any) -> str:
        if not value:
            return "无"
        return (
            str(value)
            .removeprefix("P")
            .replace("Y", "年")
            .replace("M", "月")
            .replace("W", "周")
            .replace("D", "天")
        )

    @staticmethod
    def _membership_weeks(value: Any) -> str:
        if not value:
            return "数据不足"
        try:
            joined = (
                value
                if isinstance(value, datetime)
                else datetime.fromisoformat(str(value).replace("Z", "+00:00"))
            )
            now = datetime.now(tz=LOCAL_TZ)
            if joined.tzinfo is None:
                joined = joined.replace(tzinfo=LOCAL_TZ)
            else:
                joined = joined.astimezone(LOCAL_TZ)
            elapsed_days = (now - joined).days
            return f"{elapsed_days // 7}周" if elapsed_days >= 0 else "数据不足"
        except (TypeError, ValueError, OverflowError):
            return "数据不足"

    @staticmethod
    def _retention_field_met(
        retained_level: Optional[Dict[str, Any]],
        requirement: Optional[RequirementResult],
        keys: Tuple[str, ...],
    ) -> bool:
        if not retained_level or not requirement:
            return False
        configured_keys = [key for key in keys if key in retained_level]
        if not configured_keys:
            return True
        return all(
            key not in requirement.gaps and key not in requirement.unknown
            for key in configured_keys
        )

    @staticmethod
    def _field_label(key: str) -> str:
        return {
            "bonus": "魔力",
            "seedingBonus": "做种积分",
            "ratio": "分享率",
            "seeding": "做种数",
            "seedingSize": "做种量",
            "uploads": "发布数",
            "alternative": "可选条件",
            "interval": "注册时长",
        }.get(key, key)

    def _requirement_size(self, requirement: Dict[str, Any], key: str) -> str:
        return self._size(requirement.get(key)) if key in requirement else "无要求"

    def _extra_requirement_parts(self, level: Dict[str, Any]) -> List[str]:
        parts = []
        for key in ("ratio", "bonus", "seedingBonus", "seeding", "seedingSize", "uploads"):
            if key not in level:
                continue
            value = level[key]
            if key == "seedingSize":
                text = self._size(value)
            elif isinstance(value, list):
                text = "～".join(self._number(item) for item in value)
            else:
                text = self._number(value)
            parts.append(f"{self._field_label(key)} {text}")
        return parts

    def _requirement_text(self, level: Dict[str, Any]) -> str:
        parts = [
            f"上传 {self._requirement_size(level, 'uploaded')}",
            f"下载 {self._requirement_size(level, 'downloaded')}",
            f"注册时长 {self._duration(level.get('interval'))}",
            *self._extra_requirement_parts(level),
        ]
        return "；".join(parts)

    def _gap_text(self, result: SiteLevelResult) -> str:
        requirement = result.next_requirement
        if not result.next_level:
            return "已是最高普通等级"
        if not requirement:
            return "数据不足"
        parts = []
        if "uploaded" in requirement.gaps:
            parts.append(f"上传 {self._size(requirement.gaps['uploaded'])}")
        if "downloaded" in requirement.gaps:
            parts.append(f"下载 {self._size(requirement.gaps['downloaded'])}")
        interval = requirement.gaps.get("interval")
        if isinstance(interval, dict):
            days = max(1, int(interval.get("seconds", 0) / 86400 + 0.999))
            parts.append(f"时间 {days}天")
        other = [
            key
            for key in requirement.gaps
            if key not in {"uploaded", "downloaded", "interval"}
        ]
        if other:
            parts.append("其他条件 " + "、".join(self._field_label(key) for key in other))
        if requirement.unknown:
            parts.append("数据不足：" + "、".join(self._field_label(key) for key in requirement.unknown))
        return "；".join(parts) if parts else "已满足已知条件"

    @staticmethod
    def _retention_level(row: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        result = row["result"]
        if result.retention_type == "donor":
            return {"name": "黄星（特殊保号）"}
        if result.current_group in {"vip", "manager"}:
            return result.current_level or {
                "name": row["user"].get("user_level") or "VIP/管理等级"
            }
        levels = sorted(
            (row["rule"] or {}).get("levels") or [],
            key=lambda item: item.get("id", -1),
        )
        return next(
            (
                level
                for level in levels
                if (level.get("groupType") or "user") == "user" and level.get("isKept")
            ),
            None,
        )

    def _retention_summary(
        self,
        result: SiteLevelResult,
        retained_level: Optional[Dict[str, Any]],
        requirement: Optional[RequirementResult],
    ) -> str:
        if result.retention_type == "donor":
            return "黄星保号，已保号"
        if result.reason:
            return result.reason
        if result.current_group in {"vip", "manager"}:
            return "VIP/管理等级，已保号"
        if not retained_level:
            return "站点无保号等级"
        if result.retained:
            return "已保号"
        if not requirement:
            return "保号条件数据不足"
        proxy = SiteLevelResult(
            result.rule_id,
            result.current_level,
            result.current_group,
            retained_level,
            requirement,
            result.retained,
        )
        return "目标：" + self._gap_text(proxy)

    # --------------------------------------------------------- 序列化
    def _row_payload(self, row: Dict[str, Any]) -> Dict[str, Any]:
        user, result = row["user"], row["result"]
        retained_level = self._retention_level(row)
        retained_requirement = (
            evaluate_requirement(user, retained_level) if retained_level else None
        )
        current_name = (
            (result.current_level or {}).get("name") or user.get("user_level") or "数据不足"
        )
        update_text = " ".join(filter(None, [user.get("updated_day"), user.get("updated_time")])) or "无快照"
        if row["stale"]:
            update_text += "（陈旧/失败）"
        if result.retained is True:
            status_key = "retained"
        elif result.retained is False:
            status_key = "unretained"
        else:
            status_key = "unknown"
        fields = [
            ("上传", self._size(user.get("upload")), ("uploaded", "trueUploaded")),
            ("下载", self._size(user.get("download")), ("downloaded", "trueDownloaded")),
            ("注册时长", self._membership_weeks(user.get("join_at")), ("interval",)),
            ("分享率", self._number(user.get("ratio")), ("ratio", "trueRatio")),
            ("魔力", self._number(user.get("bonus")), ("bonus",)),
        ]
        current_fields = []
        for label, value, keys in fields:
            met: Optional[bool] = None
            if retained_level and retained_requirement:
                met = self._retention_field_met(retained_level, retained_requirement, keys)
            current_fields.append({"label": label, "value": value, "met": met})

        rule = row.get("rule") or {}
        sorted_levels = sorted(rule.get("levels") or [], key=lambda item: item.get("id", -1))
        minimum_retention_level = next(
            (
                level
                for level in sorted_levels
                if (level.get("groupType") or "user") == "user" and level.get("isKept")
            ),
            None,
        )
        minimum_retention_id = (minimum_retention_level or {}).get("id")
        current_id = (result.current_level or {}).get("id")
        levels = []
        for level in sorted_levels:
            if result.current_group == "user":
                reached = (
                    (level.get("groupType") or "user") == "user"
                    and current_id is not None
                    and level.get("id", -1) <= current_id
                )
            else:
                reached = current_id is not None and level.get("id") == current_id
            is_retention = (
                minimum_retention_id is not None and level.get("id") == minimum_retention_id
            )
            level_name = str(level.get("name") or "未命名等级")
            if is_retention:
                level_name += "（保号等级）"
            levels.append(
                {
                    "id": level.get("id"),
                    "name": level_name,
                    "reached": reached,
                    "is_retention": is_retention,
                    "requirement": self._requirement_text(level),
                }
            )
        return {
            "site_name": row["site_name"],
            "site_url": row.get("site_url"),
            "status": status_key,
            "stale": bool(row["stale"]),
            "current_level": current_name,
            "retained_level": (retained_level or {}).get("name") or "未配置",
            "current_data": " / ".join(
                [self._size(user.get("upload")), self._size(user.get("download")), self._number(user.get("ratio"))]
            ),
            "retained_data": " / ".join(
                [
                    self._requirement_size(retained_level or {}, "uploaded"),
                    self._requirement_size(retained_level or {}, "downloaded"),
                    self._number(retained_level.get("ratio"))
                    if retained_level and "ratio" in retained_level
                    else "无要求",
                ]
            ),
            "summary": self._retention_summary(result, retained_level, retained_requirement),
            "update_text": update_text,
            "current_fields": current_fields,
            "levels": levels or [{"name": result.reason or "无可用规则", "reached": False, "is_retention": False, "requirement": ""}],
            "join_at": user.get("join_at") or "",
            "upload": user.get("upload"),
            "ratio": user.get("ratio"),
        }

    def _page_payload(self, config: Dict[str, Any]) -> Dict[str, Any]:
        settings = self._settings(config)
        rows = self._calculate_rows(settings["donor_sites"])
        payload_rows = [self._row_payload(row) for row in rows]
        summary = {
            "all": len(payload_rows),
            "retained": sum(1 for row in payload_rows if row["status"] == "retained" and not row["stale"]),
            "unretained": sum(1 for row in payload_rows if row["status"] == "unretained" and not row["stale"]),
            "unknown": sum(
                1
                for row in payload_rows
                if row["status"] == "unknown" or row["stale"]
            ),
            "stale": sum(1 for row in payload_rows if row["stale"]),
        }
        return {
            "rows": payload_rows,
            "summary": summary,
            "generated_at": datetime.now(tz=LOCAL_TZ).strftime("%Y-%m-%d %H:%M:%S"),
            "rule_count": len(self._repository.sites),
            "rule_errors": self._repository.load_errors,
        }

    # --------------------------------------------------------------- 运行
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        trigger = str(getattr(context, "trigger", "manual") or "manual")
        settings = self._settings(dict(context.config or {}))
        if trigger == "scheduled" and not settings["cron"]:
            return {"status": "skipped", "reason": "no_cron"}
        payload = self._page_payload(dict(context.config or {}))
        try:
            context.state.scoped(NAMESPACE).set(
                "last_snapshot",
                {
                    "calculated_at": payload["generated_at"],
                    "summary": payload["summary"],
                    "site_count": len(payload["rows"]),
                },
            )
        except Exception:  # noqa: BLE001
            pass
        context.logger.info(
            "PT 站点保号状态：保号数据刷新完成，刷新时间=%s，触发源=%s，站点数=%s",
            payload["generated_at"],
            trigger,
            len(payload["rows"]),
        )
        return {
            "status": "completed",
            "summary": payload["summary"],
            "site_count": len(payload["rows"]),
            "trigger": trigger,
        }

    # --------------------------------------------------------------- API
    async def handle_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> Dict[str, Any]:
        action = str(request.action or "").strip().lower()
        config = dict(context.config or {})
        if action == "page":
            return {"success": True, "message": "", "data": self._page_payload(config)}
        if action == "refresh":
            payload = self._page_payload(config)
            return {"success": True, "message": "已重新计算", "data": payload}
        raise KeyError(f"未知操作：{action}")
