"""Fixture adapter (AD-2): replays a stored model answer from one envelope file."""

from __future__ import annotations

import json
from os import PathLike
from pathlib import Path

from app.llm.port import Extraction, ExtractionFailed, parse_extraction

_BOM = b"\xef\xbb\xbf"
_MODEL = "fixture"  # AD-7: the demo model name, also on failures


class FixtureExtractor:
    """Reads `{"stop_reason": str, "text": str}` from `path` on every call; no network."""

    def __init__(self, path: str | PathLike[str]) -> None:
        self.path = Path(path)

    def _read_envelope(self) -> dict:
        try:
            raw = self.path.read_bytes()
        except OSError:
            raise ExtractionFailed("invalid", model=_MODEL) from None
        if raw.startswith(_BOM):
            raise ExtractionFailed("invalid", model=_MODEL)
        try:
            envelope = json.loads(raw.decode("utf-8"))
        except ValueError, RecursionError:
            raise ExtractionFailed("invalid", model=_MODEL) from None
        if not (
            isinstance(envelope, dict)
            and isinstance(envelope.get("stop_reason"), str)
            and isinstance(envelope.get("text"), str)
        ):
            raise ExtractionFailed("invalid", model=_MODEL)
        return envelope

    def extract(self, cv: str, annonse: str) -> Extraction:
        envelope = self._read_envelope()
        if envelope["stop_reason"] != "end_turn":
            raise ExtractionFailed("stop_reason", model=_MODEL)
        try:
            result = parse_extraction(envelope["text"])
        except ExtractionFailed as e:
            raise ExtractionFailed(e.reason, e.usage, model=_MODEL) from None
        return Extraction(result=result, model=_MODEL, usage=None)
