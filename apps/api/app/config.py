"""Environment config. Secrets come from env only — never committed."""
from __future__ import annotations

import base64
import os
import secrets
from functools import lru_cache

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

_DEFAULT_DEMO_CORS = (
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://127.0.0.1:8765",
    "http://localhost:8765",
    "https://tyson14-byte.github.io",
)


def _get(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


def _get_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return default
    return raw.strip().lower() in ("1", "true", "yes")


class Settings:
    """Read env at construction (not import) so tests/deploys can set it late."""

    def __init__(self) -> None:
        self.demo_mode: bool = _get_bool("DEMO_MODE", False)
        self.database_url: str = _get("DATABASE_URL", "sqlite:///./data/avience.db")
        self.olostep_api_key: str = _get("OLOSTEP_API_KEY")
        self.olostep_base_url: str = _get("OLOSTEP_BASE_URL", "https://api.olostep.com/v1")

        # Never fall back to a public webhook token outside demo mode.
        webhook_env = _get("OLOSTEP_WEBHOOK_TOKEN")
        self.olostep_webhook_token: str = webhook_env or ("demo-webhook-token" if self.demo_mode else "")

        # Voice/text AI assistant (optional, free tier is enough). Any of
        # AI_API_KEY / GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY
        # works; provider is inferred from the key prefix when not set.
        self.ai_api_key: str = (
            _get("AI_API_KEY") or _get("GEMINI_API_KEY")
            or _get("GROQ_API_KEY") or _get("OPENROUTER_API_KEY"))
        _prov = _get("AI_PROVIDER").lower()
        if not _prov and self.ai_api_key:
            if self.ai_api_key.startswith("AIza"):
                _prov = "gemini"
            elif self.ai_api_key.startswith("gsk_"):
                _prov = "groq"
            elif self.ai_api_key.startswith("sk-or-"):
                _prov = "openrouter"
            else:
                _prov = "gemini"
        self.ai_provider: str = _prov or "gemini"
        self.ai_model: str = _get("AI_MODEL")

        self.audit_private_key_b64: str = _get("AUDIT_PRIVATE_KEY_B64") or _get("AUDIT_PRIVATE_KEY")
        self.audit_public_key_pem: str = _get("AUDIT_PUBLIC_KEY")

        # Never fall back to a hardcoded session secret; fail fast outside demo mode.
        session_env = _get("SESSION_SECRET")
        if session_env:
            self.session_secret: str = session_env
        elif self.demo_mode:
            self.session_secret = secrets.token_hex(32)
        else:
            raise RuntimeError("SESSION_SECRET is required outside demo mode")

        # Optional token protecting /api/demo/* when DEMO_MODE=true on a public host.
        self.demo_admin_token: str = _get("DEMO_ADMIN_TOKEN")

        # Explicit CORS origin allowlist (empty = same-origin only outside demo mode).
        cors_raw = _get("CORS_ORIGINS")
        if cors_raw:
            self.cors_origins: list[str] = [o.strip().rstrip("/") for o in cors_raw.split(",") if o.strip() and o.strip() != "*"]
        elif self.demo_mode:
            self.cors_origins = list(_DEFAULT_DEMO_CORS)
        else:
            self.cors_origins = []

        # Only trust X-Forwarded-For when explicitly deployed behind a reverse proxy.
        self.trust_proxy_headers: bool = _get_bool("TRUST_PROXY_HEADERS", False)

        self.tz: str = _get("TZ", "Asia/Kolkata")
        self.scheduler_enabled: bool = _get_bool("SCHEDULER_ENABLED", True)
        self.port: int = int(_get("PORT", "8000") or "8000")

    @property
    def live_olostep(self) -> bool:
        return bool(self.olostep_api_key)

    @property
    def live_ai(self) -> bool:
        return bool(self.ai_api_key)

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
