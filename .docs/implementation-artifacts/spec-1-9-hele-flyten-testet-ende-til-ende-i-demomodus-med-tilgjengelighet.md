---
title: 'Story 1.9: Hele flyten testet ende til ende i demomodus med tilgjengelighet'
type: 'feature'
created: '2026-11-29'
baseline_revision: 'c9953c81ef7a240e9f2220909ef2bda3fdd19636'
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

**Problem:** Stories 1.1–1.8 deliver the whole demo flow, but nothing tests it in a real browser: there is no Playwright suite, no axe check against WCAG 2.2 AA, and the stepper item «Analyser» and the «Analyser» button share one accessible name (open since 1.4/1.6). A sensor without a key cannot trust that what the demo shows works for everyone.

**Approach:** Add a Playwright + `@axe-core/playwright` suite in `frontend/e2e/` that starts the backend (`fastapi run`, `ANTHROPIC_API_KEY=""`) and the frontend production build (`next build` only when stale, then `next start`) itself, on one Chromium worker, and covers every story AC. Fix the duplicate accessible name, fix any axe violation the suite finds in the components, and add a module-wide tone test for `lib/messages.ts`.

## Boundaries & Constraints

**Always:**
- **Runner setup** (`frontend/playwright.config.ts`): `testDir: "./e2e"`, `workers: 1`, `fullyParallel: false`, one project `chromium` (Desktop Chrome, viewport at least 1440×900 so the 1280+ layout is used), `use.baseURL: "http://127.0.0.1:3000"`, `retries: 0`, `trace: "retain-on-failure"`, `reporter: "list"`. Two `webServer` entries, both `reuseExistingServer: false` (a server already on the port, perhaps with a real key, must never be reused; Playwright then fails with "port already used"):
  - backend: `uv run --frozen fastapi run --host 127.0.0.1 --port 8000` with `cwd` `../backend`, `env: { ANTHROPIC_API_KEY: "" }` (pydantic-settings lets the environment win over `.env`), `url: "http://127.0.0.1:8000/api/status"`. No `--reload`.
  - frontend: `node e2e/serve.mjs`, `url: "http://127.0.0.1:3000"`, `timeout` ≥ 300 000 ms (first build).
- **`frontend/e2e/serve.mjs`** (plain Node ESM, no new dependency): runs `next build` (via `process.execPath` + `node_modules/next/dist/bin/next`, no shell, no `npx`) only when the build is missing or stale, then runs `next start -H 127.0.0.1 -p 3000` in the foreground with inherited stdio and passes SIGINT/SIGTERM on, exiting with the child's code. Stale = `.next/BUILD_ID` missing, OR any build input newer than it (`app/`, `components/`, `lib/`, `public/` if present, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`, `package.json`, `package-lock.json`; files matching `*.test.ts(x)` ignored), OR the stamp file `.next/e2e-stamp.json` does not record the current `process.env.BACKEND_URL ?? ""` (rewrites are fixed at build time). After a build it writes the stamp. A build left by `npm run build` with the same `BACKEND_URL` (unset) is therefore reused. It logs one line saying whether it built or reused.
- **No foreign hosts:** a shared fixture (`frontend/e2e/fixtures.ts`, extending Playwright's `test`) routes every request whose origin is not `http://127.0.0.1:3000`, aborts it and records it; after each test it asserts the record is empty. All specs import `test`/`expect` from it.
- **axe:** `new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"])`, asserting `violations` equals `[]` (print rule ids and targets on failure). Never `disableRules`, `exclude` or rule-level overrides; a violation is fixed in the component or `globals.css` instead.
- **Real backend for the demo path.** Route mocking (`page.route("**/api/analyze", …)`) only for: holding the request open to observe «Analyserer …», HTTP 500, network failure (`route.abort()`), `no_requirements` (FR-12), and the Good-match path (`show_good_match: true` result, shape copied from the real example response with the flag flipped).
- **Accessible-name fix:** each stepper item (active `span`, reachable `button`, upcoming `span`) gets a visually hidden prefix so the names read «Steg 1: CV», «Steg 2: Annonse», «Steg 3: Analyser» (visible label stays inside the name, WCAG 2.5.3). The prefix comes from a new formatter in `lib/messages.ts` (`formatStepPrefix(n)` → `Steg ${n}: `) rendered in an `sr-only` span. The «Analyser» button is then the only control named exactly «Analyser». Update the Vitest tests that query stepper items by name.
- **Tone test:** a Vitest test in `lib/messages.test.ts` walks every export of `@/lib/messages` (strings; arrays and records recursively; each exported function called with sample arguments) and asserts no `!` and no `\p{Extended_Pictographic}`; it also scans the raw source of `lib/messages.ts` for `\p{Extended_Pictographic}`.
- All user text stays in `lib/messages.ts`; specs import the texts from it rather than retyping them, except where an AC quotes a literal that the spec checks byte for byte (then assert both).
- Files keep LF line endings; Prettier, ESLint and `tsc --noEmit` cover `e2e/` and `playwright.config.ts`.
- `@playwright/test` and `@axe-core/playwright` as exact-pinned devDependencies; the pinned Playwright version must use a Chromium build that is installed or installable with `npx playwright install chromium`. `package.json` gets `"e2e": "playwright test"`.
- README «Tester og kodestil» gets the e2e commands: one-time `npx playwright install chromium`, then `npx playwright test` from `frontend/`; ports 3000 and 8000 must be free; the suite builds the frontend when needed and needs no key and no network.

**Never:** No backend, API, OpenAPI or generated-type changes. No change to `next.config.ts`. No `next dev`/`fastapi dev` in the suite. No other browsers, no parallel workers. No real Claude calls, no reading or printing `.env`. No new UI text beyond `formatStepPrefix`. No change to the history behaviour of «Endre CV eller annonse»/«Analyser ny annonse» (see Design Notes). No axe rule exclusions. Never modify `sprint-status.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Demo happy path | «Bruk eksempel» → «Analyser» (request held, then released) | banner «Demomodus – ingen API-nøkkel funnet»; both field rows show «Eksempeldata»; button reads «Analyserer …» and is disabled while held; overview «Du er på 63 %.» with «Eksempeldata» above | No error expected |
| Walkthrough | from overview: «Neste» ×3 | «Dette er bra», «Dette kan bli tydeligere», «Dette mangler» in turn; quotes visible in steps 2–3; hints in 3–4; one item «Fant ikke belegg i CV-en for dette kravet»; «Ferdig med gjennomgangen.» | No error expected |
| Back to input | «Endre CV eller annonse» from step 4 | input view, CV and ad equal the example text | No error expected |
| Browser Back after exit | after «Endre CV eller annonse», `page.goBack()` | still the input view with both fields filled, no result shown | No error expected |
| Demo needs key | example + one char changed in ad → «Analyser» | «Ekte analyse krever API-nøkkel – se README», no score heading, fields filled, «Analyser» enabled | No error expected |
| 15 000 chars | CV field filled with 15 000 «a» | counter «15 000 / 15 000 tegn», no «Teksten er for lang» | No error expected |
| 15 001 chars | 15 001 «a» | «Teksten er for lang» linked via `aria-describedby`, «Analyser» disabled | No error expected |
| Emoji | text «😀😀» | counter «2 / 15 000 tegn» | No error expected |
| HTTP 500 | `/api/analyze` mocked 500 | «Klarte ikke å analysere, prøv igjen», fields filled, «Analyser» enabled | No error expected |
| Network failure | `route.abort()` | same message and state as 500 | No error expected |
| No requirements | mocked `{outcome:"no_requirements"}` | «Ingen krav funnet, har du husket annonsen?» | No error expected |
| Reload on result | result shown → `page.reload()` | input view, fields from sessionStorage, no hash | No error expected |
| Good match | mocked result with `show_good_match: true` → «Ja» → «Analyser ny annonse» | input step 2, empty focused ad field, «CV-en er beholdt» | No error expected |
| Keyboard only | Tab/Enter/Space from page load to closing | flow completes; focus on the step `h1` after each «Neste»/«Forrige»; active TOC entry and active stepper item have `aria-current="step"` | No error expected |
| axe | input, «Analyserer …», overview, steps 2–4, `#alt`, FR-12/14/17 messages, Good-match block | `violations: []` each | Fix the component |

</intent-contract>

## Code Map

- `frontend/components/input-wizard.tsx` -- `Stepper` (~line 360): renders `STEP_LABELS[step]` inside `span[aria-current]` / `button` / `span`; add the `sr-only` prefix span inside `content`. Main button: `{analyzing ? ANALYSING : ANALYSE}`, disabled while analyzing; live region `div[aria-live=polite]` holds the sr-only «Analyserer …» and the message `<p>`. Field rows: textarea `aria-describedby` → error + counter ids; collapsed rows show `ExampleBadge` and «Endre».
- `frontend/components/home.tsx` -- state machine, `clearHash()` (`replaceState`), `runAnalysis` sets `#oversikt` by `replaceState`; `backToInput`, `startNewAd`; mount effect clears any hash.
- `frontend/components/result-view.tsx` -- `ResultView` hash router (`hashchange` → focus `headingRef`); `Overview` score `h1` in `div[aria-live=polite]`, `ScoreStrip` `aria-hidden` + `data-testid="score-strip"`, points line `formatPointsLine`; `Toc` links with `aria-current="step"`, «Vis alt på én side», «← Endre CV eller annonse» button; demo margin line `p[aria-hidden]`.
- `frontend/components/result/steps.tsx` -- `StepSection` (`h1` with `tabIndex=-1` in single view), `RequirementItem` (status sign + `STATUS_WORDS`, quote under `QUOTE_LABEL`, hint/`DOWNGRADED_HINT`), `Closing` («Endre CV eller annonse» button), `StepView` Forrige/Neste links.
- `frontend/components/result/good-match.tsx`, `components/result/shared.tsx` (`StatusSign` svg `data-status`, `StepProgress`), `components/demo-banner.tsx` (`role=status`), `components/example-badge.tsx`.
- `frontend/lib/messages.ts` -- all texts (`DEMO_BANNER_TEXT`, `EXAMPLE_BADGE`, `ANALYSE`, `ANALYSING`, `DEMO_REQUIRES_KEY`, `ANALYSIS_FAILED`, `NO_REQUIREMENTS`, `TEXT_TOO_LONG`, `BACK_TO_INPUT`, `EDIT_CV_OR_AD`, `NEXT_GOOD/PARTIAL/MISSING`, `PREV_*`, `STEP_HEADINGS`, `DOWNGRADED_HINT`, `CLOSING_HEADING`, `formatScore`, `formatCharCount`, `formatPointsLine`, `STEP_*`); add `formatStepPrefix` near `STEPPER_LABEL`.
- `frontend/lib/messages.test.ts` -- per-section `!`/emoji tests exist; add the module-wide walk.
- `frontend/components/input-wizard.test.tsx` (lines ~153, 181, 273, 304, 373), `components/home.test.tsx` (lines ~140, 179) -- query stepper items by `STEP_ANALYSER` etc.; adjust to the new names.
- `frontend/vitest.config.ts` -- already excludes `e2e/**`. `frontend/eslint.config.mjs`, `tsconfig.json` (includes `**/*.ts`, so e2e is type-checked), `.prettierrc.json`. Root `.gitignore` already ignores `test-results/`, `playwright-report/`, `.next/`.
- `frontend/next.config.ts` -- rewrites `/api/*` to `BACKEND_URL ?? "http://localhost:8000"` (read-only; fixed at build time, hence the stamp).
- `backend/app/config.py` -- `Settings` reads env then root `.env`; `demo` = key blank. `fastapi run` finds `app/main.py` (`app = create_app()`), as in `backend/Dockerfile`. Read-only.
- Example result (real backend, demo): `match_score 63`, `potential_score 75`, `show_good_match false`, `points 7.5 / 12`, met 3 (must 3), partial 2, missing 3 with 1 downgraded («Erfaring med smidig utvikling, gjerne Scrum»). Example CV 897 chars, ad 690 chars.
- Cached browsers: `%LOCALAPPDATA%\ms-playwright\chromium-1255`, `chromium_headless_shell-1255`.

## Tasks & Acceptance

**Execution:**
- `frontend/package.json`, `package-lock.json` -- add exact-pinned `@playwright/test` and `@axe-core/playwright` (choose the Playwright version whose Chromium matches the cache, else install it), script `e2e`.
- `frontend/playwright.config.ts` -- config as in Boundaries.
- `frontend/e2e/serve.mjs` -- build-if-stale then `next start`, as in Boundaries.
- `frontend/e2e/fixtures.ts` -- foreign-host guard fixture, an `expectNoAxeViolations(page)` helper, a `mockResult(overrides)` helper that builds a valid `AnalysisResult` body.
- `frontend/e2e/flow.spec.ts` -- demo happy path, walkthrough, back to input, Back after exit, reload on result, Good match.
- `frontend/e2e/messages.spec.ts` -- demo needs key, 15 000 / 15 001 / emoji, HTTP 500, network failure, no requirements.
- `frontend/e2e/a11y.spec.ts` -- axe at every state in the matrix; keyboard-only run; live regions (`aria-live="polite"` ancestors of «Analyserer …», the message and the score `h1`); `aria-hidden` on the score strip and the demo margin line; text «7,5 av 12 poeng» (use `formatPointsLine`).
- `frontend/e2e/style.spec.ts` -- on the input page and on the overview and each step: every visible element has computed `box-shadow: none` and `background-image` without `gradient`; every requirement item and distribution row shows a status sign (`svg[data-status]`) and a status word.
- `frontend/components/input-wizard.tsx`, `frontend/lib/messages.ts` -- stepper name prefix; plus any component/CSS fix axe demands.
- `frontend/lib/messages.test.ts` -- module-wide tone test; `formatStepPrefix` wording test.
- `frontend/components/input-wizard.test.tsx`, `components/home.test.tsx` -- adapt stepper queries; add a test that exactly one control is named «Analyser» when step 3 is reachable but not open.
- `README.md` -- e2e instructions.

**Acceptance Criteria:**
- Given free ports 3000/8000 and an installed Chromium, when `cd frontend && npx playwright test` runs, then it starts the backend with `ANTHROPIC_API_KEY=""` and the production frontend itself, every test passes on one Chromium worker, and no request leaves `127.0.0.1:3000`.
- Given a fresh `.next` build matching the current inputs and `BACKEND_URL`, when the suite starts, then `serve.mjs` reuses it without running `next build`; given a changed component file, then it rebuilds.
- Given the stepper with step 3 reachable but not open, when the accessibility tree is read, then the stepper item is named «Steg 3: Analyser» and only the main button is named «Analyser».
- Given the verification commands, when they run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 42 findings — high 0, medium 2, low 37, false 2, maybe-false 1
- findings:
  - `[low]` `[reject]` (intent) Mocked result bodies are a static copy, not "the same as a real analysis" — `EXAMPLE_RESULT` is typed `AnalysisResult` from the generated types, so `tsc` fails on contract drift; the demo path itself uses the real backend.
  - `[low]` `[reject]` (intent) Source scan of `messages.ts` checks emoji but not `!` — a raw `!` scan cannot work (code uses `!==`); the export walk covers every user string.
  - `[low]` `[reject]` (intent) «X av Y poeng» not programmatically linked to the strip — the strip is `aria-hidden` and the line is the adjacent visible text, which is what the AC describes.
  - `[low]` `[reject]` (intent) Live-region check made only for some messages — all outcome messages render in the same `<p>` inside the one live region.
  - `[low]` `[reject]` (intent) Backend outbound traffic not observed — Epic 1 has no network adapter; `openApp` waits for the demo banner, proving demo mode.
  - `[low]` `[patch]` (intent) axe on FR-17 ran on a mocked `demo_requires_key` — now reached through the real backend by changing one ad character.
  - `[low]` `[reject]` (intent) Keyboard run skips Good match and `#alt` — AC asks that the flow can be completed by keyboard; both are reached by plain buttons/links already covered by axe.
  - `[low]` `[reject]` (intent) Back not pinned after «Analyser ny annonse»; issues.md not updated — same `clearHash` path as «Endre CV eller annonse»; issues.md is updated by the session log.
  - `[low]` `[patch]` (intent) README e2e section misses sensor prerequisites — added uv/Node/`npm ci`, first-run build time and that `.env` keys are unused. (Fresh clone has no `.next`, so it always builds; localhost→127.0.0.1 is the same path the README dev setup uses.)
  - `[false]` `[reject]` (intent) "frontend lokalt" read as production start — the intent's note (3) asks for exactly that.
  - `[false]` `[reject]` (intent) Limits tested on the CV field only — the AC says «inputsiden»; both fields share one component and Vitest covers the ad field.
  - `[medium]` `[patch]` (verification-gap) Build-or-reuse decision in `serve.mjs` untested — logic moved to `e2e/build-state.mjs` (`staleReason(root, backendUrl)`), covered by `e2e/build-state.test.ts` (6 cases); Vitest now excludes only `e2e/**/*.spec.ts`, Playwright `testMatch` is `**/*.spec.ts`.
  - `[low]` `[patch]` (verification-gap) Deleted input file not detected — directory mtimes now count; tested.
  - `[low]` `[reject]` (verification-gap) Build made with `BACKEND_URL` set but without stamp is reused — `BACKEND_URL` is only set inside the Docker container; nobody runs the suite from there.
  - `[low]` `[patch]` (blind) a11y spec mocks `demo_requires_key` against the spec — same fix as the intent row.
  - `[low]` `[reject]` (blind) Step-heading and badge literals asserted only via imports — `lib/messages.test.ts` pins their exact wording.
  - `[medium]` `[patch]` (blind) No test for the build-reuse AC — same fix as the verification-gap row.
  - `[low]` `[reject]` (blind) Lockfile/`.env`/`NEXT_PUBLIC_*` not build inputs; save during build — `package-lock.json` is an input; the frontend has no env files or public vars; saving mid-build is rare and costs only a stale run.
  - `[low]` `[reject]` (blind) `serve.mjs` lacks spawn error handler; signals no-op on Windows — Playwright tree-kills web servers; verified nothing left on 3000/8000 after runs.
  - `[low]` `[reject]` (blind) Foreign-host guard misses server-side and APIRequestContext traffic — `page.request` targets the app origin; server side as in the intent row.
  - `[low]` `[reject]` (blind) No visible-focus or reflow/320 px tests — the layout below 1280 px is an open, unplanned issue; the AC scopes the check to axe's WCAG 2.2 AA rules.
  - `[low]` `[patch]` (blind) Keyboard test never asserts the closing — now asserts «Ferdig med gjennomgangen.» before leaving step 4.
  - `[low]` `[reject]` (blind) axe not run on the new-ad input state — not in the AC's state list; same input view already checked.
  - `[low]` `[reject]` (blind) Style check skips pseudo-elements, text-shadow, focus rings — no such styles exist in the codebase; extending the scan adds complexity for no seen case.
  - `[low]` `[reject]` (blind) Double hidden space in stepper — the `{" "}` is needed because browsers drop the span's trailing space in name computation; invisible.
  - `[maybe-false]` `[reject]` (blind) «Steg n:» may duplicate list-position announcement — needs a screen-reader check; at most low, and the name stays correct.
  - `[low]` `[patch]` (blind) Source scan reads relative to `process.cwd()` — now resolved from `import.meta.url`.
  - `[low]` `[reject]` (blind) `SAMPLE_ARGS` keyed by top-level name — no nested functions exist; the test throws if one appears.
  - `[low]` `[patch]` (blind) No `forbidOnly` — added `forbidOnly: true`.
  - `[low]` `[patch]` (blind) README prerequisites — same fix as the intent row.
  - `[low]` `[reject]` (blind) issues.md not closed; spec logs empty — issues.md is updated by the session log; the triage log is written here.
  - `[low]` `[reject]` (blind) Noisy assertions in a11y spec (constant check, `evaluateAll` count) — style only, no harm.
  - `[low]` `[reject]` (edge-case) Inherited `BACKEND_URL` redirects the proxy — same as the verification-gap stamp row.
  - `[low]` `[reject]` (edge-case) Empty `BACKEND_URL` treated as unset in the stamp — unrealistic configuration.
  - `[low]` `[reject]` (edge-case) Stampless build from `BACKEND_URL=X npm run build` reused — same as the verification-gap stamp row.
  - `[low]` `[patch]` (edge-case) Deleted source file not detected — same fix as the verification-gap row.
  - `[low]` `[reject]` (edge-case) Proxy targets `localhost` while uvicorn binds 127.0.0.1 — suite passes; Node's address-family fallback connects over IPv4, same as the README dev setup.
  - `[low]` `[patch]` (edge-case) Source scan cwd-dependent — same fix as the blind row.
  - `[low]` `[reject]` (edge-case) Held route stays pending if a test fails before `release()` — Playwright disposes routes at teardown; the test already failed.
  - `[low]` `[reject]` (edge-case) `storedFields` throws TypeError on missing entry — the test still fails, just with a less tidy message.
  - `[low]` `[patch]` (edge-case) FR-17 axe on a mock — same fix as the intent row.
  - `[low]` `[reject]` (edge-case) Suite could talk to a keyed backend via inherited `BACKEND_URL` — same as the verification-gap stamp row.

## Design Notes

- **History entries (issues.md, from 1.7/1.8):** assessed and kept. Step links push hash entries so Back/Forward work inside the result (1.7 decision). After «Endre CV eller annonse» or «Analyser ny annonse», Back on the input view only changes the hash; the result lives only in React state and is never restored, fields stay, and a reload clears the hash. Removing the entries would need `history.go(-n)` with a counted depth, which breaks when the user arrived by Back/Forward or the counter drifts. The suite pins the harmless behaviour (matrix row «Browser Back after exit»); the issue is closed as assessed.
- **Why production build:** the machine has about 1 GB free and `next dev` was killed for memory before; `next start` needs far less. The stamp catches the one build-time input that is not a file (`BACKEND_URL`).
- **Holding «Analyserer …»:** route handler awaits a promise the test resolves after its assertions and axe run, then `route.continue()` so the real backend answers.

## Verification

**Commands:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd frontend && npx playwright test` -- expected: all pass, 0 axe violations; the log shows the build was reused after `npm run build`.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass (backend unchanged).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- expected: clean.
- After the run: nothing listens on 3000 or 8000; no stray `node`/`uvicorn` processes from the suite.

## Auto Run Result

Status: done

**Summary:** A Playwright + axe suite in `frontend/e2e/` now tests the whole demo flow end to end in Chromium on one worker. The suite starts its own backend (`fastapi run`, no reload, `ANTHROPIC_API_KEY=""`) and the production frontend (`next build` only when stale, then `next start`), so it runs on a machine with little memory and works the same for the sensor. It covers the happy path with «Analyserer …», the three steps, the downgraded item, the closing, back to input, reload, demo-needs-key, the 15 000/15 001/emoji limits, HTTP 500, network failure, no requirements and Good match (route-mocked). axe runs against WCAG 2.2 AA in every listed state with no rule exclusions. The suite also does a keyboard-only run, checks live regions and `aria-hidden`, and checks for shadows/gradients and sign-plus-word statuses. A guard fails any test that requests a host other than 127.0.0.1:3000. The stepper items now have unique accessible names («Steg 3: Analyser»), so the main button is the only control named «Analyser». The history-entry issue was assessed and kept (Design Notes).

**Files:**
- `frontend/playwright.config.ts` (new) -- two web servers, one Chromium worker, `forbidOnly`, `testMatch **/*.spec.ts`.
- `frontend/e2e/serve.mjs`, `frontend/e2e/build-state.mjs` (+ `.d.mts`) (new) -- build-if-stale, then `next start`.
- `frontend/e2e/build-state.test.ts` (new) -- Vitest coverage of the staleness decision.
- `frontend/e2e/fixtures.ts`, `flow.spec.ts`, `messages.spec.ts`, `a11y.spec.ts`, `style.spec.ts` (new) -- the suite.
- `frontend/components/input-wizard.tsx`, `frontend/lib/messages.ts` -- `formatStepPrefix` and the sr-only stepper prefix.
- `frontend/lib/messages.test.ts` -- module-wide `!`/emoji test, prefix wording.
- `frontend/components/input-wizard.test.tsx`, `home.test.tsx` -- new stepper names; exactly one «Analyser».
- `frontend/package.json`, `package-lock.json` -- `@playwright/test` 1.65.1, `@axe-core/playwright` 4.14.1, `e2e` script.
- `frontend/vitest.config.ts` -- excludes only `e2e/**/*.spec.ts`.
- `frontend/.prettierignore` -- Playwright output folders.
- `README.md` -- e2e instructions.

**Review findings:** 42 findings (high 0, medium 2, low 37, false 2, maybe-false 1). Patches applied:
- staleness logic extracted and unit-tested (medium, two reviewers)
- deleted inputs detected through directory mtimes (low)
- FR-17 axe check through the real backend (low)
- closing asserted in the keyboard run (low)
- source scan path from `import.meta.url` (low)
- `forbidOnly` (low)
- README prerequisites (low)

Deferred: none. Rejected, with reasons in the Review Triage Log:
- `BACKEND_URL` inheritance, stamp and empty-value cases (only set inside Docker)
- localhost vs 127.0.0.1 proxy target (works; same path as dev)
- server-side and API-request traffic not guarded (no adapter in Epic 1; demo banner proves demo mode)
- visible-focus and reflow tests (below-1280 layout is an open issue)
- literal checks covered by `messages.test.ts`; style-scan extensions; double hidden space; noisy assertions
- held-route teardown; `storedFields` error tidiness
- axe on the new-ad state; Back after «Analyser ny annonse»; keyboard Good match and `#alt`
- mock drift (typed); source `!` scan; points-line linkage; live-region coverage; `SAMPLE_ARGS` nesting
- issues.md (session log)

False: «frontend lokalt», limits on the ad field. Maybe-false: list-position redundancy of «Steg n:».

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 1, low 6.

**Verification (after patches):**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- clean; 216 Vitest tests in 10 files pass.
- `cd frontend && npx playwright test` -- 22 passed (25.8 s), 0 axe violations, log «[e2e] Reusing the existing .next build.» after `npm run build`.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 284 passed.
- OpenAPI export + `npm run gen:api` + `git diff --exit-code` -- clean.
- After the runs: nothing listening on 3000/8000, no stray node/python/uvicorn processes.
- Matrix audit: all 15 I/O matrix rows have passing tests in `flow.spec.ts`, `messages.spec.ts` or `a11y.spec.ts`.

**Residual risks:**
- A build from `BACKEND_URL=X npm run build` without a stamp would be reused (only relevant inside Docker).
- Directory mtimes also make new test files or rename-saving editors trigger a rebuild (time only).
- The 1280+ layout is the only one tested; the narrower breakpoint is still an open issue.
- The stepper's «Steg n:» prefix is not verified with a real screen reader.
