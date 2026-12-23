"""PT 站点保号状态：基于 CineCircuit 已保存的 PT 站点快照计算等级与保号状态。"""

from __future__ import annotations

import asyncio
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
    return _required_field_errors(context.config)
from .rules import (
    RequirementResult,
    RuleRepository,
    SiteLevelResult,
    _parse_datetime,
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
    api_action_timeouts = {"page": 70, "refresh": 70}

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    def __init__(self) -> None:
        self._repository = RuleRepository()

    # ------------------------------------------------------------------ 配置
    @staticmethod
    def _settings(config: Dict[str, Any]) -> Dict[str, Any]:
        raw_donors = _split_lines(config.get("donor_sites"))
        return {
            "cron": str(config.get("cron") or "").strip(),
            "donor_sites": raw_donors,
        }

    # ------------------------------------------------------------- 数据来源
    @staticmethod
    def _gateway_site(config: Dict[str, Any], item: Dict[str, Any], url: str) -> Dict[str, Any]:
        """将官方站点网关返回的归一化统计转换为站点 config 快照。"""
        values: Dict[str, Any] = {}
        for src_key, dst_key in (
            ("username", "username"),
            ("user_level", "user_level"),
            ("uploaded", "uploaded"),
            ("downloaded", "downloaded"),
            ("ratio", "ratio"),
            ("bonus", "bonus"),
            ("bonus_per_hour", "bonus_per_hour"),
            ("published_count", "published_count"),
            ("uploads", "uploads"),
            ("seeding_bonus", "seeding_bonus"),
            ("seeding_count", "seeding_count"),
            ("seeding_size", "seeding_size"),
            ("joined_at", "joined_at"),
            ("joined_at", "join_at"),
        ):
            value = item.get(src_key)
            if value not in (None, ""):
                values[dst_key] = value
        data = {
            key: values.get(key)
            for key in ("uploaded", "downloaded", "ratio", "bonus")
            if key in values
        }
        checked_at = item.get("updated_at") or item.get("checked_at")
        last_check = {
            "ok": bool(data) and str(item.get("status") or "") not in {"unavailable", "pending"},
            "checked_at": checked_at,
            "data": data,
            "account_statistics": {"values": values},
        }
        return {
            "uid": str(item.get("site_id") or "").strip(),
            "name": str(item.get("site_name") or "").strip(),
            "url": url,
            "config": {"base_url": url, "last_check": last_check},
        }

    async def _gateway_sites(self, context: PluginContext) -> List[Dict[str, Any]]:
        """通过 CC 官方插件网关读取全部启用站点的归一化统计。"""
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
        # 站点地址只用于“打开站点”按钮，尽量从本地站点配置补充；失败不影响统计。
        url_map: Dict[str, str] = {}
        try:
            from app.modules.config.service import ConfigService

            for row in ConfigService().get_source_instances(provider="pt", redact=False) or []:
                if not isinstance(row, dict):
                    continue
                cfg = row.get("config") if isinstance(row.get("config"), dict) else {}
                url = str(cfg.get("base_url") or cfg.get("url") or "").strip()
                uid = str(row.get("uid") or "").strip()
                if uid and url:
                    url_map[uid] = url
        except Exception:  # noqa: BLE001
            url_map = {}
        sites: List[Dict[str, Any]] = []
        for item in items:
            if not isinstance(item, dict) or item.get("enabled") is False:
                continue
            if not str(item.get("site_name") or "").strip():
                continue
            uid = str(item.get("site_id") or "").strip()
            sites.append(self._gateway_site(item, item, url_map.get(uid, "")))
        return sites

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
                    "uid": str(item.get("uid") or "").strip(),
                    "name": name,
                    "url": str(cfg.get("base_url") or cfg.get("url") or "").strip(),
                    "config": cfg,
                }
            )
        return sites

    @staticmethod
    def _account_values(config: Dict[str, Any]) -> Dict[str, Any]:
        """读取站点账号统计（含等级/注册时间）。

        CineCircuit 新版把账号统计写入 last_check.account_statistics.values，
        而连通性快照 last_check.data 只保留上传/下载/分享率/魔力四项。
        这里同时兼容 values 结构、扁平结构和旧的 data 结构。
        """
        last_check = config.get("last_check")
        if not isinstance(last_check, dict):
            return {}
        account = last_check.get("account_statistics")
        if isinstance(account, dict):
            values = account.get("values")
            if isinstance(values, dict) and values:
                return dict(values)
            # 扁平结构（probe 直接返回、尚未持久化时）
            flat = {
                k: v for k, v in account.items()
                if k not in {"values", "field_updated_at", "attempted_at", "attempted_ok"}
            }
            if flat:
                return flat
        return {}

    @staticmethod
    def _snapshot_user(config: Dict[str, Any]) -> Dict[str, Any]:
        """把 CineCircuit last_check 快照转换为规则计算所需的用户数据。"""
        last_check = config.get("last_check")
        if not isinstance(last_check, dict):
            last_check = {}
        data = last_check.get("data")
        if not isinstance(data, dict):
            data = {}
        # 账号统计（等级/注册时间）优先，上传下载等以连通性快照为准、缺失时回退账号统计
        account = PtDepilerPlugin._account_values(config)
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
        def _pick(key: str, *aliases: str) -> Any:
            for src in (data, account):
                for name in (key, *aliases):
                    value = src.get(name)
                    if value not in (None, ""):
                        return value
            return None

        uploaded = parse_size(_pick("uploaded", "upload"))
        downloaded = parse_size(_pick("downloaded", "download"))
        ratio = _to_number(_pick("ratio", "shareRatio"))
        bonus = _to_number(_pick("bonus"))
        bonus_per_hour = _to_number(_pick("bonus_per_hour", "bonusPerHour"))
        uploads = _to_number(_pick("uploads", "published_count", "publishedCount"))
        seeding_bonus = _to_number(_pick("seeding_bonus", "seedingBonus"))
        user_level = _pick("user_level", "userLevel", "user_class", "level")
        join_at = _pick("join_at", "joined_at", "joinAt", "registered")
        seeding = _to_number(_pick("seeding", "seedingCount", "seeding_count", "seeders"))
        leeching = _to_number(_pick("leeching", "leechingCount", "leechers"))
        seeding_size = parse_size(_pick("seeding_size", "seedingSize"))
        return {
            "user_level": str(user_level) if user_level is not None else None,
            "join_at": join_at,
            "upload": uploaded,
            "download": downloaded,
            "ratio": ratio,
            "bonus": bonus,
            "bonus_per_hour": bonus_per_hour,
            "uploads": uploads,
            "seeding_bonus": seeding_bonus,
            "seeding": seeding,
            "leeching": leeching,
            "seeding_size": seeding_size,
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
    async def _enrich_account_stats(
        self, context: PluginContext, sites: List[Dict[str, Any]], refresh: bool
    ) -> None:
        """用 CineCircuit 站点账号统计补齐等级/注册时间。

        CC 的连通性快照不含 user_level/join_at，账号统计单独存在
        last_check.account_statistics。这里通过站点统计网关补齐，直接写回
        站点 config 的 last_check，供 _snapshot_user 统一读取。
        """
        sites_api = getattr(context, "sites", None)
        if sites_api is None or not hasattr(sites_api, "statistics"):
            return

        def _has_level(site: Dict[str, Any]) -> bool:
            cfg = site.get("config") if isinstance(site.get("config"), dict) else {}
            last_check = cfg.get("last_check") if isinstance(cfg.get("last_check"), dict) else {}
            account = last_check.get("account_statistics")
            values = account.get("values") if isinstance(account, dict) else {}
            return isinstance(values, dict) and bool(values.get("user_level")) and bool(
                values.get("joined_at") or values.get("join_at")
            )

        targets: List[tuple[str, Dict[str, Any], bool]] = []
        for site in sites:
            uid = str(site.get("uid") or "").strip()
            if not uid:
                continue
            # 页面读取（非刷新）时，网关已有完整等级/注册时间就无需再逐站采集；
            # 缺字段时实时采集补齐（首次安装适用于任意站点）
            needs_refresh = bool(refresh) or not _has_level(site)
            if not refresh and not needs_refresh:
                continue
            targets.append((uid, site, needs_refresh))
        if not targets:
            return

        semaphore = asyncio.Semaphore(4)

        async def enrich_one(uid: str, site: Dict[str, Any], do_refresh: bool) -> None:
            async with semaphore:
                try:
                    stats = await sites_api.statistics(uid, refresh=do_refresh)
                except Exception as err:  # noqa: BLE001
                    context.logger.warning(
                        "[PT站点保号] 读取站点账号统计失败：%s - %s", site.get("name"), err
                    )
                    return
            if not isinstance(stats, dict):
                return
            # 实时刷新返回的是完整账号统计（user_level/joined_at/上传/下载/分享率/魔力/做种等），
            # 全部合并回站点快照，并同步 checked_at，避免页面继续显示刷新前的数据时间与旧流量数值。
            values = {
                key: stats.get(key)
                for key in (
                    "username", "uid", "user_level", "uploaded", "downloaded", "ratio",
                    "bonus", "seeding_bonus", "seeding_size", "seeding_count",
                    "bonus_per_hour", "published_count", "joined_at", "join_at",
                )
                if stats.get(key) not in (None, "")
            }
            cfg = site.setdefault("config", {})
            last_check = cfg.get("last_check")
            if not isinstance(last_check, dict):
                last_check = {}
                cfg["last_check"] = last_check
            if values:
                account = last_check.get("account_statistics")
                if not isinstance(account, dict):
                    account = {}
                    last_check["account_statistics"] = account
                merged = dict(account.get("values") or {})
                merged.update(values)
                account["values"] = merged
            data = last_check.get("data") if isinstance(last_check.get("data"), dict) else {}
            for src_key, dst_key in (
                ("uploaded", "uploaded"),
                ("downloaded", "downloaded"),
                ("ratio", "ratio"),
                ("bonus", "bonus"),
            ):
                if stats.get(src_key) not in (None, ""):
                    data[dst_key] = stats.get(src_key)
            if data:
                last_check["data"] = data
            stamp = stats.get("updated_at") or stats.get("checked_at") or stats.get("account_checked_at")
            if stamp not in (None, ""):
                last_check["checked_at"] = stamp
            status = str(stats.get("status") or "").strip().lower()
            if values or status not in {"unavailable", "pending", ""}:
                last_check["ok"] = True
            if stamp in (None, "") and (values or last_check.get("ok")):
                # 网关未返回 checked_at 时用本次采集时间补齐，避免页面显示过期与判定失真
                last_check["checked_at"] = int(time.time() * 1000)

        tasks = [asyncio.create_task(enrich_one(uid, site, flag)) for uid, site, flag in targets]
        done, pending = await asyncio.wait(tasks, timeout=50.0)
        for task in pending:
            task.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)

    async def _calculate_rows(
        self, context: PluginContext, donor_sites: List[str], refresh: bool = False
    ) -> List[Dict[str, Any]]:
        self._repository.reload()
        rows: List[Dict[str, Any]] = []
        sites = await self._gateway_sites(context)
        if not sites:
            sites = self._load_sites()
        # 黄星/捐赠站点配置可能保存的是站点 uid，也可能是站点名称；用实际站点列表解析
        uid_to_name = {
            str(site.get("uid") or "").strip(): str(site.get("name") or "")
            for site in sites
            if str(site.get("uid") or "").strip()
        }
        donor_names = [
            uid_to_name.get(str(value).strip(), str(value).strip())
            for value in (donor_sites or [])
            if str(value).strip()
        ]
        donor_keys = {name.casefold() for name in donor_names}
        await self._enrich_account_stats(context, sites, refresh)
        for site in sites:
            site_name = str(site.get("name") or "")
            site_key = site_name.strip().casefold()
            user = self._snapshot_user(site.get("config") or {})
            user["is_donor"] = site_key in donor_keys
            rule_id, rule = self._repository.match(site_name)
            rule = self._repository.resolve_rule(user, rule)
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
            joined = value if isinstance(value, datetime) else _parse_datetime(value)
            if joined is None:
                return "数据不足"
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
        if retained_level and "ratio" in retained_level:
            ratio_req = retained_level.get("ratio")
            if isinstance(ratio_req, list):
                retained_ratio_text = "～".join(self._number(item) for item in ratio_req)
            else:
                retained_ratio_text = self._number(ratio_req)
        else:
            retained_ratio_text = "无要求"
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
                    retained_ratio_text,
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

    async def _page_payload(
        self, context: PluginContext, config: Dict[str, Any], refresh: bool = False
    ) -> Dict[str, Any]:
        settings = self._settings(config)
        rows = await self._calculate_rows(context, settings["donor_sites"], refresh=refresh)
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
        payload = await self._page_payload(context, dict(context.config or {}), refresh=True)
        if not payload.get("rows"):
            context.logger.warning("PT 站点保号状态：未读取到已启用的 PT 站点，跳过本次计算")
            return {"status": "skipped", "reason": "no_sites", "trigger": trigger}
        self._save_snapshot(context, payload)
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
    @staticmethod
    def _load_snapshot(context: PluginContext) -> Optional[Dict[str, Any]]:
        """读取上次计算保存的快照（页面打开时直接展示，不访问站点）。"""
        try:
            snapshot = context.state.scoped(NAMESPACE).get("last_payload")
        except Exception:  # noqa: BLE001
            return None
        if isinstance(snapshot, dict) and isinstance(snapshot.get("rows"), list):
            return snapshot
        return None

    @staticmethod
    def _save_snapshot(context: PluginContext, payload: Dict[str, Any]) -> None:
        try:
            context.state.scoped(NAMESPACE).set("last_payload", payload)
        except Exception:  # noqa: BLE001
            pass

    async def handle_api(
        self, request: PluginApiRequest, context: PluginContext
    ) -> Dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        method = str(getattr(request, "method", "GET") or "GET").upper()
        config = dict(context.config or {})
        if action == "page" and method == "GET":
            payload = self._load_snapshot(context)
            if payload is None:
                plugin_enabled = bool(getattr(context, "enabled", True)) and (
                    config.get("enabled") is not False
                )
                if plugin_enabled:
                    # 首次安装/首次打开（还没有快照）：实时采集一次并保存快照；
                    # 之后页面只展示已保存的快照，等定时任务或手动刷新更新。
                    payload = await self._page_payload(context, config, refresh=True)
                    if payload.get("rows"):
                        self._save_snapshot(context, payload)
                else:
                    payload = {
                        "rows": [],
                        "summary": {
                            "all": 0,
                            "retained": 0,
                            "unretained": 0,
                            "unknown": 0,
                            "stale": 0,
                        },
                        "generated_at": "",
                        "rule_count": len(self._repository.sites),
                        "rule_errors": self._repository.load_errors,
                    }
            return {"success": True, "message": "", "data": payload}
        if action == "refresh" and method == "POST":
            payload = await self._page_payload(context, config, refresh=True)
            self._save_snapshot(context, payload)
            return {"success": True, "message": "已重新计算", "data": payload}
        raise KeyError(f"未知操作：{action}")
