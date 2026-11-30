import os
import time
from types import SimpleNamespace

# Must be set before `app` is imported, so the module-level app never sees a real key.
os.environ["ANTHROPIC_API_KEY"] = ""

import anthropic  # noqa: E402
import pytest  # noqa: E402
from anthropic.lib._parse._response import parse_beta_response  # noqa: E402
from anthropic.types.beta import BetaMessage  # noqa: E402


@pytest.fixture(autouse=True)
def _block_real_anthropic_client(monkeypatch: pytest.MonkeyPatch) -> None:
    """Fail the test if anything constructs a real Anthropic client."""

    def _fail(*_args, **_kwargs):
        pytest.fail("Tests must never construct a real Anthropic client")

    monkeypatch.setattr(anthropic.Anthropic, "__init__", _fail)
    monkeypatch.setattr(anthropic.AsyncAnthropic, "__init__", _fail)


class FakeAnthropic:
    """Stands in for `anthropic.Anthropic` inside `app.llm.anthropic_adapter`; no network.

    Set `response` (returned by `beta.messages.parse`) or `error` (raised by it); `delay`
    makes `parse` sleep that many seconds first, like a slow API. A real
    `BetaMessage` response goes through the SDK's own `parse_beta_response` first. Every
    construction is recorded in `instances`, every call in `calls`.
    """

    instances: list[FakeAnthropic] = []
    calls: list[dict] = []
    response: object = None
    error: BaseException | None = None
    delay: float = 0.0

    def __init__(self, **kwargs) -> None:
        self.kwargs = kwargs
        type(self).instances.append(self)
        self.beta = SimpleNamespace(messages=SimpleNamespace(parse=self._parse))

    def _parse(self, **kwargs):
        cls = type(self)
        cls.calls.append(kwargs)
        if cls.delay:
            time.sleep(cls.delay)
        if cls.error is not None:
            raise cls.error
        if isinstance(cls.response, BetaMessage):
            # Run the SDK's own post-parser like the real `parse()` (validates every text block).
            return parse_beta_response(output_format=kwargs["output_format"], response=cls.response)
        return cls.response


def fake_response(
    text: str | None,
    *,
    stop_reason: str = "end_turn",
    model: str = "claude-opus-5-5",
    input_tokens: int = 1200,
    output_tokens: int = 300,
) -> SimpleNamespace:
    """A minimal `ParsedBetaMessage` look-alike: text block, stop_reason, model, usage."""
    content = [] if text is None else [SimpleNamespace(type="text", text=text)]
    return SimpleNamespace(
        content=content,
        stop_reason=stop_reason,
        model=model,
        usage=SimpleNamespace(input_tokens=input_tokens, output_tokens=output_tokens),
    )


@pytest.fixture
def fake_anthropic(monkeypatch: pytest.MonkeyPatch) -> type[FakeAnthropic]:
    """Replace the adapter's `Anthropic` with a recording fake (fresh state per test)."""
    import app.llm.anthropic_adapter as adapter

    class _Fake(FakeAnthropic):
        instances: list[FakeAnthropic] = []
        calls: list[dict] = []
        response: object = None
        error: BaseException | None = None
        delay: float = 0.0

    monkeypatch.setattr(adapter, "Anthropic", _Fake)
    return _Fake
