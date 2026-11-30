"""LLM port (AD-2): the extraction contract shared by every adapter, and its validator."""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Literal, Protocol

from pydantic import BaseModel, ConfigDict, ValidationError

REASONS = frozenset({"timeout", "api_error", "stop_reason", "refusal", "invalid"})

type FailureReason = Literal["timeout", "api_error", "stop_reason", "refusal", "invalid"]


class ExtractedRequirement(BaseModel):
    """One requirement as the model reports it, in the ad's order."""

    model_config = ConfigDict(strict=True, extra="ignore", frozen=True)

    text: str
    type: Literal["must", "should"]
    status: Literal["met", "partial", "missing"]
    quote: str | None
    hint: str | None


class ExtractionResult(BaseModel):
    """The model's structured answer. Never contains scores, points, order or counts."""

    model_config = ConfigDict(strict=True, extra="ignore", frozen=True)

    requirements: list[ExtractedRequirement]


@dataclass(frozen=True, slots=True)
class ModelUsage:
    """Tokens one model used within a call (one `usage.iterations` entry)."""

    model: str
    input_tokens: int
    output_tokens: int


@dataclass(frozen=True, slots=True)
class Usage:
    """Token totals for one call; `by_model` holds the per-iteration parts when reported."""

    input_tokens: int
    output_tokens: int
    by_model: tuple[ModelUsage, ...] = ()


@dataclass(frozen=True, slots=True)
class Extraction:
    result: ExtractionResult
    model: str
    usage: Usage | None


class ExtractionFailed(Exception):
    """Raised by an adapter when no usable extraction exists. Carries no content."""

    def __init__(
        self, reason: str, usage: Usage | None = None, *, model: str | None = None
    ) -> None:
        if reason not in REASONS:
            raise ValueError(f"unknown extraction failure reason: {reason!r}")
        super().__init__(reason)
        self.reason: FailureReason = reason  # type: ignore[assignment]
        self.usage = usage
        self.model = model  # for the log line only; never part of the message


class RequirementExtractor(Protocol):
    def extract(self, cv: str, annonse: str) -> Extraction: ...


def _blank(value: str | None) -> bool:
    return value is None or value.strip() == ""


def _normalized(req: ExtractedRequirement) -> ExtractedRequirement:
    """Validate the per-status rules and drop fields the status does not use."""
    if req.text.strip() == "":
        raise ExtractionFailed("invalid")
    if req.status in ("met", "partial") and _blank(req.quote):
        raise ExtractionFailed("invalid")
    if req.status in ("partial", "missing") and _blank(req.hint):
        raise ExtractionFailed("invalid")
    updates: dict[str, None] = {}
    if req.status == "missing" and req.quote is not None:
        updates["quote"] = None
    if req.status == "met" and req.hint is not None:
        updates["hint"] = None
    return req.model_copy(update=updates) if updates else req


def parse_extraction(text: str) -> ExtractionResult:
    """Parse and validate the model's raw JSON text; raise ExtractionFailed("invalid")."""
    if not isinstance(text, str):
        raise ExtractionFailed("invalid")
    try:
        data = json.loads(text)
    except ValueError, RecursionError:
        raise ExtractionFailed("invalid") from None
    if not isinstance(data, dict):
        raise ExtractionFailed("invalid")
    try:
        parsed = ExtractionResult.model_validate(data)
    except ValidationError, RecursionError:
        raise ExtractionFailed("invalid") from None
    return ExtractionResult(requirements=[_normalized(r) for r in parsed.requirements])
