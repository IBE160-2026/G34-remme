"""Quote check (AD-4 step 5): a quote must appear verbatim in the CV, modulo whitespace."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable
from dataclasses import replace

from app.domain.model import Requirement

_WHITESPACE = re.compile(r"\s+")


def normalize(s: str) -> str:
    """NFC-normalize, collapse every whitespace run to one space, and strip."""
    return _WHITESPACE.sub(" ", unicodedata.normalize("NFC", s)).strip()


def _check_normalized(req: Requirement, normalized_cv: str) -> Requirement:
    if req.status not in ("met", "partial"):
        return req
    if req.quote is not None and normalize(req.quote) in normalized_cv:
        return req
    return replace(
        req,
        status="missing",
        quote=None,
        hint=None,
        downgraded=True,
        rejected_quote=req.quote,
    )


def check_quote(req: Requirement, cv: str) -> Requirement:
    """Downgrade a met/partial requirement to missing when its quote is not in the CV."""
    return _check_normalized(req, normalize(cv))


def check_quotes(reqs: Iterable[Requirement], cv: str) -> list[Requirement]:
    """Quote-check every requirement, normalizing the CV only once."""
    normalized_cv = normalize(cv)
    return [_check_normalized(req, normalized_cv) for req in reqs]
