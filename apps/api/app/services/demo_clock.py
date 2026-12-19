"""Simulated clock + job runner trigger. All jobs compare against simulated_now."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ..db.models import DemoState
from ..timeutil import add_minutes
from ..errors import not_found

SEED_NOW = "2026-12-19T08:00:00+05:30"


def get_state(db: Session) -> DemoState:
    st = db.get(DemoState, 1)
    if st is None:
        st = DemoState(id=1, circle_id="c1", simulated_now=SEED_NOW, version=1)
        db.add(st)
        db.flush()
    return st


def now(db: Session) -> str:
    return get_state(db).simulated_now


def advance(db: Session, minutes: int) -> DemoState:
    st = get_state(db)
    st.simulated_now = add_minutes(st.simulated_now, int(minutes))
    st.version += 1
    db.flush()
    return st


def run_due_jobs(db: Session) -> list[str]:
    """Synchronously run all due job functions. Idempotent by design:
    each job only acts on commitments still in the pre-step state, and
    records a commitment_event, so re-runs are no-ops."""
    from ..jobs import scheduler as sched  # local import: avoids cycles

    return sched.run_all_jobs(db)
