"""Emby 用户管理插件（CineCircuit 版）。

移植自 4Nest/MoviePilot-Plugins 的 Emby用户管理 v1.3.0。
- Emby 账号增删改查、密码、策略与媒体库权限：通过 CineCircuit 媒体服务器 Provider 调 Emby REST API。
- 本地用户、订阅明细与统计：读取 CineCircuit 配置数据库。
- 登录准入（白名单/黑名单/服务器限制/Emby 管理员限制）：CineCircuit 暂无登录拦截事件，
  本插件按策略计算每个用户的准入状态与原因并在页面展示（无法真正阻断登录）。
- 订阅审批：CineCircuit 暂无订阅拦截事件，审批队列通过页面手动提交申请，
  支持通过并提交订阅（CineCircuit 订阅 upsert 服务）、标记手动入库（写订阅历史）、拒绝、删除与清理历史。
"""

from __future__ import annotations

import json
import secrets
import threading
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

from app.modules.plugins.contracts import (
    PluginApiRequest,
    PluginBase,
    PluginContext,
)

from .manifest import manifest

PLUGIN_VERSION = "1.0.3"
NAMESPACE = "embyusermanager"
APPROVAL_DATA_KEY = "approval_requests"
CONFIG_OVERRIDE_KEY = "config_override"
MAX_APPROVAL_HISTORY = 200
MAX_OVERVIEW_CHARS = 500

DEFAULT_CONFIG: Dict[str, Any] = {
    "enabled": True,
    "allow_mode": "all",
    "whitelist": [],
    "blacklist": [],
    "allowed_servers": [],
    "allow_emby_admin": True,
    "subscribe_approval_enabled": False,
    "approval_bypass_users": [],
    "approval_notify_telegram": True,
    "approval_tg_chat_id": "",
}

LIST_KEYS = ("whitelist", "blacklist", "allowed_servers", "approval_bypass_users")
BOOL_KEYS = (
    "enabled",
    "allow_emby_admin",
    "subscribe_approval_enabled",
    "approval_notify_telegram",
)
APPROVAL_LOCK = threading.RLock()

API_ACTIONS = (
    "overview",
    "emby_user",
    "emby_user_create",
    "emby_user_update",
    "user_status",
    "user_access_list",
    "config",
    "user_subscribes",
    "user_delete",
    "approvals",
    "approval_action",
    "approval_clear",
    "approval_create",
)


# ---------------------------------------------------------------------------
# 通用工具
# ---------------------------------------------------------------------------


def _to_bool(value: Any, default: bool = False) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    if isinstance(value, str):
        text = value.strip().lower()
        if text in {"1", "true", "yes", "on", "是", "启用"}:
            return True
        if text in {"0", "false", "no", "off", "否", "停用", ""}:
            return False
    if value is None:
        return default
    return bool(value)


def _normalize_string_list(values: Any) -> List[str]:
    """将输入归一化为去重非空字符串列表。"""
    if isinstance(values, str):
        raw_items = [part.strip() for part in values.replace("\n", ",").split(",")]
    elif isinstance(values, (list, tuple, set)):
        raw_items = [str(item).strip() for item in values if item is not None]
    else:
        return []
    result: List[str] = []
    for item in raw_items:
        if item and item not in result:
            result.append(item)
    return result


def _now_str() -> str:
    return time.strftime("%Y-%m-%d %H:%M:%S", time.localtime())


def _now_epoch() -> int:
    return int(time.time())


def _safe_int(value: Any) -> Optional[int]:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _safe_float(value: Any) -> Optional[float]:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _normalize_media_type_value(raw_type: Any) -> str:
    """将媒体类型归一化为 CineCircuit 取值：'movie' / 'tv'。"""
    text = str(raw_type or "").strip().lower()
    if text in {"movie", "film", "电影", "movies", "mov"}:
        return "movie"
    return "tv"


def _approval_dedup_key(record: Dict[str, Any]) -> str:
    mtype = _normalize_media_type_value(record.get("type"))
    season_part = (
        f"S{record.get('season')}"
        if mtype == "tv" and record.get("season") is not None
        else "M"
    )
    if record.get("tmdbid"):
        return f"tmdb:{record['tmdbid']}:{season_part}"
    if record.get("doubanid"):
        return f"douban:{record['doubanid']}:{season_part}"
    if record.get("bangumiid"):
        return f"bangumi:{record['bangumiid']}:{season_part}"
    if record.get("anilistid"):
        return f"anilist:{record['anilistid']}:{season_part}"
    if record.get("media_source") and record.get("media_id"):
        return f"{record['media_source']}:{record['media_id']}:{season_part}"
    if record.get("mediaid"):
        return f"raw:{record['mediaid']}:{season_part}"
    return f"title:{str(record.get('title') or '').strip().lower()}:{record.get('year') or ''}:{season_part}"


def _format_approval_message(record: Dict[str, Any]) -> Tuple[str, str]:
    """生成订阅审批通知标题与正文（与原插件保持一致的文案结构）。"""
    status = str(record.get("status") or "pending")
    username = str(record.get("username") or "-").strip()
    title = str(record.get("title") or "未知媒体").strip()
    year = str(record.get("year") or "").strip()
    content_line = f"{title} ({year})" if year else title
    mtype_val = _normalize_media_type_value(record.get("type"))
    type_display = "剧集" if mtype_val == "tv" else "电影"
    season = _safe_int(record.get("season"))
    vote = _safe_float(record.get("vote"))
    overview = str(record.get("overview") or "").strip()
    actor = str(record.get("handled_by") or "").strip()
    actor_suffix = f"（操作人：{actor}）" if actor else ""

    lines: List[str] = [
        "",
        f"👤 申请人：{username}",
        f"📌 内容：{content_line}",
        f"📦 类型：{type_display}",
    ]
    if mtype_val == "tv" and season is not None:
        lines.append(f"🧩 季度：第 {season} 季")
    if vote is not None and vote > 0:
        lines.append(f"⭐ 评分：{round(vote, 1)}")

    if overview:
        trimmed = overview if len(overview) <= 340 else overview[:339].rstrip() + "…"
        lines.extend(["", "📝 简介：", trimmed])

    if status == "approved":
        sub_id = record.get("subscribe_id")
        sub_part = f" #{sub_id}" if sub_id else ""
        footer = f"✅ 已通过并提交订阅{sub_part}{actor_suffix}"
    elif status == "manual":
        footer = f"📦 已标记手动入库{actor_suffix}"
    elif status == "rejected":
        footer = f"❌ 已拒绝申请{actor_suffix}"
    else:
        footer = "⚠️ 通过后将立即提交到 CineCircuit 订阅。"
    lines.extend(["", footer])
    return "🔔 新订阅审批", "\n".join(lines)


def _build_policy_updates_from_payload(payload: dict) -> Dict[str, Any]:
    """从前端提交的字典中提取需要写入 Emby Policy 的标准字段。"""
    policy: Dict[str, Any] = {}
    raw_policy = payload.get("policy") if isinstance(payload.get("policy"), dict) else payload

    field_mapping = (
        ("is_admin", "IsAdministrator", bool),
        ("IsAdministrator", "IsAdministrator", bool),
        ("is_disabled", "IsDisabled", bool),
        ("IsDisabled", "IsDisabled", bool),
        ("is_hidden", "IsHidden", bool),
        ("IsHidden", "IsHidden", bool),
        ("enable_all_folders", "EnableAllFolders", bool),
        ("EnableAllFolders", "EnableAllFolders", bool),
        ("enable_remote_access", "EnableRemoteAccess", bool),
        ("EnableRemoteAccess", "EnableRemoteAccess", bool),
        ("enable_downloading", "EnableContentDownloading", bool),
        ("EnableContentDownloading", "EnableContentDownloading", bool),
        ("enable_video_transcoding", "EnableVideoPlaybackTranscoding", bool),
        ("EnableVideoPlaybackTranscoding", "EnableVideoPlaybackTranscoding", bool),
        ("enable_audio_transcoding", "EnableAudioPlaybackTranscoding", bool),
        ("EnableAudioPlaybackTranscoding", "EnableAudioPlaybackTranscoding", bool),
    )
    for src_key, target_key, caster in field_mapping:
        if src_key in raw_policy and raw_policy[src_key] is not None:
            policy[target_key] = caster(raw_policy[src_key])

    for folders_key in ("enabled_folders", "EnabledFolders"):
        if folders_key in raw_policy and raw_policy[folders_key] is not None:
            policy["EnabledFolders"] = _normalize_string_list(raw_policy[folders_key])

    for limit_key in ("simultaneous_stream_limit", "SimultaneousStreamLimit"):
        if limit_key in raw_policy and raw_policy[limit_key] is not None:
            try:
                policy["SimultaneousStreamLimit"] = max(0, int(raw_policy[limit_key]))
            except (TypeError, ValueError):
                pass
    return policy


# ---------------------------------------------------------------------------
# 配置归一化与读取
# ---------------------------------------------------------------------------


def _normalize_config(raw: Any) -> Dict[str, Any]:
    cfg = dict(DEFAULT_CONFIG)
    cfg["whitelist"] = []
    cfg["blacklist"] = []
    cfg["allowed_servers"] = []
    cfg["approval_bypass_users"] = []
    if not isinstance(raw, dict):
        return cfg
    for key in BOOL_KEYS:
        if key in raw:
            cfg[key] = _to_bool(raw.get(key), bool(DEFAULT_CONFIG[key]))
    mode = str(raw.get("allow_mode") or "all").strip().lower()
    if mode not in {"all", "whitelist", "blacklist"}:
        mode = "all"
    cfg["allow_mode"] = mode
    for key in LIST_KEYS:
        cfg[key] = _normalize_string_list(raw.get(key))
    cfg["approval_tg_chat_id"] = str(raw.get("approval_tg_chat_id") or "").strip()
    return cfg


def _effective_config(context: Any) -> Dict[str, Any]:
    state = context.state.scoped(NAMESPACE)
    normalized = _normalize_config(dict(context.config or {}))
    doc = state.get(CONFIG_OVERRIDE_KEY)
    if isinstance(doc, dict):
        base = doc.get("base") if isinstance(doc.get("base"), dict) else {}
        values = doc.get("values") if isinstance(doc.get("values"), dict) else {}
        merged = dict(normalized)
        for key, value in values.items():
            if key in base and normalized.get(key) != base.get(key):
                # 插件配置页的值在页面保存后被修改，优先使用插件配置页的新值
                continue
            merged[key] = value
        return _normalize_config(merged)
    return normalized


def _save_config(context: Any, new_values: Dict[str, Any]) -> Dict[str, Any]:
    state = context.state.scoped(NAMESPACE)
    base = _normalize_config(dict(context.config or {}))
    merged = _effective_config(context)
    merged.update(new_values or {})
    values = _normalize_config(merged)
    state.set(CONFIG_OVERRIDE_KEY, {"base": base, "values": values})
    return values


# ---------------------------------------------------------------------------
# 审批单存储（context.state，持久化跨调用）
# ---------------------------------------------------------------------------


def _load_approvals(state: Any) -> List[Dict[str, Any]]:
    raw = state.get(APPROVAL_DATA_KEY)
    if not isinstance(raw, list):
        return []
    items = [dict(item) for item in raw if isinstance(item, dict) and item.get("id")]
    items.sort(key=lambda x: str(x.get("created_at") or ""), reverse=True)
    return items


def _save_approvals(state: Any, items: List[Dict[str, Any]]) -> None:
    pending = [item for item in items if item.get("status") == "pending"]
    handled = [item for item in items if item.get("status") != "pending"]
    pending.sort(key=lambda x: str(x.get("created_at") or ""), reverse=True)
    handled.sort(
        key=lambda x: str(x.get("handled_at") or x.get("created_at") or ""), reverse=True
    )
    merged = pending + handled[:MAX_APPROVAL_HISTORY]
    merged.sort(key=lambda x: str(x.get("created_at") or ""), reverse=True)
    state.set(APPROVAL_DATA_KEY, merged)


# ---------------------------------------------------------------------------
# CineCircuit 内部服务访问（延迟导入，便于本地测试替换）
# ---------------------------------------------------------------------------


def _config_service() -> Any:
    from app.modules.config.service import ConfigService

    return ConfigService()


def _db_query(cfg: Any, sql: str, params: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
    from sqlalchemy import text

    with cfg.session_factory() as session:
        rows = session.execute(text(sql), params or {}).mappings().all()
        return [dict(row) for row in rows]


def _db_exec(cfg: Any, sql: str, params: Optional[Dict[str, Any]] = None) -> int:
    from sqlalchemy import text

    with cfg.session_factory() as session:
        result = session.execute(text(sql), params or {})
        session.commit()
        return int(result.rowcount or 0)


def _local_users(cfg: Any) -> List[Dict[str, Any]]:
    rows = _db_query(cfg, "SELECT id, username, is_admin, enabled FROM users ORDER BY id")
    result = []
    for row in rows:
        result.append(
            {
                "id": _safe_int(row.get("id")) or 0,
                "username": str(row.get("username") or "").strip(),
                "is_admin": bool(row.get("is_admin")),
                "enabled": bool(row.get("enabled")),
            }
        )
    return result


def _first_admin_name(cfg: Any, users: Optional[List[Dict[str, Any]]] = None) -> str:
    for user in users if users is not None else _local_users(cfg):
        if user["is_admin"] and user["username"]:
            return user["username"]
    return "admin"


def _parse_json_dict(value: Any) -> Dict[str, Any]:
    if isinstance(value, dict):
        return value
    if isinstance(value, (bytes, bytearray)):
        try:
            value = value.decode("utf-8", errors="replace")
        except Exception:
            return {}
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        except ValueError:
            return {}
    return {}


def _subscription_rows(cfg: Any) -> List[Dict[str, Any]]:
    rows = _db_query(
        cfg,
        "SELECT id, media_type, season_key, identity_title_key, identity_year, "
        "identity_source_key, identity_source_id, user_payload, state, enabled, "
        "created_at, last_update FROM subscriptions",
    )
    for row in rows:
        row["payload"] = _parse_json_dict(row.get("user_payload"))
    return rows


def _subscriptions_of_user(cfg: Any, username: str, user_id: Optional[int]) -> List[Dict[str, Any]]:
    result = []
    for row in _subscription_rows(cfg):
        payload = row["payload"]
        owner_id = _safe_int(payload.get("owner_user_id"))
        name = str(payload.get("username") or "").strip()
        if name:
            match = name == username
        else:
            match = user_id is not None and owner_id == user_id
        if match:
            result.append(row)
    return result


def _emby_servers(cfg: Any) -> List[Dict[str, Any]]:
    data = cfg.get_media_servers(redact=False) or {}
    result: List[Dict[str, Any]] = []
    for item in data.get("items") or []:
        if not isinstance(item, dict) or not item.get("enabled", True):
            continue
        provider = str(item.get("provider") or item.get("type") or "").strip().lower()
        if provider != "emby":
            continue
        result.append(item)
    return result


def _server_name(server: Dict[str, Any]) -> str:
    return str(server.get("name") or server.get("uid") or "").strip() or str(server.get("uid") or "")


def _new_provider(server: Dict[str, Any]) -> Any:
    from app.modules.media_server_providers.registry import media_server_provider_registry

    return media_server_provider_registry.create(server, strip_api_key=False)


def _parse_emby_user(item: Dict[str, Any]) -> Dict[str, Any]:
    policy = item.get("Policy") if isinstance(item.get("Policy"), dict) else {}
    return {
        "id": str(item.get("Id") or item.get("id") or ""),
        "name": str(item.get("Name") or item.get("name") or "").strip(),
        "is_admin": bool(policy.get("IsAdministrator", False)),
        "is_disabled": bool(policy.get("IsDisabled", False)),
        "is_hidden": bool(policy.get("IsHidden", True)),
        "enable_all_folders": bool(policy.get("EnableAllFolders", True)),
        "enabled_folders": [
            str(fid) for fid in (policy.get("EnabledFolders") or []) if fid is not None
        ],
        "enable_remote_access": bool(policy.get("EnableRemoteAccess", True)),
        "enable_downloading": bool(policy.get("EnableContentDownloading", True)),
        "enable_video_transcoding": bool(policy.get("EnableVideoPlaybackTranscoding", True)),
        "enable_audio_transcoding": bool(policy.get("EnableAudioPlaybackTranscoding", True)),
        "simultaneous_stream_limit": int(policy.get("SimultaneousStreamLimit") or 0),
        "has_password": bool(item.get("HasPassword", False)),
        "last_login_date": item.get("LastLoginDate"),
        "last_activity_date": item.get("LastActivityDate"),
    }


async def _emby_folders(provider: Any) -> List[Dict[str, str]]:
    folders: List[Dict[str, str]] = []
    try:
        async with provider.client(timeout=10) as client:
            response = await client.get(
                "/Library/VirtualFolders", params=provider.params, headers=provider.headers
            )
            response.raise_for_status()
            raw = response.json()
    except Exception:
        return folders
    if not isinstance(raw, list):
        return folders
    for folder in raw:
        if not isinstance(folder, dict):
            continue
        name = str(folder.get("Name") or "").strip()
        folder_id = str(
            folder.get("ItemId") or folder.get("Guid") or folder.get("Id") or ""
        ).strip()
        if not name or not folder_id:
            continue
        folders.append(
            {
                "id": folder_id,
                "raw_id": str(folder.get("Id") or folder.get("ItemId") or ""),
                "name": name,
            }
        )
    return folders


async def _server_snapshot(server: Dict[str, Any]) -> Dict[str, Any]:
    name = _server_name(server)
    snapshot: Dict[str, Any] = {
        "name": name,
        "users": [],
        "folders": [],
        "error": "",
    }
    try:
        provider = _new_provider(server)
    except Exception as exc:  # noqa: BLE001
        snapshot["error"] = f"初始化 Emby 提供者失败：{exc}"
        return snapshot
    try:
        raw_users = await provider.list_users()
        snapshot["users"] = [
            _parse_emby_user(item) for item in (raw_users or []) if isinstance(item, dict)
        ]
    except Exception as exc:  # noqa: BLE001
        snapshot["error"] = f"获取 Emby 用户列表失败：{exc}"
    snapshot["folders"] = await _emby_folders(provider)
    return snapshot


def _resolve_server(servers: List[Dict[str, Any]], name: Optional[str] = None) -> Optional[Dict[str, Any]]:
    if name:
        for server in servers:
            if _server_name(server) == name:
                return server
        return None
    return servers[0] if servers else None


def _compute_access_status(
    cfg: Dict[str, Any],
    username: str,
    is_active: bool,
    emby_is_admin: bool,
    emby_is_disabled: bool,
    emby_servers: List[str],
) -> Tuple[str, str]:
    """计算某个用户的综合登录准入状态与原因说明。"""
    if not is_active:
        return "disabled", "已在 CineCircuit 中禁用"
    if emby_is_disabled:
        return "disabled", "在 Emby 媒体服务器中已被禁用"
    if not cfg["enabled"]:
        return "allowed", "准入管控未开启（默认允许）"
    if cfg["allowed_servers"] and emby_servers:
        if not any(server in cfg["allowed_servers"] for server in emby_servers):
            return "blocked", "所属 Emby 服务器未开放登录"
    if not cfg["allow_emby_admin"] and emby_is_admin:
        return "blocked", "已禁止 Emby 管理员账号登录"
    if cfg["allow_mode"] == "whitelist":
        if username in cfg["whitelist"]:
            return "allowed", "白名单允许登录"
        return "blocked", "不在登录白名单中"
    if cfg["allow_mode"] == "blacklist":
        if username in cfg["blacklist"]:
            return "blocked", "已在登录黑名单中"
        return "allowed", "允许登录"
    return "allowed", "允许登录"


# ---------------------------------------------------------------------------
# 插件类
# ---------------------------------------------------------------------------


class EmbyUserManagerPlugin(PluginBase):
    """Emby 用户管理插件：Emby 账号管理、登录准入策略与订阅审批。"""

    manifest = manifest
    disabled_read_actions = (
        "overview",
        "emby_user",
        "config",
        "user_subscribes",
        "approvals",
    )
    api_action_timeouts = {
        "overview": 60,
        "emby_user": 30,
        "emby_user_create": 40,
        "emby_user_update": 40,
        "user_status": 20,
        "user_access_list": 20,
        "config": 20,
        "user_subscribes": 20,
        "user_delete": 60,
        "approvals": 20,
        "approval_action": 90,
        "approval_clear": 20,
        "approval_create": 20,
    }

    def __init__(self) -> None:
        pass

    # ------------------------- 入口 -------------------------

    async def run(self, context: Any) -> Dict[str, Any]:
        return {"status": "completed", "message": "Emby 用户管理无定时任务"}

    async def handle_api(self, request: Any, context: Any) -> Dict[str, Any]:
        action = str(getattr(request, "action", "") or "").strip().lower()
        if action not in API_ACTIONS:
            raise KeyError(action)
        payload = getattr(request, "payload", None)
        if not isinstance(payload, dict):
            payload = {}
        query = getattr(request, "query", None)
        if not isinstance(query, dict):
            query = {}
        method = str(getattr(request, "method", "GET") or "GET").upper()
        handler = getattr(self, f"api_{action}")
        try:
            return await handler(context, payload, query, method)
        except Exception as exc:  # noqa: BLE001
            context.logger.error(f"Emby 用户管理接口 {action} 执行失败：{exc}")
            return {"success": False, "message": f"{type(exc).__name__}: {exc}"}

    # ------------------------- 概览 -------------------------

    async def api_overview(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        cfg_service = _config_service()
        cfg = _effective_config(context)
        servers = _emby_servers(cfg_service)

        server_list: List[Dict[str, Any]] = []
        emby_user_map: Dict[str, Dict[str, Any]] = {}
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)

        for server in servers:
            snapshot = await _server_snapshot(server)
            server_name = snapshot["name"]
            raw_users = snapshot["users"]
            folders = snapshot["folders"]
            entry: Dict[str, Any] = {
                "name": server_name,
                "user_count": len(raw_users),
                "folders": folders,
                "users": [{"id": u["id"], "name": u["name"]} for u in raw_users if u["id"] and u["name"]],
            }
            if snapshot["error"]:
                entry["error"] = snapshot["error"]
            server_list.append(entry)
            for item in raw_users:
                uname = item["name"]
                if not uname or uname == superuser:
                    continue
                merged = emby_user_map.setdefault(
                    uname,
                    {
                        "username": uname,
                        "emby_id": "",
                        "emby_servers": [],
                        "emby_is_admin": False,
                        "emby_is_disabled": False,
                        "has_password": False,
                        "last_login_date": None,
                        "last_activity_date": None,
                        "server_accounts": {},
                    },
                )
                if server_name not in merged["emby_servers"]:
                    merged["emby_servers"].append(server_name)
                if not merged["emby_id"] and item["id"]:
                    merged["emby_id"] = item["id"]
                merged["emby_is_admin"] = bool(merged["emby_is_admin"] or item["is_admin"])
                if len(merged["emby_servers"]) > 1:
                    merged["emby_is_disabled"] = bool(
                        merged["emby_is_disabled"] and item["is_disabled"]
                    )
                else:
                    merged["emby_is_disabled"] = bool(item["is_disabled"])
                merged["has_password"] = bool(merged["has_password"] or item["has_password"])
                merged["server_accounts"][server_name] = {
                    "server": server_name,
                    "user_id": item["id"],
                    "name": uname,
                    "has_password": item["has_password"],
                    "is_admin": item["is_admin"],
                    "is_disabled": item["is_disabled"],
                    "is_hidden": item["is_hidden"],
                    "enable_all_folders": item["enable_all_folders"],
                    "enabled_folders": item["enabled_folders"],
                    "enable_remote_access": item["enable_remote_access"],
                    "enable_downloading": item["enable_downloading"],
                    "enable_video_transcoding": item["enable_video_transcoding"],
                    "enable_audio_transcoding": item["enable_audio_transcoding"],
                    "simultaneous_stream_limit": item["simultaneous_stream_limit"],
                }
                for label, key in (
                    ("last_login_date", "last_login_date"),
                    ("last_activity_date", "last_activity_date"),
                ):
                    value = item.get(key)
                    if value and (
                        not merged[key] or str(value) > str(merged[key])
                    ):
                        merged[key] = value

        mp_users = {
            user["username"]: user
            for user in local_users
            if user["username"] and user["username"] != superuser and not user["is_admin"]
        }
        user_id_to_name = {user["id"]: user["username"] for user in local_users}

        sub_counts: Dict[str, Dict[str, int]] = {}
        for row in _subscription_rows(cfg_service):
            payload_data = row["payload"]
            owner = str(payload_data.get("username") or "").strip()
            if not owner:
                owner = user_id_to_name.get(_safe_int(payload_data.get("owner_user_id")) or 0, "")
            if not owner or owner == superuser:
                continue
            counts = sub_counts.setdefault(owner, {"movie": 0, "tv": 0, "total": 0})
            if str(row.get("media_type") or "").lower() == "movie":
                counts["movie"] += 1
            else:
                counts["tv"] += 1
            counts["total"] += 1

        state = context.state.scoped(NAMESPACE)
        approvals = _load_approvals(state)
        pending_by_user: Dict[str, int] = {}
        pending_approval_count = 0
        for req in approvals:
            if req.get("status") == "pending":
                pending_approval_count += 1
                owner = str(req.get("username") or "").strip()
                if owner and owner != superuser:
                    pending_by_user[owner] = pending_by_user.get(owner, 0) + 1

        all_usernames = sorted(
            set(emby_user_map.keys())
            | set(mp_users.keys())
            | set(sub_counts.keys())
            | set(pending_by_user.keys())
        )
        users_payload: List[Dict[str, Any]] = []
        allowed_count = 0
        total_sub_count = 0
        for uname in all_usernames:
            emby_info = emby_user_map.get(uname, {})
            mp_user = mp_users.get(uname)
            counts = sub_counts.get(uname, {"movie": 0, "tv": 0, "total": 0})
            is_active = bool(mp_user["enabled"]) if mp_user is not None else True
            emby_is_admin = bool(emby_info.get("emby_is_admin", False))
            emby_is_disabled = bool(emby_info.get("emby_is_disabled", False))
            emby_servers = list(emby_info.get("emby_servers") or [])
            access_status, access_reason = _compute_access_status(
                cfg,
                uname,
                is_active,
                emby_is_admin,
                emby_is_disabled,
                emby_servers,
            )
            if access_status == "allowed":
                allowed_count += 1
            total_sub_count += counts["total"]
            users_payload.append(
                {
                    "username": uname,
                    "user_id": mp_user["id"] if mp_user else None,
                    "registered_in_mp": mp_user is not None,
                    "is_active": is_active,
                    "emby_id": emby_info.get("emby_id") or "",
                    "emby_servers": emby_servers,
                    "emby_is_admin": emby_is_admin,
                    "emby_is_disabled": emby_is_disabled,
                    "has_password": bool(emby_info.get("has_password", False)),
                    "server_accounts": emby_info.get("server_accounts") or {},
                    "last_login_date": emby_info.get("last_login_date"),
                    "last_activity_date": emby_info.get("last_activity_date"),
                    "movie_sub_count": counts["movie"],
                    "tv_sub_count": counts["tv"],
                    "total_sub_count": counts["total"],
                    "pending_sub_count": pending_by_user.get(uname, 0),
                    "in_whitelist": uname in cfg["whitelist"],
                    "in_blacklist": uname in cfg["blacklist"],
                    "in_approval_bypass": uname in cfg["approval_bypass_users"],
                    "access_status": access_status,
                    "access_reason": access_reason,
                }
            )

        return {
            "success": True,
            "message": "",
            "data": {
                "config": cfg,
                "servers": server_list,
                "stats": {
                    "emby_user_count": len(emby_user_map),
                    "mp_registered_count": len(mp_users),
                    "allowed_user_count": allowed_count,
                    "total_subscribe_count": total_sub_count,
                    "pending_approval_count": pending_approval_count,
                },
                "users": users_payload,
                "approvals": approvals,
                "platform_notes": [
                    "CineCircuit 暂无登录拦截事件：准入策略仅在本页面计算并展示，不会真正阻断客户端登录。",
                    "CineCircuit 暂无订阅拦截事件：审批申请需在页面手动提交；审批通过后直接写入 CineCircuit 订阅。",
                ],
            },
        }

    # ------------------------- Emby 用户详情/创建/更新 -------------------------

    async def api_emby_user(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        cfg_service = _config_service()
        servers = _emby_servers(cfg_service)
        server_name = str(query.get("server") or "").strip() or None
        user_id = str(query.get("user_id") or "").strip()
        if not user_id:
            return {"success": False, "message": "缺少 Emby 用户 ID"}
        server = _resolve_server(servers, server_name)
        if not server:
            return {"success": False, "message": "未找到可用的 Emby 媒体服务器实例"}
        resolved_name = _server_name(server)
        try:
            provider = _new_provider(server)
            detail = await provider.get_user(user_id)
        except Exception as exc:  # noqa: BLE001
            return {"success": False, "message": f"查询 Emby 用户详情失败：{exc}"}
        if not detail:
            return {"success": False, "message": "未查询到指定的 Emby 用户"}
        policy = detail.get("Policy") if isinstance(detail.get("Policy"), dict) else {}
        folders = await _emby_folders(provider)
        return {
            "success": True,
            "message": "",
            "data": {
                "server": resolved_name,
                "user_id": str(detail.get("Id") or user_id),
                "username": str(detail.get("Name") or ""),
                "has_password": bool(detail.get("HasPassword")),
                "last_login_date": detail.get("LastLoginDate"),
                "last_activity_date": detail.get("LastActivityDate"),
                "policy": {
                    "is_admin": bool(policy.get("IsAdministrator", False)),
                    "is_disabled": bool(policy.get("IsDisabled", False)),
                    "is_hidden": bool(policy.get("IsHidden", True)),
                    "enable_all_folders": bool(policy.get("EnableAllFolders", True)),
                    "enabled_folders": [
                        str(fid) for fid in (policy.get("EnabledFolders") or []) if fid is not None
                    ],
                    "enable_remote_access": bool(policy.get("EnableRemoteAccess", True)),
                    "enable_downloading": bool(policy.get("EnableContentDownloading", True)),
                    "enable_video_transcoding": bool(
                        policy.get("EnableVideoPlaybackTranscoding", True)
                    ),
                    "enable_audio_transcoding": bool(
                        policy.get("EnableAudioPlaybackTranscoding", True)
                    ),
                    "simultaneous_stream_limit": int(policy.get("SimultaneousStreamLimit") or 0),
                },
                "folders": folders,
            },
        }

    async def api_emby_user_create(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        data = payload or {}
        username = str(data.get("username") or "").strip()
        if not username:
            return {"success": False, "message": "用户名不能为空"}
        cfg_service = _config_service()
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)
        if username == superuser:
            return {
                "success": False,
                "message": f"不允许创建与 CineCircuit 管理员 ({superuser}) 同名的账号",
            }

        servers = _emby_servers(cfg_service)
        server_name = str(data.get("server") or "").strip() or None
        server = _resolve_server(servers, server_name)
        if not server:
            return {"success": False, "message": "未找到可用的 Emby 媒体服务器实例"}
        resolved_name = _server_name(server)

        raw_password = data.get("password")
        generated_password = not str(raw_password or "").strip()
        password_str = (
            secrets.token_urlsafe(12) if generated_password else str(raw_password).strip()
        )
        copy_from_user_id = str(data.get("copy_from_user_id") or "").strip() or None
        policy_updates = _build_policy_updates_from_payload(data)

        try:
            provider = _new_provider(server)
        except Exception as exc:  # noqa: BLE001
            return {"success": False, "message": f"初始化 Emby 提供者失败：{exc}"}
        try:
            created = await provider.create_user(username)
        except Exception as exc:  # noqa: BLE001
            return {"success": False, "message": f"创建 Emby 用户失败：{exc}"}
        if not isinstance(created, dict):
            created = {}
        new_user_id = str(created.get("Id") or created.get("id") or "").strip()
        if not new_user_id:
            return {"success": False, "message": "创建 Emby 用户失败：未返回用户 ID"}

        policy: Dict[str, Any] = {}
        if copy_from_user_id:
            try:
                source = await provider.get_user(copy_from_user_id)
                if isinstance(source, dict) and isinstance(source.get("Policy"), dict):
                    policy.update(source["Policy"])
            except Exception as exc:  # noqa: BLE001
                context.logger.warning(f"复制 Emby 用户策略失败（{copy_from_user_id}）：{exc}")
        policy.update(policy_updates)
        try:
            if policy:
                await provider.update_user_policy(new_user_id, policy)
            await provider.reset_password(new_user_id, password_str)
        except Exception as exc:  # noqa: BLE001
            return {"success": False, "message": f"初始化 Emby 用户策略/密码失败：{exc}"}

        cfg = _effective_config(context)
        updates: Dict[str, Any] = {}
        if _to_bool(data.get("add_to_whitelist")) and username not in cfg["whitelist"]:
            updates["whitelist"] = [*cfg["whitelist"], username]
        if _to_bool(data.get("add_to_approval_bypass")) and username not in cfg["approval_bypass_users"]:
            updates["approval_bypass_users"] = [*cfg["approval_bypass_users"], username]
        if updates:
            _save_config(context, updates)

        return {
            "success": True,
            "message": f"已在 {resolved_name} 创建 Emby 用户 {username}",
            "data": {
                "server": resolved_name,
                "user_id": new_user_id,
                "username": username,
                "password": password_str,
                "generated_password": generated_password,
            },
        }

    async def api_emby_user_update(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        data = payload or {}
        cfg_service = _config_service()
        servers = _emby_servers(cfg_service)
        server_name = str(data.get("server") or "").strip() or None
        user_id = str(data.get("user_id") or "").strip()
        old_username = str(data.get("username") or "").strip()
        new_username = str(data.get("new_username") or old_username).strip()
        if not user_id:
            return {"success": False, "message": "缺少 Emby 用户 ID"}
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)
        if new_username == superuser:
            return {
                "success": False,
                "message": f"不允许将用户名修改为 CineCircuit 管理员 ({superuser})",
            }
        server = _resolve_server(servers, server_name)
        if not server:
            return {"success": False, "message": "未找到可用的 Emby 媒体服务器实例"}
        resolved_name = _server_name(server)
        try:
            provider = _new_provider(server)
        except Exception as exc:  # noqa: BLE001
            return {"success": False, "message": f"初始化 Emby 提供者失败：{exc}"}

        effective_username = old_username
        if new_username and old_username and new_username != old_username:
            try:
                current = await provider.get_user(user_id)
                if not isinstance(current, dict) or not current:
                    return {"success": False, "message": "未查询到指定的 Emby 用户"}
                current["Name"] = new_username
                await provider.update_user(user_id, current)
            except Exception as exc:  # noqa: BLE001
                return {"success": False, "message": f"修改 Emby 用户名失败：{exc}"}
            self._migrate_local_username(context, cfg_service, old_username, new_username)
            effective_username = new_username

        if _to_bool(data.get("change_password")):
            new_pw = str(data.get("new_password") or "").strip()
            # 空密码时自动生成随机密码，与创建用户行为保持一致，避免误置空密码。
            if not new_pw:
                new_pw = secrets.token_urlsafe(12)
            try:
                await provider.reset_password(user_id, new_pw)
            except Exception as exc:  # noqa: BLE001
                return {"success": False, "message": f"修改 Emby 密码失败：{exc}"}

        policy_updates = _build_policy_updates_from_payload(data)
        if policy_updates:
            try:
                current = await provider.get_user(user_id)
                policy = {}
                if isinstance(current, dict) and isinstance(current.get("Policy"), dict):
                    policy.update(current["Policy"])
                policy.update(policy_updates)
                await provider.update_user_policy(user_id, policy)
            except Exception as exc:  # noqa: BLE001
                return {"success": False, "message": f"更新 Emby 用户策略失败：{exc}"}

        if "mp_is_active" in data and data["mp_is_active"] is not None and effective_username:
            mp_active = _to_bool(data["mp_is_active"])
            self._set_local_user_active(cfg_service, local_users, effective_username, mp_active)

        return {
            "success": True,
            "message": f"已更新 Emby 用户 {effective_username or user_id}",
            "data": {"server": resolved_name, "username": effective_username},
        }

    # ------------------------- 本地状态与名单 -------------------------

    def _set_local_user_active(
        self,
        cfg_service: Any,
        local_users: List[Dict[str, Any]],
        username: str,
        is_active: bool,
    ) -> None:
        from datetime import datetime

        user = next((u for u in local_users if u["username"] == username), None)
        if user:
            if user["is_admin"]:
                return
            _db_exec(
                cfg_service,
                "UPDATE users SET enabled = :enabled WHERE id = :id",
                {"enabled": bool(is_active), "id": user["id"]},
            )
        elif not is_active:
            _db_exec(
                cfg_service,
                "INSERT INTO users (username, password_hash, is_admin, enabled, created_at) "
                "VALUES (:username, :password_hash, :is_admin, :enabled, :created_at)",
                {
                    "username": username,
                    "password_hash": "!disabled:" + secrets.token_hex(16),
                    "is_admin": False,
                    "enabled": False,
                    "created_at": datetime.now(),
                },
            )

    async def api_user_status(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        data = payload or {}
        username = str(data.get("username") or "").strip()
        cfg_service = _config_service()
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)
        if not username or username == superuser:
            return {"success": False, "message": "非法的用户名"}
        existing = next((u for u in local_users if u["username"] == username), None)
        if existing and existing["is_admin"]:
            return {"success": False, "message": "不允许修改管理员状态"}
        is_active = _to_bool(data.get("is_active", True))
        self._set_local_user_active(cfg_service, local_users, username, is_active)
        label = "已启用" if is_active else "已禁用"
        return {"success": True, "message": f"用户 {username} {label}"}

    async def api_user_access_list(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        data = payload or {}
        username = str(data.get("username") or "").strip()
        list_type = str(data.get("list_type") or "").strip().lower()
        action = str(data.get("action") or "add").strip().lower()
        cfg_service = _config_service()
        superuser = _first_admin_name(cfg_service)
        if not username or username == superuser:
            return {"success": False, "message": "非法的用户名"}
        if list_type not in {"whitelist", "blacklist", "approval_bypass"}:
            return {"success": False, "message": "无效的名单类型"}
        if action not in {"add", "remove"}:
            return {"success": False, "message": "无效的操作类型"}
        config_key = {
            "whitelist": "whitelist",
            "blacklist": "blacklist",
            "approval_bypass": "approval_bypass_users",
        }[list_type]
        cfg = _effective_config(context)
        target_list = list(cfg[config_key])
        if action == "add":
            if username not in target_list:
                target_list.append(username)
        else:
            target_list = [item for item in target_list if item != username]
        saved = _save_config(context, {config_key: target_list})
        return {
            "success": True,
            "message": "名单已更新",
            "data": {
                "whitelist": list(saved["whitelist"]),
                "blacklist": list(saved["blacklist"]),
                "approval_bypass_users": list(saved["approval_bypass_users"]),
            },
        }

    async def api_config(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        if method == "GET" or not payload:
            return {"success": True, "message": "", "data": _effective_config(context)}
        saved = _save_config(context, payload)
        return {"success": True, "message": "策略配置已保存", "data": saved}

    # ------------------------- 订阅明细 -------------------------

    async def api_user_subscribes(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        username = str(query.get("username") or payload.get("username") or "").strip()
        if not username:
            return {"success": True, "message": "", "data": []}
        cfg_service = _config_service()
        local_users = _local_users(cfg_service)
        local_user = next((u for u in local_users if u["username"] == username), None)
        items = []
        for row in _subscriptions_of_user(
            cfg_service, username, local_user["id"] if local_user else None
        ):
            payload_data = row["payload"]
            items.append(
                {
                    "id": row["id"],
                    "name": payload_data.get("title")
                    or payload_data.get("name")
                    or row.get("identity_title_key")
                    or "",
                    "year": payload_data.get("year") or row.get("identity_year") or "",
                    "type": row.get("media_type") or payload_data.get("media_type") or "",
                    "season": payload_data.get("season") or row.get("season_key") or "",
                    "poster": payload_data.get("poster") or "",
                    "state": row.get("state") or "",
                    "total_episode": payload_data.get("total_episode"),
                    "lack_episode": payload_data.get("lack_episode", 0),
                    "date": row.get("created_at"),
                    "last_update": row.get("last_update"),
                    "username": username,
                }
            )
        return {"success": True, "message": "", "data": items}

    # ------------------------- 删除用户 -------------------------

    async def api_user_delete(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        data = payload or {}
        username = str(data.get("username") or "").strip()
        delete_from_emby = _to_bool(data.get("delete_from_emby", False))
        delete_mp_user = _to_bool(data.get("delete_mp_user", True))
        delete_subscribes = _to_bool(data.get("delete_subscribes", False))
        target_servers = _normalize_string_list(data.get("emby_servers"))

        cfg_service = _config_service()
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)
        if not username or username == superuser:
            return {"success": False, "message": "不允许删除管理员或空用户名"}
        local_user = next((u for u in local_users if u["username"] == username), None)
        if local_user and local_user["is_admin"]:
            return {"success": False, "message": "不允许删除管理员账号"}

        deleted_emby_servers: List[str] = []
        emby_errors: List[str] = []
        if delete_from_emby:
            for server in _emby_servers(cfg_service):
                server_name = _server_name(server)
                if target_servers and server_name not in target_servers:
                    continue
                try:
                    provider = _new_provider(server)
                    raw_users = await provider.list_users()
                except Exception as exc:  # noqa: BLE001
                    emby_errors.append(f"{server_name}: {exc}")
                    continue
                target = next(
                    (
                        u
                        for u in (raw_users or [])
                        if isinstance(u, dict)
                        and str(u.get("Name") or "").strip() == username
                        and (u.get("Id") or u.get("id"))
                    ),
                    None,
                )
                if not target:
                    continue
                try:
                    await provider.delete_user(str(target.get("Id") or target.get("id")))
                    deleted_emby_servers.append(server_name)
                except Exception as exc:  # noqa: BLE001
                    emby_errors.append(f"{server_name}: {exc}")
            if emby_errors and not deleted_emby_servers:
                return {
                    "success": False,
                    "message": "删除 Emby 账号失败：" + "；".join(emby_errors),
                }

        deleted_sub_count = 0
        if delete_subscribes:
            for row in _subscriptions_of_user(
                cfg_service, username, local_user["id"] if local_user else None
            ):
                if self._delete_subscription(cfg_service, str(row["id"])):
                    deleted_sub_count += 1
            state = context.state.scoped(NAMESPACE)
            with APPROVAL_LOCK:
                approvals = _load_approvals(state)
                filtered = [item for item in approvals if item.get("username") != username]
                if len(filtered) != len(approvals):
                    _save_approvals(state, filtered)

        if delete_mp_user and local_user:
            _db_exec(cfg_service, "DELETE FROM users WHERE id = :id", {"id": local_user["id"]})

        summary_parts = []
        if deleted_emby_servers:
            summary_parts.append(f"已从 Emby ({'、'.join(deleted_emby_servers)}) 删除账号")
        if local_user and delete_mp_user:
            summary_parts.append("已移除本地用户记录")
        if delete_subscribes:
            summary_parts.append(f"清理 {deleted_sub_count} 条订阅")
        if not summary_parts:
            summary_parts.append(f"已处理用户 {username}")
        return {
            "success": True,
            "message": f"用户 {username}：" + "，".join(summary_parts),
            "data": {
                "deleted_emby_servers": deleted_emby_servers,
                "deleted_subscribes": deleted_sub_count,
            },
        }

    def _delete_subscription(self, cfg_service: Any, sub_id: str) -> bool:
        try:
            delete_fn = getattr(cfg_service, "delete_subscription", None)
            if callable(delete_fn):
                return bool(delete_fn(sub_id))
        except Exception:
            pass
        try:
            count = _db_exec(
                cfg_service, "DELETE FROM subscriptions WHERE id = :id", {"id": sub_id}
            )
            return count > 0
        except Exception:
            return False

    # ------------------------- 用户名迁移 -------------------------

    def _migrate_local_username(
        self, context: Any, cfg_service: Any, old_username: str, new_username: str
    ) -> None:
        old_name = (old_username or "").strip()
        new_name = (new_username or "").strip()
        if not old_name or not new_name or old_name == new_name:
            return
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)
        if old_name == superuser or new_name == superuser:
            return
        old_user = next((u for u in local_users if u["username"] == old_name), None)
        existing_new = next((u for u in local_users if u["username"] == new_name), None)
        if old_user and not old_user["is_admin"] and not existing_new:
            _db_exec(
                cfg_service,
                "UPDATE users SET username = :new_name WHERE id = :id",
                {"new_name": new_name, "id": old_user["id"]},
            )

        # 迁移订阅 user_payload 中的用户名/owner_user_id
        for row in _subscription_rows(cfg_service):
            payload_data = row["payload"]
            payload_username = str(payload_data.get("username") or "").strip()
            owner_matches = old_user is not None and _safe_int(payload_data.get("owner_user_id")) == old_user["id"]
            if payload_username == old_name or owner_matches:
                payload_data["username"] = new_name
                if existing_new:
                    payload_data["owner_user_id"] = existing_new["id"]
                elif old_user:
                    payload_data["owner_user_id"] = old_user["id"]
                try:
                    _db_exec(
                        cfg_service,
                        "UPDATE subscriptions SET user_payload = :payload WHERE id = :id",
                        {
                            "payload": json.dumps(payload_data, ensure_ascii=False, default=str),
                            "id": row["id"],
                        },
                    )
                except Exception as exc:  # noqa: BLE001
                    context.logger.warning(f"迁移订阅用户名失败（{row['id']}）：{exc}")

        state = context.state.scoped(NAMESPACE)
        with APPROVAL_LOCK:
            approvals = _load_approvals(state)
            changed = False
            for item in approvals:
                if item.get("username") == old_name:
                    item["username"] = new_name
                    changed = True
            if changed:
                _save_approvals(state, approvals)

        cfg = _effective_config(context)
        updates: Dict[str, Any] = {}
        for key in ("whitelist", "blacklist", "approval_bypass_users"):
            if old_name in cfg[key]:
                updates[key] = [new_name if x == old_name else x for x in cfg[key]]
        if updates:
            _save_config(context, updates)

    # ------------------------- 订阅审批 -------------------------

    async def api_approvals(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        status = str(query.get("status") or payload.get("status") or "").strip()
        state = context.state.scoped(NAMESPACE)
        items = _load_approvals(state)
        if status and status != "all":
            items = [item for item in items if item.get("status") == status]
        return {"success": True, "message": "", "data": items}

    async def api_approval_create(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        """页面手动提交订阅审批申请（CineCircuit 暂无订阅拦截事件，用于补足审批队列入口）。"""
        data = payload or {}
        cfg_service = _config_service()
        local_users = _local_users(cfg_service)
        superuser = _first_admin_name(cfg_service, local_users)
        username = str(data.get("username") or "").strip()
        title = str(data.get("title") or "").strip()
        if not username:
            return {"success": False, "message": "请填写申请人用户名"}
        if username == superuser:
            return {"success": False, "message": "管理员无需提交订阅审批"}
        if not title:
            return {"success": False, "message": "请填写媒体标题"}
        mtype_val = _normalize_media_type_value(data.get("type"))
        season = _safe_int(data.get("season")) if mtype_val == "tv" else None
        overview = str(data.get("overview") or "").strip()
        if len(overview) > MAX_OVERVIEW_CHARS:
            overview = overview[:MAX_OVERVIEW_CHARS].rstrip() + "…"
        candidate: Dict[str, Any] = {
            "id": secrets.token_hex(6),
            "status": "pending",
            "username": username,
            "title": title,
            "year": str(data.get("year") or "").strip(),
            "type": mtype_val,
            "season": season,
            "vote": _safe_float(data.get("vote")),
            "overview": overview,
            "poster": str(data.get("poster") or "").strip(),
            "backdrop": str(data.get("backdrop") or "").strip(),
            "tmdbid": _safe_int(data.get("tmdbid")),
            "doubanid": str(data.get("doubanid") or "").strip() or None,
            "bangumiid": _safe_int(data.get("bangumiid")),
            "anilistid": _safe_int(data.get("anilistid")),
            "imdbid": str(data.get("imdbid") or "").strip() or None,
            "tvdbid": _safe_int(data.get("tvdbid")),
            "media_source": str(data.get("media_source") or "").strip() or None,
            "media_id": str(data.get("media_id") or "").strip() or None,
            "mediaid": str(data.get("mediaid") or "").strip() or None,
            "episode_group": str(data.get("episode_group") or "").strip() or None,
            "total_episode": _safe_int(data.get("total_episode")),
            "best_version": int(data.get("best_version") or 0),
            "created_at": _now_str(),
            "handled_at": None,
            "handled_by": None,
            "subscribe_id": None,
        }
        dedup_key = _approval_dedup_key(candidate)
        state = context.state.scoped(NAMESPACE)
        with APPROVAL_LOCK:
            items = _load_approvals(state)
            for item in items:
                if (
                    item.get("status") == "pending"
                    and item.get("username") == username
                    and _approval_dedup_key(item) == dedup_key
                ):
                    return {
                        "success": False,
                        "message": "该订阅申请已在审批队列中，等待管理员审核",
                        "data": {"request_id": item.get("id")},
                    }
            items.insert(0, candidate)
            _save_approvals(state, items)
        title_text, _ = _format_approval_message(candidate)
        return {
            "success": True,
            "message": f"已提交订阅审批：{title_text}",
            "data": {"approval": candidate, "approvals": _load_approvals(state)},
        }

    def _approval_cc_source(self, record: Dict[str, Any]) -> Tuple[Optional[str], Optional[str]]:
        tmdbid = _safe_int(record.get("tmdbid"))
        if tmdbid:
            return "tmdb", str(tmdbid)
        if record.get("doubanid"):
            return "douban", str(record.get("doubanid"))
        media_source = str(record.get("media_source") or "").strip().lower()
        media_id = str(record.get("media_id") or "").strip()
        source_map = {
            "themoviedb": "tmdb",
            "tmdb": "tmdb",
            "douban": "douban",
            "bangumi": "bangumi",
            "anilist": "anilist",
        }
        if media_source and media_id and media_source in source_map:
            return source_map[media_source], media_id
        return None, None

    async def _approve_create_subscription(
        self, cfg_service: Any, record: Dict[str, Any]
    ) -> Tuple[Optional[str], Optional[str]]:
        username = str(record.get("username") or "").strip()
        local_users = _local_users(cfg_service)
        user = next((u for u in local_users if u["username"] == username), None)
        if not user:
            return None, f"CineCircuit 中不存在用户 {username}"
        cc_type = _normalize_media_type_value(record.get("type"))
        candidate: Dict[str, Any] = {
            "title": str(record.get("title") or "").strip(),
            "year": str(record.get("year") or "").strip(),
            "media_type": cc_type,
        }
        source_key, source_id = self._approval_cc_source(record)
        if source_key and source_id:
            candidate["source_key"] = source_key
            candidate["source_id"] = source_id
        if record.get("poster"):
            candidate["poster"] = record.get("poster")
        if record.get("backdrop"):
            candidate["backdrop"] = record.get("backdrop")
        if record.get("overview"):
            candidate["overview"] = record.get("overview")
        vote = _safe_float(record.get("vote"))
        if vote is not None:
            candidate["vote_average"] = vote
        if cc_type == "tv":
            season = _safe_int(record.get("season")) or 1
            candidate["season"] = f"S{season:02d}"

        try:
            from app.integration.subscription_upsert import create_subscription_upsert_service

            service = create_subscription_upsert_service(cfg_service)
            saved = await service.upsert(
                candidate,
                current_user={"id": int(user["id"]), "username": username},
                owner_user_id=int(user["id"]),
            )
        except Exception as exc:  # noqa: BLE001
            return None, f"提交订阅失败：{exc}"
        sid = saved.get("id") if isinstance(saved, dict) else None
        if not sid:
            return None, "提交订阅失败：未返回订阅 ID"
        return str(sid), None

    def _record_manual_history(self, cfg_service: Any, record: Dict[str, Any], owner_user_id: int) -> None:
        """将标记手动入库的申请写入 CineCircuit 订阅历史表。"""
        from app.persistence.subscription_models import SubscriptionHistory

        now = _now_epoch()
        history_id = str(uuid.uuid4())
        cc_type = _normalize_media_type_value(record.get("type"))
        source_key, source_id = self._approval_cc_source(record)
        payload: Dict[str, Any] = {
            "id": history_id,
            "title": str(record.get("title") or ""),
            "name": str(record.get("title") or ""),
            "year": str(record.get("year") or ""),
            "media_type": cc_type,
            "type": cc_type,
            "season": record.get("season"),
            "tmdbid": record.get("tmdbid"),
            "poster": record.get("poster") or "",
            "backdrop": record.get("backdrop") or "",
            "overview": record.get("overview") or "",
            "vote_average": record.get("vote"),
            "owner_user_id": owner_user_id,
            "username": str(record.get("username") or ""),
            "state": "C",
            "completed_at": now,
            "created_at": now,
            "manual_archive": True,
        }
        if source_key and source_id:
            payload["source_key"] = source_key
            payload["source_id"] = source_id
        with cfg_service.session_factory() as session:
            history = SubscriptionHistory(id=history_id, media_type=cc_type, owner_user_id=owner_user_id)
            history.payload = json.dumps(payload, ensure_ascii=False, default=str)
            history.completed_at = now
            session.add(history)
            session.commit()

    async def _execute_approval_action(
        self,
        context: Any,
        req_id: str,
        action: str,
        actor: str = "admin",
    ) -> Tuple[bool, str]:
        normalized_action = str(action or "").strip().lower()
        if normalized_action not in {"approve", "manual", "reject", "delete"}:
            return False, "不支持的审批动作"
        state = context.state.scoped(NAMESPACE)
        cfg_service = _config_service()

        with APPROVAL_LOCK:
            items = _load_approvals(state)
            target_idx = next(
                (idx for idx, item in enumerate(items) if str(item.get("id")) == str(req_id)),
                None,
            )
            if target_idx is None:
                return False, "未找到对应的订阅审批记录"
            record = dict(items[target_idx])
            if normalized_action == "delete":
                items.pop(target_idx)
                _save_approvals(state, items)
                return True, f"已移除审批记录《{record.get('title')}》"
            if record.get("status") != "pending":
                return True, f"该申请已处理（当前状态：{record.get('status')}）"

        if normalized_action == "approve":
            sid, error_msg = await self._approve_create_subscription(cfg_service, record)
            if not sid:
                return False, error_msg or "提交订阅失败"
            record["status"] = "approved"
            record["subscribe_id"] = sid
            record["handled_at"] = _now_str()
            record["handled_by"] = actor
            action_msg = f"已通过并提交订阅：《{record.get('title')}》"
        elif normalized_action == "manual":
            username = str(record.get("username") or "").strip()
            local_users = _local_users(cfg_service)
            user = next((u for u in local_users if u["username"] == username), None)
            if not user:
                return False, f"CineCircuit 中不存在用户 {username}"
            try:
                self._record_manual_history(cfg_service, record, int(user["id"]))
            except Exception as exc:  # noqa: BLE001
                return False, f"写入手动入库订阅历史失败：{exc}"
            record["status"] = "manual"
            record["handled_at"] = _now_str()
            record["handled_by"] = actor
            action_msg = f"已标记手动入库：《{record.get('title')}》"
        else:
            record["status"] = "rejected"
            record["handled_at"] = _now_str()
            record["handled_by"] = actor
            action_msg = f"已拒绝申请：《{record.get('title')}》"

        with APPROVAL_LOCK:
            items = _load_approvals(state)
            for idx, item in enumerate(items):
                if str(item.get("id")) == str(req_id):
                    items[idx] = record
                    break
            _save_approvals(state, items)
        return True, action_msg

    async def api_approval_action(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        data = payload or {}
        action = str(data.get("action") or "").strip().lower()
        raw_ids = data.get("request_ids")
        if isinstance(raw_ids, list) and raw_ids:
            req_ids = [str(rid).strip() for rid in raw_ids if str(rid).strip()]
        else:
            single_id = str(data.get("request_id") or "").strip()
            req_ids = [single_id] if single_id else []
        if not req_ids:
            return {"success": False, "message": "缺少审批单 ID"}
        actor = str(data.get("actor") or "admin").strip() or "admin"
        succeeded = 0
        last_msg = ""
        errors: List[str] = []
        for rid in req_ids:
            ok, msg = await self._execute_approval_action(context, rid, action, actor=actor)
            if ok:
                succeeded += 1
                last_msg = msg
            else:
                errors.append(msg)
        if succeeded == 0:
            return {"success": False, "message": "；".join(errors) or "审批操作失败"}
        if len(req_ids) == 1 and not errors:
            summary_msg = last_msg
        else:
            summary_msg = f"已处理 {succeeded}/{len(req_ids)} 条申请" + (
                f"（失败：{'；'.join(errors)}）" if errors else ""
            )
        state = context.state.scoped(NAMESPACE)
        return {
            "success": True,
            "message": summary_msg,
            "data": {"approvals": _load_approvals(state)},
        }

    async def api_approval_clear(
        self, context: Any, payload: Dict[str, Any], query: Dict[str, Any], method: str
    ) -> Dict[str, Any]:
        state = context.state.scoped(NAMESPACE)
        with APPROVAL_LOCK:
            items = _load_approvals(state)
            pending_only = [item for item in items if item.get("status") == "pending"]
            removed = len(items) - len(pending_only)
            _save_approvals(state, pending_only)
        return {
            "success": True,
            "message": f"已清理 {removed} 条历史审批记录",
            "data": {"approvals": pending_only},
        }


def build_plugin() -> EmbyUserManagerPlugin:
    return EmbyUserManagerPlugin()
