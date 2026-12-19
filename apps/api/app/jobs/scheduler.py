"""APScheduler wiring + synchronous job runner.

All jobs compare against demo_state.simulated_now (via services/escalation).
run_all_jobs loops the escalation ladder until quiescent so a single
/api/demo/advance cascade (unconfirmed->L2) completes in one call.
Idempotent: every step is state-guarded and event-logged.
"""
from __future__ import annotations

import logging

from sqlalchemy.orm import Session

log = logging.getLogger("saath.jobs")


def reminder_job(db: Session) -> list[str]:
    from ..services import escalation
    return escalation.evaluate(db)


def due_check_job(db: Session) -> list[str]:
    from ..services import escalation
    return escalation.evaluate(db)


def followup_job(db: Session) -> list[str]:
    from ..services import escalation
    return escalation.evaluate(db)


def backup_job(db: Session) -> list[str]:
    from ..services import escalation
    return escalation.evaluate(db)


def escalation_job(db: Session) -> list[str]:
    from ..services import escalation
    return escalation.evaluate(db)


def consent_expiry_job(db: Session) -> list[str]:
    from ..services import consent as consent_svc
    from ..services import demo_clock
    from ..db.models import Member

    elder = db.query(Member).filter(Member.role == "elder").first()
    if elder is None:
        return []
    # _expire_due runs inside check(); force one pass per member.
    out = []
    for m in db.query(Member).all():
        consent_svc.check(db, m, "health")
    return out


def monitor_check_job(db: Session) -> list[str]:
    from ..services import care_graph

    # Demo: monitors are checked via API/manual_check (no silent provider spend).
    return []


def care_graph_refresh_job(db: Session) -> list[str]:
    from ..services import care_graph

    created = care_graph.ensure_seed_snapshots(db)
    # Only report work when something actually changed — otherwise
    # run_all_jobs' quiescence check never fires and it loops 12x.
    return ["snapshots_ensured"] if created else []


def retry_job(db: Session) -> list[str]:
    from ..services import messaging

    n = messaging.flush_deferred(db)
    return [f"deferred_delivered:{n}"] if n else []


ALL_JOB_FUNCS = [reminder_job, due_check_job, followup_job, backup_job,
                 escalation_job, consent_expiry_job, monitor_check_job,
                 care_graph_refresh_job, retry_job]


def run_all_jobs(db: Session) -> list[str]:
    """Cascade the escalation ladder until no step fires (max 12 passes)."""
    from ..services import messaging

    taken: list[str] = []
    for _ in range(12):
        stepped: list[str] = []
        for fn in ALL_JOB_FUNCS:
            try:
                stepped += fn(db)
            except Exception as e:  # keep demo alive; logged, surfaced in eval
                log.warning("job %s failed: %s", fn.__name__, e)
        messaging.flush_deferred(db)
        taken += stepped
        if not stepped:
            break
    db.flush()
    return taken


def start_scheduler(session_factory) -> object | None:
    try:
        from apscheduler.schedulers.background import BackgroundScheduler
    except ImportError:
        log.warning("APScheduler unavailable; jobs run on /api/demo/advance only")
        return None
    sched = BackgroundScheduler(timezone="Asia/Kolkata")

    def _tick() -> None:
        db = session_factory()
        try:
            run_all_jobs(db)
            db.commit()
        except Exception as e:
            db.rollback()
            log.warning("scheduler tick failed: %s", e)
        finally:
            db.close()

    sched.add_job(_tick, "interval", seconds=5, id="saath_tick", coalesce=True,
                  max_instances=1)
    sched.start()
    return sched
