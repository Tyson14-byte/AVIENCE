"""Concern service. Routes to humans; NEVER gives clinical advice/triage/dosing.
Advice-seeking text is stripped to a routing signal; emergency numbers always present."""
from __future__ import annotations

import hashlib
import re

from sqlalchemy.orm import Session

from ..audit import append_entry
from ..db.models import Concern, Member, new_id
from ..errors import not_found, validation
from ..events import emit
from . import demo_clock

EMERGENCY_NUMBERS = ["112", "108"]
RESPONSE_MESSAGE = ("A human coordinator will review this. "
                    "If this is an emergency, call 112 or 108 now.")

# Phrases that must be stripped — the backend never answers clinical questions.
_ADVICE_PATTERNS = [
    r"should i (?:take|skip|stop|double)",
    r"\b(dosage|dose of|mg\b|diagnos\w+|treat\w*|prescri\w+|you should take|take \d+ ?mg)\b",
    r"is (?:this|it) (?:normal|dangerous|serious|safe)",
]
_HEALTH_HINTS = ("medicine", "medication", "pain", "fall", "fell", "bleed", "fever",
                 "breath", "chest", "dizzy", "doctor", "hospital", "clinic", "tablet", "bp")


def _strip_advice(text: str) -> tuple[str, bool]:
    lowered = text.lower()
    hit = any(re.search(p, lowered) for p in _ADVICE_PATTERNS)
    if hit:
        return "[clinical question withheld — routed to a human]", True
    return text, False


def create(db: Session, raised_by: Member, description: str) -> Concern:
    if not description or not description.strip():
        raise validation("description is required")
    cleaned, stripped = _strip_advice(description.strip())
    content_hash = hashlib.sha256(description.strip().encode()).hexdigest()
    # Route: clinician only if the elder already shares health scope with a
    # clinician/coordinator path; otherwise the human coordinator.
    from . import consent as consent_svc

    elder = db.query(Member).filter(Member.role == "elder",
                                     Member.circle_id == raised_by.circle_id).first()
    health_shared = bool(elder and consent_svc.check(db, raised_by, "health",
                                                     grantor_id=elder.id))
    mentions_health = any(h in description.lower() for h in _HEALTH_HINTS)
    route = "clinician" if (health_shared and mentions_health) else "coordinator"
    c = Concern(
        id=new_id("con"), circle_id=raised_by.circle_id, raised_by=raised_by.id,
        description=cleaned, content_hash=content_hash, status="routed",
        route=route, created_at=demo_clock.now(db))
    db.add(c)
    db.flush()
    append_entry(db, circle_id=c.circle_id, actor_id=raised_by.id, action="concern.created",
                 entity_type="concern", entity_id=c.id,
                 payload={"route": route, "advice_stripped": stripped},
                 timestamp=c.created_at)
    emit(c.circle_id, "concern.routed",
         {"concern_id": c.id, "route": route, "status": "routed"}, at=c.created_at)
    return c


def acknowledge(db: Session, actor: Member, concern_id: str) -> Concern:
    c = _get(db, concern_id)
    if actor.role != "coordinator":
        from ..errors import forbidden

        raise forbidden("Only a coordinator may acknowledge concerns")
    if c.status not in ("open", "routed"):
        from ..errors import invalid_transition

        raise invalid_transition(f"Cannot acknowledge a concern in state {c.status}")
    c.status = "acknowledged"
    db.flush()
    append_entry(db, circle_id=c.circle_id, actor_id=actor.id, action="concern.acknowledged",
                 entity_type="concern", entity_id=c.id, payload={},
                 timestamp=demo_clock.now(db))
    return c


def close(db: Session, actor: Member, concern_id: str) -> Concern:
    c = _get(db, concern_id)
    if actor.role != "coordinator":
        from ..errors import forbidden

        raise forbidden("Only a coordinator may close concerns")
    if c.status == "closed":
        from ..errors import invalid_transition

        raise invalid_transition("Concern is already closed")
    c.status = "closed"
    db.flush()
    append_entry(db, circle_id=c.circle_id, actor_id=actor.id, action="concern.closed",
                 entity_type="concern", entity_id=c.id, payload={},
                 timestamp=demo_clock.now(db))
    return c


def _get(db: Session, concern_id: str) -> Concern:
    c = db.get(Concern, concern_id)
    if c is None:
        raise not_found("Concern")
    return c


def public_view(c: Concern) -> dict:
    """Never echoes raw description back with advice; status/route/safety only."""
    return {
        "id": c.id, "circle_id": c.circle_id, "raised_by": c.raised_by,
        "status": c.status, "route": c.route, "created_at": c.created_at,
        "emergency_numbers": EMERGENCY_NUMBERS, "message": RESPONSE_MESSAGE,
    }
