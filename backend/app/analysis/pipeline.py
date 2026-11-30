"""The analysis use case (AD-4): fixed step order, stops at the first outcome."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from app.analysis.example import is_example
from app.config import MAX_CHARS
from app.domain import DomainResult, Requirement, evaluate
from app.llm.port import ExtractionFailed, RequirementExtractor, Usage

type Outcome = Literal[
    "result",
    "empty_input",
    "text_too_long",
    "demo_requires_key",
    "no_requirements",
    "analysis_failed",
]


@dataclass(frozen=True, slots=True)
class AnalysisOutcome:
    """Outcome of one analysis. `result` is set only when `outcome == "result"`.

    `model`, `usage`, `error_type` and `reason` exist for logging only (AD-7).
    """

    outcome: Outcome
    result: DomainResult | None = None
    model: str | None = None
    usage: Usage | None = None
    error_type: str | None = None
    reason: str | None = None


def _failed(e: Exception, model: str | None = None, usage: Usage | None = None) -> AnalysisOutcome:
    reason = e.reason if isinstance(e, ExtractionFailed) else None
    if isinstance(e, ExtractionFailed):
        usage = e.usage
        if e.model is not None:
            model = e.model
    return AnalysisOutcome(
        outcome="analysis_failed",
        model=model,
        usage=usage,
        error_type=type(e).__name__,
        reason=reason,
    )


def analyze(
    cv: str, annonse: str, *, demo: bool, extractor: RequirementExtractor
) -> AnalysisOutcome:
    # Step 1: empty, then too long (raw code points, no normalization).
    if cv.strip() == "" or annonse.strip() == "":
        return AnalysisOutcome(outcome="empty_input")
    if len(cv) > MAX_CHARS or len(annonse) > MAX_CHARS:
        return AnalysisOutcome(outcome="text_too_long")

    # Step 2: in demo mode only the example texts give a result.
    try:
        if demo and not is_example(cv, annonse):
            return AnalysisOutcome(outcome="demo_requires_key")
    except Exception as e:
        return _failed(e)

    # Step 3: extraction (validated by the adapter through parse_extraction).
    try:
        extraction = extractor.extract(cv, annonse)
    except Exception as e:
        return _failed(e)

    # Step 4: zero requirements.
    if not extraction.result.requirements:
        return AnalysisOutcome(
            outcome="no_requirements", model=extraction.model, usage=extraction.usage
        )

    # Steps 5-9: quote check, score, potential score, sort, Good match, counts.
    try:
        requirements = [
            Requirement(text=r.text, type=r.type, status=r.status, quote=r.quote, hint=r.hint)
            for r in extraction.result.requirements
        ]
        result = evaluate(requirements, cv)
    except Exception as e:
        return _failed(e, model=extraction.model, usage=extraction.usage)

    return AnalysisOutcome(
        outcome="result", result=result, model=extraction.model, usage=extraction.usage
    )
