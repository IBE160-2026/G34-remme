"""Recorded smoke answers from real Claude (story 2.2) through analyze(demo=False).

These pin the recorded answers and the pipeline; they are not proof of model behaviour
(that evidence is the smoke record in the architecture memlog). No network calls.
"""

import json
import re
from pathlib import Path

import pytest

from app.analysis import AnalysisOutcome, analyze
from app.llm.fixture_adapter import FixtureExtractor

FIXTURES = Path(__file__).resolve().parent / "fixtures"
SMOKE = FIXTURES / "smoke"

NORWEGIAN = {"og", "er", "om", "ikke", "ingenting", "med", "bør", "nevner", "cv-en", "til"}
ENGLISH = {"the", "and", "is", "with", "about", "nothing", "only", "your", "has", "of"}


def _texts(name: str) -> tuple[str, str]:
    cv_name, ad_name = {
        "smoke_no.json": ("cv_no.txt", "annonse_no.txt"),
        "smoke_en.json": ("cv_en.txt", "annonse_en.txt"),
        "smoke_no_requirements.json": ("cv_no.txt", "annonse_tom.txt"),
    }[name]
    return (
        (SMOKE / cv_name).read_text(encoding="utf-8"),
        (SMOKE / ad_name).read_text(encoding="utf-8"),
    )


def _run(name: str) -> AnalysisOutcome:
    cv, annonse = _texts(name)
    return analyze(cv, annonse, demo=False, extractor=FixtureExtractor(FIXTURES / name))


def _recorded(name: str) -> list[dict]:
    envelope = json.loads((FIXTURES / name).read_bytes().decode("utf-8"))
    assert envelope["stop_reason"] == "end_turn"
    return json.loads(envelope["text"])["requirements"]


def _words(text: str) -> set[str]:
    return set(re.findall(r"[\w-]+", text.lower()))


@pytest.mark.parametrize(
    ("name", "language"), [("smoke_no.json", NORWEGIAN), ("smoke_en.json", ENGLISH)]
)
def test_smoke_pair_gives_clean_result(name: str, language: set[str]) -> None:
    out = _run(name)
    assert out.outcome == "result"
    assert out.result is not None
    assert out.result.counts.downgraded == 0
    other = ENGLISH if language is NORWEGIAN else NORWEGIAN
    for scored in out.result.requirements:
        req = scored.requirement
        assert not req.downgraded
        if req.status in ("partial", "missing"):
            assert req.hint and req.hint.strip()
            words = _words(req.hint)
            assert words & language, req.hint
            assert len(words & language) > len(words & other), req.hint
        else:
            assert req.hint is None
        if req.status in ("met", "partial"):
            assert req.quote
        else:
            assert req.quote is None


def test_smoke_no_requirements() -> None:
    out = _run("smoke_no_requirements.json")
    assert out.outcome == "no_requirements"
    assert out.result is None
    assert _recorded("smoke_no_requirements.json") == []


def test_smoke_quotes_are_verbatim_in_cv() -> None:
    for name in ("smoke_no.json", "smoke_en.json"):
        cv, _ = _texts(name)
        for req in _recorded(name):
            if req["status"] in ("met", "partial"):
                assert req["quote"] in cv


def test_smoke_no_follows_ad_order_types_and_numbers() -> None:
    reqs = _recorded("smoke_no.json")
    _, annonse = _texts("smoke_no.json")
    texts = [r["text"] for r in reqs]
    # Ad order: every requirement appears in the ad (case aside), in the same order.
    positions = [annonse.lower().index(t.lower()) for t in texts]
    assert positions == sorted(positions)
    # The three requirements under "Krav:" are must, the rest should.
    assert [r["type"] for r in reqs] == ["must"] * 3 + ["should"] * 3
    # Either-or is one requirement.
    assert sum("Java eller Kotlin" in t for t in texts) == 1
    assert not any(t.strip() in ("Erfaring med Java", "Erfaring med Kotlin") for t in texts)
    # The unmarked requirement is should.
    kafka = [r for r in reqs if "Kafka" in r["text"]]
    assert len(kafka) == 1 and kafka[0]["type"] == "should"
    # The number in the requirement is kept.
    assert any("3 år" in t for t in texts)


def test_smoke_en_follows_ad_order_types_and_numbers() -> None:
    reqs = _recorded("smoke_en.json")
    _, annonse = _texts("smoke_en.json")
    texts = [r["text"] for r in reqs]
    positions = [annonse.lower().index(t.lower()) for t in texts]
    assert positions == sorted(positions)
    assert [r["type"] for r in reqs] == ["must"] * 3 + ["should"] * 2
    assert sum("React or Vue" in t for t in texts) == 1
    assert any("5 years" in t for t in texts)
