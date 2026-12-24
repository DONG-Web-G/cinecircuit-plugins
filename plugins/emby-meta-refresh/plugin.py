from __future__ import annotations

import asyncio
import copy
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from app.modules.plugins.contracts import PluginBase, PluginContext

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


def _resolve_emby_connection(config: dict[str, Any]) -> tuple[str, str]:
    """优先使用配置中手动填写的 API Key，否则复用 CineCircuit 已配置的 Emby 媒体服务器连接信息。"""
    api_key = str(config.get("api_key") or "").strip()
    if api_key:
        return EmbyMetaRefreshPlugin._emby_base(config), api_key
    try:
        from app.modules.config.service import ConfigService

        payload = ConfigService().get_media_servers(redact=False)
    except Exception:
        return "", ""
    rows = payload.get("items") if isinstance(payload, dict) else payload
    enabled_rows = [
        row for row in (rows or []) if isinstance(row, dict) and row.get("enabled", True)
    ]
    by_key: dict[str, dict[str, Any]] = {}
    for row in enabled_rows:
        for key in (row.get("uid"), row.get("id"), row.get("name")):
            text = str(key or "").strip()
            if text:
                by_key.setdefault(text, row)
    raw = config.get("mediaservers") or []
    if isinstance(raw, str):
        selected = [item.strip() for item in raw.split(",") if item.strip()]
    else:
        selected = [str(item).strip() for item in raw if str(item).strip()]
    if selected:
        candidates = [by_key[key] for key in selected if key in by_key]
    else:
        active = str(payload.get("active_id") or "").strip() if isinstance(payload, dict) else ""
        if active and active in by_key:
            active_row = by_key[active]
            candidates = [active_row, *(row for row in enabled_rows if row is not active_row)]
        else:
            candidates = enabled_rows
    for row in candidates:
        provider = str(row.get("provider") or row.get("type") or "").strip().lower()
        if provider != "emby":
            continue
        conf = row.get("config") if isinstance(row.get("config"), dict) else {}
        key = str(conf.get("api_key") or "").strip()
        base_url = str(conf.get("base_url") or "").strip()
        if key and base_url:
            return EmbyMetaRefreshPlugin._emby_base({"emby_host": base_url}), key
    return "", ""


def _enable_config_errors(context: PluginContext) -> list[str]:
    errors = _required_field_errors(getattr(context, "config", None))
    config = dict(context.config or {})
    if not bool(config.get("enabled", False)):
        errors.append("请先在插件配置中开启「启用插件」")
    base, api_key = _resolve_emby_connection(config)
    if not base or not api_key:
        errors.append(
            "未找到可用的 Emby 连接：请选择已启用的 Emby 媒体服务器，或在插件配置中填写「Emby 地址」与「Emby API Key」"
        )
    return errors


_HAN = re.compile(r"[\u3400-\u9fff]")
_EPISODE_RE = re.compile(r"[Ss](\d{1,2})[Ee](\d{1,3})")
_EPISODE_CN_RE = re.compile(r"第\s*(?:[0-9]|[十一二三四五六七八九零])+\s*集")
_SEASON_DIR_RE = re.compile(r"(?i)^(?:season\s*\d+|specials?|s\d{1,2}|第\s*\d+\s*季)$")


def _scrub_secret(value: Any, secret: str) -> str:
    text = str(value or "")
    if secret and secret in text:
        return text.replace(secret, "***")
    return text


def _is_chinese(value: Any) -> bool:
    return bool(value) and bool(_HAN.search(str(value)))


def _clean_series_title(title: str) -> str:
    """把整理历史里的条目名（如「仙逆 S01E171」）还原为剧名。"""

    text = str(title or "").strip()
    if not text:
        return ""
    text = re.sub(r"(?i)[\s._-]*S\d{1,2}E\d{1,3}.*$", "", text).strip()
    text = re.sub(r"(?i)[\s._-]*第\s*\d+\s*集.*$", "", text).strip()
    return text or str(title or "").strip()


def _title_from_path(path: str) -> str:
    """从媒体路径的上级目录名推断媒体标题（去掉 (年份) 与季目录）。"""

    parts = [part for part in str(path or "").replace("\\", "/").split("/") if part]
    if not parts:
        return ""
    for part in reversed(parts[:-1]):
        if _SEASON_DIR_RE.match(part.strip()):
            continue
        text = re.sub(r"\s*[\[(（]\s*(?:19|20)\d{2}\s*[\])）]\s*$", "", part).strip()
        text = re.sub(r"[._]+", " ", text).strip()
        if text:
            return text
    return ""


def _to_simplified(text: str) -> str:
    try:
        from zhconv import zhconv as _zhconv

        return _zhconv.convert(text, "zh-hans")
    except Exception:  # noqa: BLE001
        try:
            from zhconv_rs import zhconv as _zhconv_rs

            return _zhconv_rs(text, "zh-hans")
        except Exception:  # noqa: BLE001
            return text


def _parse_datetime(value: Any) -> datetime | None:
    text = str(value or "").strip()
    if not text:
        return None
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed


class EmbyMetaRefreshPlugin(PluginBase):
    """MoviePilot Emby元数据刷新 1.7.5 逻辑的 CineCircuit 移植。"""

    manifest = manifest

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))

    async def run(self, context: PluginContext) -> dict[str, Any]:
        config = context.config
        if getattr(context, "trigger", "manual") == "scheduled" and not bool(
            config.get("enabled", False)
        ):
            return self._finish(context, {"status": "idle", "reason": "disabled"})

        base, api_key = _resolve_emby_connection(config)
        if not base or not api_key:
            return self._finish(context, {"status": "error", "reason": "missing_emby_api_key"})

        try:
            days = max(1, int(config.get("num") or 5))
        except (TypeError, ValueError):
            days = 5
        replace_meta = str(config.get("ReplaceAllMetadata", "true")).strip().lower()
        replace_images = str(config.get("ReplaceAllImages", "true")).strip().lower()
        if replace_meta not in {"true", "false", "auto"}:
            replace_meta = "true"
        if replace_images not in {"true", "false", "auto"}:
            replace_images = "true"
        refresh_type = str(config.get("refresh_type") or "历史记录")
        actor_chi = bool(config.get("actor_chi", False))
        actor_path = str(config.get("actor_path") or "").strip()
        raw_interval = config.get("interval")
        if raw_interval in (None, ""):
            interval = 5
        else:
            try:
                interval = max(0, int(raw_interval))
            except (TypeError, ValueError):
                interval = 5
        if not await self._server_selected(context, config):
            return self._finish(
                context, {"status": "idle", "reason": "no_selected_emby_server"}
            )

        started = time.monotonic()
        store = context.state.scoped("emby-meta-refresh")
        try:
            saved_episodes = store.get("episodes_images")
        except Exception:  # noqa: BLE001
            saved_episodes = None
        episodes_images = (
            [str(value) for value in saved_episodes if value]
            if isinstance(saved_episodes, list)
            else []
        )
        summary: dict[str, Any] = {
            "status": "completed",
            "refresh_type": refresh_type,
            "days": days,
            "refreshed": 0,
            "skipped": 0,
            "failed": 0,
            "updated_people": 0,
            "items": [],
            "errors": [],
        }
        headers = {"Accept": "application/json", "X-Emby-Token": api_key}
        async with httpx.AsyncClient(timeout=30.0, headers=headers, follow_redirects=True) as client:
            state = {
                "client": client,
                "base": base,
                "api_key": api_key,
                "context": context,
                "summary": summary,
                "actor_chi": actor_chi,
                "actor_path": actor_path,
                "replace_meta": replace_meta,
                "replace_images": replace_images,
                "interval": interval,
                "episodes_images": episodes_images,
                "user_id": "",
            }
            try:
                state["user_id"] = await self._user_id(client, base, api_key)
                if refresh_type == "历史记录":
                    await self._refresh_history(state, days)
                else:
                    await self._refresh_latest(state, days)

                logger = context.logger
                logger.info(
                    "刷新媒体库元数据完成：刷新 %s，跳过 %s，失败 %s，演员更新 %s",
                    summary["refreshed"],
                    summary["skipped"],
                    summary["failed"],
                    summary["updated_people"],
                )
            except Exception as error:  # noqa: BLE001
                safe_error = _scrub_secret(error, api_key)
                summary["status"] = "error"
                summary["reason"] = f"{type(error).__name__}: {safe_error}"
                context.logger.warning("Emby 元数据刷新失败：%s", safe_error)

        if len(episodes_images) > 500:
            del episodes_images[:-500]
        try:
            store.set("episodes_images", episodes_images)
        except Exception:  # noqa: BLE001
            pass
        if summary["status"] == "completed" and summary["failed"]:
            summary["status"] = "partial" if summary["refreshed"] else "failed"
        summary["updated"] = summary["refreshed"]
        summary["duration_seconds"] = round(time.monotonic() - started, 2)
        summary["finished_at"] = time.strftime("%Y-%m-%d %H:%M:%S")
        return self._finish(context, summary)

    # ------------------------------------------------------------------ 历史记录

    async def _refresh_history(self, state: dict[str, Any], days: int) -> None:
        context: PluginContext = state["context"]
        summary = state["summary"]
        # MP 1.7.5：历史记录模式固定强制覆盖元数据与图片（与配置项无关）
        state["replace_meta"] = "true"
        state["replace_images"] = "true"
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        try:
            history = await context.organizer.history(limit=500)
        except Exception as error:  # noqa: BLE001
            summary["errors"].append(f"读取整理历史失败：{_scrub_secret(error, state['api_key'])}")
            return
        entries = [
            entry
            for entry in history.get("items") or []
            if (created := _parse_datetime(entry.get("created_at"))) is not None
            and created >= cutoff
        ]
        if not entries:
            context.logger.info("%s天内没有媒体库入库记录", days)
            return
        context.logger.info("开始刷新媒体库元数据，最近 %s 天内入库媒体：%s个", days, len(entries))

        for index, entry in enumerate(entries):
            title = str(entry.get("title") or "").strip()
            path = str(entry.get("path") or "")
            if not title and not path:
                continue
            media_type = str(entry.get("media_type") or "").casefold()
            episode_match = _EPISODE_RE.search(path) or _EPISODE_RE.search(title)
            is_tv = bool(episode_match) or media_type in {
                "tv",
                "series",
                "episode",
                "show",
                "电视剧",
            }
            if not is_tv:
                await self._refresh_history_movie(state, entry, title, path)
            else:
                season = int(episode_match.group(1)) if episode_match else None
                episode = int(episode_match.group(2)) if episode_match else None
                await self._refresh_history_episode(state, title, path, season, episode)
            if state["interval"] and index < len(entries) - 1:
                await asyncio.sleep(state["interval"])

    async def _refresh_history_movie(
        self, state: dict[str, Any], entry: dict[str, Any], title: str, path: str = ""
    ) -> None:
        context: PluginContext = state["context"]
        summary = state["summary"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        candidates = self._title_candidates(title, path)
        found = await self._search_first(client, base, api_key, candidates, "Movie")
        if not found:
            summary["skipped"] += 1
            display = candidates[0] if candidates else title
            summary["errors"].append(f"Emby中没有找到{display}")
            context.logger.warning("Emby中没有找到%s", display)
            return
        item_id = str(found.get("Id") or "")
        await self._refresh_item(state, item_id, str(found.get("Name") or title), "Movie")
        if state["actor_chi"]:
            await self._update_people_chi(
                state, item_id, str(found.get("Name") or title), "movie", None
            )

    async def _refresh_history_episode(
        self,
        state: dict[str, Any],
        title: str,
        path: str,
        season: int | None,
        episode: int | None,
    ) -> None:
        context: PluginContext = state["context"]
        summary = state["summary"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        candidates = self._title_candidates(title, path)
        series = await self._search_first(client, base, api_key, candidates, "Series")
        if not series:
            summary["skipped"] += 1
            display = candidates[0] if candidates else title
            summary["errors"].append(f"Emby中没有找到{display}")
            context.logger.warning("Emby中没有找到%s", display)
            return
        series_id = str(series.get("Id") or "")
        if not series_id:
            summary["skipped"] += 1
            return
        episodes: list[dict[str, Any]] = []
        if season is not None:
            response = await self._request(
                client,
                "GET",
                f"{base}/Shows/{series_id}/Episodes",
                params={"Season": season, "IsMissing": "false"},
                headers={"X-Emby-Token": api_key},
            )
            if response.status_code == 200:
                episodes = list((response.json() or {}).get("Items") or [])
        if not episodes:
            # 没有季集信息时刷新剧集（Series）本身
            await self._refresh_item(state, series_id, str(series.get("Name") or title), "Series")
            if state["actor_chi"]:
                await self._update_people_chi(
                    state, series_id, str(series.get("Name") or title), "tv", season
                )
            return
        target = None
        for item in episodes:
            if season is not None:
                raw_parent = item.get("ParentIndexNumber")
                try:
                    if raw_parent is None or int(raw_parent) != season:
                        continue
                except (TypeError, ValueError):
                    continue
            if episode is not None:
                raw_index = item.get("IndexNumber")
                try:
                    if raw_index is None or int(raw_index) != episode:
                        continue
                except (TypeError, ValueError):
                    continue
            target = item
            break
        if target is None:
            summary["skipped"] += 1
            return
        episode_id = str(target.get("Id") or "")
        ep_tag = f"S{season:02d}E{episode:02d}" if season is not None and episode is not None else ""
        await self._refresh_item(
            state,
            episode_id,
            f"{series.get('Name') or title} {ep_tag} {target.get('Name') or ''}".strip(),
            "Episode",
        )
        if state["actor_chi"]:
            await self._update_people_chi(
                state, series_id, str(series.get("Name") or title), "tv", season
            )

    @classmethod
    def _title_candidates(cls, title: str, path: str) -> list[str]:
        candidates: list[str] = []
        for value in (title, _clean_series_title(title), _title_from_path(path)):
            text = str(value or "").strip()
            if text and text not in candidates:
                candidates.append(text)
        return candidates

    async def _search_first(
        self,
        client: httpx.AsyncClient,
        base: str,
        api_key: str,
        candidates: list[str],
        include_type: str,
    ) -> dict[str, Any] | None:
        for candidate in candidates:
            found = await self._search_item(client, base, api_key, candidate, include_type)
            if found:
                return found
        return None

    async def _search_item(
        self,
        client: httpx.AsyncClient,
        base: str,
        api_key: str,
        title: str,
        include_type: str,
        *,
        year: Any = None,
    ) -> dict[str, Any] | None:
        """按 MP 原版的严格匹配规则查找媒体项：名称相等且年份一致。

        MP 原型 __get_emby_series_id_by_name / get_movies 都不接受模糊命中，
        更不会在搜索失败时回退 items[0]——那会误刷同名/近似条目。
        """
        if not title:
            return None
        response = await self._request(
            client,
            "GET",
            f"{base}/Items",
            params={
                "SearchTerm": title,
                "IncludeItemTypes": include_type,
                "Recursive": "true",
                "Limit": 10,
                "Fields": "ProductionYear,ProviderIds",
            },
            headers={"X-Emby-Token": api_key},
        )
        if response.status_code >= 400:
            return None
        items = list((response.json() or {}).get("Items") or [])
        key = title.casefold()
        year_text = str(year).strip() if year not in (None, "") else ""
        for item in items:
            if str(item.get("Name") or "").casefold() != key:
                continue
            # 有年份时要求一致（MP: not year or ProductionYear == year）；无年份则接受精确同名
            if year_text and str(item.get("ProductionYear") or "").strip() != year_text:
                continue
            return item
        return None

    # ------------------------------------------------------------------ 最新入库

    async def _refresh_latest(self, state: dict[str, Any], days: int) -> None:
        context: PluginContext = state["context"]
        summary = state["summary"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        user_id: str = state["user_id"]
        if not user_id:
            summary["errors"].append("Emby 没有可用用户")
            return
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        response = await self._request(
            client,
            "GET",
            f"{base}/Users/{user_id}/Items",
            params={
                "Limit": 1000,
                "SortBy": "DateCreated,SortName",
                "SortOrder": "Descending",
                "IncludeItemTypes": "Episode,Movie",
                "Recursive": "true",
                "Fields": "DateCreated,Overview,PrimaryImageAspectRatio,ProductionYear",
            },
            headers={"X-Emby-Token": api_key},
        )
        response.raise_for_status()
        rows = list((response.json() or {}).get("Items") or [])
        latest: list[dict[str, Any]] = []
        for item in rows:
            created = _parse_datetime(item.get("DateCreated"))
            if created is None or created > cutoff:
                latest.append(item)
            else:
                break
        if not latest:
            context.logger.error("Emby中没有最新媒体")
            return
        context.logger.info("开始刷新媒体库元数据，%s 天内最新媒体：%s 个", days, len(latest))

        handle_items: dict[str, dict[str, Any]] = {}
        for index, item in enumerate(latest):
            item_type = str(item.get("Type") or "")
            is_episode = item_type == "Episode"
            name = str(item.get("Name") or "")
            series_name = str(item.get("SeriesName") or "")
            title = (
                f"{series_name} S{int(item.get('ParentIndexNumber') or 0):02d}E{int(item.get('IndexNumber') or 0):02d} {name}"
                if is_episode
                else name
            )
            context.logger.info(
                "开始刷新媒体库元数据，最新媒体：%s %s %s",
                "电视剧" if is_episode else "电影",
                title,
                item.get("Id"),
            )
            item_id = str(item.get("Id") or "")
            if not item_id:
                continue

            refresh_meta = str(state["replace_meta"])
            refresh_image = str(state["replace_images"])
            if refresh_meta == "auto":
                # 仅剧集且（标题带第X集 / 缺少简介 / 简介无中文）时强制刷新元数据
                refresh_meta = "false"
                overview = str(item.get("Overview") or "")
                if is_episode and (
                    _EPISODE_CN_RE.search(name)
                    or not overview
                    or not _is_chinese(overview)
                ):
                    refresh_meta = "true"
            # auto 图片模式（对齐 MP）：仅对剧集生效——每个剧集强制覆盖图片一次，
            # 成功后记入 episodes_images 缓存，之后跳过，避免每轮重复全量刷图。
            # CineCircuit 无单集 still 接口，改由 Emby 自身的 FullRefresh + ReplaceAllImages
            # 拉取其已配置的图源，效果与 MP 直设 TMDB still 一致，且不依赖插件内图床。
            auto_image_episode = False
            if refresh_image == "auto":
                refresh_image = "false"
                if is_episode and item_id not in state["episodes_images"]:
                    refresh_image = "true"
                    auto_image_episode = True
            if refresh_meta == "true" or refresh_image == "true":
                refreshed_before = summary["refreshed"]
                await self._refresh_item(
                    state,
                    item_id,
                    title,
                    "Episode" if is_episode else "Movie",
                    refresh_meta=refresh_meta,
                    refresh_image=refresh_image,
                )
                # 仅在本次刷新成功后缓存，失败则下轮重试
                if auto_image_episode and summary["refreshed"] > refreshed_before:
                    state["episodes_images"].append(item_id)
                    context.logger.info(
                        "最新媒体：剧集 %s 图片已强制刷新并缓存，后续跳过", item_id
                    )
                if state["interval"] and index < len(latest) - 1:
                    await asyncio.sleep(state["interval"])
            else:
                # 元数据与图片都不需要覆盖刷新（MP 同条件跳过）
                summary["skipped"] += 1
                context.logger.info(
                    "最新媒体：%s %s %s 元数据完整，跳过处理",
                    "电视剧" if is_episode else "电影",
                    title,
                    item_id,
                )

            if state["actor_chi"]:
                series_id = str(item.get("SeriesId") or "")
                key = (
                    f"{item_type}-{series_id or series_name}"
                    if is_episode
                    else f"{item_type}-{item_id or name}"
                )
                peoples = None
                if key not in handle_items:
                    peoples = await self._update_people_chi(
                        state,
                        series_id or item_id if is_episode else item_id,
                        series_name if is_episode else name,
                        "tv" if is_episode else "movie",
                        item.get("ParentIndexNumber") if is_episode else None,
                    )
                    if not is_episode:
                        handle_items[key] = {}
                if is_episode:
                    item_dicts = handle_items.get(key, {})
                    item_ids = list(item_dicts.get("itemIds") or [])
                    item_actors = item_dicts.get("actors") or []
                    item_ids.append(item_id)
                    entry_data: dict[str, Any] = {"itemIds": item_ids}
                    resolved_actors = peoples if peoples else item_actors
                    if resolved_actors:
                        entry_data["actors"] = resolved_actors
                    handle_items[key] = entry_data

        for value in handle_items.values():
            if not value:
                continue
            item_ids = value.get("itemIds") or []
            item_actors = value.get("actors") or []
            if not item_actors:
                continue
            for item_id in item_ids:
                try:
                    item_info = await self._get_item_info_raw(
                        client, base, api_key, user_id, item_id
                    )
                    if not item_info:
                        continue
                    if item_actors == item_info.get("People"):
                        context.logger.warning("最新媒体 %s 演员信息已更新，跳过", item_id)
                        continue
                    item_info["People"] = item_actors
                    locked = list(item_info.get("LockedFields") or [])
                    if "Cast" not in locked:
                        locked.append("Cast")
                    item_info["LockedFields"] = locked
                    flag = await self._set_iteminfo(client, base, api_key, item_id, item_info)
                    if flag:
                        summary["updated_people"] += 1
                    context.logger.info("最新媒体 %s 演员信息完成 %s", item_id, flag)
                except Exception as error:  # noqa: BLE001
                    safe_error = _scrub_secret(error, api_key)
                    summary["errors"].append(f"剧集演员写入失败 {item_id}: {safe_error}")
                    context.logger.warning("剧集演员写入失败：%s - %s", item_id, safe_error)

    # ------------------------------------------------------------------ 演员中文

    async def _update_people_chi(
        self,
        state: dict[str, Any],
        item_id: str,
        title: str,
        media_type: str,
        season: int | None,
    ) -> list[dict[str, Any]] | None:
        if not item_id:
            return None
        context: PluginContext = state["context"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        user_id: str = state["user_id"]
        item_info = await self._get_item_info_raw(client, base, api_key, user_id, item_id)
        if not item_info:
            return None
        actor_path = state["actor_path"]
        if actor_path:
            path = str(item_info.get("Path") or "")
            if not any(keyword in path for keyword in actor_path.split(",") if keyword):
                return None
        imdb_id = str((item_info.get("ProviderIds") or {}).get("Imdb") or "")
        if not self._need_trans_actor(item_info):
            context.logger.info(
                "媒体 %s (%s) 演员信息无需更新", title, item_info.get("ProductionYear")
            )
            return item_info.get("People")
        context.logger.info(
            "开始获取 %s (%s) 的豆瓣演员信息 ...", title, item_info.get("ProductionYear")
        )
        douban_actors = await self._get_douban_actors(
            state,
            title=title,
            imdb_id=imdb_id,
            media_type=media_type,
            year=item_info.get("ProductionYear"),
        )
        if not douban_actors:
            context.logger.info(
                "未找到 %s (%s) 的豆瓣演员信息", title, item_info.get("ProductionYear")
            )
            return None
        return await self._update_peoples(state, item_id, item_info, douban_actors)

    @staticmethod
    def _need_trans_actor(item: dict[str, Any]) -> bool:
        for person in item.get("People") or []:
            if not isinstance(person, dict):
                continue
            if person.get("Name") and not _is_chinese(person.get("Name")):
                return True
            if person.get("Role") and not _is_chinese(person.get("Role")):
                return True
        return False

    async def _update_peoples(
        self,
        state: dict[str, Any],
        item_id: str,
        item_info: dict[str, Any],
        douban_actors: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        context: PluginContext = state["context"]
        summary = state["summary"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        peoples: list[dict[str, Any]] = []
        need_update = False
        for people in item_info.get("People") or []:
            if not isinstance(people, dict) or not people.get("Name"):
                continue
            if _is_chinese(people.get("Name")) and _is_chinese(people.get("Role")):
                peoples.append(people)
                continue
            info = await self._update_people(state, people, douban_actors)
            if info:
                context.logger.info(
                    "更新演职人员 %s (%s) 信息：%s (%s)",
                    people.get("Name"),
                    people.get("Role"),
                    info.get("Name"),
                    info.get("Role"),
                )
                need_update = True
                peoples.append(info)
            else:
                peoples.append(people)
        item_name = "{} ({})".format(item_info.get("Name"), item_info.get("ProductionYear"))
        if peoples and need_update:
            item_info["People"] = peoples
            locked = list(item_info.get("LockedFields") or [])
            if "Cast" not in locked:
                locked.append("Cast")
            item_info["LockedFields"] = locked
            flag = await self._set_iteminfo(client, base, api_key, item_id, item_info)
            if flag:
                summary["updated_people"] += 1
            context.logger.info("更新媒体 %s 演员信息完成 %s", item_name, flag)
        else:
            context.logger.info("媒体 %s 演员信息无需更新", item_name)
        return list(item_info.get("People") or [])

    async def _update_people(
        self,
        state: dict[str, Any],
        people: dict[str, Any],
        douban_actors: list[dict[str, Any]] | None,
    ) -> dict[str, Any] | None:
        context: PluginContext = state["context"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        user_id: str = state["user_id"]
        ret_people = copy.deepcopy(people)
        person_id = str(people.get("Id") or "")
        if not person_id:
            return None
        try:
            personinfo = await self._get_item_info_raw(
                client, base, api_key, user_id, person_id, fields="ChannelMappingInfo"
            )
            if not personinfo:
                context.logger.debug("未找到人物 %s 的信息", people.get("Name"))
                return None
            updated_name = False
            updated_overview = False
            update_character = False
            profile_url = ""

            provider_ids = personinfo.get("ProviderIds") or {}
            person_tmdbid = provider_ids.get("Tmdb") or provider_ids.get("tmdb")
            if person_tmdbid:
                detail = await self._tmdb_person(state, str(person_tmdbid), str(people.get("Name") or ""))
                if detail:
                    cn_name = self._tmdb_chinese_name(detail)
                    if detail.get("profile"):
                        profile_url = str(detail.get("profile") or "")
                    if cn_name:
                        personinfo["Name"] = cn_name
                        ret_people["Name"] = cn_name
                        updated_name = True
                        biography = detail.get("biography")
                        if biography and _is_chinese(biography):
                            personinfo["Overview"] = biography
                            updated_overview = True

            if douban_actors and (
                not updated_name or not updated_overview or not update_character
            ):
                for actor in douban_actors:
                    if not isinstance(actor, dict):
                        continue
                    latin_name = actor.get("latin_name") or actor.get("original_name") or ""
                    actor_name = str(actor.get("name") or "")
                    if not (
                        (latin_name and str(latin_name) == str(people.get("Name")))
                        or (actor_name and actor_name == str(people.get("Name")))
                    ):
                        continue
                    if not updated_name and actor_name:
                        personinfo["Name"] = actor_name
                        ret_people["Name"] = actor_name
                        updated_name = True
                    if not updated_overview and actor.get("title"):
                        personinfo["Overview"] = str(actor.get("title"))
                        updated_overview = True
                    if not update_character and actor.get("character"):
                        character = re.sub(r"饰\s+", "", str(actor.get("character")))
                        character = character.replace("演员", "")
                        character = re.sub("voice", "配音", character)
                        character = re.sub("Director", "导演", character)
                        if character:
                            ret_people["Role"] = character
                            update_character = True
                    if not profile_url:
                        avatar = actor.get("avatar")
                        if isinstance(avatar, dict) and avatar.get("large"):
                            profile_url = str(avatar.get("large"))
                        elif isinstance(avatar, str) and avatar:
                            profile_url = avatar
                    break

            if profile_url:
                await self._set_item_image(state, person_id, profile_url)

            locked = list(personinfo.get("LockedFields") or [])
            if updated_name and "Name" not in locked:
                locked.append("Name")
            if updated_overview and "Overview" not in locked:
                locked.append("Overview")
            if locked:
                personinfo["LockedFields"] = locked

            if updated_name or updated_overview or update_character:
                ret = await self._set_iteminfo(client, base, api_key, person_id, personinfo)
                if ret:
                    return ret_people
            else:
                context.logger.debug("人物 %s 未找到中文数据", people.get("Name"))
                return None
        except Exception as error:  # noqa: BLE001
            context.logger.warning("更新人物信息失败：%s - %s", people.get("Name"), _scrub_secret(error, api_key))
        return None

    async def _tmdb_person(
        self, state: dict[str, Any], tmdb_id: str, name: str
    ) -> dict[str, Any]:
        context: PluginContext = state["context"]
        payload = {
            "source_key": "tmdb",
            "source_id": str(tmdb_id),
            "tmdb_id": str(tmdb_id),
            "name": name,
        }
        try:
            detail = await context.media.person_detail("tmdb", payload)
        except Exception as error:  # noqa: BLE001
            context.logger.debug("TMDB 人物详情读取失败：%s - %s", tmdb_id, error)
            return {}
        if not isinstance(detail, dict):
            return {}
        profile = detail.get("profile") or detail.get("poster") or ""
        if profile and not str(profile).startswith(("http://", "https://", "/")):
            profile = ""
        return {
            "name": detail.get("name") or "",
            "also_known_as": list(detail.get("also_known_as") or detail.get("aliases") or []),
            "biography": detail.get("biography") or "",
            "profile": str(profile or ""),
        }

    @staticmethod
    def _tmdb_chinese_name(detail: dict[str, Any]) -> str:
        for name in detail.get("also_known_as") or []:
            if name and _is_chinese(name):
                return _to_simplified(str(name))
        name = str(detail.get("name") or "")
        if name and _is_chinese(name):
            return _to_simplified(name)
        return ""

    async def _get_douban_actors(
        self,
        state: dict[str, Any],
        *,
        title: str,
        imdb_id: str,
        media_type: str,
        year: Any,
    ) -> list[dict[str, Any]]:
        context: PluginContext = state["context"]
        cc_type = "tv" if media_type in {"tv", "series", "episode"} else "movie"
        year_text = str(year or "")[:4]
        try:
            identity = await context.media.search_source_identity(
                source="douban", title=title, media_type=cc_type, year=year_text
            )
        except Exception as error:  # noqa: BLE001
            context.logger.debug("豆瓣身份匹配失败：%s - %s", title, error)
            identity = None
        if not isinstance(identity, dict):
            return []
        source_key = str(identity.get("source_key") or identity.get("source") or "douban").casefold()
        if source_key != "douban":
            return []
        source_id = str(identity.get("source_id") or identity.get("id") or "")
        if not source_id:
            return []
        try:
            detail = await context.media.detail(
                "douban",
                {
                    "source_id": source_id,
                    "media_type": cc_type,
                    "title": title,
                    "year": year_text,
                    "include_recommendations": False,
                    "include_library": False,
                },
            )
        except Exception as error:  # noqa: BLE001
            context.logger.debug("豆瓣详情读取失败：%s - %s", title, error)
            return []
        if not isinstance(detail, dict):
            return []
        rows: list[dict[str, Any]] = []
        for group in ("cast", "actors", "directors"):
            for actor in detail.get(group) or []:
                if not isinstance(actor, dict):
                    continue
                if group in {"cast", "actors"}:
                    rows.append(actor)
                else:
                    rows.append(
                        {key: value for key, value in actor.items() if key not in {"character", "role"}}
                    )
        return rows

    async def _set_item_image(self, state: dict[str, Any], item_id: str, image_url: str) -> None:
        context: PluginContext = state["context"]
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        try:
            content = await context.media.download_image(image_url)
        except Exception as error:  # noqa: BLE001
            context.logger.warning("下载人物图片失败：%s - %s", item_id, _scrub_secret(error, api_key))
            return
        if not content:
            return
        content_type = "image/jpeg"
        if content.startswith(b"\x89PNG\r\n\x1a\n"):
            content_type = "image/png"
        elif content[:4] == b"RIFF" and content[8:12] == b"WEBP":
            try:
                from io import BytesIO

                from PIL import Image

                with Image.open(BytesIO(content)) as image:
                    image.seek(0)
                    output = BytesIO()
                    image.convert("RGBA" if "A" in image.getbands() else "RGB").save(
                        output, "PNG"
                    )
                    content = output.getvalue()
                content_type = "image/png"
            except Exception:  # noqa: BLE001
                content_type = "image/webp"
        elif content[:6] in (b"GIF87a", b"GIF89a"):
            content_type = "image/gif"
        try:
            response = await self._request(
                client,
                "POST",
                f"{base}/Items/{item_id}/Images/Primary",
                content=content,
                headers={"Content-Type": content_type, "X-Emby-Token": api_key},
            )
            if response.status_code not in (200, 204):
                context.logger.warning(
                    "更新人物图片失败：%s HTTP %s", item_id, response.status_code
                )
        except Exception as error:  # noqa: BLE001
            context.logger.warning("更新人物图片失败：%s - %s", item_id, _scrub_secret(error, api_key))

    # ------------------------------------------------------------------ Emby HTTP

    @staticmethod
    def _emby_base(config: dict[str, Any]) -> str:
        base = str(config.get("emby_host") or "http://127.0.0.1:8096").strip().rstrip("/")
        if not base.startswith(("http://", "https://")):
            base = "http://" + base
        # Emby/Jellyfin 的 API 前缀固定为 /emby；用户可能已经填了带 /emby 的地址，
        # 只在缺失时追加，避免 /emby/emby 这种双前缀导致全程 404。
        from urllib.parse import urlsplit

        path = urlsplit(base).path.rstrip("/")
        if path != "/emby" and not path.endswith("/emby"):
            base = base + "/emby"
        return base

    @staticmethod
    async def _request(
        client: httpx.AsyncClient,
        method: str,
        url: str,
        *,
        attempts: int = 3,
        **kwargs: Any,
    ) -> httpx.Response:
        """对 Emby 请求的网络超时与 429/5xx 做有限重试，避免一次抖动让整轮任务失败。"""

        last_error: Exception | None = None
        response: httpx.Response | None = None
        for attempt in range(max(1, attempts)):
            try:
                response = await client.request(method, url, **kwargs)
                if response.status_code in {429, 502, 503, 504} and attempt + 1 < attempts:
                    await asyncio.sleep(1.5 * (attempt + 1))
                    continue
                return response
            except httpx.TransportError as error:
                last_error = error
                if attempt + 1 >= attempts:
                    raise
                await asyncio.sleep(1.5 * (attempt + 1))
        if last_error is not None:
            raise last_error
        assert response is not None
        return response

    async def _user_id(self, client: httpx.AsyncClient, base: str, api_key: str) -> str:
        response = await self._request(
            client, "GET", f"{base}/Users", headers={"X-Emby-Token": api_key}
        )
        if response.status_code != 200:
            return ""
        rows = list(response.json() or [])
        for row in rows:
            if row.get("Id") and not row.get("Policy", {}).get("IsDisabled") and row.get("Policy", {}).get("IsAdministrator"):
                return str(row["Id"])
        for row in rows:
            if row.get("Id") and not row.get("Policy", {}).get("IsDisabled"):
                return str(row["Id"])
        return ""

    async def _get_item_info_raw(
        self,
        client: httpx.AsyncClient,
        base: str,
        api_key: str,
        user_id: str,
        item_id: str,
        *,
        fields: str = "",
    ) -> dict[str, Any]:
        params: dict[str, Any] = {}
        if fields:
            params["Fields"] = fields
        path = f"{base}/Users/{user_id}/Items/{item_id}" if user_id else f"{base}/Items/{item_id}"
        response = await self._request(
            client,
            "GET",
            path,
            params=params or None,
            headers={"X-Emby-Token": api_key},
        )
        if response.status_code != 200:
            return {}
        payload = response.json()
        return payload if isinstance(payload, dict) else {}

    async def _set_iteminfo(
        self,
        client: httpx.AsyncClient,
        base: str,
        api_key: str,
        item_id: str,
        item_info: dict[str, Any],
    ) -> bool:
        try:
            response = await self._request(
                client,
                "POST",
                f"{base}/Items/{item_id}",
                params={"reqformat": "json"},
                headers={"X-Emby-Token": api_key},
                json=item_info,
            )
            if response.status_code in (200, 204):
                return True
            return False
        except Exception:  # noqa: BLE001
            return False

    async def _refresh_raw(
        self,
        state: dict[str, Any],
        item_id: str,
        refresh_meta: str | None = None,
        refresh_image: str | None = None,
    ) -> None:
        client: httpx.AsyncClient = state["client"]
        base: str = state["base"]
        api_key: str = state["api_key"]
        summary = state["summary"]
        meta_flag = refresh_meta or state["replace_meta"]
        image_flag = refresh_image or state["replace_images"]
        try:
            response = await self._request(
                client,
                "POST",
                f"{base}/Items/{item_id}/Refresh",
                params={
                    "Recursive": "true",
                    "MetadataRefreshMode": "FullRefresh",
                    "ImageRefreshMode": "FullRefresh",
                    "ReplaceAllMetadata": meta_flag,
                    "ReplaceAllImages": image_flag,
                },
                headers={"X-Emby-Token": api_key},
            )
            if response.status_code >= 400:
                raise RuntimeError(f"HTTP {response.status_code}")
            summary["refreshed"] += 1
            if len(summary["items"]) < 50:
                summary["items"].append(item_id)
        except Exception as error:  # noqa: BLE001
            summary["failed"] += 1
            detail = _scrub_secret(error, api_key).strip()
            text = f"{type(error).__name__}{': ' + detail if detail else ''}"
            if len(summary["errors"]) < 10:
                summary["errors"].append(f"{item_id}: {text}")
            state["context"].logger.warning("通知 Emby 刷新失败：%s - %s", item_id, text)

    async def _refresh_item(
        self,
        state: dict[str, Any],
        item_id: str,
        title: str,
        item_type: str,
        *,
        refresh_meta: str | None = None,
        refresh_image: str | None = None,
    ) -> None:
        await self._refresh_raw(
            state, item_id, refresh_meta=refresh_meta, refresh_image=refresh_image
        )
        if len(state["summary"]["items"]) <= 50:
            state["context"].logger.info("已通知刷新Emby %s：%s item_id:%s", item_type, title, item_id)

    async def _server_selected(self, context: PluginContext, config: dict[str, Any]) -> bool:
        raw = config.get("mediaservers") or []
        if isinstance(raw, str):
            selected = [item.strip() for item in raw.split(",") if item.strip()]
        else:
            selected = [str(item).strip() for item in raw if str(item).strip()]
        if not selected:
            # 与 MP 一致：留空表示全部 Emby 媒体服务器
            return True
        try:
            payload = await context.media_servers.configurations()
        except Exception as error:  # noqa: BLE001
            context.logger.warning("无法确认所选媒体服务器，跳过本轮刷新：%s", error)
            return False
        keys: set[str] = set()
        for item in payload.get("items") or []:
            if item.get("enabled", True):
                keys.add(str(item.get("id") or ""))
                keys.add(str(item.get("uid") or ""))
                keys.add(str(item.get("name") or ""))
        matched = [key for key in selected if key in keys]
        if not matched:
            return False
        if len(matched) > 1:
            # 宿主网关不暴露各服务器的地址/密钥，本插件只能通过 emby_host + api_key
            # 连接单台 Emby；多选时明确告知实际刷新目标，避免静默误导。
            context.logger.warning(
                "已选择 %s 台媒体服务器，但元数据刷新按配置 emby_host 仅作用于单台 Emby",
                len(matched),
            )
        return True

    def _finish(self, context: PluginContext, summary: dict[str, Any]) -> dict[str, Any]:
        if summary.get("status") != "idle":
            try:
                context.state.scoped("emby-meta-refresh").set("last_run", summary)
            except Exception:  # noqa: BLE001
                pass
        return summary
