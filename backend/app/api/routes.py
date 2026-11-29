"""HTTP routes."""

import json
import logging
import time

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse

from app.analysis import AnalysisOutcome, analyze
from app.analysis.example import load_example
from app.api.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ExampleResponse,
    MessageResponse,
    StatusResponse,
    ValidationErrorResponse,
    to_response,
)
from app.config import MAX_CHARS

router = APIRouter(prefix="/api")
logger = logging.getLogger("app")


@router.get("/status")
def get_status(request: Request) -> StatusResponse:
    return StatusResponse(demo=request.app.state.demo, max_chars=MAX_CHARS)


@router.get("/example", responses={404: {"description": "Not in demo mode"}})
def get_example(request: Request) -> ExampleResponse:
    if not request.app.state.demo:
        raise HTTPException(status_code=404)
    cv, annonse = load_example()
    return ExampleResponse(cv=cv, annonse=annonse)


def _log(outcome: str, start: float, analysis: AnalysisOutcome | None, error: Exception | None):
    """One JSON line per analysis (AD-7): never cv, annonse, quotes, hints or model output."""
    model = analysis.model if analysis is not None else None
    usage = analysis.usage if analysis is not None else None
    record: dict = {
        "event": "analysis",
        "outcome": outcome,
        "duration_ms": round((time.perf_counter() - start) * 1000),
        "model": model,
        "tokens": {
            "input": usage.input_tokens if usage is not None else None,
            "output": usage.output_tokens if usage is not None else None,
        },
    }
    if error is not None:
        record["error"] = type(error).__name__
    elif analysis is not None and analysis.error_type is not None:
        record["error"] = analysis.error_type
        if analysis.reason is not None:
            record["reason"] = analysis.reason
    logger.info(json.dumps(record))


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    responses={422: {"model": ValidationErrorResponse, "description": "Wrong request shape"}},
)
def post_analyze(body: AnalyzeRequest, request: Request) -> JSONResponse:
    start = time.perf_counter()
    analysis: AnalysisOutcome | None = None
    error: Exception | None = None
    try:
        analysis = analyze(
            body.cv,
            body.annonse,
            demo=request.app.state.demo,
            extractor=request.app.state.extractor,
        )
        content = to_response(analysis).model_dump(mode="json")
    except Exception as e:  # mapping/validation failure: never a partial result
        error = e
        content = MessageResponse(outcome="analysis_failed").model_dump(mode="json")
    _log(content["outcome"], start, analysis, error)
    return JSONResponse(content=content)
