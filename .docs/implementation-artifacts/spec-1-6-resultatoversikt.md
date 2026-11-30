---
title: 'Story 1.6: Resultatoversikt'
type: 'feature'
created: '2026-11-29'
baseline_revision: '5cb12d83b5125f187ca2277c5080037fb597a24c'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/EXPERIENCE.md'
warnings: ['oversized']
deferred:
  - summary: >-
      Two controls share the accessible name «Analyser» (stepper step 3 and the step-3 action button).
    evidence: |-
      Pre-existing since story 1.4 and already listed in .logs/yvonne/issues.md; the back link now makes step 3 reachable in the stepper, so both are visible together.
    location: >-
      frontend/components/input-wizard.tsx (Stepper)
    severity: low
---

<intent-contract>

## Intent

**Problem:** After «Analyser» the result view is a placeholder: one score sentence and a back button. It has no heading structure, its focus ring spans the whole width, the back button lands on step 3 instead of step 1, and the user cannot see potential score, points, distribution, how the score is computed or which quotes were rejected (story 1.5 open points).

**Approach:** Rebuild `ResultView` as the overview (step 1 of 4) in the three-margin layout: left margin with the «Gjennomgang» table of contents and «← Endre CV eller annonse»; 640 px reading column with score heading, FR-8 lede, «Match-score mot …», score strip, «X av Y poeng», distribution rows, «Neste: Dette er bra» and «Trinn 1 av 4»; right margin with the sidenotes «Slik er scoren regnet» and «Sitatkontrollen». Demo mode adds the «Eksempeldata» badge over the score and the vertical margin line. The back link reopens the input with step 1 open. Every number comes straight from the response.

## Boundaries & Constraints

**Always:**
- All Norwegian text lives in `frontend/lib/messages.ts` (no Norwegian literals in components). Numbers from the response are only formatted, never computed: score and potential score as `${n}${NBSP}%`; points with a decimal comma (`6.5` → «6,5», `11` → «11») via a `formatPoints` helper. No `!`, no emoji.
- **Layout (≥ 1280 px):** result `<main>` is a grid `[240px_640px_240px]` with `gap-column-gap` inside `px-page-margin` (tokens `margin-left-width`, `reading-column`, `margin-right-width`). DOM/Tab order: left margin, reading column, right margin.
- **Left margin:** `<nav aria-label="Gjennomgang">` with heading «Gjennomgang» and an ordered list of four links: «Oversikt» (`#oversikt`, shows `match_score` as «63 %»), «Dette er bra» (`#bra`, `counts.met.total`), «Dette kan bli tydeligere» (`#tydeligere`, `counts.partial.total`), «Dette mangler» (`#mangler`, `counts.missing.total`). Each has a status sign (aria-hidden SVG, 1.5 px stroke: met filled circle `status-met`, partial half-filled `status-partial`, missing empty `status-missing`; Oversikt a small ink dot) and the count. The «Oversikt» link has `bg-toc-active` and `aria-current="step"`; the others have neither. Below the list: «← Endre CV eller annonse» (`BACK_TO_INPUT`) as a clay, underlined text button.
- **Reading column, in order:** in demo mode only, the «Eksempeldata» badge (same style as the wizard's `ExampleBadge`); a wrapper `aria-live="polite"` containing `<h1 tabIndex={-1}>` «Du er på X %.» (`formatScore`, serif `text-score`) that is focused on mount and whose focus outline hugs the text (`w-fit`, not full width); when `potential_score !== null` a serif `text-lede` paragraph «Fikser du de N delvis truffede kravene, kan du nå Y %.» (N = `counts.partial.total`; for N = 1: «Fikser du det delvis truffede kravet, kan du nå Y %.»), nothing when `null`; «Match-score mot annonsen du limte inn.» in `text-meta text-ink-muted`; the score strip; «X av Y poeng» from `points_achieved`/`points_max` (`text-meta`); heading «Slik fordeler kravene seg» (h2); three distribution rows; a primary-styled link «Neste: Dette er bra» to `#bra` (use `buttonVariants({ variant: "primary" })` on an `<a>`); four dots (first filled, aria-hidden) with the text «Trinn 1 av 4».
- **Score strip:** `aria-hidden="true"`, one segment per element of `result.requirements` in the order received; `must` segments flex-grow 2, `should` 1; `met` filled `bg-status-met`; `partial` 1.5 px solid `status-partial` border with the left half filled (inner element at 50 % width, no gradient); `missing` 1.5 px dashed `status-missing` border, no fill. No shadows, no rounded cards.
- **Distribution rows:** three links (`#bra`, `#tydeligere`, `#mangler`), each with its status sign, text e.g. «Dette er bra – 4 krav truffet · 3 må-krav, 1 bør-krav», «Dette kan bli tydeligere – 2 krav delvis truffet · 1 må-krav, 1 bør-krav», «Dette mangler – 2 krav mangler · 2 bør-krav». The type part lists only non-zero counts (`must` then `should`) and is omitted entirely when `total` is 0 («Dette er bra – 0 krav truffet»). When `counts.downgraded > 0`, the missing row ends with « · N nedgradert av sitatkontrollen». Rows separated by `border-rule` hairlines; status colour only on the sign.
- **Right margin:** two `<aside>` sidenotes with an ink rule on top (`border-t border-ink`), title as `text-label`, body `text-meta text-ink-muted`. «Slik er scoren regnet»: «Må-krav gir 2 poeng truffet, 1 delvis og 0 mangler. Bør-krav gir 1, 0,5 og 0. Scoren er oppnådde poeng delt på maks poeng, avrundet til nærmeste hele prosent. Koden regner scoren etter sitatkontrollen, ikke språkmodellen.» «Sitatkontrollen»: one entry per requirement with `downgraded: true`, in response order, showing the requirement `text` and the `rejected_quote` in «guillemets» (italic serif); when none is downgraded: «Alle sitatene fantes ordrett i CV-en.»
- **Demo mode** (`demo` prop from `Home`'s `/api/status`): badge over the score plus a vertical margin line «EKSEMPELDATA · IKKE DIN EGEN TEKST» (`text-meta`, `text-ink-muted`, letter-spaced, rotated to read bottom-up) in the gap between the left margin and the reading column, `aria-hidden="true"`. Outside demo mode neither is rendered.
- **Back to input:** «← Endre CV eller annonse» sets `phase: "input"`, clears the hash (existing `clearHash`) and makes the wizard open step 1 with both fields restored from `sessionStorage`: new optional `InputWizard` prop `startAtCv?: boolean`; when true, `open` starts at 1, `reached` still comes from `initialStep(fields)` (so the annonse row and step 3 stay reachable), and focus moves to the CV textarea on mount. Normal app start is unchanged.
- **Message hairline (story 1.5 open point):** exactly two hairlines frame an outcome message: while a message is shown, the step-3 block drops its own `border-t` so no third line appears directly under the message.
- `isAnalysisResult` in `frontend/lib/api/client.ts` additionally checks the nested shape the overview reads: `counts.met|partial|missing` each with numeric `must`, `should`, `total`; numeric `counts.downgraded`; every requirement a record with string `text`, `type` ∈ {must, should}, `status` ∈ {met, partial, missing}, boolean `downgraded`, `rejected_quote` string|null. Failure → `analysis_failed` as before.

**Never:** No backend, OpenAPI or generated-type changes. No arithmetic, counting, sorting or threshold checks on result data in the frontend. No step 2–4 content, hashchange routing, Forrige/Neste focus handling, «Vis alt på én side» or Good-match (stories 1.7–1.8); the hash links only change the hash for now. No layout below 1280 px. No `console.*`, no storage of the result. Never modify `sprint-status.yaml`. Never read or print `.env`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Example result | 8 reqs incl. partial, one downgraded, demo | score h1 focused, lede with N = `counts.partial.total`, strip 8 segments, missing row mentions 1 nedgradert, sidenote lists the downgraded text + rejected quote, badge + margin line | No error expected |
| No partial | `potential_score: null`, `counts.partial.total: 0` | no lede; partial row «… – 0 krav delvis truffet» | No error expected |
| One partial | `counts.partial.total: 1`, `potential_score: 80` | «Fikser du det delvis truffede kravet, kan du nå 80 %.» | No error expected |
| No downgrade | `counts.downgraded: 0` | missing row has no downgrade text; sidenote «Alle sitatene fantes ordrett i CV-en.» | No error expected |
| Half points | `points_achieved: 6.5`, `points_max: 11` | «6,5 av 11 poeng» | No error expected |
| Not demo | `demo: false` | no badge, no margin line | No error expected |
| Malformed nested | `counts.met` missing / requirement without `status` | input view with «Klarte ikke å analysere, prøv igjen», no result | Rejected in `analyze()` |
| Back | click «← Endre CV eller annonse» | input view, both fields restored, step 1 open, CV textarea focused, annonse row collapsed, no hash | No error expected |

</intent-contract>

## Code Map

- `frontend/components/result-view.tsx` -- current placeholder (score `<p>` focused on mount, back button). Rebuild here; split into small local components (Toc, ScoreStrip, DistributionRow, Sidenotes, StatusSign) in the same file or `components/result/*` as preferred.
- `frontend/components/home.tsx` -- `Phase` union, `runAnalysis`, `backToInput` (sets `phase: "input"` + `clearHash`), result `<main className="px-page-margin py-8">`, input `<main>` grid. Pass `demo` to `ResultView`; add a `startAtCv` flag to the input phase (or a separate state) set by `backToInput` and passed to `InputWizard`; move the three-margin grid onto the result `<main>` or into `ResultView`.
- `frontend/components/input-wizard.tsx` -- `InputWizardProps` (~38), `WizardBody` initial state `useState(() => ({ fields, step: initialStep(fields) }))` (~98), `focusPending` ref + `[open]` effect (~131), message slot `border-y` (~300) and step-3 block `border-t border-rule pt-5` (~308), `ExampleBadge` (end of file; export or copy its classes for the result badge).
- `frontend/components/ui/button.tsx` -- exports `buttonVariants` for the «Neste» link.
- `frontend/lib/messages.ts` -- has `NBSP`, `EXAMPLE_BADGE`, `BACK_TO_INPUT`, `formatScore`. Add all new strings and formatters here.
- `frontend/lib/api/client.ts` -- `isRecord`, `isAnalysisResult` (~59), `AnalysisResult` type re-export. Extend the check.
- `frontend/lib/api/types.gen.ts` -- generated; `Requirement {text, type, status, quote, hint, downgraded, rejected_quote, points, points_max}`, `CountsOut {met, partial, missing: {must, should, total}, downgraded}`. Never edit.
- `frontend/app/globals.css` -- tokens: `toc-active`, `status-met|partial|missing`, `clay`, `rule`, `ink`, `demo-band`, `text-score|lede|title|label|meta`, spacing `margin-left-width`, `reading-column`, `margin-right-width`, `column-gap`, `page-margin`. No new tokens needed.
- `backend/app/fixtures/example/response.json` -- example: 8 requirements (4 must, 4 should), statuses met/partial/missing, one fabricated quote → `counts.downgraded == 1`. Read-only; useful for test data shape.
- `frontend/components/home.test.tsx`, `input-wizard.test.tsx`, `lib/api/client.test.ts`, `lib/messages.test.ts` -- existing Vitest patterns (`vi.stubGlobal("fetch", …)` dispatching on URL, `sessionStorage.clear()`); the back-button test in `home.test.tsx` must be updated to expect step 1 open.
- `.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/mockups/03-resultat-debrief.svg`, `05-demomodus.svg` -- visual reference (doc text wins over mockup).

## Tasks & Acceptance

**Execution:**
- `frontend/lib/messages.ts` -- add TOC labels, `MATCH_SCORE_AGAINST`, distribution heading, `NEXT_GOOD`, `STEP_PROGRESS_1`, sidenote titles/texts, `QUOTES_ALL_FOUND`, `DEMO_MARGIN_LINE`, and formatters `formatPercent`, `formatPoints`, `formatPointsLine`, `formatPotential(n, y)`, `formatDistribution(status, counts, downgraded)` -- single text source.
- `frontend/lib/api/client.ts` -- deepen `isAnalysisResult` as specified -- the overview reads nested fields.
- `frontend/components/result-view.tsx` -- overview, TOC, back link, sidenotes, demo marks as specified -- UX-DR7/8/9/13/16/17, FR7–FR9, FR11, FR16.
- `frontend/components/input-wizard.tsx` -- `startAtCv` prop; drop step-3 `border-t` while a message is shown -- back link AC, story 1.5 open point.
- `frontend/components/home.tsx` -- pass `demo` to `ResultView`, `startAtCv` after back -- wiring.
- `frontend/components/result-view.test.tsx` (new), `home.test.tsx`, `input-wizard.test.tsx`, `lib/api/client.test.ts`, `lib/messages.test.ts` -- one test per I/O matrix row plus: focus on h1, `aria-current="step"` only on Oversikt, strip segment count/order/widths/status classes and `aria-hidden`, link hrefs, no `!` in new strings, NBSP before `%`.

**Acceptance Criteria:**
- Given a result, when the overview shows, then there are three regions in DOM order nav «Gjennomgang» → reading column → sidenotes, and the h1 «Du er på X %.» has focus inside an `aria-live="polite"` region.
- Given `requirements` in response order, when the strip renders, then segment i matches requirement i's status, must segments are twice as wide as should segments, and the strip is `aria-hidden`.
- Given the overview, when inspecting the TOC, then each of the four items shows its sign and the score or `counts.*.total`, and only «Oversikt» has `aria-current="step"` and `bg-toc-active`.
- Given an outcome message in the input view, when it renders, then exactly two hairlines (above and below the message) separate it from the surrounding blocks.
- Given the verification commands, when they run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 26 findings — high 0, medium 0, low 15, false 11, maybe-false 0
- findings:
  - `[low]` `[patch]` (blind) TOC link names run together («Dette er bra4») — a space text node now separates label and count; TOC test updated.
  - `[low]` `[patch]` (blind) «Gjennomgang» `h2` precedes the `h1` score — «Gjennomgang» is now a non-heading `<p>`; the `<nav aria-label>` names the region.
  - `[low]` `[reject]` (blind) Hash targets (`#bra` …) have no matching ids, so the links give no feedback — deliberate until story 1.7 adds hash routing (Design Notes); adding ids now adds surface 1.7 will replace.
  - `[false]` `[reject]` (blind) `--spacing-3` may not exist, invalidating the margin-line offset — `globals.css` `@theme static` defines `--spacing-3: 12px`.
  - `[low]` `[reject]` (blind) Hard-coded sidenote ids — only one `ResultView` is ever mounted (single page, one result phase); unreachable duplicate.
  - `[false]` `[reject]` (blind) `formatPoints` breaks on inexact floats — the backend computes points in half-point integers (`points_achieved: float` is always a multiple of 0.5), exact in binary.
  - `[false]` `[reject]` (blind) Lede «de 0 delvis truffede kravene» when `potential_score` is set but partial total is 0 — `backend/app/domain/scoring.py` `potential_score` returns `None` when no requirement is partial.
  - `[false]` `[reject]` (blind) `counts.downgraded` and the filtered sidenote list can disagree — both come from the same backend quote check; the AD-4 invariant ties `downgraded` to `missing` + `rejected_quote`, and `counts` is computed after it.
  - `[low]` `[patch]` (blind) Sidenote response order untested — same as the verification-gap row; test added. The `rejected_quote: null` branch is unreachable (AD-4: downgraded ⇒ rejected_quote non-null).
  - `[low]` `[defer]` (blind) Two controls named «Analyser» (stepper step 3 and the action button) — pre-existing from story 1.4, already in `issues.md`; this story only makes it reachable after the back link.
  - `[low]` `[reject]` (blind) Layout test asserts the arbitrary grid class string — brittle but correct; rewriting costs more than it saves.
  - `[low]` `[reject]` (blind) `startAtCv` with emptied storage untested — needs the user to clear sessionStorage mid-session; `reached` still follows `initialStep(fields)`, so steps lock correctly.
  - `[false]` `[reject]` (blind) `StatusSign` exported but unused elsewhere — no harm named; story 1.7 reuses it for requirement status signs.
  - `[false]` `[reject]` (blind) Spec admin sections empty and Code Map says `CountsOut` — the sections are filled by this review; `CountsOut` is the generated name of `counts` (its members are `StatusCountsOut`).
  - `[false]` `[reject]` (edge-case) Lede with `potential_score` set and partial total 0 — same refutation as the blind row (`potential_score` is `None` without partial).
  - `[low]` `[patch]` (verification-gap) No test pins that TOC counts, distribution rows and downgrade suffix read `counts` — test added with `counts` deliberately disagreeing with `requirements`.
  - `[low]` `[patch]` (verification-gap) Sitatkontrollen order never exercised — test with two downgraded requirements added.
  - `[low]` `[patch]` (verification-gap) Downgraded fixtures carry a hint the backend forbids — fixtures in `result-view.test.tsx` and `client.test.ts` now use `hint: null`.
  - `[low]` `[patch]` (intent-alignment) Verification-command open point only narrowed in this spec; `issues.md` item still open — the item is closed in `issues.md` pointing to this spec's Verification as the pattern for later stories.
  - `[low]` `[reject]` (intent-alignment) Focus-ring width and hairline count checked only via classes in jsdom — covered by the browser check after this run (screenshots).
  - `[low]` `[reject]` (intent-alignment) Three-margin geometry, margin line and strip widths checked only via classes — same browser check; story 1.9 adds Playwright.
  - `[low]` `[patch]` (intent-alignment) Heading order not checked — same fix as the blind heading row.
  - `[false]` `[reject]` (intent-alignment) Filtering by `downgraded` and zero/singular conditionals break AD-1 — the AC requires listing downgraded requirements; formatting branches choose wording, they compute no score, count or order.
  - `[false]` `[reject]` (intent-alignment) View does not key off `#oversikt` — the overview is the only result view until story 1.7; the hash is set on result as before.
  - `[false]` `[reject]` (intent-alignment) «Match-score mot …» fixed to «annonsen du limte inn» — recorded decision for a text without PRD source (Design Notes); the result carries no ad title.
  - `[false]` `[reject]` (intent-alignment) Hairline fix lies outside the result view — the intent lists it explicitly as context for this story.

## Design Notes

- **Texts without a PRD source** (open point 2026-11-17, decided here): «Match-score mot annonsen du limte inn.» (the result carries no ad title, and the frontend must not parse the ad); singular FR-8 «Fikser du det delvis truffede kravet, kan du nå Y %.»; downgrade suffix « · N nedgradert av sitatkontrollen».
- **Score as `h1`:** DESIGN.md calls the component `score-heading`; making the score the page heading answers the «no heading» open point and gives the focus target a heading role. `w-fit` keeps the focus outline on the text.
- **Hash links before routing:** TOC, distribution rows and «Neste» are plain `<a href="#…">`; story 1.7 adds hashchange routing on top without changing the markup.
- **Back link opens step 1:** a prop on the freshly mounted wizard is enough, because returning from the result always mounts a new `InputWizard`.

## Verification

**Commands:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass (backend unchanged).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- expected: clean (only the generated files are checked).

**Manual checks:**
- Demo backend (`ANTHROPIC_API_KEY=` `uv run fastapi dev` on 8000) + `npm run dev`; «Bruk eksempel» → «Analyser» → overview with score, lede, strip, points, three rows, sidenotes, badge and margin line; «← Endre CV eller annonse» → step 1 open with both fields. No console errors. Stop both servers.

## Auto Run Result

Status: done

**Summary:** The result view is now the overview (step 1 of 4) in three margins. Left: the «Gjennomgang» nav with four hash links (Oversikt with the score, Dette er bra / kan bli tydeligere / mangler with status signs and `counts.*.total`; only Oversikt has `toc-active` and `aria-current="step"`) and «← Endre CV eller annonse». Middle: an `h1` «Du er på X %.» focused on mount (`w-fit` focus ring) in a polite live region, the FR-8 lede (singular and plural, hidden when `potential_score` is null), «Match-score mot annonsen du limte inn.», an `aria-hidden` score strip (must segments twice as wide, met filled, partial half-filled, missing dashed), «X av Y poeng» with a decimal comma, three distribution rows linking to `#bra`/`#tydeligere`/`#mangler` (downgrade note on the missing row), «Neste: Dette er bra» and «Trinn 1 av 4». Right: the sidenotes «Slik er scoren regnet» and «Sitatkontrollen» (downgraded requirements with the rejected quote). Demo mode adds the «Eksempeldata» badge and the vertical margin line. The back link reopens the input with step 1 open and the CV field focused. An outcome message no longer gets a third hairline. `analyze()` now also validates the nested `counts` and requirement fields. The contract check now covers only the generated files.

**Files:**
- `frontend/components/result-view.tsx` (+ new `result-view.test.tsx`) -- overview, TOC, strip, distribution, sidenotes, demo marks.
- `frontend/components/example-badge.tsx` -- shared «Eksempeldata» badge (moved out of the wizard).
- `frontend/components/home.tsx` (+ test) -- three-margin grid, `demo` to `ResultView`, `startAtCv` after back.
- `frontend/components/input-wizard.tsx` (+ test) -- `startAtCv` prop; no step-3 `border-t` while a message is shown.
- `frontend/lib/messages.ts` (+ test) -- overview texts and formatters.
- `frontend/lib/api/client.ts` (+ test) -- nested shape check.

**Review findings:** 26 findings (high 0, medium 0, low 15, false 11). Patches applied (all low): space between TOC label and count (accessible names), «Gjennomgang» no longer a heading so the `h1` comes first, test that TOC/rows/downgrade note read `counts`, test of Sitatkontrollen order, downgraded fixtures matching the AD-4 shape, `issues.md` item for the verification command closed. Deferred: duplicate «Analyser» name (pre-existing from 1.4). Rejected, with reasons in the Review Triage Log: hash targets without ids (story 1.7), hard-coded sidenote ids, brittle grid-class test, `startAtCv` with cleared storage, visual checks only in jsdom (browser check after this run); false: `--spacing-3` missing, float points, «de 0 delvis truffede kravene», downgraded count mismatch, `StatusSign` export, spec admin sections, AD-1 breach by formatting branches, `#oversikt` keying, «Match-score mot …» text, hairline scope.

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 0, low 8 rows.

**Verification:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- clean; 157 Vitest tests in 9 files.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 284 passed.
- `uv run python scripts/export_openapi.py && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- clean.
- Matrix audit: every I/O matrix row has a passing test in `components/result-view.test.tsx`, `components/home.test.tsx` or `lib/api/client.test.ts`.

**Residual risks:**
- Layout, margin line and strip geometry are only checked through classes in jsdom; the browser check follows as a separate step.
- Hash links only change the hash until story 1.7 adds routing.
- The stepper's «Analyser» and the action button share a name (deferred).
