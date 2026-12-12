from __future__ import annotations

import re
from urllib.parse import urlparse

from fastapi import HTTPException, status

GITHUB_USERNAME_RE = re.compile(r"^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$")
GITHUB_REPO_RE = re.compile(r"^[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+$")
LEETCODE_USERNAME_RE = re.compile(r"^[a-zA-Z0-9_-]{1,39}$")
LEETCODE_SLUG_RE = re.compile(r"^[a-zA-Z0-9-]+$")


def sanitize_external_url(url: str | None, *, allow_http: bool = False) -> str | None:
    """Allow only safe external HTTP(S) URLs to prevent scheme injection."""
    if not url:
        return None
    cleaned = str(url).strip()
    if not cleaned:
        return None
    parsed = urlparse(cleaned)
    allowed_schemes = ("https", "http") if allow_http else ("https",)
    if parsed.scheme.lower() not in allowed_schemes or not parsed.netloc:
        return None
    return cleaned


def resolve_allowed_username(
    requested: str | None,
    *,
    configured: str,
    allow_override: bool,
    pattern: re.Pattern[str],
    label: str,
) -> str:
    """Validate username format and enforce single-profile lock unless overrides are enabled."""
    target = (requested if requested is not None else configured).strip()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{label} username must not be empty.",
        )

    if requested is not None and not allow_override and target.lower() != configured.strip().lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Custom {label} username queries are disabled.",
        )

    if not pattern.fullmatch(target):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} username format.",
        )

    return target
