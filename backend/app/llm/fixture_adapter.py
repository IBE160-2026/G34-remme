"""Fixture adapter (AD-2): replays a stored model answer from one envelope file."""

from __future__ import annotations

import json
from os import PathLike
from pathlib import Path

from app.llm.port import Extraction, ExtractionFailed, parse_extraction

_BOM = b"\xef\xbb\xbf"


class FixtureExtractor:
    """Reads `{"stop_reason": str, "text": str}` from `path` on every call; no network."""

    def __init__(self, path: str | PathLike[str]) -> None:
        self.path = Path(path)

    def _read_envelope(self) -> dict:
        try:
            raw = self.path.read_bytes()
        except OSError:
            raise ExtractionFailed("invalid") from None
        if raw.startswith(_BOM):
            raise ExtractionFailed("invalid")
        try:
            envelope = json.loads(raw.decode("utf-8"))
        except ValueError, RecursionError:
            raise ExtractionFailed("invalid") from None
        if not (
            isinstance(envelope, dict)
            and isinstance(envelope.get("stop_reason"), str)
            and isinstance(envelope.get("text"), str)
        ):
            raise ExtractionFailed("invalid")
        return envelope

    def extract(self, cv: str, annonse: str) -> Extraction:
        envelope = self._read_envelope()
        if envelope["stop_reason"] != "end_turn":
            raise ExtractionFailed("stop_reason")
        return Extraction(result=parse_extraction(envelope["text"]), model="fixture", usage=None)
