import math
from fractions import Fraction
from itertools import combinations_with_replacement

import pytest

from app.domain import (
    Requirement,
    half_points,
    half_points_max,
    match_score,
    potential_score,
    score_from_half_points,
)


def r(type_: str, status: str, downgraded: bool = False) -> Requirement:
    if downgraded:
        return Requirement(
            text="x",
            type=type_,
            status="missing",
            quote=None,
            hint=None,
            downgraded=True,
            rejected_quote="fake",
        )
    quote = None if status == "missing" else "q"
    hint = None if status == "met" else "h"
    return Requirement(text="x", type=type_, status=status, quote=quote, hint=hint)


def fraction_half_up(a2: int, m2: int) -> int:
    return math.floor(Fraction(100 * a2, m2) + Fraction(1, 2))


@pytest.mark.parametrize(
    ("type_", "status", "points", "points_max"),
    [
        ("must", "met", 4, 4),
        ("must", "partial", 2, 4),
        ("must", "missing", 0, 4),
        ("should", "met", 2, 2),
        ("should", "partial", 1, 2),
        ("should", "missing", 0, 2),
    ],
)
def test_half_point_tables(type_: str, status: str, points: int, points_max: int) -> None:
    req = r(type_, status)
    assert half_points(req) == points
    assert half_points_max(req) == points_max
    assert isinstance(half_points(req), int)


def test_all_met_is_100() -> None:
    reqs = [r("must", "met"), r("should", "met"), r("must", "met")]
    assert match_score(reqs) == 100
    assert potential_score(reqs) is None


def test_one_must_partial_is_below_100() -> None:
    assert match_score([r("must", "met"), r("must", "partial")]) == 75
    assert match_score([r("must", "met"), r("must", "partial")]) < 100


def test_one_should_missing_is_below_100() -> None:
    assert match_score([r("must", "met"), r("should", "missing")]) < 100


def test_golden_values() -> None:
    reqs = [r("must", "met"), r("must", "partial")]
    assert match_score(reqs) == 75
    assert potential_score(reqs) == 100


@pytest.mark.parametrize(
    ("a2", "m2", "expected"),
    [
        (179, 200, 90),  # 89.5 % -> 90
        (448, 500, 90),  # 89.6 % -> 90
        (447, 500, 89),  # 89.4 % -> 89
        (0, 4, 0),
        (4, 4, 100),
        (1, 3, 33),
        (2, 3, 67),
    ],
)
def test_half_up_rounding(a2: int, m2: int, expected: int) -> None:
    assert score_from_half_points(a2, m2) == expected


def test_match_score_rounds_89_5_percent_up_on_a_list() -> None:
    reqs = (
        [r("must", "met")] * 44
        + [r("must", "partial")]
        + [r("must", "missing")] * 4
        + [r("should", "partial"), r("should", "missing")]
    )
    assert sum(half_points(q) for q in reqs) == 179
    assert sum(half_points_max(q) for q in reqs) == 200
    assert match_score(reqs) == 90


def test_score_from_half_points_rejects_zero_max() -> None:
    with pytest.raises(ValueError):
        score_from_half_points(0, 0)


def test_deterministic() -> None:
    reqs = [r("must", "partial"), r("should", "met"), r("should", "missing")]
    assert len({match_score(reqs) for _ in range(50)}) == 1
    assert len({potential_score(reqs) for _ in range(50)}) == 1


def test_empty_list_raises() -> None:
    with pytest.raises(ValueError):
        match_score([])
    with pytest.raises(ValueError):
        potential_score([])


def test_potential_none_without_partial() -> None:
    assert potential_score([r("must", "met"), r("should", "missing")]) is None


def test_potential_downgraded_stays_zero() -> None:
    reqs = [r("must", "partial"), r("must", "met", downgraded=True)]
    # a2 = 2, m2 = 8 -> 25; potential: partial as met -> 4/8 -> 50; downgraded stays 0.
    assert match_score(reqs) == 25
    assert potential_score(reqs) == 50


def test_potential_none_when_equal_to_match_score() -> None:
    # One should partial among many musts met: 1 half-point difference out of 202.
    reqs = [r("must", "met")] * 50 + [r("should", "partial")]
    # a2 = 201, m2 = 202 -> 99.50 % -> 100; potential 100 -> equal -> None.
    assert match_score(reqs) == 100
    assert potential_score(reqs) is None


COMBOS = [
    (type_, status) for type_ in ("must", "should") for status in ("met", "partial", "missing")
]
PROTOTYPES = {combo: r(*combo) for combo in COMBOS}


def test_exhaustive_against_fraction_up_to_20_requirements() -> None:
    checked = 0
    for size in range(1, 21):
        for multiset in combinations_with_replacement(COMBOS, size):
            reqs = [PROTOTYPES[c] for c in multiset]
            a2 = sum(half_points(q) for q in reqs)
            m2 = sum(half_points_max(q) for q in reqs)
            expected = fraction_half_up(a2, m2)
            score = match_score(reqs)
            assert score == expected, (multiset, a2, m2)

            has_partial = any(s == "partial" for _, s in multiset)
            p2 = sum(
                half_points(PROTOTYPES[(t, "met" if s == "partial" else s)]) for t, s in multiset
            )
            expected_potential = fraction_half_up(p2, m2)
            if not has_partial or expected_potential == expected:
                assert potential_score(reqs) is None, multiset
            else:
                assert potential_score(reqs) == expected_potential, multiset
            checked += 1
    # C(26, 6) - 1 multisets of six combinations with size 1..20.
    assert checked == math.comb(26, 6) - 1
