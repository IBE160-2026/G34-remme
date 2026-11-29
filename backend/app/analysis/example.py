"""Demo example data (AD-3): loaded once, compared after `\r\n` -> `\n` only."""

from __future__ import annotations

from functools import cache
from pathlib import Path

EXAMPLE_DIR = Path(__file__).resolve().parents[1] / "fixtures" / "example"


def _read(name: str) -> str:
    return (EXAMPLE_DIR / name).read_bytes().decode("utf-8")


@cache
def load_example() -> tuple[str, str]:
    """Return `(cv, annonse)` exactly as stored (UTF-8, LF)."""
    return _read("cv.txt"), _read("annonse.txt")


def _lf(s: str) -> str:
    return s.replace("\r\n", "\n")


def is_example(cv: str, annonse: str) -> bool:
    example_cv, example_annonse = load_example()
    return _lf(cv) == _lf(example_cv) and _lf(annonse) == _lf(example_annonse)
