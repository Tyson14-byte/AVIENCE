"""Engine + session. SQLite default with WAL + FK; Postgres via DATABASE_URL."""
from __future__ import annotations

import os
from urllib.parse import urlparse

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from ..config import get_settings
from .models import Base


def _ensure_sqlite_parent(url: str) -> None:
    # sqlite:///./data/saath.db fails with "unable to open database file"
    # when ./data does not exist yet (fresh clone / fresh deploy).
    parsed = urlparse(url)
    path = parsed.path  # e.g. /./data/saath.db or /data/saath.db
    if path and path not in ("/", "/:memory:"):
        parent = os.path.dirname(path.lstrip("/"))
        # Relative sqlite URLs are cwd-relative; the parsed path keeps the
        # leading ./-style component, so rebuild from the raw URL body.
        raw = url.split("sqlite:///", 1)[-1].split("?", 1)[0]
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
