import pytest

from app.llm import pricing
from app.llm.port import ModelUsage, Usage
from app.llm.pricing import cost_usd, usage_log_fields


def test_constants() -> None:
    assert pricing.PRICES_USD_PER_MTOK == {
        "claude-opus-5-5": (4.0, 20.0),
        "claude-opus-5": (5.0, 25.0),
        "claude-opus-4-8": (5.0, 25.0),
    }
    assert pricing.USD_TO_NOK == 9.61


def test_ad8_example_constant_12000_in_6000_out() -> None:
    usd = cost_usd(Usage(12_000, 6_000), "claude-opus-5-5")
    assert usd == pytest.approx(0.168)
    assert round(usd * pricing.USD_TO_NOK, 2) == 1.61


def test_normal_result() -> None:
    assert usage_log_fields(Usage(1200, 300), "claude-opus-5-5") == {
        "tokens": {"input": 1200, "output": 300},
        "cost": {"usd": 0.0108, "nok": 0.1038},
    }


def test_per_model_parts_are_summed() -> None:
    usage = Usage(
        2100,
        600,
        (ModelUsage("claude-opus-5-5", 1000, 200), ModelUsage("claude-opus-5", 1100, 400)),
    )
    # The parts decide the price, not the extraction's model.
    assert cost_usd(usage, "claude-x") == pytest.approx(0.008 + 0.0155)


@pytest.mark.parametrize("model", ["fixture", "claude-x", "claude-sonnet-5", None])
def test_unknown_model_is_never_estimated(model) -> None:
    assert cost_usd(Usage(1200, 300), model) is None


def test_unknown_model_in_a_part_is_never_estimated() -> None:
    usage = Usage(2, 2, (ModelUsage("claude-opus-5-5", 1, 1), ModelUsage("claude-x", 1, 1)))
    assert cost_usd(usage, "claude-opus-5-5") is None


def test_no_usage() -> None:
    assert cost_usd(None, "claude-opus-5-5") is None
    assert usage_log_fields(None, "fixture") == {
        "tokens": {"input": None, "output": None},
        "cost": {"usd": None, "nok": None},
    }


def test_existing_usage_equality_is_kept() -> None:
    assert Usage(1, 2) == Usage(input_tokens=1, output_tokens=2, by_model=())
