"""Deterministic demo seed (docs/seed.md — FROZEN v1).

Reset = drop + recreate + reseed. Fixed IDs, fixed timestamps and a fixed
operation order make the audit entry_hash sequence identical on every reset.
"""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db.engine import SessionLocal, create_tables, init_db
from .db.models import (AuditEntry, Circle, Commitment, Consent, HealthLog,
                        Member, Partner, Service)
from .services import care_graph, commitment as commitment_svc
from .services import consent as consent_svc
from .services import demo_clock

SEED_NOW = demo_clock.SEED_NOW  # 2026-12-19T08:00:00+05:30


def _t(hhmm: str) -> str:
    return f"2026-12-19T{hhmm}:00+05:30"


MEMBERS = [
    # id, name, role, phone_masked
    ("m_iyer", "Sharada Iyer", "elder", "+91 98••• ••2101"),
    ("m_ananya", "Ananya Iyer", "family", "+91 99••• ••3345"),
    ("m_rao", "Mohan Rao", "helper", "+91 98••• ••7788"),
    ("m_meera", "Meera Joshi", "helper", "+91 97••• ••5566"),
    ("m_coord", "R. Coordinator", "coordinator", "+91 ••• ••• ••••"),
]

# (fixed consent id, grantee, scope) — all granted by the elder m_iyer.
CONSENTS = [
    ("con_rao_schedule", "m_rao", "schedule"),
    ("con_rao_contact", "m_rao", "contact"),
    ("con_meera_schedule", "m_meera", "schedule"),
    ("con_ananya_schedule", "m_ananya", "schedule"),
    ("con_coord_schedule", "m_coord", "schedule"),
    ("con_coord_contact", "m_coord", "contact"),
]

PARTNERS = [
    # id, name, category, verified, sponsored, disclosure
    ("p_medplus", "MedPlus", "pharmacy", True, False, ""),
    ("p_apollo", "Apollo Pharmacy Kothrud", "pharmacy", True, True,
     "Sponsored — verification independent"),
    ("p_physio", "Kothrud Physiotherapy", "physio", False, False, ""),
]


def seed(db: Session) -> None:
    """Seed an empty database. Caller commits."""
    demo_clock.get_state(db)  # pins simulated_now to SEED_NOW for all rows below
    db.add(Circle(id="c1", name="Iyer family circle", locality="Kothrud, Pune"))
    members: dict[str, Member] = {}
    for mid, name, role, phone in MEMBERS:
        m = Member(id=mid, circle_id="c1", name=name, role=role, phone_masked=phone)
        db.add(m)
        members[mid] = m
    db.flush()

    elder = members["m_iyer"]
    for cid, grantee, scope in CONSENTS:
        consent_svc.grant(db, elder, grantee, scope, row_id=cid)

    commitments = [
        dict(commitment_id="k_medam", title="Morning medicines prompt — confirm taken",
             category="medicine", owner_id="m_rao", backup_id="m_meera",
             due_at=_t("08:30"), window_end_at=_t("09:00"), urgent=False,
             schedule_label="Today 08:30–09:00", health_notes=""),
        dict(commitment_id="k_visit", title="Home visit & lunch check-in",
             category="visit", owner_id="m_rao", backup_id="m_meera",
             due_at=_t("12:00"), window_end_at=_t("13:00"), urgent=False,
             schedule_label="Today 12:00–13:00",
             health_notes="Post-walk steadiness check; BP tablet after lunch per prescription."),
        dict(commitment_id="k_pharmacy", title="Pharmacy refill pickup (Apollo, Kothrud)",
             category="pharmacy", owner_id="m_meera", backup_id="m_rao",
             due_at=_t("16:00"), window_end_at=_t("17:30"), urgent=False,
             schedule_label="Today 16:00–17:30", health_notes=""),
        dict(commitment_id="k_call", title="Evening call with Ananya",
             category="call", owner_id="m_ananya", backup_id="m_coord",
             due_at=_t("19:00"), window_end_at=_t("19:30"), urgent=True,
             schedule_label="Today 19:00–19:30", health_notes=""),
    ]
    for spec in commitments:
        commitment_svc.create(db, circle_id="c1", created_by="m_coord", **spec)
    # Accepted at seed (docs/seed.md): all but the pharmacy pickup, which
    # stays `proposed` until its owner accepts it.
    for cid in ("k_medam", "k_visit", "k_call"):
        c = db.get(Commitment, cid)
        commitment_svc.transition(db, cid, "accept", members[c.owner_id])

    _insert_health_entries(db)

    for pid, name, category, verified, sponsored, disclosure in PARTNERS:
        db.add(Partner(id=pid, name=name, category=category, verified=verified,
                       sponsored=sponsored, disclosure=disclosure))
    db.flush()

    care_graph.ensure_seed_snapshots(db)
    db.flush()


def _insert_health_entries(db: Session) -> None:
    """Today's medicine + exercise routine for the elder (idempotent).

    Morning entries are already confirmed taken; later ones are scheduled."""
    health_entries = [
        ("ht_med_0800", "medicine", "Morning medicine",
         "BP tablet after breakfast, as prescribed", _t("08:00"),
         "taken", "m_iyer", _t("08:05")),
        ("ht_med_1300", "medicine", "Lunch medicine",
         "Tablet after lunch, as prescribed", _t("13:00"),
         "scheduled", None, None),
        ("ht_ex_0730", "exercise", "Morning walk",
         "20-minute walk at a steady pace", _t("07:30"),
         "taken", "m_iyer", _t("07:45")),
        ("ht_ex_1700", "exercise", "Physio exercises",
         "Chair exercises, 10 minutes", _t("17:00"),
         "scheduled", None, None),
    ]
    for hid, kind, title, detail, sched, status, by, at in health_entries:
        if db.get(HealthLog, hid) is None:
            db.add(HealthLog(id=hid, circle_id="c1", elder_id="m_iyer", kind=kind,
                             title=title, detail=detail, scheduled_at=sched,
                             status=status, confirmed_by=by, confirmed_at=at))
    db.flush()


def counts(db: Session) -> dict:
    def n(model) -> int:
        return int(db.query(func.count(model.id)).scalar() or 0) if hasattr(model, "id") else int(
            db.query(func.count()).select_from(model).scalar() or 0)

    return {
        "circles": n(Circle),
        "members": n(Member),
        "consents": n(Consent),
        "commitments": n(Commitment),
        "partners": n(Partner),
        "health_entries": n(HealthLog),
        "services": n(Service),
        "audit_entries": int(db.query(func.count(AuditEntry.seq)).scalar() or 0),
    }


def ensure_seeded() -> bool:
    """Create tables and seed iff the circle is absent. Returns True if seeded.

    Existing DBs are backfilled idempotently (health entries + care
    snapshots) so new tables/listings appear without a reset."""
    create_tables()
    db = SessionLocal()
    try:
        if db.get(Circle, "c1") is not None:
            care_graph.ensure_seed_snapshots(db)
            _insert_health_entries(db)
            db.commit()
            return False
        seed(db)
        db.commit()
        return True
    finally:
        db.close()


def reseed() -> dict:
    """Demo reset: drop everything, recreate, reseed deterministically."""
    init_db()
    db = SessionLocal()
    try:
        seed(db)
        out = counts(db)
        db.commit()
        return out
    finally:
        db.close()
