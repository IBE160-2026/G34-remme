"""Requirement model and the domain result shape. Pure, immutable dataclasses."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

type RequirementType = Literal["must", "should"]
type RequirementStatus = Literal["met", "partial", "missing"]


@dataclass(frozen=True, slots=True)
class Requirement:
    text: str
    type: RequirementType
    status: RequirementStatus
    quote: str | None
    hint: str | None
    downgraded: bool = False
    rejected_quote: str | None = None


@dataclass(frozen=True, slots=True)
class StatusCounts:
    must: int
    should: int
    total: int


@dataclass(frozen=True, slots=True)
class Counts:
    met: StatusCounts
    partial: StatusCounts
    missing: StatusCounts
    downgraded: int


@dataclass(frozen=True, slots=True)
class ScoredRequirement:
    """A final requirement with its points; points are half-points / 2 (only .0 or .5)."""

    requirement: Requirement
    points: float
    points_max: float


@dataclass(frozen=True, slots=True)
class DomainResult:
    match_score: int
    potential_score: int | None
    show_good_match: bool
    points_achieved: float
    points_max: float
    requirements: tuple[ScoredRequirement, ...]
    counts: Counts
