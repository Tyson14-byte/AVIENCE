"""Care shop: medicine catalog + Olostep-backed availability checks.

Live checks search only allowlisted pharmacy domains and never send PII
(medicine name only). Without an Olostep key the response is a labelled demo
snapshot -- never a fabricated live result. Consult requests are appended to
a local JSONL log and hashed into the audit chain (the free-text note is stored
for the clinic but never enters the audit log).
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import uuid
from pathlib import Path

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..audit import append_entry
from ..db.models import OlostepCall, new_id
from ..errors import not_found, validation
from ..integrations.olostep import allowlist, pii_guard
from ..integrations.olostep.client import Client, OlostepError
from . import demo_clock

_CREDITS = {"search": 15, "scrape": 1}

CONSULT_LOG = Path(os.environ.get("SHOP_CONSULT_LOG", "./data/consults.jsonl"))

MEDICINES = [
    {
        "id": "amlodipine-5", "name": "Amlodipine 5 mg", "brand": "Cipla",
        "form": "30 tablets", "price_inr": 85, "tag": "Daily medicine",
        "category": "medicine", "query": "amlodipine 5 mg tablets online pharmacy",
        "snapshot": {
            "url": "https://www.apollopharmacy.in/",
            "excerpt": "Apollo Pharmacy (demo snapshot): Amlodipine 5 mg, 30 tablets, in stock at the Kothrud store. Prescription required at checkout.",
        },
    },
    {
        "id": "metformin-500", "name": "Metformin 500 mg", "brand": "USV",
        "form": "15 tablets", "price_inr": 60, "tag": "Daily medicine",
        "category": "medicine", "query": "metformin 500 mg tablets online pharmacy",
        "snapshot": {
            "url": "https://www.medplus.in/",
            "excerpt": "MedPlus (demo snapshot): Metformin 500 mg, 15 tablets, available for pickup at Kothrud. Prescription required.",
        },
    },
    {
        "id": "vitamin-d3", "name": "Vitamin D3 softgels", "brand": "HealthKart",
        "form": "60 softgels", "price_inr": 95, "tag": "Supplement",
        "category": "medicine", "query": "vitamin d3 softgels online pharmacy",
        "snapshot": {
            "url": "https://www.pharmeasy.in/",
            "excerpt": "PharmEasy (demo snapshot): Vitamin D3 softgels, 60 count, in stock. No prescription required for this pack size.",
        },
    },
    {
        "id": "ors-sachets", "name": "ORS sachets", "brand": "Electral",
        "form": "10 sachets", "price_inr": 45, "tag": "Recovery",
        "category": "medicine", "query": "ors sachets online pharmacy",
        "snapshot": {
            "url": "https://www.1mg.com/",
            "excerpt": "1mg (demo snapshot): ORS sachets, pack of 10, in stock. Commonly kept for dehydration at home.",
        },
    },
    {
        "id": "bp-monitor", "name": "Home BP monitor", "brand": "Omron",
        "form": "Upper-arm cuff", "price_inr": 1899, "tag": "Care device",
        "category": "device", "query": "omron home blood pressure monitor upper arm",
        "snapshot": {
            "url": "https://www.apollopharmacy.in/",
            "excerpt": "Apollo Pharmacy (demo snapshot): Omron upper-arm BP monitor, in stock. Readings should be shared with the clinic, not self-interpreted.",
        },
    },
    {
        "id": "pill-organizer", "name": "Weekly pill organizer", "brand": "Loop care kit",
        "form": "7-day · sage", "price_inr": 299, "tag": "Care kit",
        "category": "kit", "query": "weekly pill organizer 7 day",
        "snapshot": {
            "url": "https://www.medplus.in/",
            "excerpt": "MedPlus (demo snapshot): 7-day pill organizer, sage, in stock. Keeps the morning medicine check-in one visual task.",
        },
    },
]

_BY_ID = {m["id"]: m for m in MEDICINES}


def catalog() -> dict:
    return {"medicines": MEDICINES, "olostep_live": Client().live}


def credits(db: Session) -> dict:
    """Olostep credit usage for this session, estimated vs provider-reported."""
    rows = (db.query(OlostepCall.op,
                     func.coalesce(func.sum(OlostepCall.credits_estimate), 0),
                     func.coalesce(func.sum(OlostepCall.credits_charged), 0))
            .group_by(OlostepCall.op).all())
    return {
        "estimated_total": sum(int(r[1]) for r in rows),
        "charged_total": sum(int(r[2]) for r in rows),
        "by_op": {r[0]: {"estimated": int(r[1]), "charged": int(r[2])} for r in rows},
    }


def medicine(medicine_id: str) -> dict:
    med = _BY_ID.get(medicine_id)
    if med is None:
        raise not_found("Medicine")
    return med


def _log_call(db: Session, op: str, text: str, *, fallback: bool,
              charged: int = 0, detail: str = "") -> OlostepCall:
    row = OlostepCall(
        id=new_id("oc"), op=op,
        query_hash=hashlib.sha256((text or "").encode()).hexdigest()[:16],
        credits_estimate=_CREDITS.get(op, 0), credits_charged=charged,
        fallback=fallback, detail=detail[:200], created_at=demo_clock.now(db),
    )
    db.add(row)
    db.flush()
    return row


def _safe_int(val, default: int) -> int:
    try:
        return int(float(val)) if val is not None and not isinstance(val, bool) else default
    except (TypeError, ValueError):
        return default


def _excerpt(markdown: str, limit: int = 420) -> str:
    text = re.sub(r"[#*`>\[\]()]", " ", markdown or "")
    return re.sub(r"\s+", " ", text).strip()[:limit]


def _snapshot(med: dict, now: str, reason: str = "") -> dict:
    return {
        "medicine_id": med["id"], "name": med["name"], "checked_at": now,
        "fallback": True, "source": "demo_fixture",
        "source_url": med["snapshot"]["url"], "excerpt": med["snapshot"]["excerpt"],
        "credits": 0, "fallback_reason": reason or "no_api_key_snapshot",
    }


def check(db: Session, medicine_id: str) -> dict:
    """Search allowlisted pharmacies for one medicine and scrape one source.

    Never sends PII. Falls back to the labelled snapshot on any failure.
    """
    med = medicine(medicine_id)
    query = med["query"]
    pii_guard.assert_no_pii(query)
    client = Client()
    now = demo_clock.now(db)

    if not client.live:
        _log_call(db, "search", query, fallback=True, detail="no_api_key_snapshot")
        return _snapshot(med, now)

    try:
        resp = client.search(query, domains=allowlist.domains_for("pharmacy"), limit=3)
        result = resp.get("result") or {}
        reported = resp.get("credits_consumed") or result.get("credits_consumed")
        charged = _safe_int(reported, _CREDITS["search"])
        _log_call(db, "search", query, fallback=False, charged=charged)
        for link in (result.get("links") or [])[:3]:
            url = link.get("url") or ""
            if not allowlist.is_allowed(url):
                continue
            pii_guard.assert_no_pii_in_url(url)
            sresp = client.scrape(url)
            markdown = ((sresp.get("result") or {}).get("markdown_content") or "")
            _log_call(db, "scrape", url, fallback=False, charged=_CREDITS["scrape"],
                      detail=url[:120])
            excerpt = _excerpt(markdown)
            if excerpt:
                return {
                    "medicine_id": med["id"], "name": med["name"], "checked_at": now,
                    "fallback": False, "source": "olostep", "source_url": url,
                    "excerpt": excerpt,
                    "credits": charged + _CREDITS["scrape"],
                }
        return _snapshot(med, now, "no_readable_source")
    except OlostepError as exc:
        _log_call(db, "search", query, fallback=True, detail=str(exc)[:150])
        return _snapshot(med, now, "olostep_error")


def create_consult(db: Session, items: list[dict], note: str = "",
                   member_id: str = "m_rao") -> dict:
    if not items:
        raise validation("At least one medicine is required")

    lines = []
    total = 0
    for item in items:
        med = medicine(item.get("medicine_id", ""))
        try:
            qty = max(1, min(9, int(item.get("qty", 1))))
        except (TypeError, ValueError):
            qty = 1
        total += med["price_inr"] * qty
        lines.append({"medicine_id": med["id"], "name": med["name"],
                      "qty": qty, "price_inr": med["price_inr"]})

    consult_id = "consult_" + uuid.uuid4().hex[:8]
    now = demo_clock.now(db)
    record = {
        "id": consult_id, "member_id": member_id, "items": lines,
        "total_inr": total, "note": (note or "")[:240], "created_at": now,
    }

    try:
        CONSULT_LOG.parent.mkdir(parents=True, exist_ok=True)
        with CONSULT_LOG.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(record, ensure_ascii=False) + "\n")
    except OSError:
        pass

    append_entry(
        db, circle_id="c1", actor_id=member_id, action="shop.consult.created",
        entity_type="consult", entity_id=consult_id,
        payload={"item_ids": [ln["medicine_id"] for ln in lines],
                 "item_count": sum(ln["qty"] for ln in lines), "total_inr": total},
        timestamp=now,
    )
    return {**record, "status": "pending", "audit": "logged"}
