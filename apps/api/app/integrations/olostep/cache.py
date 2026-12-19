"""Snapshot cache: content stored as ExternalFact rows + local markdown files.
Cache hit = latest fact for a URL; callers log fallback=False with op=scrape
only when the provider was actually called."""
from __future__ import annotations

import hashlib
import os

from sqlalchemy import select
from sqlalchemy.orm import Session

from ...db.models import ExternalFact

SNAPSHOT_DIR = os.environ.get("SAATH_SNAPSHOT_DIR", "./data/snapshots")


def content_hash(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def latest_for_url(db: Session, url: str) -> ExternalFact | None:
    return db.scalars(
        select(ExternalFact).where(ExternalFact.url == url)
        .order_by(ExternalFact.fetched_at.desc())
    ).first()


def save_snapshot(db: Session, service_id: str, url: str, markdown: str,
                  excerpt: str, fetched_at: str) -> ExternalFact:
    h = content_hash(markdown or excerpt or url)
    path = ""
    try:
        os.makedirs(SNAPSHOT_DIR, exist_ok=True)
        path = os.path.join(SNAPSHOT_DIR, f"{h}.md")
        with open(path, "w", encoding="utf-8") as f:
            f.write(markdown or excerpt)
    except OSError:
        path = ""
    fact = ExternalFact(service_id=service_id, url=url, excerpt=excerpt[:500],
                        content_hash=h, snapshot_path=path, fetched_at=fetched_at)
    db.add(fact)
    db.flush()
    return fact
