import json
import time
from pathlib import Path

import anthropic
import httpx2
import pytest
from anthropic.types.beta import BetaMessage
from conftest import fake_response
from pydantic import BaseModel, ValidationError

from app.config import DEFAULT_MODEL, Settings
from app.llm import anthropic_adapter
from app.llm.anthropic_adapter import AnthropicExtractor
from app.llm.port import ExtractionFailed, ExtractionResult, Usage
from app.llm.prompt import SYSTEM_PROMPT

FIXTURES = Path(__file__).resolve().parent / "fixtures"
CV = "Profil\nFem års erfaring med Python.\nGrunnleggende SQL fra studiet.\n"
ANNONSE = "Vi søker en utvikler med Python og SQL."
MODEL = "claude-opus-5-5"

_REQUEST = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")


def _text(name: str) -> str:
    return json.loads((FIXTURES / name).read_bytes().decode("utf-8"))["text"]


def _status_error(cls: type[anthropic.APIStatusError], code: int) -> anthropic.APIStatusError:
    response = httpx2.Response(code, request=_REQUEST)
    return cls("secret message text", response=response, body=None)


def _validation_error() -> ValidationError:
    class _M(BaseModel):
        x: int

    try:
        _M.model_validate_json("not json")
    except ValidationError as e:
        return e
    raise AssertionError("unreachable")


def _extractor(model: str = MODEL) -> AnthropicExtractor:
    return AnthropicExtractor(api_key="  sk-test  ", model=model)


def _fails(fake, reason: str) -> ExtractionFailed:
    with pytest.raises(ExtractionFailed) as info:
        _extractor().extract(CV, ANNONSE)
    assert info.value.reason == reason
    assert len(fake.calls) == 1
    return info.value


# --- client and call --------------------------------------------------------


def test_client_constructor_kwargs(fake_anthropic) -> None:
    _extractor()
    (client,) = fake_anthropic.instances
    assert client.kwargs == {"api_key": "sk-test", "timeout": 60.0, "max_retries": 0}


def test_parse_kwargs(fake_anthropic) -> None:
    fake_anthropic.response = fake_response(_text("valid.json"))
    _extractor().extract(CV, ANNONSE)
    (call,) = fake_anthropic.calls
    assert set(call) == {
        "model",
        "max_tokens",
        "system",
        "messages",
        "output_format",
        "output_config",
        "betas",
        "fallbacks",
    }
    assert call["model"] == MODEL
    assert call["max_tokens"] == 6000
    assert call["system"] == SYSTEM_PROMPT
    assert call["output_format"] is ExtractionResult
    assert call["output_config"] == {"effort": "medium"}
    assert "format" not in call["output_config"]
    assert call["betas"] == ["server-side-fallback-2026-07-01"]
    assert call["fallbacks"] == "default"
    (message,) = call["messages"]
    assert message["role"] == "user"
    assert CV in message["content"] and ANNONSE in message["content"]


def test_constants_live_in_the_adapter() -> None:
    assert anthropic_adapter.MAX_TOKENS == 6000
    assert anthropic_adapter.EFFORT == "medium"
    assert anthropic_adapter.BETAS == ["server-side-fallback-2026-07-01"]
    assert anthropic_adapter.FALLBACKS == "default"
    assert anthropic_adapter.TIMEOUT_SECONDS == 60.0
    # AD-14: the hard total deadline sits below the Next proxyTimeout (75 s).
    assert anthropic_adapter.DEADLINE_SECONDS == 60.0
    assert anthropic_adapter.DEADLINE_SECONDS < 75


def test_given_client_is_used_without_constructing_one(fake_anthropic) -> None:
    client = fake_anthropic()
    fake_anthropic.instances.clear()
    fake_anthropic.response = fake_response(_text("valid.json"))
    AnthropicExtractor(api_key="sk-test", model=MODEL, client=client).extract(CV, ANNONSE)
    assert fake_anthropic.instances == []
    assert len(fake_anthropic.calls) == 1


def test_real_client_construction_is_blocked() -> None:
    # Without the fake, the autouse guard in conftest fails any real Anthropic construction.
    with pytest.raises(pytest.fail.Exception):
        AnthropicExtractor(api_key="sk-test", model=MODEL)


# --- model setting ----------------------------------------------------------


@pytest.mark.parametrize(
    ("env", "expected"),
    [(None, DEFAULT_MODEL), ("", DEFAULT_MODEL), ("   ", DEFAULT_MODEL), ("claude-x", "claude-x")],
)
def test_model_setting(monkeypatch, tmp_path, env, expected) -> None:
    monkeypatch.delenv("ANTHROPIC_MODEL", raising=False)
    if env is not None:
        monkeypatch.setenv("ANTHROPIC_MODEL", env)
    settings = Settings(_env_file=tmp_path / "none.env")
    assert settings.anthropic_model == expected


def test_model_override_reaches_the_call(fake_anthropic) -> None:
    fake_anthropic.response = fake_response(_text("valid.json"), model="claude-x")
    out = _extractor(model="claude-x").extract(CV, ANNONSE)
    assert fake_anthropic.calls[0]["model"] == "claude-x"
    assert out.model == "claude-x"


# --- happy path -------------------------------------------------------------


def test_happy_path(fake_anthropic) -> None:
    fake_anthropic.response = fake_response(
        _text("valid.json"), model="claude-opus-5-5-fallback", input_tokens=1500, output_tokens=420
    )
    out = _extractor().extract(CV, ANNONSE)
    assert [r.text for r in out.result.requirements] == [
        "Erfaring med Python",
        "Kjennskap til SQL",
        "Førerkort klasse B",
    ]
    assert out.model == "claude-opus-5-5-fallback"
    assert out.usage == Usage(input_tokens=1500, output_tokens=420)


def _beta_message(content: list[dict], model: str = "claude-opus-5-5-fallback") -> BetaMessage:
    """A real SDK message; the fake runs it through the SDK's own `parse_beta_response`."""
    return BetaMessage.model_validate(
        {
            "id": "msg_test",
            "type": "message",
            "role": "assistant",
            "model": model,
            "content": content,
            "stop_reason": "end_turn",
            "usage": {"input_tokens": 1500, "output_tokens": 420},
        }
    )


_FALLBACK_BLOCK = {
    "type": "fallback",
    "from": {"model": MODEL},
    "to": {"model": "claude-opus-5-5-fallback"},
    "trigger": {"type": "refusal"},
}


def test_real_sdk_message_happy_path(fake_anthropic) -> None:
    fake_anthropic.response = _beta_message([{"type": "text", "text": _text("valid.json")}])
    out = _extractor().extract(CV, ANNONSE)
    assert len(out.result.requirements) == 3
    assert out.usage == Usage(input_tokens=1500, output_tokens=420)


def test_fallback_answer_after_fallback_block(fake_anthropic) -> None:
    # Declined hop left no text: the answer after the fallback block is used.
    fake_anthropic.response = _beta_message(
        [_FALLBACK_BLOCK, {"type": "text", "text": _text("valid.json")}]
    )
    out = _extractor().extract(CV, ANNONSE)
    assert len(out.result.requirements) == 3
    assert out.model == "claude-opus-5-5-fallback"


def test_fallback_with_declined_text_is_invalid(fake_anthropic) -> None:
    # The SDK validates every text block, so a declined hop's non-JSON text fails parse().
    fake_anthropic.response = _beta_message(
        [
            {"type": "text", "text": "declined model text, not json"},
            _FALLBACK_BLOCK,
            {"type": "text", "text": _text("valid.json")},
        ]
    )
    e = _fails(fake_anthropic, "invalid")
    assert e.model == MODEL
    assert e.usage is None


def test_last_text_block_wins(fake_anthropic) -> None:
    # Both blocks pass the SDK's schema check; only the last one is the answer.
    fake_anthropic.response = _beta_message(
        [
            {"type": "text", "text": _text("empty_quote.json")},
            _FALLBACK_BLOCK,
            {"type": "text", "text": _text("valid.json")},
        ]
    )
    assert len(_extractor().extract(CV, ANNONSE).result.requirements) == 3


def test_last_text_block_invalid_is_invalid(fake_anthropic) -> None:
    # Schema-valid for the SDK, but parse_extraction rejects a blank quote for "met".
    fake_anthropic.response = _beta_message(
        [
            {"type": "text", "text": _text("valid.json")},
            _FALLBACK_BLOCK,
            {"type": "text", "text": _text("empty_quote.json")},
        ]
    )
    e = _fails(fake_anthropic, "invalid")
    assert e.model == "claude-opus-5-5-fallback"
    assert e.usage == Usage(input_tokens=1500, output_tokens=420)


# --- errors -----------------------------------------------------------------


def test_timeout(fake_anthropic) -> None:
    fake_anthropic.error = anthropic.APITimeoutError(request=_REQUEST)
    e = _fails(fake_anthropic, "timeout")
    assert e.model == MODEL
    assert e.usage is None


# --- wall-clock deadline (AD-14) ----------------------------------------------


def test_slow_parse_hits_the_deadline(fake_anthropic, monkeypatch) -> None:
    monkeypatch.setattr(anthropic_adapter, "DEADLINE_SECONDS", 0.2)
    fake_anthropic.delay = 2.0
    fake_anthropic.response = fake_response(_text("valid.json"))
    start = time.monotonic()
    e = _fails(fake_anthropic, "timeout")
    assert time.monotonic() - start < 1.0
    assert e.model == MODEL
    assert e.usage is None
    assert e.__cause__ is None and e.__suppress_context__


def test_fast_parse_within_the_deadline(fake_anthropic, monkeypatch) -> None:
    monkeypatch.setattr(anthropic_adapter, "DEADLINE_SECONDS", 2.0)
    fake_anthropic.delay = 0.05
    fake_anthropic.response = fake_response(_text("valid.json"))
    extraction = _extractor().extract(CV, ANNONSE)
    assert extraction.model == MODEL
    assert extraction.usage == Usage(input_tokens=1200, output_tokens=300)


def test_worker_exception_is_still_mapped(fake_anthropic, monkeypatch) -> None:
    monkeypatch.setattr(anthropic_adapter, "DEADLINE_SECONDS", 2.0)
    fake_anthropic.delay = 0.05
    fake_anthropic.error = _status_error(anthropic.InternalServerError, 503)
    e = _fails(fake_anthropic, "api_error")
    assert "secret" not in str(e)


@pytest.mark.parametrize(
    "error",
    [
        _status_error(anthropic.AuthenticationError, 401),
        _status_error(anthropic.RateLimitError, 429),
        _status_error(anthropic.OverloadedError, 529),
        _status_error(anthropic.InternalServerError, 500),
        _status_error(anthropic.InternalServerError, 503),
        _status_error(anthropic.BadRequestError, 400),
        anthropic.APIConnectionError(request=_REQUEST),
        anthropic.APIError("secret message text", _REQUEST, body=None),
        anthropic.AnthropicError("secret message text"),
    ],
    ids=lambda e: type(e).__name__,
)
def test_api_errors(fake_anthropic, error) -> None:
    fake_anthropic.error = error
    e = _fails(fake_anthropic, "api_error")
    assert e.model == MODEL
    assert "secret" not in str(e)
    assert e.__cause__ is None and e.__suppress_context__


def test_sdk_side_validation_error_is_invalid(fake_anthropic) -> None:
    fake_anthropic.error = _validation_error()
    e = _fails(fake_anthropic, "invalid")
    assert e.model == MODEL


def test_non_sdk_exceptions_propagate(fake_anthropic) -> None:
    # SDK errors (anthropic.AnthropicError) map to api_error; anything else propagates.
    fake_anthropic.error = RuntimeError("boom")
    with pytest.raises(RuntimeError):
        _extractor().extract(CV, ANNONSE)


def test_refusal(fake_anthropic) -> None:
    fake_anthropic.response = fake_response(_text("valid.json"), stop_reason="refusal")
    e = _fails(fake_anthropic, "refusal")
    assert e.usage == Usage(input_tokens=1200, output_tokens=300)
    assert e.model == MODEL


@pytest.mark.parametrize("stop_reason", ["max_tokens", "pause_turn", "stop_sequence", "tool_use"])
def test_other_stop_reason(fake_anthropic, stop_reason) -> None:
    fake_anthropic.response = fake_response(
        _text("valid.json"), stop_reason=stop_reason, model="claude-y"
    )
    e = _fails(fake_anthropic, "stop_reason")
    assert e.usage == Usage(input_tokens=1200, output_tokens=300)
    assert e.model == "claude-y"


@pytest.mark.parametrize(
    "text",
    [
        "not json",
        _text("missing_field.json"),
        _text("unknown_status.json"),
        _text("empty_quote.json"),
        _text("empty_hint.json"),
        None,
    ],
)
def test_invalid_answer(fake_anthropic, text) -> None:
    fake_anthropic.response = fake_response(text)
    e = _fails(fake_anthropic, "invalid")
    assert e.usage == Usage(input_tokens=1200, output_tokens=300)
    assert e.model == MODEL
