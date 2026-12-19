"""ISO time helpers. All demo times compare against simulated_now."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone


def parse(ts: str) -> datetime:
    dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def fmt(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).astimezone(
        timezone(timedelta(hours=5, minutes=30))).isoformat(timespec="seconds")


def add_minutes(ts: str, minutes: int) -> str:
    return fmt(parse(ts) + timedelta(minutes=minutes))


def is_quiet(ts: str) -> bool:
    """Quiet hours 22:00–07:00 local (simulated clock's own offset)."""
    h = parse(ts).hour
    return h >= 22 or h < 7
