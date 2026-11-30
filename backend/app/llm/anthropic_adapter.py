"""Anthropic adapter (AD-2, AD-8): one structured-output call to Claude, no retries."""

from __future__ import annotations

import threading
from collections.abc import Callable
from typing import Any

import anthropic
from anthropic import Anthropic
from pydantic import ValidationError

from app.llm.port import Extraction, ExtractionFailed, ExtractionResult, Usage, parse_extraction
from app.llm.prompt import SYSTEM_PROMPT, build_user_message

# Tuned in one place (story 2.4 / 3.3); tests and the memlog follow any change.
TIMEOUT_SECONDS = 60.0
# The httpx timeout above is per phase (connect, read, ...), not a total limit. This wall-clock
# deadline is the hard total for one call, so the backend always answers before the Next proxy
# gives up (AD-14: 60 s < proxyTimeout 75 s < fetch 90 s).
DEADLINE_SECONDS = TIMEOUT_SECONDS
MAX_TOKENS = 6000
EFFORT = "medium"
BETAS = ["server-side-fallback-2026-07-01"]
FALLBACKS = "default"


class AnthropicExtractor:
    """Calls `client.beta.messages.parse` once and maps every failure to `ExtractionFailed`."""

    def __init__(self, api_key: str, model: str, client: Any = None) -> None:
        self.model = model
        self._client = (
            client
            if client is not None
            else Anthropic(api_key=api_key.strip(), timeout=TIMEOUT_SECONDS, max_retries=0)
        )

    def extract(self, cv: str, annonse: str) -> Extraction:
        def call() -> Any:
            return self._client.beta.messages.parse(
                model=self.model,
                max_tokens=MAX_TOKENS,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": build_user_message(cv, annonse)}],
                output_format=ExtractionResult,
                output_config={"effort": EFFORT},
                betas=BETAS,
                fallbacks=FALLBACKS,
            )

        try:
            response = _call_with_deadline(call, DEADLINE_SECONDS)
        except _DeadlineExceeded:
            raise ExtractionFailed("timeout", model=self.model) from None
        except anthropic.APITimeoutError:
            raise ExtractionFailed("timeout", model=self.model) from None
        except anthropic.AnthropicError:
            raise ExtractionFailed("api_error", model=self.model) from None
        except ValidationError:
            raise ExtractionFailed("invalid", model=self.model) from None

        model = getattr(response, "model", None) or self.model
        usage = _usage(response)
        stop_reason = getattr(response, "stop_reason", None)
        if stop_reason == "refusal":
            raise ExtractionFailed("refusal", usage, model=model)
        if stop_reason != "end_turn":
            raise ExtractionFailed("stop_reason", usage, model=model)

        texts = [
            block.text
            for block in getattr(response, "content", None) or []
            if getattr(block, "type", None) == "text"
        ]
        if not texts:
            raise ExtractionFailed("invalid", usage, model=model)
        try:
            # Server-side fallback: the answer follows the last `fallback` block. The SDK has
            # already validated every text block, so a declined hop's non-JSON text never
            # gets here; it fails inside parse() as ValidationError -> invalid.
            result = parse_extraction(texts[-1])
        except ExtractionFailed as e:
            raise ExtractionFailed(e.reason, usage, model=model) from None
        return Extraction(result=result, model=model, usage=usage)


class _DeadlineExceeded(Exception):
    """The call did not finish within `DEADLINE_SECONDS`."""


def _call_with_deadline(call: Callable[[], Any], deadline: float) -> Any:
    """Runs `call` in a daemon thread and waits at most `deadline` seconds for it.

    On expiry the call is abandoned, not cancelled. The SDK's timeout bounds each phase, not
    the total, so the abandoned call may still finish later and be billed; its usage is then
    never logged. The daemon thread never blocks shutdown. An exception from the call is
    re-raised here, so the caller maps it as before.
    """
    outcome: dict[str, Any] = {}
    done = threading.Event()

    def run() -> None:
        try:
            outcome["value"] = call()
        except BaseException as e:  # noqa: BLE001 - handed back to the caller unchanged
            outcome["error"] = e
        finally:
            done.set()

    threading.Thread(target=run, name="anthropic-extract", daemon=True).start()
    if not done.wait(deadline):
        raise _DeadlineExceeded
    if "error" in outcome:
        raise outcome["error"]
    return outcome["value"]


def _usage(response: Any) -> Usage | None:
    usage = getattr(response, "usage", None)
    if usage is None:
        return None
    try:
        return Usage(input_tokens=int(usage.input_tokens), output_tokens=int(usage.output_tokens))
    except AttributeError, TypeError, ValueError:
        return None
