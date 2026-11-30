---
title: 'Story 1.8: Godt treff og ny annonse'
type: 'feature'
created: '2026-11-29'
baseline_revision: '96a0432072b6fa65e5679347e2b447a95fb39941'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/EXPERIENCE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The backend already sends `show_good_match`, but the overview never asks «Godt treff, klar til å søke?», and there is no way to move on to the next ad: the only path back to input is «Endre CV eller annonse», which keeps both fields, so the user must clear the ad herself.

**Approach:** Add a Good-match block to the overview, shown only when `show_good_match` is true, with «Ja» / «Nei». «Nei» closes it; «Ja» swaps the buttons for «Analyser ny annonse», which clears the ad (form and `cvjobb:fields`), keeps the CV, discards the result and opens input at step 2 with an empty ad field and the CV row reading «CV-en er beholdt».

## Boundaries & Constraints

**Always:**
- Texts in `frontend/lib/messages.ts`, exact, no `!`/emoji: `GOOD_MATCH_QUESTION` «Godt treff, klar til å søke?», `GOOD_MATCH_YES` «Ja», `GOOD_MATCH_NO` «Nei», `NEW_AD` «Analyser ny annonse», `CV_KEPT` «CV-en er beholdt».
- **Visibility:** the block renders only when `result.show_good_match === true`. The frontend never compares `match_score` (or any number) with 90.
- **Placement and look:** in `Overview`, after the distribution section and before «Neste: Dette er bra» (also in `#alt`, where the overview is the first part). A `<section aria-labelledby>` with ink hairlines above and below (`border-y border-ink`, vertical padding from the spacing scale); the question as `<h2>` in serif `text-headline text-ink`; below it a row with `Button variant="primary"` «Ja» then `Button variant="secondary"` «Nei». No card, shadow or coloured background.
- **State:** `ResultView` owns `goodMatch: "ask" | "closed" | "accepted"` (initial `"ask"`), so it survives switching between `#oversikt`, steps and `#alt`, and resets with every new `ResultView` mount (every new analysis). «Nei» → `"closed"`: the whole block disappears, the view, hash and fields are untouched. «Ja» → `"accepted"`: question stays, Ja/Nei are replaced by `Button variant="primary"` «Analyser ny annonse», and focus moves to that button.
- **New ad:** «Analyser ny annonse» calls a new `ResultView` prop `onNewAd`. `Home.startNewAd()`: clears the ad in storage via a new `clearAnnonse()` in `lib/storage.ts` (loads fields, saves `{cv, annonse: ""}`), then `setState({ phase: "input", newAd: true })` and `clearHash()`. Storage is written before the wizard mounts, so the fresh `InputWizard` reads the empty ad.
- **Wizard after new ad:** new `InputWizard` prop `cvKept?: boolean`. With it, step 2 «Annonse» is open (follows from `initialStep` when the CV is filled and the ad empty), the ad textarea gets focus on mount, and the collapsed CV row shows `CV_KEPT` in `text-label text-status-met` next to the label (beside any «Eksempeldata» badge) while the CV text equals the text at mount. «Analyser» stays disabled until the ad has non-blank text (existing rule). Home passes `cvKept` only while `state.phase === "input" && state.newAd === true`.
- `lib/storage.ts` stays the only module touching sessionStorage.
- Files keep LF line endings; Prettier must pass.

**Never:** No backend, OpenAPI or generated-type changes. No score/threshold logic in the frontend. No dialogs or modals. No extra text beyond the five strings above (the mockup's «Bra. Du er ferdig med denne annonsen.» is left out). No `pushState`, no `console.*`, no storage of the result. No change to the history behaviour of «Endre CV eller annonse» (see Design Notes). No Playwright/axe suite (story 1.9). Never modify `sprint-status.yaml`. Never read or print `.env`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Good match | result `show_good_match: true` | overview shows the question h2, «Ja» (primary) and «Nei» (secondary) between the distribution and «Neste» | No error expected |
| No good match | `show_good_match: false`, `match_score: 89` | no question, no Ja/Nei | No error expected |
| High score, flag false | `show_good_match: false`, `match_score: 95` | no question (flag alone decides) | No error expected |
| Low score, flag true | `show_good_match: true`, `match_score: 10` | question shown | No error expected |
| Nei | click «Nei» | block gone, overview still shown, hash and `cvjobb:fields` unchanged | No error expected |
| Ja | click «Ja» | question stays, Ja/Nei gone, «Analyser ny annonse» shown and focused | No error expected |
| State across views | «Nei», then `#bra`, then `#oversikt` | block still closed | No error expected |
| `#alt` | `show_good_match: true`, hash `#alt` | block shown in the stacked overview | No error expected |
| New ad | result after «Bruk eksempel»/analyse, «Ja», «Analyser ny annonse» | input view, step 2 open with empty ad field focused, CV row collapsed with «CV-en er beholdt», storage `{v:1, cv:<cv>, annonse:""}`, hash cleared, «Analyser» disabled; typing an ad enables it | No error expected |
| Again after Nei | «Nei», «← Endre CV eller annonse», «Analyser» again (flag true) | question shown again | No error expected |
| CV edited after new ad | after new ad, «Endre» on CV, change text, collapse | «CV-en er beholdt» no longer shown | No error expected |

</intent-contract>

## Code Map

- `frontend/components/result-view.tsx` -- `ResultView` (props, `headingRef`, view routing), `Overview` (distribution `<section>` then the «Neste» block guarded by `stacked`): insert the Good-match block between them; add `goodMatch` state in `ResultView` and pass it plus handlers down; add `onNewAd` to `ResultViewProps`. Could live in a new `components/result/good-match.tsx` to keep the file size in check.
- `frontend/components/result/shared.tsx` -- `FOCUS_RING` etc. for reuse.
- `frontend/components/ui/button.tsx` -- `Button` with `variant` `primary` / `secondary`.
- `frontend/components/home.tsx` -- `Phase` (`input` gets `newAd?: boolean`), `clearHash`, `backToInput` (model for `startNewAd`), renders `ResultView` and `InputWizard` (pass `onNewAd` / `cvKept`).
- `frontend/components/input-wizard.tsx` -- `InputWizardProps` (`startAtCv` pattern, add `cvKept`), `WizardBody` `initial`/`open`/`reached`, `focusPending` + focus effect (focus the ad textarea on mount when `cvKept`), collapsed-row rendering (`step <= reached` branch with `badge`): add the `CV_KEPT` label for `key === "cv"`.
- `frontend/lib/storage.ts` -- `loadFields`, `saveFields`, `STORAGE_KEY`; add `clearAnnonse()`.
- `frontend/lib/messages.ts` -- add the five strings near the result-overview section.
- `frontend/components/result-view.test.tsx` -- `EXAMPLE` fixture (`show_good_match: false`), `renderView`; add `onNewAd` to the render helper.
- `frontend/components/home.test.tsx` -- `stubFetch` by URL, the result fixture near line 181, `sessionStorage.clear()` in `beforeEach`; extend the stub to answer `/api/analyze` with a `show_good_match: true` result.
- `frontend/components/input-wizard.test.tsx`, `lib/storage.test.ts`, `lib/messages.test.ts` -- existing patterns (no-`!` checks).
- `.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/mockups/03-resultat-debrief.svg` (bottom variant) and `04-tilstander.svg` («Etter «Ja»») -- visual reference; spec text wins.

## Tasks & Acceptance

**Execution:**
- `frontend/lib/messages.ts` -- add the five strings -- single text source.
- `frontend/lib/storage.ts` -- add `clearAnnonse()` -- the only storage writer.
- `frontend/components/result-view.tsx` (+ optional `components/result/good-match.tsx`) -- Good-match block, `goodMatch` state, focus on «Analyser ny annonse», `onNewAd` prop.
- `frontend/components/home.tsx` -- `newAd` phase flag, `startNewAd()`, wire `onNewAd` and `cvKept`.
- `frontend/components/input-wizard.tsx` -- `cvKept` prop: focus ad field on mount, «CV-en er beholdt» on the CV row while the CV is unchanged.
- Tests (`result-view.test.tsx`, `home.test.tsx`, `input-wizard.test.tsx`, `lib/storage.test.ts`, `lib/messages.test.ts`) -- one test per I/O matrix row, plus button variants (Ja primary, Nei secondary), the question is serif between `border-ink` lines, `clearAnnonse` keeps the CV and writes `v:1`, new strings without `!`.

**Acceptance Criteria:**
- Given a result with `show_good_match: true`, when the user clicks «Ja» and then «Analyser ny annonse», then the input view shows step 2 «Annonse» open with an empty, focused field, the CV row collapsed with «CV-en er beholdt», `cvjobb:fields` holds the CV and an empty ad, and «Analyser» is disabled until the ad has text.
- Given a result with `show_good_match: false`, when any view renders, then no Good-match question appears, whatever `match_score` is.
- Given the verification commands, when they run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 19 findings — high 0, medium 1, low 13, false 5, maybe-false 0
- findings:
  - `[low]` `[reject]` (blind) CV lost / old ad restored when sessionStorage is blocked or a write fails — real but rare; `backToInput` and every wizard mount already rebuild fields from storage (pre-existing design), and keeping a CV copy in Home adds state for a path users rarely meet.
  - `[medium]` `[patch]` (blind) Focus falls to `<body>` after «Nei» because the focused button unmounts — `ResultView.answerGoodMatch` now focuses the score h1 on «Nei»; test «moves focus to the score heading on «Nei»» added.
  - `[low]` `[patch]` (blind) `onNewAd` optional, so a ResultView without it shows a dead «Analyser ny annonse» — made required in `ResultViewProps`/`OverviewProps`, `?.()` wrapper removed.
  - `[low]` `[reject]` (blind) `cvKept` doc comment vs blank-CV case and `startAtCv` precedence — only reachable after a storage failure (row above); Home never sets both flags at once.
  - `[low]` `[reject]` (blind) No test for «Eksempeldata» badge and «CV-en er beholdt» in one row / possible overflow — layout is checked in the browser check after this run; a jsdom test cannot see overflow.
  - `[low]` `[patch]` (blind) «Nei» test clears sessionStorage inline, leaking on failure — moved to the file's top-level `beforeEach`.
  - `[low]` `[reject]` (blind) `clearAnnonse` on a malformed envelope untested — it inherits `loadFields`' documented fallback, already tested in `storage.test.ts`.
  - `[false]` `[reject]` (blind) Block cannot be reopened after «Nei» — that is the AC («Nei» closes the question; a new analysis asks again).
  - `[low]` `[reject]` (blind) No Home test for an error outcome ending the `newAd` phase — `cvKept` is `phase === "input" && newAd`, so any other phase drops it; the wizard rerender test covers the prop flip.
  - `[low]` `[reject]` (blind) Focus effect could be a callback ref — style only, no named harm.
  - `[false]` `[reject]` (blind) Spec not in the diff — the spec is the review's claims file and is committed with the change at finalize.
  - `[low]` `[reject]` (edge-case) CV lost when storage unavailable — same as the first blind row.
  - `[low]` `[reject]` (edge-case) Silent `setItem` failure restores the old ad — same root cause as the first blind row.
  - `[low]` `[patch]` (edge-case) Optional `onNewAd` gives a dead button — same patch as the blind row (now required).
  - `[false]` `[reject]` (edge-case) Label reappears when the CV is edited back to the original — the CV is then the kept text, so «CV-en er beholdt» is true.
  - `[false]` `[reject]` (edge-case) `showCvKept` true for a blank CV — a blank CV keeps step 1 open, so the collapsed row (the only place the label renders) is not shown; after typing, the text differs and the label stays off.
  - `[false]` `[reject]` (edge-case) AC claim that the CV is kept fails when storage is blocked — the AC is met whenever storage works; the blocked case is the rejected low above.
  - `[low]` `[reject]` (verification-gap, other) CV discarded when sessionStorage is blocked — same root cause as the first blind row; no verification gaps were filed.
  - `[low]` `[reject]` (intent-alignment) «Analyser ny annonse» reuses `clearHash`, so stale step hashes stay in history as after «Endre CV eller annonse» — the effect is only a hash change on Back; fixing it means new history handling shared by both exits, not a direct correction. Left open in issues.md (Design Notes).

## Design Notes

- **State in `ResultView`, not `Overview`:** `Overview` unmounts when the user goes to a step; keeping the answer one level up means «Nei» stays closed while she reads the steps. Each analysis mounts a new `ResultView` (Home passes through `analyzing`), so the question returns on the next good result.
- **«CV-en er beholdt» lifetime:** shown only right after «Analyser ny annonse» and while the CV is the kept text; it goes away once she starts an analysis (Home stops passing `cvKept`) or edits the CV, so it never claims something untrue.
- **History entries from story 1.7 (issues.md):** after «Endre CV eller annonse» — and the same applies to «Analyser ny annonse», which reuses `clearHash()` — older step hashes stay in browser history, and Back on the input view only changes the hash. This is not part of the story's acceptance criteria and changing it touches history semantics shared by both exits; it stays as recorded in the 1.7 Design Notes and the open issue. «Analyser ny annonse» leaves the URL clean (`clearHash`), the same as «Endre CV eller annonse».
- Without a key the demo example gives `show_good_match: false`; the Good-match path is covered by component tests and by route-mocking in a browser check.

## Verification

**Commands:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass (backend unchanged).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- expected: clean.

**Manual checks:**
- Demo backend + `npm run dev`; mock `/api/analyze` to return `show_good_match: true`; check the question, «Nei», «Ja» → «Analyser ny annonse» → input step 2 with «CV-en er beholdt». No console errors.

## Auto Run Result

Status: done

**Summary:** The overview now asks «Godt treff, klar til å søke?» between two ink hairlines, with «Ja» (primary) and «Nei» (secondary), only when the backend sends `show_good_match: true`; the frontend never compares the score with 90. «Nei» closes the block and focuses the score heading; «Ja» swaps the buttons for a focused «Analyser ny annonse». The answer lives in `ResultView`, so it survives moving between steps and `#alt`, and resets with every new analysis. «Analyser ny annonse» clears the ad in `cvjobb:fields` via `clearAnnonse()`, keeps the CV, discards the result, clears the hash and opens input at step 2 with an empty, focused ad field; the collapsed CV row reads «CV-en er beholdt» while the CV is unchanged. «Analyser» stays disabled until the ad has text.

**Files:**
- `frontend/components/result/good-match.tsx` (new) -- `GoodMatch` block with ask/closed/accepted states and focus on «Analyser ny annonse».
- `frontend/components/result-view.tsx` -- `goodMatch` state, focus on «Nei», required `onNewAd`, block in `Overview` (also in `#alt`).
- `frontend/components/home.tsx` -- `newAd` phase flag, `startNewAd()`, wires `onNewAd` and `cvKept`.
- `frontend/components/input-wizard.tsx` -- `cvKept` prop: focus on mount, «CV-en er beholdt» on the CV row.
- `frontend/lib/storage.ts` -- `clearAnnonse()`.
- `frontend/lib/messages.ts` -- five new strings.
- Tests: `result-view.test.tsx`, `home.test.tsx`, `input-wizard.test.tsx`, `lib/storage.test.ts`, `lib/messages.test.ts`.

**Review findings:** 19 findings (high 0, medium 1, low 13, false 5). Patches applied: focus to the score heading on «Nei» (medium), `onNewAd` required (low, two reviewers), sessionStorage cleanup moved to `beforeEach` (low). Deferred: none. Rejected, with reasons in the Review Triage Log: CV/ad handling when sessionStorage is blocked or a write fails (pre-existing storage-based design, rare), blank-CV/precedence doc nits, badge+label layout (browser check), malformed-envelope test, error-outcome Home test, callback-ref style, stale history entries after «Analyser ny annonse» (same as the open 1.7 issue); false: reopening after «Nei», spec not in diff, label after edit-back, blank-CV label, AC under blocked storage.

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 1, low 2.

**Verification:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- clean; 206 Vitest tests pass.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 284 passed.
- `uv run python scripts/export_openapi.py && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- clean.
- Matrix audit: all 11 I/O matrix rows have passing tests in `result-view.test.tsx`, `home.test.tsx` or `input-wizard.test.tsx`.

**Residual risks:**
- The demo example gives `show_good_match: false`; the Good-match path in a real browser needs route-mocking (browser check follows).
- «CV-en er beholdt» is `whitespace-nowrap` next to the «Eksempeldata» badge and may squeeze the CV row's first-line preview.
- Older step hashes stay in history after «Analyser ny annonse», as after «Endre CV eller annonse» (open issue from 1.7).
- If sessionStorage is blocked, «Analyser ny annonse» cannot keep the CV.
