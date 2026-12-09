"""Locks the structure of the test set and its answer key (story 3.1). No network, no model."""

import datetime
import json
import re
from collections import Counter
from pathlib import Path

import pytest

from app.config import MAX_CHARS

ROOT = Path(__file__).resolve().parents[2]
TESTSET = ROOT / "backend" / "testset"

ANNONSER = [
    "annonse-1-glamox.txt",
    "annonse-2-romerike-trainee.txt",
    "annonse-3-ge-healthcare.txt",
    "annonse-4-thansen.txt",
    "annonse-5-st-olavs-hospital.txt",
]
CVER = [
    "cv-1-maskiningenior.txt",
    "cv-2-sykepleier.txt",
    "cv-3-project-finance-en.txt",
]
FASIT = "fasit.json"
STATUSES = {"met", "partial", "missing"}
# The app's must-word list in backend/app/llm/prompt.py, matched as whole words.
MUST_RE = re.compile(
    r"(?<!\w)(?:krav|må|nødvendig|vi forventer|required|must|you need|we expect)(?!\w)",
    re.IGNORECASE,
)


def _fasit() -> dict:
    return json.loads((TESTSET / FASIT).read_bytes().decode("utf-8"))


def _text(name: str) -> str:
    return (TESTSET / name).read_bytes().decode("utf-8")


def test_testset_has_exactly_the_nine_files() -> None:
    names = sorted(p.name for p in TESTSET.iterdir())
    assert names == sorted([*ANNONSER, *CVER, FASIT])
    assert all((TESTSET / n).is_file() for n in names)


@pytest.mark.parametrize("name", [*ANNONSER, *CVER, FASIT])
def test_testset_files_are_lf_utf8_without_bom(name: str) -> None:
    raw = (TESTSET / name).read_bytes()
    assert not raw.startswith(b"\xef\xbb\xbf")
    assert b"\r" not in raw
    raw.decode("utf-8")


@pytest.mark.parametrize("name", [*ANNONSER, *CVER])
def test_testset_texts_fit_the_input_limit(name: str) -> None:
    text = _text(name)
    assert 0 < len(text) <= MAX_CHARS


def test_fasit_lists_every_annonse_with_source() -> None:
    annonser = _fasit()["annonser"]
    assert [a["id"] for a in annonser] == ["A1", "A2", "A3", "A4", "A5"]
    assert [a["fil"] for a in annonser] == ANNONSER
    for a in annonser:
        assert a["arbeidsgiver"].strip()
        assert a["stilling"].strip()
        assert a["sprak"] in {"no", "en"}
        assert (a["url"] or "").strip() or a["portal"].strip()
        datetime.date.fromisoformat(a["hentet"])
        assert isinstance(a["utelatt"], list)
    a3 = annonser[2]
    assert "ikke annonsen lenger" in a3["merknad"]
    a5 = annonser[4]
    assert a5["url"] == (
        "https://7483.webcruiter.no/Main2/Recruit/Public/5211777044?language=nb&link_source_id=0"
    )
    assert a5["portal"] == "Webcruiter"


def test_fasit_lists_every_cv() -> None:
    cver = _fasit()["cver"]
    assert [c["id"] for c in cver] == ["C1", "C2", "C3"]
    assert [c["fil"] for c in cver] == CVER
    for c in cver:
        assert c["sprak"] in {"no", "en"}
        assert c["beskrivelse"].strip()


def test_fasit_has_principles() -> None:
    prinsipper = _fasit()["prinsipper"]
    assert len(prinsipper) >= 1
    assert all(p.strip() for p in prinsipper)


def test_every_krav_is_well_formed_and_anchored_in_the_annonse() -> None:
    seen: set[str] = set()
    for a in _fasit()["annonser"]:
        text = _text(a["fil"])
        assert a["krav"], a["id"]
        for k in a["krav"]:
            assert re.fullmatch(rf"{a['id']}-\d{{2}}", k["id"])
            assert k["id"] not in seen
            seen.add(k["id"])
            assert k["type"] in {"must", "should"}
            assert k["tekst"].strip()
            assert k["utdrag"].strip()
            assert k["utdrag"] in text, k["id"]
            assert isinstance(k["nokkelord"], list)
            assert k["nokkelord"]
            assert all(isinstance(w, str) and w.strip() for w in k["nokkelord"])


def test_at_least_two_annonser_have_marked_must_requirements() -> None:
    marked = set()
    for a in _fasit()["annonser"]:
        for k in a["krav"]:
            if k["type"] != "must":
                continue
            if MUST_RE.search(k["utdrag"]):
                marked.add(a["id"])
    assert len(marked) >= 2


def test_every_must_krav_is_justified() -> None:
    for a in _fasit()["annonser"]:
        for k in a["krav"]:
            if k["type"] == "must":
                assert MUST_RE.search(k["utdrag"]) or k["id"] in (a["merknad"] or ""), k["id"]


def test_all_fifteen_combinations_cover_every_krav() -> None:
    fasit = _fasit()
    krav = {a["id"]: [k["id"] for k in a["krav"]] for a in fasit["annonser"]}
    kombinasjoner = fasit["kombinasjoner"]
    pairs = Counter((k["annonse"], k["cv"]) for k in kombinasjoner)
    expected = {(a, c) for a in krav for c in ("C1", "C2", "C3")}
    assert len(kombinasjoner) == 15
    assert set(pairs) == expected
    assert all(n == 1 for n in pairs.values())
    for k in kombinasjoner:
        assert list(k["status"]) == krav[k["annonse"]]
        assert set(k["status"].values()) <= STATUSES
        assert set(k["begrunnelser"]) <= set(k["status"])
        assert all(t.strip() for t in k["begrunnelser"].values())


def test_fasit_covers_all_statuses_and_a_missing_must() -> None:
    fasit = _fasit()
    types = {k["id"]: k["type"] for a in fasit["annonser"] for k in a["krav"]}
    statuses = [(rid, s) for k in fasit["kombinasjoner"] for rid, s in k["status"].items()]
    assert {s for _, s in statuses} == STATUSES
    assert sum(1 for a in fasit["annonser"] if any(k["type"] == "must" for k in a["krav"])) >= 2
    assert any(types[rid] == "must" and s == "missing" for rid, s in statuses)


@pytest.mark.parametrize("name", CVER)
def test_cvs_are_marked_fictional_and_use_fake_contact_details(name: str) -> None:
    text = _text(name)
    assert (
        "Fiktiv person, laget som testdata" in text
        or "Fictional person, created as test data" in text
    )
    for email in re.findall(r"[\w.+-]+@[\w.-]+", text):
        assert email.split("@")[1].rstrip(".") in {"eksempel.no", "example.com"}
    phones = re.findall(r"(?<!\d)(?<!\d )(?:\+47 ?)?((?:\d ?){7}\d)(?!\d)", text)
    assert phones
    for phone in phones:
        assert phone.replace(" ", "").startswith("000"), phone
    assert not re.search(r"\b\d{6} ?\d{5}\b", text)  # no Norwegian national ID number


def test_gitattributes_keeps_testset_lf() -> None:
    lines = (ROOT / ".gitattributes").read_text(encoding="utf-8").splitlines()
    assert "backend/testset/** text eol=lf" in lines


def test_committed_fasit_oversikt_matches_fasit() -> None:
    """`fasit-oversikt.md` is generated from `fasit.json`; it must not drift from it."""
    from scripts import lag_fasit_oversikt

    committed = lag_fasit_oversikt.OUT_FILE.read_bytes().decode("utf-8").replace("\r\n", "\n")
    assert lag_fasit_oversikt.render(_fasit()) == committed, (
        "fasit-oversikt.md is out of date: run `uv run python scripts/lag_fasit_oversikt.py`"
        " from backend/ and commit the result."
    )
