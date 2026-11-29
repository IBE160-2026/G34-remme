---
title: 'Story 1.2: Domenekjernen: sitatkontroll, score, potensiell score, sortering og counts'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_revision: '5873cf74080936772d54b0a5fa131afecd53f3ed'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md'
warnings: ['oversized']
deferred:
  - summary: >-
      Model output can carry a stray quote on a missing requirement or a hint on a met requirement; the domain passes it through unchanged and the AD-4 invariant validator in api/schemas.py (story 1.3) would then reject it.
    evidence: |-
      Domain check_quote returns model-missing and accepted requirements unchanged (backend/app/domain/quotes.py, _check_normalized). Story 1.3's AC for parse_extraction only rejects a blank quote on met/partial and a blank hint on partial/missing; it does not say what happens to a non-null quote on missing or a non-null hint on met. Settle by deciding in story 1.3 whether parse_extraction rejects (analysis_failed) or normalizes those fields, and testing it.
    location: >-
      backend/app/domain/quotes.py (_check_normalized); story 1.3 parse_extraction and api/schemas.py model_validator
    severity: medium (unverified)
---

<intent-contract>

## Intent

**Problem:** Every number and every ordering the app shows (quote check, points, match score, potential score, sort order, Good-match flag, counts) must be decided in exactly one pure place, so the pipeline (story 1.3) and later the real Claude adapter (epic 2) always get the same answer. `backend/app/domain/` is still an empty package.

**Approach:** Implement a pure, stdlib-only domain core in `backend/app/domain/`: a requirement model, `normalize`, the quote check with downgrade, integer half-point scoring, potential score, stable sort, `show_good_match`, counts, and one composing function that turns model requirements + CV into a finished domain result. Cover it with pytest, including an exhaustive `Fraction` comparison, and tighten the import-linter contract.

## Boundaries & Constraints

**Always:**
- Domain code imports only stdlib modules without I/O (`re`, `unicodedata`, `dataclasses`, `typing`, `enum`, `collections`, `__future__`) and other `app.domain` modules. No pydantic, fastapi, anthropic, `app.config`, files, env, logging or printing.
- Requirement model fields: `text: str`, `type: "must"|"should"`, `status: "met"|"partial"|"missing"`, `quote: str|None`, `hint: str|None`, `downgraded: bool = False`, `rejected_quote: str|None = None`. Immutable (frozen dataclasses); functions return new objects.
- `normalize(s)` is exactly `re.sub(r"\s+", " ", unicodedata.normalize("NFC", s)).strip()`.
- Quote check applies only to `met`/`partial`: accept iff `normalize(quote) in normalize(cv)` (case and punctuation must match, no minimum length). Rejected → `status="missing"`, `quote=None`, `hint=None`, `downgraded=True`, `rejected_quote=<original quote string, unchanged>`. Accepted and model-`missing` requirements are returned unchanged (`downgraded=False`, `rejected_quote=None`).
- Half-points as `int`: must met/partial/missing = 4/2/0, should = 2/1/0; max per requirement must 4, should 2. `match_score = (200*a2 + m2) // (2*m2)`. No float arithmetic and no `round()` anywhere in scoring.
- `potential_score`: same formula with `partial` counted as `met` (missing, including downgraded, stays 0); `None` when no `partial` requirement exists or when it equals `match_score`.
- Sort: `sorted(reqs, key=(status_rank, type_rank))` with met=0, partial=1, missing=2 and must=0, should=1 (stable, keeps model order otherwise).
- `show_good_match = match_score >= 90`. Counts computed after the quote check over the final list: `met/partial/missing` each `{must, should, total}` plus `downgraded`.
- Per requirement `points` and `points_max`, and result `points_achieved` and `points_max`, are exposed as half-points / 2 (values end in .0 or .5 only); the integer half-points remain the source of truth.
- Zero requirements: scoring functions and the composing function raise `ValueError` explicitly (story 1.3 maps 0 requirements to `no_requirements` before calling the domain).

**Never:**
- No pipeline (`analyze`), port, fixture adapter, API schemas/routes, OpenAPI or frontend work (story 1.3+). No pydantic `model_validator` here (that belongs in `api/schemas.py`, story 1.3).
- No Norwegian user-facing text in the backend. Never read/print `.env`. Never modify `sprint-status.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Quote with other whitespace | CV `"Leder\r\n  team"`, quote `"Leder team"` (met) | Accepted, requirement unchanged | No error expected |
| NFD quote | quote `"å"` style «å», CV NFC «å» | Accepted | No error expected |
| Case/punctuation differ | CV `"Python."`, quote `"python"` / `"Python!"` | Rejected → missing, downgraded, `rejected_quote` = quote | No error expected |
| All met | any non-empty list, all `met` | `match_score == 100`, `potential_score is None` | No error expected |
| Exact .5 rounding | a2/m2 = 179/200 (89.5 %) | 90; 89.6 % → 90; 89.4 % → 89 | No error expected |
| Partial equals score | partial present but potential == match_score | `potential_score is None` | No error expected |
| Empty list | `[]` | — | `ValueError` |

</intent-contract>

## Code Map

- `backend/app/domain/__init__.py` -- empty package from story 1.1; may re-export the public API.
- `backend/pyproject.toml` -- `[tool.importlinter]` contract "Domain imports no other layer" (forbidden `app.analysis`, `app.llm`, `app.api`, `app.config`, `app.main`); `include_external_packages = true`. Contract "Only app.llm may import anthropic" already covers `app.domain`. Layers contract puts `app.domain | app.llm` at the bottom.
- `backend/tests/test_architecture.py` -- runs `lint_imports` and asserts `"Contracts: 3 kept, 0 broken."`; keep the contract count at 3.
- `backend/tests/conftest.py` -- sets `ANTHROPIC_API_KEY=""`, autouse guard against real Anthropic clients. Reuse as is.
- Story 1.1 conventions: ruff line-length 100, rules E,F,W,I,B,UP,SIM; Python 3.14; code identifiers in English.
- Consumer (story 1.3, not built here): `analysis.analyze()` will call the composing function and map its result into `api/schemas.py` `AnalysisResult` (`match_score`, `potential_score`, `show_good_match`, `points_achieved`, `points_max`, `requirements[]` with `points`/`points_max`, `counts`). Shape the domain result so that mapping is field-for-field.

## Tasks & Acceptance

**Execution:**
- `backend/app/domain/model.py` -- `RequirementType`/`RequirementStatus` literals, frozen `Requirement` dataclass, frozen `StatusCounts`, `Counts`, `ScoredRequirement` (requirement + `points`, `points_max`) and `DomainResult` (`match_score`, `potential_score`, `show_good_match`, `points_achieved`, `points_max`, `requirements`, `counts`) -- one typed shape for story 1.3 to map.
- `backend/app/domain/quotes.py` -- `normalize(s)`, `check_quote(req, cv)`, `check_quotes(reqs, cv)` (normalizes the CV once) -- AD-4 step 5.
- `backend/app/domain/scoring.py` -- half-point tables, `half_points(req)`, `half_points_max(req)`, `score_from_half_points(a2, m2)`, `match_score(reqs)`, `potential_score(reqs)`; `ValueError` on empty list -- AD-4 steps 6–7.
- `backend/app/domain/results.py` -- `sort_requirements`, `show_good_match`, `count_requirements`, `evaluate(requirements, cv) -> DomainResult` running steps 5–9 in order -- single entry point for story 1.3.
- `backend/pyproject.toml` -- add `"fastapi"` to the domain contract's forbidden modules -- AC names fastapi explicitly.
- `backend/tests/test_domain_quotes.py` -- normalize cases (spaces, tabs, `\n`, `\r\n`, NFD «å»), accept/reject matrix rows, all four invariant-table rows.
- `backend/tests/test_domain_scoring.py` -- 100 for all met, <100 for one must partial and for one should missing, .5 rounding (89.5→90, 89.6→90, 89.4→89), determinism, `ValueError` on `[]`, potential-score rules (downgraded stays 0, `None` cases), and an exhaustive comparison against `Fraction` half-up rounding (`floor(Fraction(100*a2, m2) + Fraction(1, 2))`) for every multiset of the six (type, status) combinations with size 1–20.
- `backend/tests/test_domain_results.py` -- sort order and stability (two requirements with same status and type keep order), `show_good_match` 89→False / 90→True, counts after downgrade (counted under `missing` and in `downgraded`), points values only .0/.5, `evaluate` end to end on a mixed list.
- `backend/tests/test_domain_purity.py` -- AST scan of every `app/domain/*.py`: imports limited to the allowed stdlib set and `app.domain`; no `open`/`print`/`input` calls -- enforces "no I/O".

**Acceptance Criteria:**
- Given `backend/app/domain/`, when `test_architecture.py` runs import-linter, then 3 contracts are kept and the domain contract forbids `app.analysis`, `app.llm`, `app.api`, `app.config`, `app.main`, `fastapi` (and `anthropic` via contract 2).
- Given a list of model requirements and a CV, when `evaluate` runs, then the result's requirements are quote-checked, sorted met→partial→missing / must→should, and `match_score`, `potential_score`, `show_good_match`, `points_*` and `counts` all derive from that same post-check list.
- Given the backend, when the verification commands run, then ruff, format check and the full pytest suite pass without a key.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 31 findings — high 0, medium 0, low 21, false 8, maybe-false 2
- findings:
  - `[low]` `[reject]` (edge-case) Empty/whitespace-only met/partial quote normalizes to "" and is accepted — real at domain level, but parse_extraction (story 1.3, AD-4 step 3) rejects blank quotes before the domain runs; the intent says no minimum length; a guard adds a branch for an unreachable input.
  - `[false]` `[reject]` (edge-case) Substring match lets "Java" match inside "JavaScript" — AD-4 step 5 and the story AC define acceptance as a plain substring of normalize(cv); this is the specified behavior.
  - `[low]` `[patch]` (edge-case) met/partial with quote=None is downgraded with rejected_quote=None — unreachable after parse_extraction; the None guard is now pinned by `test_met_or_partial_without_quote_is_downgraded` (no crash, downgraded to missing).
  - `[maybe-false]` `[defer]` (edge-case) Model-missing requirement with a stray quote, or a pre-set downgraded flag, passes through unchanged — depends on what story 1.3 parse_extraction does with a non-null quote on missing; recorded in `deferred` (medium, unverified).
  - `[low]` `[reject]` (edge-case) Accepted requirement arriving with downgraded=True stays counted as downgraded — no producer creates such input (parse_extraction builds fresh requirements with defaults); a guard adds a branch.
  - `[low]` `[reject]` (edge-case) Zero-width space / soft hyphen in a PDF-pasted CV makes a real quote fail — real, but the normalize formula is fixed verbatim by the intent; changing it would edit the spec.
  - `[false]` `[reject]` (edge-case) Unknown type/status gives a raw KeyError in scoring — loud failure on input the pipeline never produces (parse_extraction rejects unknown type/status); correct behavior.
  - `[false]` `[reject]` (edge-case) Unknown status in sort_requirements gives KeyError — same refutation as the row above.
  - `[false]` `[reject]` (edge-case) Empty generator skips evaluate's guard — check_quotes then returns [] and match_score raises ValueError anyway, so the empty case still fails explicitly.
  - `[false]` `[reject]` (edge-case) score_from_half_points accepts a2<0 or a2>m2 — every caller derives a2 and m2 from the same list via the half-point tables, so a2 is always within [0, m2].
  - `[low]` `[reject]` (edge-case) Purity test misses builtins.open / __import__ / exec — the import allowlist already blocks I/O modules; catching attribute and dynamic calls adds AST machinery for an unlikely regression.
  - `[low]` `[patch]` (edge-case) Purity test scan is non-recursive — changed to `DOMAIN_DIR.rglob("*.py")`.
  - `[low]` `[patch]` (edge-case) Comment says "out of 201" but m2 = 202 — comment corrected.
  - `[low]` `[reject]` (blind) Empty/whitespace quote accepted — same as the first edge-case row.
  - `[low]` `[patch]` (blind) quote=None downgrade leaves rejected_quote None — same root cause as the edge-case quote=None row; pinned by the new test.
  - `[maybe-false]` `[defer]` (blind) Input shape never validated (stray quote/hint, pre-set downgraded, KeyError on bad literals) — the stray-field part shares the deferred root cause; the KeyError part is refuted in the edge-case rows.
  - `[false]` `[reject]` (blind) score_from_half_points only checks m2 — see the edge-case a2-range row.
  - `[low]` `[reject]` (blind) Purity test bypassable / no AST float check in scoring — the import allowlist covers I/O; the non-recursive glob part is patched; a float AST ban adds machinery for no observed defect.
  - `[false]` `[reject]` (blind) Scores computed 3–4 times — every computation reads the same post-check list (`checked` / `ordered`, same multiset), so values cannot diverge; the exhaustive test runs in about 6 s.
  - `[low]` `[patch]` (blind) Wrong denominator in comment — same fix as the edge-case comment row.
  - `[low]` `[reject]` (blind) Untested combinations (downgrade crossing the 90 threshold, order after downgrade, totals sum) — no defect shown; each piece is pinned separately (evaluate uses the post-check list, the sort is stable, counts are tested).
  - `[low]` `[reject]` (blind) Tables and `_status_counts` typed with plain str keys — no type checker configured; a typo would be caught by the existing count and score tests; cosmetic.
  - `[low]` `[reject]` (blind) `type` aliases are TypeAliasType at runtime / redundant `from __future__ import annotations` — story 1.3 defines its pydantic Literals in schemas.py; the future import is harmless; no named harm in this story.
  - `[low]` `[patch]` (verification-gap) No test for met/partial with quote=None — added `test_met_or_partial_without_quote_is_downgraded` (met and partial); passes.
  - `[low]` `[reject]` (verification-gap other) Empty quote passes the check — same as the first edge-case row.
  - `[low]` `[patch]` (verification-gap other) Downgrade from quote=None gives rejected_quote=None — same root cause as the quote=None row; behavior now pinned.
  - `[false]` `[reject]` (intent-alignment) ScoredRequirement is nested, not the flat AnalysisResult item — the AC requires each requirement to get points/points_max, which it does; flattening into the wire shape is story 1.3's schema mapping.
  - `[low]` `[reject]` (intent-alignment) "No I/O" enforced by an AST test, not import-linter — import-linter cannot detect I/O calls; the module bans (including fastapi and anthropic) are enforced by import-linter as the AC states.
  - `[low]` `[patch]` (intent-alignment) 89.5 % rounding only tested via score_from_half_points, not match_score on a list — added `test_match_score_rounds_89_5_percent_up_on_a_list` (51 requirements, a2=179, m2=200 -> 90); passes.
  - `[low]` `[reject]` (intent-alignment) Fraction oracle reuses half_points for a2/m2 — the point tables are pinned separately by `test_half_point_tables`; the oracle's job is the rounding formula.
  - `[low]` `[reject]` (intent-alignment) quote=None / empty-quote edge cases diverge from the invariant table — duplicates of rows above; both are unreachable after parse_extraction and handled as recorded there.

## Design Notes

Score from half-points, golden values: one must met + one must partial → a2=6, m2=8 → (1200+8)//16 = 75; potential → 100. Exactly 89.5 %: a2=179, m2=200 → (35800+200)//400 = 90. Per-requirement `points` = `half / 2` is exact in binary floating point, so exposing it as `float` keeps only .0/.5 values without any float arithmetic in the score.

## Verification

**Commands:**
- `cd backend && uv sync --frozen && uv run ruff check && uv run ruff format --check && ANTHROPIC_API_KEY= uv run pytest` -- expected: all pass, including import-linter and the exhaustive Fraction test.

## Auto Run Result

Status: done

**Summary:** Pure, stdlib-only domain core in `backend/app/domain/`: frozen requirement model, `normalize`, quote check with downgrade, integer half-point `match_score` and `potential_score`, stable sort, `show_good_match`, counts, and `evaluate(requirements, cv) -> DomainResult`, which runs AD-4 steps 5–9 on one post-check list. The import-linter domain contract now also forbids `fastapi`, and an AST test enforces stdlib-only imports and no I/O calls in the domain.

**Files:**
- `backend/app/domain/model.py` -- `Requirement`, `StatusCounts`, `Counts`, `ScoredRequirement`, `DomainResult` (frozen dataclasses).
- `backend/app/domain/quotes.py` -- `normalize`, `check_quote`, `check_quotes`.
- `backend/app/domain/scoring.py` -- half-point tables, `score_from_half_points`, `match_score`, `potential_score`.
- `backend/app/domain/results.py` -- `sort_requirements`, `show_good_match`, `count_requirements`, `evaluate`.
- `backend/app/domain/__init__.py` -- public re-exports.
- `backend/pyproject.toml` -- `fastapi` added to the domain forbidden contract (still 3 contracts).
- `backend/tests/test_domain_quotes.py`, `test_domain_scoring.py`, `test_domain_results.py`, `test_domain_purity.py` -- unit, invariant-table, exhaustive Fraction (230 229 multisets) and purity tests.

**Review findings:** 31 findings (high 0, medium 0, low 21, false 8, maybe-false 2). 4 patch entries applied, all low and all test-only: quote=None downgrade test, recursive purity scan, comment fix (201 -> 202), and 89.5 % rounding through `match_score` on a list. 1 entry deferred: a stray quote/hint in model output, to be decided in story 1.3 `parse_extraction` (medium, unverified). Every rejected finding and its reason is in the Review Triage Log. The main rejections: empty-quote acceptance is unreachable after `parse_extraction` and the intent says no minimum length; substring matching is the specified rule; the normalize formula is fixed by the intent.

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 0, low 4.

**Verification:**
- `cd backend && uv sync --frozen && uv run ruff check && uv run ruff format --check && ANTHROPIC_API_KEY= uv run pytest` -- all pass (79 tests, about 6.5 s; import-linter 3 contracts kept).
- Matrix audit: every I/O matrix row is covered by a test that ran and passed.

**Residual risks:**
- An empty or whitespace-only quote on met/partial is accepted by the domain; safety relies on story 1.3 `parse_extraction` rejecting blank quotes.
- Quotes copied from PDFs with zero-width spaces or soft hyphens are downgraded (the normalize formula is fixed).
- `potential_score` recomputes `match_score` internally (pure, negligible cost).
