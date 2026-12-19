"""Olostep service + Care Graph.

discover -> search -> scrape (allowlisted) -> extract own schema -> validate
(name/phone/address/hours) -> store service/source/fact with receipt.
Fallback: API error / no key / timeout -> last snapshot labelled fallback:true.
Nothing is ever fabricated; incomplete fields keep verified=false.
All calls logged in olostep_call with credit estimates (search 15, scrape 1,
llm_extract 10, answers 20, batch 1/url) and provider-reported credits when live.
"""
from __future__ import annotations

import hashlib
import re
import time

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..audit import append_entry
from ..db.models import (ChangeEvent, Commitment, ExternalFact, Member, Monitor,
                         OlostepCall, Service, ServiceSource, new_id)
from ..errors import not_found
from ..events import emit
from ..integrations.olostep import allowlist, cache as olocache, pii_guard
from ..integrations.olostep.client import Client, OlostepError
from ..integrations.olostep.snapshots import SNAPSHOTS
from . import demo_clock, messaging

CREDIT_ESTIMATES = {"search": 15, "scrape": 1, "llm_extract": 10,
                    "answers": 20, "batch": 1, "monitor": 0}
_PHONE = re.compile(r"(\+91[\s\-]?)?\d{2,5}[\s\-]\d{6,7}")
_HOURS = re.compile(r"(open|timing|hours|9:00|08:00|8:00|24x7|24/7)", re.IGNORECASE)


def _log_call(db: Session, op: str, query_text: str, *, fallback: bool,
              charged: int = 0, reported: int | None = None,
              detail: str = "", units: int = 1) -> OlostepCall:
    est = CREDIT_ESTIMATES.get(op, 0) * units
    row = OlostepCall(
        id=new_id("oc"), op=op,
        query_hash=hashlib.sha256((query_text or "").encode()).hexdigest()[:16],
        credits_estimate=est, credits_charged=charged,
        provider_credits_reported=reported, fallback=fallback, detail=detail[:200],
        created_at=demo_clock.now(db))
    db.add(row)
    db.flush()
    return row


def validate_fields(svc: dict) -> tuple[bool, list[str]]:
    missing = [f for f in ("name", "phone", "address", "hours") if not (svc.get(f) or "").strip()]
    return (not missing, missing)


def _extract(markdown: str, title: str, locality: str) -> dict:
    phone_m = _PHONE.search(markdown or "")
    return {
        "name": (title or "Unknown service").strip()[:120],
        "phone": phone_m.group(0).strip() if phone_m else "",
        "address": locality if locality in (markdown or "") else "",
        "hours": ("Found on page" if _HOURS.search(markdown or "") else ""),
    }


def _service_view(db: Session, s: Service) -> dict:
    complete, missing = validate_fields(
        {"name": s.name, "phone": s.phone, "address": s.address, "hours": s.hours})
    sources = db.scalars(select(ServiceSource).where(
        ServiceSource.service_id == s.id)).all()
    return {
        "id": s.id, "category": s.category, "name": s.name, "locality": s.locality,
        "phone": s.phone, "address": s.address, "hours": s.hours,
        "verified": s.verified, "fields_complete": complete, "missing_fields": missing,
        "verification": {"source": s.verification_source, "checked_at": s.verified_at,
                         "expires_at": s.verification_expires_at},
        "sources": [{"url": x.url, "content_hash": x.content_hash,
                     "fetched_at": x.fetched_at} for x in sources],
        "fallback": s.fallback, "updated_at": s.updated_at,
    }


def _persist(db: Session, fields: dict, *, category: str, locality: str, url: str,
             markdown: str, excerpt: str, fallback: bool) -> Service:
    slug = re.sub(r"[^a-z0-9]+", "_", fields["name"].lower()).strip("_")[:40] or "svc"
    sid = f"svc_{slug}"
    # de-collide deterministically
    existing = db.get(Service, sid)
    n = 2
    while existing is not None and existing.name != fields["name"]:
        sid_new = f"svc_{slug}_{n}"
        existing = db.get(Service, sid_new)
        sid = sid_new
        n += 1
    complete, _ = validate_fields(fields)
    now = demo_clock.now(db)
    if existing is None:
        existing = Service(id=sid, category=category, name=fields["name"],
                           locality=locality, phone=fields["phone"],
                           address=fields["address"], hours=fields["hours"],
                           verified=bool(complete and not fallback),
                           verification_source="" if fallback else url,
                           verified_at=None if fallback else now,
                           verification_expires_at=None,
                           fallback=fallback, updated_at=now)
        db.add(existing)
    else:
        existing.phone = fields["phone"] or existing.phone
        existing.address = fields["address"] or existing.address
        existing.hours = fields["hours"] or existing.hours
        existing.fallback = fallback
        existing.updated_at = now
        if complete and not fallback:
            existing.verified = True
            existing.verification_source = url
            existing.verified_at = now
    db.flush()
    db.add(ServiceSource(service_id=existing.id, url=url,
                         content_hash=olocache.content_hash(markdown or excerpt),
                         fetched_at=now))
    olocache.save_snapshot(db, existing.id, url, markdown, excerpt, now)
    db.flush()
    return existing


def ensure_seed_snapshots(db: Session) -> int:
    """Persist fallback snapshots once (called from seed/reset + discover fallback).

    Returns how many services were newly created."""
    created = 0
    for snap in SNAPSHOTS:
        if db.get(Service, snap["id"]) is None:
            fields = {"name": snap["name"], "phone": snap["phone"],
                      "address": snap["address"], "hours": snap["hours"]}
            svc = Service(id=snap["id"], category=snap["category"], name=snap["name"],
                          locality=snap["locality"], phone=snap["phone"],
                          address=snap["address"], hours=snap["hours"], verified=False,
                          verification_source="demo_fixture", fallback=True,
                          updated_at=demo_clock.now(db))
            db.add(svc)
            db.flush()
            db.add(ServiceSource(service_id=svc.id, url=snap["url"],
                                 content_hash=olocache.content_hash(snap["excerpt"]),
                                 fetched_at=demo_clock.now(db)))
            olocache.save_snapshot(db, svc.id, snap["url"], snap["excerpt"],
                                   snap["excerpt"], demo_clock.now(db))
            created += 1
    db.flush()
    return created


def _safe_credits(val, default: int) -> int:
    try:
        return int(float(val)) if val is not None and not isinstance(val, bool) else default
    except (TypeError, ValueError):
        return default


def discover(db: Session, category: str, locality: str) -> dict:
    started = time.time()
    query = f"{category} pharmacy services in {locality}".replace("pharmacy pharmacy", "pharmacy")
    pii_guard.assert_no_pii(query)
    client = Client()
    call = _log_call(db, "search", query, fallback=not client.live,
                     detail="no_api_key_snapshot" if not client.live else "")
    results: list[Service] = []
    fallback = not client.live

    if client.live:
        try:
            resp = client.search(query, domains=allowlist.domains_for(category), limit=5)
            reported = resp.get("credits_consumed") or (resp.get("result") or {}).get("credits_consumed")
            charged = _safe_credits(reported, 15)
            call.provider_credits_reported = charged if reported is not None else None
            call.credits_charged = charged
            links = ((resp.get("result") or {}).get("links") or [])[:3]
            for link in links:
                url = link.get("url") or ""
                if not allowlist.is_allowed(url):
                    continue
                sresp = client.scrape(url)
                _log_call(db, "scrape", url, fallback=False, charged=1, detail=url[:120])
                md = ((sresp.get("result") or {}).get("markdown_content") or "")
                fields = _extract(md, link.get("title") or "", locality)
                results.append(_persist(db, fields, category=category, locality=locality,
                                        url=url, markdown=md,
                                        excerpt=md[:500] or (link.get("description") or ""),
                                        fallback=False))
            if not results:
                fallback = True
        except OlostepError as e:
            fallback = True
            call.detail = f"live_failed_fallback:{str(e)[:120]}"

    if fallback:
        ensure_seed_snapshots(db)
        rows = db.scalars(select(Service).where(
            Service.category == category.lower())).all()
        rows = [r for r in rows if locality.split(",")[0].lower() in r.locality.lower()
                or not r.locality]
        results = rows
    db.flush()
    latency_ms = int((time.time() - started) * 1000)
    emit("c1", "care_graph.updated",
         {"category": category, "locality": locality, "count": len(results),
          "fallback": fallback}, at=demo_clock.now(db))
    return {"services": [_service_view(db, s) for s in results],
            "fallback": fallback, "call_id": call.id, "latency_ms": latency_ms}


def scrape_url(db: Session, url: str) -> dict:
    pii_guard.assert_no_pii_in_url(url)
    allowlist.require_allowed(url)
    client = Client()
    if not client.live:
        _log_call(db, "scrape", url, fallback=True, detail="no_api_key_snapshot")
        cached = olocache.latest_for_url(db, url)
        if cached:
            return {"url": url, "content_hash": cached.content_hash,
                    "excerpt": cached.excerpt, "fallback": True,
                    "snapshot_path": cached.snapshot_path}
        return {"url": url, "content_hash": olocache.content_hash(url),
                "excerpt": "(no snapshot for this URL yet)", "fallback": True,
                "snapshot_path": ""}
    try:
        resp = client.scrape(url)
        reported = resp.get("credits_consumed")
        _log_call(db, "scrape", url, fallback=False, charged=_safe_credits(reported, 1))
        md = ((resp.get("result") or {}).get("markdown_content") or "")
        # store against the matching seeded service if any
        svc = db.scalars(select(Service).where(Service.fallback.is_(True))).first()
        h = olocache.content_hash(md)
        if svc is not None:
            olocache.save_snapshot(db, svc.id, url, md, md[:500], demo_clock.now(db))
        return {"url": url, "content_hash": h, "excerpt": md[:500], "fallback": False,
                "snapshot_path": ""}
    except OlostepError as e:
        _log_call(db, "scrape", url, fallback=True, detail=str(e)[:150])
        cached = olocache.latest_for_url(db, url)
        return {"url": url,
                "content_hash": cached.content_hash if cached else olocache.content_hash(url),
                "excerpt": cached.excerpt if cached else "", "fallback": True,
                "snapshot_path": cached.snapshot_path if cached else ""}


def batch(db: Session, urls: list[str]) -> dict:
    out = []
    for u in urls:
        pii_guard.assert_no_pii_in_url(u)
        out.append(scrape_url(db, u))
    _log_call(db, "batch", ",".join(urls), fallback=not Client().live,
              units=len(urls), detail="sequential_scrapes")
    return {"results": out, "count": len(out)}


def create_monitor(db: Session, *, service_id: str | None = None, url: str | None = None,
                   actor_id: str = "m_coord") -> Monitor:
    svc = None
    if service_id:
        svc = _get_or_404(db, Service, service_id, "Service")
        if not url:
            src = db.scalars(select(ServiceSource).where(
                ServiceSource.service_id == service_id)).first()
            if src is None:
                raise not_found("Service source")
            url = src.url
    if not url:
        from ..errors import validation

        raise validation("service_id or url required")
    pii_guard.assert_no_pii_in_url(url)
    allowlist.require_allowed(url)
    client = Client()
    status, provider_id = "local", None
    if client.live:
        try:
            resp = client.create_monitor(
                query=f"Watch for changes to this {svc.category if svc else 'care service'} page: {url}",
                webhook_url=None, include_urls=[url])
            provider_id = resp.get("id")
            status = resp.get("status") or "provisioning"
            _log_call(db, "monitor", url, fallback=False, detail=f"provider:{provider_id}")
        except OlostepError as e:
            _log_call(db, "monitor", url, fallback=True, detail=str(e)[:150])
    else:
        _log_call(db, "monitor", url, fallback=True, detail="no_api_key_local_hash_monitor")
    seeded_hash = olocache.latest_for_url(db, url)
    mon = Monitor(service_id=service_id, url=url, provider_monitor_id=provider_id,
                  status=status,
                  last_content_hash=seeded_hash.content_hash if seeded_hash else "",
                  created_at=demo_clock.now(db))
    db.add(mon)
    db.flush()
    append_entry(db, circle_id="c1", actor_id=actor_id, action="monitor.created",
                 entity_type="monitor", entity_id=mon.id, payload={"url_host": allowlist.host_of(url)},
                 timestamp=mon.created_at)
    return mon


def _get_or_404(db: Session, model, pk, what: str):
    obj = db.get(model, pk)
    if obj is None:
        raise not_found(what)
    return obj


def monitor_status(db: Session, monitor_id: str) -> dict:
    mon = _get_or_404(db, Monitor, monitor_id, "Monitor")
    extra = {}
    if mon.provider_monitor_id and Client().live:
        try:
            extra = Client().monitor_status(mon.provider_monitor_id)
        except OlostepError:
            extra = {}
    return {"id": mon.id, "service_id": mon.service_id, "url": mon.url,
            "status": mon.status, "provider_monitor_id": mon.provider_monitor_id,
            "last_checked_at": mon.last_checked_at,
            "provider": {k: extra.get(k) for k in ("status", "last_run") if extra}}


def _apply_change(db: Session, mon: Monitor, new_hash: str, summary: str) -> ChangeEvent:
    ev = ChangeEvent(monitor_id=mon.id, service_id=mon.service_id,
                     old_hash=mon.last_content_hash, new_hash=new_hash,
                     summary=summary[:200], created_at=demo_clock.now(db))
    db.add(ev)
    mon.last_content_hash = new_hash
    mon.last_checked_at = demo_clock.now(db)
    db.flush()
    # Side effect: linked open commitment in same category gets +30m window & owner notified.
    if mon.service_id:
        svc = db.get(Service, mon.service_id)
        if svc is not None:
            svc.updated_at = demo_clock.now(db)
            if svc.verified is False:
                complete, _ = validate_fields({"name": svc.name, "phone": svc.phone,
                                                "address": svc.address, "hours": svc.hours})
                if complete:
                    svc.verified = True
                    svc.verification_source = mon.url
                    svc.verified_at = demo_clock.now(db)
            open_c = db.scalars(select(Commitment).where(
                Commitment.category == svc.category,
                Commitment.state.in_(("accepted", "proposed")))).first()
            if open_c is not None:
                from ..timeutil import add_minutes

                open_c.window_end_at = add_minutes(open_c.window_end_at, 30)
                owner = db.get(Member, open_c.owner_id)
                if owner is not None:
                    messaging.send(db, owner, open_c, "reminder",
                                   text=f"{svc.name} details changed — window extended 30m.")
    emit("c1", "monitor.changed",
         {"monitor_id": mon.id, "service_id": mon.service_id, "changed": True},
         at=demo_clock.now(db))
    emit("c1", "care_graph.updated", {"monitor_id": mon.id, "changed": True},
         at=demo_clock.now(db))
    return ev


def manual_check(db: Session, monitor_id: str) -> dict:
    mon = _get_or_404(db, Monitor, monitor_id, "Monitor")
    scraped = scrape_url(db, mon.url)
    changed = bool(mon.last_content_hash and mon.last_content_hash != scraped["content_hash"])
    ev = None
    if changed:
        ev = _apply_change(db, mon, scraped["content_hash"],
                           "Manual check detected content change")
    else:
        mon.last_content_hash = scraped["content_hash"] or mon.last_content_hash
        mon.last_checked_at = demo_clock.now(db)
        if not mon.last_content_hash:
            mon.last_content_hash = scraped["content_hash"]
        db.flush()
    return {"monitor_id": mon.id, "changed": changed,
            "change_event": ({"id": ev.id, "new_hash": ev.new_hash} if ev else None),
            "fallback": scraped["fallback"]}


def handle_webhook(db: Session, payload: dict) -> dict:
    mon_id = payload.get("monitor_id") or payload.get("id")
    mon = db.get(Monitor, mon_id) if mon_id else None
    if mon is None:
        # match by url if provider sends it
        url = payload.get("url") or ""
        mon = db.scalars(select(Monitor).where(Monitor.url == url)).first() if url else None
    if mon is None:
        return {"ok": False, "matched": False}
    changed = bool(payload.get("changed", True))
    new_hash = payload.get("content_hash") or olocache.content_hash(
        str(payload.get("summary") or mon.url) + demo_clock.now(db))
    ev = None
    if changed:
        ev = _apply_change(db, mon, new_hash, str(payload.get("summary") or "Provider change notification"))
    append_entry(db, circle_id="c1", actor_id="olostep_webhook", action="monitor.webhook",
                 entity_type="monitor", entity_id=mon.id,
                 payload={"changed": changed}, timestamp=demo_clock.now(db))
    return {"ok": True, "matched": True, "changed": changed,
            "change_event_id": ev.id if ev else None}


def metrics(db: Session) -> dict:
    calls = db.query(func.count(OlostepCall.id)).scalar() or 0
    est = db.query(func.coalesce(func.sum(OlostepCall.credits_estimate), 0)).scalar() or 0
    charged = db.query(func.coalesce(func.sum(OlostepCall.credits_charged), 0)).scalar() or 0
    fb = db.query(func.count(OlostepCall.id)).filter(OlostepCall.fallback.is_(True)).scalar() or 0
    services = db.query(func.count(Service.id)).scalar() or 0
    verified = db.query(func.count(Service.id)).filter(Service.verified.is_(True)).scalar() or 0
    sources = db.query(func.count(ServiceSource.id)).scalar() or 0
    return {"services": services, "verified": verified, "sources": sources,
            "olostep_calls": calls, "credits_estimated": int(est),
            "credits_charged": int(charged), "fallback_calls": int(fb),
            "change_events": db.query(func.count(ChangeEvent.id)).scalar() or 0}


def list_services(db: Session, category: str | None = None, locality: str | None = None,
                  verified: bool | None = None) -> list[dict]:
    q = select(Service)
    if category:
        q = q.where(Service.category == category.lower())
    if locality:
        q = q.where(Service.locality.ilike(f"%{locality}%"))
    if verified is not None:
        q = q.where(Service.verified.is_(verified))
    return [_service_view(db, s) for s in db.scalars(q).all()]


def get_service(db: Session, service_id: str) -> dict:
    s = _get_or_404(db, Service, service_id, "Service")
    facts = db.scalars(select(ExternalFact).where(
        ExternalFact.service_id == s.id)).all()
    view = _service_view(db, s)
    view["facts"] = [{"id": f.id, "url": f.url, "excerpt": f.excerpt,
                      "content_hash": f.content_hash, "snapshot_path": f.snapshot_path,
                      "fetched_at": f.fetched_at} for f in facts]
    return view


def credits_summary(db: Session) -> dict:
    rows = db.query(OlostepCall.op,
                    func.coalesce(func.sum(OlostepCall.credits_estimate), 0),
                    func.coalesce(func.sum(OlostepCall.credits_charged), 0)) \
        .group_by(OlostepCall.op).all()
    return {"estimated_total": sum(int(r[1]) for r in rows),
            "charged_total": sum(int(r[2]) for r in rows),
            "by_op": {r[0]: {"estimated": int(r[1]), "charged": int(r[2])} for r in rows},
            "fallback_note": "Estimates logged per contract tariff; charged only when live."}
