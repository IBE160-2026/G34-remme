---
title: 'Story 1.3: Analysepipeline med fixture-tilkobling og API-kontrakt'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_revision: 'c3e7afb1180a07cc08ec7d89fd7b0173942c6c4f'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The domain core (story 1.2) exists, but nothing connects CV + ad text to it: there is no LLM port, no fixture adapter, no `analyze()` pipeline, no `/api/analyze` or `/api/example`, and no generated frontend types. Demo mode and every later test must run exactly the same path as a real analysis, without network or key.

**Approach:** Add the port (`llm/port.py` with `parse_extraction`), a `FixtureExtractor`, the example fixtures, `analysis.analyze()` following AD-4, the API contract in `api/schemas.py` with the two new routes and a 422 handler, per-analysis JSON logging, OpenAPI export plus `npm run gen:api`, and pytest coverage incl. the envelope fixtures in `backend/tests/fixtures/`. Also settle the two open points from story 1.2: stray quote/hint on model output, and blank quotes.

## Boundaries & Constraints

**Always:**
- Port (`backend/app/llm/port.py`): `RequirementExtractor` protocol with `extract(cv, annonse) -> Extraction`; `Extraction(result: ExtractionResult, model: str, usage: Usage | None)`, `Usage(input_tokens, output_tokens)`; `ExtractionFailed(reason, usage=None)` with `reason ∈ {timeout, api_error, stop_reason, refusal, invalid}` (anything else → `ValueError`). `ExtractionResult` / `ExtractedRequirement` are pydantic models (story 2.1 passes `ExtractionResult` as `output_format`): `requirements: list[{text, type: must|should, status: met|partial|missing, quote: str|None, hint: str|None}]`, all five keys required, strict types, model order kept.
- `parse_extraction(text)` raises `ExtractionFailed("invalid")` for: non-JSON, non-object top level, missing `requirements` or any of the five keys, wrong types, unknown `type`/`status`, `text` blank after `strip()`, `met`/`partial` with `quote` `None` or blank after `strip()` (incl. `""`, `"   "`, `"\n\t"`), `partial`/`missing` with `hint` `None` or blank. Unknown extra keys are ignored.
- **Decision (open point a):** fields the status does not use are normalized, not rejected: `quote` on `missing` → `None`; `hint` on `met` → `None` (whatever their value). So a usable answer never becomes `analysis_failed` because of an unused field, and the AD-4 invariant table holds by construction.
- `FixtureExtractor(path)` reads only that file (UTF-8; a leading BOM → `invalid`) as envelope `{"stop_reason": str, "text": str}`; missing/unreadable file, bad JSON or wrong envelope shape → `invalid`; `stop_reason != "end_turn"` → `stop_reason`; else `parse_extraction(text)` and return `model="fixture"`, `usage=None`. Reads the file on each `extract` call.
- `analyze(cv, annonse, demo, extractor)` in `backend/app/analysis/` follows AD-4 and stops at the first outcome: `empty_input` (either field `strip()==""`) → `text_too_long` (`len(raw) > MAX_CHARS` on either field) → `demo_requires_key` (demo and texts ≠ example after `\r\n`→`\n` on both sides; extractor not called) → `analysis_failed` (`ExtractionFailed` or any unexpected exception, also from the domain) → `no_requirements` → `result` via `app.domain.evaluate`. Returns a plain outcome object (outcome, `DomainResult | None`, `model | None`, `usage | None`, `error_type | None`, `reason | None`); never a partial result.
- Example data in `backend/app/fixtures/example/` (`cv.txt`, `annonse.txt`, `response.json`; fictional, LF, UTF-8 without BOM). `response.json` holds only the model's requirements (no score/points/order/counts keys) with ≥1 `met`, ≥1 `partial`, ≥1 `missing` from the model and exactly one fabricated `met`/`partial` quote not in `cv.txt`.
- API (`backend/app/api/`): `GET /api/example` → `{"cv", "annonse"}` in demo, `404` otherwise. `POST /api/analyze` body `{cv: StrictStr, annonse: StrictStr}` → always `200` with a discriminated union on `outcome`: `{"outcome": "result", "result": AnalysisResult}` or `{"outcome": <one of the 5 others>}`; all fields required, `null` sent explicitly; `AnalysisResult` and `Requirement` exactly per the epic context field list. A `model_validator` on `Requirement` enforces the AD-4 invariant table. `422` only for wrong shape, via a custom `RequestValidationError` handler whose errors never contain `input` (or `ctx`/`url`). Mapping/validation failures after `analyze` also become `analysis_failed`. No Norwegian text in any response.
- `create_app()` injects `demo` and the extractor as two separate dependencies on `app.state`: demo → `FixtureExtractor(<backend>/app/fixtures/example/response.json)` (absolute, cwd-independent); non-demo → a placeholder `UnconfiguredExtractor` in `llm/` that raises `ExtractionFailed("api_error")` (story 2.1 replaces it). Tests swap state/settings, never a real client.
- Logging: exactly one JSON line to stdout per `/api/analyze` call via the existing `app` logger: `{"event": "analysis", "outcome", "duration_ms", "model", "tokens": {"input", "output"}}` (`model` `"fixture"` in demo when extraction ran, else `null`; token values `null` without usage); plus `"error": type(e).__name__` and, for `ExtractionFailed`, `"reason"` only when an exception occurred. Never cv, annonse, quotes, hints, requirement text or model output; never `str(e)`.
- Contract export: `backend/scripts/export_openapi.py` writes `create_app(...).openapi()` (key-less settings, no server) to `frontend/lib/api/openapi.json` (sorted keys off, `indent=2`, `ensure_ascii=False`, trailing newline). `frontend` gets devDependency `openapi-typescript@7.13.0` and script `gen:api` → `frontend/lib/api/types.gen.ts` (snake_case kept). Both files committed, not hand-edited, excluded from Prettier.
- Import-linter keeps exactly 3 contracts kept, 0 broken; only `app.llm` may import `anthropic` (nothing in this story imports it).

**Never:**
- No `AnthropicExtractor`, prompt, real Claude call, network, or reading/printing `.env` values. No frontend UI work beyond `gen:api` and the generated files. No changes to the domain formulas from story 1.2. Never modify `sprint-status.yaml`. Fixtures never contain score, points, sort order or counts.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Example, demo | exact `cv.txt`/`annonse.txt`, or with `\r\n` | `result`, `counts.downgraded == 1`, ≥1 of each status before the check | No error expected |
| Demo, edited text | one char (incl. a space) changed in either text | `demo_requires_key`; extractor not called | No error expected |
| Order | empty CV + too long ad; too long text in demo | `empty_input`; `text_too_long` (not `demo_requires_key`) | No error expected |
| Length bounds | 14 999 / 15 000 / 15 001 code points; 15 000 emoji | pass / pass / `text_too_long` / pass | No error expected |
| Stray fields | quote on `missing`, hint on `met` | parsed; normalized to `None`; result valid | No error expected |
| Blank quote | `met`/`partial` with `""`, `"   "`, `null` | — | `ExtractionFailed("invalid")` → `analysis_failed` |
| Blank hint | `partial`/`missing` with `""`, `"  "`, `null` | — | `invalid` → `analysis_failed` |
| Bad envelope | missing file, BOM, bad JSON, `stop_reason: max_tokens` | — | `invalid` / `invalid` / `invalid` / `stop_reason` → `analysis_failed` |
| Zero requirements | `{"requirements": []}` | `no_requirements` | No error expected |
| Wrong body shape | missing `annonse`, `cv: 5` | `422`, no `input` anywhere in the body | Custom handler |

</intent-contract>

## Code Map

- `backend/app/domain/__init__.py` -- public API: `Requirement` (frozen; `text,type,status,quote,hint,downgraded=False,rejected_quote=None`), `evaluate(requirements, cv) -> DomainResult` (raises `ValueError` on empty list), `DomainResult` (`match_score, potential_score, show_good_match, points_achieved, points_max, requirements: tuple[ScoredRequirement], counts`), `ScoredRequirement(requirement, points, points_max)`, `Counts(met, partial, missing: StatusCounts(must, should, total), downgraded)`. Read-only in this story.
- `backend/app/config.py` -- `MAX_CHARS = 15000`, `Settings` (`anthropic_api_key`, `anthropic_model`, `.demo` = key `strip()` empty). Reuse; do not change.
- `backend/app/main.py` -- `create_app(settings=None)`, logger `"app"` with `_StdoutHandler` (one line per record, `propagate=False`), anthropic/httpx at WARNING, startup log line; module-level `app = create_app()`. Extend with extractor wiring + 422 handler.
- `backend/app/api/routes.py` -- `router = APIRouter(prefix="/api")`, `GET /status` reads `request.app.state.demo`. Add `/example` and `/analyze`.
- `backend/app/api/schemas.py` -- has `StatusResponse`; add request/response models here only.
- `backend/app/analysis/__init__.py`, `backend/app/llm/__init__.py` -- empty packages.
- `backend/pyproject.toml` -- import-linter: layers `app.main > app.api > app.analysis > app.domain | app.llm`; `app.analysis` may import `app.llm`, `app.domain`, `app.config`; `app.api` may import `app.analysis`. Keep 3 contracts.
- `backend/tests/conftest.py` -- sets `ANTHROPIC_API_KEY=""` before importing app; autouse fixture fails on `anthropic.Anthropic(...)`. Reuse as is.
- `backend/tests/test_status.py` -- pattern: `TestClient(create_app(Settings(anthropic_api_key=...)))`, `capsys` for log lines.
- `backend/Dockerfile` -- `COPY app ./app`, so `app/fixtures/` ships in the image; `.dockerignore` excludes `tests`.
- `.gitattributes` -- already `backend/app/fixtures/** text eol=lf`. Add the same for `backend/tests/fixtures/**`.
- `frontend/package.json`, `frontend/.prettierignore` -- add `openapi-typescript` devDependency + `gen:api`; ignore `lib/api/openapi.json` and `lib/api/types.gen.ts` for Prettier.

## Tasks & Acceptance

**Execution:**
- `backend/app/llm/port.py` -- `ExtractedRequirement`, `ExtractionResult` (pydantic, strict), `Usage`, `Extraction`, `ExtractionFailed`, `RequirementExtractor` protocol, `parse_extraction` with the normalization decision -- AD-2, AD-4 step 3.
- `backend/app/llm/fixture_adapter.py` -- `FixtureExtractor(path)` -- AD-2 envelope.
- `backend/app/llm/unconfigured.py` -- `UnconfiguredExtractor` raising `ExtractionFailed("api_error")` -- non-demo placeholder until story 2.1.
- `backend/app/fixtures/example/cv.txt`, `annonse.txt`, `response.json` -- fictional Norwegian trainee ad (≈6–8 requirements, must and should) and CV; response with all statuses and exactly one fabricated quote -- demo data (AD-3, AD-9).
- `backend/app/analysis/example.py` -- `EXAMPLE_DIR`, `load_example() -> (cv, annonse)` (UTF-8, cached) and `is_example(cv, annonse)` comparing after `\r\n`→`\n` -- shared by `analyze` and `/api/example`.
- `backend/app/analysis/pipeline.py` (+ re-export in `analysis/__init__.py`) -- `AnalysisOutcome` dataclass and `analyze(...)` -- AD-4 steps 1–9.
- `backend/app/api/schemas.py` -- `AnalyzeRequest`, `StatusCountsOut`, `CountsOut`, `Requirement` (+ invariant `model_validator`), `AnalysisResult`, `ResultResponse`, `MessageResponse` (outcome literal of the 5 others), `AnalyzeResponse` (annotated union, `discriminator="outcome"`), `ExampleResponse`, and a `to_response(outcome)` mapper -- AD-5, AD-6.
- `backend/app/api/routes.py` -- `GET /api/example`, `POST /api/analyze` (timing, mapping fallback to `analysis_failed`, one log line) -- AD-6, AD-7.
- `backend/app/main.py` -- wire `app.state.extractor`, register the `RequestValidationError` handler -- AD-3, AD-7.
- `backend/scripts/export_openapi.py` -- export without server -- AD-5.
- `frontend/package.json`, `frontend/package-lock.json`, `frontend/.prettierignore`, `frontend/lib/api/openapi.json`, `frontend/lib/api/types.gen.ts` -- install with `npm install -D openapi-typescript@7.13.0`, run export and `npm run gen:api`.
- `.gitattributes` -- LF for `backend/tests/fixtures/**`.
- `backend/tests/fixtures/*.json` -- envelopes: `valid.json`, `missing_field.json`, `unknown_status.json`, `empty_quote.json`, `empty_hint.json`, `fabricated_quote.json`, `zero_requirements.json`, `stop_max_tokens.json`, `stray_fields.json`.
- `backend/tests/test_port.py` -- `parse_extraction` matrix incl. blank quote variants on met/partial, blank/None hint on partial/missing, stray-field normalization, invalid reason values, `FixtureExtractor` envelope cases (missing file, BOM, bad envelope, `max_tokens`).
- `backend/tests/test_pipeline.py` -- outcome order, length bounds, demo example (LF and CRLF) and one-char edits with a spy extractor not called, every `tests/fixtures` envelope through `analyze(demo=False)`, unexpected exception → `analysis_failed`, example response coverage (statuses, `downgraded == 1`, no score keys), LF/no-BOM check over `app/fixtures/example/*` and `tests/fixtures/*`.
- `backend/tests/test_api.py` -- `/api/example` 200/404, `/api/analyze` each outcome as 200 with exact key sets and explicit nulls, 422 without `input`, invariant validator rejects each forbidden combination, no Norwegian text in responses, log line shape and that a known CV string, quote and hint never appear in stdout, `openapi.json` equals `app.openapi()`.

**Acceptance Criteria:**
- Given the backend, when `POST /api/analyze` receives the example texts in demo mode, then the response is `200` `{"outcome": "result", "result": {...}}` whose requirements are sorted, carry `points`/`points_max`, include exactly one `downgraded: true` with `rejected_quote` set, and satisfy the invariant table.
- Given a real-mode app (non-empty key in settings), when `/api/analyze` is called with valid text, then the outcome is `analysis_failed` (placeholder extractor) and `/api/example` is `404`; no Anthropic client is constructed.
- Given `frontend/`, when `npm run gen:api` runs after the export script, then `git diff --exit-code frontend/lib/api` is clean (committed files match the contract).
- Given the backend and frontend, when the verification commands run, then all pass without a key and without network calls from tests.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 28 findings — high 0, medium 2, low 14, false 12, maybe-false 0
- findings:
  - `[low]` `[patch]` (intent-alignment) Stray-field normalization tested only up to `analyze()`, not through `POST /api/analyze` and the response `model_validator` — added `test_stray_fields_are_normalized_over_http`; passes.
  - `[false]` `[reject]` (intent-alignment) Domain still accepts an empty quote — by design (story 1.2): `parse_extraction` is the single guard and rejects `None`/`""`/whitespace on met/partial, tested at port, pipeline and HTTP level.
  - `[false]` `[reject]` (intent-alignment) An answer omitting the `quote` key on `missing` is `invalid` — the story AC explicitly makes a missing field `invalid`; structured output always sends all keys.
  - `[medium]` `[patch]` (verification-gap) API mapping of scores, points and counts not checked by value — added `test_result_numbers_match_domain_result` (compares with `DomainResult` and pins 60/80/3.0 of 5.0/counts); passes.
  - `[low]` `[reject]` (verification-gap) No automated freshness check of `types.gen.ts` against `openapi.json` — no frontend code imports the types yet; the spec's verification regenerates and diffs `lib/api`; adding a Node-side check is new machinery.
  - `[low]` `[reject]` (verification-gap other) `export_openapi.py` itself never run by a test — the staleness test compares the parsed schema; the script was run in verification and its output is byte-stable.
  - `[false]` `[reject]` (blind) `/api/example` 500s when an example file is missing — the files are committed and shipped by `COPY app ./app`; a loud failure on a broken install is correct.
  - `[low]` `[reject]` (blind) Step-2 exception path in `analyze` untested — reachable only with missing example files (see row above); a test adds monkeypatching for an unreachable path.
  - `[low]` `[reject]` (blind) `ExtractionFailed` has no `model`, so failed extractions log `model: null` — the port shape `ExtractionFailed(reason, usage=None)` is fixed by AD-2; story 2.1 owns the real adapter's logging.
  - `[false]` `[reject]` (blind) Downgraded row accepts blank `rejected_quote` — the domain sets `rejected_quote` to the original quote, which `parse_extraction` already required to be non-blank.
  - `[low]` `[reject]` (blind) Wire contract does not validate points ranges, score bounds or counts consistency — all derive from the tested domain; extra validators add branches without an observed defect.
  - `[false]` `[reject]` (blind) `to_response` drops a `result` on a message outcome — `analyze` never builds a message outcome with a result.
  - `[low]` `[reject]` (blind) No request-body size limit before `text_too_long` — local single-user app (no deploy in v1); middleware adds surface.
  - `[false]` `[reject]` (blind) `AnalyzeRequest` accepts unknown keys — the spec's 422 contract covers missing fields and non-strings only; extra keys are not a wrong shape.
  - `[medium]` `[patch]` (blind) Demo/valid result values not pinned — same root cause as the verification-gap mapping row; fixed by the same test.
  - `[low]` `[patch]` (blind) `test_message_outcomes` hard-codes `15001` — now `MAX_CHARS + 1`.
  - `[low]` `[reject]` (blind) `types.gen.ts`, lockfile and spec absent from the review patch / no freshness test — excluded from the review diff on purpose (generated / lockfile / claims file); freshness as in the verification-gap row.
  - `[low]` `[patch]` (blind) Generated contract files not pinned to LF — added `frontend/lib/api/** text eol=lf` to `.gitattributes`.
  - `[low]` `[reject]` (blind) Log test builds expected `duration_ms` from its own output and repeats `demo=True` — test-quality only; other log tests check shape and content.
  - `[low]` `[reject]` (blind) Real mode silently fails via the placeholder with `api_error` — temporary until story 2.1 per the spec; adding a startup warning is new behavior.
  - `[false]` `[reject]` (blind) Two classes named `Requirement` — the story AC names `Requirement` in `api/schemas.py`; the OpenAPI component name is part of the contract.
  - `[false]` `[reject]` (edge-case) `/api/example` 500 on missing example file — same refutation as the blind row.
  - `[false]` `[reject]` (edge-case) Extractor returning an object without `.result` escapes `analyze` — violates the port protocol; the route's catch still yields `analysis_failed`.
  - `[false]` `[reject]` (edge-case) `ExtractionFailed` from `evaluate` overwrites usage — the domain never raises `ExtractionFailed`.
  - `[low]` `[patch]` (edge-case) Deeply nested JSON raises `RecursionError` out of `parse_extraction` — now caught (and in the fixture envelope parse) as `ExtractionFailed("invalid")`; tests added.
  - `[false]` `[reject]` (edge-case) Zero-width-only input is not `empty_input` — AD-4 defines empty as `strip() == ""`; this is the specified behavior.
  - `[low]` `[reject]` (edge-case) Large bodies parsed before `text_too_long` — same as the blind body-size row.
  - `[false]` `[reject]` (edge-case) Lone CR or trimmed trailing newline in example text gives `demo_requires_key` — AD-3 specifies only `\r\n`→`\n` and otherwise char-for-char comparison.

## Design Notes

- **Stray fields (open point a):** normalizing instead of rejecting follows the intent ("a usable answer must not become `analysis_failed` without reason"): an unused quote/hint carries no information the UI shows, and the domain then sees exactly the invariant-table shape. Blank `text` is rejected because a requirement without text cannot be shown.
- **Blank quotes (open point b):** the domain accepts `""` (it is a substring of anything); `parse_extraction` is the only guard, so its tests cover `""`, spaces only and mixed whitespace for both `met` and `partial`.
- **Fixture path:** the AC names `"app/fixtures/example/response.json"`; the factory passes the same file as an absolute path built from the package location, so the app works from any cwd (tests, `fastapi dev`, Docker `WORKDIR /app`).
- **Logging at the route:** `analyze` returns `model`, `usage`, `error_type`, `reason`; the route adds `duration_ms` and logs once, so a mapping failure still yields one line with `outcome: "analysis_failed"`.

## Verification

**Commands:**
- `cd backend && uv sync --frozen && uv run ruff check && uv run ruff format --check && ANTHROPIC_API_KEY= uv run pytest` -- expected: all pass (import-linter 3 kept).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api` -- expected: no diff after commit.
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- Manual: `ANTHROPIC_API_KEY= uv run fastapi dev` in `backend/`; `curl` `/api/example`, then POST it to `/api/analyze` → `result`; stop the server.

## Auto Run Result

Status: done

**Summary:** The analysis path now runs end to end without network or key. `llm/port.py` defines the port, `parse_extraction` (blank quote/hint/text → `invalid`; stray quote on `missing` and hint on `met` normalized to `null`), and `FixtureExtractor` replays an envelope file. `analysis.analyze()` follows AD-4 and builds results with the story 1.2 domain. `POST /api/analyze` (always 200, discriminated union on `outcome`), `GET /api/example` (404 outside demo), a 422 handler without `input`, one JSON log line per analysis, the OpenAPI export and generated frontend types complete the contract. Real mode is wired to a placeholder extractor that fails with `api_error` until story 2.1.

**Files:**
- `backend/app/llm/port.py`, `fixture_adapter.py`, `unconfigured.py` -- port + `parse_extraction`, fixture adapter, real-mode placeholder.
- `backend/app/analysis/example.py`, `pipeline.py`, `__init__.py` -- example loading/demo check and `analyze()`.
- `backend/app/api/schemas.py`, `routes.py` -- contract models with invariant validator and `to_response`; `/api/example`, `/api/analyze` with logging.
- `backend/app/main.py` -- extractor wiring on `app.state`, `RequestValidationError` handler.
- `backend/app/fixtures/example/*` -- fictional CV, ad and model response (8 requirements, one fabricated quote).
- `backend/scripts/export_openapi.py` -- writes `frontend/lib/api/openapi.json` without a server.
- `backend/tests/fixtures/*.json`, `test_port.py`, `test_pipeline.py`, `test_api.py` -- envelopes and 205 new tests.
- `frontend/package.json`, `package-lock.json`, `.prettierignore`, `lib/api/openapi.json`, `lib/api/types.gen.ts` -- `openapi-typescript@7.13.0`, `gen:api`, generated contract.
- `.gitattributes` -- LF for `backend/tests/fixtures/**` and `frontend/lib/api/**`.

**Review findings:** 28 findings (high 0, medium 2, low 14, false 12). 5 patch entries applied: 1 medium (API numbers not checked by value; 2 rows, one root cause) and 4 low (stray fields over HTTP, `MAX_CHARS + 1` in a test, `RecursionError` → `invalid`, LF for generated files). Nothing deferred. All rejections and reasons are in the Review Triage Log; main ones: body-size limit and extra contract validators (local app, no observed defect), `model` in `ExtractionFailed` (port fixed by AD-2), example-file absence (files ship with the app), zero-width input and lone CR (behavior fixed by AD-3/AD-4).

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 1, low 4.

**Verification:**
- `cd backend && uv sync --frozen && uv run ruff check && uv run ruff format --check && ANTHROPIC_API_KEY= uv run pytest` -- all pass (284 tests; import-linter 3 kept).
- `uv run python scripts/export_openapi.py && npm run gen:api` -- regenerated files identical; `git diff --exit-code frontend/lib/api` clean after commit.
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- all clean (7 Vitest tests).
- Manual (implementation agent): demo server on a local port, `/api/example` posted to `/api/analyze` → `result` (score 63, potential 75, 1 downgraded), one log line with `model: "fixture"`; server stopped.
- Matrix audit: every I/O matrix row has a passing test in `test_port.py`, `test_pipeline.py` or `test_api.py`.

**Residual risks:**
- Failed extractions log `model: null`; story 2.1 may want the model name on failures.
- `types.gen.ts` freshness is checked only by regenerating and diffing, not by a test.
- With a key in `.env`, the app now runs in real mode and every analysis returns `analysis_failed` until story 2.1.
