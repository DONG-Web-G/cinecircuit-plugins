# -*- coding: utf-8 -*-
"""极简 Cron 解析（5 段 cron：分 时 日 月 周），供兼容层调度使用。"""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Set


def _parse_field(expr: str, lo: int, hi: int, is_dow: bool = False) -> Set[int]:
    out: Set[int] = set()
    expr = str(expr or "*").strip()
    if not expr:
        return out
    max_hi = 7 if is_dow else hi
    for part in expr.split(","):
        part = part.strip()
        if not part:
            continue
        step = 1
        if "/" in part:
            part, _, step_s = part.partition("/")
            try:
                step = int(step_s)
            except (TypeError, ValueError):
                return set()
            if step <= 0:
                return set()
            if not part:
                part = "*"
        if part == "*":
            out.update(range(lo, hi + 1, step))
            continue
        if "-" in part:
            a, _, b = part.partition("-")
            try:
                start, end = int(a), int(b)
            except (TypeError, ValueError):
                return set()
            if start > end or start < lo or end > max_hi:
                return set()
            for v in range(start, end + 1):
                if (v - start) % step == 0:
                    out.add(v)
            continue
        try:
            v = int(part)
        except (TypeError, ValueError):
            return set()
        if v < lo or v > max_hi:
            return set()
        if step > 1:
            out.update(range(v, max_hi + 1, step))
        else:
            out.add(v)
    if is_dow:
        # cron 里 0 与 7 都表示周日
        if 7 in out:
            out.add(0)
            out.discard(7)
        out = {v % 7 for v in out}
    return {v for v in out if lo <= v <= hi}


def validate_crontab(expr: str) -> bool:
    fields = str(expr or "").split()
    if len(fields) != 5:
        return False
    ranges = [(0, 59), (0, 23), (1, 31), (1, 12), (0, 6)]
    for index, (field, (lo, hi)) in enumerate(zip(fields, ranges)):
        if not field:
            return False
        for ch in field:
            if not (ch.isdigit() or ch in "*,/-"):
                return False
        parsed = _parse_field(field, lo, hi, is_dow=(index == 4))
        if not parsed:
            return False
    return True


def next_fire(expr: str, after: datetime | None = None) -> datetime | None:
    """返回 after 之后（严格大于，按分钟粒度）的下一次触发时间。"""
    fields = str(expr or "").split()
    if len(fields) != 5:
        return None
    minutes = _parse_field(fields[0], 0, 59)
    hours = _parse_field(fields[1], 0, 23)
    days = _parse_field(fields[2], 1, 31)
    months = _parse_field(fields[3], 1, 12)
    dows = _parse_field(fields[4], 0, 6, is_dow=True)
    if not (minutes and hours and days and months and dows):
        return None
    base = (after or datetime.now()).replace(second=0, microsecond=0) + timedelta(minutes=1)
    limit = base + timedelta(days=366)
    cur = base
    while cur <= limit:
        if cur.month not in months:
            # 跳到下月 1 日 0 点
            y, m = cur.year + (1 if cur.month == 12 else 0), (cur.month % 12) + 1
            cur = datetime(y, m, 1, 0, 0)
            continue
        # Python weekday: Monday=0..Sunday=6；cron: Sunday=0
        cron_dow = (cur.weekday() + 1) % 7
        if cur.day in days and cron_dow in dows:
            if cur.hour in hours and cur.minute in minutes:
                return cur
            if cur.hour not in hours:
                nxt_h = next((h for h in sorted(hours) if h > cur.hour), None)
                if nxt_h is not None:
                    cur = cur.replace(hour=nxt_h, minute=0)
                else:
                    cur = (cur + timedelta(days=1)).replace(hour=0, minute=0)
                continue
            nxt_m = next((m for m in sorted(minutes) if m > cur.minute), None)
            if nxt_m is not None:
                cur = cur.replace(minute=nxt_m)
            else:
                cur = (cur + timedelta(hours=1)).replace(minute=0)
            continue
        cur = (cur + timedelta(days=1)).replace(hour=0, minute=0)
    return None
