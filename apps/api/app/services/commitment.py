"""Commitment service — the truth machine.

Hard invariant: `completed` is reachable ONLY via check_in by the owner or
the assigned backup. No job, timeout, or agent path can complete.
Every transition writes commitment_event + audit entry, and emits WS.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..audit import append_entry
from ..db.models import Commitment, CommitmentEvent, Member, new_id
from ..errors import invalid_transition, not_found, validation
from ..events import emit
from ..timeutil import parse
from . import demo_clock

ACTIONS = ("accept", "decline", "check_in", "mark_unconfirmed", "start_follow_up",
           "assign_backup", "escalate", "resolve", "expire")

# action -> (allowed from-states, to-state or None for state-preserving)
TRANSITIONS: dict[str, tuple[set, str | None]] = {
    "accept": ({"proposed"}, "accepted"),
    "decline": ({"proposed"}, "declined"),
    "assign_backup": ({"proposed", "accepted", "unconfirmed", "follow_up"}, None),
    "check_in": ({"accepted", "unconfirmed", "follow_up", "escalated_l1", "escalated_l2"}, "completed"),
    "mark_unconfirmed": ({"accepted"}, "unconfirmed"),
    "start_follow_up": ({"unconfirmed"}, "follow_up"),
    "escalate": ({"follow_up", "unconfirmed", "accepted", "escalated_l1"}, "escalated_l1"),  # job picks L1/L2 by level payload
    "resolve": ({"escalated_l1", "escalated_l2", "unconfirmed", "follow_up"}, "closed_unresolved"),
    "expire": ({"accepted", "unconfirmed", "follow_up", "escalated_l1", "escalated_l2"}, "expired"),
}

SYSTEM_ACTOR = "system"


def create(db: Session, *, circle_id: str, title: str, owner_id: str, created_by: str,
           due_at: str, window_end_at: str, backup_id: str | None = None,
           category: str = "visit", urgent: bool = False, schedule_label: str = "",
           health_notes: str = "", commitment_id: str | None = None) -> Commitment:
    if parse(window_end_at) < parse(due_at):
        raise validation("window_end_at must be >= due_at")
    c = Commitment(
        id=commitment_id or new_id("k"), circle_id=circle_id, title=title, category=category,
        owner_id=owner_id, backup_id=backup_id, state="proposed",
        due_at=due_at, window_end_at=window_end_at, urgent=urgent,
        schedule_label=schedule_label, health_notes=health_notes, created_by=created_by)
    db.add(c)
    db.flush()
    _record(db, c, created_by, "create", None, "proposed", {})
    append_entry(db, circle_id=c.circle_id, actor_id=created_by,
                 action="commitment.create", entity_type="commitment",
                 entity_id=c.id,
                 payload={"from": None, "to": "proposed", "owner_id": owner_id},
                 timestamp=demo_clock.now(db))
    return c


def _record(db: Session, c: Commitment, actor_id: str, action: str,
            from_state: str | None, to_state: str | None, payload: dict) -> CommitmentEvent:
    ev = CommitmentEvent(
        id=new_id("ev"), commitment_id=c.id, circle_id=c.circle_id, actor_id=actor_id,
        action=action, from_state=from_state, to_state=to_state, payload=payload,
        created_at=demo_clock.now(db))
    db.add(ev)
    db.flush()
    return ev


def transition(db: Session, commitment_id: str, action: str, actor: Member,
               payload: dict | None = None) -> Commitment:
    payload = payload or {}
    c = db.get(Commitment, commitment_id)
    if c is None:
        raise not_found("Commitment")
    if action not in TRANSITIONS:
        raise validation(f"Unknown action {action}")
    allowed_from, to_state = TRANSITIONS[action]
    if c.state not in allowed_from:
        raise invalid_transition(f"Cannot {action} from state {c.state}")

    # ---- actor rules (the invariant lives here) ----
    if action == "check_in" and actor.id not in (c.owner_id, c.backup_id):
        raise invalid_transition("Only the owner or assigned backup may check in — completion is never automatic")
    if action in ("accept", "decline") and actor.id != c.owner_id:
        raise invalid_transition("Only the owner may accept or decline")
    if action == "resolve" and actor.role != "coordinator":
        raise invalid_transition("Only a coordinator may resolve")
    if action == "assign_backup" and actor.id != SYSTEM_ACTOR \
            and actor.id != c.owner_id and actor.role not in ("coordinator", "system"):
        raise invalid_transition("Only the owner, a coordinator, or the system may assign a backup")
    if action in ("mark_unconfirmed", "start_follow_up", "escalate", "expire") \
            and actor.id != SYSTEM_ACTOR and actor.role not in ("coordinator", "system"):
        # Jobs act as SYSTEM_ACTOR; coordinators may force the ladder manually.
        raise invalid_transition(f"Action {action} is system/coordinator driven")

    from_state = c.state
    if action == "assign_backup":
        new_backup = payload.get("backup_id") or c.backup_id
        if not new_backup:
            raise validation("assign_backup requires backup_id")
        c.backup_id = new_backup
        c.backup_paged_at = payload.get("paged_at") or demo_clock.now(db)
        to_state = c.state
    elif action == "escalate":
        level = payload.get("level", "l1")
        to_state = "escalated_l2" if level == "l2" else "escalated_l1"
    elif action == "check_in":
        c.completed_by = actor.id
        c.completed_at = demo_clock.now(db)
        c.late = parse(c.completed_at) > parse(c.window_end_at)
        payload = {**payload, "evidence": payload.get("evidence", ""), "late": c.late}

    c.state = to_state  # type: ignore[assignment]
    db.flush()
    _record(db, c, actor.id, action, from_state, to_state, payload)
    append_entry(db, circle_id=c.circle_id, actor_id=actor.id,
                 action=f"commitment.{action}", entity_type="commitment",
                 entity_id=c.id,
                 payload={"from": from_state, "to": to_state,
                          "evidence_ref": (payload.get("evidence") or "")[:64]},
                 timestamp=demo_clock.now(db))
    emit(c.circle_id, "commitment.updated",
         {"commitment_id": c.id, "action": action, "from": from_state, "to": to_state,
          "actor_id": actor.id}, at=demo_clock.now(db))
    if to_state in ("escalated_l1", "escalated_l2"):
        emit(c.circle_id, "escalation.created",
             {"commitment_id": c.id, "level": to_state, "actor_id": actor.id},
             at=demo_clock.now(db))
    if action == "decline" and c.backup_id:
        # Decline ripple (docs/state-machines.md): page the backup so the
        # promise does not silently vanish. Paging only — no auto-complete.
        c.backup_paged_at = demo_clock.now(db)
        db.flush()
        backup = db.get(Member, c.backup_id)
        if backup is not None:
            from . import messaging

            messaging.send(db, backup, c, "ask_backup",
                           text=f"{c.title} was declined by its owner — can you cover it?")
    return c


def get_or_404(db: Session, commitment_id: str) -> Commitment:
    c = db.get(Commitment, commitment_id)
    if c is None:
        raise not_found("Commitment")
    return c


def list_commitments(db: Session, circle_id: str | None = None,
                     state: str | None = None) -> list[Commitment]:
    q = select(Commitment)
    if circle_id:
        q = q.where(Commitment.circle_id == circle_id)
    if state:
        q = q.where(Commitment.state == state)
    return list(db.scalars(q).all())


def view(db: Session, actor: Member, c: Commitment, *, include_care: bool = False) -> dict:
    """Consent-filtered view for an actor.

    Per docs/api-contract.md, health fields (`health_notes`, `category_detail`)
    are NEVER included in base commitment responses — they appear only when
    `include_care=True` (`?view=care`) AND the actor holds `health` scope.
    """
    from . import consent as consent_svc

    base = {
        "id": c.id, "circle_id": c.circle_id, "title": c.title, "category": c.category,
        "owner_id": c.owner_id, "backup_id": c.backup_id, "state": c.state,
        "due_at": c.due_at, "window_end_at": c.window_end_at, "urgent": c.urgent,
        "schedule_label": c.schedule_label,
        "completed_by": c.completed_by, "completed_at": c.completed_at, "late": c.late,
        "created_by": c.created_by,
    }
    if include_care:
        base["health_notes"] = c.health_notes
        base["category_detail"] = c.health_notes
    return consent_svc.filter_fields(db, actor, base)
