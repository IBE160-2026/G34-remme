import os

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
