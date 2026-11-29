"""API contract. The Pydantic models here are the single source of truth."""

from pydantic import BaseModel


class StatusResponse(BaseModel):
    demo: bool
    max_chars: int
