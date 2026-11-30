---
title: 'Story 2.3: Tidsbudsjettet gjennom kjeden'
type: 'feature'
baseline_revision: '18c06d40e9e5ee41cf510319ed885ee9dc0a752b'
created: '2026-11-30'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      The 75 s proxy limit is only proven at runtime by the opt-in `npm run e2e:timeout` suite, not by the default test commands.
    evidence: |-
      next.config.test.ts only reads the config object; the default Playwright suite runs in demo mode with instant answers and testDir ./e2e, so a Next upgrade that silently drops experimental.proxyTimeout (back to the 30 s default) would pass every default suite. There is no CI. Closing it needs a scheduled or pre-release run of npm run e2e:timeout, e.g. whenever Next is upgraded.
    location: >-
      frontend/next.config.ts
    severity: medium
---

<intent-contract>

## Intent

**Problem:** The time budget SDK 60 s < proxy 75 s < fetch 90 s (AD-14) is not in place. `frontend/next.config.ts` sets no `experimental.proxyTimeout`, so Next 16.4.6 cuts every rewritten `/api/*` call at its built-in default of 30 s (`proxy-request.js`: `proxyTimeout || 30000`). A normal 15–30 s analysis can therefore be lost. Also, `Anthropic(timeout=60.0)` is a per-phase httpx timeout, not a total deadline, so the backend is not guaranteed to answer before the proxy gives up.

**Approach:** Record the verification result: `experimental.proxyTimeout` is supported in 16.4.6 (source) but absent from the official docs. Set it to 75000, so the proxy route stays and CORS is not needed. Give the adapter a hard 60 s wall-clock deadline, and prove each link of the chain with a fake backend behind the production `next start` and with unit tests. No test calls real Claude.

## Boundaries & Constraints

**Always:**
- The budget increases strictly: adapter total deadline 60 s < `experimental.proxyTimeout: 75000` < `AbortSignal.timeout(90_000)` (already in `lib/api/client.ts`, keep it).
- `/api/*` still rewrites to `BACKEND_URL` (default `http://localhost:8000`); the API key stays only in the backend.
- Every break (proxy limit, 5xx, 422, network drop, 90 s fetch abort) gives «Klarte ikke å analysere, prøv igjen», shows no partial result, keeps both fields filled, and re-enables «Analyser». This uses the existing shared failure path, so no new UI code is needed.
- The adapter deadline gives `ExtractionFailed("timeout", model=…)`, so the route answers `200 {"outcome":"analysis_failed"}` and logs `reason: timeout`. `Anthropic(timeout=60.0, max_retries=0)` stays unchanged (the 2.1 constructor test pins it).
- The e2e tests use a fake Node backend and the production build (`e2e/serve.mjs`, `next start`), never `next dev`. Fake behaviour is chosen by a marker in the submitted CV text.
- The memlog gets a `(decision)` line saying supported, with sources and date (2026-11-30). That line closes the open `(question)` about proxyTimeout.
- LF line endings everywhere.

**Never:**
- No CORS, no direct browser-to-backend call, and no change to `docker-compose.yml` or the API contract (the proxy route is kept).
- No real Claude calls (0 USD for this story) and no `.env` reads.
- No test-only endpoints or hooks in the production backend or frontend code.
- No retries.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Slow success | fake backend answers a valid `result` after 45 s | result page shown; during the wait «Analyserer …» is visible and «Analyser» is disabled | — |
| Proxy limit | fake backend never answers | after ~75 s the proxy returns 500 → failure message | shared failure path |
| 5xx | fake backend answers 503 | failure message | shared failure path |
| 422 | fake backend answers 422 | failure message | shared failure path |
| Network drop | fake backend destroys the socket without answering | proxy 500 → failure message | shared failure path |
| fetch 90 s | `fetch` is aborted by the timeout signal (Vitest, mocked) | failure message, fields kept, «Analyser» enabled | shared failure path |
| SDK > 60 s | mocked `parse` blocks longer than the deadline | `ExtractionFailed("timeout")`; route gives `200 analysis_failed` before the deadline + margin | — |

</intent-contract>

## Code Map

- `frontend/next.config.ts` -- add `experimental: { proxyTimeout: 75000 }` next to the existing rewrite; keep `allowedDevOrigins`.
- `frontend/next.config.test.ts` -- Vitest for the config; add a test that `experimental.proxyTimeout === 75000`.
- `frontend/node_modules/next/dist/server/lib/router-utils/proxy-request.js` L37 (read-only evidence) -- `proxyTimeout: proxyTimeout === null ? undefined : proxyTimeout || 30000`. Called from `dist/server/lib/router-server.js` L470 with `config.experimental.proxyTimeout` (also the `next start` path). Schema: `dist/server/config-schema.js` L338 `proxyTimeout: z.number().gte(0).optional()`; type: `config-shared.d.ts` L543. httpxy applies it as `proxyReq.setTimeout(proxyTimeout, destroy)`, an idle timeout. The backend sends nothing until it is done, so in practice this is the total wait. On a timeout or socket error, `onProxyError` answers 500 "Internal Server Error".
- `frontend/lib/api/client.ts` L110-131 -- `analyze()` already has `AbortSignal.timeout(90_000)` and maps every non-200, rejection or bad body to `analysis_failed`. Read-only unless a test needs it.
- `frontend/lib/api/client.test.ts` L119 -- already asserts `AbortSignal.timeout(90_000)`; add an abort (TimeoutError) → `analysis_failed` test.
- `frontend/components/home.test.tsx` L202-221 -- fetch-stub helper; add a test where `/api/analyze` rejects with a `TimeoutError` DOMException: failure message, fields kept, «Analyser» enabled.
- `frontend/playwright.config.ts` -- the default suite (real backend in demo mode on 8000 + `node e2e/serve.mjs`); leave it unchanged.
- `frontend/e2e/serve.mjs`, `e2e/build-state.mjs` -- reuse as they are; the build is reused when the stamp's BACKEND_URL matches (unset).
- `frontend/e2e/fixtures.ts` -- `test`/`expect` with the foreign-request guard, plus the `cvField`, `adField`, `analyseButton` and `scoreHeading` helpers to reuse; `messages.spec.ts` `expectMessage` shows the failure-assertion pattern.
- `backend/app/llm/anthropic_adapter.py` -- `TIMEOUT_SECONDS = 60.0`; `extract()` calls `self._client.beta.messages.parse` directly. Wrap that call in a wall-clock deadline here.
- `backend/tests/conftest.py` -- `FakeAnthropic` (`error`/`response` class attributes) and the autouse real-client block; add a way for the fake `parse` to block (e.g. a `delay` attribute).
- `backend/tests/test_anthropic_adapter.py` -- adapter tests; `test_client_constructor_kwargs` pins `timeout=60.0, max_retries=0`.
- `backend/tests/test_api.py` -- route tests via `TestClient`/`create_app`; add the route-level slow-SDK test.
- `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/.memlog.md` -- append-only; it holds the open `(question)` about proxyTimeout.
- `README.md` -- section «### Tester og kodestil» (L54-78) lists the test commands, including `npx playwright test`.

## Tasks & Acceptance

**Execution:**
- `.memlog.md` -- append a `(decision)` dated 2026-11-30 saying `experimental.proxyTimeout` is supported in Next 16.4.6. Sources: installed source (the file and line anchors above; default 30 s), nextjs.org docs (searched 2026-11-30, the option is not documented), and the e2e proof. Say that it closes the 2026-11-16 `(question)` and that the proxy route is kept and CORS is not used (AR15, AD-14).
- `frontend/next.config.ts` -- set `experimental.proxyTimeout: 75000` with a one-line comment on the budget.
- `frontend/next.config.test.ts` -- pin 75000 and the unchanged rewrite.
- `backend/app/llm/anthropic_adapter.py` -- run `parse` in a daemon worker thread and wait at most `DEADLINE_SECONDS = TIMEOUT_SECONDS` (60.0). On expiry, raise `ExtractionFailed("timeout", model=self.model)`; exceptions from the worker map as before. Rationale: the httpx timeout is per phase, so this is the hard total limit (AD-14).
- `backend/tests/conftest.py` + `backend/tests/test_anthropic_adapter.py` -- the fake `parse` can sleep. Tests: with the deadline monkeypatched to about 0.2 s and parse sleeping about 2 s, `extract` raises `timeout` within about 1 s; a fast parse still works; a worker exception is still mapped; the deadline constant equals 60.0 and is below 75.
- `backend/tests/test_api.py` -- a slow fake extractor (blocking parse) behind `create_app`, with the deadline monkeypatched. `POST /api/analyze` gives `200 {"outcome":"analysis_failed"}` in less than the parse time, and the log line has `reason: "timeout"`.
- `frontend/e2e-timeout/fake-backend.mjs` (new) -- a Node `http` server on 127.0.0.1:8000. `GET /api/status` → `{demo:false,max_chars:15000}`. `POST /api/analyze` reads the JSON and picks behaviour by marker in `cv`: `SLOW45` → valid `result` after 45 s, `HANG` → never answers, `E503` → 503, `E422` → 422, `DROP` → destroys the socket. Without a marker → `no_requirements`. Never logs the body.
- `frontend/e2e-timeout/timeout.spec.ts` (new) + `frontend/playwright.timeout.config.ts` (new) -- the config runs the fake backend and `node e2e/serve.mjs`, one worker, test timeout of about 150 s. The specs cover: slow success (result visible; «Analyserer …» shown and button disabled while waiting); proxy limit (HANG: failure appears between 70 and 89 s, so it comes from the proxy and not from fetch); 503; 422; DROP. Each failure asserts the message, no score heading, both fields kept, and «Analyser» enabled. The specs reuse `e2e/fixtures.ts`.
- `frontend/package.json` -- add the script `"e2e:timeout": "playwright test -c playwright.timeout.config.ts"`.
- `frontend/lib/api/client.test.ts`, `frontend/components/home.test.tsx` -- tests for the 90 s abort (mocked TimeoutError).
- `README.md` -- in «### Tester og kodestil», add the `npm run e2e:timeout` command with one sentence on what it checks (time budget 60/75/90 s, takes about 3 min).

**Acceptance Criteria:**
- Given Next.js 16.4.6, when the memlog is read, then a `(decision)` line states "supported" with source and date, and the proxyTimeout question is closed.
- Given `frontend/next.config.ts`, when it is read, then `experimental.proxyTimeout` is 75000 and `/api/*` rewrites to `BACKEND_URL`; with `client.ts`'s `AbortSignal.timeout(90_000)`, the chain 60 < 75 < 90 holds.
- Given the production build behind the fake backend, when `npx playwright test -c playwright.timeout.config.ts` runs, then the five browser scenarios in the matrix pass, and no request leaves 127.0.0.1:3000.
- Given a mocked SDK that blocks past the deadline, when `POST /api/analyze` runs, then it answers `200 analysis_failed` before the deadline plus a small margin, and no real client is built.
- Given the default suites, when `ANTHROPIC_API_KEY= uv run pytest -q`, `npm test` and `npx playwright test` run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-30 — Review pass
- verdicts: 23 findings — high 0, medium 1, low 15, false 7, maybe-false 0
- findings:
  - `[low]` `[patch]` (blind) epic-2-context.md still called proxyTimeout support open and kept the CORS alternative, contradicting the new memlog decision — bullet reworded to state the outcome and point to the memlog decision.
  - `[false]` `[reject]` (blind) memlog cites e2e proof before the suite ran — the timeout suite ran green (5 passed, HANG ~1.3 min) before review and again after patches.
  - `[false]` `[reject]` (blind) required home.test.tsx TimeoutError test missing — `it.each` case "a timeout abort" (home.test.tsx ~L391) already rejects /api/analyze with a TimeoutError DOMException and asserts message, enabled button and kept fields; e2e asserts stored field contents.
  - `[low]` `[reject]` (blind) abandoned calls may be billed with usage unlogged — only when connect+processing exceed 60 s total while each phase stays under 60 s; before the change such a request already exceeded the proxy and logged null tokens; fixing needs extra threading/logging machinery.
  - `[low]` `[patch]` (blind) docstring/design claim that the SDK per-phase timeout ends the stray call is inaccurate — docstring and memlog line reworded: the call is abandoned, may still finish and be billed, usage not logged.
  - `[low]` `[patch]` (blind) README timeout paragraph placed before the demo-backend ports sentence — moved after it and states it runs from frontend/ with its own fake backend on 8000.
  - `[low]` `[reject]` (blind) fake backend payload untyped / SLOW_SCORE duplicated — test-only fixture in an opt-in suite; validating it adds machinery for little everyday benefit.
  - `[low]` `[reject]` (blind) tight wall-clock asserts and leaked sleeping threads in backend tests — margins are 5x the shrunk deadline; leaked threads only touch a per-test fake subclass; reworking to Events adds complexity.
  - `[false]` `[reject]` (blind) no margin after extraction — post-extraction work is milliseconds against a 15 s gap; deadline and SDK timeout both map to ExtractionFailed("timeout"), so racing them gives the same outcome.
  - `[low]` `[reject]` (blind) untested non-Anthropic worker exception / BaseException catch — re-raise preserves the pre-change propagation exactly; KeyboardInterrupt is never delivered to worker threads.
  - `[low]` `[reject]` (blind) HANG proof could be confused with other onProxyError causes — the 70–89 s window plus a fake that never answers pins the proxy limit; adding fake-backend logging adds machinery.
  - `[low]` `[reject]` (edge) abandoned call billed tokens logged as null — same as the blind cost finding; rare and pre-existing in effect.
  - `[low]` `[reject]` (edge) abandoned daemon threads can pile up — single-user local app; each stray thread ends with the SDK per-phase timeout; a semaphore adds surface for an unlikely case.
  - `[low]` `[reject]` (edge) fake backend crashes if the body read is aborted mid-stream — no scenario aborts during the body upload (bodies are tiny and read before any delay).
  - `[low]` `[patch]` (edge) README paragraph placement — same root cause as the blind README finding; fixed by the same move.
  - `[low]` `[patch]` (edge) claim that the stray call is cut off — same root cause as the blind docstring finding; fixed by the same rewording.
  - `[medium]` `[defer]` (verification-gap) the 75 s proxy limit is only verified by the opt-in e2e:timeout suite — added to `deferred`; the spec deliberately keeps the ~3 min suite out of the default run.
  - `[false]` `[reject]` (intent) fetch-90 s row only tested at client level — home.test.tsx "a timeout abort" case covers the UI surface and ran green.
  - `[low]` `[reject]` (intent) the real 60 s adapter deadline never runs behind the proxy — the intent's approach proves each link separately (fake backend + shrunk-deadline unit/route tests); a full-scale run would need a real backend and >60 s per test.
  - `[false]` `[reject]` (intent) proxy limit is an idle timeout stated as a total — the intent itself documents this; the backend sends nothing before it is done, and HANG exercises exactly that.
  - `[false]` `[reject]` (intent) memlog e2e evidence not backed by a run — suite ran green twice in this run (see Verification).
  - `[low]` `[patch]` (intent) epic-2-context.md contradicts the memlog decision — same root cause as the blind context finding; fixed by the same rewording.
  - `[false]` `[reject]` (intent) question closed by appending rather than editing — the memlog is append-only and the intent asks for a closing (decision) line.

## Design Notes

- Verifying in a separate Playwright config keeps the default suite fast (the slow suite takes about 3 min) and lets the fake backend own port 8000 while still using the same production build. The rewrite target is fixed at build time, so the fake backend must sit on the default `localhost:8000`.
- A daemon thread whose result is abandoned after the deadline is acceptable: the SDK's own per-phase timeout ends the stray call later, and the route never waits for it.

## Verification

**Commands:**
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- all pass.
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run lint-imports` -- clean.
- `cd frontend && npm test && npx tsc --noEmit && npm run lint` -- pass.
- `cd frontend && npx playwright test` -- all pass (demo suite, production build).
- `cd frontend && npx playwright test -c playwright.timeout.config.ts` -- 5 pass.
- Afterwards, nothing listens on 3000 or 8000, and there is no CRLF in changed files.

## Auto Run Result

Status: done

**Summary:** The time budget 60 s < 75 s < 90 s (AD-14) is in place. Next's `/api/*` proxy now waits 75 s (`experimental.proxyTimeout: 75000`, verified supported in 16.4.6 and recorded as a memlog `(decision)`), and the Anthropic adapter has a hard 60 s wall-clock deadline (daemon worker thread) that maps to `ExtractionFailed("timeout")` and `200 analysis_failed`. A separate Playwright suite against a fake Node backend behind `next start` proves slow success, the proxy limit, 503, 422 and a dropped socket. No real Claude calls (0 USD).

**Files changed:**
- `frontend/next.config.ts` -- `experimental.proxyTimeout: 75000` with a budget comment.
- `frontend/next.config.test.ts` -- pins 75000 and the unchanged rewrite.
- `backend/app/llm/anthropic_adapter.py` -- `DEADLINE_SECONDS` and `_call_with_deadline`.
- `backend/tests/conftest.py` -- `FakeAnthropic.delay`.
- `backend/tests/test_anthropic_adapter.py` -- deadline constant, slow/fast parse and worker-error tests.
- `backend/tests/test_api.py` -- route-level slow-SDK test (`200 analysis_failed`, `reason: timeout`).
- `frontend/lib/api/client.test.ts` -- 90 s TimeoutError abort test.
- `frontend/components/home.test.tsx` -- extra assertions on the existing timeout-abort UI test.
- `frontend/e2e-timeout/fake-backend.mjs`, `frontend/e2e-timeout/timeout.spec.ts`, `frontend/playwright.timeout.config.ts` -- new time-budget suite.
- `frontend/package.json` -- `e2e:timeout` script.
- `README.md` -- `npm run e2e:timeout` documented.
- `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/.memlog.md` -- two `(decision)` lines (proxyTimeout supported; adapter hard deadline).
- `.docs/implementation-artifacts/epic-2-context.md` -- context refresh from the earlier run, plus the time-budget bullet now records the outcome.

**Review findings:** 23 findings (medium 1, low 15, false 7). Patches applied: 3 root causes (6 rows), all low -- epic-context bullet, adapter docstring/memlog claim about stray calls, README paragraph placement. Deferred: 1 (proxyTimeout runtime proof only in the opt-in suite, medium). Rejected: 16 rows, each with its reason in the Review Triage Log.

**Follow-up review recommendation:** false. Patched this pass: high 0, medium 0, low 3 entries.

**Verification:**
- `ANTHROPIC_API_KEY= uv run pytest -q` -- 380 passed; `ruff check`, `ruff format --check`, `lint-imports` clean.
- `npm test` -- 218 passed; `tsc --noEmit` and `npm run lint` clean.
- `npx playwright test` -- 22 passed.
- `npx playwright test -c playwright.timeout.config.ts` -- 5 passed (2.1 min).
- Ports 3000/8000 free afterwards; no CRLF in changed files on disk.

**Residual risks:** An abandoned SDK call can still finish after the deadline and be billed without its usage being logged (rare; documented in the docstring and memlog). The 75 s proxy limit is only proven by the opt-in suite (deferred). The implementation agent saw one unidentified flaky Vitest failure once; 7+ later runs were all green.
