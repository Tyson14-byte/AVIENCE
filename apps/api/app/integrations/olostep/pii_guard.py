"""PII guard: Olostep queries/URLs must never carry names, phones, conditions, or IDs.
Scraped content is untrusted data; queries are category+locality only."""
from __future__ import annotations

import re

from ...errors import ApiError

_PATTERNS = [
    (r"\+?\d[\d\s\-]{8,}\d", "phone/number-like token"),
    (r"\b\d{12}\b", "12-digit ID"),
    (r"\b[\w.+-]+@[\w-]+\.[\w.]+\b", "email"),
    (r"\b(19|20)\d{2}[-/](19|20)\d{2}\b", "ID-like"),
]
_CONDITIONS = ("diabetes", "cancer", "bp", "blood pressure", "hypertension", "dementia",
               "alzheimer", "parkinson", "asthma", "copd", "arthritis", "patient", "prescription for")
_TITLES = re.compile(r"\b(mr|mrs|ms|miss|dr|doctor|shri|smt)\.? [A-Z]", re.IGNORECASE)


def assert_no_pii(text: str) -> None:
    if not text:
        return
    for pat, label in _PATTERNS:
        if re.search(pat, text):
            raise ApiError("PII_REJECTED", f"Olostep input rejected: contains {label}", 422)
    low = text.lower()
    if any(c in low for c in _CONDITIONS):
        raise ApiError("PII_REJECTED", "Olostep input rejected: contains a health condition", 422)
    if _TITLES.search(text):
        raise ApiError("PII_REJECTED", "Olostep input rejected: contains a person title/name", 422)


def assert_no_pii_in_url(url: str) -> None:
    assert_no_pii(url.replace("://", " "))
