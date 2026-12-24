"""Emby 用户管理 for CineCircuit. All page actions use CC's admin-only router."""

import asyncio
import json
from pathlib import Path
from typing import ClassVar

from app.modules.plugins.contracts import (
    PluginBase,
    PluginManifest,
    PluginStateConflict,
)

from .accounts import Accounts, subscription
from .approvals import Approvals, enqueue
from .emby import Problem, policy_view, username


def ok(data=None, message=""):
    return {"success": True, "message": message, "data": data}


class Plugin(PluginBase):
    manifest = PluginManifest.from_dict(
        json.loads(
            Path(__file__).with_name("manifest.json").read_text(encoding="utf-8")
        )
    )
    api_action_timeouts: ClassVar[dict[str, int]] = {
        "overview": 25,
        "emby_user_create": 40,
        "emby_user_update": 40,
        "approval_action": 50,
    }

    async def run(self, context):
        return await Approvals(Accounts(context)).run()

    async def handle_command(self, name, args, actor, context):
        from app.modules.config.service import ConfigService
        from app.modules.plugins.state import PluginStateGateway

        if name != "emby_request" or not actor.get("id"):
            return {"text": "请使用已绑定 CC 的账号发送订阅申请"}
        # Interaction contexts in 1.6.3 have no state attribute.
        store = PluginStateGateway(
            ConfigService().session_factory, context.plugin_id, namespace="emby_users"
        )
        try:
            return {"text": enqueue(store, actor, args)}
        except PluginStateConflict:
            return {"text": "申请正在处理"}

    async def handle_api(self, request, context):
        try:
            return await self.dispatch(request, Accounts(context))
        except Problem as exc:
            message = str(exc)
        except PluginStateConflict:
            message = "数据已变化，请刷新后重试"
        except Exception as exc:  # noqa: BLE001 - redact host errors at API boundary
            context.logger.warning("Emby 用户管理操作失败：%s", type(exc).__name__)
            message = "操作失败，请刷新并核对 CC 配置与账号状态"
        return {"success": False, "message": message, "data": None}

    async def dispatch(self, request, accounts):
        action = request.action
        queue = Approvals(accounts)
        if request.method == "GET":
            data = request.query
            if action == "widget_status":
                return ok({"enabled": accounts.widget_enabled})
            if action == "dashboard":
                return ok(await accounts.overview(queue.public(), summary_only=True))
            if action == "overview":
                return ok(await accounts.overview(queue.public()))
            if action == "config":
                return ok(
                    {
                        **accounts.policy_snapshot(),
                        "cc_options": accounts.editor_options(),
                    }
                )
            if action == "approvals":
                return ok(queue.public())
            if action == "emby_user":
                client = accounts.server(data.get("server"))
                u, folders = await asyncio.gather(
                    client.detail(data.get("user_id")), client.folders()
                )
                return ok(
                    {
                        "server": client.name,
                        "user_id": u["Id"],
                        "username": u["Name"],
                        "requires_signin": u.get("HasPassword"),
                        "folders": folders,
                        "policy": policy_view(u["Policy"]),
                    }
                )
            if action == "user_subscribes":
                user = accounts.local(username(data.get("username")), emby_only=True)
                if not user:
                    return ok([])
                return ok(
                    [
                        subscription(s)
                        for s in accounts.cc.get_subscriptions(user["id"])
                        if s.get("owner_user_id") == user["id"]
                    ]
                )
        elif request.method == "POST":
            data = request.payload
            if action == "config":
                return ok(accounts.save(data), "策略已保存")
            if action == "user_access_list":
                return ok(accounts.change_list(data), "名单已更新")
            if action == "emby_user_create":
                result = await accounts.create(data)
                return ok(result, result.get("warning") or "已创建 Emby 账号")
            if action == "emby_user_update":
                await accounts.update(data)
                return ok(message="账号已更新")
            if action == "user_status":
                local = accounts.local(username(data.get("username")))
                if not local or local["id"] != data.get("cc_user_id"):
                    raise Problem("无匹配的 CC 普通账号，请刷新")
                accounts.set_active(local, data.get("is_active"))
                return ok(message="CC 账号状态已更新")
            if action == "user_delete":
                await accounts.delete(data, queue)
                return ok(message="已删除指定内容")
            if action == "approval_clear":
                queue.prune(0)
                return ok({"approvals": queue.public()}, "已清理历史审批记录")
            if action == "approval_action":
                ids = data.get("request_ids") or [data.get("request_id")]
                if (
                    not isinstance(ids, list)
                    or not ids
                    or not all(isinstance(k, str) for k in ids)
                ):
                    raise Problem("缺少审批单")
                errors = []
                for rid in dict.fromkeys(ids):
                    try:
                        await queue.act(rid, data.get("action"), "CC 管理员")
                    except Problem as exc:
                        errors.append(str(exc))
                    except Exception:  # noqa: BLE001 - isolate each item in a batch
                        errors.append("提交失败，请检查订阅配置或刷新查看")
                if errors:
                    raise Problem(f"有 {len(errors)} 条处理失败。{errors[0]}")
                return ok({"approvals": queue.public()}, "审批处理完成")
        raise Problem("不支持的请求")
