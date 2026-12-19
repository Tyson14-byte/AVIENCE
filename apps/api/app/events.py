"""In-process WebSocket hub. Events carry ids/states only — never PHI."""
from __future__ import annotations

import asyncio
from collections import defaultdict


class Hub:
    def __init__(self):
        # circle_id -> list of (queue, loop-it-was-created-on)
        self._subs: dict[str, list] = defaultdict(list)

    def subscribe(self, circle_id: str):
        q: asyncio.Queue = asyncio.Queue()
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:  # pragma: no cover - subscribe from sync code
            loop = asyncio.new_event_loop()
        self._subs[circle_id].append((q, loop))
        return q

    def unsubscribe(self, circle_id: str, q: asyncio.Queue) -> None:
        try:
            self._subs[circle_id] = [
                (qq, loop) for (qq, loop) in self._subs[circle_id] if qq is not q
            ]
        except KeyError:
            pass

    def publish(self, circle_id: str, event: dict) -> None:
        # Publishes usually come from sync FastAPI endpoints (threadpool
        # threads), so hand off to each subscriber's event loop instead of
        # touching asyncio.Queue from the wrong thread.
        for q, loop in list(self._subs.get(circle_id, [])):
            try:
                if loop.is_running():
                    loop.call_soon_threadsafe(q.put_nowait, event)
                else:
                    q.put_nowait(event)
            except (asyncio.QueueFull, RuntimeError):
                pass


hub = Hub()


def emit(circle_id: str, type_: str, data: dict, at: str = "") -> None:
    hub.publish(circle_id, {"type": type_, "data": data, "at": at})
