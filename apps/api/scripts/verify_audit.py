"""Standalone audit-chain verifier.

Usage (from apps/api/, with DATABASE_URL pointing at the demo DB):
    python3 scripts/verify_audit.py
Exits 0 when the chain is valid, 1 when broken (prints broken_at seq).
"""
from __future__ import annotations

import sys

sys.path.insert(0, ".")  # apps/api on sys.path when run from there

from app.audit.chain import verify_chain  # noqa: E402
from app.db.engine import SessionLocal  # noqa: E402


def main() -> int:
    db = SessionLocal()
    try:
        result = verify_chain(db)
    finally:
        db.close()
    print(result)
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
