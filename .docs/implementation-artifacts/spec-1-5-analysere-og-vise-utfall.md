---
title: 'Story 1.5: Analysere og vise utfall'
type: 'feature'
created: '2026-11-29'
baseline_revision: '037de7258f095728a2d02fd85908eafec5b81f33'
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

**Problem:** «Analyser» on step 3 does nothing (story 1.4 left an `onAnalyze` hook). The user cannot run an analysis, see that the app is working, or get a result or a calm message back.

**Approach:** Add a typed `analyze()` call to `frontend/lib/api/client.ts` that always resolves to a known outcome (any failure → `analysis_failed`). `Home` owns a small state machine `input → analyzing → outcome`: a `result` outcome replaces the input view with a minimal result view and sets the hash `#oversikt`; any other outcome keeps the input view and shows the outcome message between two hairlines above the step-3 block. Story 1.6 builds the full overview on top of the minimal result view.

## Boundaries & Constraints

**Always:**
- `analyze(fields)` in `frontend/lib/api/client.ts`: `fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cv, annonse }), cache: "no-store", signal: AbortSignal.timeout(90_000) })`, typed with the generated `AnalyzeRequest`, `ResultResponse`, `MessageResponse`, `AnalysisResult`. Returns `{ outcome: "result", result }` or `{ outcome: <message outcome> }`. Non-200 (incl. 422/5xx), rejection (network, timeout abort), non-JSON, unknown/missing `outcome`, or a `result` body whose `result` fails a shallow shape check (`match_score` number, `potential_score` number|null, `show_good_match` boolean, `points_achieved`/`points_max` numbers, `requirements` array, `counts` object) → `{ outcome: "analysis_failed" }`. Never throws.
- `frontend/lib/messages.ts` gets `ANALYSING = "Analyserer …"` (normal space + U+2026), `OUTCOME_MESSAGES: Record<MessageOutcome, string>` mapping `no_requirements` → «Ingen krav funnet, har du husket annonsen?», `demo_requires_key` → «Ekte analyse krever API-nøkkel – se README» (en dash U+2013), `text_too_long` → «Teksten er for lang» (reuse `TEXT_TOO_LONG`), `analysis_failed` and `empty_input` → «Klarte ikke å analysere, prøv igjen», plus `BACK_TO_INPUT = "← Endre CV eller annonse"` and `formatScore(n)` → `Du er på ${n}${NBSP}%.`. No exclamation marks or emoji; no Norwegian strings elsewhere.
- `Home` state: `{ phase: "input" } | { phase: "analyzing" } | { phase: "message", outcome } | { phase: "result", result }`. A ref guard ensures at most one request in flight (second click/Enter while analyzing sends nothing). Starting a new analysis clears any previous message/result first. The result lives only in React state — never written to `sessionStorage`, `localStorage`, the URL or the console.
- On `result`: render the result view inside `<main>` instead of the two-column input grid (banner, header and footer stay), and set the hash with `history.replaceState(null, "", "#oversikt")`. The minimal result view (`components/result-view.tsx`): a `aria-live="polite"` region with «Du er på X %.» from `result.match_score` (score typography, serif), and a «← Endre CV eller annonse» text button that returns to `phase: "input"` and clears the hash (`history.replaceState(null, "", location.pathname + location.search)`). Returning remounts the wizard, which restores the fields from `sessionStorage`.
- On mount, `Home` clears any hash left in the URL the same way, so a reload in the outcome state lands on a clean input view (AD-15).
- `InputWizard` gets `analyzing: boolean` and `message: string | null` props. While `analyzing`: «Analyser» shows «Analyserer …» and is `disabled`; every «Endre» button, the done stepper buttons and «Bruk eksempel» are `disabled`; collapsed rows still show first line and counter (text intact). A wrapper with `aria-live="polite"` is always rendered directly before the step-3 block; it contains a visually hidden (`sr-only`) «Analyserer …» while analyzing, or the message as a serif `text-lede` sentence between `border-y border-rule` hairlines (no background colour, no box) when `message` is set, else nothing. After a message, «Analyser» is enabled again by the existing `canAnalyse` rule.
- `onAnalyze` is called with the current fields only when `canAnalyse` and not `analyzing`.

**Never:** No backend, OpenAPI or generated-type changes. No logging of request or response bodies (no `console.*` in the new code). No full overview, score stripe, steps, table of contents, sidenotes or Good-match (stories 1.6–1.8). No `pushState`/hashchange routing (story 1.7). No retries, no spinners/animations. Never modify `sprint-status.yaml`. Never read or print `.env`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Happy path | 200 `{outcome:"result", result}` | result view with «Du er på X %.», hash `#oversikt`, input view gone | No error expected |
| No requirements | 200 `{outcome:"no_requirements"}` | «Ingen krav funnet, har du husket annonsen?», no score, fields kept, «Analyser» enabled | No error expected |
| Demo own text | 200 `{outcome:"demo_requires_key"}` | «Ekte analyse krever API-nøkkel – se README» | No error expected |
| Too long | 200 `{outcome:"text_too_long"}` | «Teksten er for lang» in the message slot | No error expected |
| Failed / empty | 200 `analysis_failed` / `empty_input` | «Klarte ikke å analysere, prøv igjen» | No error expected |
| Bad response | 422, 500, fetch rejects, timeout abort, `{}` / unknown outcome, non-JSON, malformed `result` | «Klarte ikke å analysere, prøv igjen», no partial result | Swallowed in `analyze()` |
| Double submit | click «Analyser» twice / Enter while analyzing | exactly one `POST /api/analyze` | No error expected |
| Re-analysis | result → «← Endre CV eller annonse» → «Analyser» → new result | only the new score is shown | No error expected |

</intent-contract>

## Code Map

- `frontend/components/home.tsx` -- owns the single `/api/status` fetch, banner, header, `<main>` grid `[400px_680px]` and footer. Add the state machine here; pass `analyzing`, `message`, `onAnalyze` to `InputWizard`; render `ResultView` in `<main>` for `phase: "result"`.
- `frontend/components/input-wizard.tsx` -- `InputWizardProps` (line 38, `onAnalyze?` "Wired by story 1.5"); «Bruk eksempel» button (~169); collapsed-row «Endre» button (~259); `Stepper` done-step buttons (~348); step-3 block `analyseRef` div (~286) with «Analyser» button (~294). `WizardBody` is remounted via `key` after hydration and reads fields from `loadFields()`; keep that.
- `frontend/components/ui/button.tsx` -- `Button` variants `primary`/`secondary`, already styles `disabled`.
- `frontend/lib/api/client.ts` -- `getJson`, `isRecord`, `fetchStatus`, `fetchExample` patterns (null on failure). Add `analyze` beside them; reuse `isRecord`.
- `frontend/lib/api/types.gen.ts` -- generated; `components["schemas"]` has `AnalyzeRequest {cv, annonse}`, `ResultResponse {outcome:"result", result: AnalysisResult}`, `MessageResponse {outcome: "empty_input"|"text_too_long"|"demo_requires_key"|"no_requirements"|"analysis_failed"}`, `AnalysisResult`. Never edit.
- `frontend/lib/messages.ts` -- single source of Norwegian text; already has `TEXT_TOO_LONG`, `NBSP`, `README_URL`.
- `frontend/components/home.test.tsx`, `input-wizard.test.tsx`, `lib/api/client.test.ts`, `lib/messages.test.ts` -- existing Vitest patterns: `vi.stubGlobal("fetch", ...)` dispatching on URL, `sessionStorage.clear()` per test; `vitest.setup.ts` unstubs/restores after each test.
- `backend/app/api/routes.py` -- `POST /api/analyze` always 200 with discriminated `outcome`; 422 only for wrong shape. Read-only.
- `frontend/AGENTS.md` -- Next 16 differs from training data; consult `node_modules/next/dist/docs/` before using Next APIs beyond plain client components.

## Tasks & Acceptance

**Execution:**
- `frontend/lib/messages.ts` -- add `ANALYSING`, `MessageOutcome` type (from generated `MessageResponse["outcome"]`), `OUTCOME_MESSAGES`, `BACK_TO_INPUT`, `formatScore` -- single text source (UX-DR18).
- `frontend/lib/api/client.ts` -- add `AnalyzeRequest`/`AnalysisResult`/`AnalyzeOutcome` types and `analyze(fields)` as specified -- AR15/AD-14.
- `frontend/components/result-view.tsx` -- minimal result view (score sentence in a polite live region, back button) -- placeholder that story 1.6 extends.
- `frontend/components/input-wizard.tsx` -- `analyzing` and `message` props, disabled controls, live region and message slot -- FR13/UX-DR6/UX-DR15/UX-DR17.
- `frontend/components/home.tsx` -- state machine, in-flight guard, hash handling, view switch -- AD-15.
- `frontend/lib/api/client.test.ts`, `lib/messages.test.ts`, `components/input-wizard.test.tsx`, `components/home.test.tsx` -- tests for every I/O matrix row with mocked `fetch` (assert request method/body/headers and that `signal` is an `AbortSignal`; a never-resolving fetch to observe the analyzing state; timeout simulated as a rejected `DOMException("…", "TimeoutError")`), the double-submit guard, the hash set/cleared, no `sessionStorage`/`localStorage` write containing the score, no `console.*` calls, and verbatim message strings without `!`.

**Acceptance Criteria:**
- Given both fields filled and «Analyser» pressed, when the request is pending, then the button reads «Analyserer …» and is disabled, «Endre», done stepper items and «Bruk eksempel» are disabled, the collapsed rows still show the text's first line and counter, and an `aria-live="polite"` region contains «Analyserer …».
- Given a pending analysis, when «Analyser» is clicked again, then `fetch` was called with `/api/analyze` exactly once.
- Given a `result` response, when it arrives, then the result view shows «Du er på X %.» from `match_score`, `location.hash` is `#oversikt`, and neither storage contains the result.
- Given a message outcome, when it arrives, then the message sits in the polite live region before the step-3 block, both collapsed rows keep their text and «Analyser» is enabled.
- Given the result view, when «← Endre CV eller annonse» is pressed and a second analysis returns a different score, then only the second score is shown.
- Given a stale `#oversikt` hash at page load, when `Home` mounts, then the hash is cleared and the input view shows the stored fields.
- Given the verification commands, when they run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 26 findings — high 0, medium 0, low 20, false 6, maybe-false 0
- findings:
  - `[low]` `[reject]` (verification-gap) Double-submit test clicks an already disabled button, so the `inFlight` ref guard is never exercised — users cannot reach it (React disables the button synchronously after the discrete click); reaching the ref needs a test-only seam into `Home`.
  - `[low]` `[patch]` (blind) Focus falls to `<body>` when the result view replaces the input — `ResultView` now focuses the score paragraph (`tabIndex={-1}`, focus-visible outline) on mount; Home test asserts `toHaveFocus()`. The reverse direction (back to input) is rejected: story 1.6 rebuilds the back link with step 1 open, and `openStep` already moves focus.
  - `[low]` `[patch]` (blind) Result live region mounts already filled, so the score may not be announced — same fix: focusing the score makes screen readers read it.
  - `[low]` `[reject]` (blind) Result view has no heading or context — deliberate placeholder; story 1.6 builds the overview with «Match-score mot …».
  - `[false]` `[reject]` (blind) `formatScore` shows decimals/NaN for non-integer scores — the backend computes an integer score in half-points (`(200·a2 + m2) // (2·m2)`), and JSON cannot carry NaN/Infinity.
  - `[low]` `[reject]` (blind) `isAnalysisResult` checks `counts`/`requirements` shallowly — the spec chose a shallow check against the backend's Pydantic contract; story 1.6 reads the nested fields and can extend it.
  - `[false]` `[reject]` (blind) No abort when `Home` unmounts mid-request — `Home` is the page root and only unmounts on navigation away; no in-app cancel exists.
  - `[low]` `[reject]` (blind) Browser Back leaves the app; `clearHash` clears any hash — `replaceState` is deliberate (Design Notes, routing in story 1.7); the app has no other anchors.
  - `[low]` `[reject]` (blind) Outcome message stays after the user edits a field — the message clears on the next «Analyser»; clearing on edit needs a new wizard callback.
  - `[low]` `[reject]` (blind) Double-submit test does not reach the ref guard — same as the verification-gap row.
  - `[low]` `[patch]` (blind) No assertion of the 90 000 ms value; no own `result-view` test; 201/204 untested — client test now spies on `AbortSignal.timeout` and asserts `90_000`; ResultView is covered through Home; non-200 handling is tested with 422/500.
  - `[false]` `[reject]` (blind) Shared mutable `FAILED` object — no caller mutates the returned object; `Home` only reads `outcome`.
  - `[low]` `[reject]` (blind) Storage test searches for the digits "59" — the stored fields are fixed test strings without those digits; robust enough for this test.
  - `[false]` `[reject]` (intent-alignment) Message placed in the input view, not as a separate outcome view — mockup 04 and EXPERIENCE show the message between the collapsed rows and «Analyser» with the fields kept; AC «etter meldingen er begge feltene fortsatt utfylt, og «Analyser» er aktiv igjen» needs the input view.
  - `[low]` `[reject]` (intent-alignment) Real reload in outcome state not exercised — covered by the browser check after this run; the result is only in React state by construction.
  - `[low]` `[patch]` (intent-alignment) 90 s value not asserted — same fix as the blind row.
  - `[low]` `[reject]` (intent-alignment) Native keyboard activation not exercised — jsdom limit; browser check and story 1.9 Playwright cover it.
  - `[low]` `[patch]` (intent-alignment) Screen-reader announcement only checked via `aria-live` — focus on the score added (blind row).
  - `[low]` `[reject]` (intent-alignment) Back button does not open step 1 — that is story 1.6's AC for the back link.
  - `[low]` `[reject]` (intent-alignment) No check that outcome strings exist only in `messages.ts` — verified by grep over `app/`, `components/`, `lib/` (non-test): only `lib/messages.ts` matches.
  - `[low]` `[patch]` (edge-case) An open step's textarea and «Neste» stay active during analysis — open Textarea is `readOnly` and «Neste» disabled while analyzing; new wizard test.
  - `[low]` `[reject]` (edge-case) Pending «Bruk eksempel» fetch may overwrite fields during analysis — local fetch takes milliseconds; a guard adds state.
  - `[low]` `[reject]` (edge-case) Stale message after edit — same as the blind row.
  - `[low]` `[patch]` (edge-case) Focus falls to `<body>` after view switch — same fix as the blind row.
  - `[false]` `[reject]` (edge-case) Non-integer or out-of-range `match_score` — same refutation as the blind row.
  - `[false]` `[reject]` (edge-case) `#oversikt` written after unmount — same refutation as the blind row.

## Design Notes

- **Message in the input view:** mockup 04 puts the message where the result would come, between the collapsed rows and «Analyser», so the user can press «Endre» or «Analyser» directly. Only a `result` leaves the input view.
- **Always-present live region:** screen readers announce changes only inside a region that already exists, so the wrapper is rendered empty and filled later.
- **`replaceState` for the hash:** sets `#oversikt` without a history entry or `hashchange`; real step routing comes with story 1.7.
- **Minimal result view and back button:** story 1.6 owns the overview layout, but without a way back a re-analysis cannot be tested; EXPERIENCE names «Endre CV eller annonse» as the only way back, so 1.5 adds it in its simplest form.

## Verification

**Commands:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass (backend unchanged).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api` -- expected: clean.

**Manual checks:**
- Demo backend (`ANTHROPIC_API_KEY=` `uv run fastapi dev` on 8000) + `npm run dev`; «Bruk eksempel» → «Analyser» → «Analyserer …» → result with `#oversikt`; own text → «Ekte analyse krever API-nøkkel – se README»; reload → input with fields. No console errors. Stop both servers.

## Auto Run Result

Status: done

**Summary:** «Analyser» now runs an analysis. `analyze()` in the API client posts `{cv, annonse}` with the generated types and `AbortSignal.timeout(90_000)`; every failure (non-200, rejection, timeout, non-JSON, unknown outcome, malformed result) becomes `analysis_failed`. `Home` owns the state machine `input → analyzing → message | result` with an in-flight guard. While analysing, «Analyser» reads «Analyserer …» (also in a polite live region) and every «Endre», done stepper item, «Bruk eksempel», an open textarea (read-only) and its «Neste» are disabled. A message outcome shows its calm sentence between hairlines before the step-3 block, with the fields kept and «Analyser» enabled again. A result replaces the input grid with a minimal result view («Du er på X %.», focused on mount, plus «← Endre CV eller annonse»), sets `#oversikt` via `replaceState`, and lives only in React state; a stale hash is cleared on mount.

**Files:**
- `frontend/lib/messages.ts` (+ test) -- «Analyserer …», outcome messages, back-link text, `formatScore`.
- `frontend/lib/api/client.ts` (+ test) -- `analyze()` and its types.
- `frontend/components/result-view.tsx` -- new minimal result view (story 1.6 extends it).
- `frontend/components/input-wizard.tsx` (+ test) -- `analyzing`/`message` props, disabled controls, live region, message slot.
- `frontend/components/home.tsx` (+ test) -- state machine, in-flight guard, hash handling, view switch.

**Review findings:** 26 findings (high 0, medium 0, low 20, false 6). Patches applied (all low): focus on the score when the result appears (also helps the announcement), read-only open field and disabled «Neste» during analysis, and an assertion of the 90 000 ms timeout. Nothing deferred. Rejected, with reasons in the Review Triage Log: the untested `inFlight` ref (unreachable for users), no heading in the placeholder result view (story 1.6), shallow result validation, `replaceState` hash and Back button (story 1.7), message not clearing on edit, pending example fetch race, jsdom limits on reload/keyboard/screen-reader checks (browser check, story 1.9), back link not opening step 1 (story 1.6); false: non-integer score, unmount abort, mutable `FAILED`, message placement.

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 0, low 7 rows (3 fixes).

**Verification:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- clean; 126 Vitest tests in 8 files. One run during the patch round showed 1 failing test while the implementation agent was still writing files; three reruns afterwards passed 126/126.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 284 passed.
- `uv run python scripts/export_openapi.py && npm run gen:api` -- `lib/api/openapi.json` and `lib/api/types.gen.ts` unchanged. (`git diff --exit-code lib/api` as written also flags the hand-written `client.ts`/`client.test.ts` changes, which this story is meant to make.)
- Matrix audit: every I/O matrix row has a passing test in `lib/api/client.test.ts`, `components/home.test.tsx` or `components/input-wizard.test.tsx`.
- Implementation agent smoke test: demo backend + `next dev`; through the proxy the example gave `outcome: result` (score 63), own text gave `demo_requires_key`. Browser walk-through follows as a separate check.

**Residual risks:**
- The `inFlight` ref guard in `Home` is not exercised by a test (the disabled button blocks first).
- The result view's live region mounts filled; the focus move is what makes the score readable for screen readers.
- An outcome message stays visible after a field is edited until the next «Analyser».
- The verification command `git diff --exit-code lib/api` needs narrowing to the generated files for future stories.
