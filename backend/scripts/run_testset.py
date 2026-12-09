"""Run the test set against real Claude and write a report with the success measures (story 3.2).

Runs `analyze(demo=False)` with `AnthropicExtractor` (always `claude-opus-5-5`) for all 15
ad x CV pairs in `backend/testset/`, links the model's requirements to the answer key's IDs with
the keywords, and writes `.docs/testset-results/<date>-claude-opus-5-5[-setup][-n].md`.

AD-7: the report and the terminal show only answer-key IDs, statuses, numbers and outcomes. The
model's requirement texts (never quotes, hints or CV text) go to a git-ignored helper file in
`.docs/testset-results/lokal/`, only so unresolved links can be decided by hand.

Usage (from `backend/`, manually, with a key in `.env`):
    uv run python scripts/run_testset.py [--effort E] [--max-tokens N] [--max-usd X]

pytest never runs this against the network (AD-9): the tests call `run()` with a fake extractor.
"""

from __future__ import annotations

import argparse
import datetime
import json
import math
import re
import subprocess
import sys
import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import TextIO

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
TESTSET_DIR = BACKEND_DIR / "testset"
RESULTS_DIR = REPO_ROOT / ".docs" / "testset-results"
LOCAL_DIRNAME = "lokal"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.analysis.pipeline import analyze  # noqa: E402
from app.config import DEFAULT_MODEL, Settings  # noqa: E402
from app.llm.anthropic_adapter import EFFORT, MAX_TOKENS, AnthropicExtractor  # noqa: E402
from app.llm.port import RequirementExtractor  # noqa: E402
from app.llm.pricing import PRICES_USD_PER_MTOK, USD_TO_NOK, cost_usd  # noqa: E402

MODEL = DEFAULT_MODEL  # always claude-opus-5-5, whatever ANTHROPIC_MODEL says
MAX_NOK = 2.0
MAX_SECONDS = 60.0
DEFAULT_MAX_USD = 1.0
EFFORTS = ("low", "medium", "high", "xhigh", "max")
# An unpriced usage (an unknown fallback model) counts against the budget at the dearest price.
_WORST_PRICE = max(PRICES_USD_PER_MTOK.values(), key=lambda p: p[0] + p[1])
SM3_TARGET = 0.70
SMC1_TARGET = 0.20
_STATUS_RANK = {"missing": 0, "partial": 1, "met": 2}

NO_KEY_MESSAGE = (
    "Fant ingen ANTHROPIC_API_KEY i .env eller miljøet. Testsettet kjøres bare mot ekte Claude:"
    " legg nøkkelen i .env i repo-roten og prøv igjen. Ingen kall er gjort."
)


# --- data -------------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class ModelReq:
    """One requirement in the final result (after the quote check), in result order."""

    index: int  # M<index>, 1-based
    text: str  # only for the local helper file, never the report or terminal
    type: str
    status: str
    downgraded: bool


@dataclass(frozen=True, slots=True)
class Link:
    index: int
    krav_id: str | None  # None when unresolved
    candidates: tuple[str, ...] = ()


@dataclass
class PairRun:
    ad: str
    cv: str
    outcome: str
    reason: str | None
    seconds: float
    input_tokens: int | None
    output_tokens: int | None
    usd: float | None
    reqs: list[ModelReq] = field(default_factory=list)
    links: list[Link] = field(default_factory=list)

    @property
    def nok(self) -> float | None:
        return None if self.usd is None else self.usd * USD_TO_NOK

    def linked_status(self) -> dict[str, str]:
        """Answer-key ID -> status; the lowest status when several requirements link to one ID."""
        by_index = {r.index: r for r in self.reqs}
        out: dict[str, str] = {}
        for link in self.links:
            if link.krav_id is None:
                continue
            status = by_index[link.index].status
            prev = out.get(link.krav_id)
            if prev is None or _STATUS_RANK[status] < _STATUS_RANK[prev]:
                out[link.krav_id] = status
        return out


# --- linking ----------------------------------------------------------------


def _hit(keyword: str, lowered: str) -> bool:
    return re.search(r"(?<!\w)" + re.escape(keyword.lower()), lowered) is not None


def match_requirements(texts: Sequence[str], krav: Sequence[dict]) -> list[Link]:
    """Link each model requirement to the answer-key requirement with the most keyword hits.

    A hit is a case-insensitive keyword that starts at a word boundary (so "it" never matches
    inside "with", while "maskinteknikk" still matches "maskinteknikkstudent").
    A single top score of at least 1 links; zero hits or a tie at the top leaves the requirement
    unresolved, with the tied IDs as candidates.
    """
    links: list[Link] = []
    for i, text in enumerate(texts, start=1):
        lowered = text.lower()
        scores = {k["id"]: sum(1 for kw in k["nokkelord"] if _hit(kw, lowered)) for k in krav}
        best = max(scores.values(), default=0)
        top = tuple(kid for kid, s in scores.items() if s == best and best > 0)
        if len(top) == 1:
            links.append(Link(index=i, krav_id=top[0]))
        else:
            links.append(Link(index=i, krav_id=None, candidates=top))
    return links


# --- running ----------------------------------------------------------------


def load_testset(testset_dir: Path = TESTSET_DIR) -> tuple[dict, dict[str, str], dict[str, str]]:
    fasit = json.loads((testset_dir / "fasit.json").read_text(encoding="utf-8"))
    ads = {a["id"]: (testset_dir / a["fil"]).read_text(encoding="utf-8") for a in fasit["annonser"]}
    cvs = {c["id"]: (testset_dir / c["fil"]).read_text(encoding="utf-8") for c in fasit["cver"]}
    return fasit, ads, cvs


def run(
    fasit: dict,
    ads: dict[str, str],
    cvs: dict[str, str],
    extractor: RequirementExtractor,
    *,
    max_usd: float = DEFAULT_MAX_USD,
    out: TextIO = sys.stdout,
    clock: Callable[[], float] = time.perf_counter,
) -> tuple[list[PairRun], bool]:
    """Run every pair in answer-key order. Returns the runs and whether the run stopped early.

    It stops before the next pair once the summed cost has passed `max_usd`, and on Ctrl-C, so
    the pairs already paid for still get a report.
    """
    krav_by_ad = {a["id"]: a["krav"] for a in fasit["annonser"]}
    runs: list[PairRun] = []
    spent = 0.0
    combos = fasit["kombinasjoner"]
    for n, combo in enumerate(combos, start=1):
        if spent > max_usd:
            print(f"Stopper: {spent:.4f} USD brukt, grensen er {max_usd:.2f} USD.", file=out)
            return runs, True
        ad, cv = combo["annonse"], combo["cv"]
        start = clock()
        try:
            outcome = analyze(cvs[cv], ads[ad], demo=False, extractor=extractor)
        except KeyboardInterrupt:
            print("Avbrutt: skriver rapport for parene som er kjørt.", file=out)
            return runs, True
        seconds = clock() - start
        usage = outcome.usage
        usd = cost_usd(usage, outcome.model)
        if usd is not None:
            spent += usd
        elif usage is not None:
            spent += (
                usage.input_tokens * _WORST_PRICE[0] + usage.output_tokens * _WORST_PRICE[1]
            ) / 1e6
        pair = PairRun(
            ad=ad,
            cv=cv,
            outcome=outcome.outcome,
            reason=outcome.reason,
            seconds=seconds,
            input_tokens=usage.input_tokens if usage else None,
            output_tokens=usage.output_tokens if usage else None,
            usd=usd,
        )
        if outcome.result is not None:
            pair.reqs = [
                ModelReq(
                    index=i,
                    text=s.requirement.text,
                    type=s.requirement.type,
                    status=s.requirement.status,
                    downgraded=s.requirement.downgraded,
                )
                for i, s in enumerate(outcome.result.requirements, start=1)
            ]
            pair.links = match_requirements([r.text for r in pair.reqs], krav_by_ad[ad])
        runs.append(pair)
        nok = "ukjent" if pair.nok is None else f"{pair.nok:.2f} kr"
        reason = f" ({pair.reason})" if pair.reason else ""
        print(
            f"[{n:>2}/{len(combos)}] {ad}/{cv}: {pair.outcome}{reason}, {seconds:.1f} s, {nok},"
            f" {len(pair.reqs)} krav",
            file=out,
        )
    return runs, False


# --- measures ---------------------------------------------------------------


@dataclass
class Metrics:
    quotes: int
    downgraded: int
    sm1_pass: bool
    sm2_rows: list[dict]
    sm2_pass: bool
    expected_total: int
    correct: int
    sm3_share: float
    sm3_pass: bool
    must_missing_but_met: list[str]
    met_model: int
    met_fasit: int
    met_unlinked: int
    must_met_unlinked: int
    smc1_dev: float | None
    smc1_pass: bool


def compute_metrics(fasit: dict, runs: Sequence[PairRun]) -> Metrics:
    krav_type = {k["id"]: k["type"] for a in fasit["annonser"] for k in a["krav"]}
    by_pair = {(r.ad, r.cv): r for r in runs}

    # SM-1: every met/partial requirement carried a quote; a downgraded one had a bad quote.
    quotes = sum(1 for r in runs for q in r.reqs if q.status in ("met", "partial") or q.downgraded)
    downgraded = sum(1 for r in runs for q in r.reqs if q.downgraded)

    # SM-2: a must requirement is found for an ad only when linked in every run of that ad.
    sm2_rows = []
    for ad in fasit["annonser"]:
        ad_combos = [c for c in fasit["kombinasjoner"] if c["annonse"] == ad["id"]]
        must_ids = [k["id"] for k in ad["krav"] if k["type"] == "must"]
        hits = {
            kid: sum(
                1
                for c in ad_combos
                if (run := by_pair.get((ad["id"], c["cv"]))) and kid in run.linked_status()
            )
            for kid in must_ids
        }
        found = [kid for kid in must_ids if hits[kid] == len(ad_combos)]
        missed = [kid for kid in must_ids if hits[kid] < len(ad_combos)]
        sm2_rows.append(
            {"ad": ad["id"], "runs": len(ad_combos), "hits": hits, "found": found, "missed": missed}
        )
    ads_all_found = sum(1 for row in sm2_rows if not row["missed"])
    sm2_pass = ads_all_found >= len(sm2_rows) - 1 and all(len(r["missed"]) <= 1 for r in sm2_rows)

    # SM-3 and SM-C1 over every expected status; unlinked answer-key requirements count as wrong.
    expected_total = correct = met_model = met_fasit = 0
    must_missing_but_met: list[str] = []
    for combo in fasit["kombinasjoner"]:
        run = by_pair.get((combo["annonse"], combo["cv"]))
        got = run.linked_status() if run else {}
        for kid, want in combo["status"].items():
            expected_total += 1
            have = got.get(kid)
            correct += have == want
            met_fasit += want == "met"
            met_model += have == "met"
            if krav_type[kid] == "must" and want == "missing" and have == "met":
                must_missing_but_met.append(f"{kid}/{combo['cv']}")
    met_unlinked = sum(
        1
        for r in runs
        for link in r.links
        if link.krav_id is None and r.reqs[link.index - 1].status == "met"
    )
    must_met_unlinked = sum(
        1
        for r in runs
        for link in r.links
        if link.krav_id is None
        and r.reqs[link.index - 1].status == "met"
        and r.reqs[link.index - 1].type == "must"
    )
    share = correct / expected_total if expected_total else 0.0
    dev = (met_model - met_fasit) / met_fasit if met_fasit else None
    return Metrics(
        quotes=quotes,
        downgraded=downgraded,
        sm1_pass=quotes > 0 and downgraded == 0,
        sm2_rows=sm2_rows,
        sm2_pass=sm2_pass,
        expected_total=expected_total,
        correct=correct,
        sm3_share=share,
        sm3_pass=share >= SM3_TARGET and not must_missing_but_met,
        must_missing_but_met=must_missing_but_met,
        met_model=met_model,
        met_fasit=met_fasit,
        met_unlinked=met_unlinked,
        must_met_unlinked=must_met_unlinked,
        smc1_dev=dev,
        smc1_pass=dev is not None and abs(dev) <= SMC1_TARGET,
    )


# --- report -----------------------------------------------------------------


def _verdict(ok: bool) -> str:
    return "✅ bestått" if ok else "❌ ikke bestått"


def _num(value: float, decimals: int) -> str:
    return f"{value:.{decimals}f}".replace(".", ",")


def _pct(value: float) -> str:
    return _num(value * 100, 1) + " %"


def _hits(row: dict, ids: Sequence[str]) -> str:
    return ", ".join(f"{k} ({row['hits'][k]}/{row['runs']})" for k in ids) or "–"


def _is_default(effort: str, max_tokens: int) -> bool:
    return effort == EFFORT and max_tokens == MAX_TOKENS


def report_path(results_dir: Path, date: datetime.date, effort: str, max_tokens: int) -> Path:
    """`<date>-<model>.md` for the default setup, else with the setup; never an existing file."""
    stem = f"{date.isoformat()}-{MODEL}"
    if not _is_default(effort, max_tokens):
        stem += f"-effort-{effort}-max-tokens-{max_tokens}"
    path = results_dir / f"{stem}.md"
    n = 2
    while path.exists():
        path = results_dir / f"{stem}-{n}.md"
        n += 1
    return path


def commit_info(repo_root: Path = REPO_ROOT) -> str:
    try:
        head = subprocess.run(
            ["git", "rev-parse", "HEAD"], cwd=repo_root, capture_output=True, text=True, check=True
        ).stdout.strip()
        dirty = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=repo_root,
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
    except OSError, subprocess.CalledProcessError:
        return "ukjent"
    return f"`{head}`" + (" (med ucommittede endringer)" if dirty else "")


def render_report(
    fasit: dict,
    runs: Sequence[PairRun],
    metrics: Metrics,
    *,
    effort: str,
    max_tokens: int,
    date: datetime.date,
    commit: str,
    stopped: bool,
    local_file: str | None,
) -> str:
    m = metrics
    total_pairs = len(fasit["kombinasjoner"])
    lines = [
        f"# Testsettet {date.isoformat()}, {MODEL}",
        "",
        "Story 3.2: hele testsettet i `backend/testset/` kjørt mot ekte Claude med"
        " `backend/scripts/run_testset.py` (`analyze(demo=False)` med `AnthropicExtractor`)."
        " Rapporten viser bare fasit-ID, status, tall og utfall (AD-7).",
        "",
        "| Modell | Effort | `max_tokens` | Dato | Commit |",
        "|--------|--------|--------------|------|--------|",
        f"| {MODEL} | {effort} | {max_tokens} | {date.isoformat()} | {commit} |",
        "",
    ]
    if stopped or len(runs) < total_pairs:
        lines += [
            f"**Ufullstendig kjøring:** {len(runs)} av {total_pairs} par ble kjørt før"
            " kostnadsgrensen eller et avbrudd stoppet skriptet. Par som ikke ble kjørt,"
            " teller som ikke funnet og feil status.",
            "",
        ]
    failed = [r for r in runs if r.outcome != "result"]
    if failed:
        lines += [
            "Par uten resultat (fasitkravene teller som ikke funnet og feil status): "
            + ", ".join(
                f"{r.ad}/{r.cv} ({r.outcome}{', ' + r.reason if r.reason else ''})" for r in failed
            ),
            "",
        ]

    lines += ["## Oppsummering", "", "| Mål | Resultat | Mål | Vurdering |", "|---|---|---|---|"]
    verbatim = (m.quotes - m.downgraded) / m.quotes if m.quotes else 0.0
    lines.append(f"| SM-1 sitater ordrett | {_pct(verbatim)} | 100 % | {_verdict(m.sm1_pass)} |")
    ads_ok = sum(1 for r in m.sm2_rows if not r["missed"])
    lines.append(
        f"| SM-2 må-krav funnet | {ads_ok} av {len(m.sm2_rows)} annonser |"
        f" ≥ {len(m.sm2_rows) - 1}, maks 1 bommet i én | {_verdict(m.sm2_pass)} |"
    )
    lines.append(
        f"| SM-3 riktig status | {_pct(m.sm3_share)} ({m.correct} av {m.expected_total}) |"
        f" ≥ 70 % | {_verdict(m.sm3_share >= SM3_TARGET)} |"
    )
    provisional = (
        f" (foreløpig: {m.must_met_unlinked} ukoblede må-krav er truffet, se manuell avgjørelse)"
        if m.must_met_unlinked
        else ""
    )
    lines.append(
        f"| SM-3 må-krav som mangler, men er truffet | {len(m.must_missing_but_met)} | 0 |"
        f" {_verdict(not m.must_missing_but_met)}{provisional} |"
    )
    dev = "–" if m.smc1_dev is None else ("+" if m.smc1_dev > 0 else "") + _pct(m.smc1_dev)
    lines.append(
        f"| SM-C1 avvik i antall truffet | {dev} ({m.met_model} mot {m.met_fasit}) | ≤ 20 %"
        f" | {_verdict(m.smc1_pass)} |"
    )

    lines += [
        "",
        "## SM-1: sitatkontrollen",
        "",
        f"- Sitater fra modellen (truffet og delvis før kontrollen): {m.quotes}",
        f"- Nedgraderte krav (`counts.downgraded`, summert): {m.downgraded}",
        f"- Andel sitater som fantes ordrett i CV-en: {_pct(verbatim)} — {_verdict(m.sm1_pass)}",
        "",
        "## SM-2: kravuttrekk (må-krav)",
        "",
        "Et må-krav regnes som funnet for annonsen bare når det er koblet i alle kjøringene"
        " for annonsen. Tallet i parentes er antall kjøringer der det ble koblet.",
        "",
        "| Annonse | Funnet | Mangler |",
        "|---|---|---|",
    ]
    for row in m.sm2_rows:
        found = _hits(row, row["found"]) if row["hits"] else "ingen må-krav i fasiten"
        lines.append(f"| {row['ad']} | {found} | {_hits(row, row['missed'])} |")
    lines += [
        "",
        f"Mål: alle må-krav funnet i minst {len(m.sm2_rows) - 1} av {len(m.sm2_rows)} annonser,"
        f" og maks 1 må-krav bommet i én annonse — {_verdict(m.sm2_pass)}. En annonse uten"
        " må-krav i fasiten teller som en annonse der alle er funnet.",
        "",
        "## SM-3 og SM-C1: status og antall truffet",
        "",
        f"- Riktig status: {m.correct} av {m.expected_total} = {_pct(m.sm3_share)}"
        f" (mål ≥ 70 %) — {_verdict(m.sm3_share >= SM3_TARGET)}",
        "- Må-krav som mangler i fasiten, men ble truffet: "
        f"{len(m.must_missing_but_met)} (mål 0)"
        + (f": {', '.join(m.must_missing_but_met)}" if m.must_missing_but_met else "")
        + f" — {_verdict(not m.must_missing_but_met)}{provisional}",
        f"- Truffet (koblede fasitkrav, summert over CV-ene): {m.met_model} mot fasitens"
        f" {m.met_fasit}, avvik {dev} (mål ≤ 20 % i begge retninger) — {_verdict(m.smc1_pass)}",
        f"- Truffet uten kobling til fasiten (ikke med i tallet over): {m.met_unlinked}",
        "",
        "### Status per par",
        "",
        "Forventet → fått. `–` betyr at kravet ikke ble koblet.",
        "",
    ]
    by_pair = {(r.ad, r.cv): r for r in runs}
    for combo in fasit["kombinasjoner"]:
        run = by_pair.get((combo["annonse"], combo["cv"]))
        got = run.linked_status() if run else {}
        cells = []
        for kid, want in combo["status"].items():
            have = got.get(kid, "–")
            mark = "" if have == want else " ✗"
            cells.append(f"{kid} {want}→{have}{mark}")
        lines.append(f"- **{combo['annonse']}/{combo['cv']}:** " + "; ".join(cells))
        if run is not None:
            extra = [
                f"M{link.index} ({run.reqs[link.index - 1].type},"
                f" {run.reqs[link.index - 1].status})"
                for link in run.links
                if link.krav_id is None
            ]
            if extra:
                lines.append(f"  - Uten kobling: {', '.join(extra)}")

    unresolved = [(r, link) for r in runs for link in r.links if link.krav_id is None]
    lines += ["", "## Til manuell avgjørelse", ""]
    if unresolved:
        lines += [
            "Modellkrav som nøkkelordene ikke kunne koble entydig."
            + (
                f" Kravteksten står i den lokale hjelpefila `{local_file}` (committes ikke)."
                if local_file
                else ""
            )
            + " Skriv avgjørelsen i kolonnen til høyre. Tallene over regner dem som ukoblet.",
            "",
            "| Par | Modellkrav | Type | Status | Kandidater | Avgjørelse |",
            "|---|---|---|---|---|---|",
        ]
        for r, link in unresolved:
            req = r.reqs[link.index - 1]
            cand = ", ".join(link.candidates) or "ingen treff"
            lines.append(
                f"| {r.ad}/{r.cv} | M{link.index} | {req.type} | {req.status} | {cand} | |"
            )
    else:
        lines.append("Ingen: alle modellkrav ble koblet med nøkkelordene.")

    lines += [
        "",
        "## Kostnad og tid",
        "",
        "Priser (USD per million tokens inn/ut): "
        + "; ".join(
            f"{k} ${_num(v[0], 2)} / ${_num(v[1], 2)}" for k, v in PRICES_USD_PER_MTOK.items()
        )
        + f". Kurs: 1 USD = {_num(USD_TO_NOK, 2)} kr."
        f" ⚠ markerer en analyse over {_num(MAX_NOK, 0)} kr eller {_num(MAX_SECONDS, 0)} s.",
        "",
        "| Par | Utfall | Sekunder | Tokens inn / ut | USD | kr | |",
        "|---|---|---|---|---|---|---|",
    ]
    for r in runs:
        tokens = "–" if r.input_tokens is None else f"{r.input_tokens} / {r.output_tokens}"
        usd = "ukjent" if r.usd is None else _num(r.usd, 6)
        nok = "ukjent" if r.nok is None else _num(r.nok, 4)
        over = (r.nok is not None and r.nok > MAX_NOK) or r.seconds > MAX_SECONDS
        outcome = r.outcome + (f" ({r.reason})" if r.reason else "")
        lines.append(
            f"| {r.ad}/{r.cv} | {outcome} | {_num(r.seconds, 1)} | {tokens} | {usd} | {nok} |"
            f" {'⚠' if over else ''} |"
        )
    costs = [r.nok for r in runs if r.nok is not None]
    secs = [r.seconds for r in runs]
    total_usd = sum(r.usd for r in runs if r.usd is not None)
    flagged = sum(
        1 for r in runs if (r.nok is not None and r.nok > MAX_NOK) or r.seconds > MAX_SECONDS
    )
    lines += [""]
    if runs:
        lines += [
            f"- Kostnad: høyest {_num(max(costs), 4) if costs else 'ukjent'} kr,"
            f" gjennomsnitt {_num(sum(costs) / len(costs), 4) if costs else 'ukjent'} kr,"
            f" totalt {_num(total_usd, 6)} USD ({_num(total_usd * USD_TO_NOK, 2)} kr)",
            f"- Varighet: høyest {_num(max(secs), 1)} s, gjennomsnitt"
            f" {_num(sum(secs) / len(secs), 1)} s",
            f"- Analyser over {_num(MAX_NOK, 0)} kr eller {_num(MAX_SECONDS, 0)} s: {flagged}",
        ]
    unknown = sum(1 for r in runs if r.usd is None)
    if unknown:
        lines.append(
            f"- Analyser uten kjent kostnad (ikke med i høyest, gjennomsnitt og totalt): {unknown}"
        )
    lines += ["", "## Manuelle avgjørelser", "", "_Fylles ut for hånd._", ""]
    return "\n".join(lines)


def local_payload(runs: Sequence[PairRun]) -> dict:
    """The model's requirement texts per pair, for deciding unresolved links by hand only."""
    return {
        f"{r.ad}/{r.cv}": [
            {
                "M": q.index,
                "tekst": q.text,
                "type": q.type,
                "status": q.status,
                "kobling": link.krav_id,
                "kandidater": list(link.candidates),
            }
            for q, link in zip(r.reqs, r.links, strict=True)
        ]
        for r in runs
        if r.reqs
    }


# --- entry point --------------------------------------------------------------


def parse_args(argv: Sequence[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Kjør testsettet mot ekte Claude (story 3.2).")
    parser.add_argument(
        "--effort", default=EFFORT, choices=EFFORTS, help=f"effort (standard {EFFORT})"
    )
    parser.add_argument(
        "--max-tokens", type=int, default=MAX_TOKENS, help=f"max_tokens (standard {MAX_TOKENS})"
    )
    parser.add_argument(
        "--max-usd",
        type=float,
        default=DEFAULT_MAX_USD,
        help=f"stopp før neste par når kostnaden har passert dette (standard {DEFAULT_MAX_USD})",
    )
    args = parser.parse_args(argv)
    if args.max_tokens <= 0:
        parser.error("--max-tokens må være større enn 0")
    if not math.isfinite(args.max_usd) or args.max_usd <= 0:
        parser.error("--max-usd må være et endelig tall større enn 0")
    return args


def main(
    argv: Sequence[str] | None = None,
    *,
    settings: Settings | None = None,
    make_extractor: Callable[[str, str, int], RequirementExtractor] | None = None,
    results_dir: Path = RESULTS_DIR,
    testset_dir: Path = TESTSET_DIR,
    today: datetime.date | None = None,
    out: TextIO = sys.stdout,
) -> int:
    args = parse_args(argv)
    settings = settings if settings is not None else Settings()
    key = settings.anthropic_api_key.strip()
    if not key:
        print(NO_KEY_MESSAGE, file=sys.stderr)
        return 1

    fasit, ads, cvs = load_testset(testset_dir)
    if make_extractor is None:

        def make_extractor(api_key: str, effort: str, max_tokens: int) -> RequirementExtractor:
            return AnthropicExtractor(api_key, MODEL, effort=effort, max_tokens=max_tokens)

    extractor = make_extractor(key, args.effort, args.max_tokens)
    print(
        f"Kjører {len(fasit['kombinasjoner'])} par med {MODEL}, effort {args.effort},"
        f" max_tokens {args.max_tokens}, kostnadsgrense {args.max_usd:.2f} USD.",
        file=out,
    )
    runs, stopped = run(fasit, ads, cvs, extractor, max_usd=args.max_usd, out=out)

    date = today or datetime.date.today()
    commit = commit_info()
    results_dir.mkdir(parents=True, exist_ok=True)
    path = report_path(results_dir, date, args.effort, args.max_tokens)
    local_rel: str | None = None
    payload = local_payload(runs)
    if payload:
        local_dir = results_dir / LOCAL_DIRNAME
        local_dir.mkdir(parents=True, exist_ok=True)
        local_path = local_dir / f"{path.stem}.json"
        local_path.write_text(
            json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
        )
        local_rel = f"{LOCAL_DIRNAME}/{local_path.name}"
    metrics = compute_metrics(fasit, runs)
    report = render_report(
        fasit,
        runs,
        metrics,
        effort=args.effort,
        max_tokens=args.max_tokens,
        date=date,
        commit=commit,
        stopped=stopped,
        local_file=local_rel,
    )
    path.write_text(report, encoding="utf-8", newline="\n")
    total = sum(r.usd for r in runs if r.usd is not None)
    print(f"Skrev rapporten {path.name} ({total:.4f} USD totalt).", file=out)
    if local_rel:
        print(f"Kravtekstene for manuell kobling ligger i {local_rel} (committes ikke).", file=out)
    return 0


if __name__ == "__main__":
    # Windows consoles default to a legacy code page; the messages are Norwegian.
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    sys.exit(main())
