"""Pure domain core: requirement model, quote check, scoring, sorting and counts. No I/O."""

from app.domain.model import (
    Counts,
    DomainResult,
    Requirement,
    RequirementStatus,
    RequirementType,
    ScoredRequirement,
    StatusCounts,
)
from app.domain.quotes import check_quote, check_quotes, normalize
from app.domain.results import count_requirements, evaluate, show_good_match, sort_requirements
from app.domain.scoring import (
    half_points,
    half_points_max,
    match_score,
    potential_score,
    score_from_half_points,
)

__all__ = [
    "Counts",
    "DomainResult",
    "Requirement",
    "RequirementStatus",
    "RequirementType",
    "ScoredRequirement",
    "StatusCounts",
    "check_quote",
    "check_quotes",
    "count_requirements",
    "evaluate",
    "half_points",
    "half_points_max",
    "match_score",
    "normalize",
    "potential_score",
    "score_from_half_points",
    "show_good_match",
    "sort_requirements",
]
