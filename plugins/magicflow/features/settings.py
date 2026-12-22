# -*- coding: utf-8 -*-
"""魔流 · settings —— 设置读写（全局配置唯一入口）。

（由原 `__init__.py` 拆分为 mixin，逐字搬运，行为不变。）
"""

from datetime import datetime
from typing import Any, Dict, List


from app.schemas import Response
from app.sdk.logging import logger

from ..iyuu_cloud import IyuuCloud
from ..sitestore import slot_callbacks
from ..models import (
    MagicFlowDefaultsPayload,
    MagicFlowDownloaderPathsPayload,
    MagicFlowDownloaderPrefsPayload,
    MagicFlowSettingsPayload,
    DOWNLOADER_PREF_RECOMMENDED,
)
from ..fallback import DEFAULT_SOURCES as FALLBACK_SOURCES
from ..kvstore import cache_get, cache_set
from ..cloud_archive import DEFAULT_TARGET_TEMPLATE as CLOUD_TARGET_TEMPLATE
from ..signin import SigninEngine
from ..tags import (
    DEFAULT_SORT_RULES,
)


from ..common import (
    BRUSH_SEED_UP_LIMIT_KBPS_DEFAULT,
    CACHE_TTL_REPORT,
    CLAIM_CFG_KEY,
    CLOUD_INTERVAL_MINUTES,
    CLOUD_SCAN_MAX,
    CROSSSEED_SEED_HOURS_DEFAULT,
    CROSSSEED_SITE_HOURS_DEFAULT,
    FALLBACK_SCAN_MAX,
    LIVE_DOWNLOAD_ALERT_MB,
    LIVE_INTERVAL_MINUTES,
    LIVE_RATIO_TARGET,
    RESEED_CFG_KEY,
    SEED_UP_LIMIT_KBPS_DEFAULT,
    SIGNIN_INTERVAL_MINUTES,
    SIGNIN_QUEUE,
    SIGNIN_RETRY_KEYWORD,
    _cs_parse_site_hours,
    is_secret_blank,
    mask_secret_fields,
    redact_secrets,
)


class SettingsMixin:
    """settings 功能集（原 MagicFlow 方法原样搬入）。"""

    def update_settings(self, payload: MagicFlowSettingsPayload) -> Response:
        """更新插件全局设置。"""
        # ★ 任务 105 / API-01：总开关按 model_fields_set 才写。
        #   MagicFlowSettingsPayload.enabled 缺省 True，旧代码无条件
        #   ``self._enabled = bool(payload.enabled)``；任何「只改一个子配置」的局部
        #   保存（payload 不含 enabled）都会把插件静默启用/停用。
        #   拿不到 model_fields_set（旧 pydantic / 包装对象）时按 15.8.22 口径：
        #   视为「全量 payload」，保持旧行为，不误伤宿主配置页。
        # ★ 任务 107 / R-01：显式空 model_fields_set（pydantic v2 的 `Payload()`）
        #   必须是无副作用操作：一个字段都不写、不落盘、不重建默认值，直接原样返回。
        _fs_raw = getattr(payload, "model_fields_set", None)
        if _fs_raw is None:
            _fs_raw = getattr(payload, "__fields_set__", None)
        _fs_explicit = _fs_raw is not None
        _fs_top = set(_fs_raw) if _fs_explicit else set()

        def _snapshot_response(_message: str) -> Response:
            """构造「当前配置快照」响应（统一脱敏）。

            任务 109：空 payload 与正常保存共用同一处 ``_current_config()`` 调用，
            避免为了提前返回而新增一处跨 mixin 自调用（preflight 第 7 步棘轮）。
            """
            return Response(success=True, message=_message,
                            data=redact_secrets(self._current_config()))

        if _fs_explicit and not _fs_top:
            return _snapshot_response("无变更")

        def _has(_key: str) -> bool:
            """该字段本次是否允许写入。

            新版前端/宿主（pydantic v2）总会带 model_fields_set：只写用户实际提交的键；
            旧式 payload（无 fields_set，e.g. 老宿主或包装对象）按全量处理，保持兼容。
            """
            return (not _fs_explicit) or (_key in _fs_top)

        if _has("enabled"):
            self._enabled = bool(payload.enabled)
        if _has("show_sidebar_nav"):
            self._show_sidebar_nav = bool(payload.show_sidebar_nav)
        # ★ 15.11.0：MCP/Agent 工具注册（按 model_fields_set 才写，避免局部保存抹掉）
        if _has("agent_mcp"):
            self._agent_mcp = bool(getattr(payload, "agent_mcp", True))
        if _has("agent_mcp_scope"):
            _sc = str(getattr(payload, "agent_mcp_scope", "core") or "core").strip().lower()
            self._agent_mcp_scope = _sc if _sc in ("core", "all") else "core"
        # ★ 15.13.0：事件通知配置（同样按 model_fields_set 才写）
        _notify_keys = ("notify_enabled", "notify_hr_hours", "notify_capacity_pct",
                        "notify_drop_pct", "notify_task_fail", "notify_daily",
                        "notify_daily_hour", "notify_quiet")
        for _k in _notify_keys:
            if not _has(_k):
                continue
            _v = getattr(payload, _k, None)
            if _k == "notify_enabled":
                self._notify_enabled = bool(_v if _v is not None else True)
            elif _k == "notify_task_fail":
                self._notify_task_fail = bool(_v if _v is not None else True)
            elif _k == "notify_daily":
                self._notify_daily = bool(_v if _v is not None else False)
            elif _k == "notify_daily_hour":
                try:
                    self._notify_daily_hour = max(0, min(23, int(_v if _v is not None else 9)))
                except (TypeError, ValueError):
                    self._notify_daily_hour = 9
            elif _k == "notify_quiet":
                self._notify_quiet = str(_v or "").strip()
            else:
                try:
                    _num = float(_v) if _v is not None else 0.0
                except (TypeError, ValueError):
                    _num = 0.0
                setattr(self, "_" + _k, _num)
        # ★ 任务 107 / R-02：标量设置也走字段守卫；局部 payload 不重写未提交字段。
        if _has("debug_log"):
            self._debug_log = bool(payload.debug_log)
        if _has("compact_mode"):
            self._compact_mode = bool(payload.compact_mode)
        if _has("journal_keep"):
            try:
                self._journal_keep = max(0, int(payload.journal_keep or 0))
            except (TypeError, ValueError):
                self._journal_keep = 200
        if _has("request_interval"):
            try:
                self._request_interval = max(0.0, float(payload.request_interval or 0))
            except (TypeError, ValueError):
                self._request_interval = 0.0
        if _has("bonus_upload_limit_kbps"):
            try:
                self._bonus_upload_limit_kbps = max(0.0, float(payload.bonus_upload_limit_kbps or 0))
            except (TypeError, ValueError):
                self._bonus_upload_limit_kbps = 200.0
        if _has("brush_upload_limit_kbps"):
            try:
                self._brush_upload_limit_kbps = max(0.0, float(payload.brush_upload_limit_kbps or 0))
            except (TypeError, ValueError):
                self._brush_upload_limit_kbps = 10240.0
        if _has("seed_up_limit_kbps"):
            try:
                self._seed_up_limit_kbps = max(0.0, float(payload.seed_up_limit_kbps or 0))
            except (TypeError, ValueError):
                self._seed_up_limit_kbps = SEED_UP_LIMIT_KBPS_DEFAULT
        if _has("brush_seed_up_limit_kbps"):
            try:
                self._brush_seed_up_limit_kbps = max(0.0, float(payload.brush_seed_up_limit_kbps or 0))
            except (TypeError, ValueError):
                self._brush_seed_up_limit_kbps = BRUSH_SEED_UP_LIMIT_KBPS_DEFAULT
        # IYUU 云端辅种配置
        # ★ Token 空 = 保持原值（+ 落 save_data 备份、init 时回落）：
        #   旧前端 chunk / 别的标签页保存设置时 payload 可能不带 iyuu_token，
        #   之前无条件赋值会把已填好的 Token 抹掉（「填完后来没了」的真凶）。
        #   真要清空 → 前端传 iyuu_clear=true。
        _new_iyuu = str(getattr(payload, "iyuu_token", "") or "").strip()
        if _has("iyuu_clear") and bool(getattr(payload, "iyuu_clear", False)):
            self._iyuu_token = ""
            self.save_data(key="iyuu_token", value="")
        elif _has("iyuu_token") and _new_iyuu and not is_secret_blank(_new_iyuu):
            # ★ 掩码哨兵 `***` 也当「不修改」：出口脱敏后前端可能原样存回，绝不能落成真值。
            self._iyuu_token = _new_iyuu
            self.save_data(key="iyuu_token", value=_new_iyuu)
        raw_sites = getattr(payload, "iyuu_sites", None) if _has("iyuu_sites") else None
        if isinstance(raw_sites, dict) and raw_sites:
            # ★ **逐字段合并**（不再整份替换）：出口只回 `***`/空 ⇒ 前端回传的也是掩码/空，
            #   整份替换会把站点密钥抹成 `***`。空 或 掩码 = 保留原值；显式 clear 才删。
            merged: Dict[str, Dict[str, str]] = {
                k: dict(v) for k, v in dict(getattr(self, "_iyuu_sites", {}) or {}).items()
            }
            for _dom, _fill in raw_sites.items():
                dom = str(_dom or "").strip().lower()
                if not dom or not isinstance(_fill, dict):
                    continue
                clear = bool(_fill.get("clear"))
                cur = merged.setdefault(dom, {})
                for _k, _v in _fill.items():
                    field = str(_k or "").strip()
                    if not field or field == "clear":
                        continue
                    if clear:
                        cur.pop(field, None)
                    elif not is_secret_blank(_v):
                        cur[field] = str(_v).strip()
                if not cur:
                    merged.pop(dom, None)
            self._iyuu_sites = merged
            slot_callbacks(self, "iyuu_sites")[1](value=dict(self._iyuu_sites))
        elif not _fs_explicit:
            slot_callbacks(self, "iyuu_sites")[1](value=dict(self._iyuu_sites))
        if _has("iyuu_token") or _has("iyuu_clear") or self._iyuu_client is None:
            if self._iyuu_client is None:
                self._iyuu_client = self._build_iyuu_client(self._iyuu_token)
            else:
                self._iyuu_client.set_token(self._iyuu_token)
        # 刷流种甄别与推荐(价值生命周期)
        def _rf(v: Any, d: float) -> float:
            try:
                return float(v)
            except (TypeError, ValueError):
                return d

        _prev_rec = dict(getattr(self, "_recommend_cfg", {}) or {})
        _rec = dict(_prev_rec)
        if _has("recommend_enabled"):
            _rec["enabled"] = bool(getattr(payload, "recommend_enabled", True))
        if _has("recommend_min_rating"):
            _rec["min_rating"] = _rf(getattr(payload, "recommend_min_rating", 7.5), 7.5)
        if _has("recommend_require_chart"):
            _rec["require_chart"] = bool(getattr(payload, "recommend_require_chart", True))
        if _has("recommend_expire_days"):
            _rec["expire_days"] = _rf(getattr(payload, "recommend_expire_days", 7.0), 7.0)
        if _has("recommend_tag"):
            _rec["tag"] = str(getattr(payload, "recommend_tag", "") or "魔流-推荐").strip() or "魔流-推荐"
        if _has("recommend_auto_import"):
            _rec["auto_import"] = bool(getattr(payload, "recommend_auto_import", True))
        if _has("recommend_notify"):
            _rec["notify"] = bool(getattr(payload, "recommend_notify", True))
        if _has("recommend_temp_ttl_days"):
            _rec["temp_ttl_days"] = _rf(getattr(payload, "recommend_temp_ttl_days", 7.0), 7.0)
        if _has("recommend_disk_min_free_gb"):
            _rec["disk_min_free_gb"] = _rf(getattr(payload, "recommend_disk_min_free_gb", 50.0), 50.0)
        _rec.setdefault("enabled", True)
        _rec.setdefault("min_rating", 7.5)
        _rec.setdefault("require_chart", True)
        _rec.setdefault("expire_days", 7.0)
        _rec.setdefault("tag", "魔流-推荐")
        _rec.setdefault("auto_import", True)
        _rec.setdefault("notify", True)
        _rec.setdefault("temp_ttl_days", 7.0)
        _rec.setdefault("disk_min_free_gb", 50.0)
        self._recommend_cfg = _rec
        # ★ 15.8.19：评分源 / 豆瓣服务 / 死种补源 —— 旧代码保存时不写回这几个键，而
        #   _save_config() → _current_config() 会按默认值整份回写 ⇒ 任何一次「保存」都会把
        #   「豆瓣优先」悄悄改回 tmdb、清空豆瓣服务地址、把 rescue 阈值打回默认。
        #   以下按「payload 真带了才写」合并（model_fields_set）：旧前端 chunk / 宿主配置页
        #   提交局部 payload 时保持现值，绝不误抹（同 iyuu_token 的空值保护思路）。
        _fs = getattr(payload, "model_fields_set", None)
        if _fs is None:
            # ★ 15.8.22：拿不到 model_fields_set（旧 pydantic / 包装对象）时**不再假定「全带了」**
            #   —— 旧写法会把局部 payload 当全量写，把「豆瓣优先」打回 tmdb、清空服务地址。
            #   这里改为「不写可选键」：现值保留，绝不误抹。
            _fs = set()
        # ★ 15.8.22：本次**未提交**的键保留现值（此前整份重建会把这些键整个丢掉，
        #   随后 _save_config() 按默认值落盘 ⇒ 任何一次局部保存都会静默改配置）。
        for _k, _dk in (("rating_source", "tmdb"), ("douban_max_per_run", 30),
                        ("douban_service_url", ""), ("episode_policy", "season_first")):
            if _k not in self._recommend_cfg:
                self._recommend_cfg[_k] = _prev_rec.get(_k, _dk)
        if "recommend_rating_source" in _fs:
            self._recommend_cfg["rating_source"] = (
                "douban" if str(getattr(payload, "recommend_rating_source", "") or "").strip().lower() == "douban"
                else "tmdb"
            )
        if "recommend_douban_max_per_run" in _fs:
            self._recommend_cfg["douban_max_per_run"] = max(
                0, int(_rf(getattr(payload, "recommend_douban_max_per_run", 30), 30.0)))
        if "recommend_douban_service_url" in _fs:
            self._recommend_cfg["douban_service_url"] = str(
                getattr(payload, "recommend_douban_service_url", "") or "").strip()
        # ★ 15.8.21/15.8.25：单集策略（按 model_fields_set 才写，避免抹掉现值）
        if "recommend_episode_policy" in _fs:
            self._recommend_cfg["episode_policy"] = (
                "all" if str(getattr(payload, "recommend_episode_policy", "") or ""
                            ).strip().lower() == "all" else "season_first"
            )
        self._recommend_cfg.setdefault("episode_policy", "season_first")
        _rescue = dict(getattr(self, "_rescue_cfg", {}) or {})
        if "rescue_stall_hours" in _fs:
            _rescue["stall_hours"] = _rf(getattr(payload, "rescue_stall_hours", None),
                                         float(_rescue.get("stall_hours") or 6.0))
        if "rescue_max_candidates" in _fs:
            _rescue["max_candidates"] = max(0, int(_rf(getattr(payload, "rescue_max_candidates", None),
                                                       float(_rescue.get("max_candidates") or 3.0))))
        _rescue.setdefault("stall_hours", 6.0)
        _rescue.setdefault("max_candidates", 3)
        self._rescue_cfg = _rescue
        # 跨站辅种：兄弟站流量兜底（按 _has 守卫，局部保存不重置未提交项）
        _cs = dict(getattr(self, "_cs_cfg", {}) or {})
        if _has("crossseed_guard"):
            _cs["guard"] = bool(getattr(payload, "crossseed_guard", True))
        if _has("crossseed_guard_pct"):
            _cs["guard_pct"] = _rf(getattr(payload, "crossseed_guard_pct", 5.0), 5.0)
        if _has("crossseed_guard_min_mb"):
            _cs["guard_min_mb"] = _rf(getattr(payload, "crossseed_guard_min_mb", 50.0), 50.0)
        if _has("crossseed_guard_interval_min"):
            _cs["guard_interval_min"] = _rf(getattr(payload, "crossseed_guard_interval_min", 15.0), 15.0)
        if _has("crossseed_guard_keep_seed"):
            _cs["keep_seed"] = bool(getattr(payload, "crossseed_guard_keep_seed", True))
        if _has("crossseed_seed_hours_default"):
            _cs["seed_hours_default"] = _rf(getattr(payload, "crossseed_seed_hours_default", CROSSSEED_SEED_HOURS_DEFAULT), CROSSSEED_SEED_HOURS_DEFAULT)
        if _has("crossseed_site_hours"):
            _cs["site_hours"] = _cs_parse_site_hours(
                getattr(payload, "crossseed_site_hours", None) or CROSSSEED_SITE_HOURS_DEFAULT
            )
        if _has("crossseed_reclaim"):
            _cs["reclaim"] = bool(getattr(payload, "crossseed_reclaim", False))
        _cs.setdefault("guard", True)
        _cs.setdefault("guard_pct", 5.0)
        _cs.setdefault("guard_min_mb", 50.0)
        _cs.setdefault("guard_interval_min", 15.0)
        _cs.setdefault("keep_seed", True)
        _cs.setdefault("seed_hours_default", CROSSSEED_SEED_HOURS_DEFAULT)
        _cs.setdefault("site_hours", _cs_parse_site_hours(CROSSSEED_SITE_HOURS_DEFAULT))
        _cs.setdefault("reclaim", False)
        self._cs_cfg = _cs

        _rules = dict(getattr(self, "_rules_cfg", {}) or {})
        if _has("rules_auto_refresh"):
            _rules["auto_refresh"] = bool(getattr(payload, "rules_auto_refresh", True))
        _rules.setdefault("auto_refresh", True)
        self._rules_cfg = _rules

        # ★ 全站辅种（本机驱动）：本机已有资源 → 去各站落户（零下载）
        try:
            _reseed_keys = (
                "reseed_enabled", "reseed_sites", "reseed_daily_per_site",
                "reseed_batch", "reseed_min_size_gb", "reseed_dry",
                "reseed_search_sites", "reseed_search_kw",
            )
            if any(_has(_rk) for _rk in _reseed_keys):
                if _has("reseed_enabled"):
                    self._reseed_enabled = bool(getattr(payload, "reseed_enabled", False))
                if _has("reseed_sites"):
                    _rs_sites = getattr(payload, "reseed_sites", None)
                    self._reseed_sites = [str(x).strip() for x in (_rs_sites or []) if str(x).strip()]
                if _has("reseed_daily_per_site"):
                    self._reseed_daily = int(_rf(getattr(payload, "reseed_daily_per_site", 30.0), 30.0))
                if _has("reseed_batch"):
                    self._reseed_batch = int(_rf(getattr(payload, "reseed_batch", 10.0), 10.0))
                if _has("reseed_min_size_gb"):
                    self._reseed_min_size_gb = _rf(getattr(payload, "reseed_min_size_gb", 1.0), 1.0)
                if _has("reseed_dry"):
                    self._reseed_dry = bool(getattr(payload, "reseed_dry", True))
                if _has("reseed_search_sites"):
                    _rs_search = getattr(payload, "reseed_search_sites", None)
                    if isinstance(_rs_search, str):
                        _rs_search = [x.strip() for x in _rs_search.replace("，", ",").split(",")]
                    self._reseed_search_sites = [
                        str(x).strip().lower() for x in (_rs_search or []) if str(x).strip()
                    ]
                if _has("reseed_search_kw"):
                    self._reseed_search_kw = max(
                        0, int(_rf(getattr(payload, "reseed_search_kw", 0.0), 0.0)))
                # ★ 设置面是权威：清掉历史遗留的 plugin-data 覆盖（旧 reseed_cfg 会盖住这里的值）
                self.save_data(key=RESEED_CFG_KEY, value={})
        except Exception:  # noqa: BLE001
            pass
        # ★ 11.13.0 H&R 安全垫 + 临近到期预警（设置面为权威）
        # ★ 任务 107 / R-02：H&R 参数按字段守卫。旧代码无条件用 payload 缺省值
        #   （2.0 / 48.0 / 0.999）覆盖，任何不相关的局部保存都会把用户调过的
        #   余量/预警窗口打回默认（任务 104 R-02：9→2、36→48）。
        #   显式提交这些字段时仍正常写入（不禁止 HR 设置修改）。
        try:
            if _has("hr_seed_margin_hours"):
                self._hr_seed_margin_hours = _rf(getattr(payload, "hr_seed_margin_hours", 2.0), 2.0)
            if _has("hr_deadline_warn_hours"):
                self._hr_deadline_warn_hours = _rf(getattr(payload, "hr_deadline_warn_hours", 48.0), 48.0)
            # ★ 15.5.1 完成度阈值（clamp 0~1；非法→0.999）
            if _has("hr_complete_ratio"):
                _hcr = _rf(getattr(payload, "hr_complete_ratio", 0.999), 0.999)
                self._hr_complete_ratio_v = min(1.0, max(0.0, _hcr))
        except Exception:  # noqa: BLE001
            pass
        # ★ 认领（claim，7.14.0）：设置面为权威，同样按 _has 守卫，局部保存不抹现值
        try:
            _claim_keys = (
                "claim_enabled", "claim_dry", "claim_sites", "claim_daily_per_site",
                "claim_batch", "claim_interval_sec", "claim_min_age_days",
                "claim_require_seeders", "claim_min_size_gb", "claim_exclude_zero_bonus",
            )
            if any(_has(_ck) for _ck in _claim_keys):
                if _has("claim_enabled"):
                    self._claim_enabled = bool(getattr(payload, "claim_enabled", False))
                if _has("claim_dry"):
                    self._claim_dry = bool(getattr(payload, "claim_dry", True))
                if _has("claim_sites"):
                    _cl_sites = getattr(payload, "claim_sites", None)
                    self._claim_sites = [str(x).strip().lower() for x in (_cl_sites or []) if str(x).strip()]
                if _has("claim_daily_per_site"):
                    self._claim_daily = int(_rf(getattr(payload, "claim_daily_per_site", 20.0), 20.0))
                if _has("claim_batch"):
                    self._claim_batch = int(_rf(getattr(payload, "claim_batch", 5.0), 5.0))
                if _has("claim_interval_sec"):
                    self._claim_interval_sec = _rf(getattr(payload, "claim_interval_sec", 8.0), 8.0)
                if _has("claim_min_age_days"):
                    self._claim_min_age_days = _rf(getattr(payload, "claim_min_age_days", 0.0), 0.0)
                if _has("claim_require_seeders"):
                    self._claim_require_seeders = int(_rf(getattr(payload, "claim_require_seeders", 0.0), 0.0))
                if _has("claim_min_size_gb"):
                    self._claim_min_size_gb = _rf(getattr(payload, "claim_min_size_gb", 0.0), 0.0)
                if _has("claim_exclude_zero_bonus"):
                    self._claim_exclude_zero_bonus = bool(getattr(payload, "claim_exclude_zero_bonus", True))
                self.save_data(key=CLAIM_CFG_KEY, value={})
        except Exception:  # noqa: BLE001
            pass
        # 标签模型（3.13.0，按 _has 守卫）
        _tags = dict(getattr(self, "_tags_cfg", {}) or {})
        if _has("tag_model_enabled"):
            _tags["enabled"] = bool(getattr(payload, "tag_model_enabled", True))
        if _has("show_qb_tags"):
            _tags["show_qb_tags"] = bool(getattr(payload, "show_qb_tags", True))
        if _has("tag_silent_new_timeout_hours"):
            _tags["new_timeout"] = max(0.0, _rf(getattr(payload, "tag_silent_new_timeout_hours", 24.0), 24.0)) * 3600.0
        if _has("sort_rules"):
            _sr = getattr(payload, "sort_rules", None)
            _tags["rules"] = [dict(r) for r in _sr if isinstance(r, dict)] if isinstance(_sr, list) and _sr else [dict(r) for r in DEFAULT_SORT_RULES]
        _tags.setdefault("enabled", True)
        _tags.setdefault("show_qb_tags", True)
        _tags.setdefault("new_timeout", 24.0 * 3600.0)
        _tags.setdefault("rules", [dict(r) for r in DEFAULT_SORT_RULES])
        self._tags_cfg = _tags
        # 元数据兜底(多源识别 + 补 NFO)
        # ★ 任务 105 / API-01：按 model_fields_set 合并 —— 旧代码每次整份重建，
        #   局部保存（只带少数键）会把用户调过的 fallback_* 全部打回默认值；
        #   前端 useTasks 也曾把 fallback.enabled（兜底开关）错当成插件总开关。
        _fb = dict(getattr(self, "_fallback_cfg", {}) or {})
        def _fb_take(_key: str) -> bool:
            return _has(_key)
        if _fb_take("fallback_enabled"):
            _fb["enabled"] = bool(getattr(payload, "fallback_enabled", _fb.get("enabled", True)))
        if _fb_take("fallback_sources"):
            _fsrc = getattr(payload, "fallback_sources", None)
            _fb["sources"] = ([str(s).strip().lower() for s in (_fsrc or []) if str(s or "").strip()]
                              or list(_fb.get("sources") or FALLBACK_SOURCES))
        if _fb_take("fallback_paths"):
            _fpaths = getattr(payload, "fallback_paths", None)
            _fb["paths"] = [str(p).strip() for p in (_fpaths or []) if str(p or "").strip()]
        if _fb_take("fallback_interval_minutes"):
            _fb["interval"] = max(5.0, _rf(getattr(payload, "fallback_interval_minutes", _fb.get("interval", 30.0)), 30.0))
        if _fb_take("fallback_scan_max"):
            _fb["scan_max"] = max(1, int(_rf(getattr(payload, "fallback_scan_max", _fb.get("scan_max", FALLBACK_SCAN_MAX)), FALLBACK_SCAN_MAX)))
        if _fb_take("fallback_sp_to_s00"):
            _fb["sp_to_s00"] = bool(getattr(payload, "fallback_sp_to_s00", _fb.get("sp_to_s00", False)))
        if _fb_take("fallback_after_import"):
            _fb["after_import"] = bool(getattr(payload, "fallback_after_import", _fb.get("after_import", True)))
        if _fb_take("fallback_dry_run"):
            _fb["dry_run"] = bool(getattr(payload, "fallback_dry_run", _fb.get("dry_run", False)))
        _fb.setdefault("enabled", True)
        _fb.setdefault("sources", list(FALLBACK_SOURCES))
        _fb.setdefault("paths", [])
        _fb.setdefault("interval", 30.0)
        _fb.setdefault("scan_max", FALLBACK_SCAN_MAX)
        _fb.setdefault("sp_to_s00", False)
        _fb.setdefault("after_import", True)
        _fb.setdefault("dry_run", False)
        self._fallback_cfg = _fb
        if getattr(self, "_fallback_engine", None) is not None:
            self._fallback_engine.set_cfg(dict(self._fallback_cfg))
        # 站点实时数据 + 流量监控（按 _has 守卫）
        _live = dict(getattr(self, "_live_cfg", {}) or {})
        if _has("live_enabled"):
            _live["enabled"] = bool(getattr(payload, "live_enabled", True))
        if _has("live_interval_minutes"):
            _live["interval"] = _rf(getattr(payload, "live_interval_minutes", LIVE_INTERVAL_MINUTES), float(LIVE_INTERVAL_MINUTES))
        if _has("live_download_alert_mb"):
            _live["download_alert_mb"] = _rf(getattr(payload, "live_download_alert_mb", LIVE_DOWNLOAD_ALERT_MB), LIVE_DOWNLOAD_ALERT_MB)
        if _has("live_ratio_target"):
            _live["ratio_target"] = _rf(getattr(payload, "live_ratio_target", LIVE_RATIO_TARGET), LIVE_RATIO_TARGET)
        if _has("live_auto_stop"):
            _live["auto_stop"] = bool(getattr(payload, "live_auto_stop", False))
        if _has("live_kill_unfree"):
            _live["kill_unfree"] = bool(getattr(payload, "live_kill_unfree", True))
        if _has("live_kill_delete_files"):
            _live["kill_delete_files"] = bool(getattr(payload, "live_kill_delete_files", True))
        if _has("promo_guard"):
            _live["promo_guard"] = bool(getattr(payload, "promo_guard", True))
        if _has("live_notify"):
            _live["notify"] = bool(getattr(payload, "live_notify", True))
        if _has("exam_enabled"):
            _live["exam_enabled"] = bool(getattr(payload, "exam_enabled", False))
        if _has("exam_include_pass"):
            _live["exam_include_pass"] = bool(getattr(payload, "exam_include_pass", False))
        if _has("exam_sites"):
            _live["exam_sites"] = [str(x) for x in (getattr(payload, "exam_sites", None) or []) if str(x or "").strip()]
        _live.setdefault("enabled", True)
        _live.setdefault("interval", float(LIVE_INTERVAL_MINUTES))
        _live.setdefault("download_alert_mb", LIVE_DOWNLOAD_ALERT_MB)
        _live.setdefault("ratio_target", LIVE_RATIO_TARGET)
        _live.setdefault("auto_stop", False)
        _live.setdefault("kill_unfree", True)
        _live.setdefault("kill_delete_files", True)
        _live.setdefault("promo_guard", True)
        _live.setdefault("notify", True)
        _live.setdefault("exam_enabled", False)
        _live.setdefault("exam_include_pass", False)
        _live.setdefault("exam_sites", [])
        self._live_cfg = _live
        if getattr(self, "_live", None) is not None:
            self._live.ttl = max(60.0, float(self._live_cfg.get("interval") or LIVE_INTERVAL_MINUTES) * 60.0)
            self._live.exam_enabled = bool(self._live_cfg.get("exam_enabled", False))
        # 站点签到 / 模拟登录（按 _has 守卫）
        _signin = dict(getattr(self, "_signin_cfg", {}) or {})
        if _has("signin_enabled"):
            _signin["enabled"] = bool(getattr(payload, "signin_enabled", False))
        if _has("signin_sites"):
            _signin["sites"] = [str(x) for x in (getattr(payload, "signin_sites", None) or []) if str(x or "").strip()]
        if _has("signin_login_sites"):
            _signin["login_sites"] = [str(x) for x in (getattr(payload, "signin_login_sites", None) or []) if str(x or "").strip()]
        if _has("signin_retry_keyword"):
            _signin["retry_keyword"] = str(getattr(payload, "signin_retry_keyword", "") or SIGNIN_RETRY_KEYWORD)
        if _has("signin_queue"):
            _signin["queue"] = max(1, int(_rf(getattr(payload, "signin_queue", SIGNIN_QUEUE), SIGNIN_QUEUE)))
        if _has("signin_notify"):
            _signin["notify"] = bool(getattr(payload, "signin_notify", True))
        if _has("signin_interval_minutes"):
            _signin["interval"] = max(10.0, _rf(getattr(payload, "signin_interval_minutes", SIGNIN_INTERVAL_MINUTES), float(SIGNIN_INTERVAL_MINUTES)))
        if _has("signin_window_start"):
            _signin["window_start"] = int(_rf(getattr(payload, "signin_window_start", 9), 9))
        if _has("signin_window_end"):
            _signin["window_end"] = int(_rf(getattr(payload, "signin_window_end", 23), 23))
        _signin.setdefault("enabled", False)
        _signin.setdefault("sites", [])
        _signin.setdefault("login_sites", [])
        _signin.setdefault("retry_keyword", SIGNIN_RETRY_KEYWORD)
        _signin.setdefault("queue", SIGNIN_QUEUE)
        _signin.setdefault("notify", True)
        _signin.setdefault("interval", float(SIGNIN_INTERVAL_MINUTES))
        _signin.setdefault("window_start", 9)
        _signin.setdefault("window_end", 23)
        self._signin_cfg = _signin
        if getattr(self, "_signin", None) is None:
            self._signin = SigninEngine(self)
        # 云盘归档(按 _has 守卫; token 空或掩码 = 保持原值)
        _cloud = dict(getattr(self, "_cloud_cfg", {}) or {})
        if _has("cloud_openlist_token"):
            _new_token = str(getattr(payload, "cloud_openlist_token", "") or "").strip()
            if _new_token and not is_secret_blank(_new_token):
                self.save_data(key="cloud_token", value=_new_token)
                _cloud["token"] = _new_token
        if _has("cloud_enabled"):
            _cloud["enabled"] = bool(getattr(payload, "cloud_enabled", False))
        if _has("cloud_openlist_url"):
            _cloud["url"] = str(getattr(payload, "cloud_openlist_url", "") or "http://192.168.0.61:12022").strip()
        if _has("cloud_source_mount"):
            _cloud["source_mount"] = str(getattr(payload, "cloud_source_mount", "") or "/quark").strip() or "/quark"
        if _has("cloud_strm_mount"):
            _cloud["strm_mount"] = str(getattr(payload, "cloud_strm_mount", "") or "/movie").strip() or "/movie"
        if _has("cloud_paths"):
            _c_paths = getattr(payload, "cloud_paths", None)
            if isinstance(_c_paths, (list, tuple)):
                _cloud["paths"] = [str(p).strip() for p in _c_paths if str(p or "").strip()]
        if _has("cloud_target_template"):
            _cloud["target_template"] = str(getattr(payload, "cloud_target_template", "") or CLOUD_TARGET_TEMPLATE).strip()
        if _has("cloud_interval_minutes"):
            _cloud["interval"] = max(5.0, _rf(getattr(payload, "cloud_interval_minutes", CLOUD_INTERVAL_MINUTES), float(CLOUD_INTERVAL_MINUTES)))
        if _has("cloud_scan_max"):
            _cloud["scan_max"] = max(1, int(_rf(getattr(payload, "cloud_scan_max", CLOUD_SCAN_MAX), float(CLOUD_SCAN_MAX))))
        if _has("cloud_min_size_gb"):
            _cloud["min_size_gb"] = max(0.0, _rf(getattr(payload, "cloud_min_size_gb", 2.0), 2.0))
        if _has("cloud_max_size_gb"):
            _cloud["max_size_gb"] = max(0.0, _rf(getattr(payload, "cloud_max_size_gb", 200.0), 200.0))
        if _has("cloud_min_age_days"):
            _cloud["min_age_days"] = max(0.0, _rf(getattr(payload, "cloud_min_age_days", 30.0), 30.0))
        if _has("cloud_exclude_paths"):
            _c_excl = getattr(payload, "cloud_exclude_paths", None)
            if isinstance(_c_excl, (list, tuple)):
                _cloud["exclude_paths"] = [str(p).strip() for p in _c_excl if str(p or "").strip()]
        if _has("cloud_exclude_tags"):
            _c_tags = getattr(payload, "cloud_exclude_tags", None)
            if isinstance(_c_tags, (list, tuple)):
                _cloud["exclude_tags"] = [str(t).strip() for t in _c_tags if str(t or "").strip()]
        if _has("cloud_upload_limit_mbps"):
            _cloud["upload_limit_mbps"] = max(0.0, _rf(getattr(payload, "cloud_upload_limit_mbps", 0.0), 0.0))
        if _has("cloud_verify"):
            _cloud["verify"] = str(getattr(payload, "cloud_verify", "size") or "size").strip() or "size"
        if _has("cloud_dry_run"):
            _cloud["dry_run"] = bool(getattr(payload, "cloud_dry_run", True))
        if _has("cloud_delete_local"):
            _cloud["delete_local"] = bool(getattr(payload, "cloud_delete_local", False))
        if _has("cloud_remove_torrent"):
            _cloud["remove_torrent"] = bool(getattr(payload, "cloud_remove_torrent", False))
        if _has("cloud_notify"):
            _cloud["notify"] = bool(getattr(payload, "cloud_notify", True))
        _cloud.setdefault("enabled", False)
        _cloud.setdefault("url", "http://192.168.0.61:12022")
        _cloud.setdefault("token", "")
        _cloud.setdefault("source_mount", "/quark")
        _cloud.setdefault("strm_mount", "/movie")
        _cloud.setdefault("library_root", "/movie")
        _cloud.setdefault("paths", [])
        _cloud.setdefault("target_template", CLOUD_TARGET_TEMPLATE)
        _cloud.setdefault("interval", float(CLOUD_INTERVAL_MINUTES))
        _cloud.setdefault("scan_max", CLOUD_SCAN_MAX)
        _cloud.setdefault("min_size_gb", 2.0)
        _cloud.setdefault("max_size_gb", 200.0)
        _cloud.setdefault("min_age_days", 30.0)
        _cloud.setdefault("exclude_paths", [])
        _cloud.setdefault("exclude_tags", [])
        _cloud.setdefault("upload_limit_mbps", 0.0)
        _cloud.setdefault("verify", "size")
        _cloud.setdefault("dry_run", True)
        _cloud.setdefault("delete_local", False)
        _cloud.setdefault("remove_torrent", False)
        _cloud.setdefault("notify", True)
        self._cloud_cfg = _cloud
        if getattr(self, "_cloud_engine", None) is not None:
            self._cloud_engine.set_cfg(dict(self._cloud_cfg))
        # ★ 19.16.95：「9kg」板块开关。payload 里没有这个字段（旧前端）→ **保持原值**，
        #   不能用默认 True 覆盖 —— 那等于用户关掉之后，随便谁保存一次设置又被打开。
        _r9 = getattr(payload, "rss9kg_enabled", None)
        if _has("rss9kg_enabled") and _r9 is not None:
            self._rss9kg_enabled = bool(_r9)
        self._save_config()
        self._apply_runtime_settings()
        self._refresh_scheduler()
        self._apply_task_traffic_limit(force=True)
        self._apply_seed_upload_limit(True)
        self._dbg(
            f"全局设置已更新:enabled={self._enabled} sidebar={self._show_sidebar_nav} "
            f"debug={self._debug_log} compact={self._compact_mode} "
            f"journal_keep={self._journal_keep} req_interval={self._request_interval}"
        )
        # ★ 保存响应也过脱敏闸：`_current_config()` 里带 iyuu_token / cloud_openlist_token，
        #   直接回显 = 前端每次保存都把明文再吃一遍（既有泄露面之一）。
        return _snapshot_response("设置已保存")

    def get_downloader_prefs(self) -> Response:
        """读取下载器(qBittorrent)全局参数 + 推荐值。"""
        downloader = self._get_downloader()
        if downloader is None:
            return Response(success=False, message="下载器不可用")
        prefs, error = downloader.get_app_preferences()
        if error:
            return Response(success=False, message=error)
        data = {
            "available": True,
            "downloader": getattr(downloader, "downloader_name", "qbittorrent"),
            "download_limit_kbps": self._bps_to_kbps(prefs.get("dl_limit")),
            "upload_limit_kbps": self._bps_to_kbps(prefs.get("up_limit")),
            "max_connec": prefs.get("max_connec"),
            "max_connec_per_torrent": prefs.get("max_connec_per_torrent"),
            "max_uploads": prefs.get("max_uploads"),
            "max_uploads_per_torrent": prefs.get("max_uploads_per_torrent"),
            "max_active_downloads": prefs.get("max_active_downloads"),
            "max_active_torrents": prefs.get("max_active_torrents"),
            "queueing_enabled": bool(prefs.get("queueing_enabled")),
            "save_path": prefs.get("save_path") or "",
            "temp_path": prefs.get("temp_path") or "",
            "temp_path_enabled": bool(prefs.get("temp_path_enabled")),
            "raw": prefs,
            "recommended": dict(DOWNLOADER_PREF_RECOMMENDED),
        }
        return Response(success=True, data=data)

    def update_downloader_prefs(self, payload: MagicFlowDownloaderPrefsPayload) -> Response:
        """写入下载器(qBittorrent)全局参数。"""
        downloader = self._get_downloader()
        if downloader is None:
            return Response(success=False, message="下载器不可用")
        target = {
            "dl_limit": self._kbps_to_bps(payload.download_limit_kbps),
            "up_limit": self._kbps_to_bps(payload.upload_limit_kbps),
            "max_connec": int(payload.max_connec),
            "max_connec_per_torrent": int(payload.max_connec_per_torrent),
            "max_uploads": int(payload.max_uploads),
            "max_uploads_per_torrent": int(payload.max_uploads_per_torrent),
            "max_active_downloads": int(payload.max_active_downloads),
            "max_active_torrents": int(payload.max_active_torrents),
            "queueing_enabled": bool(payload.queueing_enabled),
        }
        ok, error = downloader.set_app_preferences(target)
        if not ok:
            return Response(success=False, message=error or "写入失败")
        self._log(
            f"下载器全局参数已更新:下载限速={payload.download_limit_kbps}KB/s "
            f"上传限速={payload.upload_limit_kbps}KB/s 连接={payload.max_connec}/"
            f"{payload.max_connec_per_torrent} 上传连接={payload.max_uploads}/"
            f"{payload.max_uploads_per_torrent} 活动下载/种子={payload.max_active_downloads}/"
            f"{payload.max_active_torrents} 队列={payload.queueing_enabled}"
        )
        return Response(success=True, message="下载器参数已保存", data=self.get_downloader_prefs().data)

    def update_downloader_paths(self, payload: MagicFlowDownloaderPathsPayload) -> Response:
        """写入下载器(qBittorrent)全局路径。"""
        downloader = self._get_downloader()
        if downloader is None:
            return Response(success=False, message="下载器不可用")
        target = {
            "save_path": str(payload.save_path or "").strip(),
            "temp_path": str(payload.temp_path or "").strip(),
            "temp_path_enabled": bool(payload.temp_path_enabled),
        }
        ok, error = downloader.set_app_preferences(target)
        if not ok:
            return Response(success=False, message=error or "写入失败")
        self._log(
            f"下载器目录已更新:保存路径={target['save_path'] or '(空)'} "
            f"临时路径={target['temp_path'] or '(空)'} 启用临时={target['temp_path_enabled']}"
        )
        return Response(success=True, message="下载目录已保存", data=self.get_downloader_prefs().data)

    # ---------------------------------------------------------
    # API:默认任务模板 + 维护
    # ---------------------------------------------------------

    def get_defaults(self) -> Response:
        """读取「默认任务模板」。"""
        data = MagicFlowDefaultsPayload(**(getattr(self, "_defaults", {}) or {})).model_dump()
        return Response(success=True, data=data)

    def update_defaults(self, payload: MagicFlowDefaultsPayload) -> Response:
        """保存「默认任务模板」(仅用于新建任务时预填,不影响已存在任务)。"""
        self._defaults = payload.model_dump()
        self.save_data(key="defaults", value=dict(self._defaults))
        self._save_config()
        return Response(success=True, message="默认任务模板已保存", data=dict(self._defaults))

    # ---------------------------------------------------------
    # API:IYUU 云端辅种(可选)
    # ---------------------------------------------------------

    def _iyuu_enabled(self) -> bool:
        """IYUU 云端辅种是否启用(填了 Token 才算)。"""
        return bool(self._iyuu_client is not None and self._iyuu_client.enabled)

    def _build_iyuu_client(self, token: str) -> IyuuCloud:
        """构造 IYUU 云端客户端,并挂上「站点表 / sid_sha1」磁盘缓存(避免热重载后重复撞限流)。"""
        return IyuuCloud(
            token,
            logger=self._log,
            cache_loader=lambda: cache_get(self, "iyuu", "iyuu_cache", CACHE_TTL_REPORT),
            cache_saver=lambda cache: cache_set(self, "iyuu", "iyuu_cache", cache, CACHE_TTL_REPORT),
        )

    def get_iyuu_sites(self) -> Response:
        """列出 MoviePilot 已配置站点(供「IYUU 密钥表」)+ 当前 IYUU 设置。"""
        client = self._iyuu_client
        rows: List[Dict[str, Any]] = []
        try:
            from app.db.oper.site import SiteOper
            for site in SiteOper().list() or []:
                domain = str(getattr(site, "domain", "") or "")
                rows.append({
                    "id": getattr(site, "id", None),
                    "name": getattr(site, "name", "") or domain,
                    "domain": domain,
                    "url": getattr(site, "url", "") or "",
                    "is_active": bool(getattr(site, "is_active", True)),
                    "has_apikey": bool(str(getattr(site, "apikey", "") or "").strip()),
                    "has_cookie": bool(str(getattr(site, "cookie", "") or "").strip()),
                    "iyuu_sid": client.sid_by_domain(domain) if (client and client.enabled) else None,
                    # ★ 密钥不预填明文：只回 `***` + `<field>_set`，前端据此显示「已保存（留空则不修改）」。
                    "fill": mask_secret_fields(self._iyuu_sites.get(domain.lower(), {})),
                })
        except Exception as err:  # noqa: BLE001
            self._log(f"列出已配置站点失败:{err}", "warning")
        # ★ 出口统一脱敏（`token` 命中 SECRET_KEYS → `***` + `token_set`）。
        return Response(success=True, data=redact_secrets({
            "token_set": bool(self._iyuu_token),
            "token": self._iyuu_token,
            "enabled": self._iyuu_enabled(),
            "sites": sorted(rows, key=lambda r: str(r.get("name") or "")),
        }))

    def test_iyuu(self) -> Response:
        """测试已保存的 IYUU Token(拉一次账号信息)。"""
        if not self._iyuu_token:
            return Response(success=False, message="未填写 IYUU Token")
        probe = IyuuCloud(self._iyuu_token, logger=self._log)
        profile = probe.profile()
        if not profile:
            return Response(success=False, message="Token 无效或云端不可达")
        # ★ 云端 profile 原样回显有风险（可能带回 token 类字段）→ 统一过脱敏闸。
        return Response(success=True, message="Token 有效", data=redact_secrets({
            "id": profile.get("id"),
            "username": profile.get("username"),
            "sid": profile.get("sid"),
            "sites": len(probe.sites()),
        }))
