"""Placeholder extractor for real mode until the Anthropic adapter exists (story 2.1)."""

from __future__ import annotations

from app.llm.port import Extraction, ExtractionFailed


class UnconfiguredExtractor:
    """Always fails with `api_error`; constructs no client and makes no network call."""

    def extract(self, cv: str, annonse: str) -> Extraction:
        raise ExtractionFailed("api_error")
