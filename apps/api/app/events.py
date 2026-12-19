"""In-process WebSocket hub. Events carry ids/states only — never PHI."""
from __future__ import annotations

import asyncio
from collections import defaultdict


class Hub:
    def __init__(self):
        self._subs: dict[str, list] = defaultdict(list)  # circle_id -> queues

    def subscribe(self, circle_id: str):
        q: asyncio.Queue = asyncio.Queue()
        self._subs[circle_id].append(q)
        return q

    def unsubscribe(self, circle_id: str, q: asyncio.Queue) -> None:
        try:
            self._subs[circle_id].remove(q)
        except ValueError:
            pass

    def publish(self, circle_id: str, event: dict) -> None:
        for q in list(self._subs.get(circle_id, [])):
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                pass


hub = Hub()


def emit(circle_id: str, type_: str, data: dict, at: str = "") -> None:
    hub.publish(circle_id, {"type": type_, "data": data, "at": at})
