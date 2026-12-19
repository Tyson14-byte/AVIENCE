"""Domain allowlist. Only these hosts may be searched/scraped via Olostep."""
from __future__ import annotations

from urllib.parse import urlparse

from ...errors import ApiError

ALLOWLIST = {
    "pharmacy": ["apollopharmacy.in", "medplus.in", "pharmeasy.in", "1mg.com"],
    "clinic": ["practo.com"],
    "hospital": ["narayanahealth.org", "manipalhospitals.com"],
    "transport": ["rapido.bike"],
}
ALL_DOMAINS = sorted({d for v in ALLOWLIST.values() for d in v})


def domains_for(category: str) -> list[str]:
    return ALLOWLIST.get(category.lower(), [])


def host_of(url: str) -> str:
    return (urlparse(url).hostname or "").lower().removeprefix("www.")


def is_allowed(url: str) -> bool:
    h = host_of(url)
    return any(h == d or h.endswith("." + d) for d in ALL_DOMAINS)


def require_allowed(url: str) -> None:
    if not is_allowed(url):
        raise ApiError("DOMAIN_NOT_ALLOWED",
                       f"Domain not in Olostep allowlist: {host_of(url)}", 422)
