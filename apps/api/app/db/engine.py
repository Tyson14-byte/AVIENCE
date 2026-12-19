"""Engine + session. SQLite default with WAL + FK; Postgres via DATABASE_URL."""
from __future__ import annotations

import os

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from ..config import get_settings
from .models import Base


def _ensure_sqlite_parent(url: str) -> None:
    # Only create parent directories for file-backed SQLite URLs.
    # Running this for Postgres (postgresql://...) would try to mkdir a URL!
    if not url.startswith("sqlite:///"):
        return
    raw = url.split("sqlite:///", 1)[-1].split("?", 1)[0]
    if not raw or raw == ":memory:":
        return
    parent = os.path.dirname(raw)
    if parent:
        os.makedirs(parent, exist_ok=True)


def _engine():
    url = get_settings().database_url
    _ensure_sqlite_parent(url)
    kwargs = {}
    if url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    eng = create_engine(url, future=True, **kwargs)
    if url.startswith("sqlite"):
        @event.listens_for(eng, "connect")
        def _pragma(dbapi_conn, _rec):  # noqa: ANN001
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA journal_mode=WAL")
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

    return eng


engine = _engine()
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False, future=True)


def create_tables() -> None:
    """Create tables if missing (non-destructive; used at startup)."""
    Base.metadata.create_all(bind=engine)


def init_db() -> None:
    """Drop + recreate everything (demo reset only)."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
