---
title: 'Story 1.1: Skjelett som starter i demomodus'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_revision: '7c455258b758db3f76714772615293069d5d9a9f'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The repo has no application yet. A grader without an API key must be able to clone it, start it with one command (or uv + npm), and see that it runs in demo mode at no cost. Every later story builds on this skeleton.

**Approach:** Create the monorepo skeleton from scratch: a FastAPI backend (hexagonal package layout, settings, `GET /api/status`, JSON startup log, pytest + ruff + import-linter) and a Next.js 16 frontend (DESIGN.md tokens in Tailwind v4 `@theme`, `/api/*` rewrite, demo banner driven by `/api/status`), plus Docker Compose, `.env.example`, `.gitattributes` and a Norwegian README section on how to start.

## Boundaries & Constraints

**Always:**
- Versions: `.python-version` = `3.14`, `requires-python = ">=3.14,<3.15"`; `package.json#engines.node` = `">=26"`; Dockerfiles `python:3.14-slim` / `node:26-slim`. Pin dependencies to the Stack table in the architecture spine where the version resolves; otherwise use the nearest available release and record it in the spec. Commit `uv.lock` and `package-lock.json`.
- Demo mode iff `settings.anthropic_api_key.strip() == ""`, decided once at app creation. `MAX_CHARS = 15000` exists only in the backend.
- `config.py` reads `.env` via pydantic-settings from `Path(__file__).resolve().parents[2] / ".env"`; real environment variables take precedence (pydantic-settings default).
- App factory `create_app(settings: Settings | None = None)` in `main.py`; module-level `app = create_app()` for `fastapi dev/run`.
- Startup log: one JSON line to stdout, e.g. `{"event": "startup", "mode": "demo"}`; never the key or model secrets. `anthropic` and `httpx` loggers at WARNING.
- Frontend fetches `/api/status` in the browser on every page load (client component, `cache: "no-store"`), never at build/server render. All Norwegian UI strings and the README link constant (`README_URL = "https://github.com/IBE160-2026/G34-remme#readme"`) live in `frontend/lib/messages.ts`.
- `next.config.ts` contains only the `/api/:path*` → `${BACKEND_URL ?? "http://localhost:8000"}/api/:path*` rewrite.
- Banner: full-width band in `demo-band`, text «Demomodus – ingen API-nøkkel funnet», inline SVG info icon with 1.5 px stroke (`aria-hidden`), and a link to `README_URL` in `clay`. Page background `paper`, no shadows/gradients, no downloaded fonts (no `next/font`).
- Code/identifiers in English, UI text in Norwegian; README additions in Norwegian.
- No real Claude call anywhere; all tests run without a key.

**Never:**
- No domain logic, pipeline, `/api/analyze`, `/api/example`, fixtures, input wizard or shadcn components (later stories). No `experimental.proxyTimeout` (story 2.3).
- Never print, read into logs, or commit `.env` values. Never modify `.docs/implementation-artifacts/sprint-status.yaml`.
- No database, cloud, deploy or CI. Do not reuse code from git tag `story-1-1-arkiv`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| No key | `ANTHROPIC_API_KEY` unset or `""` | `GET /api/status` → 200 `{"demo": true, "max_chars": 15000}`; banner shown | No error expected |
| Whitespace key | `"   "` | Same as no key | No error expected |
| Real-looking key | `"sk-test"` | `{"demo": false, "max_chars": 15000}`; banner hidden | No error expected |
| No `.env` file | file absent | Backend starts in demo mode; compose still starts | `env_file` with `required: false` |
| Status fetch fails | backend down / non-200 | Page renders without banner, no crash, no body logged | Swallow and render nothing |

</intent-contract>

## Code Map

- `.gitignore` -- exists; already ignores `.env`, `.env.*` (keeps `.env.example`), `node_modules/`, `.next/`, `.venv/`, caches. Extend only if needed.
- `README.md` -- exists (group/member info, Norwegian). Append the start section; keep existing content.
- `.env` -- exists locally with `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` set. Never read or print. Because a key is present, local manual runs must override with `ANTHROPIC_API_KEY=""` in the environment to see demo mode.
- `.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md` -- read-only source of every token value (frontmatter `colors`, `typography`, `rounded`, `spacing`).
- Toolchain present: uv 0.12.10, CPython 3.14.7 (uv-managed), Node v26.7.0, npm 11.19, Docker 29.7 with Compose v5.5 (daemon running). Git remote `https://github.com/IBE160-2026/G34-remme.git`.
- No application code exists yet; everything else is new.

## Tasks & Acceptance

**Execution:**
- `backend/pyproject.toml`, `backend/.python-version`, `backend/uv.lock` -- project `cv-jobb-backend`, deps `fastapi[standard]`, `pydantic`, `pydantic-settings`, `anthropic`; dev group `pytest`, `httpx`, `ruff`, `import-linter`; `[tool.pytest.ini_options]` (testpaths, pythonpath `.`); ruff config; `[tool.importlinter]` root package `app` with contracts: (1) forbidden `app.domain` → `app.analysis`, `app.llm`, `app.api`, `app.config`, `app.main`; (2) forbidden `anthropic` for all of `app.domain`, `app.analysis`, `app.api`, `app.config`, `app.main` (`include_external_packages = true`); (3) layers `app.main` > `app.api` > `app.analysis` > `app.domain` / `app.llm` (port) -- lock with `uv lock`.
- `backend/app/__init__.py`, `backend/app/{domain,analysis,llm,api}/__init__.py` -- empty packages (AR3).
- `backend/app/config.py` -- `Settings(BaseSettings)` with `anthropic_api_key: str = ""`, `anthropic_model: str = "claude-opus-5-5"`, `env_file=ENV_FILE`, `extra="ignore"`; `MAX_CHARS = 15000`; `ENV_FILE` absolute path; `demo` property.
- `backend/app/api/schemas.py` + `backend/app/api/routes.py` -- `StatusResponse {demo: bool, max_chars: int}`; router with `GET /api/status` reading demo from `app.state`.
- `backend/app/main.py` -- `create_app`, JSON stdout startup logging, logger levels, `app = create_app()`.
- `backend/tests/conftest.py` -- set `os.environ["ANTHROPIC_API_KEY"] = ""` before importing `app`; autouse fixture that makes constructing `anthropic.Anthropic` fail the test.
- `backend/tests/test_status.py` -- I/O matrix rows 1–4 (row 4: `Settings(_env_file=<nonexistent path>)` with the key env var removed → demo) via `TestClient(create_app(Settings(anthropic_api_key=...)))`; startup log line is JSON with `mode` and never contains the key (use `capsys`/`caplog`).
- `backend/tests/test_architecture.py` -- run import-linter (`importlinter` Python API or `lint-imports` subprocess) and assert all contracts kept.
- `backend/Dockerfile` -- `python:3.14-slim`, copy uv binary, `uv sync --frozen --no-dev`, `CMD fastapi run --host 0.0.0.0 --port 8000`.
- `frontend/` (Next.js 16 App Router, TypeScript, Tailwind v4, ESLint, Prettier) -- `package.json` (`engines.node >=26`, scripts `dev: next dev -p 3000`, `build`, `lint`, `format`), `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `.prettierrc.json`, `.prettierignore`.
- `frontend/next.config.ts` -- rewrite only.
- `frontend/app/globals.css` -- `@import "tailwindcss"`; one `@theme` with 18 `--color-*`, font stacks `--font-serif`/`--font-sans`, typography sizes/line-heights (score … meta), `--radius-sm: 3px`, `--radius: 4px`, spacing 1–8 + `page-margin` 120; shadcn variables (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--destructive`, `--radius`) as `var(--color-…)` only; `body` uses paper + ink + sans.
- `frontend/app/layout.tsx` -- `<html lang="nb">`, metadata title, no `next/font`.
- `frontend/app/page.tsx` + `frontend/components/demo-banner.tsx` -- client fetch of `/api/status` on mount; render `DemoBanner` when `demo === true`; a minimal heading for the app name.
- `frontend/vitest.config.ts` + `frontend/components/demo-status.test.tsx` -- Vitest (jsdom, @testing-library/react) with `npm test` script; mock `fetch` to cover I/O matrix rows 1, 3 and 5 at the UI surface: demo true → banner text and README link shown; demo false → no banner; rejected fetch / non-200 → no banner and no thrown error.
- `frontend/lib/messages.ts` -- `README_URL`, `DEMO_BANNER_TEXT`, link text.
- `frontend/Dockerfile` -- `node:26-slim`, `npm ci`, `CMD npm run dev`.
- `docker-compose.yml` -- services per AR2: backend (`env_file: [{path: .env, required: false}]`, ports `127.0.0.1:8000:8000`, healthcheck with `python -c` urllib against `/api/status`), frontend (`environment: BACKEND_URL=http://backend:8000`, no env_file, ports `127.0.0.1:3000:3000`, `depends_on: backend: condition: service_healthy`).
- `.env.example` -- `ANTHROPIC_API_KEY=` and `ANTHROPIC_MODEL=claude-opus-5-5`, each with a short Norwegian comment.
- `.gitattributes` -- `* text=auto` and `backend/app/fixtures/** text eol=lf`.
- `README.md` -- Norwegian section: `docker compose up`; without Docker (`cd backend && uv sync --frozen && uv run fastapi dev`, `cd frontend && npm ci && npm run dev`); open `http://127.0.0.1:3000`; starts in demo mode without key; copy `.env.example` to `.env` and set the key.

**Acceptance Criteria:**
- Given a fresh clone without `.env`, when inspecting the root, then `backend/` (with `pyproject.toml`, `.python-version`, `uv.lock`, `app/{domain,analysis,llm,api}/`, `config.py`, `main.py`), `frontend/` (with `package.json`, `package-lock.json`), `docker-compose.yml`, `.env.example`, `.gitattributes`, `.gitignore` and `README.md` exist with the values in Boundaries.
- Given the backend running without a key, when the browser loads `http://127.0.0.1:3000/`, then the page has `paper` background and shows the full-width banner «Demomodus – ingen API-nøkkel funnet» with icon and README link; with a non-empty key the banner is absent.
- Given `docker compose up` without a usable key, when both services are up, then backend is healthy, frontend reached at `127.0.0.1:3000` proxies `/api/status` → `{"demo": true, "max_chars": 15000}`.
- Given `globals.css`, when inspected, then every DESIGN.md token is defined once in `@theme` and shadcn variables contain only `var(--…)` references.

## Spec Change Log

- 2026-11-29 (implementation): `frontend/next.config.ts` also sets `allowedDevOrigins: ["127.0.0.1"]`. Without it, Next 16 `next dev` blocks its dev resources (HMR) for the 127.0.0.1 host the README and AC use, the page never hydrates, and the banner never appears. Still no `proxyTimeout`. All Stack versions resolved exactly; no substitutions were needed (uvicorn 0.54.0 comes in through `fastapi[standard]`).
- 2026-11-29 (implementation): `globals.css` defines every DESIGN.md token, including `--radius-full` and the layout spacing tokens (`margin-left-width`, `reading-column`, `margin-right-width`, `column-gap`), in `@theme static` so the shadcn variables can reference them. shadcn's `--radius` is the `--radius` token itself, not a second definition.
- 2026-11-29 (implementation): `frontend/components/demo-status.tsx` holds the client fetch (it is tested in `demo-status.test.tsx`), and `page.tsx` renders it. `frontend/AGENTS.md` is generated by `next dev` and is committed on purpose, per its own note. `package.json` has `"type": "module"`, which silences Vite's CJS config warning.

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 31 findings — high 0, medium 2, low 13, false 16, maybe-false 0
- findings:
  - `[false]` `[reject]` (blind) Lock files missing from diff — the reviewed diff file deliberately excluded `uv.lock`/`package-lock.json` for size; both exist on disk, are not ignored, and are committed with this change.
  - `[false]` `[reject]` (blind) "demo false"/rejected/500 tests cannot fail — the `setTimeout(0)` flush after the resolved fetch lets the state update apply; a wrong mapping (e.g. `status?.demo !== false`) would render the banner and fail these tests.
  - `[low]` `[reject]` (blind) No axe test for the banner — axe/Playwright is story 1.9's scope; clay on demo-band is about 5.6:1; adding a Vitest axe setup now is extra machinery for an unlikely defect.
  - `[low]` `[reject]` (blind) `README_URL` points at repo root, not the key section — fixing it means editing the intent-contract (`README_URL` is fixed there); the implementer correctly declined the patch.
  - `[low]` `[reject]` (blind) `anthropic_model` unused / default duplicated in `.env.example` — consumed in epic 2 (AD-8); `.env.example` documents the default by design (AC); no current harm.
  - `[false]` `[reject]` (blind) `test_max_chars_value` circular / literal 15000 in status tests — the AC fixes the literal value `{"demo": true, "max_chars": 15000}`, so pinning the literal is the point.
  - `[false]` `[reject]` (blind) Frontend image runs `next dev` without bind mount — the AC mandates `next dev -p 3000` in compose; no defect.
  - `[low]` `[reject]` (blind) No frontend healthcheck in compose — not required; adds config for a cosmetic start-signal benefit.
  - `[false]` `[reject]` (blind) `tsc --noEmit` fails on a clean checkout without `next-env.d.ts` — verified: removed `next-env.d.ts`, `npx tsc --noEmit` exited 0.
  - `[false]` `[reject]` (blind) Implicit FastAPI app discovery / `localhost` may resolve to ::1 — `fastapi dev`/`fastapi run` discovered `app/main.py` in manual and Docker runs; the `/api/status` proxy with the `localhost` default against a 127.0.0.1-bound backend returned demo:true in the manual run.
  - `[low]` `[patch]` (blind) `frontend/.dockerignore` lets a local `frontend/.env*` into the image — added `.env*` and `*.tsbuildinfo`.
  - `[false]` `[reject]` (blind) Import-time `create_app()` reads real `.env` in tests, ordering unenforced — pytest always imports `conftest.py` before test modules, and the env var set there wins over the dotenv value.
  - `[medium]` `[patch]` (verification-gap) `/api/*` rewrite, fallback and `allowedDevOrigins` never tested — added `frontend/next.config.test.ts` (3 tests, pass).
  - `[medium]` `[patch]` (verification-gap) `ENV_FILE` path to repo-root `.env` untested — added `test_env_file_is_repo_root_env` in `backend/tests/test_status.py` (passes).
  - `[low]` `[reject]` (verification-gap other) Spec Boundary says rewrite-only while code adds `allowedDevOrigins` — fix is editing this build's spec; the deviation is already recorded in the Spec Change Log.
  - `[false]` `[reject]` (edge-case) `localhost` → ::1 breaks proxy — verified working in the manual run (see blind row above).
  - `[low]` `[reject]` (edge-case) Status fetch has no timeout — a backend that accepts but never answers is unlikely locally; the page still renders without banner; adds new surface.
  - `[low]` `[reject]` (edge-case) An exported shell `ANTHROPIC_API_KEY` overrides `.env` — standard pydantic-settings precedence; the startup log shows the mode.
  - `[low]` `[reject]` (edge-case) Empty `ANTHROPIC_MODEL` in `.env` gives "" — `.env.example` ships the value; the model is first used in epic 2; would add a validator guard.
  - `[low]` `[reject]` (edge-case) `.env` with BOM/UTF-16 — `.env.example` starts with a comment line, so a BOM attaches to the comment; UTF-16 is unlikely; fix adds guards.
  - `[false]` `[reject]` (edge-case claim) Lock files not in change set — exist on disk and are committed (see first row).
  - `[low]` `[reject]` (edge-case claim) `allowedDevOrigins` not in spec — same as the verification-gap other row; fix edits the spec.
  - `[false]` `[reject]` (edge-case claim) `--radius` is a raw value — `--radius: 4px` is the DESIGN.md `rounded.DEFAULT` token itself inside `@theme`; shadcn uses the same variable, so there is no second value.
  - `[low]` `[reject]` (intent-alignment) Integrated surface (rewrite + real backend + compose) has no automated test — manual curl, headless browser and Docker checks passed; Playwright e2e is story 1.9; the rewrite unit test now covers the config.
  - `[low]` `[reject]` (intent-alignment) `next.config.ts` not rewrite-only — required for hydration on 127.0.0.1; recorded in the Spec Change Log; fix edits the spec.
  - `[false]` `[reject]` (intent-alignment) Compose long-form `env_file` with `required: false` — needed for the AC's "no `.env` at all" case; Compose v5.5 supports it.
  - `[low]` `[reject]` (intent-alignment) README link is a remote GitHub URL — fixed by the intent-contract; see blind row.
  - `[false]` `[reject]` (intent-alignment) Layer contract uses `app.llm` not `app.llm.port` — `port` does not exist yet; package-level layering is at least as strict.
  - `[false]` `[reject]` (intent-alignment) Extra theme tokens — they are DESIGN.md tokens (`rounded.full`, layout spacing); the AC requires all DESIGN.md tokens.
  - `[false]` `[reject]` (intent-alignment) Lock files absent from patch — see first row.
  - `[false]` `[reject]` (intent-alignment) `ANTHROPIC_API_KEY=""` set in conftest rather than launch env — conftest sets it in the process environment before any app import; verification also launched pytest with `ANTHROPIC_API_KEY=`.

## Design Notes

Demo mode in Docker: the compose `env_file` loads the real `.env` if present, so a developer with a key gets real mode; the grader without `.env` gets demo mode (`required: false` needs Compose ≥ 2.24; v5.5 is installed). Inside the container `config.py`'s `parents[2]` resolves to `/`, so no file is found and env vars from compose apply — intended.

## Verification

**Commands:**
- `cd backend && uv sync --frozen && uv run ruff check && uv run ruff format --check && ANTHROPIC_API_KEY= uv run pytest` -- expected: all pass, including status and import-linter tests.
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors, Vitest tests pass.
- Manual: start backend with `ANTHROPIC_API_KEY=` and `uv run fastapi dev`, frontend with `npm run dev`; `curl http://127.0.0.1:3000/api/status` → demo true; a scratch Playwright/headless check shows the banner text and no console errors. Stop both servers afterwards.
- Docker: after the implementation commit, `git clone` the repo into the scratchpad (no `.env`, like a grader), run `docker compose up -d --build` there, check `curl http://127.0.0.1:3000/api/status` → demo true, then `docker compose down` and remove the clone.

## Auto Run Result

Status: done

**Summary:** Monorepo skeleton built from scratch. The FastAPI backend has empty hexagonal layer packages, pydantic-settings config (absolute root `.env`, `MAX_CHARS`), `GET /api/status`, a JSON startup log, and pytest + ruff + import-linter contracts run as a test. The Next.js 16 frontend has all DESIGN.md tokens in Tailwind v4 `@theme`, shadcn variables pointing at them, the `/api/*` rewrite, and a client-side status fetch that shows the demo banner. Also Docker Compose, Dockerfiles, `.env.example`, `.gitattributes` and a Norwegian README start section.

**Files:**
- `backend/pyproject.toml`, `.python-version`, `uv.lock` -- project, pinned deps, ruff/pytest/import-linter config.
- `backend/app/{domain,analysis,llm,api}/__init__.py` -- empty layer packages.
- `backend/app/config.py` -- `Settings`, `ENV_FILE`, `MAX_CHARS`, `demo`.
- `backend/app/api/schemas.py`, `routes.py` -- `StatusResponse`, `GET /api/status`.
- `backend/app/main.py` -- `create_app`, JSON stdout startup log, logger levels.
- `backend/tests/conftest.py`, `test_status.py`, `test_architecture.py` -- empty-key env, real-client guard, status/env-file/log tests, import contracts.
- `backend/Dockerfile`, `.dockerignore` -- python:3.14-slim image running `fastapi run`.
- `frontend/package.json`, `package-lock.json`, configs (tsconfig, eslint, prettier, postcss, vitest) -- Next 16.4.6 toolchain.
- `frontend/next.config.ts` (+ `next.config.test.ts`) -- rewrite and `allowedDevOrigins`, tested.
- `frontend/app/globals.css`, `layout.tsx`, `page.tsx` -- tokens, `lang="nb"`, page.
- `frontend/components/demo-status.tsx` (+ test), `demo-banner.tsx` -- status fetch and banner.
- `frontend/lib/messages.ts` -- Norwegian texts and `README_URL`.
- `frontend/Dockerfile`, `.dockerignore`, `AGENTS.md` -- node:26-slim image running `next dev`; generated Next agent note.
- `docker-compose.yml`, `.env.example`, `.gitattributes`, `README.md` -- run setup and docs.

**Review findings:** 31 findings. 4 patches applied: 2 medium (rewrite config test, ENV_FILE test) and 2 low (`.env*` and `*.tsbuildinfo` added to `.dockerignore`). Nothing deferred. 27 rejected (16 false, 11 low), each with its reason in the Review Triage Log. The `README_URL` anchor suggestion was rejected because the value is fixed in the intent-contract.

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 2, low 1 (the two `.dockerignore` lines are one entry). The two medium patches are added tests that ran and passed, so no unverified risk can be named.

**Verification:**
- `cd backend && uv sync --frozen && uv run ruff check && uv run ruff format --check && ANTHROPIC_API_KEY= uv run pytest` -- all pass (10 tests).
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- all pass (7 Vitest tests, build OK).
- Manual: backend `fastapi run` with an empty key + `next dev`. `curl 127.0.0.1:3000/api/status` returned `{"demo":true,"max_chars":15000}` and the startup log was `{"event": "startup", "mode": "demo"}`. Servers stopped afterwards. The implementer also ran a headless-browser check (banner, link, paper background, no console errors) and a Docker Compose run from a copy without `.env` (healthy backend, demo:true through the frontend), then `docker compose down`.

**Residual risks:**
- ESLint 10 peer-dependency warnings from the plugins in `eslint-config-next`.
- `fastapi dev` prints two startup lines because of the reloader.
- `README_URL` points at the repo root, and the repo may be private to graders.
- `allowedDevOrigins` deviates from the spec's "rewrite only" boundary (logged).
