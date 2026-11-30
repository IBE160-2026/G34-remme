---
title: 'Story 2.4: Kostnad og tokens per analyse'
type: 'feature'
baseline_revision: '64375fd3cdae6b8e814c8a31b1a6500a8cd65cc6'
created: '2026-11-30'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
warnings: ['oversized']
deferred:
  - summary: >-
      The successful worst-case run at the shipped settings (7000/low) has no saved answer, requirement count, downgrade count or usage.iterations breakdown.
    evidence: |-
      The measurement script crashed after the route log line of call 2, so only outcome result, tokens, cost and time were recorded. smoke_worst_case.json holds call 1 (6000/medium, max_tokens). A third real call could cost up to about 0.20 USD (15k in + 7000 out), which with 0.312 USD spent would pass the story's 0.50 USD cap, so it was not run. Settle it with one recorded worst-case call in Story 3.2/3.3.
    location: >-
      backend/tests/fixtures/smoke_worst_case.json
    severity: medium
  - summary: >-
      effort low (changed from medium to fit the worst case under 2 kr) is not quality-checked against the test set.
    evidence: |-
      Story 2.2 tuned the prompt at effort medium; low was chosen only because 6000/medium hit max_tokens on the 40-requirement worst case and medium with more tokens would pass 2 kr. Story 3.3 owns the final effort/max_tokens choice.
    location: >-
      backend/app/llm/anthropic_adapter.py
    severity: medium
  - summary: >-
      The 2 kr cap is not a hard bound: input tokens per 15 000 characters vary with the text, and a fallback to Opus 5 or Opus 4.8 ($5/$25) cannot have its max_tokens capped with fallbacks="default".
    evidence: |-
      The fictional Norwegian pair gave 14 966 input tokens; denser text (digits, URLs, other scripts) gives more. A full 7000-token fallback answer after a declined hop costs about 2.4 kr. Recorded as an (assumption) in the memlog; pre-existing in AD-8/AD-14. Settle in Story 3.3 (e.g. array-form fallbacks with per-entry max_tokens).
    location: >-
      backend/app/llm/anthropic_adapter.py
    severity: medium
  - summary: >-
      Fallback handling (iterations, fallback block, declined-hop text) is tested only with fakes; no real fallback response has been seen.
    evidence: |-
      Real call 1 had one message iteration without a model name and no fallback. Triggering a real refusal fallback is not possible with legitimate CV data. Open issue from Story 2.1 stays open.
    location: >-
      backend/app/llm/anthropic_adapter.py
    severity: low
---

<intent-contract>

## Intent

**Problem:** The analysis log line has `model` and `tokens` but no computed cost, and the tokens are often missing or wrong exactly when they matter. `client.beta.messages.parse()` validates every text block inside the SDK, so a `max_tokens` cut, a mid-output refusal or a declined fallback hop's text raises pydantic `ValidationError` → `invalid` with no usage and the configured model. With server-side fallback, top-level `usage` covers only the attempt that produced the message (claude-api skill, refusal section: "`usage.iterations` is the per-attempt source of truth"), so a declined hop's billed tokens are lost. A call abandoned at the 60 s deadline may still finish and be billed, but nothing is logged. The worst case (15 000 characters per field) has never been measured.

**Approach:** Call `client.beta.messages.create` with the same request body (structured output via `output_config.format`) and validate the answer only with `parse_extraction`, so every answered call carries usage and the answering model. Sum usage over `usage.iterations` per model and price it with constants kept in one backend module. Log tokens and cost in the existing JSON line, and log one extra content-free line when an abandoned call finishes late. Then measure the worst case once against real Claude with fictional texts and record the result.

## Boundaries & Constraints

**Always:**
- The request on the wire stays the same as in 2.1–2.3: model, `max_tokens`, system prompt, user message, `betas=["server-side-fallback-2026-07-01"]`, `fallbacks="default"`, and `output_config` = `{"effort": EFFORT, "format": <the JSON-schema format the SDK built from ExtractionResult>}`. Build the format with the public `anthropic.transform_schema(ExtractionResult)` as `{"type": "json_schema", "schema": ...}`, and prove in a test that it equals the SDK's own `anthropic.lib._parse._transform.to_json_output_format(ExtractionResult)` (test-only import).
- Failure mapping is unchanged: `stop_reason == "refusal"` → `refusal`; any other non-`end_turn` → `stop_reason`; bad answer text → `invalid`; SDK errors as before. Every failure that has a response carries `usage` and the response's model. Keep the defensive `except ValidationError` → `invalid`.
- The answer is the last text block after the last `fallback` content block (or the last text block when there is no `fallback` block). A declined hop's text before the `fallback` block is ignored.
- Usage: when `response.usage.iterations` is a non-empty list, `Usage.input_tokens`/`output_tokens` are the sums over the `message` and `fallback_message` entries, and `by_model` holds one part per entry (entry `model`, or the configured model when the entry has none). Otherwise use top-level `usage` with `by_model = ()`. Other entry types are ignored. Cache token fields are not priced (the app does not use prompt caching).
- Prices and exchange rate live only in `backend/app/llm/pricing.py`: USD per million tokens (input, output): `claude-opus-5-5` (4, 20), `claude-opus-5` (5, 25), `claude-opus-4-8` (5, 25) (the last two are the permitted fallback targets for Opus 5.5); `USD_TO_NOK = 9.61`. Cost is computed per `by_model` part, otherwise on the totals with the extraction's model. Any unknown model (including `"fixture"`) gives cost `null`: never estimated.
- Log line (route `_log`): adds `"cost": {"usd": float|null, "nok": float|null}` (USD rounded to 6 decimals, NOK to 4). Demo mode: `model` `"fixture"`, tokens and cost all `null`. Never `cv`, `annonse`, quotes, hints, requirement text or model output.
- The real-Claude measurement uses only fictional texts, runs from a script outside the repo, and spends at most 0.45 USD in total for the story (at most 3 real calls). Stop before a call that could pass that total (worst case per call ≈ 0.17 USD at `max_tokens` 6000). Each call is recorded with tokens, cost, time and outcome, never text.
- LF line endings. Messages in memlog and results file in Norwegian, like the existing memlog.

**Never:**
- No change to the API contract, `openapi.json`, frontend code, the prompt, `TIMEOUT_SECONDS`/`DEADLINE_SECONDS`, or retries (none).
- No real Claude calls from tests; no key or `.env` content printed or committed; no helper script in the repo.
- No Sonnet pricing or comparison (memlog 2026-11-17: only Opus 5.5).
- Do not price cache tokens or invent prices for unknown models.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Normal result | `end_turn`, valid JSON, usage 1200/300, no iterations, model opus-5-5 | `result`; log tokens 1200/300, cost usd 0.0108, nok 0.1038 | — |
| Cost constant | 12 000 in + 6 000 out on opus-5-5 | usd 0.168, nok ≈ 1.61 (1.6145) | — |
| `max_tokens` cut | `stop_reason: max_tokens`, truncated JSON text, usage set | `analysis_failed`, reason `stop_reason`, tokens and cost logged, model from response | — |
| Refusal mid-output | `stop_reason: refusal`, partial text | reason `refusal`, tokens and cost logged | — |
| Invalid answer | `end_turn`, non-JSON text | reason `invalid`, tokens and cost logged | — |
| Fallback served | content: declined text, `fallback` block, valid JSON; iterations: `message` opus-5-5 1000/200 + `fallback_message` opus-5 1100/400 | `result`; model = response model; tokens 2100/600; cost = opus-5-5 part + opus-5 part | — |
| Unknown model | usage set, model not in price table (e.g. `ANTHROPIC_MODEL` override) | tokens logged, cost `{usd: null, nok: null}` | — |
| Demo | fixture adapter | model `fixture`, tokens null, cost null | — |
| No usage | SDK error / timeout | tokens null, cost null | — |
| Abandoned call | deadline passes, the call later returns a response | route answers `analysis_failed` (timeout) as before; later one extra line `{"event": "abandoned_call", "model", "tokens", "cost"}` | late exception → no extra line |

</intent-contract>

## Code Map

- `backend/app/llm/anthropic_adapter.py` -- `extract()` calls `self._client.beta.messages.parse(... output_format=ExtractionResult, output_config={"effort": EFFORT} ...)` inside `_call_with_deadline`; `_usage()` reads only top-level usage; `texts[-1]` picks the answer. `_call_with_deadline` (daemon thread + `threading.Event`) abandons the call silently on expiry. Constants `MAX_TOKENS=6000`, `EFFORT="medium"` live here.
- `backend/.venv/Lib/site-packages/anthropic/resources/beta/messages/messages.py` L1485-1610 (read-only) -- `parse()` merges `output_format` into `output_config.format` via `to_json_output_format` and installs a `post_parser` that runs `parse_beta_response`, which calls `TypeAdapter(...).validate_json` on every text block (`lib/_parse/_response.py` L15-46): that is where `ValidationError` comes from. `create()` accepts the same `fallbacks`, `betas`, `output_config` without a post-parser. `anthropic.transform_schema` is public (`anthropic/__init__.py` L83).
- `backend/.venv/Lib/site-packages/anthropic/types/beta/beta_usage.py`, `beta_message_iteration_usage.py` (`type: "message"`, optional `model`), `beta_fallback_message_iteration_usage.py` (`type: "fallback_message"`, `model`) -- iteration entry shapes.
- `backend/app/llm/port.py` -- `Usage(input_tokens, output_tokens)` frozen slots dataclass; add `ModelUsage(model, input_tokens, output_tokens)` and `Usage.by_model: tuple[ModelUsage, ...] = ()` (default keeps existing `Usage(a, b)` equality).
- `backend/app/llm/pricing.py` (new) -- price table, `USD_TO_NOK`, a cost function `(usage, model) -> usd | None`, and a helper building the `tokens`/`cost` log fields, shared by the route and the adapter's late line. Must not import `anthropic` (it is imported by `app.api`; import-linter forbids indirect `anthropic` imports).
- `backend/app/api/routes.py` `_log` L40-60 -- add `cost` via the pricing helper; `model` already comes from `AnalysisOutcome`.
- `backend/app/analysis/pipeline.py` -- already forwards `ExtractionFailed.usage`/`model` into `AnalysisOutcome`; read-only.
- `backend/app/main.py` -- configures the `app` logger to stdout; read-only. The adapter logs its late line on `logging.getLogger("app")`.
- `backend/tests/conftest.py` -- `FakeAnthropic` exposes `beta.messages.parse` and runs `parse_beta_response` for real `BetaMessage`s; switch it to `beta.messages.create` returning the response as is (drop the `parse_beta_response` import). `fake_response()` builds a SimpleNamespace message; extend it with optional `iterations`.
- `backend/tests/test_anthropic_adapter.py` -- `test_parse_kwargs` L67 pins `output_format`; `test_fallback_with_declined_text_is_invalid` L199 pins the old SDK-side failure (now must succeed); `test_last_text_block_invalid_is_invalid` L225; `_beta_message` L159 and `_FALLBACK_BLOCK` L174 are reusable.
- `backend/tests/test_api.py` -- `_FAILURES` L227 and `test_real_mode_failures_are_analysis_failed` L242; `test_log_line_for_demo_result` L431 pins the key set `{"event","outcome","duration_ms","model","tokens"}`; `test_log_line_with_usage` L495; `test_slow_sdk_answers_analysis_failed_at_the_deadline` L285 shows the shrunk-deadline pattern.
- `backend/tests/test_smoke_fixtures.py` + `backend/tests/fixtures/smoke/` -- pattern for recorded real answers replayed through `analyze(demo=False, FixtureExtractor(...))`.
- `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/.memlog.md` -- append-only, Norwegian; AD-8 in `ARCHITECTURE-SPINE.md` L131-140 names `parse` (spine itself not edited; the memlog decision records the change).
- `.docs/implementation-artifacts/epic-2-context.md` -- "SDK-kall" and "Logging per analyse" bullets describe `parse` and the log line.
- `.env` (root) -- holds `ANTHROPIC_API_KEY`; `Settings()` reads it. Only the measurement script may use it.

## Tasks & Acceptance

**Execution:**
- `backend/app/llm/port.py` -- add `ModelUsage` and `Usage.by_model`.
- `backend/app/llm/pricing.py` -- new module per the Always rules (constants, cost, log-field helper).
- `backend/app/llm/anthropic_adapter.py` -- switch to `beta.messages.create` with the explicit `output_config.format`; answer = last text after the last `fallback` block; `_usage(response, configured_model)` with iterations; `_call_with_deadline` gets an optional late-result callback, race-free (a lock decides "returned in time" vs "abandoned"), and the extractor uses it to log `{"event": "abandoned_call", "model", "tokens", "cost"}` once when an abandoned call returns a response. Update the module docstring (no longer `parse`).
- `backend/app/api/routes.py` -- `cost` in the log line.
- `backend/tests/conftest.py` -- fake `create` (keep `delay`, `error`, `calls`, `instances`), `fake_response(..., iterations=None)`.
- `backend/tests/test_pricing.py` (new) -- constants; 12 000/6 000 → 0.168 USD and 1.61 kr (rounded to 2); per-model parts summed; unknown model and `"fixture"` → `None`; usage `None` → `None`.
- `backend/tests/test_anthropic_adapter.py` -- request kwargs pinned (no `output_format`; `output_config` equals `{"effort": "medium", **format}` and the format equals the SDK's `to_json_output_format`); every matrix adapter row (max_tokens, refusal, invalid with usage and response model; fallback served with declined text; iterations summed per model; no iterations → `by_model == ()`); the abandoned-call line (shrunk deadline, slow fake, line appears within ~2 s, no content; late exception → no line).
- `backend/tests/test_api.py` -- log tests: key set now includes `cost`; demo cost null; failures with usage log cost; fallback iterations logged as totals with summed cost; unknown model → cost null; the no-content check with known fixture strings stays.
- `backend/tests/fixtures/worst_case/cv.txt`, `annonse.txt` (new) -- fictional Norwegian texts, each 14 900–15 000 characters (≤ `MAX_CHARS`). CV: invented person and employers. Ad: a long, realistic trainee/developer ad with company prose and about 35–40 explicit requirements (must and should wording mixed). No real people, companies or personal data.
- `C:\Users\Yvonne\AppData\Local\Temp\claude\cea3329e32b00701\6f8d152f-ebf4-43d8-b674-e968d4a864af\scratchpad\measure_worst_case.py` (outside the repo; run with `uv run --project backend python <path>` after all code changes pass the tests) -- runs `POST /api/analyze` once through `create_app(Settings())` + `TestClient` with the worst-case pair, wrapping the real client so the raw response is captured. Prints only: log line, `stop_reason`, response model, iteration entries (type/model/tokens), duration, requirement count, downgraded count, cost. Saves the envelope `{"stop_reason", "text"}` to `backend/tests/fixtures/smoke_worst_case.json`.
- If the worst case ends in `max_tokens`, costs over 2 kr or takes over 60 s: change `MAX_TOKENS` and/or `EFFORT` in the adapter (keep `MAX_TOKENS` ≤ 8000 so 12k in + out stays under 2 kr on Opus 5.5), re-run once within the budget, update the 2.1 constant tests, and add a memlog `(decision)` with old and new values and the reason. If no change is needed, record that 6000/medium holds.
- `backend/tests/test_smoke_fixtures.py` -- add the worst-case envelope: replay through `analyze` and assert the recorded outcome (`result` with all quotes passing or downgrades counted, or the failure outcome actually recorded).
- `.docs/testset-results/2026-11-30-claude-opus-5-5.md` (new) -- Norwegian table per real call: date, purpose, characters per field, model, effort, `max_tokens`, `stop_reason`, outcome, requirement count, tokens in/out, USD, NOK, seconds. No text.
- `.memlog.md` -- append: `(decision)` create instead of parse (why: SDK validation hid usage/model on max_tokens, refusal and declined fallback text; same wire body; AD-8 otherwise unchanged); `(decision)` cost from `usage.iterations` per model with price table incl. fallback targets; `(decision)` abandoned-call line; `(event)` worst-case measurement with numbers; any max_tokens/effort change.
- `.docs/implementation-artifacts/epic-2-context.md` -- update the "SDK-kall", "Logging per analyse" and "Målt så langt" bullets to the new state.

**Acceptance Criteria:**
- Given `AnthropicExtractor` with a mocked SDK returning usage, when `POST /api/analyze` finishes, then stdout has exactly one `analysis` JSON line with `outcome`, `duration_ms`, `model`, `tokens {input, output}` and `cost {usd, nok}`, and none of the known fixture strings (CV lines, ad, quotes, hints, requirement text).
- Given any `ExtractionFailed` with usage, when the line is written, then `outcome` is `analysis_failed` and tokens and cost are set; without usage both are `null`.
- Given the fictional worst-case pair, when it runs once against real Claude with the final `max_tokens`/effort, then `stop_reason` is `end_turn`, the answer passes `parse_extraction`, cost is under 2 kr and time under 60 s, and the numbers are in the results file and the memlog.
- Given the default suites, when `ANTHROPIC_API_KEY= uv run pytest -q`, ruff, lint-imports, `npm test` and `npx playwright test` run, then all pass with no network calls.

## Spec Change Log

## Review Triage Log

### 2026-11-30 — Review pass
- verdicts: 31 findings — high 0, medium 7, low 19, false 5, maybe-false 0
- findings:
  - `[medium]` `[defer]` (blind) worst-case run at the shipped 7000/low settings has no saved answer, requirement or downgrade count — real; a third call could pass the 0.50 USD cap (0.312 spent + up to 0.20), so deferred to 3.2/3.3 (see `deferred`).
  - `[low]` `[reject]` (blind) spec text (≤ 8000, 12k input, medium) and empty Spec Change Log are stale — the fix edits this build's spec; the true values are in the memlog, results file and Auto Run Result.
  - `[low]` `[patch]` (blind) `test_worst_case_budget_on_opus_5_5` names the AD-8 example as the worst case — renamed `test_ad8_example_constant_12000_in_6000_out`, assertions unchanged.
  - `[medium]` `[defer]` (blind) under-2 kr guard assumes 15k input tokens and ignores fallback prices — real and pre-existing in AD-8/AD-14; recorded as memlog (assumption), deferred to 3.3.
  - `[low]` `[patch]` (blind) `RESPONSE_MODEL` equal to the configured model hides the response-model check in the route failure test — set to `claude-opus-5`, expected cost 0.0135 USD / 0.1297 kr.
  - `[low]` `[reject]` (blind) exact-match price lookup gives null for snapshot ids — canonical ids are bare (`claude-opus-5`); a null cost is visible next to the logged model; normalization adds guessing, which the spec forbids.
  - `[low]` `[reject]` (blind) one malformed iteration entry drops all usage — the API always sends integer token fields; a guard adds a branch for an unseen case.
  - `[low]` `[reject]` (blind) cache token fields are not logged — the app sends no `cache_control`, so they are 0; spec says cache tokens are not priced.
  - `[low]` `[reject]` (blind) `abandoned_call` line has no correlation id and late exceptions leave no line — single-user local app, the line follows its timeout line; a late exception has no usage to log.
  - `[low]` `[patch]` (blind) `_log_abandoned` swallowed exceptions silently — now logs `{"event": "abandoned_call_log_failed", "error": type(e).__name__}` as a warning.
  - `[low]` `[reject]` (blind) abandoned-call tests rely on sleeps — margins are 3–4x the shrunk deadline and the fixture joins workers at teardown; the race itself now has deterministic tests.
  - `[false]` `[reject]` (blind) script crash might hide an adapter shape bug — call 2 went through the adapter and route and logged outcome `result` with tokens and cost; the crash was in the script's own printing afterwards.
  - `[low]` `[reject]` (blind) worst-case replay only checks the failure — a cut-off answer is not quality evidence; quality is Epic 3's test set.
  - `[low]` `[reject]` (blind) logging split across layers and undocumented — the memlog (decision) on the abandoned-call line documents it; both use the same `app` logger that `main.py` sends to stdout.
  - `[low]` `[reject]` (edge) dated snapshot ids priced as unknown — same as the blind price-lookup row.
  - `[low]` `[reject]` (edge) malformed iteration entry nulls usage — same as the blind malformed-iteration row.
  - `[false]` `[reject]` (edge) abandoned call returning None logs a misleading line — `create` never returns None; it returns a message or raises.
  - `[low]` `[reject]` (edge) shared module-level `OUTPUT_FORMAT` could be mutated — the SDK builds a new request body when transforming params and nothing mutates it; a copy per call adds nothing observable.
  - `[low]` `[reject]` (edge) under-2 kr test would raise TypeError if the default model lost its price — it still fails loudly, which is the intent.
  - `[false]` `[reject]` (edge) iterations with only non-priced entry types fall back to top-level usage — summing zero entries would log 0 tokens for a billed call; top-level is the correct source there, and the spec says other types are ignored.
  - `[medium]` `[defer]` (edge) final-config worst case not shown to pass with a saved answer — same root cause as the first blind row.
  - `[low]` `[reject]` (edge) failures with a response may carry usage None — only with malformed usage; same as the malformed-iteration row.
  - `[medium]` `[patch]` (verification-gap) race in `_call_with_deadline` between `wait()` timing out and taking the lock was untested — added `test_call_finishing_inside_the_race_window_is_returned` (deterministic Event) and `test_call_finishing_after_abandonment_calls_on_late_once`.
  - `[low]` `[patch]` (verification-gap) `RESPONSE_MODEL` weakened the route check — same fix as the blind row.
  - `[medium]` `[defer]` (verification-gap) worst-case AC backed only by the logged outcome — same root cause as the first blind row.
  - `[false]` `[reject]` (intent) logging and cost criteria surface — matches: route stdout tested with the fake SDK, constants tested.
  - `[low]` `[defer]` (intent) fallback, refusal and iteration shapes only tested with fakes — no real fallback can be triggered with legitimate data; Story 2.1 issue stays open (see `deferred`).
  - `[low]` `[reject]` (intent) abandoned call covers only the returned branch — same as the blind abandoned-call row.
  - `[medium]` `[defer]` (intent) worst-case answer at final settings not saved — same root cause as the first blind row.
  - `[medium]` `[defer]` (intent) parse → create and effort low go beyond the adjustment clause; low's quality unassessed — create is recorded as a memlog (decision) and is how the open 2.4 issues were closed; effort quality deferred to 3.3 (see `deferred`).
  - `[false]` `[reject]` (intent) session log, issues, sprint status and commits missing — they follow after the review in separate commits, as in earlier stories.

## Design Notes

- Why `create` and not `with_raw_response.parse`: our own `parse_extraction` already validates the answer (AD-2), so the SDK's second validation only hid usage. `create` with the same `output_config.format` keeps structured output on the server side (AD-8 "no free-text parsing" still holds) and drops the deprecated `output_format`.
- Known limit, not fixed here: `fallbacks="default"` cannot cap the fallback model's `max_tokens`, and the fallback targets cost $5/$25. In theory a full 6000-token fallback after a declined hop could pass 2 kr. Refusals are rare for CV analysis; record this in the memlog and the story result as a residual risk for Story 3.3.
- Whether a decline before any output is billed is not stated in the SDK; its `message` entry is priced as reported (an upper bound), never guessed lower.

## Verification

**Commands:**
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- all pass.
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run lint-imports` -- clean, 3 contracts kept.
- `cd frontend && npm test` -- pass (unchanged frontend).
- `cd frontend && npx playwright test` -- all pass.
- `git diff --stat frontend/lib/api` -- no change to `openapi.json`/`types.gen.ts`.
- No CRLF in changed files; ports 3000/8000 free afterwards; `git status` shows no script, `.env` or key in the repo.

## Auto Run Result

Status: done

**Summary:** Every analysis log line now has `tokens {input, output}` and `cost {usd, nok}`. The adapter calls `client.beta.messages.create` with the same structured-output body instead of `parse`, so `max_tokens`, refusal and declined fallback text keep usage and the answering model. Usage is summed over `usage.iterations` per model and priced from `backend/app/llm/pricing.py` (Opus 5.5 $4/$20, fallback targets Opus 5 and Opus 4.8 $5/$25, 1 USD = 9.61 kr; unknown model → null). A call abandoned at the 60 s deadline that later returns logs one content-free `abandoned_call` line. The worst case (fictional 14 917/14 950 characters, 40 requirements) hit `max_tokens` at 6000/medium, so `MAX_TOKENS` is now 7000 and `EFFORT` `low`; the re-run gave `result` in 26 s for 1.27 kr.

**Real Claude calls (fictional texts only):**
- Call 1, 6000/medium: `max_tokens`, 14 966 in + 6 000 out, 0.179864 USD (1.73 kr), 44.4 s.
- Call 2, 7000/low: `end_turn` → `result`, 14 966 in + 3 620 out, 0.132264 USD (1.27 kr), 26.0 s.
- Total 0.312128 USD, under the story cap of 0.50 USD.

**Files changed:**
- `backend/app/llm/port.py` -- `ModelUsage`, `Usage.by_model`.
- `backend/app/llm/pricing.py` -- new: prices, rate, cost and log fields.
- `backend/app/llm/anthropic_adapter.py` -- `create`, answer after the last fallback block, iteration usage, late-call line, `MAX_TOKENS` 7000, `EFFORT` low.
- `backend/app/api/routes.py` -- `cost` in the log line.
- `backend/tests/conftest.py`, `test_anthropic_adapter.py`, `test_api.py`, `test_pricing.py` (new), `test_pipeline.py`, `test_smoke_fixtures.py` -- fake `create`, matrix, cost, race and worst-case tests.
- `backend/tests/fixtures/worst_case/cv.txt`, `annonse.txt`, `backend/tests/fixtures/smoke_worst_case.json` -- fictional worst-case pair and call 1's recorded answer.
- `.docs/testset-results/2026-11-30-claude-opus-5-5.md` -- new results table.
- `.memlog.md` -- three decisions, one event, the settings change and one assumption.
- `.docs/implementation-artifacts/epic-2-context.md` -- SDK call, logging, cost and measurement bullets.

**Review findings:** 31 findings (medium 7, low 19, false 5). Patches applied: 4 entries -- race tests (medium), test rename, `RESPONSE_MODEL`, warning in `_log_abandoned` (low). Deferred: 4 (worst-case answer at final settings, effort low quality, 2 kr not a hard bound, fallback only tested with fakes). Rejected: every other row, with its reason in the Review Triage Log.

**Follow-up review recommendation:** false. Patched this pass: high 0, medium 1, low 3.

**Verification:**
- `ANTHROPIC_API_KEY= uv run pytest -q` -- 410 passed; `ruff check`, `ruff format --check` clean; `lint-imports` 3 contracts kept.
- `npm test` -- 218 passed. `npx playwright test` -- 22 passed.
- No diff in `frontend/`; no CRLF in changed files; ports 3000/8000 free; no script, `.env` or key in the repo.

**Residual risks:** see `deferred`. Spec text still says `max_tokens` ≤ 8000 and a 12k-token worst case; the measured input was about 15k tokens, so 7000 is the ceiling that keeps Opus 5.5 under 2 kr.

