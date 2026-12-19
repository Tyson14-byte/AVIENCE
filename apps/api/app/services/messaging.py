"""Messaging + redaction. Payloads are consent-filtered at BUILD time, so what
is stored/sent can never contain fields the recipient lacks scope for.
Quiet hours defer delivery (delivered_at null) except urgent kinds."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ..db.models import Commitment, Member, Message, new_id
from ..events import emit
from ..timeutil import is_quiet
from . import consent as consent_svc
from . import demo_clock

KIND_URGENT = {"escalation"}  # always delivered, quiet hours or not


def build_payload(db: Session, recipient: Member, commitment: Commitment) -> dict:
    """Only fields permitted by consent. Schedule → time window/state;
    health → notes (only with health scope)."""
    full = {
        "id": commitment.id, "title": commitment.title, "category": commitment.category,
        "state": commitment.state, "owner_id": commitment.owner_id,
        "backup_id": commitment.backup_id, "urgent": commitment.urgent,
        "circle_id": commitment.circle_id,
        "due_at": commitment.due_at, "window_end_at": commitment.window_end_at,
        "schedule_label": commitment.schedule_label,
        "health_notes": commitment.health_notes,
        "category_detail": commitment.health_notes,
    }
    return consent_svc.filter_fields(db, recipient, full)


def send(db: Session, recipient: Member, commitment: Commitment, kind: str,
         text: str = "") -> Message:
    at = demo_clock.now(db)
    payload = build_payload(db, recipient, commitment)
    if text:
        payload["text"] = text
    urgent = commitment.urgent or kind in KIND_URGENT
    msg = Message(
        id=new_id("msg"), circle_id=commitment.circle_id, recipient_id=recipient.id,
        commitment_id=commitment.id, kind=kind, payload=payload,
        created_at=at, delivered_at=None if (is_quiet(at) and not urgent) else at)
    db.add(msg)
    db.flush()
    if msg.delivered_at:
        emit(commitment.circle_id, "message.received",
             {"message_id": msg.id, "recipient_id": recipient.id, "kind": kind,
              "commitment_id": commitment.id}, at=at)
    return msg


def flush_deferred(db: Session) -> int:
    """Deliver quiet-deferred messages once the clock leaves quiet hours."""
    at = demo_clock.now(db)
    if is_quiet(at):
        return 0
    from sqlalchemy import select

    pending = db.scalars(select(Message).where(Message.delivered_at.is_(None))).all()
    for m in pending:
        m.delivered_at = at
        emit(m.circle_id, "message.received",
             {"message_id": m.id, "recipient_id": m.recipient_id, "kind": m.kind,
              "commitment_id": m.commitment_id}, at=at)
    db.flush()
    return len(pending)


TEMPLATES = {
    "reminder": "Reminder: {title} is due soon.",
    "follow_up": "Follow-up: {title} has not been confirmed yet.",
    "ask_backup": "Can you cover: {title}?",
    "escalation": "Escalation: {title} needs a human coordinator.",
}
