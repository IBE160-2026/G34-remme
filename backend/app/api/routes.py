"""HTTP routes."""

from fastapi import APIRouter, Request

from app.api.schemas import StatusResponse
from app.config import MAX_CHARS

router = APIRouter(prefix="/api")


@router.get("/status")
def get_status(request: Request) -> StatusResponse:
    return StatusResponse(demo=request.app.state.demo, max_chars=MAX_CHARS)
