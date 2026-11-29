import unicodedata
from dataclasses import FrozenInstanceError

import pytest

from app.domain import Requirement, check_quote, check_quotes, normalize


def req(status="met", quote="Python", hint=None, type_="must", text="Python") -> Requirement:
    return Requirement(text=text, type=type_, status=status, quote=quote, hint=hint)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("a  b", "a b"),
        ("a\tb", "a b"),
        ("a\nb", "a b"),
        ("a\r\nb", "a b"),
        ("  a \t\r\n b  ", "a b"),
        ("", ""),
        (" \n\t ", ""),
    ],
)
def test_normalize_whitespace(raw: str, expected: str) -> None:
    assert normalize(raw) == expected


def test_normalize_nfd_to_nfc() -> None:
    nfd = unicodedata.normalize("NFD", "å")
    assert nfd != "å"
    assert normalize(nfd) == "å"


def test_quote_with_other_whitespace_is_accepted_unchanged() -> None:
    r = req(quote="Leder team")
    assert check_quote(r, "Jeg er Leder\r\n  team i firma") is r


def test_nfd_quote_matches_nfc_cv() -> None:
    r = req(quote=unicodedata.normalize("NFD", "Ålesund"))
    assert check_quote(r, "Bor i Ålesund.") is r


@pytest.mark.parametrize("quote", ["python", "Python!"])
def test_case_or_punctuation_mismatch_is_rejected(quote: str) -> None:
    r = req(quote=quote)
    out = check_quote(r, "Python.")
    assert out.status == "missing"
    assert out.quote is None
    assert out.hint is None
    assert out.downgraded is True
    assert out.rejected_quote == quote
    assert out.text == r.text and out.type == r.type


def test_partial_with_fabricated_quote_is_downgraded_keeping_original_quote() -> None:
    original = "  Lang  erfaring\n"
    r = req(status="partial", quote=original, hint="Vis mer")
    out = check_quote(r, "Kort erfaring")
    assert out == Requirement(
        text=r.text,
        type=r.type,
        status="missing",
        quote=None,
        hint=None,
        downgraded=True,
        rejected_quote=original,
    )
    # Original object is untouched (immutability).
    assert r.status == "partial" and r.quote == original


@pytest.mark.parametrize("status", ["met", "partial"])
def test_met_or_partial_without_quote_is_downgraded(status: str) -> None:
    hint = None if status == "met" else "h"
    out = check_quote(req(status=status, quote=None, hint=hint), "Python")
    assert out.status == "missing"
    assert out.downgraded is True
    assert out.quote is None
    assert out.hint is None


def test_model_missing_is_returned_unchanged() -> None:
    r = req(status="missing", quote=None, hint="Legg til")
    assert check_quote(r, "anything") is r


def test_requirement_is_frozen() -> None:
    r = req()
    with pytest.raises(FrozenInstanceError):
        r.status = "missing"  # type: ignore[misc]


def test_check_quotes_preserves_order_and_length() -> None:
    reqs = [
        req(text="a", quote="Python"),
        req(text="b", quote="Rust"),
        req(text="c", status="missing", quote=None, hint="h"),
    ]
    out = check_quotes(reqs, "Python og Java")
    assert [r.text for r in out] == ["a", "b", "c"]
    assert [r.status for r in out] == ["met", "missing", "missing"]
    assert [r.downgraded for r in out] == [False, True, False]


CV = "Jeg har ledet et team på fem.\nSkriver Python daglig."


@pytest.mark.parametrize(
    ("before", "after"),
    [
        # met (accepted)
        (
            req(status="met", quote="Python daglig", hint=None),
            req(status="met", quote="Python daglig", hint=None),
        ),
        # partial (accepted)
        (
            req(status="partial", quote="ledet et team", hint="Tallfest det"),
            req(status="partial", quote="ledet et team", hint="Tallfest det"),
        ),
        # missing from the model
        (
            req(status="missing", quote=None, hint="Legg til Docker"),
            req(status="missing", quote=None, hint="Legg til Docker"),
        ),
        # missing (downgraded)
        (
            req(status="met", quote="Kubernetes-ekspert", hint=None),
            Requirement(
                text="Python",
                type="must",
                status="missing",
                quote=None,
                hint=None,
                downgraded=True,
                rejected_quote="Kubernetes-ekspert",
            ),
        ),
    ],
)
def test_invariant_table_rows(before: Requirement, after: Requirement) -> None:
    out = check_quote(before, CV)
    assert out == after
    if out.status == "met":
        assert out.quote and out.hint is None and not out.downgraded and out.rejected_quote is None
    elif out.status == "partial":
        assert out.quote and out.hint and not out.downgraded and out.rejected_quote is None
    elif out.downgraded:
        assert out.quote is None and out.hint is None and out.rejected_quote
    else:
        assert out.quote is None and out.hint and out.rejected_quote is None
