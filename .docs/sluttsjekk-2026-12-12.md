# Sluttsjekk 2026-12-12 (før innlevering)

Ny kjøring av sluttsjekken fra [2026-12-02](sluttsjekk-2026-12-02.md), nå mot `main` etter retrospektivene, A-2 (tydeligere må/bør-merker) og README-reviewen. Samme 13 steg, i en ny klon i en tom mappe, uten `.env` og uten global `ANTHROPIC_API_KEY`.

## Oppsett

| | |
|---|---|
| Dato | 2026-12-12 |
| Utført av | Claude (Claude Code) på Yvonnes maskin |
| Maskin | Windows 11 Home 10.0.26300 |
| Mappe | ny klon av `main` fra GitHub i en tom midlertidig mappe |
| Commit | `3488704555f27bf3b2c0d23223db04c77f958bc4` (lik lokal `main`, ingen upushede commits) |
| `.env` | finnes ikke i klonen |
| Global `ANTHROPIC_API_KEY` | ikke satt, verken for økten, brukeren eller maskinen |
| Verktøy | Docker Engine 29.7.2, Docker Compose 5.5.0, Node 26.7.0, npm 11.19.0, uv 0.12.10, Python 3.14.7, Playwright 1.65.1 (Chromium) |

## Steg

| # | Steg (etter README) | Resultat | Status |
|---|---|---|---|
| 1 | `git clone` til tom mappe, `git status` | ren klon, ingen `.env` | bestått |
| 2 | `uv sync --frozen` i `backend/` | installert uten feil | bestått |
| 3 | `uv run ruff check`, `uv run ruff format --check` | «All checks passed!», 39 filer formatert | bestått |
| 4 | `uv run pytest` | 476 bestått (467 den 2.12.) | bestått |
| 5 | `npm ci` i `frontend/` | installert, men 1 sårbarhet med lav alvorlighet (se F-1) | bestått, med merknad |
| 6 | `npm run lint`, `npx tsc --noEmit` | ingen feil | bestått |
| 7 | `npx prettier --check .` | «All matched files use Prettier code style!» (F-1 fra 2.12. er rettet) | bestått |
| 8 | `npm test` (Vitest) | 238 bestått i 10 filer (218 den 2.12.) | bestått |
| 9 | `npx playwright install chromium`, `npx playwright test` (med axe) | 39 bestått | bestått |
| 10 | `docker compose up` (kjørt med `-d --build`) | backend `healthy`, frontend startet, `/api/status` gir `{"demo":true,"max_chars":15000}` | bestått |
| 11 | UJ-2 mot Docker-appen: demobanneret, «Bruk eksempel» → «Analyser», eksempelresultatet, alle trinn med det nedgraderte kravet, avslutningen | `flow.spec.ts` mot `http://127.0.0.1:3000` med en egen Playwright-konfig uten egne servere | bestått |
| 12 | Ett endret tegn i annonsen gir «Ekte analyse krever API-nøkkel – se README» | `messages.spec.ts` mot Docker-appen. Steg 11 og 12 til sammen: 12 bestått | bestått |
| 13 | `git status` etter alle testene, og sporede filer med CV-tekst | Bare den midlertidige Playwright-konfigen fra steg 11 er usporet. Sporede CV-filer er de samme fiktive som 2.12.: `backend/testset/cv-*.txt`, `backend/app/fixtures/example/cv.txt` og `backend/tests/fixtures/{smoke,worst_case}/cv*.txt` (`.claude/skills/…/resume.md` er en skillfil) | bestått |

## Funn

- **F-1, `npm audit`:** `npm ci` melder 1 sårbarhet med lav alvorlighet i `minimatch` 11.0.6–11.0.9 (GHSA-3924-r96c-gp9w). Den kommer inn gjennom ESLint-verktøyene (`eslint`, `typescript-eslint` via `eslint-config-next`), altså bare utviklingsavhengigheter. `npm audit --omit=dev` gir 0 sårbarheter, så appen sensor kjører er ikke berørt. Rådgivningen er publisert etter 2.12. Ikke rettet: `npm audit fix` endrer `package-lock.json` rett før fristen, uten gevinst for appen.

## Konklusjon

`main` på `3488704` kan leveres. Sensor kan klone repoet, kjøre `docker compose up` og prøve demoflyten uten nøkkel, og alle testsuitene (pytest, Vitest, Playwright med axe) er grønne uten nøkkel.
