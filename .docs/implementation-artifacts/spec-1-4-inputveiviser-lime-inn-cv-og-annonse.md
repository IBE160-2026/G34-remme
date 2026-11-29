---
title: 'Story 1.4: Inputveiviser: lime inn CV og annonse'
type: 'feature'
created: '2026-11-29'
baseline_revision: 'cc19764fd1b1f462b4cfe7baae2c88fb36fde068'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/EXPERIENCE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The frontend only shows the app name and the demo banner. There is no way to paste a CV and an ad, no character counter or limit feedback, no tab-persistent fields, and no «Bruk eksempel» in demo mode — so story 1.5 has nothing to send to `/api/analyze`.

**Approach:** Build the two-column input page from DESIGN/EXPERIENCE: a static presentation column with the four principles and a three-step wizard (CV – Annonse – Analyser) with collapsing done steps, counters, limit errors, the privacy notice and a gated «Analyser» button. `/api/status` is fetched once per page load and drives both the banner and the limit; fields persist via `lib/storage.ts`; demo mode adds «Bruk eksempel» and «Eksempeldata» badges. «Analyser» gets an `onAnalyze` hook that story 1.5 wires; in this story it does nothing.

## Boundaries & Constraints

**Always:**
- All Norwegian text lives in `frontend/lib/messages.ts`, verbatim from the story/mockup, no exclamation marks or emoji: principles («Ett steg om gangen.» etc. with the mockup's two-line descriptions), headline «Se hvor godt CV-en din treffer akkurat denne annonsen.» and its lede, step labels «CV»/«Annonse»/«Analyser», field labels «Lim inn CV her:»/«Lim inn annonse her:», «Neste: Annonse», «Neste: Analyser», «Endre», «Bare en CV og en annonse per analyse», «CV-en din sendes til Claude for analyse. Appen lagrer den ikke.», «Analyser», «Teksten er for lang», «Bruk eksempel», «Eksempeldata», footer «Laget av gruppe G34, IBE160 · Ingen innlogging. CV og annonse lagres ikke.»
- Counting: `Array.from(s).length` on the raw value (no normalization). Counter text `"<n> / <max> tegn"` with thousands grouped by U+00A0 (deterministic, not `Intl`), e.g. `357 / 15 000 tegn`. Too long = count `> max_chars`. Blank = `s.trim() === ""`. `MAX_CHARS` is never hard-coded in frontend code (tests may use 15000 as fixture data).
- `<textarea>` has no `maxLength`. Over the limit: field border and counter in `status-missing` (tegl), «Teksten er for lang» rendered under the field with an `id` referenced by the textarea's `aria-describedby`, and `aria-invalid="true"`.
- Wizard state: `open` step (1|2|3) and `reached` step (furthest reached). Steps `< reached` that are not open render collapsed: a row between hairline rules with check icon, label, first non-empty line of the text (truncated with CSS), counter and an «Endre» button. Steps `> reached` render as non-interactive upcoming headers. Stepper (ordered list, left-aligned, circle + label + hairline): done steps are buttons that open the step, the open step has `aria-current="step"`, upcoming steps are plain text (not focusable). Opening a step by user action moves focus to its textarea.
- «Neste: Annonse» enabled iff CV is not blank; «Neste: Analyser» enabled iff the ad is not blank (over-limit text may move on). The step-3 block (help text, privacy notice, «Analyser») is always rendered at the bottom of the wizard in that DOM order, as in the mockup.
- «Analyser» is a primary button, enabled iff `max_chars` is known AND neither field is blank AND neither is over the limit; otherwise `disabled` with `bg-disabled text-on-disabled`.
- `/api/status` is fetched once on mount (`cache: "no-store"`) by a single client component that renders the banner (when `demo`) and passes `demo`/`max_chars` down. Fetch failure or non-200 → no banner, `max_chars` stays unknown (counter shows `<n> tegn`), no throw. The existing `DemoStatus` tests are kept (moved to the new component).
- Storage: only `frontend/lib/storage.ts` touches `sessionStorage`, key `cvjobb:fields`, value `{"v":1,"cv":string,"annonse":string}`. `loadFields()` returns empty fields for missing key, invalid JSON, `v !== 1`, non-string fields, or a throwing `sessionStorage`; `saveFields()` swallows storage errors. Fields are loaded after mount (no hydration mismatch) and saved on every change. On load, open the first step whose field is blank (`reached` = that step); if both are non-blank, collapse 1 and 2 and open 3.
- Demo (`demo: true`): «Bruk eksempel» is a secondary button at the top of the wizard (before the stepper). Click → `GET /api/example`; on 200 fill both fields, save, `reached = open = 3`; on failure do nothing visible. The example text is also fetched once on mount in demo mode so badges survive a reload. A badge «Eksempeldata» shows on each field and its collapsed row while its text equals the example text after `\r\n`→`\n` on both sides. Outside demo: no button, no badges, no `/api/example` request.
- API calls go through `frontend/lib/api/client.ts` using the generated `components["schemas"]` types (`StatusResponse`, `ExampleResponse`).
- UI follows AD-12: shadcn-style source components in `frontend/components/ui/` (button with primary/secondary variants, textarea) using `cn()` from `frontend/lib/utils.ts`, styled only with DESIGN tokens; no shadows, gradients or cards. Textarea focus shows a 1.5 px ink frame. Tab order = DOM order: banner link, «Bruk eksempel», stepper, field, buttons.

**Never:**
- No `/api/analyze` call, state machine, «Analyserer …», result view or outcome messages (story 1.5). No network request while typing; no text written to `localStorage`, cookies or the console. No backend changes. No shadcn CLI `init` that rewrites `globals.css`. Never modify `sprint-status.yaml`. No reading/printing `.env`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Counter bounds | 14 999 / 15 000 / 15 001 chars; 15 000 emoji | within / within / too long / within | No error expected |
| Blank CV | `"   \n"` in step 1 | «Neste: Annonse» disabled | No error expected |
| Over limit | CV 15 001 chars | tegl border + counter, «Teksten er for lang» via `aria-describedby`, «Analyser» disabled, text not cut | No error expected |
| Status unknown | `/api/status` rejects / 500 | no banner, counter without max, «Analyser» disabled | Swallowed |
| Reload | valid stored `{v:1,...}` both filled | fields restored, steps 1–2 collapsed, step 3 open | No error expected |
| Bad storage | invalid JSON, `v: 2`, `cv: 5`, throwing storage | fields start empty | Swallowed |
| Demo example | demo, click «Bruk eksempel» | fields filled, step 3 open, two badges; editing one char removes that badge | Fetch failure: nothing changes |
| Not demo | `demo: false` | no «Bruk eksempel», no badges, no `/api/example` call | No error expected |

</intent-contract>

## Code Map

- `frontend/app/page.tsx` -- server component rendering `<DemoStatus />` + h1. Replace with the new client page component.
- `frontend/components/demo-status.tsx` (+ `.test.tsx`) -- current status fetch + banner. Fold into the new page component; port its four tests (demo true → banner + README link and `fetch("/api/status", { cache: "no-store" })`; false / reject / 500 → no banner).
- `frontend/components/demo-banner.tsx` -- reuse as is (`role="status"`, README link).
- `frontend/lib/messages.ts` -- existing `README_URL`, `APP_NAME`, banner texts; extend with all new strings.
- `frontend/lib/api/types.gen.ts` -- `components["schemas"]["StatusResponse"]` `{demo, max_chars}`, `["ExampleResponse"]` `{cv, annonse}`. Generated; never edit.
- `frontend/app/globals.css` -- tokens: colors `paper, field, ink, on-ink, ink-muted, rule, rule-soft, field-border, status-missing, disabled, on-disabled, demo-band`; text `display/headline/lede/title/body/label/meta`; spacing 1–8, `page-margin`, `column-gap`; `rounded`, `rounded-sm`. Do not change token values.
- `frontend/vitest.config.ts`, `vitest.setup.ts` -- jsdom, globals, `cleanup` + `unstubAllGlobals` + `restoreAllMocks` after each test. Clear `sessionStorage` per test in the new tests.
- `frontend/eslint.config.mjs` -- next core-web-vitals + typescript + prettier; React hooks rules apply (prefer lazy/after-mount patterns that pass lint).
- `backend/app/api/routes.py` -- `/api/status`, `/api/example` (404 outside demo). Read-only.
- `frontend/AGENTS.md` -- Next 16 differs from training data; consult `node_modules/next/dist/docs/` before using Next APIs beyond plain client components.

## Tasks & Acceptance

**Execution:**
- `frontend/package.json`, `package-lock.json` -- `npm install clsx@2.1.1 tailwind-merge@3.7.1 class-variance-authority@0.7.1` (exact pins) -- shadcn component baseline (AD-12).
- `frontend/components.json`, `frontend/lib/utils.ts` -- shadcn config (style new-york, rsc true, tsx, css `app/globals.css`, aliases `@/components`, `@/lib/utils`, `@/components/ui`) and `cn()` -- AD-12.
- `frontend/components/ui/button.tsx`, `textarea.tsx` -- shadcn-pattern components with cva variants `primary` (ink, 48 px, label text), `secondary` (1.5 px ink border), disabled styling; textarea with field bg, field-border, focus ink 1.5 px frame -- DESIGN components.
- `frontend/lib/messages.ts` -- all strings above plus `formatCharCount(n, max | null)` -- single source of Norwegian text.
- `frontend/lib/text.ts` -- `countChars`, `isBlank`, `isTooLong(s, max)`, `normalizeNewlines` -- AD-13 mirror.
- `frontend/lib/storage.ts` -- `Fields`, `STORAGE_KEY`, `loadFields`, `saveFields` -- AR9/FR2.
- `frontend/lib/api/client.ts` -- `fetchStatus(): Promise<StatusResponse | null>`, `fetchExample(): Promise<ExampleResponse | null>` (null on non-200/reject/bad shape).
- `frontend/components/intro.tsx` -- left column: headline, lede, four principles.
- `frontend/components/input-wizard.tsx` -- stepper, steps, collapsed rows, counters, badges, step-3 block, «Bruk eksempel»; props `demo`, `maxChars: number | null`, `onAnalyze?`.
- `frontend/components/home.tsx` -- client component: one status fetch, banner, header (app name), two-column layout (`grid` ~400 px / ~680 px, `gap-column-gap`, `px-page-margin`), footer.
- `frontend/app/page.tsx` -- render `<Home />`; delete `components/demo-status.tsx` and its test after porting.
- `frontend/lib/text.test.ts`, `lib/storage.test.ts`, `lib/messages.test.ts`, `components/home.test.tsx`, `components/input-wizard.test.tsx` -- cover every I/O matrix row and the ACs below with mocked `fetch`; assert no `localStorage.setItem`, no `console.*` call containing the typed text, and no extra `fetch` calls while typing.

**Acceptance Criteria:**
- Given the input page with empty fields, when it renders, then the left column shows the headline and four principles, the right column shows the stepper CV – Annonse – Analyser, step 1 is open with «Lim inn CV her:», «Neste: Annonse» and «Analyser» are disabled, and the help text and footer text are shown.
- Given CV text, when «Neste: Annonse» is pressed, then step 1 collapses to check, label, first line, counter and «Endre», step 2 opens with the field «Lim inn annonse her:», and «Endre» or the done stepper item reopens step 1 with its text intact while upcoming steps are not buttons.
- Given both fields filled and `max_chars` known, when step 3 shows, then the privacy notice precedes the enabled «Analyser» in DOM order; with `max_chars` not yet loaded «Analyser» is disabled.
- Given keyboard-only use in demo mode, when tabbing from the top, then focus moves banner link → «Bruk eksempel» → stepper buttons → field → buttons.
- Given the verification commands, when they run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 41 findings — high 0, medium 0, low 23, false 18, maybe-false 0
- findings:
  - `[low]` `[patch]` (verification-gap) No test for an over-limit annonse disabling «Analyser» — added "character limit, annonse" test (aria-invalid, «Teksten er for lang», «Analyser» disabled); passes.
  - `[low]` `[patch]` (verification-gap) Bad-shape 200 bodies in `fetchStatus`/`fetchExample` untested — added `lib/api/client.test.ts` (wrong types, missing keys, null/array/non-JSON, 500, reject); passes.
  - `[low]` `[patch]` (verification-gap) Counter text never checked for emoji — limit table now asserts `formatCharCount(count, MAX)` per row; passes.
  - `[low]` `[reject]` (verification-gap other) Hydration-time restore not observable in jsdom — tooling limit; covered by the manual browser check.
  - `[false]` `[reject]` (blind) «Bruk eksempel» has no pending/double-click/unmount guard — both responses are identical so a double click is idempotent; setState after unmount is a no-op in React 19; "do nothing visible on failure" is specified.
  - `[low]` `[reject]` (blind) «Bruk eksempel» overwrites the user's own text without confirmation — the story AC says it fills both fields; a confirmation is new behavior.
  - `[false]` `[reject]` (blind) Example fetched twice in demo mode — deliberate (Design Notes: mount fetch keeps badges after reload; AC requires the fetch on click).
  - `[low]` `[patch]` (blind) `applyExample` skips `focusPending`, focus does not move to step 3 — now calls `openStep(3)`; test asserts focus on the step-3 block.
  - `[low]` `[patch]` (blind) Step-3 focus target has `outline-none` and no visible focus — added the file's focus-visible ink outline.
  - `[false]` `[reject]` (blind) Collapsed over-limit row signals only by color — the counter text itself («15 001 / 15 000 tegn») states the overflow; not color-only.
  - `[low]` `[reject]` (blind) Failed `/api/status` leaves «Analyser» disabled with no retry — specified behavior for an unreachable backend; retry/notice is new behavior.
  - `[low]` `[reject]` (blind) Help texts not linked via `aria-describedby` — disabled buttons are not in the tab order, so the link would not reach the user that way; the texts sit adjacent in reading order.
  - `[false]` `[reject]` (blind) Fixed two-column widths, no small-screen layout — EXPERIENCE: desktop only, mobile not supported in v1.
  - `[false]` `[reject]` (blind) Privacy texts contradict sessionStorage — texts are verbatim from the story/PRD and refer to server storage; architecture accepts tab storage (AD-7).
  - `[low]` `[reject]` (blind) JS `trim()` vs Python `strip()` whitespace sets differ — exotic characters only; the backend is the authority (AD-13) and still returns `empty_input`.
  - `[false]` `[reject]` (blind) `max_chars` not range-checked — the value is the backend constant `MAX_CHARS = 15000`; no path produces 0/negative.
  - `[low]` `[reject]` (blind) Empty first frame before restore on reload — a one-frame flash; avoiding it needs a client-only render restructure.
  - `[low]` `[patch]` (blind) Loose regex/hard-coded counter assertions — now `formatCharCount(...)` with an exact normalizer, so the NBSP is checked.
  - `[false]` `[reject]` (blind) Diff omits spec and lockfile — excluded on purpose (spec is the claims file; lockfile is generated).
  - `[low]` `[reject]` (intent-alignment) Tests run on stubs, not the real page — the manual browser check and story 1.9 Playwright cover the integrated page.
  - `[low]` `[reject]` (intent-alignment) Visual ACs checked via class names — rendering checks belong to the browser check and story 1.9 axe tests.
  - `[low]` `[reject]` (intent-alignment) Tab order approximated by DOM order — no positive tabindex is used, so DOM order is tab order; no user-event package.
  - `[false]` `[reject]` (intent-alignment) Counter uses NBSP instead of a space — DESIGN typography requires hard spaces; renders identically.
  - `[false]` `[reject]` (intent-alignment) Step-3 block always rendered — matches mockup 01 and EXPERIENCE «Tom start»; notice precedes «Analyser» as the AC requires.
  - `[false]` `[reject]` (intent-alignment) Reload collapses filled steps — the fields are filled from storage as the AC says; opening rule is in Design Notes.
  - `[false]` `[reject]` (intent-alignment) Example fetched on mount and click — same as the blind row.
  - `[low]` `[reject]` (intent-alignment) `reached` never decreases after clearing a field; collapsed row may show an empty line — cosmetic, «Analyser» stays correctly disabled; fixing adds state logic.
  - `[false]` `[reject]` (intent-alignment) Additions beyond the AC (header, helper texts, deps) — taken from mockups/DESIGN and AD-12, as the spec requires.
  - `[low]` `[reject]` (edge-case) Text typed during the example fetch is overwritten — local fetch takes milliseconds; a guard adds state.
  - `[false]` `[reject]` (edge-case) Repeated clicks race — identical responses, final state is the same.
  - `[false]` `[reject]` (edge-case) `saveFields` after unmount during hydration remount — the remount happens right after hydration, before any click can start a fetch.
  - `[low]` `[reject]` (edge-case) No feedback when the example fetch fails — specified as "do nothing visible".
  - `[low]` `[reject]` (edge-case) `reached` never decreases — same as the intent-alignment row.
  - `[low]` `[patch]` (edge-case) `applyExample` skips focus move — same root cause and fix as the blind row.
  - `[low]` `[reject]` (edge-case) `isBlank` misses Python-only whitespace (\x1c–\x1f, \x85) — same as the blind trim row.
  - `[low]` `[reject]` (edge-case) `isBlank` strips U+FEFF unlike Python — same as the blind trim row.
  - `[false]` `[reject]` (edge-case) `max_chars` 0/negative — same as the blind row.
  - `[low]` `[reject]` (edge-case) No status retry — same as the blind row.
  - `[false]` `[reject]` (edge-case) Narrow viewport overflow — desktop only per EXPERIENCE.
  - `[false]` `[reject]` (edge-case) Lone `\r` breaks `firstLine` — textarea `value` normalizes line breaks to LF.
  - `[false]` `[reject]` (edge-case) Enabled «Analyser» does nothing — by design until story 1.5 (`onAnalyze` hook).

## Design Notes

- **Status fetched once:** banner and limit need the same response; one owner avoids two requests and two loading states. `DemoStatus` is folded into `Home` with its tests.
- **Step 3 always visible:** the mockup and EXPERIENCE («Tom start: … «Neste: Annonse» og «Analyser» er deaktivert») show the step-3 block from the start; the stepper's active marker still moves to 3 after «Neste: Analyser».
- **Reload opening rule:** not specified by the story; opening the first blank step (or step 3) keeps the "one thing at a time" principle and never hides a filled field.
- **Badge after reload:** a mount-time `/api/example` fetch in demo mode is not "while typing" (NFR8) and keeps the badge rule true after reload.

## Verification

**Commands:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass (backend unchanged).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api` -- expected: clean.

**Manual checks:**
- Demo backend (`ANTHROPIC_API_KEY=` `uv run fastapi dev` on 8000) + `npm run dev`; open `http://127.0.0.1:3000`, walk steps 1–3, press «Bruk eksempel», reload; no console errors. Stop both servers.

## Auto Run Result

Status: done

**Summary:** The input page is built. On the left, a presentation column has the headline and the four principles. On the right, a three-step wizard (CV – Annonse – Analyser) has:
- a stepper and done steps that collapse to a row;
- code-point counters («357 / 15 000 tegn» with no-break spaces);
- the over-limit error linked through `aria-describedby`;
- the privacy notice before «Analyser».

«Analyser» is enabled only when both fields are filled, neither is over the limit and `max_chars` is known.

`/api/status` is fetched once by `Home`, which drives both the banner and the limit (`DemoStatus` is folded into it). The fields persist in `sessionStorage` through `lib/storage.ts`. Demo mode adds «Bruk eksempel» and «Eksempeldata» badges. «Analyser» exposes `onAnalyze` for story 1.5.

**Files:**
- `frontend/package.json`, `package-lock.json`, `components.json`, `lib/utils.ts` -- shadcn baseline (clsx, tailwind-merge, cva; `cn()` taught the DESIGN text sizes).
- `frontend/components/ui/button.tsx`, `textarea.tsx` -- primary/secondary buttons and a textarea themed from the tokens.
- `frontend/lib/messages.ts` -- all new Norwegian text and `formatCharCount`.
- `frontend/lib/text.ts`, `storage.ts`, `api/client.ts` -- AD-13 mirror, tab storage, and the status/example client.
- `frontend/components/intro.tsx`, `input-wizard.tsx`, `home.tsx`, `app/page.tsx` -- the page.
- `frontend/components/demo-status.tsx` (+ test) -- removed; its tests were ported to `home.test.tsx`.
- `frontend/lib/*.test.ts`, `lib/api/client.test.ts`, `components/home.test.tsx`, `components/input-wizard.test.tsx` -- 79 Vitest tests.

**Review findings:** 41 findings (high 0, medium 0, low 23, false 18). There were 6 patch entries, all low:
- an over-limit annonse test;
- client bad-shape tests;
- the emoji counter text;
- focus after «Bruk eksempel»;
- a visible focus on the step-3 block;
- exact counter assertions.

Nothing was deferred. Every rejection and its reason is in the Review Triage Log. The main ones:
- JS/Python whitespace differences (the backend is the authority);
- no retry for `/api/status`;
- `reached` never decreases after a field is cleared (cosmetic);
- the example overwrites own text (specified by the AC);
- desktop-only layout (EXPERIENCE).

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 0, low 6.

**Verification:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- all clean (8 files, 79 tests).
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 284 passed.
- `uv run python scripts/export_openapi.py && npm run gen:api && git diff --exit-code lib/api` -- clean.
- Matrix audit: every I/O matrix row has a passing test in `lib/text.test.ts`, `lib/storage.test.ts`, `components/home.test.tsx` or `components/input-wizard.test.tsx`.
- Manual (implementation agent): demo backend + `next dev`; `/api/status` gave `demo: true`, `/api/example` returned the example, and the server-rendered page contains the headline, label and footer. The browser walk-through follows as a separate check after this run.

**Residual risks:**
- Restoring after hydration runs through a remount that jsdom cannot observe. It needs the browser check.
- The stepper's «Analyser» item and the real «Analyser» button share a name once step 3 is reached (for story 1.9 accessibility).
- After a field is cleared, its step stays "reached", so a collapsed row can show an empty line.
