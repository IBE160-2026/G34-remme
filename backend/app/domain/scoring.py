"""Integer half-point scoring (AD-4 steps 6-7). No float arithmetic, no round()."""

from __future__ import annotations

from collections.abc import Sequence

from app.domain.model import Requirement

HALF_POINTS: dict[str, dict[str, int]] = {
    "must": {"met": 4, "partial": 2, "missing": 0},
    "should": {"met": 2, "partial": 1, "missing": 0},
}
HALF_POINTS_MAX: dict[str, int] = {"must": 4, "should": 2}


def half_points(req: Requirement) -> int:
    return HALF_POINTS[req.type][req.status]


def half_points_max(req: Requirement) -> int:
    return HALF_POINTS_MAX[req.type]


def score_from_half_points(a2: int, m2: int) -> int:
    """Percentage a2/m2 rounded half up to a whole number: (200*a2 + m2) // (2*m2)."""
    if m2 <= 0:
        raise ValueError("maximum half-points must be positive")
    return (200 * a2 + m2) // (2 * m2)


def _require_non_empty(reqs: Sequence[Requirement]) -> None:
    if not reqs:
        raise ValueError("cannot score an empty requirement list")


def match_score(reqs: Sequence[Requirement]) -> int:
    _require_non_empty(reqs)
    a2 = sum(half_points(r) for r in reqs)
    m2 = sum(half_points_max(r) for r in reqs)
    return score_from_half_points(a2, m2)


def potential_score(reqs: Sequence[Requirement]) -> int | None:
    """Score with partial counted as met.

    None when there is no partial requirement or when it equals match_score.
    """
    _require_non_empty(reqs)
    if not any(r.status == "partial" for r in reqs):
        return None
    a2 = sum(HALF_POINTS[r.type]["met" if r.status == "partial" else r.status] for r in reqs)
    m2 = sum(half_points_max(r) for r in reqs)
    potential = score_from_half_points(a2, m2)
    return None if potential == match_score(reqs) else potential
