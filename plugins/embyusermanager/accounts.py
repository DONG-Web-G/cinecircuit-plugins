"""CC 1.6.3 service adapters and the user overview."""

import asyncio
import re
from collections import Counter, defaultdict

from .emby import Problem, flag, policy_view, servers, username

DEFAULTS = {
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
LISTS = {
    "whitelist": "whitelist",
    "blacklist": "blacklist",
    "approval_bypass": "approval_bypass_users",
}


def normalize(raw):
    result = {}
    for k, default in DEFAULTS.items():
        v = raw.get(k, default)
        if isinstance(default, list):
            if isinstance(v, str):
                v = v.replace("\n", ",").split(",")
            if not isinstance(v, list) or not all(isinstance(i, str) for i in v):
                raise Problem("名单格式错误")
            v = list(dict.fromkeys(i.strip() for i in v if i.strip()))
        elif isinstance(default, bool):
            flag(v)
        elif not isinstance(v, str):
            raise Problem("设置格式错误")
        result[k] = v
    if result["allow_mode"] not in ("all", "whitelist", "blacklist"):
        raise Problem("准入模式无效")
    chat = result["approval_tg_chat_id"].strip()
    if chat and not chat.removeprefix("-").isdigit():
        raise Problem("请填写数字 Chat ID")
    result["approval_tg_chat_id"] = chat
    return result


def access(cfg, name, active, accounts):
    if not active:
        return "disabled", "CC 账号已停用"
    usable = [a for a in accounts if not a["is_disabled"]]
    if not usable:
        return (
            ("disabled", "Emby 账号均已停用")
            if accounts
            else ("blocked", "未关联同名 Emby 账号")
        )
    if not cfg["enabled"]:
        return "allowed", "未启用名单限制"
    allowed = cfg["allowed_servers"]
    if allowed:
        usable = [a for a in usable if a["server"] in allowed]
    if not usable:
        return "blocked", "所属服务器未开放"
    if not cfg["allow_emby_admin"] and all(a["is_admin"] for a in usable):
        return "blocked", "不允许 Emby 管理员"
    mode = cfg["allow_mode"]
    if mode == "whitelist" and name not in cfg["whitelist"]:
        return "blocked", "不在白名单中"
    if mode == "blacklist" and name in cfg["blacklist"]:
        return "blocked", "已在黑名单中"
    return "allowed", "符合插件准入策略"


def account(server, u):
    return {
        "name": u["Name"],
        "server": server,
        "user_id": str(u["Id"]),
        "requires_signin": bool(u.get("HasPassword")),
        "last_login_date": u.get("LastLoginDate"),
        "last_activity_date": u.get("LastActivityDate"),
        **policy_view(u["Policy"]),
    }


def season_label(value):
    """CC stores seasons as numbers or S-prefixed strings. Empty covers all seasons."""
    text = str(value).strip() if value is not None else ""
    match = re.fullmatch(r"[Ss]?([0-9]{1,4})", text)
    return f"S{int(match[1]):02d}" if match else text


def subscription(s):
    return {
        **{
            k: s.get(k)
            for k in (
                "id",
                "year",
                "poster",
                "state",
                "total_episode",
                "lack_episode",
                "last_update",
                "username",
            )
        },
        "name": s.get("title") or s.get("name"),
        "season": season_label(s.get("season")) if s.get("media_type") == "tv" else "",
        "date": s.get("created_at"),
        "type": "电视剧" if s.get("media_type") == "tv" else "电影",
    }


class Accounts:
    def __init__(self, context):
        from app.modules.auth.service import AuthService
        from app.modules.config.service import ConfigService

        self.context = context
        self.auth = AuthService()
        self.cc = ConfigService()
        self.store = context.state.scoped("emby_users")
        self.options = context.config
        record = self.store.get_record("policy") or {}
        self.revision = record.get("version", 0)
        self.config = normalize(record.get("value", {}))

    def policy_snapshot(self):
        return {**self.config, "revision": self.revision}

    @property
    def widget_enabled(self):
        return self.options.get("dashboard_widget") is True

    def editor_options(self):
        return {
            "dashboard_widget": self.widget_enabled,
            "manage_cc": self.options.get("manage_cc") is True,
            "manage_emby": self.options.get("manage_emby") is True,
            "notification_enabled": self.options.get("notification_enabled", True),
            "telegram_bot_token_configured": bool(
                self.options.get("telegram_bot_token")
            ),
        }

    def save(self, values):
        if values.get("revision", self.revision) != self.revision:
            raise Problem("准入与审批策略已更改，请重新打开配置后再保存")
        policy = normalize({**self.config, **values})
        record = self.store.set("policy", policy, expected_version=self.revision)
        self.revision = record["version"]
        self.config = policy
        return self.policy_snapshot()

    def change_list(self, data):
        name = username(data.get("username"))
        key = LISTS.get(data.get("list_type"))
        action = data.get("action")
        if not key or action not in ("add", "remove"):
            raise Problem("名单操作无效")
        values = [i for i in self.config[key] if i != name]
        if action == "add":
            values.append(name)
        return self.save({key: values})

    def connections(self):
        return servers(self.cc.get_media_servers(redact=False).get("items", []))

    def server(self, name):
        client = self.connections().get(name)
        if not client:
            raise Problem("未找到指定的 Emby 实例")
        return client

    def local(self, name, *, emby_only=False):
        for row in self.auth.list_users():
            if row["username"].casefold() == name.casefold():
                if row["is_admin"] or row["username"] != name:
                    if emby_only:
                        return None
                    raise Problem("此名称属于管理员或与其他 CC 用户冲突")
                return row
        return None

    def require(self, key):
        if self.options.get(key) is not True:
            label = "Emby 账号" if key == "manage_emby" else "同名 CC 普通账号"
            raise Problem(f"请先在插件配置中授权管理{label}")

    def set_active(self, user, value):
        self.require("manage_cc")
        if not user:
            raise Problem("没有同名 CC 普通账号，不能更改登录状态")
        self.auth.update_user(
            user["id"], {"enabled": flag(value)}, self.context.owner_user_id
        )

    async def overview(self, approvals, *, summary_only=False):
        """Use the same identity and access rules for statistics and dashboard."""
        if summary_only and not self.widget_enabled:
            raise Problem("仪表盘组件未开启")
        cfg = self.config
        local = {u["username"]: u for u in self.auth.list_users() if not u["is_admin"]}
        by_id = {u["id"]: n for n, u in local.items()}
        counts = defaultdict(Counter)
        for s in self.cc.get_subscriptions():
            owner = by_id.get(s.get("owner_user_id"))
            if owner:
                counts[owner][s.get("media_type")] += 1
        pending = Counter(r["username"] for r in approvals if r["status"] == "pending")
        connections = self.connections()
        results = await asyncio.gather(
            *(
                s.users() if summary_only else s.snapshot()
                for s in connections.values()
            ),
            return_exceptions=True,
        )
        instances, errors = [], []
        grouped = defaultdict(dict)
        for server, result in zip(connections, results):
            if isinstance(result, BaseException):
                errors.append(
                    str(result) if isinstance(result, Problem) else f"{server} 无法读取"
                )
                continue
            rows, folders = (result, []) if summary_only else result
            templates = []
            for u in rows:
                name = u["Name"]
                grouped[name][server] = account(server, u)
                if not summary_only:
                    templates.append({"name": name, "id": str(u["Id"])})
            instances.append(
                {
                    "name": server,
                    "user_count": len(rows),
                    "folders": folders,
                    "users": templates,
                }
            )
        users = []
        statuses = Counter()
        for name in sorted(set(local) | set(grouped) | set(pending), key=str.casefold):
            u = local.get(name, {})
            accounts = list(grouped[name].values())
            active = u.get("enabled", True)
            status, reason = access(cfg, name, active, accounts)
            statuses[status] += 1
            if summary_only:
                continue
            users.append(
                {
                    "username": name,
                    "user_id": u.get("id"),
                    "registered_in_cc": bool(u),
                    "is_active": active,
                    "emby_id": accounts[0]["user_id"] if accounts else "",
                    "emby_servers": list(grouped[name]),
                    "server_accounts": grouped[name],
                    "emby_is_admin": any(a["is_admin"] for a in accounts),
                    "emby_is_disabled": bool(accounts)
                    and all(a["is_disabled"] for a in accounts),
                    "requires_signin": any(a["requires_signin"] for a in accounts),
                    **{
                        k: max((a[k] for a in accounts if a[k]), default=None)
                        for k in ("last_login_date", "last_activity_date")
                    },
                    "movie_sub_count": counts[name]["movie"],
                    "tv_sub_count": counts[name]["tv"],
                    "total_sub_count": sum(counts[name].values()),
                    "pending_sub_count": pending[name],
                    **{"in_" + k: name in cfg[v] for k, v in LISTS.items()},
                    "access_status": status,
                    "access_reason": reason,
                }
            )
        if summary_only:
            # Never send identifiers, policy lists or individual requests to the dashboard.
            return {
                "total": sum(statuses.values()),
                "allowed": statuses["allowed"],
                "blocked": statuses["blocked"],
                "disabled": statuses["disabled"],
                "registered": len(local),
                "subscriptions": sum(sum(c.values()) for c in counts.values()),
                "pending": sum(pending.values()),
                "available": len(instances),
                "servers": len(connections),
            }
        return {
            "users": users,
            "servers": instances,
            "config": self.policy_snapshot(),
            "approvals": approvals,
            "errors": errors,
            "manage_cc": self.options.get("manage_cc") is True,
            "manage_emby": self.options.get("manage_emby") is True,
            "stats": {
                "emby_user_count": sum(bool(u["emby_servers"]) for u in users),
                "cc_registered_count": sum(u["registered_in_cc"] for u in users),
                "allowed_user_count": sum(
                    u["access_status"] == "allowed" for u in users
                ),
                "total_subscribe_count": sum(u["total_sub_count"] for u in users),
                "pending_approval_count": sum(pending.values()),
            },
        }

    async def create(self, data):
        self.require("manage_emby")
        name = username(data.get("username"))
        self.local(name)
        updates = {}
        for field, key in (
            ("add_to_whitelist", "whitelist"),
            ("add_to_approval_bypass", "approval_bypass_users"),
        ):
            if flag(data.get(field, False)):
                updates[key] = [*self.config[key], name]
        result = await self.server(data.get("server")).create(name, data)
        if updates:
            try:
                self.save(updates)
            except Exception:  # noqa: BLE001 - preserve the one-time credential
                result["warning"] = "账号已创建，名单写入失败，请手动补充"
        return result

    async def update(self, data):
        self.require("manage_emby")
        name = username(data.get("username"))
        target = username(data.get("new_username", name))
        local = self.local(name, emby_only=True)
        if target != name and self.local(target):
            raise Problem("目标名称已被 CC 账号使用")
        active = flag(data.get("cc_is_active", True))
        change_local = local and "cc_is_active" in data and local["enabled"] != active
        if change_local:
            self.require("manage_cc")
            if data.get("cc_user_id") != local["id"]:
                raise Problem("CC 账号已变化，请刷新")
        conn = self.server(data.get("server"))
        user = await conn.detail(data.get("user_id"), name)
        await conn.update(user, target, data)
        if change_local:
            try:
                self.set_active(local, active)
            except Exception:  # noqa: BLE001 - report partial remote writes
                raise Problem("Emby 已更新，CC 状态修改失败，请刷新核实") from None
        if target != name and not local and len(self.connections()) == 1:
            self.save(
                {
                    k: [target if i == name else i for i in self.config[k]]
                    for k in LISTS.values()
                }
            )

    async def delete(self, data, queue):
        name = username(data.get("username"))
        local = self.local(name, emby_only=True)
        remove_emby, remove_cc, clean = (
            flag(data.get(k, False))
            for k in ("delete_from_emby", "delete_cc_user", "delete_subscribes")
        )
        if not any((remove_emby, remove_cc, clean)):
            raise Problem("请勾选删除范围")
        if remove_cc or clean:
            self.require("manage_cc")
            if not local or local["id"] != data.get("cc_user_id"):
                raise Problem("CC 账号已变化，请刷新")
        actions = []
        if remove_emby:
            self.require("manage_emby")
            targets = data.get("emby_accounts")
            if not isinstance(targets, dict) or not targets:
                raise Problem("请选择明确的 Emby 账号")
            for server, uid in targets.items():
                conn = self.server(server)
                user = await conn.detail(uid, name)
                await conn.protect_admin(user)
                actions.append((conn, uid))
        done = []
        try:
            for conn, uid in actions:
                await conn.request("DELETE", "/Users/" + uid)
                done.append(conn.name)
            if clean:
                owner = local["id"]
                for row in self.cc.get_subscriptions(owner):
                    if row.get("owner_user_id") != owner:
                        raise Problem("订阅归属已变化")
                    if not self.cc.delete_subscription(row["id"], owner_user_id=owner):
                        raise Problem("订阅记录已变化，请刷新后重试")
                    done.append("订阅")
            if clean or remove_cc:
                queue.drop_pending(local["id"])
            if remove_cc:
                self.auth.delete_user(local["id"], self.context.owner_user_id)
                done.append("CC 账号")
            if remove_cc or (
                actions and not local and len(actions) == len(self.connections())
            ):
                self.save(
                    {
                        k: [i for i in self.config[k] if i != name]
                        for k in LISTS.values()
                    }
                )
        except Exception:
            if done:
                raise Problem(
                    "已删除 "
                    + "、".join(dict.fromkeys(done))
                    + "，其余操作失败，请刷新核实"
                ) from None
            raise
