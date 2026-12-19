"""Escalation service — deterministic ladder, recipients are humans with scope.

Thresholds from window_end_at: +0 unconfirmed, +15 follow-up, +30 backup paged,
+45 L1, +90 L2. Backup no-show (paged, still nothing by +45) folds into L1.
Quiet hours defer non-urgent messages (handled in messaging.send).
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import Circle, Commitment, CommitmentEvent, Member, new_id
from ..timeutil import parse
from . import care_graph
from . import commitment as commitment_svc
from . import demo_clock, messaging

SYSTEM = Member(id="system", circle_id="c1", name="system", role="system")

# Olostep discovery categories (apps/api/app/integrations/olostep/allowlist.py).
# A commitment's own category wins; otherwise the ladder step picks a default:
# backup paged -> pharmacy (medicine), L1 -> clinic (doctor), L2 -> hospital.
_COMMITMENT_CATEGORY_MAP = {
    "pharmacy": "pharmacy", "medicine": "pharmacy", "medication": "pharmacy",
    "prescription": "pharmacy", "clinic": "clinic", "doctor": "clinic",
    "gp": "clinic", "hospital": "hospital",
}
_CATEGORY_LABEL = {"pharmacy": "pharmacy (medicine)", "clinic": "doctor / clinic",
                   "hospital": "hospital"}


def _discovery_category(c: Commitment, default: str) -> str:
    return _COMMITMENT_CATEGORY_MAP.get((c.category or "").lower(), default)


def _has_event(db: Session, commitment_id: str, action: str) -> bool:
    return db.scalars(select(CommitmentEvent).where(
        CommitmentEvent.commitment_id == commitment_id,
        CommitmentEvent.action == action)).first() is not None


def _member(db: Session, member_id: str | None) -> Member | None:
    return db.get(Member, member_id) if member_id else None


def _notify(db: Session, member_id: str | None, c: Commitment, kind: str,
            text: str = "") -> None:
    m = _member(db, member_id)
    if m is not None:
        messaging.send(db, m, c, kind, text=text)


def _has_discovery(db: Session, commitment_id: str, category: str) -> bool:
    rows = db.scalars(select(CommitmentEvent).where(
        CommitmentEvent.commitment_id == commitment_id,
        CommitmentEvent.action == "care_discovered")).all()
    return any((e.payload or {}).get("category") == category for e in rows)


def _record_discovery(db: Session, c: Commitment, category: str,
                      service_ids: list[str], fallback: bool) -> None:
    db.add(CommitmentEvent(
        id=new_id("ev"), commitment_id=c.id, circle_id=c.circle_id,
        actor_id=SYSTEM.id, action="care_discovered",
        from_state=c.state, to_state=c.state,
        payload={"category": category, "service_ids": service_ids,
                 "fallback": fallback},
        created_at=demo_clock.now(db)))
    db.flush()


def _top_service(views: list[dict]) -> dict | None:
    if not views:
        return None
    return sorted(views, key=lambda v: (bool(v.get("verified")),
                                        bool(v.get("fields_complete"))),
                  reverse=True)[0]


def _care_text(db: Session, c: Commitment, category: str) -> str:
    """Discover nearby care for this commitment (once per category) and
    return a one-line public summary for the notification message.

    Queries carry ONLY category + locality (PII guard in care_graph) — never
    the elder's name, condition or medicines. Falls back to labelled demo
    snapshots when no Olostep key is configured; never fabricates a service.
    Live searches are skipped when a verified service for the category was
    checked within the last 24h of simulated time (credit saving)."""
    try:
        circle = db.get(Circle, c.circle_id)
        locality = circle.locality if circle else "Kothrud, Pune"
        now = parse(demo_clock.now(db))
        views = care_graph.list_services(db, category=category, locality=locality)
        top = _top_service(views)
        verified_fresh = bool(
            top and top.get("verified") and top.get("verification", {}).get("checked_at")
            and (now - parse(top["verification"]["checked_at"])).total_seconds() <= 24 * 3600)
        result = None
        if not _has_discovery(db, c.id, category) and not verified_fresh:
            result = care_graph.discover(db, category, locality)
            views = result.get("services") or views
            top = _top_service(views)
        if not _has_discovery(db, c.id, category):
            _record_discovery(db, c, category,
                              [v["id"] for v in views],
                              bool(result.get("fallback")) if result else bool(top and top.get("fallback")))
        if top is None:
            return ""
        label = _CATEGORY_LABEL.get(category, category)
        bits = [f"Nearby {label}: {top['name']}"]
        if top.get("phone"):
            bits.append(top["phone"])
        if top.get("hours"):
            bits.append(top["hours"])
        if top.get("address"):
            bits.append(top["address"].replace(" (demo fixture)", ""))
        sources = top.get("sources") or []
        if sources:
            bits.append(f"Source: {sources[0]['url']}")
        if top.get("fallback"):
            bits.append("(demo snapshot — verify before you go)")
        elif top.get("verified"):
            bits.append("(verified via Olostep)")
        else:
            bits.append("(not yet verified — call to confirm)")
        return " · ".join(bits)
    except Exception:
        return ""  # discovery must never break the escalation ladder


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
                _notify(db, c.backup_id, c, "ask_backup",
                        text=_care_text(db, c, _discovery_category(c, "pharmacy")))
                taken.append(f"{c.id}:backup_paged")
            else:
                commitment_svc.transition(db, c.id, "escalate", SYSTEM, {"level": "l1"})
                _notify_coordinator(db, c,
                                    text=_care_text(db, c, _discovery_category(c, "clinic")))
                taken.append(f"{c.id}:escalated_l1_no_backup")
            continue

        if c.state in ("follow_up", "unconfirmed") and mins >= 45 \
                and not _has_event(db, c.id, "escalate"):
            commitment_svc.transition(db, c.id, "escalate", SYSTEM, {"level": "l1"})
            _notify_coordinator(db, c,
                                text=_care_text(db, c, _discovery_category(c, "clinic")))
            taken.append(f"{c.id}:escalated_l1")
            continue

        if c.state == "escalated_l1" and mins >= 90 \
                and not _has_event(db, c.id, "escalate_l2"):
            commitment_svc.transition(db, c.id, "escalate", SYSTEM, {"level": "l2"})
            _notify_coordinator(db, c, kind="escalation",
                                text=_care_text(db, c, _discovery_category(c, "hospital")))
            taken.append(f"{c.id}:escalated_l2")
            continue

        if c.state == "escalated_l2" and mins >= 360 and not _has_event(db, c.id, "expire"):
            commitment_svc.transition(db, c.id, "expire", SYSTEM)
            taken.append(f"{c.id}:expired")
            continue
    return taken


def _notify_coordinator(db: Session, c: Commitment, kind: str = "escalation",
                        text: str = "") -> None:
    for m in db.scalars(select(Member).where(Member.role == "coordinator")).all():
        messaging.send(db, m, c, kind, text=text)
