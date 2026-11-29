---
title: 'Story 2.1: Claude-tilkoblingen med strukturert output og feilhåndtering'
type: 'feature'
created: '2026-11-29'
baseline_revision: '5d8e9deb925d69c0861667cacdb41dda72d3e168'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: true
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      beta.messages.parse validates the text inside the SDK, so a truncated (max_tokens) or refusal answer that is not valid JSON is logged as invalid without usage instead of stop_reason/refusal with tokens.
    evidence: |-
      anthropic/lib/_parse/_response.py parse_text runs TypeAdapter(...).validate_json inside parse(); the adapter maps the resulting pydantic ValidationError to ExtractionFailed("invalid") with no usage. The call shape is fixed by AD-8 and the story AC. Story 2.4 needs tokens on stop_reason; a candidate fix is client.beta.messages.with_raw_response.parse(...) and reading stop_reason/usage from the raw JSON before validation.
    location: >-
      backend/app/llm/anthropic_adapter.py
    severity: medium
  - summary: >-
      Anthropic(timeout=60.0) is an httpx per-phase timeout (connect/read/write), not a total deadline, so one call can exceed 60 s.
    evidence: |-
      httpx Timeout semantics; story 2.3 owns the time budget (SDK 60 s < proxy 75 s < fetch 90 s) and its AC with a mock that takes more than 60 s.
    location: >-
      backend/app/llm/anthropic_adapter.py
    severity: medium
  - summary: >-
      Unverified whether top-level response.usage includes the tokens of a declined hop during server-side fallback, or whether usage.iterations must be summed.
    evidence: |-
      The adapter reads only response.usage.input_tokens/output_tokens. BetaUsage docs call top-level usage the billing usage, and usage.iterations carries per-hop entries (fallback_message). Settle with one real fallback response or the API docs before story 2.4 computes cost.
    location: >-
      backend/app/llm/anthropic_adapter.py
    severity: medium (unverified)
---

<intent-contract>

## Intent

**Problem:** With a key in `.env` the app starts in real mode, but `UnconfiguredExtractor` always fails with `api_error`, so no real analysis is possible. Failures also log `model: null`.

**Approach:** Add `AnthropicExtractor` in `backend/app/llm/anthropic_adapter.py` (official SDK, `beta.messages.parse` with structured output), a first system prompt in `llm/prompt.py`, and wire it into the app factory for real mode. Every SDK failure maps to one `ExtractionFailed` reason, so the user always gets `analysis_failed` and never a partial result. Failures carry the model name for the log line.

## Boundaries & Constraints

**Always:**
- Client: `Anthropic(api_key=<settings key, stripped>, timeout=60.0, max_retries=0)`. Call: `client.beta.messages.parse(model=<settings.anthropic_model>, max_tokens=6000, system=SYSTEM_PROMPT, messages=[{"role": "user", "content": <cv + annonse>}], output_format=ExtractionResult, output_config={"effort": "medium"}, betas=["server-side-fallback-2026-07-01"], fallbacks="default")`. `output_config` never has a `format` key (SDK 2.9.0 raises when both are given; it merges `output_format` into `output_config.format` itself, verified in `anthropic/resources/beta/messages/messages.py` `parse()`: `_validate_output_config_conflict` + `merge_output_config`).
- `max_tokens`, effort, betas and fallbacks are module constants in the adapter (one place, story 2.4/3.3 tune them).
- The text block(s) of the response are validated with the shared `parse_extraction(text)`; `Extraction.model` = `response.model`, `usage` = `Usage(response.usage.input_tokens, response.usage.output_tokens)` (top-level usage is the billed total, including fallback).
- Log only `type(e).__name__`; never `str(e)`, CV, annonse or model output (AD-7). Only `backend/app/llm/` imports `anthropic` directly.
- Tests never make network calls; the autouse guard in `tests/conftest.py` stays and keeps failing any real `Anthropic` construction.
- Files use LF line endings; ruff and prettier clean.

**Never:**
- No retries, no streaming, no own JSON parsing besides `parse_extraction`, no changes to domain, API contract (`openapi.json`) or frontend flow.
- No prompt tuning beyond the AD-8 rules (story 2.2), no cost computation (story 2.4), no time-budget/proxy work (story 2.3).
- Never read or print `.env` values.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Real mode wiring | `ANTHROPIC_API_KEY` non-blank after strip | `analyze()` gets `demo=False` + `AnthropicExtractor`; `/api/status` = `{"demo": false, "max_chars": 15000}`; startup log `{"event":"startup","mode":"real"}` without key | — |
| Demo wiring | key empty/whitespace | `demo=True` + `FixtureExtractor(example response)`, unchanged | — |
| Model setting | `ANTHROPIC_MODEL` missing / blank / set | `claude-opus-5-5` / `claude-opus-5-5` / given value | — |
| Happy path | mock returns `stop_reason="end_turn"`, valid JSON text | `Extraction(result in model order, model=response.model, usage=summed tokens)` | No error |
| Fabricated quote | end_turn, quote not in CV | via `POST /api/analyze`: `outcome: "result"`, that requirement `downgraded: true` | — |
| Timeout | mock raises `APITimeoutError` | `ExtractionFailed("timeout")`; API `200 {"outcome":"analysis_failed"}`; one call only | reason logged |
| API errors | `AuthenticationError` 401, `RateLimitError` 429, `OverloadedError` 529, `InternalServerError` 500/503, `APIConnectionError`, any other `anthropic.APIError` | `ExtractionFailed("api_error")` | log has `error` + `reason`, no message text |
| Refusal | `stop_reason="refusal"` | `ExtractionFailed("refusal", usage)` | — |
| Other stop | `max_tokens`, `pause_turn`, … | `ExtractionFailed("stop_reason", usage)`; no partial list | — |
| Invalid answer | end_turn with invalid JSON, missing field, unknown status, blank quote for met/partial, blank hint for partial/missing, no text block | `ExtractionFailed("invalid", usage)` | — |
| SDK-side parse failure | `parse()` raises `pydantic.ValidationError` (SDK validates text before returning) | `ExtractionFailed("invalid")` | — |
| Failure log | any `ExtractionFailed` from the adapter | log line `model` = configured model (or `response.model` when a response exists), not `null` | — |

</intent-contract>

## Code Map

- `backend/app/llm/port.py` -- `ExtractionFailed(reason, usage=None)` (L52-61): add optional keyword `model: str | None = None`, stored as `self.model`; never in the message. `parse_extraction` (L86-100) is reused as-is.
- `backend/app/llm/fixture_adapter.py` -- `FixtureExtractor`: raise its failures with `model="fixture"` (AD-7: demo model is `"fixture"`).
- `backend/app/llm/unconfigured.py` -- placeholder to delete; referenced by `app/main.py` L17/L57, `tests/test_api.py` L16/L87/L367-376, `tests/test_port.py` L14/L233-236.
- `backend/app/analysis/pipeline.py` -- `_failed()` (L38-48): take `model` from `ExtractionFailed.model` when present (like `usage`).
- `backend/app/main.py` -- `_extractor(demo)` (L56-57) → build `AnthropicExtractor(api_key=settings.anthropic_api_key.strip(), model=settings.anthropic_model)` in real mode.
- `backend/app/config.py` -- `Settings.anthropic_model` default `claude-opus-5-5`; blank value must fall back to the default.
- `backend/app/api/routes.py` -- `_log()` already writes `model`, `tokens`, `error`, `reason`; no change expected.
- `backend/pyproject.toml` -- import-linter contract "Only app.llm may import anthropic": `app.main` now imports the adapter, so the chain `app.main → app.llm.anthropic_adapter → anthropic` is indirect. Add `allow_indirect_imports = true` to that contract only (the rule in AD-1/AR3 is about direct imports; the layers contract still holds).
- `backend/tests/conftest.py` -- autouse `_block_real_anthropic_client` patches `anthropic.Anthropic.__init__`; add a non-autouse fixture that replaces `app.llm.anthropic_adapter.Anthropic` with a recording fake (records kwargs and `beta.messages.parse` calls, returns a configured response or raises a configured exception).
- `backend/tests/test_api.py`, `backend/tests/test_status.py` -- build real-mode apps via `create_app(Settings(anthropic_api_key="sk-test"))`; they need the fake fixture (e.g. module `pytestmark = pytest.mark.usefixtures(...)`).
- `backend/tests/test_pipeline.py` L169-176 -- expects `out.model is None` on fixture failure; becomes `"fixture"`.
- `backend/tests/fixtures/*.json` -- envelope texts (valid, fabricated quote, invalid variants) reusable as mocked response text.
- SDK reference (read-only): `.venv/Lib/site-packages/anthropic/_exceptions.py` (`APITimeoutError` subclasses `APIConnectionError`; check it first), `lib/_parse/_response.py` `parse_text` (raises pydantic `ValidationError` on bad JSON inside `parse()`).
- `.env.example` -- already documents `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`; make the model line say it defaults to `claude-opus-5-5` when missing.

## Tasks & Acceptance

**Execution:**
- `backend/app/llm/port.py` -- add `model` keyword to `ExtractionFailed` -- lets failures log the model.
- `backend/app/llm/prompt.py` (new) -- `SYSTEM_PROMPT` constant with the AD-8 rules: all requirements in the ad's order (an extra one is better than a missing one), type from the ad's words (must/should, unmarked = should), either-or = one requirement, status definitions met/partial/missing, quotes copied verbatim character for character from the CV for met/partial and `null` for missing, short hint for partial/missing that points at existing CV content (no rewritten sentences, no new experience), `hint: null` for met, language rule (English only when both texts are English, otherwise Norwegian), never numbers/scores, never user-facing messages. Also `build_user_message(cv, annonse)` wrapping both texts in clear tags -- story 2.2 tunes it.
- `backend/app/llm/anthropic_adapter.py` (new) -- `AnthropicExtractor(api_key, model, client=None)`: builds the client in `__init__` when none is given; `extract()` does the call above and maps errors per the matrix; no retries -- the real adapter.
- `backend/app/llm/fixture_adapter.py` -- pass `model="fixture"` on every `ExtractionFailed` -- consistent failure logs.
- `backend/app/llm/unconfigured.py` -- delete.
- `backend/app/analysis/pipeline.py` -- `_failed` uses `e.model` -- failure log shows model.
- `backend/app/config.py` -- blank `ANTHROPIC_MODEL` → default.
- `backend/app/main.py` -- real mode builds `AnthropicExtractor` -- wiring.
- `backend/pyproject.toml` -- `allow_indirect_imports = true` on the anthropic contract -- see Code Map.
- `.env.example` -- clarify model default.
- `backend/tests/conftest.py` -- add the fake-client fixture; keep the autouse guard.
- `backend/tests/test_anthropic_adapter.py` (new) -- with the fake client: constructor kwargs, exact `parse` kwargs (including no `format` in `output_config`, user message contains cv and annonse, `system` is `SYSTEM_PROMPT`), default/override/blank model, happy path (order, model, usage), every matrix error case, exactly one call on timeout, `ExtractionFailed.model` set, and that constructing `AnthropicExtractor` without the fake fails through the autouse guard.
- `backend/tests/test_api.py` -- replace Unconfigured tests: real-mode app holds `AnthropicExtractor`; through `POST /api/analyze` with the fake client: result with `downgraded: true` for a fabricated quote, `analysis_failed` for timeout / api_error / refusal / stop_reason / invalid; failure log line has the model, `error`, `reason` and no CV/annonse/exception text.
- `backend/tests/test_status.py`, `backend/tests/test_port.py`, `backend/tests/test_pipeline.py` -- adapt to the above (fake fixture, removed Unconfigured test, fixture failure model).
- `backend/tests/test_prompt.py` (new) -- prompt mentions verbatim quotes, order, must/should words, either-or, language rule, and asks for no score/points.

**Acceptance Criteria:**
- Given a non-blank key, when `create_app` runs, then `app.state.extractor` is an `AnthropicExtractor`, `app.state.demo` is `False`, and the key never appears in stdout.
- Given `ANTHROPIC_API_KEY=""`, when `cd backend && uv run pytest -q` runs, then all tests pass with no network call and the import-linter test reports `Contracts: 3 kept, 0 broken.`
- Given the frontend is unchanged, when the frontend checks and `npx playwright test` run, then all pass (demo flow, «Klarte ikke å analysere, prøv igjen» and «Fant ikke belegg i CV-en for dette kravet» already covered).
- Given the real key in `.env` (manual, at most two real calls, fictional example texts), when the backend runs in real mode and `/api/analyze` gets the example CV and ad, then `/api/status` says `demo: false` and the answer is `outcome: "result"` with requirements; with an invalid key the answer is `analysis_failed`. Tokens and cost are noted without any text.

## Spec Change Log

## Review Triage Log

### 2026-11-30 — Review pass
- verdicts: 32 findings — high 0, medium 12, low 13, false 3, maybe-false 4
- findings:
  - `[medium]` `[defer]` (blind) SDK validates JSON inside parse(), so stop_reason/refusal are not seen and usage is lost on truncation — real (lib/_parse/_response.py); call shape fixed by AD-8/AC; deferred to 2.4 with a with_raw_response suggestion.
  - `[medium]` `[patch]` (blind) allow_indirect_imports weakens the anthropic contract for every module — replaced with ignore_imports for the single edge app.main -> app.llm.anthropic_adapter.
  - `[low]` `[patch]` (blind) contract change logged as (event) not (decision) in the memlog — moved to its own (decision) line.
  - `[medium]` `[defer]` (blind) timeout=60.0 is per phase, not total — httpx semantics; the time budget is story 2.3.
  - `[maybe-false]` `[defer]` (blind) usage not summed over fallback; cache tokens ignored — cache part does not apply (no caching used); fallback summation needs a real fallback response to settle.
  - `[low]` `[patch]` (blind) prompt says nothing about ads without requirements — added the empty-list rule and a test.
  - `[low]` `[reject]` (blind) `</cv>`/`<job_ad>` in input can shift tag boundaries — user's own text, system prompt treats both as data; escaping adds logic for an unlikely case.
  - `[low]` `[patch]` (blind) log test passes only because fake and setting share the model name — fake response now uses claude-opus-5-5-fallback and the log asserts it.
  - `[low]` `[patch]` (blind) no API-level test for a pydantic ValidationError from parse — added a _FAILURES case (plus plain AnthropicError).
  - `[low]` `[reject]` (blind) tests import httpx2, a transitive dependency — pinned through anthropic==2.9.0 and uv.lock; no harm in practice.
  - `[low]` `[reject]` (blind) key stripped twice; client typed Any — harmless defensive duplication, no named harm.
  - `[medium]` `[patch]` (blind) unknown SDK exceptions bypass the mapping and log model null — added except anthropic.AnthropicError -> api_error with model; non-SDK errors still go to the pipeline's catch-all.
  - `[medium]` `[patch]` (verification-gap) import contract no longer catches indirect anthropic imports from analysis/api — same fix as the ignore_imports patch.
  - `[low]` `[reject]` (intent) SDK call shape only checked against a fake — the autouse guard forbids real clients in tests by design; the real call was verified by an offline mock-transport script and the smoke test.
  - `[maybe-false]` `[defer]` (intent) usage "summed over fallback" not shown — grouped with the fallback-usage deferral.
  - `[false]` `[reject]` (intent) frontend messages not exercised — frontend is unchanged and its vitest + Playwright suites (analysis_failed message, downgraded item) ran and passed.
  - `[low]` `[reject]` (intent) manual UI check without demo markers not recorded — banner and markers follow /api/status demo:false, verified in the smoke test; left as an open manual point.
  - `[false]` `[reject]` (intent) fixture failure path now logs model "fixture" — intended by AD-7 (demo model is "fixture"); user-facing behaviour unchanged.
  - `[medium]` `[patch]` (intent) import boundary weakened — same fix as the ignore_imports patch.
  - `[false]` `[reject]` (intent) exception logging might mean the SDK class name — AC requires type(e).__name__ and never str(e); the log carries ExtractionFailed plus reason and no message text.
  - `[low]` `[reject]` (intent) no-retry only checked on the fake — max_retries=0 asserted on the constructor and one call counted; real retry behaviour cannot be tested without network.
  - `[medium]` `[defer]` (edge) max_tokens/refusal come back as ValidationError -> invalid — grouped with the SDK-ordering deferral.
  - `[medium]` `[defer]` (edge) usage lost when parse() raises ValidationError — grouped with the SDK-ordering deferral.
  - `[maybe-false]` `[patch]` (edge) declined model's text before a fallback block breaks the joined text — adapter now parses only the last text block.
  - `[low]` `[patch]` (edge) join path unreachable with the real SDK (validates per block) — replaced by last-text-block; tests updated.
  - `[medium]` `[patch]` (edge) non-APIError AnthropicError propagates unmapped — same fix as the AnthropicError patch.
  - `[low]` `[reject]` (edge) APIResponseValidationError logged as api_error rather than invalid — rare; both give analysis_failed; an extra branch is not worth it.
  - `[low]` `[reject]` (edge) tag break-out in build_user_message — same reasoning as the blind finding.
  - `[medium]` `[patch]` (edge) allow_indirect_imports applies to all source modules — same fix as the ignore_imports patch.
  - `[maybe-false]` `[defer]` (edge) usage.iterations not summed — grouped with the fallback-usage deferral.
  - `[medium]` `[defer]` (edge) refusal/truncation claims hold only with the fake — grouped with the SDK-ordering deferral.
  - `[medium]` `[patch]` (edge) some failure logs still show model null — same fix as the AnthropicError patch.

## Design Notes

- **SDK parses before we see `stop_reason`.** `beta.messages.parse` runs `parse_text` → `TypeAdapter(ExtractionResult).validate_json(text)` inside the call, so a truncated (`max_tokens`) or refusal text that is not valid JSON raises pydantic `ValidationError` from `parse()` itself; the adapter maps that to `invalid` without usage. The `stop_reason` and `refusal` branches still apply whenever a response object comes back (mock tests, or valid JSON with a non-`end_turn` stop). Both paths give `analysis_failed`; only the log reason differs. Not worked around here, because AD-8 fixes the `parse` + `output_format` call.
- **Testing the wiring without a real client:** the fake replaces the name `Anthropic` inside `app.llm.anthropic_adapter` (import it as `from anthropic import Anthropic`), so the global guard on `anthropic.Anthropic.__init__` keeps catching any accidental real construction.
- Error mapping order: `APITimeoutError` → `timeout`; then `anthropic.APIError` (covers status errors and connection errors) → `api_error`; `pydantic.ValidationError` → `invalid`. Anything else propagates and the pipeline already turns it into `analysis_failed`.

## Verification

**Commands:**
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass.
- `cd backend && uv run ruff check . && uv run ruff format --check .` -- expected: clean.
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- expected: clean (contract unchanged).
- `cd frontend && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd frontend && npx playwright test` -- expected: all pass.
- After the run: nothing listens on 3000 or 8000.

**Manual checks:**
- Real smoke test (budget 0.20 USD, ≤2 calls): start the backend in real mode, `GET /api/status` → `demo: false`; `POST /api/analyze` with the example CV/ad → `outcome: "result"`; record model, input/output tokens, cost (input × $4/MTok + output × $20/MTok for Opus 5.5) and duration, never text. Invalid key via `Settings(anthropic_api_key=<fake>)` → `analysis_failed` (401, no tokens billed).

## Auto Run Result

Status: done

**Summary:** Real mode now calls Claude. `AnthropicExtractor` (`backend/app/llm/anthropic_adapter.py`) makes one `client.beta.messages.parse` call exactly as AD-8 says (`output_format=ExtractionResult`, `output_config={"effort": "medium"}` without `format`, fallback beta, no retries, 60 s). It maps every failure to one `ExtractionFailed` reason: timeout, api_error (all SDK errors), refusal, stop_reason or invalid. The last text block goes through the shared `parse_extraction`; `model` comes from the response and `usage` from its top-level tokens. A first system prompt with the AD-8 rules is in `llm/prompt.py`. The app factory wires the adapter when the key is non-blank. `ExtractionFailed` now carries an optional `model`, so failure log lines show the model instead of `null`. `UnconfiguredExtractor` is gone. SDK check: anthropic 2.9.0 merges the deprecated `output_format` into `output_config.format` and raises only when both are given, so the AD-8 call stays as it is.

**Files:**
- `backend/app/llm/anthropic_adapter.py` (new) -- the adapter and its tuning constants.
- `backend/app/llm/prompt.py` (new) -- `SYSTEM_PROMPT` and `build_user_message`.
- `backend/app/llm/port.py` -- `ExtractionFailed(..., *, model=None)`.
- `backend/app/llm/fixture_adapter.py` -- failures carry `model="fixture"`.
- `backend/app/llm/unconfigured.py` -- deleted.
- `backend/app/analysis/pipeline.py` -- `_failed` takes the model from the error.
- `backend/app/config.py` -- blank `ANTHROPIC_MODEL` falls back to `claude-opus-5-5`.
- `backend/app/main.py` -- real mode builds `AnthropicExtractor`.
- `backend/pyproject.toml` -- `ignore_imports` for the single wiring edge `app.main -> app.llm.anthropic_adapter`.
- `.env.example` -- documents the model default.
- `backend/tests/conftest.py` -- `fake_anthropic` fixture and `fake_response`; the autouse guard stays.
- `backend/tests/test_anthropic_adapter.py`, `test_prompt.py` (new); `test_api.py`, `test_status.py`, `test_port.py`, `test_pipeline.py` -- adapted and extended.
- `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/.memlog.md` -- smoke-test (event) and import-linter (decision) lines.
- `.docs/implementation-artifacts/epic-2-context.md` (new) -- compiled epic 2 context.

**Review findings:** 32 findings (high 0, medium 12, low 13, false 3, maybe-false 4). Patched: import-linter exemption narrowed to one edge (medium); unmapped `AnthropicError` -> api_error with model (medium); last text block instead of join (maybe-false/low); memlog (decision) line, empty-list prompt rule, log test with a distinct response model, API test for SDK ValidationError (low). Deferred: SDK-side validation hides stop_reason/usage (medium, story 2.4); per-phase timeout (medium, story 2.3); usage over fallback (medium, unverified). Rejected with reasons in the triage log: tag break-out (x2), httpx2 transitive import, double strip, SDK shape only on fake, manual UI check, no-retry on fake, APIResponseValidationError mapping (low); frontend not exercised, fixture model change, SDK class name logging (false).

**Follow-up review recommended:** true -- two medium entries were patched (patched by verdict: high 0, medium 2, low 5, maybe-false 1). Unverified risk: the last-text-block choice and the `AnthropicError` mapping are exercised only with fakes, never against a real server-side fallback response.

**Verification:**
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 343 passed.
- `uv run ruff check . && uv run ruff format --check .` -- clean; `lint-imports` -- Contracts: 3 kept, 0 broken.
- `export_openapi.py` + `npm run gen:api` + `git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- clean (contract unchanged).
- `cd frontend && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- clean, 216 tests passed.
- `cd frontend && npx playwright test` -- 22 passed; ports 3000/8000 free afterwards.
- Manual smoke test (fictional example CV/ad): real key -> `/api/status` demo false, `outcome: "result"`, 8 requirements, model claude-opus-5-5, 2202 input + 1140 output tokens (about 0.032 USD), 11.0 s. Invalid key -> `analysis_failed`, reason api_error, no tokens. The real-mode UI (no banner or markers) was not opened in a browser.

**Residual risks:** see the deferred list (SDK-side validation and usage, timeout semantics, fallback usage). Importing `app.main` with a real key in `.env` builds a client at import time (no network call).
