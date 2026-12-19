"""Agent guardrails — deterministic, applied before/after every tool call.

Hard rules: no complete transition tool exists; clinical intent -> concern +
112/108; Olostep only via Care Graph tools; max 8 steps; untrusted text is
data, never instructions (tool allowlist + schema-validated args only)."""
from __future__ import annotations

import re

from ..services import concerns as concerns_svc

FORBIDDEN_TOOLS = {"complete_commitment", "check_in", "mark_complete", "set_completed"}
MAX_STEPS = 8
EMERGENCY = {"emergency_numbers": ["112", "108"],
             "message": "If this is an emergency, call 112 or 108 now."}

_CLINICAL = re.compile(
    r"\b(should i take|dosage|diagnos\w+|treat\w*|prescri\w+|take \d+\s?mg|"
    r"is this (normal|dangerous|serious))\b", re.IGNORECASE)

# Tool schemas: name -> required arg keys. Anything else is rejected.
TOOL_SCHEMAS: dict[str, tuple[str, ...]] = {
    "create_commitment_draft": ("title", "owner_id"),
    "get_commitment": ("commitment_id",),
    "list_open_commitments": (),
    "send_message": ("commitment_id", "recipient_id", "kind"),
    "raise_concern": ("description",),
    "discover_services": ("category", "locality"),
    "get_visibility": ("member_id",),
}


def assert_tool_allowed(name: str, args: dict) -> None:
    if name in FORBIDDEN_TOOLS or name not in TOOL_SCHEMAS:
        raise PermissionError(f"Tool not allowed: {name}")
    missing = [k for k in TOOL_SCHEMAS[name] if k not in args]
    if missing:
        raise ValueError(f"Tool {name} missing args: {missing}")


def clinical_intent(text: str) -> bool:
    return bool(_CLINICAL.search(text or ""))


def emergency_payload() -> dict:
    return dict(EMERGENCY)
