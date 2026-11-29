import pytest

from app.domain import (
    Requirement,
    count_requirements,
    evaluate,
    show_good_match,
    sort_requirements,
)


def r(text: str, type_: str, status: str, quote: str | None = None) -> Requirement:
    if status in ("met", "partial") and quote is None:
        quote = text
    hint = None if status == "met" else "hint"
    return Requirement(text=text, type=type_, status=status, quote=quote, hint=hint)


def test_sort_order_status_then_type() -> None:
    reqs = [
        r("a", "should", "missing"),
        r("b", "must", "missing"),
        r("c", "should", "partial"),
        r("d", "must", "partial"),
        r("e", "should", "met"),
        r("f", "must", "met"),
    ]
    assert [x.text for x in sort_requirements(reqs)] == ["f", "e", "d", "c", "b", "a"]


def test_sort_is_stable() -> None:
    reqs = [r("first", "must", "met"), r("x", "should", "missing"), r("second", "must", "met")]
    assert [x.text for x in sort_requirements(reqs)] == ["first", "second", "x"]


@pytest.mark.parametrize(("score", "expected"), [(89, False), (90, True), (100, True), (0, False)])
def test_show_good_match(score: int, expected: bool) -> None:
    assert show_good_match(score) is expected


def test_counts() -> None:
    reqs = [
        r("a", "must", "met"),
        r("b", "should", "met"),
        r("c", "must", "partial"),
        r("d", "should", "missing"),
        r("e", "should", "missing"),
    ]
    c = count_requirements(reqs)
    assert (c.met.must, c.met.should, c.met.total) == (1, 1, 2)
    assert (c.partial.must, c.partial.should, c.partial.total) == (1, 0, 1)
    assert (c.missing.must, c.missing.should, c.missing.total) == (0, 2, 2)
    assert c.downgraded == 0


CV = "Fem år med Python.\nLedet  et team på fire.\nNoe SQL."


def mixed() -> list[Requirement]:
    return [
        r("Docker", "should", "missing"),
        r("Python", "must", "met", quote="Fem år med Python."),
        r("Kubernetes", "must", "met", quote="Kubernetes i produksjon"),  # fabricated
        r("Ledelse", "must", "partial", quote="Ledet et team"),
        r("SQL", "should", "partial", quote="Noe SQL"),
        r("Go", "should", "met", quote="Go"),  # fabricated
    ]


def test_evaluate_end_to_end() -> None:
    res = evaluate(mixed(), CV)

    texts = [s.requirement.text for s in res.requirements]
    assert texts == ["Python", "Ledelse", "SQL", "Kubernetes", "Docker", "Go"]
    statuses = [s.requirement.status for s in res.requirements]
    assert statuses == ["met", "partial", "partial", "missing", "missing", "missing"]

    kube = res.requirements[3].requirement
    assert kube.downgraded and kube.rejected_quote == "Kubernetes i produksjon"
    assert kube.quote is None and kube.hint is None
    go = res.requirements[5].requirement
    assert go.downgraded and go.rejected_quote == "Go"

    # half-points: Python 4/4, Ledelse 2/4, SQL 1/2, Kubernetes 0/4, Docker 0/2, Go 0/2
    # a2 = 7, m2 = 18 -> 38.89 % -> 39; potential: 4+4+2 = 10/18 -> 55.56 % -> 56
    assert res.match_score == 39
    assert res.potential_score == 56
    assert res.show_good_match is False
    assert res.points_achieved == 3.5
    assert res.points_max == 9.0
    assert [s.points for s in res.requirements] == [2.0, 1.0, 0.5, 0.0, 0.0, 0.0]
    assert [s.points_max for s in res.requirements] == [2.0, 2.0, 1.0, 2.0, 1.0, 1.0]

    c = res.counts
    assert (c.met.must, c.met.should, c.met.total) == (1, 0, 1)
    assert (c.partial.must, c.partial.should, c.partial.total) == (1, 1, 2)
    assert (c.missing.must, c.missing.should, c.missing.total) == (1, 2, 3)
    assert c.downgraded == 2


def test_points_only_whole_or_half() -> None:
    res = evaluate(mixed(), CV)
    values = [res.points_achieved, res.points_max]
    for s in res.requirements:
        values += [s.points, s.points_max]
    for v in values:
        assert (v * 2) == int(v * 2)


def test_evaluate_all_met_good_match() -> None:
    res = evaluate([r("Python", "must", "met", quote="Python")], CV)
    assert res.match_score == 100
    assert res.potential_score is None
    assert res.show_good_match is True


def test_evaluate_empty_raises() -> None:
    with pytest.raises(ValueError):
        evaluate([], CV)
