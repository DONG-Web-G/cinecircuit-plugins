"""将 CineCircuit V3 的通知推送到 MeoW。"""

import asyncio
import json
import re
import threading
import time
from collections.abc import Mapping
from datetime import datetime, timedelta
from http.client import HTTPException
from threading import Lock
from typing import Any, Optional, Type
from urllib.parse import quote, urlencode, urlsplit
from uuid import uuid4

from pydantic import BaseModel, Field

from .compat import (
    ActionContext,
    Event,
    EventType,
    MessageType,
    Response,
    RequestUtils,
    _PluginBase,
    eventmanager,
    logger,
    run_cc_agent,
    scheduler,
    settings,
)

from .dashboard import build_overview_dashboard, build_overview_metrics, day_count, status_label
from .notice import (
    DEFAULT_BODY_FONT_SIZE,
    DEFAULT_CARD_WIDTH,
    DEFAULT_RICH_WIDTH,
    MAX_BODY_FONT_SIZE,
    MIN_BODY_FONT_SIZE,
    CC_ICON,
    RENDER_MODES,
    Notice,
    as_mapping,
    build_notice,
    clean,
    normalize_body_font_size,
    normalize_rich_width,
    web_url,
)

DEFAULT_SERVER = "https://api.chuckfang.com"
# 手机国内直连 image.tmdb.org 不稳定，发送前统一换成公共图床代理（缓存源图，手机免代理可达）。
# 原 melonhu 镜像已关停（DEPLOYMENT_DISABLED），改用 images.weserv.nl：
#   https://image.tmdb.org/t/p/w500/x.jpg → https://images.weserv.nl/?url=image.tmdb.org/t/p/w500/x.jpg
# 图床若再失效，只需改 TMDB_IMAGE_MIRROR 一个常量并升版，不要动排版逻辑。
TMDB_IMAGE_ORIGIN = "https://image.tmdb.org"
TMDB_IMAGE_MIRROR = "https://images.weserv.nl/?url=image.tmdb.org"
# 可回复任务保留时长（秒）：只要任务没被服务端关闭就一直沿用，
# 这样一周前甚至一个月前的通知上的「回复 Agent」仍指向同一任务。
REPLY_TASK_IDLE_SECONDS = 365 * 24 * 3600
# 服务端规定「任务自最近一次登记起有效 7 天，发送后续通知会续期」，
# 而续期唯一手段就是发一条通知（没有静默续期接口），这条通知必然出现在手机上。
# 用户不希望收到任何「续期提示」，故默认关闭主动续期：
#   - 正常对话时，每次 AI 回复本身就是一条同 taskId 的通知，会自动续期；
#   - 连续 7 天完全不对话，服务端任务才过期（pull 拿到 closed 后插件自动清理）。
# 如需恢复「长期不过期」的续期提示，把下面开关改回 True 即可。
REPLY_AUTO_RENEW = False
REPLY_TASK_RENEW_SECONDS = 5 * 24 * 3600
# 手机回复拉取间隔（秒）。官方要求同一任务两次拉取至少间隔 50 秒，
# 用户希望更快，故从 5 秒起步：服务端允许就一直 5 秒；一旦返回限流，
# 自动按 retryAfter（没有就翻倍）回退并封顶 60 秒，之后按服务端允许的节奏拉取。
REPLY_PULL_START_INTERVAL = 5
REPLY_PULL_MAX_INTERVAL = 55
# 可回复任务落盘键：插件重载/重装后靠它恢复 taskId，否则手机上的回复无人拉取
REPLY_TASK_KEY = "reply_task"
OVERVIEW_KEY = "overview"
OVERVIEW_NAME = "MeoW 推送概览"
OVERVIEW_TITLE = "MeoW 消息通知"
HISTORY_LIMIT = 30
EMPTY_STATS = {"success": 0, "failed": 0, "last_time": "-"}
# 清空确认有效期（秒）：第一步点「清空记录」后需在该时间内再次确认，确认即永久删除
HISTORY_CONFIRM_TTL_SECONDS = 60
HISTORY_CONFIRM_KEY = "history_confirm"


def endpoint(server: str, nickname: str) -> str:
    """昵称只占一个路径段，自建服务可以使用路径前缀。"""
    if not web_url(server) or urlsplit(server).query or urlsplit(server).fragment:
        return ""
    if (not nickname or nickname in (".", "..") or "/" in nickname or "\\" in nickname
            or any(not c.isprintable() for c in nickname)):
        return ""
    return f"{server.rstrip('/')}/{quote(nickname, safe='')}"


def mirror_tmdb_images(value: Any, *, depth: int = 0) -> Any:
    """把通知里的 TMDB 图片域名换成公共图床，手机端加载海报不再需要代理。

    只替换 ``https://image.tmdb.org`` 前缀，其它地址（用户自定义图、CC 地址、图标）原样返回。
    通知数据里的海报可能出现在 ``image``、``poster``、``backdrop`` 或富文本 HTML 的
    ``<img src>`` 中，因此递归处理整个映射，避免漏掉某一条模板分支。
    """
    if isinstance(value, str):
        if TMDB_IMAGE_ORIGIN not in value:
            return value
        return value.replace(TMDB_IMAGE_ORIGIN, TMDB_IMAGE_MIRROR)
    if depth >= 4:
        return value
    if isinstance(value, Mapping):
        return {key: mirror_tmdb_images(item, depth=depth + 1) for key, item in value.items()}
    if isinstance(value, list):
        return [mirror_tmdb_images(item, depth=depth + 1) for item in value]
    if isinstance(value, tuple):
        return tuple(mirror_tmdb_images(item, depth=depth + 1) for item in value)
    return value


def _without_images(value: Any) -> dict:
    """去掉通知里的海报/配图字段，正文与排版保持不变。"""
    if not isinstance(value, Mapping):
        return {}
    stripped = dict(value)
    for key in ("poster", "image", "backdrop", "native_image"):
        stripped.pop(key, None)
    return stripped


def message_type(value: Any) -> tuple[str, str]:
    """兼容 V3 枚举、序列化的值及旧配置中保存的枚举名。"""
    raw = clean(getattr(value, "value", value))
    for item in MessageType:
        if raw in (item.name, item.value):
            return item.name, item.value
    return raw, raw


class MeoWNoticeInput(BaseModel):
    """AI 智能体调用 MeoW 推送的入参定义。"""

    title: str = Field(..., description="通知标题，简明概括内容")
    text: str = Field(..., description="通知正文内容")
    image: Optional[str] = Field(default="", description="可选，公网可访问的图片或海报 URL")
    link: Optional[str] = Field(default="", description="可选，点击通知后的跳转链接或 CineCircuit 相对路由")
    category: Optional[str] = Field(default="智能体", description="可选，MeoW 分类名（最多 10 个字）")


class MeoWSendRequest(BaseModel):
    """插件 API /send 的请求体。"""

    title: str = "CineCircuit"
    text: str = ""
    rich_message: str = ""
    rich_message_format: str = "markdown"
    image: str = ""
    poster: str = ""
    link: str = ""
    category: str = "插件"
    render_mode: str = ""
    layout_mode: str = ""


class MeoWMsgSelf(_PluginBase):
    """将 CineCircuit V3 通知、工作流与 AI 智能体消息推送到 MeoW（自用版）。

    排版、模板、渲染与工作流能力完整沿用上游 MeoW消息通知（XIGUA）的实现；
    本版仅在此基础上增加「Agent 可回复消息 + 手机回复回流 CineCircuit AI」能力。
    """

    plugin_name = "MeoW消息通知（自用）"
    plugin_desc = "沿用 MeoW消息通知的富文本排版、海报自适应、双图切换与推送统计，并新增手机可回复消息与回复回流 AI。"
    plugin_icon = "MeoW_A.png"
    plugin_version = "1.2.6"
    plugin_author = "Self-use"
    author_url = "https://github.com/wangtao6616-gif"
    plugin_config_prefix = "meowmsgself_"
    plugin_order = 28
    auth_level = 1

    _enabled = False
    _server = DEFAULT_SERVER
    _nickname = ""
    _endpoint = ""
    _msgtypes = frozenset()
    _include_directed = False
    _render_mode = "auto"
    _layout_mode = "auto"
    _image_priority = "poster"
    _card_width = DEFAULT_CARD_WIDTH
    _rich_width = DEFAULT_RICH_WIDTH
    _body_font_size = DEFAULT_BODY_FONT_SIZE
    _html_height = 0
    _icon_url = CC_ICON
    _test_scheduled = False
    _history_lock = Lock()
    _dashboard_pop_id: str | None = None

    # ── AI 可回复（本版新增）────────────────────────────────────────
    _api_key = ""
    _manage_server = "https://api.chuckfang.com:12500"
    _agent_enabled = True
    _auto_notify = True
    _default_session = "meow-agent"
    _reply_category = "CC通知"
    _worker: Any = None
    _stop_event: Any = None
    _task_id: str | None = None
    _task_context: dict | None = None
    _task_last_active = 0.0
    _task_last_renew = 0.0
    _pull_interval = REPLY_PULL_START_INTERVAL
    # AI 正在处理一条手机回复：暂停拉取，避免同一条回复被重复取走
    _handling = False
    _generation = 0

    # ── 网络 ────────────────────────────────────────────────────────
    @staticmethod
    def _open(request, timeout: int = 20):
        """保留给需要流式读取的场景；普通请求建议走 _post_json。"""
        from urllib.request import urlopen

        return urlopen(request, timeout=timeout)

    @classmethod
    def _post_json(
        cls,
        url: str,
        key: str,
        body: dict,
        timeout: int = 20,
        *,
        retry: bool = False,
    ):
        """复用 CineCircuit RequestUtils 发送 JSON（自带代理与 TLS 兼容处理）。

        urllib 在本机对 MeoW 的 TLS 握手会超时，因此统一走宿主的 HTTP 适配器。
        返回 (status, headers, data)；网络异常返回 (None, {}, {})。
        推送类请求默认不重试（retry=False），避免读超时导致手机收到重复通知；
        拉取回复等幂等端点显式传 retry=True。
        """
        attempts = 2 if retry else 1
        response = None
        for attempt in range(attempts):
            try:
                response = RequestUtils(
                    timeout=timeout, verify=True, content_type="application/json"
                ).post_res(
                    url,
                    json=body,
                    headers={
                        "Authorization": "Bearer " + key,
                        "Accept": "application/json",
                    },
                    allow_redirects=False,
                    raise_exception=True,
                )
                break
            except Exception:  # noqa: BLE001
                if attempt + 1 < attempts:
                    time.sleep(0.6)
                    continue
                return None, {}, {}
        if response is None:
            return None, {}, {}
        try:
            data = response.json()
        except Exception:  # noqa: BLE001
            data = {}
        return response.status_code, response.headers, data if isinstance(data, dict) else {}

    def init_plugin(self, config: dict | None = None) -> None:
        """重新读取当前实例配置，保留旧版配置字段兼容性。"""
        self.stop_service()
        config = config or {}
        self._enabled = bool(config.get("enabled"))
        self._server = clean(config.get("server")) or DEFAULT_SERVER
        self._nickname = clean(config.get("nickname"))
        self._endpoint = endpoint(self._server, self._nickname)

        selected = config.get("msgtypes") or []
        if isinstance(selected, str):
            selected = [selected]
        self._msgtypes = frozenset(message_type(value)[0] for value in selected)
        self._include_directed = bool(config.get("include_directed"))

        mode = clean(config.get("render_mode")) or "rich"
        self._render_mode = mode if mode in RENDER_MODES else "rich"

        layout = clean(config.get("layout_mode")) or "auto"
        self._layout_mode = layout if layout in ("auto", "portrait", "landscape") else "auto"

        prio = clean(config.get("image_priority")) or "poster"
        self._image_priority = prio if prio in ("poster", "image") else "poster"

        try:
            self._card_width = max(180, min(500, int(config.get("card_width") or DEFAULT_CARD_WIDTH)))
        except (TypeError, ValueError):
            self._card_width = DEFAULT_CARD_WIDTH
        self._body_font_size = normalize_body_font_size(config.get("body_font_size"))
        self._rich_width = normalize_rich_width(config.get("rich_width"))

        try:
            self._html_height = max(0, int(config.get("html_height") or 0))
        except (TypeError, ValueError):
            self._html_height = 0

        self._icon_url = web_url(config.get("icon_url")) or CC_ICON

        # ── AI 可回复配置（本版新增）────────────────────────────────
        self._api_key = clean(config.get("api_key"))
        self._manage_server = clean(config.get("manage_server")) or "https://api.chuckfang.com:12500"
        self._agent_enabled = bool(config.get("agent_enabled", True))
        self._auto_notify = bool(config.get("auto_notify", True))
        self._default_session = clean(config.get("session_id")) or "meow-agent"
        self._reply_category = (clean(config.get("reply_category")) or "CC通知")[:10]
        self._task_context = self._task_context or {}
        # 重载/重装后恢复未过期的可回复任务，否则 worker 起来也没任务可拉
        self._restore_task()
        if self.get_state() and self._ai_available():
            self._start_worker()

        if self._enabled and not self._endpoint:
            logger.warning("MeoW 未就绪，请检查服务器地址和昵称")

        if config.get("onlyonce"):
            if self.update_config({**config, "onlyonce": False}) is False:
                logger.warning("MeoW 测试开关复位失败，请重新保存配置")
                return
            schedule = getattr(scheduler, "add_plugin_once_job", None)
            if schedule and schedule(
                self.__class__.__name__,
                "test",
                self._test_notice,
                "MeoW 图文测试",
                delay_seconds=1,
            ):
                self._test_scheduled = True
            else:
                self._test_notice()

    def _test_notice(self) -> Response:
        """用同一条消息验证锁屏摘要、详情表格和原生纯文本模式。"""
        self._test_scheduled = False
        return self._deliver(
            {
                "title": "CineCircuit 图文排版测试",
                "rich_message_format": "html",
                "rich_message": (
                    "<p><b>WEB-DL 2160p</b></p>"
                    "<table bordered striped compact>"
                    "<tr><th>类别</th><td>电视剧 · 国漫</td></tr>"
                    "<tr><th>体量</th><td>2.8 GB · 1 个文件</td></tr>"
                    f"<tr><th>排版</th><td><code>{self._body_font_size} px</code> · 宽度 {self._rich_width}%</td></tr>"
                    "<tr><th>状态</th><td>已整理到媒体库</td></tr></table>"
                    "<details><summary>查看文件名</summary><p>CineCircuit.S01E01.2160p.WEB-DL.H265.mkv</p></details>"
                ),
                "text": f"详情字号：{self._body_font_size} px\n类别：电视剧 · 国漫\n状态：已整理到媒体库",
                "poster": self._icon_url,
                "link": "#/plugins",
            },
            "插件",
        )

    def get_state(self) -> bool:
        """启用且已配置有效接收地址时就绪。"""
        return self._enabled and bool(self._endpoint)

    # ------------------------------------------------------------------
    # 配置表单（Vuetify 标准栅格排版）
    # ------------------------------------------------------------------
    def get_form(self) -> tuple[list, dict]:
        """返回分栏清爽的 Vuetify 配置表单。"""
        return [
            {
                "component": "VForm",
                "content": [
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {
                                            "model": "enabled",
                                            "label": "启用插件",
                                            "color": "primary",
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {
                                            "model": "include_directed",
                                            "label": "同时转发定向通知",
                                            "hint": "转发指定其他渠道/用户的普通通知，私聊消息仍留原渠道",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {
                                            "model": "onlyonce",
                                            "label": "保存后发送图文测试",
                                            "hint": "保存后立即推送测试卡片并自动复位",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "server",
                                            "label": "MeoW 服务器地址",
                                            "placeholder": DEFAULT_SERVER,
                                            "hint": "官方服务默认 https://api.chuckfang.com",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "nickname",
                                            "label": "MeoW 昵称",
                                            "placeholder": "填写 MeoW App 绑定昵称",
                                            "hint": "不支持包含斜杠 /",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12},
                                "content": [
                                    {
                                        "component": "VSelect",
                                        "props": {
                                            "model": "msgtypes",
                                            "label": "接收的通知类型（留空接收全部）",
                                            "hint": "未标明类型的通知按「其它」筛选",
                                            "persistent-hint": True,
                                            "multiple": True,
                                            "chips": True,
                                            "closable-chips": True,
                                            "clearable": True,
                                            "items": [
                                                {"title": item.value, "value": item.name}
                                                for item in MessageType
                                            ],
                                        },
                                    }
                                ],
                            }
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VSelect",
                                        "props": {
                                            "model": "render_mode",
                                            "label": "消息排版模式",
                                            "items": [
                                                {"title": "智能适配（富文本 / 图文 / 纯文本）", "value": "auto"},
                                                {"title": "富文本优先（普通字段转表格）", "value": "rich"},
                                                {"title": "强制 HTML 卡片", "value": "html"},
                                                {"title": "始终纯文本（原生自适应）", "value": "text"},
                                            ],
                                            "hint": "通过 MeoW 原生 HTML 显示富文本。富文本优先还会把普通字段排成表格。",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VSelect",
                                        "props": {
                                            "model": "layout_mode",
                                            "label": "海报图文布局",
                                            "items": [
                                                {"title": "智能双布局（竖图在左 / 横图在上）", "value": "auto"},
                                                {"title": "统一左图右文（影院紧凑卡片）", "value": "portrait"},
                                                {"title": "统一上图下文（宽幅海报卡片）", "value": "landscape"},
                                            ],
                                            "hint": "自动探测图片真实宽高比选择最佳版式",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 4},
                                "content": [
                                    {
                                        "component": "VSelect",
                                        "props": {
                                            "model": "image_priority",
                                            "label": "多图优先展示",
                                            "items": [
                                                {"title": "海报优先（副图支持原位切换）", "value": "poster"},
                                                {"title": "剧照/原图优先（副图支持原位切换）", "value": "image"},
                                            ],
                                            "hint": "同时存在海报和剧照时主图与副图一键互换",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "body_font_size",
                                            "label": "详情正文字号（px）",
                                            "type": "number",
                                            "min": MIN_BODY_FONT_SIZE,
                                            "max": MAX_BODY_FONT_SIZE,
                                            "step": 1,
                                            "placeholder": str(DEFAULT_BODY_FONT_SIZE),
                                            "hint": (
                                                f"{MIN_BODY_FONT_SIZE}–{MAX_BODY_FONT_SIZE} px，默认 {DEFAULT_BODY_FONT_SIZE}。"
                                                "应用于 MeoW 图文卡片。"
                                            ),
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "card_width",
                                            "label": "卡片宽度校准（vp）",
                                            "type": "number",
                                            "placeholder": str(DEFAULT_CARD_WIDTH),
                                            "hint": "用于估算自动高度与字号。默认 260，右边显示不全请调低富文本宽度。",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "rich_width",
                                            "label": "富文本宽度（%）",
                                            "type": "number",
                                            "min": 70,
                                            "max": 100,
                                            "step": 1,
                                            "placeholder": str(DEFAULT_RICH_WIDTH),
                                            "hint": "默认 89%，为右侧链接图标留出空间。留白较多时可调到 95–100%。",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "html_height",
                                            "label": "HTML 固定高度（px）",
                                            "type": "number",
                                            "placeholder": "0",
                                            "hint": "填 0 按主图、正文和按钮估算高度，切图时副图等比缩放",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "icon_url",
                                            "label": "通知图标 URL（可选）",
                                            "placeholder": CC_ICON,
                                            "hint": "留空默认使用 CC 图标",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12},
                                "content": [
                                    {
                                        "component": "VAlert",
                                        "props": {
                                            "type": "info",
                                            "variant": "tonal",
                                            "text": (
                                                "富文本优先使用模板封面，竖图默认放在短字段左侧，横图放在上方。可勾选「保存后发送图文测试」查看效果。"
                                                "锁屏摘要和原生纯文本的字号由设备控制。"
                                            ),
                                        },
                                    }
                                ],
                            }
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12},
                                "content": [
                                    {
                                        "component": "VAlert",
                                        "props": {
                                            "type": "success",
                                            "variant": "tonal",
                                            "text": (
                                                "以下是自用版新增的手机可回复能力：CC 通知走 MeoW「可回复消息」，"
                                                "在手机点「回复 Agent」后，插件每 55 秒拉取一次并送入 CineCircuit AI，"
                                                "AI 回答自动回传 MeoW。"
                                            ),
                                        },
                                    }
                                ],
                            }
                        ],
                    },
                    {
                        "component": "VRow",
                        "content": [
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 3},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {
                                            "model": "agent_enabled",
                                            "label": "启用手机可回复",
                                            "hint": "需要填写下方 MeoW Agent API Key",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 3},
                                "content": [
                                    {
                                        "component": "VSwitch",
                                        "props": {
                                            "model": "auto_notify",
                                            "label": "CC 通知也走可回复",
                                            "hint": "关闭后 CC 通知仍为普通消息，AI 主动通知仍可回复",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 3},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "reply_category",
                                            "label": "可回复消息分类",
                                            "placeholder": "CC通知",
                                            "hint": "最多 10 字",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 3},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "session_id",
                                            "label": "默认 AI 会话 ID",
                                            "placeholder": "meow-agent",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "api_key",
                                            "label": "MeoW Agent API Key",
                                            "type": "password",
                                            "placeholder": "mw_ 开头；留空则仅做普通推送",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                            {
                                "component": "VCol",
                                "props": {"cols": 12, "md": 6},
                                "content": [
                                    {
                                        "component": "VTextField",
                                        "props": {
                                            "model": "manage_server",
                                            "label": "MeoW 管理服务地址",
                                            "placeholder": "https://api.chuckfang.com:12500",
                                            "hint": "用于拉取手机回复，一般无需修改",
                                            "persistent-hint": True,
                                        },
                                    }
                                ],
                            },
                        ],
                    },
                ],
            }
        ], {
            "enabled": False,
            "server": DEFAULT_SERVER,
            "nickname": "",
            "msgtypes": [],
            "include_directed": False,
            "onlyonce": False,
            "render_mode": "rich",
            "layout_mode": "auto",
            "image_priority": "poster",
            "card_width": DEFAULT_CARD_WIDTH,
            "rich_width": DEFAULT_RICH_WIDTH,
            "body_font_size": DEFAULT_BODY_FONT_SIZE,
            "html_height": 0,
            "icon_url": CC_ICON,
            "agent_enabled": True,
            "auto_notify": True,
            "api_key": "",
            "manage_server": "https://api.chuckfang.com:12500",
            "session_id": "meow-agent",
            "reply_category": "CC通知",
        }

    # ------------------------------------------------------------------
    # 插件详情页（推送统计 + 最近 30 条记录）
    # ------------------------------------------------------------------
    def _load_stats(self) -> dict[str, Any]:
        stats = self.get_data("stats")
        if not isinstance(stats, dict):
            return EMPTY_STATS.copy()
        result = {**EMPTY_STATS, "last_time": clean(stats.get("last_time")) or "-"}
        for key in ("success", "failed", "day_count"):
            try:
                result[key] = max(0, int(stats[key]))
            except (KeyError, ValueError, TypeError, OverflowError):
                continue
        if stats.get("day_partial"):
            result["day_partial"] = True
        return result

    def _load_history(self) -> list[dict[str, Any]]:
        history = self.get_data("history")
        if not isinstance(history, list):
            return []
        return [item for item in history[:HISTORY_LIMIT] if isinstance(item, dict)]

    def _load_confirm(self) -> Optional[dict[str, Any]]:
        """读取等待二次确认的清空请求；过期的请求会被立即清理。"""
        pending = self.get_data(HISTORY_CONFIRM_KEY)
        if not isinstance(pending, dict):
            return None
        try:
            created = float(pending.get("ts") or 0)
        except (TypeError, ValueError):
            created = 0
        if not 0 <= datetime.now().timestamp() - created <= HISTORY_CONFIRM_TTL_SECONDS:
            self.del_data(HISTORY_CONFIRM_KEY)
            return None
        try:
            count = int(pending.get("count") or 0)
        except (TypeError, ValueError):
            count = 0
        return {"count": count, "total": pending.get("total")}

    def _record_delivery(
        self, notice: Notice, ok: bool, detail: str, *, tier: str = "full", uncertain: bool = False,
    ) -> None:
        mode, height = notice.mode_label, notice.html_height
        if tier == "mini_html":
            mode = "极简保图 · 左图右文" if notice.mini_layout == "portrait" else "极简保图 · 上图下文"
            height = notice.mini_height
        elif tier in ("summary", "compact"):
            mode, height = "摘要纯文本", 0
        with self._history_lock:
            now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            stats = self._load_stats()
            history = self._load_history()
            count, partial = day_count(stats, history, now[:10], HISTORY_LIMIT)
            stats["day_count"] = count + 1
            stats["day_partial"] = partial
            stats["success" if ok else "failed"] += 1
            stats["last_time"] = now
            self.save_data("stats", stats)

            record = {
                "time": now,
                "category": notice.category or "其它",
                "title": notice.title_for(tier),
                "mode": mode,
                "height": height,
                "ok": ok,
                "uncertain": uncertain,
                "detail": detail,
            }
            self.save_data("history", [record, *history[:HISTORY_LIMIT - 1]])

    def get_page(self) -> list[dict]:
        """返回插件详情页：状态概览卡片 + 最近推送记录表。"""
        with self._history_lock:
            stats = self._load_stats()
            history = self._load_history()
            pending = self._load_confirm()
        layout_map = {"auto": "智能双布局", "portrait": "左图右文", "landscape": "上图下文"}
        layout = {"rich": "富文本优先", "text": "始终纯文本"}.get(
            self._render_mode, layout_map.get(self._layout_mode, "智能双布局")
        )
        ready = self.get_state()

        summary_cards = [
            ("服务状态", "运行中" if ready else "未就绪", "success" if ready else "warning"),
            ("绑定昵称", self._nickname or "未配置", "primary"),
            ("图文版式", layout, "info"),
            ("成功 / 失败", f"{stats['success']} / {stats['failed']}", "success" if stats["failed"] == 0 else "error"),
        ]

        card_cols = [
            {
                "component": "VCol",
                "props": {"cols": 6, "md": 3},
                "content": [
                    {
                        "component": "VCard",
                        "props": {"variant": "tonal"},
                        "content": [
                            {
                                "component": "VCardText",
                                "content": [
                                    {
                                        "component": "div",
                                        "props": {"class": "text-caption text-medium-emphasis mb-1"},
                                        "text": label,
                                    },
                                    {
                                        "component": "div",
                                        "props": {"class": f"text-h6 font-weight-bold text-{color}"},
                                        "text": value,
                                    },
                                ],
                            }
                        ],
                    }
                ],
            }
            for label, value, color in summary_cards
        ]

        if pending:
            # 二次确认：只有第一步登记过请求，才会出现永久删除入口
            count = pending["count"]
            prompt = (
                f"确认永久删除 {count} 条推送记录并重置统计？" if count
                else "确认重置成功 / 失败统计？"
            )
            toolbar = {
                "component": "div",
                "props": {"class": "d-flex align-center justify-space-between flex-wrap gap-2 mb-2"},
                "content": [
                    {
                        "component": "span",
                        "props": {"class": "text-caption text-error font-weight-medium"},
                        "text": (
                            f"{prompt}操作后无法恢复，请在 {HISTORY_CONFIRM_TTL_SECONDS} 秒内确认。"
                        ),
                    },
                    {
                        "component": "div",
                        "props": {"class": "d-flex ga-2"},
                        "content": [
                            {
                                "component": "VBtn",
                                "props": {
                                    "size": "small",
                                    "color": "error",
                                    "variant": "flat",
                                    "prepend-icon": "mdi-delete-forever",
                                },
                                "text": "确认删除",
                                "events": {
                                    "click": {
                                        "api": "/plugin/MeoWMsgSelf/history/clear/confirm",
                                        "method": "POST",
                                        "params": {},
                                    }
                                },
                            },
                            {
                                "component": "VBtn",
                                "props": {
                                    "size": "small",
                                    "variant": "text",
                                },
                                "text": "取消",
                                "events": {
                                    "click": {
                                        "api": "/plugin/MeoWMsgSelf/history/clear/cancel",
                                        "method": "POST",
                                        "params": {},
                                    }
                                },
                            },
                        ],
                    },
                ],
            }
        else:
            buttons: list[dict[str, Any]] = []
            if history or stats != EMPTY_STATS:
                buttons.append(
                    {
                        "component": "VBtn",
                        "props": {
                            "size": "small",
                            "color": "error",
                            "variant": "tonal",
                            "prepend-icon": "mdi-delete-sweep",
                        },
                        "text": "清空记录",
                        # 详情页由 PageRender 渲染，只执行节点 events 映射，不执行 props.onclick 字符串
                        "events": {
                            "click": {
                                "api": "/plugin/MeoWMsgSelf/history/clear",
                                "method": "POST",
                                "params": {},
                            }
                        },
                    }
                )
            toolbar = {
                "component": "div",
                "props": {"class": "d-flex align-center justify-space-between flex-wrap gap-2 mb-2"},
                "content": [
                    {
                        "component": "span",
                        "props": {"class": "text-caption text-medium-emphasis"},
                        "text": f"共 {len(history)} 条，最多保留 {HISTORY_LIMIT} 条。成功按 MeoW 受理统计，未确认计入失败。",
                    },
                    {"component": "div", "props": {"class": "d-flex ga-2"}, "content": buttons},
                ],
            }

        if history:
            rows = []
            for item in history:
                ok = bool(item.get("ok"))
                mode_text = item.get("mode") or "-"
                if item.get("height"):
                    mode_text = f"{mode_text} ({item['height']}px)"
                rows.append(
                    {
                        "component": "tr",
                        "content": [
                            {"component": "td", "props": {"class": "text-no-wrap"}, "text": item.get("time", "-")},
                            {
                                "component": "td",
                                "content": [
                                    {
                                        "component": "VChip",
                                        "props": {"size": "x-small", "color": "primary", "variant": "tonal"},
                                        "text": item.get("category", "其它"),
                                    }
                                ],
                            },
                            {"component": "td", "text": item.get("title", "-")},
                            {"component": "td", "props": {"class": "text-no-wrap"}, "text": mode_text},
                            {
                                "component": "td",
                                "props": {"class": "text-no-wrap"},
                                "content": [
                                    {
                                        "component": "VChip",
                                        "props": {
                                            "size": "x-small",
                                            "color": "success" if ok else "error",
                                            "variant": "flat",
                                        },
                                        "text": "已受理" if ok else (item.get("detail") or "失败"),
                                    }
                                ],
                            },
                        ],
                    }
                )
            history_body = [
                toolbar,
                {
                    "component": "VTable",
                    "props": {"hover": True, "density": "comfortable"},
                    "content": [
                        {
                            "component": "thead",
                            "content": [
                                {
                                    "component": "tr",
                                    "content": [
                                        {"component": "th", "text": "时间"},
                                        {"component": "th", "text": "分类"},
                                        {"component": "th", "text": "标题"},
                                        {"component": "th", "text": "版式"},
                                        {"component": "th", "text": "状态"},
                                    ],
                                }
                            ],
                        },
                        {"component": "tbody", "content": rows},
                    ],
                }
            ]
        else:
            history_body = [toolbar]
            history_body.append(
                {
                    "component": "VAlert",
                    "props": {
                        "type": "info",
                        "variant": "tonal",
                        "text": "暂无推送记录。可在设置中打开「保存后发送图文测试」验证连通性。",
                    },
                }
            )

        return [
            {"component": "VRow", "content": card_cols},
            {
                "component": "VRow",
                "props": {"class": "mt-2"},
                "content": [
                    {
                        "component": "VCol",
                        "props": {"cols": 12},
                        "content": [
                            {
                                "component": "VCard",
                                "props": {"variant": "outlined"},
                                "content": [
                                    {
                                        "component": "VCardTitle",
                                        "props": {"class": "text-subtitle-1"},
                                        "text": f"最近推送记录（最多保留 {HISTORY_LIMIT} 条 · 最近更新 {stats['last_time']}）",
                                    },
                                    {"component": "VCardText", "content": history_body},
                                ],
                            }
                        ],
                    }
                ],
            },
        ]

    # ------------------------------------------------------------------
    # V3 仪表板 & 移动端小组件
    # ------------------------------------------------------------------
    def get_dashboard_meta(self) -> list[dict[str, str]]:
        if not self.get_state():
            return []
        return [
            {
                "key": OVERVIEW_KEY,
                "name": OVERVIEW_NAME,
                "description": "展示 MeoW 推送指标、分类动态与全量历史弹窗",
                "kind": "custom",
            }
        ]

    def get_dashboard(self, key: str = OVERVIEW_KEY, **kwargs) -> tuple[dict[str, int], dict[str, Any], list[dict]] | None:
        if key not in ("", OVERVIEW_KEY):
            return None
        with self._history_lock:
            stats, history = self._load_stats(), self._load_history()
            if self._dashboard_pop_id is None:
                self._dashboard_pop_id = f"meow-pop-{uuid4().hex}"
            pop_id = self._dashboard_pop_id
        server = self._server.rstrip("/")
        server_label = (
            "官方节点" if server == DEFAULT_SERVER else urlsplit(web_url(server)).hostname or "自建节点"
        )
        cols = {"cols": 12, "md": 6}
        attrs = {
            "title": OVERVIEW_TITLE,
            "subtitle": f"成功 {stats['success']} · 失败 {stats['failed']}",
            "border": False,
            "refresh": 30,
        }
        elements = build_overview_dashboard(
            stats,
            history,
            pop_id=pop_id,
            ready=self.get_state(),
            title=attrs["title"],
            icon=self.plugin_icon,
            server_label=server_label,
            nickname=self._nickname,
            render_mode=self._render_mode,
            layout_mode=self._layout_mode,
            card_width=self._card_width,
            body_font_size=self._body_font_size,
            history_limit=HISTORY_LIMIT,
        )
        return cols, attrs, elements

    def get_widgets(self) -> list[dict[str, str]]:
        if not self.get_state():
            return []
        return [{
            "key": OVERVIEW_KEY,
            "name": OVERVIEW_NAME,
            "kind": "metrics",
            "description": "查看推送指标和最近四条通知",
        }]

    def get_widget_data(self, key: str = "") -> dict[str, Any] | None:
        if key not in ("", OVERVIEW_KEY) or not self.get_state():
            return None
        with self._history_lock:
            stats, history = self._load_stats(), self._load_history()
        return {
            "title": OVERVIEW_TITLE,
            "subtitle": f"成功 {stats['success']} · 失败 {stats['failed']}",
            "kind": "metrics",
            "metrics": build_overview_metrics(
                stats, history, render_mode=self._render_mode, layout_mode=self._layout_mode,
                body_font_size=self._body_font_size, history_limit=HISTORY_LIMIT,
            ),
            "items": [
                {
                    "id": f"notice-{index}",
                    "title": clean(item.get("title")) or "CineCircuit",
                    "subtitle": clean(item.get("category")) or "其它",
                    "trailing": status_label(item),
                }
                for index, item in enumerate(history[:4])
            ],
        }

    # ------------------------------------------------------------------
    # V3 插件 API
    # ------------------------------------------------------------------
    def get_api(self) -> list[dict[str, Any]]:
        return [
            {
                "path": "/history",
                "endpoint": self.api_history,
                "methods": ["GET"],
                "auth": "bear",
                "summary": "获取 MeoW 推送统计与历史",
                "description": "返回插件运行状态、累计成功/失败计数及最近推送记录",
            },
            {
                "path": "/history/clear",
                "endpoint": self.api_clear_history,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "登记清空推送记录请求",
                "description": "第一步：登记推送记录与统计的清空请求，等待用户在详情页二次确认",
            },
            {
                "path": "/history/clear/confirm",
                "endpoint": self.api_confirm_clear_history,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "确认清空推送记录",
                "description": "第二步：确认后永久删除推送记录并重置成功/失败统计和最近更新时间",
            },
            {
                "path": "/history/clear/cancel",
                "endpoint": self.api_cancel_clear_history,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "取消清空推送记录",
                "description": "取消尚未确认的清空请求，推送记录保持不变",
            },
            {
                "path": "/send",
                "endpoint": self.api_send,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "通过 MeoW 发送通知",
                "description": "使用当前插件配置向 MeoW 推送一条富文本、图文或纯文本通知",
            },
            {
                "path": "/ai-test",
                "endpoint": self.api_ai_test,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "测试 CineCircuit AI 调用",
                "description": "用容器内短期令牌调用 Agent 会话，验证免密认证是否可用",
            },
            {
                "path": "/agent-test",
                "endpoint": self.api_agent_test,
                "methods": ["POST"],
                "auth": "bear",
                "summary": "发送一条可回复消息",
                "description": "用于验证手机 MeoW 回复能否回流到 CineCircuit AI",
            },
        ]

    def api_history(self) -> Response:
        with self._history_lock:
            stats = self._load_stats()
            history = self._load_history()
        return Response(
            success=True,
            data={
                "ready": self.get_state(),
                "render_mode": self._render_mode,
                "layout_mode": self._layout_mode,
                "card_width": self._card_width,
                "rich_width": self._rich_width,
                "body_font_size": self._body_font_size,
                "stats": {key: stats[key] for key in EMPTY_STATS},
                "history": history,
            },
        )

    def api_clear_history(self) -> Response:
        """第一步：登记待确认的清空请求，等待用户二次确认。"""
        with self._history_lock:
            count = len(self._load_history())
            stats = self._load_stats()
            if not count and stats == EMPTY_STATS:
                self.del_data(HISTORY_CONFIRM_KEY)
                return Response(success=True, message="暂无推送记录和统计，无需清理")
            self.save_data(
                HISTORY_CONFIRM_KEY,
                {"ts": datetime.now().timestamp(), "count": count, "total": stats["success"] + stats["failed"]},
            )
        logger.info(f"MeoW 已登记清空请求，等待二次确认：{count} 条")
        action = f"清空 {count} 条记录并重置统计" if count else "重置推送统计"
        return Response(
            success=True,
            message=f"请在 {HISTORY_CONFIRM_TTL_SECONDS} 秒内确认{action}",
        )

    def api_confirm_clear_history(self) -> Response:
        """第二步：确认后永久删除推送记录并重置统计。"""
        with self._history_lock:
            pending = self._load_confirm()
            if not pending:
                return Response(success=False, message="确认已失效，请重新点击「清空记录」")
            stats = self._load_stats()
            if pending["total"] is not None and pending["total"] != stats["success"] + stats["failed"]:
                self.del_data(HISTORY_CONFIRM_KEY)
                return Response(success=False, message="期间有新推送，记录和统计已保留，请刷新详情页后重新清空")
            count = len(self._load_history())
            self.save_data("history", [])
            self.del_data("stats")
            # 两项数据都清理完成后再移除确认请求，以便写入失败时重试。
            self.del_data(HISTORY_CONFIRM_KEY)
        message = f"已永久删除 {count} 条推送记录并重置统计" if count else "已重置推送统计"
        logger.info(f"MeoW {message}")
        return Response(success=True, message=message)

    def api_cancel_clear_history(self) -> Response:
        """取消等待确认的清空请求。"""
        with self._history_lock:
            self.del_data(HISTORY_CONFIRM_KEY)
        return Response(success=True, message="已取消清空")

    def api_send(self, body: MeoWSendRequest) -> Response:
        if not self.get_state():
            return Response(success=False, message="MeoW 插件未启用或未配置有效昵称")
        return self._deliver(
            {
                "title": body.title,
                "text": body.text,
                "rich_message": body.rich_message,
                "rich_message_format": body.rich_message_format,
                "image": body.image,
                "poster": body.poster,
                "link": body.link,
            },
            body.category or "插件",
            render_mode=body.render_mode or self._render_mode,
            layout_mode=body.layout_mode or self._layout_mode,
        )

    # ------------------------------------------------------------------
    # V3 AI 智能体工具扩展
    # ------------------------------------------------------------------
    def get_agent_tools(self) -> list[Type]:
        """向 CineCircuit V3 AI 智能体注册 MeoW 推送工具。"""
        if not self.get_state():
            return []
        try:
            from app.agent.tools.base import CineCircuitTool
        except Exception:
            return []

        plugin = self

        class SendMeoWNoticeTool(CineCircuitTool):
            """向用户手机推送 MeoW 通知。"""

            name: str = "send_meow_notice"
            description: str = (
                "向插件配置的固定 MeoW 昵称发送通知。此昵称不会随当前会话用户变化。"
                "用户要求推送到 MeoW 时调用。结果未确认时请先让用户查看 App，避免重复推送。"
            )
            args_schema: Type[BaseModel] = MeoWNoticeInput

            def get_tool_message(self, **kwargs) -> Optional[str]:
                title = clean(kwargs.get("title")) or "CineCircuit 通知"
                return f"正在通过 MeoW 推送通知：{title}"

            async def run(
                self,
                title: str,
                text: str,
                image: str = "",
                link: str = "",
                category: str = "智能体",
                **kwargs,
            ) -> str:
                if not plugin.get_state():
                    return "MeoW 插件未启用或未配置有效昵称"
                result = await asyncio.to_thread(
                    plugin._deliver,
                    {"title": title, "text": text, "image": image, "link": link},
                    category or "智能体",
                )
                return result.message

        return [SendMeoWNoticeTool]

    # ------------------------------------------------------------------
    # Agent 可回复消息（本版新增，其余功能沿用上游实现）
    # ------------------------------------------------------------------
    def _ai_available(self) -> bool:
        """已启用 Agent、已填 API Key 且宿主开启了 AI 智能体。"""
        return bool(
            self._agent_enabled
            and self._api_key
            and getattr(settings, "AI_AGENT_ENABLE", True)
        )

    @staticmethod
    def _internal_token() -> str:
        """容器内签发短期 JWT 调用 Agent SSE，免管理员账号密码。"""
        from app.core.security import create_access_token

        username = getattr(settings, "SUPERUSER", None) or "admin"
        return create_access_token(
            userid=1,
            username=username,
            super_user=True,
            expires_delta=timedelta(minutes=30),
            level=2,
            purpose="authentication",
        )

    def _run_agent(self, session_id: str, prompt: str) -> str:
        """Call the CineCircuit assistant thread for this session and return the reply text."""
        return run_cc_agent(session_id, prompt, self.get_data, self.save_data)

    def _deliver_agent(
        self,
        data: Mapping,
        category: str,
        *,
        session_id: str | None = None,
        options: list[dict[str, str]] | None = None,
        update_context: bool = True,
    ) -> Optional[Response]:
        """沿用上游 build_notice 生成同一套排版，再走 Agent 可回复通道发送。"""
        if not self._ai_available():
            return None
        url = self._endpoint
        if not url:
            return None
        notice = self._build_notice(data, category)
        if notice is None:
            return None
        task_id = self._task_id or str(uuid4())

        def _send_tier(target_notice: Notice, tier_name: str):
            payload, params = target_notice.payload(tier=tier_name)
            body = dict(payload)
            body["taskId"] = task_id
            body["category"] = self._reply_category
            if options:
                body["replyOptions"] = {"questionId": str(uuid4()), "options": options[:8]}
            target = url + ("?" + urlencode(params) if params else "")
            return self._post_json(target, self._api_key, body, timeout=20, retry=False)

        current = notice
        used_tier = "full"
        status: int | None = None
        headers: Any = {}
        result: dict[str, Any] = {}
        for tier in notice.delivery_tiers():
            used_tier = tier
            status, headers, result = _send_tier(current, tier)
            is_413 = status == 413 or result.get("status") == 413
            if is_413 and tier == "full" and current is notice and notice.mini_html:
                # 完整卡片带图被判超长：先去掉图片按完整模板重发，优先保住正文排版
                plain = self._build_notice(data, category, with_images=False)
                if plain is not None and plain.html and len(plain.html) < len(notice.html):
                    current = plain
                    status, headers, result = _send_tier(current, "full")
                    is_413 = status == 413 or result.get("status") == 413
                    if is_413:
                        current = notice
            if not is_413:
                break

        if status is None:
            logger.warning("MeoW 可回复发送失败（网络未确认）")
            return Response(success=False, message="MeoW 未确认，请先查看 App")

        enabled = (headers.get("X-MeoW-Reply-Enabled") or "").lower() == "true"
        if status == 200 and result.get("data") is True:
            with self._history_lock:
                # 复用同一 taskId 时保留最初的上下文（原始通知），
                # 这样多轮对话里 AI 始终知道自己在回答哪条通知。
                reuse = self._task_id == task_id and bool(self._task_context)
                context = dict(self._task_context or {})
                context["session_id"] = session_id or context.get("session_id") or self._default_session
                if update_context:
                    context["options"] = {i.get("id"): i.get("label") for i in (options or [])}
                    if not reuse:
                        context["title"] = current.title
                        context["text"] = current.text
                    # 始终记录「最近一条可回复通知」，AI 回复标题据此生成，
                    # 这样长期复用的任务不会一直挂着第一条入口消息的标题。
                    context["last_title"] = current.title
                    context["last_text"] = current.text
                self._task_id = task_id
                self._task_context = context
                self._task_last_active = time.time()
                # 任何带 taskId 的发送都算「登记」，服务端任务有效期随之续上 7 天
                self._task_last_renew = self._task_last_active
            self._save_task()
            if enabled:
                self._start_worker()
            try:
                self._record_delivery(current, True, "OK", tier=used_tier)
            except Exception:  # noqa: BLE001
                pass
            return Response(
                success=True,
                message="MeoW 已受理（可回复）" if enabled else "MeoW 已受理",
            )
        reason = str(result.get("msg") or f"HTTP {status}")
        try:
            self._record_delivery(
                current, False, reason, tier=used_tier, uncertain=status is None or status >= 500
            )
        except Exception:  # noqa: BLE001
            pass
        return Response(success=False, message=f"MeoW {reason}")

    def _pull_reply(self, task_id: str) -> dict[str, Any]:
        """拉取一条手机回复；官方要求同一任务两次拉取至少间隔 50 秒。"""
        if not self._ai_available():
            return {"result": "unconfigured"}
        url = f"{self._manage_server}/agent/replies/pull"
        try:
            status, _headers, data = self._post_json(
                url,
                self._api_key,
                {"nickname": self._nickname, "taskId": task_id},
                retry=True,
            )
        except (OSError, HTTPException, ValueError) as error:
            logger.debug(f"MeoW 拉取回复失败：{type(error).__name__}")
            return {"result": "error"}
        if status == 204:
            return {"result": "empty"}
        if status == 410:
            return {"result": "closed"}
        if status == 429:
            # 服务端限流：返回体可能带 retryAfter，据此决定下次拉取间隔
            retry = 0
            if isinstance(data, Mapping):
                for key in ("retryAfter", "retry_after", "retryAfterSeconds"):
                    try:
                        retry = int(data.get(key) or 0)
                    except (TypeError, ValueError):
                        retry = 0
                    if retry:
                        break
            return {"result": "rate_limited", "retry_after": retry}
        if status == 200 and data.get("text"):
            return {"result": "message", "text": data.get("text")}
        return {"result": "empty"}

    def _close_task(self, task_id: str) -> None:
        """关闭任务，避免同一条回复被重复拉取。"""
        try:
            self._post_json(
                f"{self._manage_server}/agent/tasks/close",
                self._api_key,
                {"nickname": self._nickname, "taskId": task_id},
                timeout=15,
            )
        except Exception:  # noqa: BLE001
            pass

    def _start_worker(self) -> None:
        with self._history_lock:
            if self._worker and self._worker.is_alive():
                return
            self._stop_event = threading.Event()
            self._worker = threading.Thread(
                target=self._worker_loop, name="MeoWMsgSelfReply", daemon=True
            )
            self._worker.start()

    def _stop_worker(self) -> None:
        with self._history_lock:
            self._generation += 1
            self._handling = False
            if self._stop_event:
                self._stop_event.set()
            self._worker = None

    def _worker_loop(self) -> None:
        """每 55 秒拉取一次手机回复，满足官方最小间隔。

        收到回复后**不关闭任务**，taskId 保留，所以同一条通知上的「回复 Agent」
        可以反复使用，形成多轮对话；只有长时间无人回复才自动退休。
        """
        stop = self._stop_event
        while stop and not stop.is_set():
            if stop.wait(max(1, self._pull_interval)):
                return
            if not self.get_state() or not self._ai_available():
                continue
            task_id = self._task_id
            if not task_id:
                continue
            # AI 正在跑长任务（订阅/搜索/下载），先不拉取，等它出结果
            if self._handling:
                continue
            if self._task_last_active and time.time() - self._task_last_active > REPLY_TASK_IDLE_SECONDS:
                self._retire_task(task_id, "可回复任务空闲超时")
                continue
            # 主动续期默认关闭（会额外发出一条可见提示）；开启时才补发极简续期通知
            if (REPLY_AUTO_RENEW
                    and time.time() - (self._task_last_renew or 0) >= REPLY_TASK_RENEW_SECONDS):
                self._renew_task(task_id)
                continue
            reply = self._pull_reply(task_id)
            kind = reply.get("result")
            if kind == "rate_limited":
                # 服务端要求两次拉取至少隔 50 秒：按其提示回退，而不是一直撞限流
                self._adapt_pull_interval(reply.get("retry_after"))
                continue
            if kind == "message":
                self._handle_reply(task_id, reply)
            elif kind == "closed":
                with self._history_lock:
                    if self._task_id == task_id:
                        self._task_id = None
                        self._task_context = {}
                        self._task_last_active = 0.0
                self.del_data(REPLY_TASK_KEY)

    def _adapt_pull_interval(self, retry_after: Any) -> None:
        """被限流时回退拉取间隔：优先用服务端 retryAfter，否则翻倍，封顶 60 秒。"""
        try:
            retry = int(retry_after or 0)
        except (TypeError, ValueError):
            retry = 0
        # 5 → 20 → 35 → 50 → 55：按服务端实际允许的最小间隔快速收敛，
        # 50 秒是官方下限，55 秒留出网络抖动余量。
        if retry > 0:
            target = retry
        elif self._pull_interval < 20:
            target = 20
        else:
            target = self._pull_interval + 15
        target = max(REPLY_PULL_START_INTERVAL, min(REPLY_PULL_MAX_INTERVAL, target))
        if target != self._pull_interval:
            self._pull_interval = target
            logger.info(f"MeoW 拉取被限流，间隔调整为 {target} 秒")

    def _save_task(self) -> None:
        """把可回复任务落盘，插件重载/重装后仍能继续拉取手机回复。"""
        with self._history_lock:
            task_id = self._task_id
            context = dict(self._task_context or {})
            last = self._task_last_active
            renew = self._task_last_renew
        if not task_id:
            return
        try:
            self.save_data(
                REPLY_TASK_KEY,
                {"task_id": task_id, "context": context, "last_active": last, "last_renew": renew},
            )
        except Exception as error:  # noqa: BLE001
            logger.debug(f"MeoW 可回复任务保存失败：{type(error).__name__}")

    def _restore_task(self) -> None:
        """恢复可回复任务，避免重载后手机回复无人拉取。"""
        stored = self.get_data(REPLY_TASK_KEY)
        if not isinstance(stored, dict):
            return
        task_id = str(stored.get("task_id") or "")
        try:
            last = float(stored.get("last_active") or 0)
        except (TypeError, ValueError):
            last = 0.0
        try:
            renew = float(stored.get("last_renew") or last)
        except (TypeError, ValueError):
            renew = last
        # 只恢复 30 天内有活动的任务，避免重载后去拉一个远古僵尸任务
        fresh = max(last, renew)
        if not task_id or not fresh or time.time() - fresh > 30 * 24 * 3600:
            self.del_data(REPLY_TASK_KEY)
            return
        with self._history_lock:
            self._task_id = task_id
            context = stored.get("context")
            self._task_context = dict(context) if isinstance(context, dict) else {}
            self._task_last_active = last
            self._task_last_renew = renew
        logger.info("MeoW 已恢复待回复任务，继续拉取手机回复")

    def _renew_task(self, task_id: str) -> None:
        """用同一 taskId 再发一条极简通知，给「7 天有效」的任务续期。"""
        body = {
            "title": "MeoW 会话续期",
            "msg": "历史通知上的「回复 Agent」继续保持可用，欢迎随时找 AI 提问；这条只是续期提示，可以忽略。",
            "imgUrl": self._icon_url,
            "category": self._reply_category,
            "taskId": task_id,
        }
        ok = False
        try:
            status, _headers, result = self._post_json(self._endpoint, self._api_key, body, timeout=20)
            ok = status == 200 and bool(result.get("data"))
        except Exception as error:  # noqa: BLE001
            logger.debug(f"MeoW 会话续期失败：{type(error).__name__}")
        with self._history_lock:
            # 失败就压到 1 小时后再试，避免网络抖动时反复发消息打扰
            self._task_last_renew = (
                time.time() if ok else time.time() - REPLY_TASK_RENEW_SECONDS + 3600
            )
        self._save_task()
        if ok:
            logger.info("MeoW 会话已续期，历史通知的可回复按钮继续可用")
        else:
            logger.warning("MeoW 会话续期未确认，1 小时后重试")

    def _retire_task(self, task_id: str, reason: str) -> None:
        """结束一个可回复任务：清本地状态并通知服务端关闭，避免继续轮询。"""
        with self._history_lock:
            if self._task_id == task_id:
                self._task_id = None
                self._task_context = {}
                self._task_last_active = 0.0
        self.del_data(REPLY_TASK_KEY)
        self._close_task(task_id)
        logger.info(f"MeoW {reason}")

    @staticmethod
    def _reply_to_text(reply: Mapping) -> str:
        text = str(reply.get("text") or "").strip()
        try:
            parsed = json.loads(text)
        except (ValueError, RecursionError):
            return text
        if isinstance(parsed, dict) and parsed.get("kind") == "agent_choice":
            labels = [str(x) for x in (parsed.get("selectedOptionIds") or [])]
            note = str(parsed.get("text") or "").strip()
            parts: list[str] = []
            if labels:
                parts.append("选择了：" + "、".join(labels))
            if note:
                parts.append(note)
            return "\n".join(parts) if parts else text
        return text

    def _handle_reply(self, task_id: str, reply: Mapping) -> None:
        context = dict(self._task_context or {})
        # 优先取「最近一条可回复通知」，否则长期复用的任务会一直挂着最早那条入口消息的标题
        title = context.get("last_title") or context.get("title") or "MeoW 通知"
        original = context.get("last_text") or context.get("text") or ""
        reply_text = self._reply_to_text(reply)
        session_id = context.get("session_id") or self._default_session
        prompt = (
            "用户通过 MeoW 手机 App 回复了你之前发送的通知，请直接处理这条回复。\n\n"
            f"原通知标题：{title}\n"
            f"原通知内容：{original}\n\n"
            f"用户回复：\n{reply_text}\n\n"
            "请用简洁的中文回答；如需用户进一步确认，可继续说明。\n"
            "重要：不要调用任何通知/消息推送类工具（发送通知、notice、send_message 等），"
            "这段回答会由插件统一推送到手机；所有内容直接写在回答正文里，避免重复打扰。"
        )
        logger.info(f"MeoW 收到手机回复，送入 AI 会话 {session_id}")
        # 标记为处理中：拉取线程暂停，避免同一条回复被重复取走
        with self._history_lock:
            self._handling = True
            self._task_last_active = time.time()
            generation = self._generation
        self._save_task()
        # 订阅/搜索/下载类指令 AI 要跑好几分钟，这里先立刻回一条「已收到」，
        # 免得手机上长时间没有反馈，看起来像「不回复」。
        try:
            self._deliver_agent(
                {
                    "title": "AI 正在处理",
                    "text": "已收到，正在交给 AI 处理。订阅、搜索、下载这类操作要跑几分钟，"
                            "结果出来会再单独发一条。",
                },
                self._reply_category,
                session_id=session_id,
                update_context=False,
            )
        except Exception as error:  # noqa: BLE001
            logger.debug(f"MeoW 回执发送失败：{type(error).__name__}")
        # 真正调用 AI 放到后台线程，长任务不阻塞拉取与插件其它功能
        threading.Thread(
            target=self._answer_reply,
            args=(session_id, prompt, generation),
            name="MeoWReplyAnswer",
            daemon=True,
        ).start()

    def _answer_reply(
        self, session_id: str, prompt: str, generation: int | None = None
    ) -> None:
        """后台执行 AI 回答并推回手机：长任务跑几分钟也不会卡住拉取线程。"""
        def _is_stale() -> bool:
            if not self._enabled:
                return True
            if generation is not None and generation != self._generation:
                return True
            return False

        try:
            if _is_stale():
                return
            try:
                answer = self._run_agent(session_id, prompt)
            except Exception as error:  # noqa: BLE001
                logger.error(f"MeoW AI 处理失败：{type(error).__name__}")
                answer = f"AI 处理失败：{error}"
            if _is_stale():
                return
            if not answer:
                answer = "AI 没有返回内容，请稍后再试。"
            # 去掉 Markdown 链接语法与行内标记，避免手机上出现乱码
            plain = re.sub(r"\[([^\]]+)\]\(https?://[^\)]+\)", r"\1", answer)
            plain = plain.replace("**", "").replace("`", "")
            # 清掉首部的重复标记与多余空行（此前导致【AI 回复】后大片空白）
            plain = re.sub(r"^(\s*【AI 回复】\s*)+", "", plain.strip())
            plain = re.sub(r"\n{3,}", "\n\n", plain).strip()
            # 正文过长会被 MeoW 折叠成「查看全文」大卡片，底部按钮随之变大；
            # 控制在 360 字内保持短卡片排版（与手机端小号「回复 Agent」一致）
            if len(plain) > 360:
                plain = plain[:360].rstrip("，,、；;：: \n") + "…"
            # 标题固定为「AI 回复」，不拼接通知标题或用户提问内容，干净好认。
            reply_body = (
                f"【AI 回复】\n{plain}\n\n"
                "———\n直接回复这条消息，可继续向 AI 提问。"
            )
            if _is_stale():
                return
            self._deliver_agent(
                {"title": "AI 回复", "text": reply_body},
                self._reply_category,
                session_id=session_id,
            )
        except Exception as error:  # noqa: BLE001
            logger.error(f"MeoW 回复推送失败：{type(error).__name__}")
        finally:
            # 仅当前代际且仍启用时才更新状态与落盘，避免停用/重载后的竞态回写
            should_save = False
            with self._history_lock:
                if generation is None or generation == self._generation:
                    self._handling = False
                    if self._enabled:
                        self._task_last_active = time.time()
                        should_save = True
            if should_save:
                self._save_task()

    def api_ai_test(self) -> Response:
        """验证内部令牌可正常调用 CineCircuit AI。"""
        try:
            answer = self._run_agent(self._default_session, "只回复四个字：认证正常")
            return Response(success=bool(answer), data={"answer": answer})
        except Exception as error:  # noqa: BLE001
            return Response(success=False, message=str(error))

    def api_agent_test(self) -> Response:
        """发送一条可回复消息，验证手机回复回流。"""
        result = self._deliver_agent(
            {
                "title": "MeoW自用 · 回复测试",
                "text": "回复这条消息即可给 CineCircuit AI 发送指令。",
            },
            self._reply_category,
        )
        if result is None:
            return Response(success=False, message="AI 可回复未启用或未配置 API Key")
        return result

    # ------------------------------------------------------------------
    # V3 通知事件监听与发送核心
    # ------------------------------------------------------------------
    @eventmanager.register(EventType.NoticeMessage)
    def send(self, event: Event) -> Response:
        """接收同步及异步通知链发出的 NoticeMessage。

        返回投递结果，供宿主插件据实判定运行状态（成功/失败）；被规则过滤
        的通知返回 success=True 的 skipped 结果，不算投递失败。
        """
        if not self.get_state():
            return Response(success=False, message="MeoW 未就绪")
        outer = as_mapping(event.event_data)
        inner = as_mapping(outer.get("message"))
        for part in (outer, inner):
            if part.get("private_delivery"):
                return Response(success=True, message="私聊消息，未通知")
            directed = (
                part.get("channel")
                or part.get("source")
                or part.get("userid") is not None
                or (part.get("username") and str(part["username"]) != settings.SUPERUSER)
            )
            if directed and not self._include_directed:
                return Response(success=True, message="定向消息，未通知")
        data = {**outer, **inner} if inner else outer
        key, label = message_type(
            inner.get("mtype") or inner.get("type") or outer.get("type") or outer.get("mtype")
        )
        if not key:
            key, label = message_type(MessageType.Other)
        if self._msgtypes and key not in self._msgtypes:
            return Response(success=True, message="消息类型未订阅")
        # 本版新增：CC 通知可走 Agent 可回复通道，失败自动回落原发送逻辑
        if self._ai_available() and self._auto_notify:
            result = self._deliver_agent(data, label)
            if result is not None and result.success:
                return result
        return self._deliver(data, label)

    def _build_notice(
        self,
        data: Mapping,
        category: str,
        *,
        render_mode: str | None = None,
        layout_mode: str | None = None,
        with_images: bool = True,
    ) -> Notice | None:
        """按当前配置生成排版；``with_images=False`` 只去掉图片，正文排版不变。"""
        source = mirror_tmdb_images(data)
        if not with_images:
            source = _without_images(source)
        return build_notice(
            source,
            category,
            render_mode=render_mode or self._render_mode,
            layout_mode=layout_mode or self._layout_mode,
            image_priority=self._image_priority,
            card_width=self._card_width,
            rich_width=self._rich_width,
            body_font_size=self._body_font_size,
            html_height=self._html_height,
            icon_url=self._icon_url,
        )

    def _deliver(
        self,
        data: Mapping,
        category: str,
        *,
        render_mode: str | None = None,
        layout_mode: str | None = None,
    ) -> Response:
        """先选择预计可发送的版本。仅在明确触发 413 时重试，整条通知只记一次。"""
        url = self._endpoint
        if not url:
            logger.warning("MeoW 发送失败，请检查服务器地址和昵称")
            return Response(success=False, message="请检查 MeoW 服务器地址和昵称")
        notice = self._build_notice(data, category, render_mode=render_mode, layout_mode=layout_mode)
        if notice is None:
            return Response(success=False, message="没有可发送的通知内容")
        current = notice
        for tier in notice.delivery_tiers():
            code, ok, detail = self._post(url, current, tier=tier)
            if code == 413 and tier == "full" and current is notice and notice.mini_html:
                # 完整卡片仅因带图超限时，去掉图片按完整模板重发，不退成极简保图
                plain = self._build_notice(
                    data, category, render_mode=render_mode, layout_mode=layout_mode, with_images=False,
                )
                if plain is not None and plain.html and len(plain.html) < len(notice.html):
                    logger.info("MeoW 完整卡片带图超限，已去掉图片按完整模板重发")
                    current = plain
                    code, ok, detail = self._post(url, current, tier="full")
                    if code == 413:
                        # 正文本身就超长，交回上游的极简保图 / 摘要降级
                        current = notice
            if code != 413:
                break
        message = "MeoW 已受理" if ok else f"MeoW {detail}"
        if ok and tier != "full":
            message += "（极简保图）" if tier == "mini_html" else "（纯文本摘要）"
        try:
            uncertain = code is None or code == 408 or code >= 500
            self._record_delivery(current, ok, detail, tier=tier, uncertain=uncertain)
        except Exception as error:
            # 服务端受理后，宿主的存储故障不能变成发送失败，否则调用方可能重复推送。
            logger.warning(f"MeoW 推送记录保存失败（{type(error).__name__}）")
            message += "，推送记录保存失败"
        return Response(success=ok, message=message)

    @staticmethod
    def _post(url: str, notice: Notice, *, tier: str = "full") -> tuple[int | None, bool, str]:
        """检查 HTTP 和业务结果。只返回可公开的诊断，避免透传服务端回显或请求地址。"""
        payload, params = notice.payload(tier=tier)
        try:
            response = RequestUtils(timeout=10, verify=True, content_type="application/json").post_res(
                url, json=payload, params=params, allow_redirects=False, raise_exception=True
            )
            if response is None:
                reason = "未确认，服务器无响应，请先查看 MeoW"
                logger.warning(f"MeoW {reason}")
                return None, False, reason
            code = response.status_code
            source = "HTTP"
            if 200 <= code < 300:
                result = response.json()
                if not isinstance(result, dict) or type(result.get("status")) is not int:
                    raise ValueError("invalid response")
                source, code = "业务码", result["status"]
                if code == 200 and result.get("data") is True:
                    logger.info("MeoW 已受理通知")
                    return code, True, "OK"
                if result.get("data") is not False or not 100 <= code <= 599:
                    raise ValueError("invalid response")
        except Exception as error:
            problem = "响应格式异常" if isinstance(error, ValueError) else "网络异常"
            if "Timeout" in type(error).__name__:
                problem = "请求超时"
            reason = f"未确认，{problem}，请先查看 MeoW"
            logger.warning(f"MeoW {reason}（{type(error).__name__}）")
            return None, False, reason
        hints = {
            200: "请检查接收设备",
            400: "请检查通知参数",
            401: "请检查鉴权配置",
            403: "请检查内容或发送权限",
            404: "请检查昵称及设备注册",
            413: "通知内容过长",
            429: "已触发发送频率限制，请稍后再发",
        }
        reason = hints.get(code, "请检查服务地址" if 300 <= code < 400 else "服务端拒绝请求")
        if code >= 500 or code == 408:
            reason = "未确认，请先查看 MeoW"
        detail = f"{reason}（{source} {code}）"
        logger.warning(f"MeoW {detail}")
        return code, False, detail

    # ------------------------------------------------------------------
    # V3 工作流动作（支持自动拾取上一步媒体海报）
    # ------------------------------------------------------------------
    def get_actions(self) -> list[dict]:
        """在工作流的「调用插件」动作中提供独立的 MeoW 发送入口。"""
        if not self.get_state():
            return []
        return [
            {
                "id": "send_notice",
                "name": "发送 MeoW 图文通知",
                "func": self.send_workflow,
                "kwargs": {},
            }
        ]

    @staticmethod
    def _extract_context_images(context: ActionContext) -> tuple[str, str]:
        """从首个有配图的媒体提取海报与背景图，避免把不同作品拼在同一张卡片中。"""
        for media in getattr(context, "medias", None) or []:
            item = as_mapping(media)
            poster = web_url(item.get("poster_path"), relative=True)
            backdrop = web_url(item.get("backdrop_path") or item.get("image"), relative=True)
            if poster or backdrop:
                return poster, backdrop
        return "", ""

    def send_workflow(
        self,
        context: ActionContext,
        title: str = "",
        text: str = "",
        image: str = "",
        poster: str = "",
        link: str = "",
        category: str = "工作流",
        render_mode: str = "",
        layout_mode: str = "",
        rich_message: str = "",
        rich_message_format: str = "markdown",
    ) -> tuple[bool, ActionContext]:
        """使用显式参数或上一步的文本、媒体海报/背景图与执行记录推送。"""
        if not self.get_state():
            return False, context
        body = clean(text) or ("" if clean(rich_message) else clean(context.content))
        if not body and not clean(rich_message):
            body = "\n".join(
                f"{step.action}：{step.message}"
                for step in (context.execute_history or [])
                if step.message
            )
        ctx_poster, ctx_backdrop = self._extract_context_images(context)
        result = self._deliver(
            {
                "title": clean(title) or "CineCircuit 工作流",
                "text": body,
                "rich_message": rich_message,
                "rich_message_format": rich_message_format,
                "poster": clean(poster) or ctx_poster,
                "image": clean(image) or ctx_backdrop,
                "link": link or "#/workflow",
            },
            clean(category) or "工作流",
            render_mode=clean(render_mode) or self._render_mode,
            layout_mode=clean(layout_mode) or self._layout_mode,
        )
        return result.success, context

    def stop_service(self) -> None:
        """停用事件处理，取消本实例尚未发出的测试通知。"""
        self._stop_worker()
        self._enabled = False
        self._endpoint = ""
        if self._test_scheduled:
            scheduler.remove_plugin_once_job(self.__class__.__name__, "test")
            self._test_scheduled = False
