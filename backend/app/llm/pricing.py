"""Prices and cost per analysis (AD-7): the only place prices and the exchange rate live.

Must not import `anthropic`: `app.api` imports this module, and import-linter forbids any
indirect `anthropic` import outside `app.llm`'s adapter.
"""

from __future__ import annotations

from app.llm.port import Usage

# USD per million tokens (input, output). Opus 5.5 is the only configured model; Opus 5 and
# Opus 4.8 are the permitted server-side fallback targets for it. Cache tokens are not priced
# (the app does not use prompt caching). Unknown models are never estimated.
PRICES_USD_PER_MTOK: dict[str, tuple[float, float]] = {
    "claude-opus-5-5": (4.0, 20.0),
    "claude-opus-5": (5.0, 25.0),
    "claude-opus-4-8": (5.0, 25.0),
}
USD_TO_NOK = 9.61


def _price(model: str | None, input_tokens: int, output_tokens: int) -> float | None:
    prices = PRICES_USD_PER_MTOK.get(model) if model is not None else None
    if prices is None:
        return None
    price_in, price_out = prices
    return (input_tokens * price_in + output_tokens * price_out) / 1_000_000


def cost_usd(usage: Usage | None, model: str | None) -> float | None:
    """Cost in USD: per `by_model` part when present, else the totals at `model`'s price.

    `None` when there is no usage or any model involved has no known price.
    """
    if usage is None:
        return None
    if not usage.by_model:
        return _price(model, usage.input_tokens, usage.output_tokens)
    total = 0.0
    for part in usage.by_model:
        cost = _price(part.model, part.input_tokens, part.output_tokens)
        if cost is None:
            return None
        total += cost
    return total


def usage_log_fields(usage: Usage | None, model: str | None) -> dict:
    """The `tokens` and `cost` fields of a log line. Never contains content."""
    usd = cost_usd(usage, model)
    return {
        "tokens": {
            "input": usage.input_tokens if usage is not None else None,
            "output": usage.output_tokens if usage is not None else None,
        },
        "cost": {
            "usd": round(usd, 6) if usd is not None else None,
            "nok": round(usd * USD_TO_NOK, 4) if usd is not None else None,
        },
    }
