"""AVIENCE / Saath API — FastAPI app implementing docs/api-contract.md (FROZEN v1).

Run from apps/api/:  uvicorn app.main:app --host 127.0.0.1 --port 8000
The bundled frontend (frontend/loop) is served at / when present, so a
single process is a complete deploy. Care-shop endpoints are mounted at /api/shop/*.
"""
from __future__ import annotations

import asyncio
import hashlib
import hmac
import json
import logging
import re
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Body, Depends, FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import seed as seed_mod
from .audit import append_entry, verify_chain
from .config import get_settings
from .db.engine import SessionLocal, engine
from .db.models import (AuditEntry, Base, Circle, Commitment, CommitmentEvent,
                        Concern, Consent, ContactMessage, HealthLog, Member,
                        Message, Monitor, OlostepCall, Partner, PartnerClick,
                        ServiceRequest)
from .errors import (ApiError, forbidden, forbidden_scope, invalid_transition,
                     not_found, validation)
from .events import hub
from .routes import shop
from .services import assistant as assistant_svc
from .services import care_graph, commitment as commitment_svc
from .services import concerns as concerns_svc
from .services import consent as consent_svc
from .services import demo_clock

log = logging.getLogger("avience.api")
settings = get_settings()

# --------------------------------------------------------------------------
# lifespan: seed-if-empty + background scheduler
# --------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_mod.ensure_seeded()
    Base.metadata.create_all(bind=engine)
    scheduler = None
    if settings.scheduler_enabled:
        from .jobs.scheduler import start_scheduler

        scheduler = start_scheduler(SessionLocal)
    app.state.scheduler = scheduler
    try:
        yield
    finally:
        if scheduler is not None:
            try:
                scheduler.shutdown(wait=False)
            except Exception:  # pragma: no cover
                pass


app = FastAPI(title="AVIENCE — Loop API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=bool(settings.cors_origins),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Member-Id", "X-Webhook-Token", "X-Demo-Token", "Authorization"],
)

# --------------------------------------------------------------------------
# error shapes: every error is {error:{code,message,status}}
# --------------------------------------------------------------------------


@app.exception_handler(ApiError)
async def _api_error_handler(_req: Request, exc: ApiError):
    return JSONResponse(status_code=exc.status, content=exc.body())


@app.exception_handler(RequestValidationError)
async def _validation_handler(_req: Request, exc: RequestValidationError):
    err = ApiError("VALIDATION", str(exc.errors()[0].get("msg", "Invalid request")) if exc.errors() else "Invalid request", 422)
    return JSONResponse(status_code=422, content=err.body())


@app.exception_handler(StarletteHTTPException)
async def _http_handler(req: Request, exc: StarletteHTTPException):
    if req.url.path.startswith("/api"):
        code = "NOT_FOUND" if exc.status_code == 404 else "INTERNAL" if exc.status_code >= 500 else "VALIDATION"
        err = ApiError(code, str(exc.detail), exc.status_code)
        return JSONResponse(status_code=exc.status_code, content=err.body())
    return JSONResponse(status_code=exc.status_code, content={"detail": str(exc.detail)})


@app.exception_handler(Exception)
async def _unhandled_handler(_req: Request, exc: Exception):
    log.exception("unhandled error", exc_info=exc)
    err = ApiError("INTERNAL", "Internal server error", 500)
    return JSONResponse(status_code=500, content=err.body())


# --------------------------------------------------------------------------
# sessions / auth
# --------------------------------------------------------------------------


def _sign(member_id: str) -> str:
    sig = hmac.new(settings.session_secret.encode(), member_id.encode(), hashlib.sha256).hexdigest()
    return f"{member_id}.{sig}"


def _verify_cookie(value: str | None) -> str | None:
    if not value or "." not in value:
        return None
    member_id, _, sig = value.rpartition(".")
    expected = hmac.new(settings.session_secret.encode(), member_id.encode(), hashlib.sha256).hexdigest()
    return member_id if hmac.compare_digest(sig, expected) else None


def get_session():
    """Session that commits on success, rolls back on any error."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def _resolve_member(db: Session, header_id: str | None, cookie_id: str | None) -> Member | None:
    # Unsigned X-Member-Id header is only accepted in explicit DEMO_MODE.
    # Outside demo mode, only the HMAC-signed HttpOnly cookie is trusted.
    member_id = (header_id or cookie_id) if settings.demo_mode else cookie_id
    if not member_id:
        return None
    member = db.get(Member, member_id)
    if member is None:
        raise ApiError("UNAUTHENTICATED", "Unknown member", 401)
    return member


def require_actor(request: Request, db: Session = Depends(get_session)) -> Member:
    actor = _resolve_member(
        db,
        request.headers.get("x-member-id"),
        _verify_cookie(request.cookies.get("saath_actor")),
    )
    if actor is None:
        raise ApiError("UNAUTHENTICATED", "Authentication required", 401)
    return actor


def optional_actor(request: Request, db: Session = Depends(get_session)) -> Member | None:
    return _resolve_member(
        db,
        request.headers.get("x-member-id"),
        _verify_cookie(request.cookies.get("saath_actor")),
    )


def _parse_bool(v: str | None) -> bool | None:
    if v is None:
        return None
    low = v.strip().lower()
    if low in ("true", "1", "yes"):
        return True
    if low in ("false", "0", "no"):
        return False
    return None


def _require_demo(request: Request | None = None) -> None:
    if not settings.demo_mode:
        raise forbidden("Demo endpoints are disabled outside demo mode")
    if settings.demo_admin_token:
        presented = request.headers.get("x-demo-token", "") if request else ""
        if not presented or not hmac.compare_digest(presented, settings.demo_admin_token):
            raise forbidden("Valid X-Demo-Token is required for demo admin endpoints")


# --------------------------------------------------------------------------
# views
# --------------------------------------------------------------------------


def member_view(m: Member) -> dict:
    return {"id": m.id, "circle_id": m.circle_id, "name": m.name,
            "role": m.role, "phone_masked": m.phone_masked}


def circle_view(c: Circle) -> dict:
    return {"id": c.id, "name": c.name, "locality": c.locality}


def consent_view(c: Consent) -> dict:
    return {"id": c.id, "circle_id": c.circle_id, "grantor_id": c.grantor_id,
            "grantee_id": c.grantee_id, "scope": c.scope, "status": c.status,
            "granted_at": c.granted_at, "expires_at": c.expires_at,
            "revoked_at": c.revoked_at}


def message_view(m: Message) -> dict:
    return {"id": m.id, "circle_id": m.circle_id, "recipient_id": m.recipient_id,
            "commitment_id": m.commitment_id, "kind": m.kind, "payload": m.payload,
            "created_at": m.created_at, "delivered_at": m.delivered_at}


def event_view(e: CommitmentEvent) -> dict:
    return {"id": e.id, "commitment_id": e.commitment_id, "actor_id": e.actor_id,
            "action": e.action, "from_state": e.from_state, "to_state": e.to_state,
            "created_at": e.created_at, "payload": e.payload}


def partner_view(p: Partner) -> dict:
    return {"id": p.id, "name": p.name, "category": p.category, "verified": p.verified,
            "sponsored": p.sponsored, "disclosure": p.disclosure}


def request_view(r: ServiceRequest) -> dict:
    return {"id": r.id, "circle_id": r.circle_id, "service_id": r.service_id,
            "commitment_id": r.commitment_id, "requested_by": r.requested_by,
            "approved_by": r.approved_by, "status": r.status,
            "note": r.note, "created_at": r.created_at}


def audit_view(e: AuditEntry) -> dict:
    return {"seq": e.seq, "circle_id": e.circle_id, "prev_hash": e.prev_hash,
            "entry_hash": e.entry_hash, "signature": e.signature,
            "actor_id": e.actor_id, "action": e.action,
            "entity_type": e.entity_type, "entity_id": e.entity_id,
            "payload_hash": e.payload_hash, "timestamp": e.timestamp}


def call_view(c: OlostepCall) -> dict:
    return {"id": c.id, "op": c.op, "credits_estimate": c.credits_estimate,
            "credits_charged": c.credits_charged,
            "provider_credits_reported": c.provider_credits_reported,
            "fallback": c.fallback, "created_at": c.created_at}


def monitor_view(m: Monitor) -> dict:
    return {"id": m.id, "service_id": m.service_id, "url": m.url, "status": m.status,
            "provider_monitor_id": m.provider_monitor_id,
            "last_checked_at": m.last_checked_at}


def _member_or_404(db: Session, member_id: str) -> Member:
    m = db.get(Member, member_id)
    if m is None:
        raise not_found("Member")
    return m


# --------------------------------------------------------------------------
# health & demo clock (public; mutating demo routes gated on DEMO_MODE)
# --------------------------------------------------------------------------


@app.get("/api/health")
def health(db: Session = Depends(get_session)):
    try:
        clock = demo_clock.now(db)
    except Exception:
        clock = demo_clock.SEED_NOW
    olostep_live = False
    try:
        from .integrations.olostep.client import Client

        olostep_live = bool(Client().live)
    except Exception:
        pass
    return {
        "status": "ok",
        "ok": True,
        "service": "avience-loop-api",
        "clock": clock,
        "demo_mode": settings.demo_mode,
        "olostep_live": olostep_live,
        "shop": True,
    }


@app.get("/api")
def api_root():
    return {"status": "ok", "service": "avience-api", "docs": "/docs"}


@app.get("/api/demo/state")
def demo_state(db: Session = Depends(get_session)):
    st = demo_clock.get_state(db)
    return {"simulated_now": st.simulated_now, "circle_id": st.circle_id, "version": st.version}


@app.post("/api/demo/advance")
def demo_advance(payload: dict | None = Body(default=None), request: Request = None, db: Session = Depends(get_session)):
    _require_demo(request)
    payload = payload or {}
    minutes = payload.get("minutes")
    if minutes is None or isinstance(minutes, bool) or not isinstance(minutes, (int, float)):
        raise validation("minutes (number) is required")
    st = demo_clock.advance(db, int(minutes))
    jobs_run = demo_clock.run_due_jobs(db)
    return {"simulated_now": st.simulated_now, "circle_id": st.circle_id,
            "version": st.version, "jobs_run": jobs_run}


@app.post("/api/demo/reset")
def demo_reset(request: Request = None, db: Session = Depends(get_session)):
    _require_demo(request)
    db.close()  # release the connection before drop/recreate
    counts = seed_mod.reseed()
    return {"reset": True, "simulated_now": demo_clock.SEED_NOW, "counts": counts}


@app.post("/api/demo/tamper-audit")
def demo_tamper(payload: dict | None = Body(default=None), request: Request = None, db: Session = Depends(get_session)):
    _require_demo(request)
    payload = payload or {}
    seq = payload.get("seq")
    if seq is None or isinstance(seq, bool):
        raise validation("seq (integer) is required")
    try:
        seq_int = int(seq)
    except (TypeError, ValueError):
        raise validation("seq must be an integer")
    entry = db.get(AuditEntry, seq_int)
    if entry is None:
        raise not_found("AuditEntry")
    entry.payload_hash = "0" * 64 if entry.payload_hash != "0" * 64 else "f" * 64
    db.flush()
    result = verify_chain(db)
    return {"tampered": True, "seq": entry.seq, **result}


# --------------------------------------------------------------------------
# session / members / circles
# --------------------------------------------------------------------------


@app.post("/api/session/switch")
def session_switch(payload: dict | None = Body(default=None), request: Request = None, db: Session = Depends(get_session)):
    _require_demo(request)
    payload = payload or {}
    member_id = payload.get("member_id")
    if not isinstance(member_id, str) or not member_id.strip():
        raise validation("member_id is required")
    member = db.get(Member, member_id.strip())
    if member is None:
        raise ApiError("UNAUTHENTICATED", "Unknown member", 401)
    resp = JSONResponse(content={"member": member_view(member)})
    resp.set_cookie("saath_actor", _sign(member.id), httponly=True, samesite="lax",
                    path="/", max_age=7 * 24 * 3600,
                    secure=request.url.scheme == "https" if request else False)
    return resp


@app.get("/api/session/me")
def session_me(actor: Member = Depends(require_actor)):
    return member_view(actor)


@app.get("/api/members")
def list_members(circle_id: str | None = None, actor: Member = Depends(require_actor),
                 db: Session = Depends(get_session)):
    cid = circle_id or actor.circle_id
    rows = db.scalars(select(Member).where(Member.circle_id == cid)).all()
    return {"members": [member_view(m) for m in rows]}


@app.get("/api/members/{member_id}")
def get_member(member_id: str, db: Session = Depends(get_session),
               actor: Member = Depends(require_actor)):
    return member_view(_member_or_404(db, member_id))


@app.get("/api/circles/{circle_id}")
def get_circle(circle_id: str, db: Session = Depends(get_session),
               actor: Member = Depends(require_actor)):
    c = db.get(Circle, circle_id)
    if c is None:
        raise not_found("Circle")
    return circle_view(c)


# --------------------------------------------------------------------------
# commitments
# --------------------------------------------------------------------------


@app.post("/api/commitments")
def create_commitment(payload: dict | None = Body(default=None),
                      actor: Member = Depends(require_actor),
                      db: Session = Depends(get_session)):
    payload = payload or {}
    for field in ("title", "owner_id", "due_at", "window_end_at"):
        if not payload.get(field) or not isinstance(payload.get(field), str):
            raise validation(f"{field} is required")
    _member_or_404(db, payload["owner_id"])
    if payload.get("backup_id"):
        if not isinstance(payload["backup_id"], str):
            raise validation("backup_id must be a string")
        _member_or_404(db, payload["backup_id"])
    circle_id = payload.get("circle_id") or actor.circle_id
    if not isinstance(circle_id, str) or db.get(Circle, circle_id) is None:
        raise not_found("Circle")
    try:
        c = commitment_svc.create(
            db, circle_id=circle_id, title=str(payload["title"]),
            owner_id=payload["owner_id"], created_by=actor.id,
            due_at=payload["due_at"], window_end_at=payload["window_end_at"],
            backup_id=payload.get("backup_id"),
            category=payload.get("category") or "visit",
            urgent=bool(payload.get("urgent", False)),
            schedule_label=payload.get("schedule_label") or "",
            health_notes=payload.get("health_notes") or "")
    except (ValueError, TypeError):
        raise validation("due_at and window_end_at must be valid ISO-8601 timestamps")
    return commitment_svc.view(db, actor, c)


@app.get("/api/commitments")
def list_commitments(circle_id: str | None = None, state: str | None = None,
                     actor: Member = Depends(require_actor),
                     db: Session = Depends(get_session)):
    rows = commitment_svc.list_commitments(db, circle_id=circle_id, state=state)
    return {"commitments": [commitment_svc.view(db, actor, c) for c in rows]}


@app.get("/api/commitments/{commitment_id}")
def get_commitment(commitment_id: str, view: str | None = None,
                   actor: Member = Depends(require_actor),
                   db: Session = Depends(get_session)):
    c = commitment_svc.get_or_404(db, commitment_id)
    return commitment_svc.view(db, actor, c, include_care=(view == "care"))


def _transition(commitment_id: str, action: str, payload: dict | None,
                actor: Member, db: Session) -> dict:
    payload = payload or {}
    c = commitment_svc.transition(db, commitment_id, action, actor, payload)
    return commitment_svc.view(db, actor, c)


@app.post("/api/commitments/{commitment_id}/transition")
def commitment_transition(commitment_id: str, payload: dict | None = Body(default=None),
                          actor: Member = Depends(require_actor),
                          db: Session = Depends(get_session)):
    payload = payload or {}
    action = payload.get("action")
    if not action:
        raise validation("action is required")
    return _transition(commitment_id, action, payload, actor, db)


@app.post("/api/commitments/{commitment_id}/accept")
def commitment_accept(commitment_id: str, payload: dict | None = Body(default=None),
                      actor: Member = Depends(require_actor),
                      db: Session = Depends(get_session)):
    return _transition(commitment_id, "accept", payload, actor, db)


@app.post("/api/commitments/{commitment_id}/decline")
def commitment_decline(commitment_id: str, payload: dict | None = Body(default=None),
                       actor: Member = Depends(require_actor),
                       db: Session = Depends(get_session)):
    return _transition(commitment_id, "decline", payload, actor, db)


@app.post("/api/commitments/{commitment_id}/check-in")
def commitment_check_in(commitment_id: str, payload: dict | None = Body(default=None),
                        actor: Member = Depends(require_actor),
                        db: Session = Depends(get_session)):
    return _transition(commitment_id, "check_in", payload, actor, db)


@app.get("/api/commitments/{commitment_id}/events")
def commitment_events(commitment_id: str, actor: Member = Depends(require_actor),
                      db: Session = Depends(get_session)):
    commitment_svc.get_or_404(db, commitment_id)
    rows = db.scalars(select(CommitmentEvent).where(
        CommitmentEvent.commitment_id == commitment_id)).all()
    return {"events": [event_view(e) for e in rows]}


# --------------------------------------------------------------------------
# consents & visibility
# --------------------------------------------------------------------------


@app.post("/api/consents")
def create_consent(payload: dict | None = Body(default=None),
                   actor: Member = Depends(require_actor),
                   db: Session = Depends(get_session)):
    payload = payload or {}
    if not payload.get("grantee_id"):
        raise validation("grantee_id is required")
    if not payload.get("scope"):
        raise validation("scope is required")
    row = consent_svc.grant(db, actor, payload["grantee_id"], payload["scope"],
                            expires_at=payload.get("expires_at"))
    return consent_view(row)


@app.post("/api/consents/{consent_id}/revoke")
def revoke_consent(consent_id: str, payload: dict | None = Body(default=None),
                   actor: Member = Depends(require_actor),
                   db: Session = Depends(get_session)):
    return consent_view(consent_svc.revoke(db, actor, consent_id))


@app.get("/api/consents")
def list_consents(member_id: str | None = None, actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    if member_id:
        rows = db.scalars(select(Consent).where(Consent.grantee_id == member_id)).all()
    else:
        rows = db.scalars(select(Consent).where(
            (Consent.grantor_id == actor.id) | (Consent.grantee_id == actor.id))).all()
    return {"consents": [consent_view(c) for c in rows]}


@app.get("/api/visibility")
def visibility(member_id: str | None = None, actor: Member = Depends(require_actor),
               db: Session = Depends(get_session)):
    target = _member_or_404(db, member_id) if member_id else actor
    return consent_svc.visibility(db, target)


# --------------------------------------------------------------------------
# messages
# --------------------------------------------------------------------------


@app.get("/api/messages")
def list_messages(member_id: str | None = None, actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    target_id = member_id or actor.id
    _member_or_404(db, target_id)
    rows = db.scalars(select(Message).where(Message.recipient_id == target_id)).all()
    return {"messages": [message_view(m) for m in rows]}


# --------------------------------------------------------------------------
# health tracker (medicine + exercise routine; health-scope gated)
# --------------------------------------------------------------------------


def health_log_view(e: HealthLog) -> dict:
    return {"id": e.id, "kind": e.kind, "title": e.title, "detail": e.detail,
            "scheduled_at": e.scheduled_at, "status": e.status,
            "confirmed_by": e.confirmed_by, "confirmed_at": e.confirmed_at}


def _tracker_actor_ok(db: Session, actor: Member, elder_id: str) -> None:
    if actor.id != elder_id and not consent_svc.check(db, actor, "health"):
        raise forbidden_scope("Member lacks health scope for the health tracker")


@app.get("/api/health-tracker")
def get_health_tracker(member_id: str | None = None,
                       actor: Member = Depends(require_actor),
                       db: Session = Depends(get_session)):
    target_id = member_id or actor.id
    _member_or_404(db, target_id)
    _tracker_actor_ok(db, actor, target_id)
    rows = db.scalars(select(HealthLog)
                      .where(HealthLog.elder_id == target_id)
                      .order_by(HealthLog.scheduled_at)).all()
    taken = [e for e in rows if e.status == "taken"]
    return {
        "member_id": target_id,
        "entries": [health_log_view(e) for e in rows],
        "summary": {
            "medicine_total": sum(1 for e in rows if e.kind == "medicine"),
            "medicine_taken": sum(1 for e in taken if e.kind == "medicine"),
            "exercise_total": sum(1 for e in rows if e.kind == "exercise"),
            "exercise_taken": sum(1 for e in taken if e.kind == "exercise"),
        },
    }


@app.post("/api/health-tracker/{entry_id}/check-in")
def check_in_health(entry_id: str, payload: dict | None = Body(default=None),
                    actor: Member = Depends(require_actor),
                    db: Session = Depends(get_session)):
    from .events import emit

    entry = db.get(HealthLog, entry_id)
    if entry is None:
        raise not_found("Health entry")
    _tracker_actor_ok(db, actor, entry.elder_id)
    if entry.status == "taken":
        raise invalid_transition("Entry is already marked taken")
    entry.status = "taken"
    entry.confirmed_by = actor.id
    entry.confirmed_at = demo_clock.now(db)
    db.flush()
    append_entry(db, circle_id=entry.circle_id, actor_id=actor.id,
                 action="health.checked_in", entity_type="health_log",
                 entity_id=entry.id, payload={"kind": entry.kind},
                 timestamp=entry.confirmed_at)
    emit(entry.circle_id, "health.checked_in",
         {"entry_id": entry.id, "kind": entry.kind, "confirmed_by": actor.id},
         at=entry.confirmed_at)
    return health_log_view(entry)


@app.get("/api/care-details")
def care_details(actor: Member = Depends(require_actor),
                 db: Session = Depends(get_session)):
    """Current care for the elder: medicines, prescription, current doctor
    and nearest hospital. Health data: elder or health-scope member only.
    Doctor/hospital come from the care-graph services (Olostep-verified
    when a key is configured, labelled demo snapshots otherwise)."""
    from sqlalchemy import select as _select

    elder = db.scalars(_select(Member).where(Member.role == "elder")).first()
    if elder is not None and actor.id != elder.id \
            and not consent_svc.check(db, actor, "health"):
        raise forbidden_scope("Member lacks health scope for care details")

    def _svc(sid):
        try:
            return care_graph.get_service(db, sid)
        except ApiError:
            return None

    return {
        "medicines": [
            {"name": "Amlodipine 5 mg", "schedule": "08:00", "note": "with breakfast"},
            {"name": "Lunch medicine", "schedule": "13:00", "note": "after lunch"},
        ],
        "prescription": {
            "prescriber": "Dr. Nair, GP",
            "date": "12 Nov 2026",
            "summary": "Prescribed by Dr. Nair, GP · Last prescription 12 Nov 2026",
        },
        "doctor": _svc("svc_practo_kothrud"),
        "hospital": _svc("svc_manipal_kothrud"),
    }


# --------------------------------------------------------------------------
# voice/text AI assistant (speaks with the older adult, alerts people)
# --------------------------------------------------------------------------

_agent_hits: dict[str, list[float]] = {}


@app.post("/api/agent/chat")
def agent_chat(payload: dict | None = Body(default=None),
               actor: Member = Depends(require_actor),
               db: Session = Depends(get_session)):
    import time as _time

    payload = payload or {}
    message = str(payload.get("message") or "").strip()
    if not message:
        raise validation("message is required")
    now = _time.monotonic()
    hits = [x for x in _agent_hits.get(actor.id, []) if now - x < 60]
    if len(hits) >= 20:
        raise ApiError("RATE_LIMITED", "Too many agent messages", 429)
    hits.append(now)
    _agent_hits[actor.id] = hits
    lang = payload.get("lang") if payload.get("lang") in ("en", "hi", "mr") else "en"
    return assistant_svc.respond(db, actor, message, lang)


# --------------------------------------------------------------------------
# concerns
# --------------------------------------------------------------------------


@app.post("/api/concerns")
def create_concern(payload: dict | None = Body(default=None),
                   actor: Member = Depends(require_actor),
                   db: Session = Depends(get_session)):
    payload = payload or {}
    if not payload.get("description"):
        raise validation("description is required")
    c = concerns_svc.create(db, actor, str(payload["description"]))
    return concerns_svc.public_view(c)


@app.get("/api/concerns")
def list_concerns(status: str | None = None, actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    if actor.role not in ("coordinator", "elder"):
        raise forbidden("Only a coordinator or the elder may list concerns")
    q = select(Concern)
    if status:
        q = q.where(Concern.status == status)
    rows = db.scalars(q).all()
    return {"concerns": [concerns_svc.public_view(c) for c in rows]}


@app.post("/api/concerns/{concern_id}/acknowledge")
def acknowledge_concern(concern_id: str, payload: dict | None = Body(default=None),
                        actor: Member = Depends(require_actor),
                        db: Session = Depends(get_session)):
    return concerns_svc.public_view(concerns_svc.acknowledge(db, actor, concern_id))


@app.post("/api/concerns/{concern_id}/close")
def close_concern(concern_id: str, payload: dict | None = Body(default=None),
                  actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    return concerns_svc.public_view(concerns_svc.close(db, actor, concern_id))


# --------------------------------------------------------------------------
# care graph & Olostep
# --------------------------------------------------------------------------


@app.post("/api/care-graph/discover")
def discover(payload: dict | None = Body(default=None),
             actor: Member = Depends(require_actor),
             db: Session = Depends(get_session)):
    payload = payload or {}
    if not payload.get("category"):
        raise validation("category is required")
    return care_graph.discover(db, str(payload["category"]),
                               str(payload.get("locality") or "Kothrud, Pune"))


@app.get("/api/care-graph/services")
def list_services(category: str | None = None, locality: str | None = None,
                  verified: str | None = None,
                  actor: Member | None = Depends(optional_actor),
                  db: Session = Depends(get_session)):
    return {"services": care_graph.list_services(db, category=category,
                                                 locality=locality,
                                                 verified=_parse_bool(verified))}


@app.get("/api/care-graph/metrics")
def care_metrics(actor: Member | None = Depends(optional_actor),
                 db: Session = Depends(get_session)):
    return care_graph.metrics(db)


@app.get("/api/services/{service_id}")
def get_service(service_id: str, actor: Member | None = Depends(optional_actor),
                db: Session = Depends(get_session)):
    return care_graph.get_service(db, service_id)


@app.post("/api/olostep/scrape")
def olostep_scrape(payload: dict | None = Body(default=None),
                   actor: Member = Depends(require_actor),
                   db: Session = Depends(get_session)):
    payload = payload or {}
    if not payload.get("url"):
        raise validation("url is required")
    return care_graph.scrape_url(db, str(payload["url"]))


@app.post("/api/olostep/batch")
def olostep_batch(payload: dict | None = Body(default=None),
                  actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    payload = payload or {}
    urls = payload.get("urls")
    if not isinstance(urls, list) or not urls:
        raise validation("urls (non-empty list) is required")
    return care_graph.batch(db, [str(u) for u in urls])


@app.get("/api/olostep/calls")
def olostep_calls(actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    rows = db.scalars(select(OlostepCall)).all()
    return {"calls": [call_view(c) for c in rows]}


@app.get("/api/olostep/credits")
def olostep_credits(actor: Member = Depends(require_actor),
                    db: Session = Depends(get_session)):
    return care_graph.credits_summary(db)


@app.post("/api/monitors")
def create_monitor(payload: dict | None = Body(default=None),
                   actor: Member = Depends(require_actor),
                   db: Session = Depends(get_session)):
    payload = payload or {}
    if not payload.get("service_id") and not payload.get("url"):
        raise validation("service_id or url is required")
    mon = care_graph.create_monitor(db, service_id=payload.get("service_id"),
                                    url=payload.get("url"), actor_id=actor.id)
    return monitor_view(mon)


@app.get("/api/monitors")
def list_monitors(actor: Member | None = Depends(optional_actor),
                  db: Session = Depends(get_session)):
    rows = db.scalars(select(Monitor)).all()
    return {"monitors": [monitor_view(m) for m in rows]}


@app.post("/api/monitors/{monitor_id}/check")
def check_monitor(monitor_id: str, payload: dict | None = Body(default=None),
                  actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    return care_graph.manual_check(db, monitor_id)


@app.post("/api/webhooks/olostep")
def olostep_webhook(token: str | None = None, request: Request = None,
                    payload: dict | None = Body(default=None),
                    db: Session = Depends(get_session)):
    expected = settings.olostep_webhook_token
    if not expected:
        raise ApiError("WEBHOOK_BAD_TOKEN", "Webhook token is not configured", 401)
    presented = token or (request.headers.get("x-webhook-token") if request else None) or ""
    auth = request.headers.get("authorization", "") if request else ""
    if auth.lower().startswith("bearer "):
        presented = presented or auth[7:].strip()
    if not presented or not hmac.compare_digest(str(presented), expected):
        raise ApiError("WEBHOOK_BAD_TOKEN", "Bad webhook token", 401)
    return care_graph.handle_webhook(db, payload or {})


# --------------------------------------------------------------------------
# partners, sponsorship firewall, service requests
# --------------------------------------------------------------------------

CLICK_CONTEXTS = {"care_graph", "service_detail", "partner_directory", "directory",
                  "commitment", "search", "search_results", "service_request",
                  "detail", "listing", "partner"}
_HEALTH_KEYS = {"health_notes", "health", "diagnosis", "diagnoses", "condition",
                "conditions", "medication", "medications", "clinical_notes",
                "clinical", "medical_notes", "patient_notes", "symptoms", "phi"}


@app.get("/api/partners")
def list_partners(category: str | None = None, verified: str | None = None,
                  sponsored: str | None = None,
                  actor: Member | None = Depends(optional_actor),
                  db: Session = Depends(get_session)):
    q = select(Partner)
    if category:
        q = q.where(Partner.category == category.lower())
    v = _parse_bool(verified)
    if v is not None:
        q = q.where(Partner.verified.is_(v))
    s = _parse_bool(sponsored)
    if s is not None:
        q = q.where(Partner.sponsored.is_(s))
    return {"partners": [partner_view(p) for p in db.scalars(q).all()]}


@app.get("/api/partners/{partner_id}")
def get_partner(partner_id: str, actor: Member | None = Depends(optional_actor),
                db: Session = Depends(get_session)):
    p = db.get(Partner, partner_id)
    if p is None:
        raise not_found("Partner")
    return partner_view(p)


@app.post("/api/partners/{partner_id}/click")
def partner_click(partner_id: str, payload: dict | None = Body(default=None),
                  actor: Member = Depends(require_actor),
                  db: Session = Depends(get_session)):
    from .integrations.olostep import pii_guard

    payload = payload or {}
    p = db.get(Partner, partner_id)
    if p is None:
        raise not_found("Partner")
    if _HEALTH_KEYS & {str(k).lower() for k in payload.keys()}:
        raise ApiError("PII_REJECTED", "Partner clicks must not carry health data", 422)
    context = payload.get("context")
    if not context:
        raise validation("context is required")
    if str(context) not in CLICK_CONTEXTS:
        raise validation(f"Unknown click context {context}")
    commitment_id = payload.get("commitment_id")
    pii_guard.assert_no_pii(f"{context} {commitment_id or ''}")
    db.add(PartnerClick(partner_id=p.id, context=str(context),
                        commitment_id=commitment_id,
                        created_at=demo_clock.now(db)))
    db.flush()
    append_entry(db, circle_id=actor.circle_id, actor_id=actor.id,
                 action="partner.clicked", entity_type="partner", entity_id=p.id,
                 payload={"context": str(context),
                          "commitment_id": commitment_id or ""},
                 timestamp=demo_clock.now(db))
    return {"logged": True}


@app.post("/api/service-requests")
def create_service_request(payload: dict | None = Body(default=None),
                           actor: Member = Depends(require_actor),
                           db: Session = Depends(get_session)):
    from .db.models import new_id

    payload = payload or {}
    if not payload.get("service_id"):
        raise validation("service_id is required")
    from .db.models import Service

    if db.get(Service, payload["service_id"]) is None:
        raise not_found("Service")
    if payload.get("commitment_id") and db.get(Commitment, payload["commitment_id"]) is None:
        raise not_found("Commitment")
    row = ServiceRequest(id=new_id("req"), circle_id=actor.circle_id,
                         service_id=payload["service_id"],
                         commitment_id=payload.get("commitment_id"),
                         requested_by=actor.id,
                         note=str(payload.get("note") or ""),
                         status="pending", created_at=demo_clock.now(db))
    db.add(row)
    db.flush()
    return request_view(row)


@app.post("/api/service-requests/{request_id}/approve")
def approve_service_request(request_id: str, payload: dict | None = Body(default=None),
                            actor: Member = Depends(require_actor),
                            db: Session = Depends(get_session)):
    from .db.models import Service

    if actor.role not in ("coordinator", "elder"):
        raise forbidden("Only a coordinator or the elder may approve service requests")
    row = db.get(ServiceRequest, request_id)
    if row is None:
        raise not_found("ServiceRequest")
    if row.status != "pending":
        raise invalid_transition(f"Service request is already {row.status}")
    svc = db.get(Service, row.service_id)
    disclosure = ""
    if svc is not None:
        sponsor = db.scalars(select(Partner).where(
            Partner.category == svc.category, Partner.sponsored.is_(True))).first()
        disclosure = sponsor.disclosure if sponsor else ""
    row.approved_by = actor.id
    row.status = "approved"
    db.flush()
    append_entry(db, circle_id=row.circle_id, actor_id=actor.id,
                 action="service_request.approved", entity_type="service_request",
                 entity_id=row.id,
                 payload={"service_id": row.service_id,
                          "verification_source": svc.verification_source if svc else "",
                          "disclosure": disclosure},
                 timestamp=demo_clock.now(db))
    return request_view(row)


@app.get("/api/service-requests")
def list_service_requests(actor: Member = Depends(require_actor),
                          db: Session = Depends(get_session)):
    rows = db.scalars(select(ServiceRequest)).all()
    return {"requests": [request_view(r) for r in rows]}


# --------------------------------------------------------------------------
# audit
# --------------------------------------------------------------------------


@app.get("/api/audit")
def list_audit(limit: int = 100, actor: Member = Depends(require_actor),
               db: Session = Depends(get_session)):
    lim = max(1, min(limit, 1000))
    rows = db.scalars(select(AuditEntry).order_by(AuditEntry.seq).limit(lim)).all()
    return {"entries": [audit_view(e) for e in rows]}


@app.post("/api/audit/verify")
def verify_audit(payload: dict | None = Body(default=None),
                 actor: Member = Depends(require_actor),
                 db: Session = Depends(get_session)):
    return verify_chain(db)


@app.get("/api/audit/export")
def export_audit(actor: Member = Depends(require_actor),
                 db: Session = Depends(get_session)):
    rows = db.scalars(select(AuditEntry).order_by(AuditEntry.seq)).all()
    body = "".join(json.dumps(audit_view(e), sort_keys=True) + "\n" for e in rows)
    return Response(content=body, media_type="application/x-ndjson",
                    headers={"Content-Disposition": 'attachment; filename="audit.jsonl"'})


# --------------------------------------------------------------------------
# contact (public, rate-limited 5/min/IP)
# --------------------------------------------------------------------------

_contact_hits: dict[str, list[float]] = {}
_CONTACT_WINDOW_SEC = 60.0
_CONTACT_MAX_HITS = 5
_CONTACT_MAX_KEYS = 2048
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _client_ip(request: Request | None) -> str:
    if request is None:
        return "unknown"
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            # Rightmost hop is appended by our reverse proxy (not client-spoofable).
            parts = [p.strip() for p in forwarded.split(",") if p.strip()]
            if parts:
                return parts[-1]
    return request.client.host if request.client else "unknown"


def _prune_contact_hits(now: float) -> None:
    stale = [k for k, ts in _contact_hits.items() if not ts or now - ts[-1] >= _CONTACT_WINDOW_SEC]
    for k in stale:
        _contact_hits.pop(k, None)
    if len(_contact_hits) > _CONTACT_MAX_KEYS:
        # Evict oldest keys first to keep memory strictly bounded.
        oldest = sorted(_contact_hits.items(), key=lambda kv: kv[1][-1])
        for k, _ in oldest[: len(_contact_hits) - _CONTACT_MAX_KEYS]:
            _contact_hits.pop(k, None)


@app.post("/api/contact")
def contact(payload: dict | None = Body(default=None), request: Request = None,
            db: Session = Depends(get_session)):
    payload = payload or {}
    ip = _client_ip(request)
    now = time.monotonic()
    _prune_contact_hits(now)
    hits = [t for t in _contact_hits.get(ip, []) if now - t < _CONTACT_WINDOW_SEC]
    if len(hits) >= _CONTACT_MAX_HITS:
        raise ApiError("RATE_LIMITED", "Too many contact submissions", 429)
    hits.append(now)
    _contact_hits[ip] = hits
    for field in ("name", "email", "message"):
        if not str(payload.get(field) or "").strip():
            raise validation(f"{field} is required")
    if not _EMAIL_RE.match(str(payload["email"])):
        raise validation("email is invalid")
    from .db.models import new_id

    db.add(ContactMessage(id=new_id("ct"), name=str(payload["name"]),
                          email=str(payload["email"]), message=str(payload["message"]),
                          created_at=demo_clock.now(db)))
    db.flush()
    return {"received": True}


# --------------------------------------------------------------------------
# websocket: ids/states only, circle-scoped
# --------------------------------------------------------------------------


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    db = SessionLocal()
    try:
        cookie_id = _verify_cookie(ws.cookies.get("saath_actor"))
        if settings.demo_mode:
            header_id = ws.headers.get("x-member-id")
            member_id = ws.query_params.get("member_id") or header_id or cookie_id
        else:
            member_id = cookie_id
        member = db.get(Member, member_id) if member_id else None
    finally:
        db.close()
    if member is None:
        await ws.close(code=1008)
        return
    await ws.accept()
    queue = hub.subscribe(member.circle_id)
    try:
        while True:
            get_task = asyncio.create_task(queue.get())
            recv_task = asyncio.create_task(ws.receive())
            done, _pending = await asyncio.wait(
                {get_task, recv_task}, return_when=asyncio.FIRST_COMPLETED)
            if recv_task in done:
                get_task.cancel()
                break
            for t in _pending:
                t.cancel()
            await ws.send_json(get_task.result())
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        hub.unsubscribe(member.circle_id, queue)


# --------------------------------------------------------------------------
# routers & frontend (single-process deploy: API + bundled Loop site)
# --------------------------------------------------------------------------

app.include_router(shop.router)

_FRONTEND_DIR = Path(__file__).resolve().parents[3] / "frontend" / "loop"
if _FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(_FRONTEND_DIR), html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=settings.port)