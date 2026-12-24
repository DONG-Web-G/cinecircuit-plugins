"""Bound CC commands, approval records, per-owner subscriptions and Telegram cards."""

import asyncio
import re
import secrets
import time
from contextlib import suppress
from datetime import datetime

import httpx

from .accounts import access, account, season_label
from .emby import Problem, identifier


def now():
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def enqueue(state, actor, args):
    parts = args.strip().split()
    if not re.fullmatch(
        r"(?:movie [1-9]\d{0,11}|tv [1-9]\d{0,11} [1-9]\d{0,3})", " ".join(parts)
    ):
        return (
            "用法：/emby_request movie 550 或 /emby_request tv 1399 1（TMDB ID、季号）"
        )
    owner = int(actor["id"])
    kind, source_id = parts[:2]
    season = int(parts[2]) if kind == "tv" else None
    key = f"inbox.{owner}.{kind}.{source_id}.{season or 0}"
    if state.get(key):
        return "相同申请正在处理，请勿重复提交"
    if len(state.list(prefix=f"inbox.{owner}.", limit=10)) >= 10:
        return "申请队列已满，请稍后重试"
    state.set(
        key,
        {
            "owner": owner,
            "media_type": kind,
            "source_id": source_id,
            "season": season,
            "created_at": now(),
        },
        expected_version=0,
        ttl_seconds=86400,
    )
    return "申请已排队，将在下一轮任务校验准入和订阅状态"


def matches(r, s):
    return (
        s.get("source_key") == "tmdb"
        and str(s.get("source_id")) == r["source_id"]
        and s.get("media_type") == r["media_type"]
        and not s.get("episode_group_id")
        and (
            r["media_type"] == "movie"
            or season_label(s.get("season")) in ("", season_label(r["season"]))
        )
    )


class Approvals:
    def __init__(self, accounts):
        self.accounts = accounts
        self.state = accounts.store
        self.cfg = accounts.config
        self.context = accounts.context
        self.token = str(self.context.config.get("telegram_bot_token") or "").strip()

    def records(self):
        rows = []
        after = ""
        while True:
            page = self.state.list(prefix="req.", limit=500, after=after)
            rows.extend(page)
            if len(page) < 500:
                break
            after = page[-1]["key"]
        return sorted(rows, key=lambda r: r["value"]["created_at"], reverse=True)

    def public(self):
        return [
            {
                k: v
                for k, v in row["value"].items()
                if k not in {"card", "owner", "busy", "season_checked"}
            }
            for row in self.records()
        ]

    def prune(self, keep=200):
        history = [r for r in self.records() if r["value"]["status"] != "pending"]
        for row in history[keep:]:
            self.state.delete(row["key"], expected_version=row["version"])

    def drop_pending(self, owner):
        for row in self.records() + self.state.list(prefix=f"inbox.{owner}."):
            val = row["value"]
            if val["owner"] == owner and val.get("status", "pending") == "pending":
                self.state.delete(row["key"], expected_version=row["version"])

    def owner(self, uid):
        user = next(
            (u for u in self.accounts.auth.list_users() if u["id"] == uid), None
        )
        if not user or not user.get("enabled"):
            raise Problem("申请人不存在或已停用")
        return user

    async def eligible(self, user):
        if user["is_admin"]:
            return
        name = user["username"]
        clients = self.accounts.connections()
        rows = await asyncio.gather(
            *(s.users() for s in clients.values()), return_exceptions=True
        )
        accounts = [
            account(server, u)
            for server, items in zip(clients, rows)
            if isinstance(items, list)
            for u in items
            if u["Name"] == name
        ]
        if not accounts and any(isinstance(item, Exception) for item in rows):
            raise Problem("Emby 服务不可用，无法校验准入")
        status, reason = access(self.cfg, name, True, accounts)
        if status != "allowed":
            raise Problem(reason)

    def existing(self, r):
        return next(
            (
                s
                for s in self.accounts.cc.get_subscriptions(r["owner"])
                if s.get("owner_user_id") == r["owner"] and matches(r, s)
            ),
            None,
        )

    async def submit(self, r, user):
        existing = self.existing(r)
        if existing:
            return existing["id"]
        media = {
            k: r.get(k)
            for k in (
                "title",
                "year",
                "media_type",
                "source_id",
                "poster",
                "overview",
                "backdrop",
            )
        }
        media.update(
            source_key="tmdb", plugin_id="embyusermanager", plugin_item_key=r["id"]
        )
        if r["season"] is not None:
            if not r.get("season_checked"):
                # Pending approvals from versions before 1.3.3 were not validated.
                await self.media_detail(r)
            media["season"] = season_label(r["season"])

        from app.integration.subscription_upsert import (
            create_subscription_upsert_service,
        )
        from app.modules.config.errors import DuplicateSubscriptionError

        try:
            saved = await create_subscription_upsert_service(self.accounts.cc).upsert(
                media,
                current_user={"id": user["id"], "username": user["username"]},
                owner_user_id=user["id"],
            )
        except DuplicateSubscriptionError:
            existing = self.existing(r)
            if not existing:
                raise Problem("已有同名订阅，请核对归属后处理") from None
            return existing["id"]
        return saved["id"]

    async def media_detail(self, job):
        series = job["media_type"] == "tv"
        media = await self.context.media.detail(
            "tmdb",
            {
                "source_id": job["source_id"],
                "media_type": job["media_type"],
                "include_library": False,
                "include_extensions": False,
                "include_recommendations": False,
                "include_credits": False,
                "include_seasons": series,
            },
        )
        title = media.get("title") or media.get("name")
        if (
            not title
            or media.get("media_type", job["media_type"]) != job["media_type"]
            or str(media.get("source_id", job["source_id"])) != job["source_id"]
        ):
            raise Problem("无法确认 TMDB 条目")
        if series:
            seasons = media.get("seasons")
            if not seasons:
                raise Problem("未获取到 TMDB 季列表，请稍后重试")
            if not any(
                season_label(s.get("season_number")) == season_label(job["season"])
                for s in seasons
            ):
                raise Problem(f"TMDB 条目未收录第 {job['season']} 季")
        return media, title

    async def receive(self, job):
        user = self.owner(job["owner"])
        await self.eligible(user)
        if self.existing(job):
            return "duplicate"
        for row in self.records():
            r = row["value"]
            if (
                r["status"] == "pending"
                and r["owner"] == job["owner"]
                and matches(job, r)
            ):
                return "duplicate"
        media, title = await self.media_detail(job)
        row = {
            **job,
            "season_checked": job["media_type"] == "tv",
            "id": secrets.token_hex(12),
            "source_key": "tmdb",
            "username": user["username"],
            "type": "电影" if job["media_type"] == "movie" else "电视剧",
            "status": "pending",
            "title": str(title)[:250],
            "year": str(media.get("year") or "")[:8],
            "overview": str(media.get("overview") or "")[:1200],
            "vote": media.get("rating") or media.get("vote_average"),
            **{k: str(media.get(k) or "")[:1024] for k in ("poster", "backdrop")},
        }
        bypass = (
            user["is_admin"] or user["username"] in self.cfg["approval_bypass_users"]
        )
        if bypass or not self.cfg["subscribe_approval_enabled"]:
            await self.submit(row, user)
            return "subscribed"
        self.state.set("req." + row["id"], row, expected_version=0)
        return "pending"

    async def act(self, rid, action, operator):
        key = "req." + identifier(rid)
        record = self.state.get_record(key)
        if not record:
            raise Problem("审批记录不存在")
        r = record["value"]
        if action == "delete" and r["status"] != "pending":
            self.state.delete(key, expected_version=record["version"])
            return
        if action not in ("approve", "manual", "reject") or r["status"] != "pending":
            raise Problem("操作无效或已处理")
        if r.get("busy", 0) > time.time():
            raise Problem("申请正在处理，请稍后刷新")
        version = self.state.set(
            key, {**r, "busy": time.time() + 180}, expected_version=record["version"]
        )["version"]
        try:
            if action == "approve":
                user = self.owner(r["owner"])
                if user["username"] != r["username"]:
                    raise Problem("申请人身份已变化")
                await self.eligible(user)
                r["subscribe_id"] = await self.submit(r, user)
        except (Exception, asyncio.CancelledError):
            self.state.set(key, {**r, "busy": 0}, expected_version=version)
            raise
        r.update(
            status={"approve": "approved", "manual": "manual", "reject": "rejected"}[
                action
            ],
            handled_by=operator,
            handled_at=now(),
            busy=0,
        )
        self.state.set(key, r, expected_version=version)

    def admins(self):
        return {
            str(u["telegram_user_id"]): u["username"]
            for u in self.accounts.auth.list_users()
            if u.get("is_admin") and u.get("enabled") and u.get("telegram_user_id")
        }

    async def telegram(self, method, **payload):
        try:
            async with httpx.AsyncClient(timeout=8, trust_env=False) as client:
                response = await client.post(
                    f"https://api.telegram.org/bot{self.token}/{method}", json=payload
                )
                result = response.json()
                if result.get("ok"):
                    return result["result"]
        except (httpx.HTTPError, ValueError):
            pass
        raise Problem("Telegram 请求失败，请检查专用 Bot、Chat ID 和网络")

    @staticmethod
    def card_text(r):
        title = r["title"] + (f" ({r['year']})" if r.get("year") else "")
        lines = [
            "🔔 新订阅审批",
            "",
            f"👤 申请人：{r['username']}",
            f"📌 内容：{title}",
            "📦 类型：" + ("剧集" if r["media_type"] == "tv" else "电影"),
        ]
        if r.get("season"):
            lines.append(f"🧩 季度：第 {r['season']} 季")
        if r.get("vote"):
            lines.append(f"⭐ 评分：{r['vote']}")
        if r.get("overview"):
            text = r["overview"]
            lines.extend(
                ["", "📝 简介：", text[:339] + "…" if len(text) > 340 else text]
            )
        footer = {
            "pending": "⚠️ 通过后将立即提交到 CC。",
            "approved": "✅ 已通过并提交 CC",
            "manual": "📦 已标记手动入库",
            "rejected": "❌ 已拒绝申请",
        }[r["status"]]
        if r.get("subscribe_id"):
            footer += f" #{r['subscribe_id']}"
        if r.get("handled_by"):
            footer += f"（操作人：{r['handled_by']}）"
        return "\n".join([*lines, "", footer])

    async def sync_card(self, record):
        r = record["value"]
        card = r.get("card")
        if r["status"] == "pending" and not card:
            admins = self.admins()
            chat = self.cfg["approval_tg_chat_id"] or next(iter(admins), "")
            if not chat or not admins:
                raise Problem("请先为可用的 CC 管理员绑定 Telegram 用户 ID")

            def button(action, label):
                return {"text": label, "callback_data": f"eum:{action}:{r['id']}"}

            keyboard = {
                "inline_keyboard": [
                    [
                        button("approve", "通过并提交 CC"),
                        button("manual", "标记手动入库"),
                    ],
                    [button("reject", "拒绝申请")],
                ]
            }
            text = self.card_text(r)
            image = r.get("poster") or r.get("backdrop") or ""
            msg = None
            if image.startswith("https://image.tmdb.org/"):
                with suppress(Problem):
                    msg = await self.telegram(
                        "sendPhoto",
                        chat_id=chat,
                        photo=image,
                        caption=text,
                        reply_markup=keyboard,
                    )
            photo = bool(msg)
            if not msg:
                msg = await self.telegram(
                    "sendMessage", chat_id=chat, text=text, reply_markup=keyboard
                )
            r["card"] = {
                "chat_id": str(msg["chat"]["id"]),
                "message_id": msg["message_id"],
                "photo": photo,
            }
        elif card and r["status"] != "pending" and not card.get("closed"):
            photo = card.get("photo")
            await self.telegram(
                "editMessageCaption" if photo else "editMessageText",
                chat_id=card["chat_id"],
                message_id=card["message_id"],
                reply_markup={"inline_keyboard": []},
                **{("caption" if photo else "text"): self.card_text(r)},
            )
            card["closed"] = True
        else:
            return False
        self.state.set(record["key"], r, expected_version=record["version"])
        return True

    async def callback(self, q):
        parts = str(q.get("data") or "").split(":")
        if (
            len(parts) != 3
            or parts[0] != "eum"
            or parts[1] not in {"approve", "manual", "reject"}
        ):
            return False
        sender = str(q.get("from", {}).get("id"))
        msg = q.get("message") or {}
        admin = self.admins().get(sender)
        r = self.state.get("req." + identifier(parts[2])) or {}
        card = r.get("card") or {}
        if (
            not admin
            or str(msg.get("chat", {}).get("id")) != card.get("chat_id")
            or msg.get("message_id") != card.get("message_id")
        ):
            return False
        await self.act(parts[2], parts[1], "Telegram · " + admin)
        return True

    async def run(self):
        counts = {
            "pending": 0,
            "duplicate": 0,
            "subscribed": 0,
            "failed": 0,
            "cards": 0,
            "callbacks": 0,
        }
        for record in self.state.list(prefix="inbox.", limit=10):
            job = record["value"]
            try:
                counts[await self.receive(job)] += 1
            except Exception as exc:  # noqa: BLE001 - isolate failed queue items
                counts["failed"] += 1
                self.context.logger.warning(
                    "申请校验失败：%s",
                    str(exc) if isinstance(exc, Problem) else type(exc).__name__,
                )
                if not isinstance(exc, Problem) and job.get("attempts", 0) < 2:
                    self.state.set(
                        record["key"],
                        {**job, "attempts": job.get("attempts", 0) + 1},
                        expected_version=record["version"],
                        ttl_seconds=86400,
                    )
                    continue
            self.state.delete(record["key"], expected_version=record["version"])
        if (
            self.token
            and self.cfg["approval_notify_telegram"]
            and self.context.config.get("notification_enabled", True)
        ):
            try:
                updates = await self.telegram(
                    "getUpdates",
                    offset=self.state.get("offset", 0),
                    limit=20,
                    allowed_updates=["callback_query"],
                    timeout=0,
                )
                for update in updates:
                    try:
                        query = update.get("callback_query", {})
                        applied = await self.callback(query)
                        if applied:
                            counts["callbacks"] += 1
                        if query.get("id"):
                            # Scheduled polling may exceed Telegram's callback response window.
                            with suppress(Problem):
                                await self.telegram(
                                    "answerCallbackQuery",
                                    callback_query_id=query["id"],
                                    text="处理成功"
                                    if applied
                                    else "无权限或卡片已失效",
                                )
                    except Exception as exc:  # noqa: BLE001 - isolate failed queue items
                        counts["failed"] += 1
                        self.context.logger.warning(
                            "回调处理失败：%s", type(exc).__name__
                        )
                    self.state.set("offset", int(update["update_id"]) + 1)
                for record in self.records():
                    try:
                        if await self.sync_card(record):
                            counts["cards"] += 1
                            if counts["cards"] >= 10:
                                break
                    except Problem as exc:
                        counts["failed"] += 1
                        self.context.logger.warning("%s", str(exc))
                        if counts["failed"] >= 3:
                            break
            except Problem as exc:
                counts["failed"] += 1
                self.context.logger.warning("%s", str(exc))
        self.prune()
        return counts
