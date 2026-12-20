# -*- coding: utf-8 -*-
"""可选依赖兜底（CineCircuit 运行环境未安装 lxml / ruamel.yaml 时使用）。

魔流原版的站点签到处理器来自 autosignin，部分文件顶层 import 了
``lxml.etree`` 或 ``ruamel.yaml.CommentedMap``；CineCircuit 精简镜像里没有安装
这两个第三方包，导致 20+ 个站点专用签到处理器在加载阶段就失败。
这里提供等价的最小实现：
- ``CommentedMap`` 在这些文件里只用作类型注解 → 实际就是 dict；
- ``etree.HTML`` 仅用于少数几个表单/验证码页面的 XPath 提取 → 用已安装的
  BeautifulSoup 实现一个够用的 XPath 子集。
若运行环境确实安装了这两个库，则直接透传给真实实现。
"""
from __future__ import annotations

import re
from typing import Any, List

try:  # pragma: no cover - 运行环境有真实依赖时走这里
    from ruamel.yaml import CommentedMap  # type: ignore
except Exception:  # noqa: BLE001
    CommentedMap = dict  # type: ignore


_TAG_RE = re.compile(r"([A-Za-z][\w:-]*|\*)")


def _take_brackets(text: str, start: int) -> tuple:
    """从 start 开始读取连续的 [..] 谓词块（忽略引号内的 ]）。返回 (predicates, new_pos)。"""
    predicates = []
    i = start
    n = len(text)
    while i < n and text[i] == "[":
        j = i + 1
        quote = ""
        buf = []
        while j < n:
            ch = text[j]
            if quote:
                buf.append(ch)
                if ch == quote:
                    quote = ""
            elif ch in ("'", '"'):
                quote = ch
                buf.append(ch)
            elif ch == "]":
                break
            else:
                buf.append(ch)
            j += 1
        if j >= n:
            break
        predicates.append("".join(buf))
        i = j + 1
    return predicates, i


def _bracket_conditions(predicates: str) -> List[str]:
    return [item for item in predicates if item.strip()]


def _attr_values(tag: Any, name: str) -> List[str]:
    value = tag.get(name)
    if value is None:
        return []
    if isinstance(value, (list, tuple)):
        return [str(item) for item in value]
    return [str(value)]


def _matches(tag: Any, predicates: List[str]) -> bool:
    if not predicates:
        return True
    for raw in predicates:
        cond = raw.strip()
        if not cond:
            continue
        ok = True
        for part in re.split(r"\s+and\s+", cond):
            part = part.strip()
            if not part:
                continue
            m = re.fullmatch(r"@([\w:-]+)\s*=\s*['\"](.*?)['\"]", part, flags=re.S)
            if m:
                name, want = m.group(1), m.group(2)
                values = _attr_values(tag, name)
                if not any(value == want for value in values) and not (
                    len(values) > 1 and " ".join(values) == want
                ):
                    ok = False
                    break
                continue
            m = re.fullmatch(r"@([\w:-]+)\s*!=\s*['\"](.*?)['\"]", part, flags=re.S)
            if m:
                name, want = m.group(1), m.group(2)
                if any(value == want for value in _attr_values(tag, name)):
                    ok = False
                    break
                continue
            m = re.fullmatch(r"contains\(\s*text\(\)\s*,\s*['\"](.*?)['\"]\s*\)", part, flags=re.S)
            if m:
                if m.group(1) not in tag.get_text(" ", strip=False):
                    ok = False
                    break
                continue
            m = re.fullmatch(r"contains\(\s*@([\w:-]+)\s*,\s*['\"](.*?)['\"]\s*\)", part, flags=re.S)
            if m:
                name, want = m.group(1), m.group(2)
                if not any(want in value for value in _attr_values(tag, name)):
                    ok = False
                    break
                continue
            m = re.fullmatch(r"@([\w:-]+)", part)
            if m:
                if tag.get(m.group(1)) is None:
                    ok = False
                    break
                continue
            # 不支持的谓词：不命中，避免误解析
            ok = False
            break
        if not ok:
            return False
    return True


def _parse_steps(path: str) -> List[tuple]:
    path = str(path or "").strip()
    steps: List[tuple] = []
    idx = 0
    sep = "/"
    if path.startswith("//"):
        sep = "//"
        idx = 2
    elif path.startswith("/"):
        sep = "/"
        idx = 1
    while idx < len(path):
        if path.startswith("//", idx):
            sep = "//"
            idx += 2
            continue
        if path[idx] == "/":
            sep = "/"
            idx += 1
            continue
        m = _TAG_RE.match(path, idx)
        if not m:
            idx += 1
            continue
        tag_name = m.group(1)
        idx = m.end()
        predicates: List[str] = []
        if idx < len(path) and path[idx] == "[":
            predicates, idx = _take_brackets(path, idx)
        steps.append((sep, tag_name, predicates))
        sep = "/"
    return steps


class _MiniHtml:
    def __init__(self, soup: Any) -> None:
        self._soup = soup

    def _select(self, base: str) -> List[Any]:
        steps = _parse_steps(base)
        if not steps:
            return []
        current: List[Any] = [self._soup]
        for index, (sep, tag_name, predicates) in enumerate(steps):
            found: List[Any] = []
            for node in current:
                if index == 0:
                    candidates = (
                        self._soup.find_all(True)
                        if tag_name == "*"
                        else self._soup.find_all(tag_name)
                    )
                elif sep == "//":
                    candidates = (
                        node.find_all(True)
                        if tag_name == "*"
                        else node.find_all(tag_name)
                    )
                else:
                    candidates = [
                        child
                        for child in node.find_all(True, recursive=False)
                        if tag_name == "*" or child.name == tag_name
                    ]
                for cand in candidates:
                    if _matches(cand, predicates):
                        found.append(cand)
            current = found
            if not current:
                break
        return current

    def xpath(self, expr: str) -> List[Any]:
        expr = str(expr or "").strip()
        if not expr:
            return []
        if expr.endswith("/following-sibling::text()"):
            base = expr[: -len("/following-sibling::text()")]
            nodes = self._select(base)
            out: List[str] = []
            try:
                from bs4 import NavigableString
            except Exception:  # noqa: BLE001
                NavigableString = str  # type: ignore
            for node in nodes:
                try:
                    siblings = list(node.next_siblings)
                except Exception:  # noqa: BLE001
                    siblings = []
                for sib in siblings:
                    if isinstance(sib, NavigableString):
                        out.append(str(sib))
            return out
        m = re.match(r"^(.*)/(@[\w:.-]+|text\(\))$", expr, flags=re.S)
        attr = ""
        want_text = False
        base = expr
        if m:
            base = m.group(1)
            tail = m.group(2)
            if tail == "text()":
                want_text = True
            else:
                attr = tail[1:]
        nodes = self._select(base)
        if want_text:
            return [node.get_text(" ", strip=False) for node in nodes]
        if attr:
            out: List[str] = []
            for node in nodes:
                values = _attr_values(node, attr)
                if len(values) == 1:
                    out.append(values[0])
                elif values:
                    out.append(" ".join(values))
            return out
        return nodes


class _MiniEtree:
    @staticmethod
    def HTML(text: Any) -> Any:
        if not text:
            return None
        from bs4 import BeautifulSoup

        return _MiniHtml(BeautifulSoup(str(text), "html.parser"))


try:  # pragma: no cover - 运行环境有真实依赖时走这里
    from lxml import etree  # type: ignore
except Exception:  # noqa: BLE001
    etree = _MiniEtree()
