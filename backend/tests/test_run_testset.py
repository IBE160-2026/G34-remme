"""The test-set script (story 3.2), always with a fake extractor: never the network (AD-9)."""

from __future__ import annotations

import datetime
import io
import json
import subprocess
from pathlib import Path

import pytest

from app.config import Settings
from app.llm.port import (
    ExtractedRequirement,
    Extraction,
    ExtractionFailed,
    ExtractionResult,
    Usage,
)
from scripts import run_testset as rt

TODAY = datetime.date(2026, 11, 30)
TEXT_MARK = "KRAVTEKST"
HINT_MARK = "HINTTEKST-hemmelig"
FAKE_QUOTE = "Dette sitatet finnes ikke i noen CV"
DEFAULT_USAGE = Usage(1000, 500)


def _quote(cv: str) -> str:
    """A real line from the CV (long enough to be distinctive)."""
    return max((line.strip() for line in cv.splitlines()), key=len)


class FakeExtractor:
    """Answers each pair from the answer key: one requirement per key requirement, linkable."""

    def __init__(
        self,
        fasit: dict,
        ads: dict[str, str],
        cvs: dict[str, str],
        *,
        usage: Usage = DEFAULT_USAGE,
        flip: dict[tuple[str, str], dict[str, str]] | None = None,
        fail: set[tuple[str, str]] = frozenset(),
        fabricate: set[tuple[str, str]] = frozenset(),
        extra_unlinked: bool = False,
        drop: frozenset[tuple[str, str, str]] = frozenset(),
        model: str = rt.MODEL,
        fail_usage: Usage | None = DEFAULT_USAGE,
        interrupt_at: int | None = None,
    ) -> None:
        self.by_text = {
            (ads[c["annonse"]], cvs[c["cv"]]): (c["annonse"], c["cv"])
            for c in fasit["kombinasjoner"]
        }
        self.fasit = fasit
        self.usage = usage
        self.flip = flip or {}
        self.fail = fail
        self.fabricate = fabricate
        self.extra_unlinked = extra_unlinked
        self.drop = drop
        self.model = model
        self.fail_usage = fail_usage
        self.interrupt_at = interrupt_at
        self.calls = 0

    def extract(self, cv: str, annonse: str) -> Extraction:
        self.calls += 1
        if self.calls == self.interrupt_at:
            raise KeyboardInterrupt
        ad, cv_id = self.by_text[(annonse, cv)]
        if (ad, cv_id) in self.fail:
            raise ExtractionFailed("timeout", self.fail_usage, model=self.model)
        combo = next(
            c for c in self.fasit["kombinasjoner"] if c["annonse"] == ad and c["cv"] == cv_id
        )
        krav = next(a for a in self.fasit["annonser"] if a["id"] == ad)["krav"]
        quote = FAKE_QUOTE if (ad, cv_id) in self.fabricate else _quote(cv)
        reqs = []
        for k in krav:
            if (ad, cv_id, k["id"]) in self.drop:
                continue
            status = self.flip.get((ad, cv_id), {}).get(k["id"], combo["status"][k["id"]])
            reqs.append(
                ExtractedRequirement(
                    text=f"{TEXT_MARK} " + " ".join(k["nokkelord"]),
                    type=k["type"],
                    status=status,
                    quote=None if status == "missing" else quote,
                    hint=None if status == "met" else HINT_MARK,
                )
            )
        if self.extra_unlinked:
            reqs.append(
                ExtractedRequirement(
                    text=f"{TEXT_MARK} zzz", type="should", status="met", quote=quote, hint=None
                )
            )
        return Extraction(ExtractionResult(requirements=reqs), self.model, self.usage)


@pytest.fixture(scope="module")
def testset() -> tuple[dict, dict[str, str], dict[str, str]]:
    return rt.load_testset()


def _main(
    tmp_path: Path, testset, *, argv=(), **fake_kwargs
) -> tuple[int, str, Path, FakeExtractor]:
    fasit, ads, cvs = testset
    fake = FakeExtractor(fasit, ads, cvs, **fake_kwargs)
    out = io.StringIO()
    code = rt.main(
        list(argv),
        settings=Settings(anthropic_api_key="sk-test"),
        make_extractor=lambda key, effort, max_tokens: fake,
        results_dir=tmp_path,
        today=TODAY,
        out=out,
    )
    reports = sorted(tmp_path.glob("*.md"))
    return code, out.getvalue(), reports[-1] if reports else tmp_path / "none", fake


def _assert_content_free(text: str, testset) -> None:
    _, ads, cvs = testset
    assert TEXT_MARK not in text
    assert HINT_MARK not in text
    assert FAKE_QUOTE not in text
    for cv in cvs.values():
        assert _quote(cv) not in text
        for line in cv.splitlines():
            if len(line.strip()) > 25:
                assert line.strip() not in text
    for ad in ads.values():
        for line in ad.splitlines():
            if len(line.strip()) > 25:
                assert line.strip() not in text


# --- no key -----------------------------------------------------------------


def test_without_key_stops_before_any_call(tmp_path, capsys) -> None:
    def boom(*_args):
        raise AssertionError("no extractor may be made without a key")

    code = rt.main(
        [], settings=Settings(anthropic_api_key="  "), make_extractor=boom, results_dir=tmp_path
    )
    assert code == 1
    assert "ANTHROPIC_API_KEY" in capsys.readouterr().err
    assert list(tmp_path.iterdir()) == []


@pytest.mark.parametrize(
    "argv",
    [
        ["--max-tokens", "0"],
        ["--effort", "hgih"],
        ["--effort", "../x"],
        ["--max-usd", "0"],
        ["--max-usd", "-1"],
        ["--max-usd", "nan"],
        ["--max-usd", "inf"],
    ],
)
def test_invalid_arguments_stop_before_any_call(argv) -> None:
    with pytest.raises(SystemExit):
        rt.parse_args(argv)


def test_default_factory_sends_setup_and_fixed_model(tmp_path, fake_anthropic) -> None:
    from conftest import fake_response

    fixture = Path(__file__).resolve().parent / "fixtures" / "valid.json"
    fake_anthropic.response = fake_response(json.loads(fixture.read_text("utf-8"))["text"])
    code = rt.main(
        ["--effort", "medium", "--max-tokens", "6000", "--max-usd", "100"],
        settings=Settings(anthropic_api_key="sk-test", anthropic_model="claude-other"),
        results_dir=tmp_path,
        today=TODAY,
        out=io.StringIO(),
    )
    assert code == 0
    assert len(fake_anthropic.calls) == 15
    call = fake_anthropic.calls[0]
    assert call["model"] == "claude-opus-5-5"
    assert call["max_tokens"] == 6000
    assert call["output_config"]["effort"] == "medium"


# --- full run -----------------------------------------------------------------


def test_perfect_run_writes_report_with_setup_and_passes(tmp_path, testset) -> None:
    code, out, report_file, fake = _main(tmp_path, testset)
    assert code == 0
    assert fake.calls == 15
    assert report_file.name == "2026-11-30-claude-opus-5-5.md"
    report = report_file.read_text(encoding="utf-8")
    assert "| claude-opus-5-5 | low | 7000 | 2026-11-30 |" in report
    assert "ikke bestått" not in report
    assert "100,0 %" in report
    assert out.count("/15]") == 15
    _assert_content_free(report, testset)
    _assert_content_free(out, testset)
    # The local helper file holds the requirement texts, and only those.
    local = json.loads((tmp_path / "lokal" / "2026-11-30-claude-opus-5-5.json").read_text("utf-8"))
    assert len(local) == 15
    entries = [e for pair in local.values() for e in pair]
    assert all(e["tekst"].startswith(TEXT_MARK) for e in entries)
    raw = json.dumps(local, ensure_ascii=False)
    assert HINT_MARK not in raw and FAKE_QUOTE not in raw


def test_setup_in_file_name_and_no_overwrite(tmp_path, testset) -> None:
    _main(tmp_path, testset)
    _main(tmp_path, testset)
    _main(tmp_path, testset, argv=["--effort", "medium", "--max-tokens", "6000"])
    names = sorted(p.name for p in tmp_path.glob("*.md"))
    assert names == [
        "2026-11-30-claude-opus-5-5-2.md",
        "2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.md",
        "2026-11-30-claude-opus-5-5.md",
    ]
    setup = (tmp_path / names[1]).read_text(encoding="utf-8")
    assert "| claude-opus-5-5 | medium | 6000 |" in setup


def test_report_path_default_setup_and_suffix(tmp_path) -> None:
    first = rt.report_path(tmp_path, TODAY, rt.EFFORT, rt.MAX_TOKENS)
    assert first.name == "2026-11-30-claude-opus-5-5.md"
    first.write_text("x")
    assert rt.report_path(tmp_path, TODAY, rt.EFFORT, rt.MAX_TOKENS).name.endswith("-5-5-2.md")
    other = rt.report_path(tmp_path, TODAY, rt.EFFORT, 8000)
    assert other.name == "2026-11-30-claude-opus-5-5-effort-low-max-tokens-8000.md"


# --- linking ------------------------------------------------------------------


def test_match_unique_zero_and_tie() -> None:
    krav = [
        {"id": "X-01", "nokkelord": ["python", "sql"]},
        {"id": "X-02", "nokkelord": ["førerkort"]},
        {"id": "X-03", "nokkelord": ["engelsk"]},
    ]
    links = rt.match_requirements(["Python og SQL", "ingenting her", "Førerkort, engelsk"], krav)
    assert links[0] == rt.Link(1, "X-01")
    assert links[1] == rt.Link(2, None, ())
    assert links[2] == rt.Link(3, None, ("X-02", "X-03"))


def test_keyword_must_start_at_a_word_boundary() -> None:
    krav = [{"id": "X-01", "nokkelord": ["it"]}, {"id": "X-02", "nokkelord": ["maskin"]}]
    links = rt.match_requirements(["Works with others", "IT-kunnskap", "maskiningeniør"], krav)
    assert links[0].krav_id is None
    assert links[1].krav_id == "X-01"
    assert links[2].krav_id == "X-02"


def test_unresolved_links_listed_by_id_only(tmp_path, testset) -> None:
    _, out, report_file, _ = _main(tmp_path, testset, extra_unlinked=True)
    report = report_file.read_text(encoding="utf-8")
    assert "## Til manuell avgjørelse" in report
    assert "| ingen treff | |" in report
    assert "lokal/2026-11-30-claude-opus-5-5.json" in report
    assert "Truffet uten kobling til fasiten (ikke med i tallet over): 15" in report
    _assert_content_free(report, testset)


# --- measures -------------------------------------------------------------------


def test_downgraded_quotes_fail_sm1(tmp_path, testset) -> None:
    _, _, report_file, _ = _main(tmp_path, testset, fabricate={("A1", "C1")})
    report = report_file.read_text(encoding="utf-8")
    assert "SM-1 sitater ordrett" in report
    sm1 = next(line for line in report.splitlines() if line.startswith("| SM-1"))
    assert "ikke bestått" in sm1
    _assert_content_free(report, testset)


def test_failed_pair_counts_as_not_found_and_run_continues(tmp_path, testset) -> None:
    fasit, _, _ = testset
    code, out, report_file, fake = _main(tmp_path, testset, fail={("A5", "C2")})
    assert code == 0 and fake.calls == 15
    report = report_file.read_text(encoding="utf-8")
    assert "A5/C2 (analysis_failed, timeout)" in report
    assert "analysis_failed (timeout)" in out
    a5_must = [
        k["id"]
        for a in fasit["annonser"]
        if a["id"] == "A5"
        for k in a["krav"]
        if k["type"] == "must"
    ]
    assert a5_must, "A5 has must requirements in the answer key"
    sm2_row = next(line for line in report.splitlines() if line.startswith("| A5 |"))
    assert f"{a5_must[0]} (2/3)" in sm2_row
    # A5 misses two must requirements in one ad: SM-2 fails, and so does SM-3 for those IDs.
    assert len(a5_must) >= 2
    sm2 = next(line for line in report.splitlines() if line.startswith("| SM-2"))
    assert "ikke bestått" in sm2


def _must_ids(fasit: dict, ad: str) -> list[str]:
    return [
        k["id"]
        for a in fasit["annonser"]
        if a["id"] == ad
        for k in a["krav"]
        if k["type"] == "must"
    ]


def test_sm2_one_miss_in_one_ad_passes_two_fail(testset) -> None:
    fasit, ads, cvs = testset
    a2 = _must_ids(fasit, "A2")
    one = FakeExtractor(fasit, ads, cvs, drop=frozenset({("A2", "C1", a2[0])}))
    runs, _ = rt.run(fasit, ads, cvs, one, max_usd=100, out=io.StringIO())
    metrics = rt.compute_metrics(fasit, runs)
    assert metrics.sm2_pass
    assert next(r for r in metrics.sm2_rows if r["ad"] == "A2")["missed"] == [a2[0]]

    two = FakeExtractor(fasit, ads, cvs, drop=frozenset({("A2", "C1", a2[0]), ("A2", "C2", a2[1])}))
    runs, _ = rt.run(fasit, ads, cvs, two, max_usd=100, out=io.StringIO())
    assert not rt.compute_metrics(fasit, runs).sm2_pass

    a5 = _must_ids(fasit, "A5")
    spread = FakeExtractor(
        fasit, ads, cvs, drop=frozenset({("A2", "C1", a2[0]), ("A5", "C1", a5[0])})
    )
    runs, _ = rt.run(fasit, ads, cvs, spread, max_usd=100, out=io.StringIO())
    assert not rt.compute_metrics(fasit, runs).sm2_pass


def test_failure_without_usage_shows_unknown_cost(tmp_path, testset) -> None:
    _, _, report_file, _ = _main(tmp_path, testset, fail={("A1", "C1")}, fail_usage=None)
    report = report_file.read_text(encoding="utf-8")
    row = next(line for line in report.splitlines() if line.startswith("| A1/C1 | analysis"))
    assert "| – | ukjent | ukjent |" in row
    assert "Analyser uten kjent kostnad (ikke med i høyest, gjennomsnitt og totalt): 1" in report


def test_must_missing_but_met_and_lowest_status(testset) -> None:
    fasit, ads, cvs = testset
    combo = next(
        c
        for c in fasit["kombinasjoner"]
        for kid, want in c["status"].items()
        if want == "missing"
        and kid in {k["id"] for a in fasit["annonser"] for k in a["krav"] if k["type"] == "must"}
    )
    must_missing = next(
        kid
        for kid, want in combo["status"].items()
        if want == "missing"
        and any(
            k["id"] == kid and k["type"] == "must" for a in fasit["annonser"] for k in a["krav"]
        )
    )
    pair = (combo["annonse"], combo["cv"])
    fake = FakeExtractor(fasit, ads, cvs, flip={pair: {must_missing: "met"}})
    runs, stopped = rt.run(fasit, ads, cvs, fake, max_usd=100, out=io.StringIO())
    assert not stopped
    metrics = rt.compute_metrics(fasit, runs)
    assert metrics.must_missing_but_met == [f"{must_missing}/{combo['cv']}"]
    assert not metrics.sm3_pass

    run = runs[0]
    run.links.append(rt.Link(index=len(run.reqs), krav_id=run.links[0].krav_id))
    run.reqs[-1] = rt.ModelReq(len(run.reqs), "x", "should", "missing", False)
    assert run.linked_status()[run.links[0].krav_id] == "missing"


def test_smc1_deviation(testset) -> None:
    fasit, ads, cvs = testset
    flip = {
        (c["annonse"], c["cv"]): {kid: "met" for kid in c["status"]} for c in fasit["kombinasjoner"]
    }
    runs, _ = rt.run(
        fasit, ads, cvs, FakeExtractor(fasit, ads, cvs, flip=flip), out=io.StringIO(), max_usd=100
    )
    metrics = rt.compute_metrics(fasit, runs)
    assert metrics.met_model == metrics.expected_total
    assert metrics.smc1_dev is not None and metrics.smc1_dev > 0.2
    assert not metrics.smc1_pass


# --- cost, time and budget ---------------------------------------------------------


def test_sixty_seconds_alone_is_flagged(testset) -> None:
    fasit, ads, cvs = testset
    ticks = iter([0.0, 61.0] + [0.0, 1.0] * 14)
    fake = FakeExtractor(fasit, ads, cvs)  # 0.014 USD, far under 2 kr
    runs, _ = rt.run(
        fasit, ads, cvs, fake, max_usd=100, out=io.StringIO(), clock=lambda: next(ticks)
    )
    report = rt.render_report(
        fasit,
        runs,
        rt.compute_metrics(fasit, runs),
        effort="low",
        max_tokens=7000,
        date=TODAY,
        commit="`abc`",
        stopped=False,
        local_file=None,
    )
    assert report.count("| ⚠ |") == 1
    assert "Analyser over 2 kr eller 60 s: 1" in report


def test_flags_over_two_kroner_or_sixty_seconds(testset) -> None:
    fasit, ads, cvs = testset
    ticks = iter([0.0, 61.0] + [0.0, 1.0] * 14)
    fake = FakeExtractor(fasit, ads, cvs, usage=Usage(15_000, 9_000))  # 0.24 USD ≈ 2.31 kr
    runs, _ = rt.run(
        fasit, ads, cvs, fake, max_usd=100, out=io.StringIO(), clock=lambda: next(ticks)
    )
    report = rt.render_report(
        fasit,
        runs,
        rt.compute_metrics(fasit, runs),
        effort="low",
        max_tokens=7000,
        date=TODAY,
        commit="`abc`",
        stopped=False,
        local_file=None,
    )
    assert report.count("| ⚠ |") == 15
    assert "Analyser over 2 kr eller 60 s: 15" in report
    assert "høyest 61,0 s" in report
    assert "1 USD = 9,61 kr" in report


def test_budget_stops_before_next_pair(tmp_path, testset) -> None:
    # 0.014 USD per pair; the limit is passed after pair 2, so pair 3 never runs.
    code, out, report_file, fake = _main(tmp_path, testset, argv=["--max-usd", "0.02"])
    assert code == 0
    assert fake.calls == 2
    assert "Stopper:" in out
    assert "Ufullstendig kjøring:** 2 av 15 par" in report_file.read_text(encoding="utf-8")


def test_unknown_price_counts_against_budget(tmp_path, testset) -> None:
    # Unpriced usage is charged at the dearest known price, 0.005 + 0.0125 = 0.0175 USD, which
    # passes 0.016 after one pair (a known price would be 0.014; ignoring it would never stop).
    _, out, report_file, fake = _main(
        tmp_path, testset, argv=["--max-usd", "0.016"], model="claude-unknown"
    )
    assert fake.calls == 1
    assert "Stopper:" in out


def test_ctrl_c_still_writes_partial_report(tmp_path, testset) -> None:
    code, out, report_file, fake = _main(tmp_path, testset, interrupt_at=4)
    assert code == 0
    assert "Avbrutt" in out
    assert "Ufullstendig kjøring:** 3 av 15 par" in report_file.read_text(encoding="utf-8")


def _git(repo: Path, *args: str) -> None:
    # Identity and signing set here, so the test does not depend on the user's git config.
    subprocess.run(
        [
            "git",
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.invalid",
            "-c",
            "commit.gpgsign=false",
            "-c",
            "core.hooksPath=",
            *args,
        ],
        cwd=repo,
        check=True,
        capture_output=True,
    )


@pytest.fixture(autouse=True)
def _no_outer_git(monkeypatch) -> None:
    """Variables inherited from a git hook would point git at another repository."""
    for name in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR"):
        monkeypatch.delenv(name, raising=False)


@pytest.fixture
def empty_repo(tmp_path: Path, monkeypatch) -> Path:
    # Stop git from finding a repository above tmp_path.
    monkeypatch.setenv("GIT_CEILING_DIRECTORIES", str(tmp_path.parent))
    repo = tmp_path / "repo"
    repo.mkdir()
    _git(repo, "init", "--quiet")
    return repo


@pytest.fixture
def git_repo(empty_repo: Path) -> Path:
    repo = empty_repo
    (repo / "fil.txt").write_text("innhold\n", encoding="utf-8")
    _git(repo, "add", "fil.txt")
    _git(repo, "commit", "--quiet", "-m", "start")
    return repo


def _head(repo: Path) -> str:
    return subprocess.run(
        ["git", "rev-parse", "HEAD"], cwd=repo, check=True, capture_output=True, text=True
    ).stdout.strip()


def test_commit_info_clean_tree_gives_the_full_hash(git_repo: Path) -> None:
    assert rt.commit_info(git_repo) == f"`{_head(git_repo)}`"


def test_commit_info_marks_uncommitted_changes(git_repo: Path) -> None:
    (git_repo / "fil.txt").write_text("endret\n", encoding="utf-8")
    assert rt.commit_info(git_repo) == f"`{_head(git_repo)}` (med ucommittede endringer)"


def test_commit_info_counts_an_untracked_file_as_uncommitted(git_repo: Path) -> None:
    (git_repo / "ny.txt").write_text("ny\n", encoding="utf-8")
    assert rt.commit_info(git_repo).endswith(" (med ucommittede endringer)")


def test_commit_info_marks_a_staged_change(git_repo: Path) -> None:
    (git_repo / "fil.txt").write_text("endret\n", encoding="utf-8")
    _git(git_repo, "add", "fil.txt")
    assert rt.commit_info(git_repo).endswith(" (med ucommittede endringer)")


def test_commit_info_in_a_repository_without_commits_is_unknown(empty_repo: Path) -> None:
    assert rt.commit_info(empty_repo) == "ukjent"


def test_commit_info_is_unknown_when_git_status_fails(git_repo: Path, monkeypatch) -> None:
    real_run = subprocess.run

    def status_fails(args, *rest, **kwargs):
        if args[:2] == ["git", "status"]:
            raise subprocess.CalledProcessError(128, args)
        return real_run(args, *rest, **kwargs)

    monkeypatch.setattr(rt.subprocess, "run", status_fails)
    assert rt.commit_info(git_repo) == "ukjent"


def test_commit_info_outside_a_repository_is_unknown(tmp_path: Path, monkeypatch) -> None:
    # Stop git from finding a repository above tmp_path.
    monkeypatch.setenv("GIT_CEILING_DIRECTORIES", str(tmp_path.parent))
    assert rt.commit_info(tmp_path) == "ukjent"


def test_commit_info_without_git_is_unknown(tmp_path: Path, monkeypatch) -> None:
    def no_git(*args, **kwargs):
        raise FileNotFoundError("git")

    monkeypatch.setattr(rt.subprocess, "run", no_git)
    assert rt.commit_info(tmp_path) == "ukjent"
