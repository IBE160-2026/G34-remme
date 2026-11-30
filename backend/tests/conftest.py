import os
import threading
from collections.abc import Iterator
from types import SimpleNamespace

# Must be set before `app` is imported, so the module-level app never sees a real key.
os.environ["ANTHROPIC_API_KEY"] = ""

import anthropic  # noqa: E402
import pytest  # noqa: E402


@pytest.fixture(autouse=True)
def _block_real_anthropic_client(monkeypatch: pytest.MonkeyPatch) -> None:
    """Fail the test if anything constructs a real Anthropic client."""

    def _fail(*_args, **_kwargs):
        pytest.fail("Tests must never construct a real Anthropic client")

    monkeypatch.setattr(anthropic.Anthropic, "__init__", _fail)
    monkeypatch.setattr(anthropic.AsyncAnthropic, "__init__", _fail)


class FakeAnthropic:
    """Stands in for `anthropic.Anthropic` inside `app.llm.anthropic_adapter`; no network.

    Set `response` (returned as is by `beta.messages.create`) or `error` (raised by it);
    `delay` makes `create` wait that many seconds first, like a slow API (`release` ends the
    wait early). Every construction is recorded in `instances`, every call in `calls`.
    """

    instances: list[FakeAnthropic] = []
    calls: list[dict] = []
    response: object = None
    error: BaseException | None = None
    delay: float = 0.0
    release: threading.Event = threading.Event()

    def __init__(self, **kwargs) -> None:
        self.kwargs = kwargs
        type(self).instances.append(self)
        self.beta = SimpleNamespace(messages=SimpleNamespace(create=self._create))

    def _create(self, **kwargs):
        cls = type(self)
        cls.calls.append(kwargs)
        if cls.delay:
            cls.release.wait(cls.delay)
        if cls.error is not None:
            raise cls.error
        return cls.response


def fake_response(
    text: str | None,
    *,
    stop_reason: str = "end_turn",
    model: str = "claude-opus-5-5",
    input_tokens: int = 1200,
    output_tokens: int = 300,
    iterations: list[dict] | None = None,
) -> SimpleNamespace:
    """A minimal `BetaMessage` look-alike: text block, stop_reason, model, usage.

    `iterations` are `usage.iterations` entries as dicts (`type`, `model`, tokens).
    """
    content = [] if text is None else [SimpleNamespace(type="text", text=text)]
    return SimpleNamespace(
        content=content,
        stop_reason=stop_reason,
        model=model,
        usage=SimpleNamespace(
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            iterations=None
            if iterations is None
            else [SimpleNamespace(**entry) for entry in iterations],
        ),
    )


@pytest.fixture
def fake_anthropic(monkeypatch: pytest.MonkeyPatch) -> Iterator[type[FakeAnthropic]]:
    """Replace the adapter's `Anthropic` with a recording fake (fresh state per test)."""
    import app.llm.anthropic_adapter as adapter

    class _Fake(FakeAnthropic):
        instances: list[FakeAnthropic] = []
        calls: list[dict] = []
        response: object = None
        error: BaseException | None = None
        delay: float = 0.0
        release = threading.Event()

    monkeypatch.setattr(adapter, "Anthropic", _Fake)
    yield _Fake
    # Finish calls abandoned at a shrunk deadline inside this test, so their late
    # `abandoned_call` line never lands in a later test's output.
    _Fake.release.set()
    for thread in threading.enumerate():
        if thread.name == "anthropic-extract":
            thread.join(timeout=2.0)
