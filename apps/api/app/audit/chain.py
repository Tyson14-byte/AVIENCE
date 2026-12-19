"""Hash-chained, Ed25519-signed audit log.

Frozen formula (docs/api-contract.md):
  material = canonical_json({seq,prev_hash,actor_id,action,entity_type,entity_id,payload_hash,timestamp})
  entry_hash = SHA256(material); signature = Ed25519(entry_hash)
Genesis prev_hash = "0"*64. Payloads enter only as payload_hash — PHI never stored.
"""
from __future__ import annotations

import base64
import hashlib
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db.models import AuditEntry

GENESIS = "0" * 64
_KEY_CACHE: dict = {}


def _private_key():
    cache_key = id(get_settings())
    if cache_key not in _KEY_CACHE:
        _KEY_CACHE[cache_key] = get_settings().audit_private_key()
    return _KEY_CACHE[cache_key]


def canonical(material: dict) -> bytes:
    return json.dumps(material, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode()


def compute_hash(material: dict) -> str:
    return hashlib.sha256(canonical(material)).hexdigest()


def payload_hash(payload: dict) -> str:
    clean = {k: v for k, v in (payload or {}).items()
             if k not in ("health_notes", "description", "notes", "message")}
    return hashlib.sha256(canonical(clean)).hexdigest()


def sign(entry_hash_hex: str) -> str:
    sig = _private_key().sign(bytes.fromhex(entry_hash_hex))
    return base64.b64encode(sig).decode()


def public_key() -> object:
    return _private_key().public_key()


def append_entry(db: Session, *, circle_id: str, actor_id: str, action: str,
                 entity_type: str, entity_id: str, payload: dict | None,
                 timestamp: str) -> AuditEntry:
    """Append inside the caller's transaction (caller commits)."""
    last = db.scalars(select(AuditEntry).order_by(AuditEntry.seq.desc()).limit(1)).first()
    seq = (last.seq + 1) if last else 1
    prev = last.entry_hash if last else GENESIS
    ph = payload_hash(payload or {})
    material = {
        "seq": seq, "prev_hash": prev, "actor_id": actor_id, "action": action,
        "entity_type": entity_type, "entity_id": str(entity_id),
        "payload_hash": ph, "timestamp": timestamp,
    }
    entry_hash = compute_hash(material)
    entry = AuditEntry(
        seq=seq, circle_id=circle_id, actor_id=actor_id, action=action,
        entity_type=entity_type, entity_id=str(entity_id), payload_hash=ph,
        timestamp=timestamp, prev_hash=prev, entry_hash=entry_hash,
        signature=sign(entry_hash),
    )
    db.add(entry)
    db.flush()
    return entry


def entry_material(e: AuditEntry) -> dict:
    return {
        "seq": e.seq, "prev_hash": e.prev_hash, "actor_id": e.actor_id,
        "action": e.action, "entity_type": e.entity_type, "entity_id": e.entity_id,
        "payload_hash": e.payload_hash, "timestamp": e.timestamp,
    }


def verify_entries(entries: list[AuditEntry], pubkey=None) -> dict:
    """Pure verifier over materialised entries (also used by scripts/verify_audit.py)."""
    from cryptography.exceptions import InvalidSignature

    pk = pubkey or public_key()
    expected_prev = GENESIS
    broken_at = None
    for e in entries:
        hash_ok = compute_hash(entry_material(e)) == e.entry_hash
        link_ok = e.prev_hash == expected_prev
        sig_ok = True
        try:
            pk.verify(base64.b64decode(e.signature), bytes.fromhex(e.entry_hash))
        except (InvalidSignature, Exception):
            sig_ok = False
        if not (hash_ok and link_ok and sig_ok) and broken_at is None:
            broken_at = e.seq
        expected_prev = e.entry_hash
    return {"valid": broken_at is None, "checked": len(entries), "broken_at": broken_at}


def verify_chain(db: Session, pubkey=None) -> dict:
    entries = list(db.scalars(select(AuditEntry).order_by(AuditEntry.seq)).all())
    return verify_entries(entries, pubkey=pubkey)
