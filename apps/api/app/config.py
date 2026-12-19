"""Environment config. Secrets come from env only — never committed."""
from __future__ import annotations

import base64
import os
from functools import lru_cache

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey


def _get(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


class Settings:
    """Read env at construction (not import) so tests/deploys can set it late."""

    def __init__(self) -> None:
        self.database_url: str = _get("DATABASE_URL", "sqlite:///./data/saath.db")
        self.olostep_api_key: str = _get("OLOSTEP_API_KEY")
        self.olostep_base_url: str = _get("OLOSTEP_BASE_URL", "https://api.olostep.com/v1")
        self.olostep_webhook_token: str = _get("OLOSTEP_WEBHOOK_TOKEN", "demo-webhook-token")
        self.audit_private_key_b64: str = _get("AUDIT_PRIVATE_KEY_B64") or _get("AUDIT_PRIVATE_KEY")
        self.audit_public_key_pem: str = _get("AUDIT_PUBLIC_KEY")
        self.session_secret: str = _get("SESSION_SECRET", "dev-only-change-me-saath-session-secret")
        self.demo_mode: bool = _get("DEMO_MODE", "true").lower() in ("1", "true", "yes")
        self.tz: str = _get("TZ", "Asia/Kolkata")
        self.scheduler_enabled: bool = _get("SCHEDULER_ENABLED", "true").lower() in ("1", "true", "yes")
        self.port: int = int(_get("PORT", "8000") or "8000")

    @property
    def live_olostep(self) -> bool:
        return bool(self.olostep_api_key)

    def audit_private_key(self) -> Ed25519PrivateKey:
        """Load Ed25519 private key from env.

        Accepts: PEM text, base64 PKCS8 DER, or base64 of the raw 32-byte seed.
        Dev/demo fallback: deterministic throwaway key so local runs work with
        zero setup (matches keys/audit_public.pem). Production must set
        AUDIT_PRIVATE_KEY_B64.
        """
        raw = self.audit_private_key_b64
        if raw:
            if "BEGIN" in raw:
                return Ed25519PrivateKey.from_private_bytes(_pem_to_seed(raw))
            der = base64.b64decode(raw)
            if len(der) == 32:  # raw seed, not PKCS8-wrapped
                return Ed25519PrivateKey.from_private_bytes(der)
            from cryptography.hazmat.primitives import serialization

            return serialization.load_der_private_key(der, password=None)
        if not self.demo_mode:
            raise RuntimeError("AUDIT_PRIVATE_KEY_B64 is required outside demo mode")
        return Ed25519PrivateKey.from_private_bytes(b"\x5a" * 31 + b"\x01")  # dev only


def _pem_to_seed(pem: str) -> bytes:
    body = "".join(
        line for line in pem.splitlines() if "-----" not in line).strip()
    der = base64.b64decode(body)
    # PKCS8 wrapper: strip the fixed Ed25519 prefix to get the 32-byte seed.
    seed = der[-32:]
    return seed


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
