"""Sorting, Good-match flag, counts and the composing entry point (AD-4 steps 5-9)."""

from __future__ import annotations

from collections.abc import Iterable, Sequence

from app.domain.model import (
    Counts,
    DomainResult,
    Requirement,
    ScoredRequirement,
    StatusCounts,
)
from app.domain.quotes import check_quotes
from app.domain.scoring import half_points, half_points_max, match_score, potential_score

GOOD_MATCH_THRESHOLD = 90

_STATUS_RANK = {"met": 0, "partial": 1, "missing": 2}
_TYPE_RANK = {"must": 0, "should": 1}


def sort_requirements(reqs: Iterable[Requirement]) -> list[Requirement]:
    """Stable sort: met -> partial -> missing, must before should; model order otherwise."""
    return sorted(reqs, key=lambda r: (_STATUS_RANK[r.status], _TYPE_RANK[r.type]))


def show_good_match(score: int) -> bool:
    return score >= GOOD_MATCH_THRESHOLD


def _status_counts(reqs: Sequence[Requirement], status: str) -> StatusCounts:
    must = sum(1 for r in reqs if r.status == status and r.type == "must")
    should = sum(1 for r in reqs if r.status == status and r.type == "should")
    return StatusCounts(must=must, should=should, total=must + should)


def count_requirements(reqs: Sequence[Requirement]) -> Counts:
    return Counts(
        met=_status_counts(reqs, "met"),
        partial=_status_counts(reqs, "partial"),
        missing=_status_counts(reqs, "missing"),
        downgraded=sum(1 for r in reqs if r.downgraded),
    )


def evaluate(requirements: Sequence[Requirement], cv: str) -> DomainResult:
    """Run quote check, score, potential score, sort, Good-match flag and counts, in order.

    Every derived value comes from the same post-check list. Raises ValueError on an
    empty list; the caller maps zero requirements to its own outcome first.
    """
    if not requirements:
        raise ValueError("cannot evaluate an empty requirement list")
    checked = check_quotes(requirements, cv)
    score = match_score(checked)
    potential = potential_score(checked)
    ordered = sort_requirements(checked)
    # half-points / 2 is exact in binary floating point, so only .0/.5 values appear.
    scored = tuple(
        ScoredRequirement(
            requirement=r, points=half_points(r) / 2, points_max=half_points_max(r) / 2
        )
        for r in ordered
    )
    return DomainResult(
        match_score=score,
        potential_score=potential,
        show_good_match=show_good_match(score),
        points_achieved=sum(half_points(r) for r in ordered) / 2,
        points_max=sum(half_points_max(r) for r in ordered) / 2,
        requirements=scored,
        counts=count_requirements(ordered),
    )
