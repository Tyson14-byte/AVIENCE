"""SQLAlchemy models — all tables from the spec. Times are ISO strings in
the simulated clock (demo) so seed/reset is byte-deterministic."""
from __future__ import annotations

import uuid

from sqlalchemy import Boolean, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


class Base(DeclarativeBase):
    pass


class Circle(Base):
    __tablename__ = "circle"
    id: Mapped[str] = mapped_column(String, primary_key=True)  # c1
    name: Mapped[str] = mapped_column(String, nullable=False)
    locality: Mapped[str] = mapped_column(String, default="")


class Member(Base):
    __tablename__ = "member"
    id: Mapped[str] = mapped_column(String, primary_key=True)  # m_rao ...
    circle_id: Mapped[str] = mapped_column(ForeignKey("circle.id"), nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[str] = mapped_column(String, nullable=False)  # elder|family|helper|professional|coordinator|payer
    phone_masked: Mapped[str] = mapped_column(String, default="")


class DemoState(Base):
    __tablename__ = "demo_state"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)  # always 1
    circle_id: Mapped[str] = mapped_column(String, default="c1")
    simulated_now: Mapped[str] = mapped_column(String, nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1)


class Consent(Base):
    __tablename__ = "consent"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    circle_id: Mapped[str] = mapped_column(ForeignKey("circle.id"), nullable=False)
    grantor_id: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=False)
    grantee_id: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=False)
    scope: Mapped[str] = mapped_column(String, nullable=False)  # health|schedule|contact|billing
    status: Mapped[str] = mapped_column(String, default="granted")  # granted|revoked|expired
    granted_at: Mapped[str] = mapped_column(String, nullable=False)
    expires_at: Mapped[str] = mapped_column(String, nullable=True)
    revoked_at: Mapped[str] = mapped_column(String, nullable=True)


class Commitment(Base):
    __tablename__ = "commitment"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    circle_id: Mapped[str] = mapped_column(ForeignKey("circle.id"), nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, default="visit")
    owner_id: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=False)
    backup_id: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=True)
    backup_paged_at: Mapped[str] = mapped_column(String, nullable=True)
    state: Mapped[str] = mapped_column(String, default="proposed")
    due_at: Mapped[str] = mapped_column(String, nullable=False)
    window_end_at: Mapped[str] = mapped_column(String, nullable=False)
    urgent: Mapped[bool] = mapped_column(Boolean, default=False)
    schedule_label: Mapped[str] = mapped_column(String, default="")
    health_notes: Mapped[str] = mapped_column(Text, default="")  # SERVER-SIDE ONLY
    completed_by: Mapped[str] = mapped_column(String, nullable=True)
    completed_at: Mapped[str] = mapped_column(String, nullable=True)
    late: Mapped[bool] = mapped_column(Boolean, default=False)
    created_by: Mapped[str] = mapped_column(String, nullable=False)

    events: Mapped[list["CommitmentEvent"]] = relationship(back_populates="commitment")


class CommitmentEvent(Base):
    __tablename__ = "commitment_event"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("ev"))
    commitment_id: Mapped[str] = mapped_column(ForeignKey("commitment.id"), nullable=False)
    circle_id: Mapped[str] = mapped_column(String, default="c1")
    actor_id: Mapped[str] = mapped_column(String, nullable=False)
    action: Mapped[str] = mapped_column(String, nullable=False)
    from_state: Mapped[str] = mapped_column(String, nullable=True)
    to_state: Mapped[str] = mapped_column(String, nullable=True)
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[str] = mapped_column(String, nullable=False)

    commitment: Mapped[Commitment] = relationship(back_populates="events")


class Message(Base):
    """Simulated inbox row. Payload is consent-filtered at build time."""
    __tablename__ = "message"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("msg"))
    circle_id: Mapped[str] = mapped_column(String, default="c1")
    recipient_id: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=False)
    commitment_id: Mapped[str] = mapped_column(String, nullable=True)
    kind: Mapped[str] = mapped_column(String, nullable=False)  # reminder|follow_up|ask_backup|escalation|digest
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[str] = mapped_column(String, nullable=False)
    delivered_at: Mapped[str] = mapped_column(String, nullable=True)  # null while quiet-deferred


class Concern(Base):
    __tablename__ = "concern"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("con"))
    circle_id: Mapped[str] = mapped_column(String, default="c1")
    raised_by: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")  # server-side; never in audit/logs
    content_hash: Mapped[str] = mapped_column(String, default="")
    status: Mapped[str] = mapped_column(String, default="open")  # open|routed|acknowledged|closed
    route: Mapped[str] = mapped_column(String, default="coordinator")
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class HealthLog(Base):
    """Daily health-routine entries for the elder: medicine + exercise.

    Details are health data: reads/check-ins require the elder themself or a
    member holding `health` consent scope (enforced in the API layer)."""
    __tablename__ = "health_log"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    circle_id: Mapped[str] = mapped_column(ForeignKey("circle.id"), nullable=False)
    elder_id: Mapped[str] = mapped_column(ForeignKey("member.id"), nullable=False)
    kind: Mapped[str] = mapped_column(String, nullable=False)  # medicine|exercise
    title: Mapped[str] = mapped_column(String, nullable=False)
    detail: Mapped[str] = mapped_column(String, default="")
    scheduled_at: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="scheduled")  # scheduled|taken
    confirmed_by: Mapped[str] = mapped_column(String, nullable=True)
    confirmed_at: Mapped[str] = mapped_column(String, nullable=True)


class Service(Base):
    __tablename__ = "service"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    category: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    locality: Mapped[str] = mapped_column(String, default="")
    phone: Mapped[str] = mapped_column(String, default="")
    address: Mapped[str] = mapped_column(String, default="")
    hours: Mapped[str] = mapped_column(String, default="")
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    verification_source: Mapped[str] = mapped_column(String, default="")
    verified_at: Mapped[str] = mapped_column(String, nullable=True)
    verification_expires_at: Mapped[str] = mapped_column(String, nullable=True)
    fallback: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[str] = mapped_column(String, nullable=False)


class ServiceSource(Base):
    __tablename__ = "service_source"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("src"))
    service_id: Mapped[str] = mapped_column(ForeignKey("service.id"), nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)
    content_hash: Mapped[str] = mapped_column(String, nullable=False)
    fetched_at: Mapped[str] = mapped_column(String, nullable=False)


class ExternalFact(Base):
    __tablename__ = "external_fact"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("fact"))
    service_id: Mapped[str] = mapped_column(ForeignKey("service.id"), nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)
    excerpt: Mapped[str] = mapped_column(Text, default="")
    content_hash: Mapped[str] = mapped_column(String, nullable=False)
    snapshot_path: Mapped[str] = mapped_column(String, default="")
    fetched_at: Mapped[str] = mapped_column(String, nullable=False)


class Partner(Base):
    __tablename__ = "partner"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    sponsored: Mapped[bool] = mapped_column(Boolean, default=False)
    disclosure: Mapped[str] = mapped_column(String, default="")


class SponsorPlacement(Base):
    __tablename__ = "sponsor_placement"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("sp"))
    partner_id: Mapped[str] = mapped_column(ForeignKey("partner.id"), nullable=False)
    label: Mapped[str] = mapped_column(String, default="")
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class PartnerClick(Base):
    __tablename__ = "partner_click"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("clk"))
    partner_id: Mapped[str] = mapped_column(ForeignKey("partner.id"), nullable=False)
    context: Mapped[str] = mapped_column(String, default="")
    commitment_id: Mapped[str] = mapped_column(String, nullable=True)
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class OlostepCall(Base):
    __tablename__ = "olostep_call"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("oc"))
    op: Mapped[str] = mapped_column(String, nullable=False)  # search|scrape|batch|llm_extract|answers|monitor
    query_hash: Mapped[str] = mapped_column(String, default="")  # hashed only — no raw query/PII
    credits_estimate: Mapped[int] = mapped_column(Integer, default=0)
    credits_charged: Mapped[int] = mapped_column(Integer, default=0)
    provider_credits_reported: Mapped[int] = mapped_column(Integer, nullable=True)
    fallback: Mapped[bool] = mapped_column(Boolean, default=False)
    detail: Mapped[str] = mapped_column(String, default="")
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class Monitor(Base):
    __tablename__ = "monitor"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("mon"))
    service_id: Mapped[str] = mapped_column(String, nullable=True)
    url: Mapped[str] = mapped_column(String, nullable=False)
    provider_monitor_id: Mapped[str] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, default="local")  # local|provisioning|active|paused|failed
    last_content_hash: Mapped[str] = mapped_column(String, default="")
    last_checked_at: Mapped[str] = mapped_column(String, nullable=True)
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class ChangeEvent(Base):
    __tablename__ = "change_event"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("chg"))
    monitor_id: Mapped[str] = mapped_column(ForeignKey("monitor.id"), nullable=False)
    service_id: Mapped[str] = mapped_column(String, nullable=True)
    old_hash: Mapped[str] = mapped_column(String, default="")
    new_hash: Mapped[str] = mapped_column(String, nullable=False)
    summary: Mapped[str] = mapped_column(String, default="")
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class ServiceRequest(Base):
    __tablename__ = "service_request"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("req"))
    circle_id: Mapped[str] = mapped_column(String, default="c1")
    service_id: Mapped[str] = mapped_column(ForeignKey("service.id"), nullable=False)
    commitment_id: Mapped[str] = mapped_column(String, nullable=True)
    requested_by: Mapped[str] = mapped_column(String, nullable=False)
    approved_by: Mapped[str] = mapped_column(String, nullable=True)  # human only; set on approve
    note: Mapped[str] = mapped_column(String, default="")
    status: Mapped[str] = mapped_column(String, default="pending")
    created_at: Mapped[str] = mapped_column(String, nullable=False)


class AuditEntry(Base):
    __tablename__ = "audit_entry"
    seq: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    circle_id: Mapped[str] = mapped_column(String, default="c1")
    actor_id: Mapped[str] = mapped_column(String, nullable=False)
    action: Mapped[str] = mapped_column(String, nullable=False)
    entity_type: Mapped[str] = mapped_column(String, nullable=False)
    entity_id: Mapped[str] = mapped_column(String, nullable=False)
    payload_hash: Mapped[str] = mapped_column(String, nullable=False)
    timestamp: Mapped[str] = mapped_column(String, nullable=False)
    prev_hash: Mapped[str] = mapped_column(String, nullable=False)
    entry_hash: Mapped[str] = mapped_column(String, nullable=False)
    signature: Mapped[str] = mapped_column(String, nullable=False)


class ContactMessage(Base):
    __tablename__ = "contact_message"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: new_id("ct"))
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[str] = mapped_column(String, nullable=False)


__all__ = [name for name in dir() if not name.startswith("_")]
