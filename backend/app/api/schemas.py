"""API contract. The Pydantic models here are the single source of truth (AD-5, AD-6)."""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, Field, StrictStr, model_validator

from app.analysis import AnalysisOutcome
from app.domain import Counts, DomainResult, ScoredRequirement, StatusCounts


class StatusResponse(BaseModel):
    demo: bool
    max_chars: int


class ExampleResponse(BaseModel):
    cv: str
    annonse: str


class AnalyzeRequest(BaseModel):
    cv: StrictStr
    annonse: StrictStr


class ValidationErrorItem(BaseModel):
    """One request-shape error; never carries the submitted `input` (AD-7)."""

    type: str
    loc: list[str | int]
    msg: str


class ValidationErrorResponse(BaseModel):
    detail: list[ValidationErrorItem]


class StatusCountsOut(BaseModel):
    must: int
    should: int
    total: int


class CountsOut(BaseModel):
    met: StatusCountsOut
    partial: StatusCountsOut
    missing: StatusCountsOut
    downgraded: int


def _text(value: str | None) -> bool:
    return value is not None and value.strip() != ""


class Requirement(BaseModel):
    text: str
    type: Literal["must", "should"]
    status: Literal["met", "partial", "missing"]
    quote: str | None
    hint: str | None
    downgraded: bool
    rejected_quote: str | None
    points: float
    points_max: float

    @model_validator(mode="after")
    def _check_invariants(self) -> Requirement:
        """AD-4 invariant table for quote / hint / downgraded / rejected_quote."""
        if self.status == "met":
            ok = (
                _text(self.quote)
                and self.hint is None
                and not self.downgraded
                and self.rejected_quote is None
            )
        elif self.status == "partial":
            ok = (
                _text(self.quote)
                and _text(self.hint)
                and not self.downgraded
                and self.rejected_quote is None
            )
        elif self.downgraded:
            ok = self.quote is None and self.hint is None and self.rejected_quote is not None
        else:
            ok = self.quote is None and _text(self.hint) and self.rejected_quote is None
        if not ok:
            raise ValueError("requirement violates the status invariant table")
        return self


class AnalysisResult(BaseModel):
    match_score: int
    potential_score: int | None
    show_good_match: bool
    points_achieved: float
    points_max: float
    requirements: list[Requirement]
    counts: CountsOut


class ResultResponse(BaseModel):
    outcome: Literal["result"]
    result: AnalysisResult


class MessageResponse(BaseModel):
    outcome: Literal[
        "empty_input",
        "text_too_long",
        "demo_requires_key",
        "no_requirements",
        "analysis_failed",
    ]


AnalyzeResponse = Annotated[ResultResponse | MessageResponse, Field(discriminator="outcome")]


def _status_counts(c: StatusCounts) -> StatusCountsOut:
    return StatusCountsOut(must=c.must, should=c.should, total=c.total)


def _counts(c: Counts) -> CountsOut:
    return CountsOut(
        met=_status_counts(c.met),
        partial=_status_counts(c.partial),
        missing=_status_counts(c.missing),
        downgraded=c.downgraded,
    )


def _requirement(s: ScoredRequirement) -> Requirement:
    r = s.requirement
    return Requirement(
        text=r.text,
        type=r.type,
        status=r.status,
        quote=r.quote,
        hint=r.hint,
        downgraded=r.downgraded,
        rejected_quote=r.rejected_quote,
        points=s.points,
        points_max=s.points_max,
    )


def _result(d: DomainResult) -> AnalysisResult:
    return AnalysisResult(
        match_score=d.match_score,
        potential_score=d.potential_score,
        show_good_match=d.show_good_match,
        points_achieved=d.points_achieved,
        points_max=d.points_max,
        requirements=[_requirement(s) for s in d.requirements],
        counts=_counts(d.counts),
    )


def to_response(outcome: AnalysisOutcome) -> ResultResponse | MessageResponse:
    """Map an analysis outcome to the wire contract; raises if a result is inconsistent."""
    if outcome.outcome == "result":
        if outcome.result is None:
            raise ValueError("result outcome without a result")
        return ResultResponse(outcome="result", result=_result(outcome.result))
    return MessageResponse(outcome=outcome.outcome)
