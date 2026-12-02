"""Anthropic adapter (AD-2, AD-8): one structured-output call to Claude, no retries.

The call is `client.beta.messages.create` with the JSON-schema format in
`output_config.format`, so structured output stays on the server side. The answer is validated
only by the shared `parse_extraction`, so every answered call keeps its usage and model, also on
`max_tokens`, refusal and a declined fallback hop's text (story 2.4).
"""

from __future__ import annotations

import json
import logging
import threading
from collections.abc import Callable
from typing import Any

import anthropic
from anthropic import Anthropic
from pydantic import ValidationError

from app.llm.port import (
    Extraction,
    ExtractionFailed,
    ExtractionResult,
    ModelUsage,
    Usage,
    parse_extraction,
)
from app.llm.pricing import usage_log_fields
from app.llm.prompt import SYSTEM_PROMPT, build_user_message

# Tuned in one place (story 2.4 / 3.3); tests and the memlog follow any change.
TIMEOUT_SECONDS = 60.0
# The httpx timeout above is per phase (connect, read, ...), not a total limit. This wall-clock
# deadline is the hard total for one call, so the backend always answers before the Next proxy
# gives up (AD-14: 60 s < proxyTimeout 75 s < fetch 90 s).
DEADLINE_SECONDS = TIMEOUT_SECONDS
MAX_TOKENS = 7000
EFFORT = "low"
BETAS = ["server-side-fallback-2026-07-01"]
FALLBACKS = "default"
# The same `output_config.format` the SDK's `parse(output_format=ExtractionResult)` builds.
OUTPUT_FORMAT: dict[str, Any] = {
    "type": "json_schema",
    "schema": anthropic.transform_schema(ExtractionResult),
}
# Usage entries that are model sampling (a declined hop, the serving hop).
_PRICED_ITERATIONS = ("message", "fallback_message")

logger = logging.getLogger("app")


class AnthropicExtractor:
    """Calls `client.beta.messages.create` once and maps every failure to `ExtractionFailed`."""

    def __init__(
        self,
        api_key: str,
        model: str,
        client: Any = None,
        *,
        effort: str = EFFORT,
        max_tokens: int = MAX_TOKENS,
    ) -> None:
        self.model = model
        # Overridable only for the test-set script (story 3.2); the app uses the defaults.
        self.effort = effort
        self.max_tokens = max_tokens
        self._client = (
            client
            if client is not None
            else Anthropic(api_key=api_key.strip(), timeout=TIMEOUT_SECONDS, max_retries=0)
        )

    def extract(self, cv: str, annonse: str) -> Extraction:
        def call() -> Any:
            return self._client.beta.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": build_user_message(cv, annonse)}],
                output_config={"effort": self.effort, "format": OUTPUT_FORMAT},
                betas=BETAS,
                fallbacks=FALLBACKS,
            )

        try:
            response = _call_with_deadline(call, DEADLINE_SECONDS, on_late=self._log_abandoned)
        except _DeadlineExceeded:
            raise ExtractionFailed("timeout", model=self.model) from None
        except anthropic.APITimeoutError:
            raise ExtractionFailed("timeout", model=self.model) from None
        except anthropic.AnthropicError:
            raise ExtractionFailed("api_error", model=self.model) from None
        except ValidationError:  # defensive: `create` does not validate the answer text
            raise ExtractionFailed("invalid", model=self.model) from None

        model = getattr(response, "model", None) or self.model
        usage = _usage(response, self.model)
        stop_reason = getattr(response, "stop_reason", None)
        if stop_reason == "refusal":
            raise ExtractionFailed("refusal", usage, model=model)
        if stop_reason != "end_turn":
            raise ExtractionFailed("stop_reason", usage, model=model)

        answer = _answer_text(response)
        if answer is None:
            raise ExtractionFailed("invalid", usage, model=model)
        try:
            result = parse_extraction(answer)
        except ExtractionFailed as e:
            raise ExtractionFailed(e.reason, usage, model=model) from None
        return Extraction(result=result, model=model, usage=usage)

    def _log_abandoned(self, response: Any) -> None:
        """One content-free line when a call abandoned at the deadline still returns."""
        try:
            model = getattr(response, "model", None) or self.model
            usage = _usage(response, self.model)
            record = {"event": "abandoned_call", "model": model, **usage_log_fields(usage, model)}
            logger.info(json.dumps(record))
        except Exception as e:  # noqa: BLE001 - a late log line must never crash the worker thread
            # Only the exception type, never its message. logging never raises from handlers.
            logger.warning(
                json.dumps({"event": "abandoned_call_log_failed", "error": type(e).__name__})
            )


class _DeadlineExceeded(Exception):
    """The call did not finish within `DEADLINE_SECONDS`."""


def _call_with_deadline(
    call: Callable[[], Any],
    deadline: float,
    on_late: Callable[[Any], None] | None = None,
) -> Any:
    """Runs `call` in a daemon thread and waits at most `deadline` seconds for it.

    On expiry the call is abandoned, not cancelled: the SDK's timeout bounds each phase, not the
    total, so it may still finish later and be billed. If it then returns a value, `on_late`
    gets it once (a late exception is dropped). A lock decides "returned in time" versus
    "abandoned", so exactly one of the two paths sees the result. The daemon thread never blocks
    shutdown. An exception from a call that returns in time is re-raised here, so the caller
    maps it as before.
    """
    outcome: dict[str, Any] = {}
    done = threading.Event()
    lock = threading.Lock()
    abandoned = False

    def run() -> None:
        value: Any = None
        error: BaseException | None = None
        try:
            value = call()
        except BaseException as e:  # noqa: BLE001 - handed back to the caller unchanged
            error = e
        with lock:
            late = abandoned
            if not late:
                if error is not None:
                    outcome["error"] = error
                else:
                    outcome["value"] = value
                done.set()
        if late and error is None and on_late is not None:
            on_late(value)

    threading.Thread(target=run, name="anthropic-extract", daemon=True).start()
    if not done.wait(deadline):
        with lock:
            if not done.is_set():
                abandoned = True
                raise _DeadlineExceeded
    if "error" in outcome:
        raise outcome["error"]
    return outcome["value"]


def _answer_text(response: Any) -> str | None:
    """The last text block after the last `fallback` block (a declined hop's text is ignored)."""
    blocks = list(getattr(response, "content", None) or [])
    types = [getattr(block, "type", None) for block in blocks]
    start = len(types) - types[::-1].index("fallback") if "fallback" in types else 0
    texts = [block.text for block in blocks[start:] if getattr(block, "type", None) == "text"]
    return texts[-1] if texts else None


def _usage(response: Any, configured_model: str) -> Usage | None:
    """Totals and per-model parts from `usage.iterations`, else top-level usage.

    With server-side fallback, top-level usage covers only the attempt that produced the
    message; `usage.iterations` is the per-attempt source of truth.
    """
    usage = getattr(response, "usage", None)
    if usage is None:
        return None
    try:
        iterations = getattr(usage, "iterations", None)
        if isinstance(iterations, list) and iterations:
            parts = tuple(
                ModelUsage(
                    model=getattr(entry, "model", None) or configured_model,
                    input_tokens=int(entry.input_tokens),
                    output_tokens=int(entry.output_tokens),
                )
                for entry in iterations
                if getattr(entry, "type", None) in _PRICED_ITERATIONS
            )
            if parts:
                return Usage(
                    input_tokens=sum(p.input_tokens for p in parts),
                    output_tokens=sum(p.output_tokens for p in parts),
                    by_model=parts,
                )
        return Usage(input_tokens=int(usage.input_tokens), output_tokens=int(usage.output_tokens))
    except AttributeError, TypeError, ValueError:
        return None
