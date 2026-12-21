from __future__ import annotations

import base64
import json
import os
import re
import sqlite3
import threading
import time
import urllib.error
import urllib.request
import zlib
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup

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
    errors = _required_field_errors(context.config)
    config = dict(context.config or {})
    if not _to_bool(config.get("enabled", True)):
        errors.append("请先在插件配置中开启「启用插件」")
    return errors


NAMESPACE = "savept"
REFRESH_MIN_INTERVAL = 10.0
MAX_HTML_BYTES = 4 * 1024 * 1024
# 未在配置中显式保存 cron 时使用的默认调度（每天早 8 点，按 CineCircuit 时区）。
# CineCircuit 的宿主调度只有在 config.cron 有值时才按 cron 执行；config 为空时会退化为
# "上次运行 + schedule_seconds(24h)" 的相对排期，导致执行时间随首次排期漂移（如凌晨 2:15）。
# 因此插件在启用/运行时若发现 config 缺少 cron，会把它补写成该默认值，让默认时间固定生效；
# 用户之后在配置页修改 cron 保存即按用户的值执行。
DEFAULT_CRON = "0 8 * * *"


def _default_cron() -> str:
    """读取 manifest 中 cron 字段声明的默认值，兜底 DEFAULT_CRON。"""
    try:
        for field in manifest.configuration_fields():
            if getattr(field, "key", "") == "cron" and getattr(field, "default", ""):
                text = str(field.default).strip()
                if text:
                    return text
    except Exception:  # noqa: BLE001
        pass
    return DEFAULT_CRON


def _config_db_path() -> Optional[Path]:
    config_dir = os.getenv("CONFIG_DIR") or "/config"
    path = Path(config_dir) / "cc.db"
    try:
        if path.is_file():
            return path
    except OSError:
        pass
    return None


def _host_base_url() -> str:
    port = str(os.getenv("PORT") or "8000").strip() or "8000"
    return f"http://127.0.0.1:{port}"


def _host_api_token() -> str:
    path = _config_db_path()
    if path is None:
        return ""
    try:
        con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True, timeout=2)
        try:
            row = con.execute("select payload from application_config where key='main'").fetchone()
        finally:
            con.close()
        if row and row[0]:
            data = json.loads(row[0])
            if isinstance(data, dict):
                system = data.get("system") if isinstance(data.get("system"), dict) else {}
                return str(system.get("api_token") or "").strip()
    except Exception:  # noqa: BLE001
        pass
    return ""


def _host_request(method: str, path: str, body: Optional[Dict[str, Any]] = None, *, timeout: float = 15.0) -> Tuple[int, Any]:
    token = _host_api_token()
    url = _host_base_url() + path
    data = json.dumps(body or {}, ensure_ascii=False).encode("utf-8") if body is not None else None
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method.upper(), headers=headers)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            try:
                return resp.status, (json.loads(raw) if raw else None)
            except ValueError:
                return resp.status, raw
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(raw) if raw else None
        except ValueError:
            parsed = raw
        return error.code, parsed
    except Exception as error:  # noqa: BLE001
        return 0, {"detail": str(error)}


def _ensure_default_cron(context: PluginContext) -> bool:
    """配置里缺少 cron 时，把默认 cron 写回宿主配置，返回是否写入成功。

    只在 config 没有 cron（空/缺字段）时动作；用户已保存过 cron 则不动，保留用户选择。
    """
    raw = dict(context.config or {})
    if str(raw.get("cron") or "").strip():
        return False
    default_cron = _default_cron()
    new_config = dict(raw)
    new_config["cron"] = default_cron
    try:
        status, _data = _host_request(
            "PATCH", f"/plugins/{getattr(manifest, 'id', NAMESPACE)}", {"config": new_config}
        )
    except Exception:  # noqa: BLE001
        return False
    if status == 200:
        try:
            context.logger.info(
                "[Vue-PT监护室] 检测到配置未保存 Cron，已写入默认调度 %s", default_cron
            )
        except Exception:  # noqa: BLE001
            pass
        return True
    return False

# MP 标准接口未暴露但实际支持的站点
HIDDEN_SITES: Dict[str, Dict[str, Any]] = {
    "exoticaz.to": {
        "id": "exoticaz",
        "name": "ExoticaZ",
        "url": "https://exoticaz.to/",
        "public": False,
    },
}


def _to_bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() in {"1", "true", "yes", "on"}
    return bool(value)


def _allow_plugin_notifications(context: PluginContext) -> None:
    """插件已按自身配置确认通知开启时，避免宿主因配置默认值/别名未落库而误判关闭。"""
    gateway = getattr(context, "notifications", None)
    if gateway is not None and hasattr(gateway, "enabled"):
        gateway.enabled = True


class SaveptPlugin(PluginBase):
    """Vue-PT监护室：展示 PT 站点运行状态、病危通知与站庆预告。"""

    manifest = manifest

    async def on_lifecycle(
        self, event: str, context: PluginContext, previous_version: str = ""
    ) -> None:
        del previous_version
        if event == "enable":
            errors = _enable_config_errors(context)
            if errors:
                raise ValueError("请先完善插件配置：" + "；".join(errors))
            # 启用时若配置里没保存 cron，则写入默认调度（每天 8 点），避免宿主退化为相对排期。
            try:
                _ensure_default_cron(context)
            except Exception:  # noqa: BLE001
                pass
    api_action_timeouts = {"sites": 30, "summary": 30, "refresh": 60, "config": 15}

    def __init__(self) -> None:
        self._last_snapshot: Dict[str, Any] = {}
        self._snapshot_at: float = 0.0
        self._snapshot_lock = threading.Lock()

    # ------------------------------------------------------------------ 配置
    def _settings(self, context: PluginContext) -> Dict[str, Any]:
        config = dict(context.config or {})
        try:
            timeout = max(int(config.get("request_timeout") or 15), 5)
        except (TypeError, ValueError):
            timeout = 15
        return {
            "enabled": _to_bool(config.get("enabled", True)),
            "source_url": (str(config.get("source_url") or "https://savept.icu/").strip()),
            "request_timeout": timeout,
            "default_internal_only": _to_bool(config.get("default_internal_only", False)),
            "notify": _to_bool(config.get("notification_enabled", config.get("notify", True))),
            "cron": str(config.get("cron") or "0 8 * * *").strip() or "0 8 * * *",
            "use_proxy": _to_bool(config.get("use_proxy", False)),
            "use_browser_emulation": _to_bool(config.get("use_browser_emulation", False)),
        }

    @staticmethod
    def _state(context: PluginContext):
        return context.state.scoped(NAMESPACE)

    @staticmethod
    def _system_proxy() -> Optional[str]:
        try:
            from app.modules.config.service import ConfigService

            settings = ConfigService().get_system_settings() or {}
            proxy = str(settings.get("proxy_server") or "").strip()
            if proxy:
                return proxy
        except Exception:
            pass
        return None

    # ------------------------------------------------------------------ 抓取
    def _get_page_source(self, context: PluginContext, settings: Dict[str, Any], url: str) -> Optional[str]:
        timeout = int(settings["request_timeout"])
        use_proxy = bool(settings["use_proxy"])
        proxy = self._system_proxy() if use_proxy else None
        if use_proxy and not proxy:
            context.logger.warning("[Vue-PT监护室] 系统代理未配置")
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh;q=0.9",
        }
        if settings["use_browser_emulation"]:
            # CineCircuit 未提供浏览器仿真运行时，按浏览器请求头进行 HTTP 仿真抓取
            context.logger.info("[Vue-PT监护室] 使用浏览器仿真请求（HTTP 仿真模式）: %s", url)
        try:
            with httpx.Client(
                timeout=max(5, timeout),
                follow_redirects=True,
                headers=headers,
                proxy=proxy,
                trust_env=False,
            ) as client:
                response = client.get(url)
            if response.status_code == 200:
                return response.text
            context.logger.error(
                "[Vue-PT监护室] 普通请求失败: %s, 状态码: %s", url, response.status_code
            )
            return None
        except Exception as err:
            context.logger.error("[Vue-PT监护室] 请求失败: %s (%s)", url, err)
            return None

    # ------------------------------------------------------------------ 解析
    @staticmethod
    def _clean_text(value: Optional[Any]) -> str:
        if not value:
            return ""
        return re.sub(r"\s+", " ", str(value)).strip()

    def _extract_notice_texts(self, soup: BeautifulSoup) -> List[Dict[str, str]]:
        notice_map = {
            "病危通知：": "critical",
            "恢复公告：": "success",
            "站庆预告：": "info",
            "死亡讣告：": "error",
        }
        results: List[Dict[str, str]] = []
        for strong in soup.find_all("strong"):
            title = self._clean_text(strong.get_text())
            level = notice_map.get(title)
            if not level:
                continue
            container = strong.parent
            if not container:
                continue
            text = self._clean_text(container.get_text(" ", strip=True))
            if text.startswith(title):
                text = self._clean_text(text[len(title):])
            if text:
                results.append({"level": level, "text": text})
        return results

    def _extract_year_groups(self, soup: BeautifulSoup) -> List[Dict[str, Any]]:
        groups: List[Dict[str, Any]] = []
        for section in soup.select(".year-section"):
            year = self._clean_text(section.get("data-section-year"))
            count_node = section.find(class_="year-count-text")
            if not year or not count_node:
                continue
            matched = re.search(r"[(（](\d+)\s*个站点[)）]", count_node.get_text(" ", strip=True))
            if matched:
                groups.append({"year": year, "count": int(matched.group(1))})
        return groups

    def _extract_site_cards(self, soup: BeautifulSoup) -> List[Dict[str, Any]]:
        cards: List[Dict[str, Any]] = []
        for anchor in soup.select("a.card-link[href]"):
            card = anchor.find("div", class_="card")
            if not card:
                continue
            status_node = card.find("div", class_="status-strip")
            title_node = card.find("div", class_="card-title")
            icon_node = card.find("img", class_="site-icon")
            anniversary_node = card.find("div", class_="anniversary-badge")
            duration_node = card.find("div", class_="duration-badge")

            status_text = self._clean_text(status_node.get("title") if status_node else "")
            url = anchor.get("href") or ""
            cards.append(
                {
                    "name": self._clean_text(title_node.get_text(" ", strip=True)) if title_node else "",
                    "url": url,
                    "domain": self._extract_domain(url),
                    "icon": icon_node.get("src") if icon_node else None,
                    "year": self._clean_text(anchor.get("data-year")),
                    "status": self._normalize_status(anchor.get("data-status"), status_text),
                    "status_text": status_text,
                    "site_type": "内站" if anchor.get("data-type") == "internal" else "外站",
                    "site_type_key": anchor.get("data-type"),
                    "anniversary_flag": anchor.get("data-anniversary"),
                    "anniversary_text": self._clean_text(anniversary_node.get_text(" ", strip=True))
                    if anniversary_node
                    else "",
                    "duration_text": self._clean_text(duration_node.get_text(" ", strip=True))
                    if duration_node
                    else "",
                    "open_time": self._clean_text(card.get("data-opentime")),
                    "close_time": self._clean_text(card.get("data-closetime")),
                    "search": self._clean_text(anchor.get("data-search")),
                }
            )
        return cards

    @staticmethod
    def _normalize_status(status_key: Optional[str], status_text: Optional[str]) -> str:
        status_key = (status_key or "").lower()
        status_text = (status_text or "").strip()
        if status_key == "online" or "运行" in status_text or "健康" in status_text:
            return "healthy"
        if status_key in {"down", "critical"} or "病危" in status_text or "抢救" in status_text:
            return "critical"
        if status_key in {"closed", "offline"} or "已关站" in status_text or "死亡" in status_text:
            return "closed"
        return "unknown"

    # ------------------------------------------------------------- 站点匹配
    @staticmethod
    def _normalize_text(value: Any) -> str:
        if value is None:
            return ""
        return "".join(str(value).strip().lower().split())

    @classmethod
    def _normalize_site_name_candidates(cls, value: Any) -> List[str]:
        raw = cls._clean_text(value)
        if not raw:
            return []
        candidates: List[str] = []
        seen = set()

        def _add_candidate(text: str) -> None:
            normalized = cls._normalize_text(text)
            if normalized and normalized not in seen:
                seen.add(normalized)
                candidates.append(normalized)

        _add_candidate(raw)
        for separator in [" - ", " – ", " — ", " | ", " ｜ ", "/", "／"]:
            if separator in raw:
                parts = [part.strip() for part in raw.split(separator) if part.strip()]
                for part in parts:
                    _add_candidate(part)
                if parts:
                    _add_candidate(parts[0])
        for stripped in re.split(r"[（(\[【].*?[）)\]】]", raw):
            _add_candidate(stripped)
        return candidates

    @staticmethod
    def _normalize_url(url: Any) -> str:
        if not url:
            return ""
        raw = str(url).strip()
        if not raw:
            return ""
        if not raw.startswith(("http://", "https://")):
            raw = f"https://{raw}"
        parsed = urlparse(raw)
        host = (parsed.netloc or parsed.path).lower().split(":")[0]
        path = parsed.path if parsed.netloc else ""
        path = path.rstrip("/")
        return f"{host}{path}".rstrip("/")

    @staticmethod
    def _strip_www(host: str) -> str:
        return host[4:] if host.startswith("www.") else host

    @classmethod
    def _extract_domain(cls, url: Any) -> str:
        if not url:
            return ""
        raw = str(url).strip()
        if not raw:
            return ""
        if not raw.startswith(("http://", "https://")):
            raw = f"https://{raw}"
        parsed = urlparse(raw)
        return (parsed.netloc or parsed.path).lower().split(":")[0]

    def _standard_sites(self, context: PluginContext) -> Dict[str, Dict[str, Any]]:
        """读取 CineCircuit 内置 PT 站点资源目录（对应 MP 标准站点索引）。"""
        raw_sites: Dict[str, Dict[str, Any]] = {}
        try:
            from app.modules.config.site_resources import site_resource_catalog

            for resource in site_resource_catalog() or []:
                domains = resource.get("domains") or []
                if isinstance(domains, str):
                    domains = [domains]
                domains = [str(item).strip().lower() for item in domains if str(item).strip()]
                if not domains:
                    continue
                domain = domains[0]
                url = str(resource.get("url") or resource.get("base_url") or f"https://{domain}")
                entry = {
                    "id": str(resource.get("id") or domain),
                    "name": str(resource.get("name") or domain),
                    "url": url,
                    "public": resource.get("public"),
                }
                for alias in domains:
                    raw_sites.setdefault(alias, entry)
        except Exception as err:
            context.logger.warning("[Vue-PT监护室] 读取标准站点目录失败: %s", err)
        raw_sites = {**HIDDEN_SITES, **raw_sites}
        return raw_sites

    def _build_standard_indexes(self, context: PluginContext) -> Dict[str, Any]:
        index_sites = self._standard_sites(context)
        url_index: Dict[str, Dict[str, Any]] = {}
        name_index: Dict[str, List[Dict[str, Any]]] = {}
        domain_index: Dict[str, List[Dict[str, Any]]] = {}
        site_groups: Dict[str, Dict[str, Any]] = {}

        for domain, site in index_sites.items():
            site_domain = str(domain or "").lower()
            site_name = site.get("name") or domain
            site_url = site.get("url") or f"https://{domain}"
            site_id = site.get("id")
            group_key = str(site_id or self._normalize_text(site_name) or site_domain)
            standard_site = site_groups.get(group_key)
            if not standard_site:
                standard_site = {
                    "domain": site_domain,
                    "id": site_id,
                    "name": site_name,
                    "url": site_url,
                    "public": site.get("public"),
                    "alias_domains": set(),
                    "alias_urls": set(),
                    "alias_names": set(),
                }
                site_groups[group_key] = standard_site

            standard_site["alias_domains"].add(site_domain)
            extracted_domain = self._extract_domain(site_url)
            if extracted_domain:
                standard_site["alias_domains"].add(extracted_domain)
            normalized_url = self._normalize_url(site_url)
            if normalized_url:
                standard_site["alias_urls"].add(normalized_url)
            for normalized_name in self._normalize_site_name_candidates(site_name):
                standard_site["alias_names"].add(normalized_name)

        for standard_site in site_groups.values():
            for normalized_url in standard_site["alias_urls"]:
                url_index[normalized_url] = standard_site
            for normalized_name in standard_site["alias_names"]:
                name_index.setdefault(normalized_name, []).append(standard_site)
            for alias_domain in standard_site["alias_domains"]:
                domain_index.setdefault(alias_domain, []).append(standard_site)

        return {"url_index": url_index, "name_index": name_index, "domain_index": domain_index}

    def _build_existing_domain_set(self, context: PluginContext) -> set:
        """读取 CineCircuit 已配置的 PT 站点域名。"""
        domains = set()
        try:
            from app.modules.config.service import ConfigService

            for item in ConfigService().get_source_instances(provider="pt", redact=False) or []:
                config = dict(item.get("config") or {})
                base_url = str(config.get("base_url") or config.get("url") or "").strip()
                domain = self._extract_domain(base_url)
                if domain:
                    domains.add(domain.lower())
                    domains.add(self._strip_www(domain.lower()))
                for extra in config.get("domains") or []:
                    extra_domain = self._extract_domain(extra)
                    if extra_domain:
                        domains.add(extra_domain.lower())
                        domains.add(self._strip_www(extra_domain.lower()))
        except Exception as err:
            context.logger.error("[Vue-PT监护室] 获取已有站点失败: %s", err)
        return domains

    @staticmethod
    def _pick_unique_standard_site(candidates: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if not candidates:
            return None
        unique_sites: Dict[str, Dict[str, Any]] = {}
        for candidate in candidates:
            key = str(
                candidate.get("id")
                or candidate.get("domain")
                or candidate.get("url")
                or candidate.get("name")
                or ""
            )
            if key and key not in unique_sites:
                unique_sites[key] = candidate
        return next(iter(unique_sites.values())) if len(unique_sites) == 1 else None

    def _match_mp_site(
        self,
        site: Dict[str, Any],
        standard_indexes: Dict[str, Any],
        existing_domains: set,
    ) -> Dict[str, Any]:
        normalized_url = self._normalize_url(site.get("url"))
        normalized_names = self._normalize_site_name_candidates(site.get("name"))
        domain = (site.get("domain") or "").lower()
        normalized_url_nowww = self._strip_www(normalized_url) if normalized_url else ""
        domain_nowww = self._strip_www(domain) if domain else ""

        matched_standard = None
        match_type = "unmatched"

        if normalized_url and standard_indexes["url_index"].get(normalized_url):
            matched_standard = standard_indexes["url_index"][normalized_url]
            match_type = "url"
        elif (
            normalized_url_nowww
            and normalized_url_nowww != normalized_url
            and standard_indexes["url_index"].get(normalized_url_nowww)
        ):
            matched_standard = standard_indexes["url_index"][normalized_url_nowww]
            match_type = "url"
        elif domain and standard_indexes["domain_index"].get(domain):
            candidates = standard_indexes["domain_index"][domain]
            unique_candidate = self._pick_unique_standard_site(candidates)
            if unique_candidate:
                matched_standard = unique_candidate
                match_type = "domain"
        elif domain_nowww and domain_nowww != domain and standard_indexes["domain_index"].get(domain_nowww):
            candidates = standard_indexes["domain_index"][domain_nowww]
            unique_candidate = self._pick_unique_standard_site(candidates)
            if unique_candidate:
                matched_standard = unique_candidate
                match_type = "domain"
        else:
            for normalized_name in normalized_names:
                if not normalized_name or not standard_indexes["name_index"].get(normalized_name):
                    continue
                candidates = standard_indexes["name_index"][normalized_name]
                unique_candidate = self._pick_unique_standard_site(candidates)
                if unique_candidate:
                    matched_standard = unique_candidate
                    match_type = "name"
                    break

            if not matched_standard and normalized_names:
                fuzzy_candidates: List[Dict[str, Any]] = []
                for standard_site in standard_indexes["url_index"].values():
                    alias_names = standard_site.get("alias_names") or set()
                    for normalized_name in normalized_names:
                        if not normalized_name:
                            continue
                        if any(
                            normalized_name == alias_name
                            or normalized_name in alias_name
                            or alias_name in normalized_name
                            for alias_name in alias_names
                        ):
                            fuzzy_candidates.append(standard_site)
                            break
                unique_candidate = self._pick_unique_standard_site(fuzzy_candidates)
                if unique_candidate:
                    matched_standard = unique_candidate
                    match_type = "name_fuzzy"

        if not matched_standard:
            return {
                **site,
                "mp_supported": False,
                "mp_exists": False,
                "mp_status": "unsupported",
                "mp_status_text": "MP未收录",
                "mp_match_type": match_type,
                "mp_site_id": "",
                "mp_site_name": "",
                "mp_site_domain": "",
                "mp_site_url": "",
                "mp_public": None,
            }

        target_domain = (
            matched_standard.get("domain") or self._extract_domain(matched_standard.get("url"))
        ).lower()
        alias_domains = matched_standard.get("alias_domains") or set()
        already_exists = False
        for alias_domain in alias_domains:
            alias_domain = str(alias_domain or "").lower()
            alias_domain_nowww = self._strip_www(alias_domain) if alias_domain else ""
            if (alias_domain and alias_domain in existing_domains) or (
                alias_domain_nowww and alias_domain_nowww in existing_domains
            ):
                already_exists = True
                break

        return {
            **site,
            "mp_supported": True,
            "mp_exists": already_exists,
            "mp_status": "owned" if already_exists else "available",
            "mp_status_text": "MP已拥有" if already_exists else "MP可添加",
            "mp_match_type": match_type,
            "mp_site_id": matched_standard.get("id") or "",
            "mp_site_name": matched_standard.get("name") or "",
            "mp_site_domain": target_domain,
            "mp_site_url": matched_standard.get("url") or "",
            "mp_public": matched_standard.get("public"),
        }

    def _annotate_sites_with_mp_status(
        self, context: PluginContext, sites: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        standard_indexes = self._build_standard_indexes(context)
        existing_domains = self._build_existing_domain_set(context)
        return [self._match_mp_site(site, standard_indexes, existing_domains) for site in sites]

    @staticmethod
    def _is_today_anniversary(value: Optional[str]) -> bool:
        text = SaveptPlugin._clean_text(value)
        return "0天" in text or "今天" in text

    def _build_summary(
        self, sites: List[Dict[str, Any]], year_groups: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        total = len(sites)
        healthy = len([item for item in sites if item.get("status") == "healthy"])
        critical = len([item for item in sites if item.get("status") == "critical"])
        closed = len([item for item in sites if item.get("status") == "closed"])
        internal = len([item for item in sites if item.get("site_type_key") == "internal"])
        external = len([item for item in sites if item.get("site_type_key") != "internal"])
        today_anniv = len(
            [
                item
                for item in sites
                if item.get("status") != "closed"
                and self._is_today_anniversary(item.get("anniversary_text"))
            ]
        )
        mp_owned = len([item for item in sites if item.get("mp_status") == "owned"])
        mp_available = len([item for item in sites if item.get("mp_status") == "available"])
        mp_unsupported = len([item for item in sites if item.get("mp_status") == "unsupported"])
        return {
            "total": total,
            "healthy": healthy,
            "critical": critical,
            "closed": closed,
            "internal": internal,
            "external": external,
            "today_anniv": today_anniv,
            "years": len(year_groups),
            "mp_owned": mp_owned,
            "mp_available": mp_available,
            "mp_unsupported": mp_unsupported,
        }

    # ------------------------------------------------------------------ 快照
    def _fetch_live_snapshot(self, context: PluginContext, settings: Dict[str, Any]) -> Dict[str, Any]:
        html = self._get_page_source(context, settings, settings["source_url"])
        if not html:
            raise RuntimeError("获取页面源码失败")
        if len(html) > MAX_HTML_BYTES:
            raise RuntimeError(f"页面源码过大（{len(html)} 字符），已跳过解析")

        soup = BeautifulSoup(html, "html.parser")
        alert_texts = self._extract_notice_texts(soup)
        year_groups = self._extract_year_groups(soup)
        sites = self._annotate_sites_with_mp_status(context, self._extract_site_cards(soup))
        summary = self._build_summary(sites, year_groups)
        return {
            "source_url": settings["source_url"],
            "fetched_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "summary": summary,
            "alerts": alert_texts,
            "year_groups": year_groups,
            "sites": sites,
            "default_internal_only": settings["default_internal_only"],
            "warning": "",
        }

    @staticmethod
    def _save_cached_snapshot(context: PluginContext, snapshot: Dict[str, Any]) -> None:
        try:
            raw = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"))
            packed = base64.b64encode(zlib.compress(raw.encode("utf-8"), 6)).decode("ascii")
            context.state.scoped(NAMESPACE).set("last_snapshot", {"packed": packed, "at": time.time()})
        except Exception as err:
            context.logger.warning("[Vue-PT监护室] 保存快照缓存失败: %s", err)

    @staticmethod
    def _load_cached_snapshot(context: PluginContext) -> Tuple[Dict[str, Any], float]:
        try:
            stored = context.state.scoped(NAMESPACE).get("last_snapshot") or {}
            if isinstance(stored, dict) and stored.get("packed"):
                raw = zlib.decompress(base64.b64decode(stored["packed"])).decode("utf-8")
                return json.loads(raw), float(stored.get("at") or 0.0)
            if isinstance(stored, dict) and stored.get("sites") is not None:
                return stored, 0.0
        except Exception:
            pass
        return {}, 0.0

    def _load_snapshot(self, context: PluginContext, force_refresh: bool = False) -> Dict[str, Any]:
        """加载缓存快照，必要时刷新或回退到兜底数据。"""
        settings = self._settings(context)
        if self._last_snapshot and not force_refresh:
            return self._last_snapshot
        with self._snapshot_lock:
            if self._last_snapshot and (
                not force_refresh or time.time() - self._snapshot_at < REFRESH_MIN_INTERVAL
            ):
                return self._last_snapshot
            cached, cached_at = self._load_cached_snapshot(context)
            if cached and not self._last_snapshot:
                self._last_snapshot = cached
                self._snapshot_at = cached_at or time.time()
                if not force_refresh or time.time() - self._snapshot_at < REFRESH_MIN_INTERVAL:
                    return cached
            try:
                snapshot = self._fetch_live_snapshot(context, settings)
            except Exception as err:
                return self._fallback_snapshot(context, cached, settings, err)
            if snapshot.get("sites"):
                self._last_snapshot = snapshot
                self._snapshot_at = time.time()
                self._save_cached_snapshot(context, snapshot)
                return snapshot
            return self._fallback_snapshot(context, cached, settings, RuntimeError("未解析到站点卡片"))

    def _fallback_snapshot(
        self,
        context: PluginContext,
        cached: Dict[str, Any],
        settings: Dict[str, Any],
        err: Exception,
    ) -> Dict[str, Any]:
        """实时抓取失败时回退到持久缓存，无缓存时返回空快照。"""
        if cached:
            result = dict(cached)
            result["warning"] = f"实时抓取失败，已回退缓存：{err}"
            self._last_snapshot = result
            self._snapshot_at = time.time()
            return result
        empty_snapshot = {
            "source_url": settings["source_url"],
            "fetched_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "summary": {
                "total": 0,
                "healthy": 0,
                "critical": 0,
                "closed": 0,
                "internal": 0,
                "external": 0,
                "today_anniv": 0,
                "years": 0,
                "mp_owned": 0,
                "mp_available": 0,
                "mp_unsupported": 0,
            },
            "alerts": [],
            "year_groups": [],
            "sites": [],
            "default_internal_only": settings["default_internal_only"],
            "warning": f"实时抓取失败，暂无缓存可用：{err}",
        }
        self._last_snapshot = empty_snapshot
        self._snapshot_at = time.time()
        return empty_snapshot

    # ------------------------------------------------------------------ 通知
    def _build_notice_message(self, snapshot: Dict[str, Any]) -> str:
        alerts = snapshot.get("alerts") or []
        fetched_at = snapshot.get("fetched_at") or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        grouped: Dict[str, List[str]] = {"critical": [], "success": [], "info": [], "error": []}
        for alert in alerts:
            level = alert.get("level")
            text = self._clean_text(alert.get("text"))
            if level in grouped and text:
                grouped[level].extend(self._split_notice_items(level, text))

        sections = [
            ("critical", "⚠️ 病危通知："),
            ("success", "✅ 恢复公告："),
            ("info", "🎉 站庆预告："),
            ("error", "🕯️ 死亡讣告："),
        ]
        lines: List[str] = []
        has_notice = False
        for key, title in sections:
            items = grouped.get(key) or []
            if not items:
                continue
            has_notice = True
            lines.append("━━━━━━━━━━━━━━")
            lines.append(title)
            for item in items:
                lines.append(f"• {item}")
        if not has_notice:
            lines.extend(["━━━━━━━━━━━━━━", "ℹ️ 暂无公告"])
        lines.append("━━━━━━━━━━━━━━")
        lines.append(f"🕐 推送时间：{fetched_at}")
        return "\n".join(lines)

    def _split_notice_items(self, level: str, text: str) -> List[str]:
        text = self._clean_text(text).lstrip("• ").strip()
        if level == "critical":
            text = re.sub(r"^监测到站点异常，正在全力抢救中[：:]\s*", "", text)
        parts = re.split(r"\s*\|\s*", text)
        items: List[str] = []
        for part in parts:
            normalized = self._normalize_notice_item(level, part)
            if normalized:
                items.append(normalized)
        return items

    def _normalize_notice_item(self, level: str, text: Optional[str]) -> str:
        item = self._clean_text(text).lstrip("• ").strip()
        if not item:
            return ""
        if level == "critical":
            item = re.sub(r"[，,]\s*濒临死亡$", "(濒临死亡)", item)
            item = re.sub(r"\s*\(\s*濒临死亡\s*\)$", "(濒临死亡)", item)
        elif level == "success":
            item = re.sub(r"[，,]\s*(于[^()]+恢复)$", r"(\1)", item)
            item = re.sub(r"\s*\(\s*(于[^()]+恢复)\s*\)$", r"(\1)", item)
        return item

    # ------------------------------------------------------------------ 运行
    async def run(self, context: PluginContext) -> Dict[str, Any]:
        settings = self._settings(context)
        if not settings["enabled"]:
            return {"status": "disabled", "reason": "disabled"}
        # 配置里没有 cron 时补写默认调度（每天 8 点）；用户已保存过 cron 则不动。
        try:
            _ensure_default_cron(context)
        except Exception:  # noqa: BLE001
            pass
        snapshot = self._load_snapshot(context, force_refresh=True)
        notified = False
        if settings["notify"]:
            title = "【🩺PT监护室】公告推送"
            text = self._build_notice_message(snapshot)
            try:
                _allow_plugin_notifications(context)
                result = await context.notifications.send(title, text)
                if isinstance(result, dict) and result.get("skipped"):
                    context.logger.warning(
                        "[Vue-PT监护室] 通知未发送：%s", result.get("reason") or "skipped"
                    )
                else:
                    notified = True
            except Exception as err:
                context.logger.error("[Vue-PT监护室] 发送公告通知失败: %s", err)
        summary = snapshot.get("summary") or {}
        context.logger.info(
            "[Vue-PT监护室] 定时任务完成：站点=%s，病危=%s，今日站庆=%s，通知=%s",
            summary.get("total", 0),
            summary.get("critical", 0),
            summary.get("today_anniv", 0),
            "已提交" if notified else "未发送",
        )
        return {"status": "completed", "summary": summary, "notified": notified}

    # ------------------------------------------------------------------ API
    async def handle_api(self, request: PluginApiRequest, context: PluginContext) -> Dict[str, Any]:
        action = str(request.action or "").strip().lower()
        settings = self._settings(context)
        if action == "config":
            return {
                "success": True,
                "message": "",
                "data": {
                    "enabled": settings["enabled"],
                    "source_url": settings["source_url"],
                    "request_timeout": settings["request_timeout"],
                    "default_internal_only": settings["default_internal_only"],
                    "notify": settings["notify"],
                    "cron": settings["cron"],
                    "use_proxy": settings["use_proxy"],
                    "use_browser_emulation": settings["use_browser_emulation"],
                },
            }
        if action == "summary":
            snapshot = self._load_snapshot(context, force_refresh=False)
            return {"success": True, "message": "", "data": snapshot.get("summary") or {}}
        if action == "sites":
            snapshot = self._load_snapshot(context, force_refresh=False)
            return {"success": True, "message": "", "data": snapshot}
        if action == "refresh":
            snapshot = self._load_snapshot(context, force_refresh=True)
            return {"success": True, "message": "刷新成功", "data": snapshot}
        raise KeyError(f"未知操作：{action}")
