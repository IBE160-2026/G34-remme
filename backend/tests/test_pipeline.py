import json
from pathlib import Path

import pytest

from app.analysis import AnalysisOutcome, analyze
from app.analysis.example import EXAMPLE_DIR, is_example, load_example
from app.config import MAX_CHARS
from app.llm.fixture_adapter import FixtureExtractor
from app.llm.port import Extraction, ExtractionFailed, ExtractionResult, Usage

FIXTURES = Path(__file__).resolve().parent / "fixtures"
CV = "Profil\nFem års erfaring med Python.\nGrunnleggende SQL fra studiet.\n"
ANNONSE = "Vi søker en utvikler med Python og SQL."
EXAMPLE_RESPONSE = EXAMPLE_DIR / "response.json"


class SpyExtractor:
    def __init__(self, inner=None) -> None:
        self.calls = 0
        self.inner = inner

    def extract(self, cv: str, annonse: str) -> Extraction:
        self.calls += 1
        if self.inner is None:
            return Extraction(result=ExtractionResult(requirements=[]), model="spy", usage=None)
        return self.inner.extract(cv, annonse)


class RaisingExtractor:
    def __init__(self, exc: Exception) -> None:
        self.exc = exc

    def extract(self, cv: str, annonse: str) -> Extraction:
        raise self.exc


def _run(name: str, cv: str = CV) -> AnalysisOutcome:
    return analyze(cv, ANNONSE, demo=False, extractor=FixtureExtractor(FIXTURES / name))


# --- step order -------------------------------------------------------------


@pytest.mark.parametrize(
    ("cv", "annonse"), [("", ANNONSE), (CV, ""), ("   ", ANNONSE), (CV, "\n\t "), ("", "")]
)
def test_empty_input(cv: str, annonse: str) -> None:
    spy = SpyExtractor()
    assert analyze(cv, annonse, demo=False, extractor=spy).outcome == "empty_input"
    assert spy.calls == 0


def test_empty_wins_over_too_long() -> None:
    spy = SpyExtractor()
    out = analyze("", "x" * (MAX_CHARS + 1), demo=True, extractor=spy)
    assert out.outcome == "empty_input"
    assert spy.calls == 0


def test_too_long_wins_over_demo_check() -> None:
    spy = SpyExtractor()
    out = analyze("x" * (MAX_CHARS + 1), ANNONSE, demo=True, extractor=spy)
    assert out.outcome == "text_too_long"
    assert spy.calls == 0


@pytest.mark.parametrize(
    ("length", "outcome"),
    [
        (MAX_CHARS - 1, "no_requirements"),
        (MAX_CHARS, "no_requirements"),
        (MAX_CHARS + 1, "text_too_long"),
    ],
)
@pytest.mark.parametrize("field", ["cv", "annonse"])
def test_length_bounds(length: int, outcome: str, field: str) -> None:
    text = "a" * length
    cv, annonse = (text, ANNONSE) if field == "cv" else (CV, text)
    assert analyze(cv, annonse, demo=False, extractor=SpyExtractor()).outcome == outcome


def test_emoji_counts_as_one_code_point() -> None:
    text = "😀" * MAX_CHARS
    assert len(text.encode("utf-16-le")) // 2 > MAX_CHARS
    out = analyze(text, text, demo=False, extractor=SpyExtractor())
    assert out.outcome == "no_requirements"


# --- demo -------------------------------------------------------------------


def test_example_files_load() -> None:
    cv, annonse = load_example()
    assert cv.strip() and annonse.strip()
    assert "\r" not in cv + annonse


@pytest.mark.parametrize("crlf", [False, True])
def test_demo_example_gives_result(crlf: bool) -> None:
    cv, annonse = load_example()
    if crlf:
        cv, annonse = cv.replace("\n", "\r\n"), annonse.replace("\n", "\r\n")
    assert is_example(cv, annonse)
    out = analyze(cv, annonse, demo=True, extractor=FixtureExtractor(EXAMPLE_RESPONSE))
    assert out.outcome == "result"
    assert out.model == "fixture"
    assert out.usage is None
    assert out.result is not None
    assert out.result.counts.downgraded == 1
    statuses = {s.requirement.status for s in out.result.requirements}
    assert statuses == {"met", "partial", "missing"}


def _edits(text: str) -> list[str]:
    return [
        text + " ",
        " " + text,
        text[:-1],
        text[:10] + "X" + text[11:],
        text[:10] + " " + text[11:],
        text.replace("\n", "\r", 1),
        text.upper(),
    ]


@pytest.mark.parametrize("field", ["cv", "annonse"])
def test_demo_edited_text_requires_key(field: str) -> None:
    cv, annonse = load_example()
    for edited in _edits(cv if field == "cv" else annonse):
        args = (edited, annonse) if field == "cv" else (cv, edited)
        spy = SpyExtractor()
        assert analyze(*args, demo=True, extractor=spy).outcome == "demo_requires_key"
        assert spy.calls == 0


def test_demo_other_text_requires_key() -> None:
    spy = SpyExtractor()
    assert analyze(CV, ANNONSE, demo=True, extractor=spy).outcome == "demo_requires_key"
    assert spy.calls == 0


def test_non_demo_does_not_check_example() -> None:
    spy = SpyExtractor()
    analyze(CV, ANNONSE, demo=False, extractor=spy)
    assert spy.calls == 1


# --- every test fixture through analyze(demo=False) -------------------------


@pytest.mark.parametrize(
    ("name", "outcome", "reason"),
    [
        ("valid.json", "result", None),
        ("missing_field.json", "analysis_failed", "invalid"),
        ("unknown_status.json", "analysis_failed", "invalid"),
        ("empty_quote.json", "analysis_failed", "invalid"),
        ("empty_hint.json", "analysis_failed", "invalid"),
        ("fabricated_quote.json", "result", None),
        ("zero_requirements.json", "no_requirements", None),
        ("stop_max_tokens.json", "analysis_failed", "stop_reason"),
        ("stray_fields.json", "result", None),
    ],
)
def test_fixture_outcomes(name: str, outcome: str, reason: str | None) -> None:
    out = _run(name)
    assert out.outcome == outcome
    assert out.reason == reason
    if outcome == "analysis_failed":
        assert out.error_type == "ExtractionFailed"
        assert out.result is None
        assert out.model == "fixture"
    else:
        assert out.error_type is None
        assert out.model == "fixture"
    assert (out.result is not None) == (outcome == "result")


def test_fixture_files_cover_every_test_fixture() -> None:
    names = {p.name for p in FIXTURES.glob("*.json")}
    assert names == {
        "valid.json",
        "missing_field.json",
        "unknown_status.json",
        "empty_quote.json",
        "empty_hint.json",
        "fabricated_quote.json",
        "zero_requirements.json",
        "stop_max_tokens.json",
        "stray_fields.json",
        "smoke_no.json",
        "smoke_en.json",
        "smoke_no_requirements.json",
        "smoke_worst_case.json",
    }


def test_valid_fixture_result() -> None:
    result = _run("valid.json").result
    assert result is not None
    assert result.counts.downgraded == 0
    assert [s.requirement.status for s in result.requirements] == ["met", "partial", "missing"]


def test_fabricated_quote_is_downgraded() -> None:
    result = _run("fabricated_quote.json").result
    assert result is not None
    assert result.counts.downgraded == 1
    downgraded = [s.requirement for s in result.requirements if s.requirement.downgraded]
    assert len(downgraded) == 1
    assert downgraded[0].status == "missing"
    assert downgraded[0].rejected_quote == "Scrum master i tre år"


def test_stray_fields_are_normalized() -> None:
    result = _run("stray_fields.json").result
    assert result is not None
    by_status = {s.requirement.status: s.requirement for s in result.requirements}
    assert by_status["met"].hint is None
    assert by_status["missing"].quote is None
    assert by_status["missing"].hint == "Nevn førerkort."


# --- failures ---------------------------------------------------------------


def test_extraction_failed_keeps_reason_and_usage() -> None:
    usage = Usage(input_tokens=10, output_tokens=3)
    out = analyze(
        CV, ANNONSE, demo=False, extractor=RaisingExtractor(ExtractionFailed("timeout", usage))
    )
    assert out == AnalysisOutcome(
        outcome="analysis_failed", usage=usage, error_type="ExtractionFailed", reason="timeout"
    )


@pytest.mark.parametrize("exc", [RuntimeError("boom"), KeyError("x"), ValueError("v")])
def test_unexpected_exception_is_analysis_failed(exc: Exception) -> None:
    out = analyze(CV, ANNONSE, demo=False, extractor=RaisingExtractor(exc))
    assert out.outcome == "analysis_failed"
    assert out.error_type == type(exc).__name__
    assert out.reason is None
    assert out.result is None


def test_domain_exception_is_analysis_failed(monkeypatch: pytest.MonkeyPatch) -> None:
    import app.analysis.pipeline as pipeline

    def _boom(*_args, **_kwargs):
        raise ZeroDivisionError

    monkeypatch.setattr(pipeline, "evaluate", _boom)
    out = _run("valid.json")
    assert out.outcome == "analysis_failed"
    assert out.error_type == "ZeroDivisionError"
    assert out.model == "fixture"
    assert out.result is None


# --- example data -----------------------------------------------------------


def _example_requirements() -> list[dict]:
    envelope = json.loads(EXAMPLE_RESPONSE.read_bytes().decode("utf-8"))
    assert envelope["stop_reason"] == "end_turn"
    return json.loads(envelope["text"])["requirements"]


def test_example_response_covers_every_status_and_one_fabricated_quote() -> None:
    reqs = _example_requirements()
    statuses = [r["status"] for r in reqs]
    assert {"met", "partial", "missing"} <= set(statuses)
    assert {"must", "should"} == {r["type"] for r in reqs}
    cv, _ = load_example()
    from app.domain import normalize

    fabricated = [
        r
        for r in reqs
        if r["status"] in ("met", "partial") and normalize(r["quote"]) not in normalize(cv)
    ]
    assert len(fabricated) == 1


_FORBIDDEN_KEYS = {
    "score",
    "match_score",
    "potential_score",
    "points",
    "points_max",
    "points_achieved",
    "order",
    "rank",
    "counts",
    "downgraded",
    "rejected_quote",
    "show_good_match",
}


def _keys(value) -> set[str]:
    if isinstance(value, dict):
        return set(value) | {k for v in value.values() for k in _keys(v)}
    if isinstance(value, list):
        return {k for v in value for k in _keys(v)}
    return set()


@pytest.mark.parametrize(
    "path",
    [EXAMPLE_RESPONSE, *sorted(FIXTURES.glob("*.json"))],
    ids=lambda p: p.name,
)
def test_fixtures_contain_no_results(path: Path) -> None:
    envelope = json.loads(path.read_bytes().decode("utf-8"))
    assert set(envelope) == {"stop_reason", "text"}
    try:
        body = json.loads(envelope["text"])
    except ValueError:
        return  # deliberately truncated (stop_max_tokens)
    assert not (_keys(body) & _FORBIDDEN_KEYS)


@pytest.mark.parametrize(
    "path",
    [
        *sorted(EXAMPLE_DIR.iterdir()),
        *sorted(FIXTURES.glob("*.json")),
        *sorted((FIXTURES / "smoke").iterdir()),
    ],
    ids=lambda p: p.name,
)
def test_data_files_are_lf_utf8_without_bom(path: Path) -> None:
    raw = path.read_bytes()
    assert not raw.startswith(b"\xef\xbb\xbf")
    assert b"\r" not in raw
    raw.decode("utf-8")
