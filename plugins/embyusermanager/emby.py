"""Emby user API. Connections come exclusively from the administrator's CC settings."""

import asyncio
import re
from urllib.parse import urlsplit

import httpx


class Problem(Exception):
    """Safe, actionable message for the administrator."""


FLAGS = {
    "is_admin": "IsAdministrator",
    "is_disabled": "IsDisabled",
    "is_hidden": "IsHidden",
    "enable_all_folders": "EnableAllFolders",
    "enable_remote_access": "EnableRemoteAccess",
    "enable_downloading": "EnableContentDownloading",
    "enable_video_transcoding": "EnableVideoPlaybackTranscoding",
    "enable_audio_transcoding": "EnableAudioPlaybackTranscoding",
}


def username(value):
    if (
        not isinstance(value, str)
        or not value.strip()
        or len(value.strip()) > 64
        or any(ord(c) < 32 for c in value)
    ):
        raise Problem("请输入有效用户名（最多 64 字符）")
    return value.strip()


def identifier(value):
    if not isinstance(value, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,128}", value):
        raise Problem("无效的用户或申请 ID")
    return value


def flag(value):
    if type(value) is not bool:
        raise Problem("开关值必须为布尔类型")
    return value


def policy_view(p):
    return {
        **{
            k: bool(p.get(v, k not in {"is_admin", "is_disabled"}))
            for k, v in FLAGS.items()
        },
        "enabled_folders": [str(i) for i in p.get("EnabledFolders") or []],
        "simultaneous_stream_limit": int(p.get("SimultaneousStreamLimit") or 0),
    }


def changes(data):
    raw = data.get("policy", data)
    if not isinstance(raw, dict):
        raise Problem("权限设置格式无效")
    updates = {v: flag(raw[k]) for k, v in FLAGS.items() if k in raw}
    if "enabled_folders" in raw:
        ids = raw["enabled_folders"]
        if not isinstance(ids, list) or not all(isinstance(i, str) and i for i in ids):
            raise Problem("媒体库选择无效")
        updates["EnabledFolders"] = list(dict.fromkeys(ids))
    if "simultaneous_stream_limit" in raw:
        limit = raw["simultaneous_stream_limit"]
        if type(limit) is not int or not 0 <= limit <= 2147483647:
            raise Problem("同时播放数应为非负整数")
        updates["SimultaneousStreamLimit"] = limit
    return updates


def servers(rows):
    result = {}
    for item in rows:
        if (
            not item.get("enabled", True)
            or (item.get("provider") or item.get("type") or "").lower() != "emby"
        ):
            continue
        name = str(item.get("name") or item.get("uid") or "Emby").strip()
        if name in result:
            raise Problem("Emby 实例重名，请在 CC 配置中区分名称")
        config = item.get("config") or {}
        url = str(config.get("base_url") or "").strip().rstrip("/")
        if url and "://" not in url:
            url = "http://" + url
        parts = urlsplit(url)
        if (
            parts.scheme not in {"http", "https"}
            or not parts.hostname
            or parts.username
            or parts.query
            or parts.fragment
            or not config.get("api_key")
        ):
            raise Problem(f"请检查 {name} 的 Emby 地址和 API Key")
        if not parts.path.lower().endswith("/emby"):
            url += "/emby"
        result[name] = Emby(name, url, config["api_key"])
    return result


class Emby:
    def __init__(self, name, url, token):
        self.name, self.url, self._token = name, url, token

    async def request(self, method, path, body=None):
        try:
            async with httpx.AsyncClient(
                headers={"X-Emby-Token": self._token, "Accept": "application/json"},
                timeout=10,
                trust_env=False,
                follow_redirects=False,
            ) as client:
                response = await client.request(method, self.url + path, json=body)
                response.raise_for_status()
                if response.content.strip():
                    return response.json()
        except httpx.HTTPStatusError as exc:
            raise Problem(
                f"{self.name} 请求失败 (HTTP {exc.response.status_code})，请检查权限或刷新列表"
            ) from None
        except (httpx.HTTPError, ValueError):
            raise Problem(f"{self.name} 连接或响应异常，请刷新核实操作结果") from None

    async def users(self):
        rows = await self.request("GET", "/Users")
        if not isinstance(rows, list):
            raise Problem("Emby 用户列表异常")
        return rows

    async def folders(self):
        rows = await self.request("GET", "/Library/VirtualFolders")
        return [
            {
                "name": f["Name"],
                "id": str(f.get("Guid") or f.get("Id") or f.get("ItemId")),
                "raw_id": str(f.get("Id") or f.get("ItemId") or ""),
            }
            for f in rows
            if f.get("Name") and (f.get("Guid") or f.get("Id") or f.get("ItemId"))
        ]

    async def detail(self, uid, expected=None):
        user = await self.request("GET", "/Users/" + identifier(uid))
        if (
            not user
            or str(user.get("Id")) != uid
            or not user.get("Name")
            or not isinstance(user.get("Policy"), dict)
        ):
            raise Problem("账号详情不完整，请刷新后重试")
        if expected is not None and expected != user["Name"]:
            raise Problem("账号名称已变化，请刷新后重试")
        return user

    async def snapshot(self):
        users, folders = await asyncio.gather(self.users(), self.folders())
        return users, folders

    async def protect_admin(self, user, updates=None):
        old = user["Policy"]
        if not old.get("IsAdministrator") or old.get("IsDisabled"):
            return
        if (
            updates is not None
            and updates.get("IsAdministrator", True)
            and not updates.get("IsDisabled")
        ):
            return
        if not any(
            u["Id"] != user["Id"]
            and u["Policy"].get("IsAdministrator")
            and not u["Policy"].get("IsDisabled")
            for u in await self.users()
        ):
            raise Problem("不允许删除、停用或降级最后一名可用 Emby 管理员")

    async def password(self, uid, password):
        if not isinstance(password, str):
            raise Problem("密码格式错误")
        await self.request(
            "POST",
            f"/Users/{identifier(uid)}/Password",
            {"Id": uid, "NewPw": password, "ResetPassword": not password},
        )

    async def create(self, name, data):
        source = data.get("copy_from_user_id")
        if source:
            policy = dict((await self.detail(source))["Policy"])
            for key in ("InvalidLoginAttemptCount", "LockedOutDate"):
                policy.pop(key, None)
        else:
            policy = changes(data)
        password = data.get("password", "")
        if not isinstance(password, str):
            raise Problem("密码格式错误")
        if not password.strip():
            raise Problem("请由管理页面生成或填写初始密码")
        if any(u["Name"].casefold() == name.casefold() for u in await self.users()):
            raise Problem("此服务器已存在同名用户")
        user = await self.request("POST", "/Users/New", {"Name": name})
        if not isinstance(user, dict) or user.get("Name") != name:
            raise Problem("未取得新账号信息，请刷新核实")
        uid = identifier(user.get("Id"))
        try:
            await self.password(uid, password)
            current = await self.detail(uid, name)
            if not current.get("HasPassword"):
                raise Problem("Emby 未确认密码已设置")
            await self.request(
                "POST", f"/Users/{uid}/Policy", {**current["Policy"], **policy}
            )
        except (Problem, asyncio.CancelledError):
            try:
                await self.detail(uid, name)
                await self.request("DELETE", "/Users/" + uid)
            except Problem:
                raise Problem(
                    "新账号初始化失败且无法回滚，请立即在 Emby 检查该账号和密码"
                ) from None
            raise
        return {
            "server": self.name,
            "username": name,
            "user_id": uid,
        }

    async def update(self, user, name, data):
        uid = identifier(user["Id"])
        updates = changes(data)
        change_password = flag(data.get("change_password", False))
        if change_password and not isinstance(data.get("new_password"), str):
            raise Problem("缺少新密码")
        await self.protect_admin(user, updates)
        applied = []
        try:
            if name != user["Name"]:
                await self.request("POST", "/Users/" + uid, {**user, "Name": name})
                await self.detail(uid, name)
                applied.append("用户名")
            if updates:
                await self.request(
                    "POST", f"/Users/{uid}/Policy", {**user["Policy"], **updates}
                )
                applied.append("权限")
            if change_password:
                await self.password(uid, data["new_password"])
        except Problem as exc:
            if applied:
                raise Problem(
                    f"已修改{'、'.join(applied)}，其余操作失败，请刷新核实。{exc}"
                ) from None
            raise
