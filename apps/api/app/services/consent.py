"""Consent service. Default deny, live check on every path, payer denied health."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..audit import append_entry
from ..db.models import Consent, Member, new_id
from ..errors import forbidden, forbidden_scope, not_found, validation
from ..events import emit
from . import demo_clock

SCOPES = ("health", "schedule", "contact", "billing")

# Fields every circle member may always see (ids/state/ownership — no PHI,
# no schedule detail). Completion bookkeeping is safe for all members.
BASE_FIELDS = {"id", "title", "category", "state", "owner_id", "backup_id",
               "urgent", "circle_id", "completed_by", "completed_at", "late",
               "created_by"}

# Fields each scope unlocks in filtered views (mirrors docs/state-machines.md).
SCOPE_FIELDS = {
    "health": ["health_notes", "category_detail"],
    "schedule": ["due_at", "window_end_at", "schedule_label", "state"],
    "contact": ["phone_masked"],
    "billing": ["billing_state"],
}


def _expire_due(db: Session, at: str) -> None:
    rows = db.scalars(
        select(Consent).where(Consent.status == "granted", Consent.expires_at.is_not(None))
    ).all()
    for c in rows:
        if c.expires_at and c.expires_at <= at:
            c.status = "expired"
    db.flush()


def check(db: Session, member: Member, scope: str, *, grantor_id: str | None = None) -> bool:
    """True iff member holds an active grant for scope (from the elder grantor).

    Payer role is ALWAYS denied health. No caching — revocation/expiry is
    visible on the very next call."""
    if scope not in SCOPES:
        return False
    if member.role == "payer" and scope == "health":
        return False
    if member.role == "elder":
        return True  # principal sees own data
    if member.role == "coordinator" and scope in ("schedule", "contact"):
        return True
    at = demo_clock.now(db)
    _expire_due(db, at)
    q = select(Consent).where(
        Consent.grantee_id == member.id, Consent.scope == scope,
        Consent.status == "granted")
    if grantor_id:
        q = q.where(Consent.grantor_id == grantor_id)
    return db.scalars(q).first() is not None


def require(db: Session, member: Member, scope: str, grantor_id: str | None = None) -> None:
    if not check(db, member, scope, grantor_id=grantor_id):
        raise forbidden_scope(f"Member lacks {scope} scope")


def filter_fields(db: Session, member: Member, resource: dict,
                  grantor_id: str | None = None) -> dict:
    """Return a copy of resource with only the fields member's scopes unlock."""
    allowed = set(BASE_FIELDS)
    for scope in SCOPES:
        if check(db, member, scope, grantor_id=grantor_id):
            allowed.update(SCOPE_FIELDS[scope])
    return {k: v for k, v in resource.items() if k in allowed}


def grant(db: Session, grantor: Member, grantee_id: str, scope: str,
          expires_at: str | None = None, row_id: str | None = None) -> Consent:
    if grantor.role != "elder":
        raise forbidden("Only the elder (grantor) may grant consent")
    if scope not in SCOPES:
        raise validation(f"Unknown scope {scope}")
    grantee = db.get(Member, grantee_id)
    if grantee is None:
        raise not_found("Member")
    if grantee.id == grantor.id:
        raise validation("Cannot grant a scope to yourself")
    # Replace any live grant of same scope to same grantee.
    for old in db.scalars(select(Consent).where(
            Consent.grantee_id == grantee_id, Consent.grantor_id == grantor.id,
            Consent.scope == scope, Consent.status == "granted")).all():
        old.status = "revoked"
        old.revoked_at = demo_clock.now(db)
    row = Consent(
        id=row_id or new_id("con"), circle_id=grantor.circle_id, grantor_id=grantor.id,
        grantee_id=grantee_id, scope=scope, status="granted",
        granted_at=demo_clock.now(db), expires_at=expires_at)
    db.add(row)
    db.flush()
    append_entry(db, circle_id=row.circle_id, actor_id=grantor.id, action="consent.granted",
                 entity_type="consent", entity_id=row.id,
                 payload={"grantee_id": grantee_id, "scope": scope},
                 timestamp=row.granted_at)
    emit(row.circle_id, "consent.updated",
         {"consent_id": row.id, "grantee_id": grantee_id, "scope": scope, "status": "granted"},
         at=row.granted_at)
    return row


def revoke(db: Session, actor: Member, consent_id: str) -> Consent:
    row = db.get(Consent, consent_id)
    if row is None:
        raise not_found("Consent")
    if actor.role != "coordinator" and row.grantor_id != actor.id:
        raise forbidden("Only the grantor (or coordinator) may revoke")
    row.status = "revoked"
    row.revoked_at = demo_clock.now(db)
    db.flush()
    append_entry(db, circle_id=row.circle_id, actor_id=actor.id, action="consent.revoked",
                 entity_type="consent", entity_id=row.id,
                 payload={"grantee_id": row.grantee_id, "scope": row.scope},
                 timestamp=row.revoked_at)
    emit(row.circle_id, "consent.updated",
         {"consent_id": row.id, "grantee_id": row.grantee_id, "scope": row.scope, "status": "revoked"},
         at=row.revoked_at)
    return row


def visibility(db: Session, member: Member) -> dict:
    scopes = {s: check(db, member, s) for s in SCOPES}
    fields = sorted(BASE_FIELDS)
    for s, ok in scopes.items():
        if ok:
            fields += SCOPE_FIELDS[s]
    return {"member_id": member.id, "role": member.role, "scopes": scopes,
            "fields": sorted(set(fields))}
