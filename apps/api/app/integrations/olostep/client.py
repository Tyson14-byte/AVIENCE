"""Thin synchronous Olostep client against the documented REST API
(https://docs.olostep.com):
  POST /v1/searches  {query, limit, include_domains}            -> result.links[], credits_consumed
  POST /v1/scrapes   {url_to_scrape, formats:["markdown"]}      -> result.markdown_content
  POST /v1/monitors  {query, frequency, webhook, source_policy} -> 202 {id,status}
  GET  /v1/monitors/{id}
Never called with PII (guarded by caller). Errors raise OlostepError; the
service layer falls back to labelled snapshots and never fabricates.
"""
from __future__ import annotations

import time

import httpx

from ...config import get_settings


class OlostepError(Exception):
    pass


class Client:
    def __init__(self, api_key: str | None = None, base_url: str | None = None,
                 timeout: float = 20.0):
        s = get_settings()
        self.api_key = api_key if api_key is not None else s.olostep_api_key
        self.base_url = (base_url or s.olostep_base_url).rstrip("/")
        self.timeout = timeout

    @property
    def live(self) -> bool:
        return bool(self.api_key)

    def _headers(self) -> dict:
        return {"Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"}

    def _post(self, path: str, payload: dict) -> dict:
        last_exc: Exception | None = None
        for attempt in range(3):
            try:
                with httpx.Client(timeout=self.timeout) as c:
                    r = c.post(f"{self.base_url}{path}", json=payload,
                               headers=self._headers())
                if r.status_code in (429, 502, 503) and attempt < 2:
                    time.sleep(0.5 * (attempt + 1))
                    continue
                if r.status_code >= 400:
                    raise OlostepError(f"Olostep {path} HTTP {r.status_code}: {r.text[:200]}")
                return r.json()
            except (httpx.TimeoutException, httpx.ConnectError) as e:
                last_exc = e
                if attempt < 2:
                    time.sleep(0.5 * (attempt + 1))
                    continue
        raise OlostepError(f"Olostep {path} failed after retries: {last_exc}")

    def _get(self, path: str) -> dict:
        try:
            with httpx.Client(timeout=self.timeout) as c:
                r = c.get(f"{self.base_url}{path}", headers=self._headers())
            if r.status_code >= 400:
                raise OlostepError(f"Olostep {path} HTTP {r.status_code}: {r.text[:200]}")
            return r.json()
        except httpx.HTTPError as e:
            raise OlostepError(f"Olostep {path} failed: {e}") from e

    def search(self, query: str, domains: list[str] | None = None, limit: int = 5) -> dict:
        payload: dict = {"query": query, "limit": limit}
        if domains:
            payload["include_domains"] = domains
        return self._post("/searches", payload)

    def scrape(self, url: str) -> dict:
        return self._post("/scrapes", {"url_to_scrape": url, "formats": ["markdown"]})

    def create_monitor(self, query: str, frequency: str = "every day at 9am",
                       webhook_url: str | None = None,
                       include_urls: list[str] | None = None,
                       include_domains: list[str] | None = None) -> dict:
        payload: dict = {"query": query, "frequency": frequency}
        if webhook_url:
            payload["webhook"] = {"url": webhook_url}
        policy: dict = {}
        if include_urls:
            policy["include_urls"] = include_urls
        if include_domains:
            policy["include_domains"] = include_domains
        if policy:
            payload["source_policy"] = policy
        return self._post("/monitors", payload)

    def monitor_status(self, monitor_id: str) -> dict:
        return self._get(f"/monitors/{monitor_id}")
