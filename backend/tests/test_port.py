import json
from pathlib import Path

import pytest

from app.llm.fixture_adapter import FixtureExtractor
from app.llm.port import (
    Extraction,
    ExtractionFailed,
    ExtractionResult,
    Usage,
    parse_extraction,
)

FIXTURES = Path(__file__).resolve().parent / "fixtures"


def _req(status: str, quote=None, hint=None, text="Krav", type_="must") -> dict:
    return {"text": text, "type": type_, "status": status, "quote": quote, "hint": hint}


def _text(*reqs: dict) -> str:
    return json.dumps({"requirements": list(reqs)})


def _invalid(text: str) -> None:
    with pytest.raises(ExtractionFailed) as info:
        parse_extraction(text)
    assert info.value.reason == "invalid"


# --- ExtractionFailed -------------------------------------------------------


@pytest.mark.parametrize("reason", ["timeout", "api_error", "stop_reason", "refusal", "invalid"])
def test_extraction_failed_accepts_known_reasons(reason: str) -> None:
    usage = Usage(input_tokens=1, output_tokens=2)
    e = ExtractionFailed(reason, usage=usage)
    assert e.reason == reason
    assert e.usage == usage
    assert ExtractionFailed(reason).usage is None


@pytest.mark.parametrize("reason", ["", "other", "INVALID", "max_tokens"])
def test_extraction_failed_rejects_unknown_reason(reason: str) -> None:
    with pytest.raises(ValueError):
        ExtractionFailed(reason)


# --- parse_extraction: valid ------------------------------------------------


def test_parse_valid_keeps_order_and_values() -> None:
    reqs = [
        _req("missing", hint="h1", text="A", type_="should"),
        _req("met", quote="q", text="B"),
        _req("partial", quote="q2", hint="h2", text="C"),
    ]
    result = parse_extraction(_text(*reqs))
    assert isinstance(result, ExtractionResult)
    assert [r.model_dump() for r in result.requirements] == reqs


def test_parse_zero_requirements() -> None:
    assert parse_extraction('{"requirements": []}').requirements == []


def test_parse_ignores_unknown_extra_keys() -> None:
    req = dict(_req("met", quote="q"), confidence=0.9)
    result = parse_extraction(json.dumps({"requirements": [req], "note": "x"}))
    assert result.requirements[0].quote == "q"


def test_stray_quote_on_missing_is_dropped() -> None:
    result = parse_extraction(_text(_req("missing", quote="unused", hint="h")))
    assert result.requirements[0].quote is None
    assert result.requirements[0].hint == "h"


@pytest.mark.parametrize("hint", ["unused", "", "   "])
def test_stray_hint_on_met_is_dropped(hint: str) -> None:
    result = parse_extraction(_text(_req("met", quote="q", hint=hint)))
    assert result.requirements[0].hint is None
    assert result.requirements[0].quote == "q"


@pytest.mark.parametrize("quote", ["", "   "])
def test_blank_stray_quote_on_missing_is_dropped(quote: str) -> None:
    assert (
        parse_extraction(_text(_req("missing", quote=quote, hint="h"))).requirements[0].quote
        is None
    )


# --- parse_extraction: invalid ----------------------------------------------


@pytest.mark.parametrize("text", ["", "not json", "{", "[]", '"x"', "1", "null", "true"])
def test_non_json_or_non_object_is_invalid(text: str) -> None:
    _invalid(text)


def test_missing_requirements_is_invalid() -> None:
    _invalid("{}")


@pytest.mark.parametrize("key", ["text", "type", "status", "quote", "hint"])
def test_missing_key_is_invalid(key: str) -> None:
    req = _req("partial", quote="q", hint="h")
    del req[key]
    _invalid(_text(req))


@pytest.mark.parametrize(
    ("key", "value"),
    [
        ("text", 1),
        ("text", None),
        ("type", "MUST"),
        ("type", "could"),
        ("status", "unknown"),
        ("status", None),
        ("quote", 5),
        ("hint", ["h"]),
    ],
)
def test_wrong_type_or_value_is_invalid(key: str, value) -> None:
    req = _req("partial", quote="q", hint="h")
    req[key] = value
    _invalid(_text(req))


@pytest.mark.parametrize("requirements", ['"x"', "{}", "null", "[1]"])
def test_requirements_wrong_shape_is_invalid(requirements: str) -> None:
    _invalid('{"requirements": ' + requirements + "}")


@pytest.mark.parametrize("text", ["", "   ", "\n\t"])
def test_blank_text_is_invalid(text: str) -> None:
    _invalid(_text(_req("met", quote="q", text=text)))


@pytest.mark.parametrize("status", ["met", "partial"])
@pytest.mark.parametrize("quote", [None, "", "   ", "\n\t"])
def test_blank_quote_on_met_or_partial_is_invalid(status: str, quote) -> None:
    _invalid(_text(_req(status, quote=quote, hint="h")))


@pytest.mark.parametrize("status", ["partial", "missing"])
@pytest.mark.parametrize("hint", [None, "", "  ", "\n\t"])
def test_blank_hint_on_partial_or_missing_is_invalid(status: str, hint) -> None:
    _invalid(_text(_req(status, quote="q", hint=hint)))


# --- FixtureExtractor -------------------------------------------------------


def test_fixture_valid_envelope() -> None:
    extraction = FixtureExtractor(FIXTURES / "valid.json").extract("cv", "annonse")
    assert isinstance(extraction, Extraction)
    assert extraction.model == "fixture"
    assert extraction.usage is None
    assert [r.status for r in extraction.result.requirements] == ["met", "partial", "missing"]


def test_fixture_accepts_str_path() -> None:
    assert FixtureExtractor(str(FIXTURES / "valid.json")).extract("", "").model == "fixture"


def _fails(path: Path, reason: str) -> None:
    with pytest.raises(ExtractionFailed) as info:
        FixtureExtractor(path).extract("cv", "annonse")
    assert info.value.reason == reason


@pytest.mark.parametrize(
    ("name", "reason"),
    [
        ("missing_field.json", "invalid"),
        ("unknown_status.json", "invalid"),
        ("empty_quote.json", "invalid"),
        ("empty_hint.json", "invalid"),
        ("stop_max_tokens.json", "stop_reason"),
    ],
)
def test_fixture_failures(name: str, reason: str) -> None:
    _fails(FIXTURES / name, reason)


def test_fixture_missing_file_is_invalid(tmp_path: Path) -> None:
    _fails(tmp_path / "nope.json", "invalid")


def test_fixture_directory_is_invalid(tmp_path: Path) -> None:
    _fails(tmp_path, "invalid")


def test_fixture_bom_is_invalid(tmp_path: Path) -> None:
    path = tmp_path / "bom.json"
    path.write_bytes(b"\xef\xbb\xbf" + (FIXTURES / "valid.json").read_bytes())
    _fails(path, "invalid")


@pytest.mark.parametrize(
    "content",
    [
        b"not json",
        b"\xff\xfe",
        b"[]",
        b"{}",
        b'{"stop_reason": "end_turn"}',
        b'{"text": "{}"}',
        b'{"stop_reason": 1, "text": "{}"}',
        b'{"stop_reason": "end_turn", "text": {"requirements": []}}',
    ],
)
def test_fixture_bad_envelope_is_invalid(tmp_path: Path, content: bytes) -> None:
    path = tmp_path / "bad.json"
    path.write_bytes(content)
    _fails(path, "invalid")


def test_fixture_reads_file_on_each_call(tmp_path: Path) -> None:
    path = tmp_path / "f.json"
    path.write_bytes((FIXTURES / "zero_requirements.json").read_bytes())
    extractor = FixtureExtractor(path)
    assert extractor.extract("", "").result.requirements == []
    path.write_bytes((FIXTURES / "valid.json").read_bytes())
    assert len(extractor.extract("", "").result.requirements) == 3


def test_extraction_failed_carries_model_outside_message() -> None:
    e = ExtractionFailed("timeout", model="claude-x")
    assert e.model == "claude-x"
    assert str(e) == "timeout"
    assert ExtractionFailed("invalid").model is None


def test_fixture_failures_carry_fixture_model(tmp_path: Path) -> None:
    for name in ("stop_max_tokens.json", "empty_quote.json"):
        with pytest.raises(ExtractionFailed) as info:
            FixtureExtractor(FIXTURES / name).extract("", "")
        assert info.value.model == "fixture"
    with pytest.raises(ExtractionFailed) as info:
        FixtureExtractor(tmp_path / "missing.json").extract("", "")
    assert info.value.model == "fixture"


@pytest.mark.parametrize("text", ["[" * 100000, '{"requirements": ' + "[" * 100000])
def test_deeply_nested_json_is_invalid(text: str) -> None:
    _invalid(text)


def test_fixture_deeply_nested_envelope_is_invalid(tmp_path: Path) -> None:
    path = tmp_path / "deep.json"
    path.write_bytes(b"[" * 100000)
    _fails(path, "invalid")
