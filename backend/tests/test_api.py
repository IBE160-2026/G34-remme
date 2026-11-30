import json
import re
import time
from pathlib import Path

import anthropic
import httpx2
import pytest
from conftest import fake_response
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.analysis import AnalysisOutcome
from app.analysis.example import load_example
from app.api import routes
from app.api.schemas import Requirement, to_response
from app.config import MAX_CHARS, Settings
from app.llm import anthropic_adapter
from app.llm.anthropic_adapter import AnthropicExtractor
from app.llm.fixture_adapter import FixtureExtractor
from app.llm.port import ExtractionFailed, ExtractionResult, Usage
from app.main import create_app

FIXTURES = Path(__file__).resolve().parent / "fixtures"
OPENAPI_FILE = Path(__file__).resolve().parents[2] / "frontend" / "lib" / "api" / "openapi.json"
CV = "Profil\nFem års erfaring med Python.\nGrunnleggende SQL fra studiet.\n"
ANNONSE = "Vi søker en utvikler med Python og SQL."
NORWEGIAN = re.compile(r"[æøåÆØÅ]")
_REQUEST = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")

# Real-mode apps build an AnthropicExtractor; the fake keeps every test off the network.
pytestmark = pytest.mark.usefixtures("fake_anthropic")

RESULT_KEYS = {
    "match_score",
    "potential_score",
    "show_good_match",
    "points_achieved",
    "points_max",
    "requirements",
    "counts",
}
REQUIREMENT_KEYS = {
    "text",
    "type",
    "status",
    "quote",
    "hint",
    "downgraded",
    "rejected_quote",
    "points",
    "points_max",
}


def _client(demo: bool = True, extractor=None) -> TestClient:
    app = create_app(Settings(anthropic_api_key="" if demo else "sk-test"))
    if extractor is not None:
        app.state.extractor = extractor
    return TestClient(app)


def _analyze(client: TestClient, cv: str = CV, annonse: str = ANNONSE) -> dict:
    response = client.post("/api/analyze", json={"cv": cv, "annonse": annonse})
    assert response.status_code == 200
    return response.json()


def _fixture(name: str) -> FixtureExtractor:
    return FixtureExtractor(FIXTURES / name)


# --- /api/example -----------------------------------------------------------


def test_example_in_demo() -> None:
    response = _client(demo=True).get("/api/example")
    assert response.status_code == 200
    cv, annonse = load_example()
    assert response.json() == {"cv": cv, "annonse": annonse}


def test_example_is_404_in_real_mode() -> None:
    assert _client(demo=False).get("/api/example").status_code == 404


# --- wiring -----------------------------------------------------------------


def test_extractor_wiring() -> None:
    demo_app = create_app(Settings(anthropic_api_key=""))
    assert isinstance(demo_app.state.extractor, FixtureExtractor)
    assert demo_app.state.extractor.path.is_absolute()
    assert demo_app.state.extractor.path.as_posix().endswith("app/fixtures/example/response.json")
    real_app = create_app(Settings(anthropic_api_key="sk-test"))
    assert isinstance(real_app.state.extractor, AnthropicExtractor)
    assert real_app.state.demo is False
    assert real_app.state.extractor.model == Settings(anthropic_api_key="sk-test").anthropic_model


def test_demo_works_from_other_cwd(tmp_path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(tmp_path)
    client = _client(demo=True)
    example = client.get("/api/example").json()
    assert _analyze(client, example["cv"], example["annonse"])["outcome"] == "result"


# --- /api/analyze: result ---------------------------------------------------


def _check_result(body: dict) -> dict:
    assert set(body) == {"outcome", "result"}
    assert body["outcome"] == "result"
    result = body["result"]
    assert set(result) == RESULT_KEYS
    assert set(result["counts"]) == {"met", "partial", "missing", "downgraded"}
    for status in ("met", "partial", "missing"):
        assert set(result["counts"][status]) == {"must", "should", "total"}
    for req in result["requirements"]:
        assert set(req) == REQUIREMENT_KEYS
        Requirement.model_validate(req)
    return result


def test_demo_example_result() -> None:
    client = _client(demo=True)
    example = client.get("/api/example").json()
    result = _check_result(_analyze(client, example["cv"], example["annonse"]))
    reqs = result["requirements"]
    status_rank = {"met": 0, "partial": 1, "missing": 2}
    type_rank = {"must": 0, "should": 1}
    keys = [(status_rank[r["status"]], type_rank[r["type"]]) for r in reqs]
    assert keys == sorted(keys)
    downgraded = [r for r in reqs if r["downgraded"]]
    assert len(downgraded) == 1
    assert downgraded[0]["rejected_quote"]
    assert result["counts"]["downgraded"] == 1
    assert all(r["points"] in (0, 0.5, 1, 1.5, 2) for r in reqs)


def test_demo_example_with_crlf() -> None:
    client = _client(demo=True)
    cv, annonse = load_example()
    body = _analyze(client, cv.replace("\n", "\r\n"), annonse.replace("\n", "\r\n"))
    assert body["outcome"] == "result"


def test_result_sends_nulls_explicitly() -> None:
    result = _check_result(_analyze(_client(demo=False, extractor=_fixture("valid.json"))))
    assert result["potential_score"] is not None
    met = next(r for r in result["requirements"] if r["status"] == "met")
    assert met["hint"] is None and met["rejected_quote"] is None
    missing = next(r for r in result["requirements"] if r["status"] == "missing")
    assert missing["quote"] is None


def test_result_without_partial_has_null_potential_score() -> None:
    result = _check_result(
        _analyze(_client(demo=False, extractor=_fixture("fabricated_quote.json")))
    )
    assert "potential_score" in result
    assert result["potential_score"] is None


# --- /api/analyze: message outcomes -----------------------------------------


@pytest.mark.parametrize(
    ("demo", "extractor", "cv", "outcome"),
    [
        (True, None, "", "empty_input"),
        (True, None, "x" * (MAX_CHARS + 1), "text_too_long"),
        (True, None, CV, "demo_requires_key"),
        (False, "zero_requirements.json", CV, "no_requirements"),
        (False, "empty_quote.json", CV, "analysis_failed"),
        (False, "stop_max_tokens.json", CV, "analysis_failed"),
    ],
)
def test_message_outcomes(demo: bool, extractor, cv: str, outcome: str) -> None:
    client = _client(demo=demo, extractor=_fixture(extractor) if extractor else None)
    body = _analyze(client, cv=cv)
    assert body == {"outcome": outcome}
    assert not NORWEGIAN.search(json.dumps(body, ensure_ascii=False))


# --- /api/analyze through the Anthropic adapter (fake client) ---------------


def _fixture_text(name: str) -> str:
    return json.loads((FIXTURES / name).read_bytes().decode("utf-8"))["text"]


def _status_error(cls, code: int):
    return cls("secret api text", response=httpx2.Response(code, request=_REQUEST), body=None)


def _sdk_validation_error() -> ValidationError:
    try:
        ExtractionResult.model_validate_json("not json")
    except ValidationError as e:
        return e
    raise AssertionError("unreachable")


def test_real_mode_result_through_adapter(fake_anthropic) -> None:
    fake_anthropic.response = fake_response(_fixture_text("valid.json"))
    result = _check_result(_analyze(_client(demo=False)))
    assert len(result["requirements"]) == 3
    assert len(fake_anthropic.calls) == 1


def test_real_mode_fabricated_quote_is_downgraded(fake_anthropic) -> None:
    fake_anthropic.response = fake_response(_fixture_text("fabricated_quote.json"))
    result = _check_result(_analyze(_client(demo=False)))
    downgraded = [r for r in result["requirements"] if r["downgraded"]]
    assert len(downgraded) == 1
    assert downgraded[0]["rejected_quote"] == "Scrum master i tre år"


_FAILURES = [
    ("timeout", anthropic.APITimeoutError(request=_REQUEST), None),
    ("api_error", _status_error(anthropic.AuthenticationError, 401), None),
    ("api_error", _status_error(anthropic.RateLimitError, 429), None),
    ("api_error", _status_error(anthropic.OverloadedError, 529), None),
    ("api_error", _status_error(anthropic.InternalServerError, 503), None),
    ("api_error", anthropic.APIConnectionError(request=_REQUEST), None),
    ("api_error", anthropic.AnthropicError("secret api text"), None),
    ("invalid", _sdk_validation_error(), None),
    ("refusal", None, {"stop_reason": "refusal"}),
    ("stop_reason", None, {"stop_reason": "max_tokens"}),
    ("invalid", None, {"text": "not json"}),
    ("invalid", None, {"text": None}),
]
RESPONSE_MODEL = "claude-opus-5"


@pytest.mark.parametrize(("reason", "error", "response"), _FAILURES)
def test_real_mode_failures_are_analysis_failed(
    fake_anthropic, capsys, reason, error, response
) -> None:
    if error is not None:
        fake_anthropic.error = error
    else:
        overrides = dict(response)
        text = overrides.pop("text", _fixture_text("valid.json"))
        fake_anthropic.response = fake_response(text, model=RESPONSE_MODEL, **overrides)
    client = _client(demo=False)
    capsys.readouterr()
    body = _analyze(client)
    assert body == {"outcome": "analysis_failed"}
    assert len(fake_anthropic.calls) == 1
    out = capsys.readouterr().out
    (record,) = _log_lines(out)
    assert record["outcome"] == "analysis_failed"
    expected_model = client.app.state.extractor.model if error is not None else RESPONSE_MODEL
    assert record["model"] == expected_model
    assert record["error"] == "ExtractionFailed"
    assert record["reason"] == reason
    if error is None:
        assert record["tokens"] == {"input": 1200, "output": 300}
        # Priced at the response model (opus-5: 1200*5 + 300*25), not the configured one.
        assert record["cost"] == {"usd": 0.0135, "nok": 0.1297}
    else:
        assert record["tokens"] == {"input": None, "output": None}
        assert record["cost"] == {"usd": None, "nok": None}
    for secret in ("Fem års erfaring", "søker en utvikler", "secret api text", "Erfaring med"):
        assert secret not in out
    if error is not None:
        assert str(error) not in out


def test_slow_sdk_answers_analysis_failed_at_the_deadline(
    fake_anthropic, monkeypatch, capsys
) -> None:
    # AD-14: a blocking SDK call is cut by the adapter deadline, so the route answers before
    # the Next proxy limit. The deadline is shrunk here; production uses 60 s.
    monkeypatch.setattr(anthropic_adapter, "DEADLINE_SECONDS", 0.3)
    fake_anthropic.delay = 3.0
    fake_anthropic.response = fake_response(_fixture_text("valid.json"))
    client = _client(demo=False)
    assert isinstance(client.app.state.extractor, AnthropicExtractor)
    capsys.readouterr()
    start = time.monotonic()
    body = _analyze(client)
    elapsed = time.monotonic() - start
    assert body == {"outcome": "analysis_failed"}
    assert elapsed < 1.5
    assert len(fake_anthropic.calls) == 1
    out = capsys.readouterr().out
    (record,) = _log_lines(out)
    assert record["outcome"] == "analysis_failed"
    assert record["error"] == "ExtractionFailed"
    assert record["reason"] == "timeout"
    assert record["model"] == client.app.state.extractor.model
    assert record["tokens"] == {"input": None, "output": None}
    assert record["cost"] == {"usd": None, "nok": None}
    assert "Fem års erfaring" not in out


def test_mapping_failure_becomes_analysis_failed(monkeypatch, capsys) -> None:
    def _boom(_outcome):
        raise ValueError("bad mapping")

    monkeypatch.setattr(routes, "to_response", _boom)
    client = _client(demo=False, extractor=_fixture("valid.json"))
    capsys.readouterr()
    assert _analyze(client) == {"outcome": "analysis_failed"}
    record = json.loads(capsys.readouterr().out.strip())
    assert record["outcome"] == "analysis_failed"
    assert record["error"] == "ValueError"
    assert "reason" not in record
    assert "bad mapping" not in json.dumps(record)


def test_analyze_crash_becomes_analysis_failed(monkeypatch) -> None:
    def _boom(*_args, **_kwargs):
        raise RuntimeError

    monkeypatch.setattr(routes, "analyze", _boom)
    assert _analyze(_client(demo=True)) == {"outcome": "analysis_failed"}


def test_to_response_rejects_result_without_result() -> None:
    with pytest.raises(ValueError):
        to_response(AnalysisOutcome(outcome="result"))


# --- 422 --------------------------------------------------------------------


def _all_keys(value) -> set[str]:
    if isinstance(value, dict):
        return set(value) | {k for v in value.values() for k in _all_keys(v)}
    if isinstance(value, list):
        return {k for v in value for k in _all_keys(v)}
    return set()


@pytest.mark.parametrize(
    "payload",
    [
        {"cv": CV},
        {"cv": 5, "annonse": ANNONSE},
        {"cv": CV, "annonse": None},
        {"cv": ["x"], "annonse": {"a": 1}},
        {},
        [],
        "just text",
    ],
)
def test_wrong_shape_is_422_without_input(payload) -> None:
    response = _client(demo=True).post("/api/analyze", json=payload)
    assert response.status_code == 422
    body = response.json()
    assert body["detail"]
    assert not (_all_keys(body) & {"input", "ctx", "url"})
    text = response.text
    assert "Fem" not in text and "søker" not in text
    assert not NORWEGIAN.search(text)


def test_invalid_json_is_422_without_input() -> None:
    response = _client(demo=True).post(
        "/api/analyze",
        content=b'{"cv": "hemmelig cv", ',
        headers={"content-type": "application/json"},
    )
    assert response.status_code == 422
    assert not (_all_keys(response.json()) & {"input", "ctx", "url"})
    assert "hemmelig" not in response.text


# --- invariant validator ----------------------------------------------------


def _req(**kw) -> dict:
    base = {
        "text": "Krav",
        "type": "must",
        "quote": None,
        "hint": None,
        "downgraded": False,
        "rejected_quote": None,
        "points": 0.0,
        "points_max": 2.0,
    }
    return base | kw


VALID_ROWS = [
    _req(status="met", quote="q"),
    _req(status="partial", quote="q", hint="h"),
    _req(status="missing", hint="h"),
    _req(status="missing", downgraded=True, rejected_quote="q"),
]

INVALID_ROWS = [
    _req(status="met", quote=None),
    _req(status="met", quote=" "),
    _req(status="met", quote="q", hint="h"),
    _req(status="met", quote="q", downgraded=True),
    _req(status="met", quote="q", rejected_quote="r"),
    _req(status="partial", quote=None, hint="h"),
    _req(status="partial", quote="q", hint=None),
    _req(status="partial", quote="q", hint=""),
    _req(status="partial", quote="q", hint="h", downgraded=True),
    _req(status="partial", quote="q", hint="h", rejected_quote="r"),
    _req(status="missing", hint=None),
    _req(status="missing", hint="h", quote="q"),
    _req(status="missing", hint="h", rejected_quote="r"),
    _req(status="missing", downgraded=True, rejected_quote=None),
    _req(status="missing", downgraded=True, rejected_quote="r", hint="h"),
    _req(status="missing", downgraded=True, rejected_quote="r", quote="q"),
]


@pytest.mark.parametrize("row", VALID_ROWS)
def test_invariant_accepts_table_rows(row: dict) -> None:
    Requirement.model_validate(row)


@pytest.mark.parametrize("row", INVALID_ROWS)
def test_invariant_rejects_forbidden_combinations(row: dict) -> None:
    with pytest.raises(ValidationError):
        Requirement.model_validate(row)


# --- logging ----------------------------------------------------------------


def _log_lines(out: str) -> list[dict]:
    return [json.loads(line) for line in out.splitlines() if line.strip()]


def test_log_line_for_demo_result(capsys) -> None:
    client = _client(demo=True)
    cv, annonse = load_example()
    capsys.readouterr()
    _analyze(client, cv, annonse)
    out = capsys.readouterr().out
    lines = _log_lines(out)
    assert len(lines) == 1
    record = lines[0]
    assert set(record) == {"event", "outcome", "duration_ms", "model", "tokens", "cost"}
    assert record["event"] == "analysis"
    assert record["outcome"] == "result"
    assert isinstance(record["duration_ms"], int) and record["duration_ms"] >= 0
    assert record["model"] == "fixture"
    assert record["tokens"] == {"input": None, "output": None}
    assert record["cost"] == {"usd": None, "nok": None}

    # No content ever reaches stdout.
    envelope = json.loads(Path(client.app.state.extractor.path).read_bytes().decode("utf-8"))
    reqs = json.loads(envelope["text"])["requirements"]
    for line in cv.splitlines() + annonse.splitlines():
        if len(line.strip()) > 5:
            assert line.strip() not in out
    for r in reqs:
        for key in ("text", "quote", "hint"):
            if r[key]:
                assert r[key] not in out


@pytest.mark.parametrize(
    ("demo", "cv", "outcome"),
    [(True, "", "empty_input"), (True, CV, "demo_requires_key")],
)
def test_log_line_without_extraction(capsys, demo: bool, cv: str, outcome: str) -> None:
    client = _client(demo=demo)
    capsys.readouterr()
    _analyze(client, cv=cv)
    out = capsys.readouterr().out
    assert _log_lines(out) == [
        {
            "event": "analysis",
            "outcome": outcome,
            "duration_ms": _log_lines(out)[0]["duration_ms"],
            "model": None,
            "tokens": {"input": None, "output": None},
            "cost": {"usd": None, "nok": None},
        }
    ]
    assert "Fem års erfaring" not in out


def test_log_line_for_extraction_failure(fake_anthropic, capsys) -> None:
    fake_anthropic.error = _status_error(anthropic.AuthenticationError, 401)
    client = _client(demo=False)
    capsys.readouterr()
    _analyze(client)
    out = capsys.readouterr().out
    (record,) = _log_lines(out)
    assert record["outcome"] == "analysis_failed"
    assert record["error"] == "ExtractionFailed"
    assert record["reason"] == "api_error"
    assert record["model"] == client.app.state.extractor.model
    assert record["model"] is not None
    assert "Fem års erfaring" not in out


def test_log_line_with_usage(capsys) -> None:
    class _Failing:
        def extract(self, cv, annonse):
            raise ExtractionFailed("refusal", Usage(input_tokens=12, output_tokens=4))

    client = _client(demo=False, extractor=_Failing())
    capsys.readouterr()
    _analyze(client)
    (record,) = _log_lines(capsys.readouterr().out)
    assert record["tokens"] == {"input": 12, "output": 4}
    assert record["cost"] == {"usd": None, "nok": None}  # model unknown: never estimated
    assert record["reason"] == "refusal"


def _known_content_absent(out: str) -> None:
    reqs = json.loads(_fixture_text("valid.json"))["requirements"]
    for secret in ("Fem års erfaring", "Grunnleggende SQL", "søker en utvikler"):
        assert secret not in out
    for r in reqs:
        for key in ("text", "quote", "hint"):
            if r[key]:
                assert r[key] not in out


def test_log_line_for_real_result_has_tokens_and_cost(fake_anthropic, capsys) -> None:
    fake_anthropic.response = fake_response(_fixture_text("valid.json"))
    client = _client(demo=False)
    capsys.readouterr()
    assert _analyze(client)["outcome"] == "result"
    out = capsys.readouterr().out
    (record,) = _log_lines(out)
    assert set(record) == {"event", "outcome", "duration_ms", "model", "tokens", "cost"}
    assert record["model"] == "claude-opus-5-5"
    assert record["tokens"] == {"input": 1200, "output": 300}
    assert record["cost"] == {"usd": 0.0108, "nok": 0.1038}
    _known_content_absent(out)


def test_log_line_sums_fallback_iterations(fake_anthropic, capsys) -> None:
    fake_anthropic.response = fake_response(
        _fixture_text("valid.json"),
        model="claude-opus-5",
        input_tokens=1100,
        output_tokens=400,
        iterations=[
            {
                "type": "message",
                "model": "claude-opus-5-5",
                "input_tokens": 1000,
                "output_tokens": 200,
            },
            {
                "type": "fallback_message",
                "model": "claude-opus-5",
                "input_tokens": 1100,
                "output_tokens": 400,
            },
        ],
    )
    client = _client(demo=False)
    capsys.readouterr()
    assert _analyze(client)["outcome"] == "result"
    out = capsys.readouterr().out
    (record,) = _log_lines(out)
    assert record["model"] == "claude-opus-5"
    assert record["tokens"] == {"input": 2100, "output": 600}
    # opus-5-5: 1000*4 + 200*20 = 0.008; opus-5: 1100*5 + 400*25 = 0.0155 (USD per MTok).
    assert record["cost"] == {"usd": 0.0235, "nok": 0.2258}
    _known_content_absent(out)


def test_log_line_unknown_model_has_tokens_but_no_cost(fake_anthropic, capsys) -> None:
    fake_anthropic.response = fake_response(_fixture_text("valid.json"), model="claude-x")
    client = _client(demo=False)
    capsys.readouterr()
    _analyze(client)
    (record,) = _log_lines(capsys.readouterr().out)
    assert record["model"] == "claude-x"
    assert record["tokens"] == {"input": 1200, "output": 300}
    assert record["cost"] == {"usd": None, "nok": None}


def test_log_line_for_unexpected_exception(capsys) -> None:
    class _Crashing:
        def extract(self, cv, annonse):
            raise RuntimeError("secret " + cv)

    client = _client(demo=False, extractor=_Crashing())
    capsys.readouterr()
    _analyze(client)
    out = capsys.readouterr().out
    (record,) = _log_lines(out)
    assert record["error"] == "RuntimeError"
    assert "reason" not in record
    assert "secret" not in out and "Fem års" not in out


# --- contract ---------------------------------------------------------------


def test_committed_openapi_matches_app() -> None:
    committed = json.loads(OPENAPI_FILE.read_bytes().decode("utf-8"))
    assert committed == create_app(Settings(anthropic_api_key="")).openapi(), (
        "frontend/lib/api/openapi.json is stale: run scripts/export_openapi.py and npm run gen:api"
    )


def test_openapi_analyze_response_is_discriminated_union() -> None:
    spec = create_app(Settings(anthropic_api_key="")).openapi()
    schema = spec["paths"]["/api/analyze"]["post"]["responses"]["200"]["content"][
        "application/json"
    ]["schema"]
    assert schema["discriminator"]["propertyName"] == "outcome"
    schemas = spec["components"]["schemas"]
    assert set(schemas["Requirement"]["required"]) == REQUIREMENT_KEYS
    assert set(schemas["AnalysisResult"]["required"]) == RESULT_KEYS
    assert "input" not in json.dumps(spec["paths"]["/api/analyze"]["post"]["responses"]["422"])
    assert "input" not in schemas["ValidationErrorItem"]["properties"]


# --- numbers and stray fields at HTTP level ---------------------------------


def test_result_numbers_match_domain_result() -> None:
    from app.analysis import analyze

    extractor = _fixture("valid.json")
    expected = analyze(CV, ANNONSE, demo=False, extractor=extractor).result
    assert expected is not None
    result = _check_result(_analyze(_client(demo=False, extractor=extractor)))

    assert result["match_score"] == expected.match_score
    assert result["potential_score"] == expected.potential_score
    assert result["show_good_match"] == expected.show_good_match
    assert result["points_achieved"] == expected.points_achieved
    assert result["points_max"] == expected.points_max
    c = expected.counts
    assert result["counts"] == {
        status: {"must": sc.must, "should": sc.should, "total": sc.total}
        for status, sc in (("met", c.met), ("partial", c.partial), ("missing", c.missing))
    } | {"downgraded": c.downgraded}
    assert len(result["requirements"]) == len(expected.requirements)
    for got, scored in zip(result["requirements"], expected.requirements, strict=True):
        assert got["text"] == scored.requirement.text
        assert got["status"] == scored.requirement.status
        assert got["points"] == scored.points
        assert got["points_max"] == scored.points_max

    # Pinned values for valid.json: must met 2/2, must partial 1/2, should missing 0/1.
    assert (result["points_achieved"], result["points_max"]) == (3.0, 5.0)
    assert result["match_score"] == 60
    assert result["potential_score"] == 80
    assert result["show_good_match"] is False
    assert [(r["points"], r["points_max"]) for r in result["requirements"]] == [
        (2.0, 2.0),
        (1.0, 2.0),
        (0.0, 1.0),
    ]
    assert result["counts"] == {
        "met": {"must": 1, "should": 0, "total": 1},
        "partial": {"must": 1, "should": 0, "total": 1},
        "missing": {"must": 0, "should": 1, "total": 1},
        "downgraded": 0,
    }


def test_stray_fields_are_normalized_over_http() -> None:
    result = _check_result(_analyze(_client(demo=False, extractor=_fixture("stray_fields.json"))))
    by_status = {r["status"]: r for r in result["requirements"]}
    assert set(by_status) == {"met", "missing"}
    assert by_status["met"]["hint"] is None
    assert by_status["met"]["quote"] == "Fem års erfaring med Python"
    assert by_status["missing"]["quote"] is None
    assert by_status["missing"]["hint"] == "Nevn førerkort."
    assert by_status["missing"]["downgraded"] is False
