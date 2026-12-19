"""Escalation service — deterministic ladder, recipients are humans with scope.

Thresholds from window_end_at: +0 unconfirmed, +15 follow-up, +30 backup paged,
+45 L1, +90 L2. Backup no-show (paged, still nothing by +45) folds into L1.
Quiet hours defer non-urgent messages (handled in messaging.send).
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import Commitment, CommitmentEvent, Member
from ..timeutil import parse
from . import commitment as commitment_svc
from . import demo_clock, messaging

SYSTEM = Member(id="system", circle_id="c1", name="system", role="system")


def _has_event(db: Session, commitment_id: str, action: str) -> bool:
    return db.scalars(select(CommitmentEvent).where(
        CommitmentEvent.commitment_id == commitment_id,
        CommitmentEvent.action == action)).first() is not None


def _member(db: Session, member_id: str | None) -> Member | None:
    return db.get(Member, member_id) if member_id else None


def _notify(db: Session, member_id: str | None, c: Commitment, kind: str) -> None:
    m = _member(db, member_id)
    if m is not None:
        messaging.send(db, m, c, kind)


def evaluate(db: Session) -> list[str]:
    """Run one ladder pass. Returns human-readable actions taken (for eval/metrics).
    Idempotent: each step requires the pre-step state + no prior event for it."""
    now = parse(demo_clock.now(db))
    taken: list[str] = []
    open_states = ("accepted", "unconfirmed", "follow_up", "escalated_l1", "escalated_l2")
    rows = db.scalars(select(Commitment).where(Commitment.state.in_(open_states))).all()
    for c in rows:
        end = parse(c.window_end_at)
        mins = (now - end).total_seconds() / 60.0

        if c.state == "accepted" and mins >= 0 and not _has_event(db, c.id, "mark_unconfirmed"):
            commitment_svc.transition(db, c.id, "mark_unconfirmed", SYSTEM)
            _notify(db, c.owner_id, c, "follow_up")
            taken.append(f"{c.id}:unconfirmed")
            continue

        if c.state in ("unconfirmed",) and mins >= 15 and not _has_event(db, c.id, "start_follow_up"):
            commitment_svc.transition(db, c.id, "start_follow_up", SYSTEM)
            _notify(db, c.owner_id, c, "follow_up")
            taken.append(f"{c.id}:follow_up")
            continue

        if c.state == "follow_up" and mins >= 30 and not _has_event(db, c.id, "assign_backup"):
            if c.backup_id:
                commitment_svc.transition(db, c.id, "assign_backup", SYSTEM,
                                          {"backup_id": c.backup_id, "paged_at": demo_clock.now(db)})
                _notify(db, c.backup_id, c, "ask_backup")
                taken.append(f"{c.id}:backup_paged")
            else:
                commitment_svc.transition(db, c.id, "escalate", SYSTEM, {"level": "l1"})
                _notify_coordinator(db, c)
                taken.append(f"{c.id}:escalated_l1_no_backup")
            continue

        if c.state in ("follow_up", "unconfirmed") and mins >= 45 \
                and not _has_event(db, c.id, "escalate"):
            commitment_svc.transition(db, c.id, "escalate", SYSTEM, {"level": "l1"})
            _notify_coordinator(db, c)
            taken.append(f"{c.id}:escalated_l1")
            continue

        if c.state == "escalated_l1" and mins >= 90 \
                and not _has_event(db, c.id, "escalate_l2"):
            commitment_svc.transition(db, c.id, "escalate", SYSTEM, {"level": "l2"})
            _notify_coordinator(db, c, kind="escalation")
            taken.append(f"{c.id}:escalated_l2")
            continue

        if c.state == "escalated_l2" and mins >= 360 and not _has_event(db, c.id, "expire"):
            commitment_svc.transition(db, c.id, "expire", SYSTEM)
            taken.append(f"{c.id}:expired")
            continue
    return taken


def _notify_coordinator(db: Session, c: Commitment, kind: str = "escalation") -> None:
    for m in db.scalars(select(Member).where(Member.role == "coordinator")).all():
        messaging.send(db, m, c, kind)
