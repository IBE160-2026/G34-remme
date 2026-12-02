# Sluttsjekk 2026-12-02 (story 3.6)

Sluttsjekken viser at sensor kan starte og prøve appen ut fra README alene, uten egen nøkkel (UJ-2, NFR3, NFR5). Den er gjort i en ny klon i en tom mappe, uten `.env` og uten global `ANTHROPIC_API_KEY`.

## Oppsett

| | |
|---|---|
| Dato | 2026-12-02 |
| Utført av | Claude (Claude Code) på Yvonnes maskin, etter avgjørelsen i story 3.6 |
| Maskin | Windows 11 Home 10.0.26200 |
| Mappe | ny klon av `epic/3` fra GitHub i en tom midlertidig mappe |
| Commit | `932b115fc2ae6ef82338aa53a0d7e2fc891bcfa7` |
| `.env` | finnes ikke i klonen |
| Global `ANTHROPIC_API_KEY` | ikke satt, verken for økten, brukeren eller maskinen |
| Verktøy | Docker Engine 29.7.2, Docker Compose 5.5.0, Node 26.7.0, npm 11.19.0, uv 0.12.10, Python 3.14.7, Playwright 1.65.1 (Chromium) |

## Steg

| # | Steg (etter README) | Resultat | Status |
|---|---|---|---|
| 1 | `git clone` til tom mappe, `git status` | ren klon, ingen `.env` | bestått |
| 2 | `uv sync --frozen` i `backend/` | installert uten feil | bestått |
| 3 | `uv run ruff check`, `uv run ruff format --check` | «All checks passed!», 39 filer formatert | bestått |
| 4 | `uv run pytest` | 467 bestått | bestått |
| 5 | `npm ci` i `frontend/` | installert, 0 sårbarheter | bestått |
| 6 | `npm run lint`, `npx tsc --noEmit` | ingen feil | bestått |
| 7 | `npx prettier --check .` | feiler på 50 filer, men bare på linjeskift (se funn F-1). Med `--end-of-line auto` passerer alle filer | ikke bestått (linjeskift) |
| 8 | `npm test` (Vitest) | 218 bestått i 10 filer | bestått |
| 9 | `npx playwright install chromium`, `npx playwright test` (med axe) | 39 bestått | bestått |
| 10 | `docker compose up` (kjørt med `-d --build`) | backend `healthy`, frontend startet, `/api/status` gir `{"demo":true,"max_chars":15000}` | bestått |
| 11 | UJ-2 mot Docker-appen: demobanneret, «Bruk eksempel» → «Analyser», eksempelresultatet, alle trinn med det nedgraderte kravet, avslutningen | `flow.spec.ts` kjørt mot appen på `http://127.0.0.1:3000` med en egen Playwright-konfig uten egne servere: 5 bestått | bestått |
| 12 | Ett endret tegn i annonsen gir «Ekte analyse krever API-nøkkel – se README» | `messages.spec.ts` mot Docker-appen: 7 bestått, også denne | bestått |
| 13 | `git status` etter alle testene, og sporede filer med CV-tekst | `git status` er ren. Sporede CV-filer er bare de fiktive: `backend/testset/cv-*.txt`, `backend/app/fixtures/example/cv.txt` og `backend/tests/fixtures/{smoke,worst_case}/cv*.txt`. (`.claude/skills/…/resume.md` er en skillfil, ikke en CV) | bestått |

Steg 11 og 12 er kjørt med Playwright i stedet for for hånd. Det er de samme testene som dekker UJ-2 i demomodus, nå mot appen fra `docker compose up`. Yvonne kan bekrefte flyten i nettleseren selv mens containerne står oppe.

## Funn

- **F-1, kodestilsjekken på Windows:** Git på denne maskinen har `core.autocrlf=true`, så arbeidskopien får CRLF. Prettier forventer LF, så `npx prettier --check .` fra README feiler på hver fil med CRLF. Det gjelder også i vanlig arbeidskopi (44 filer). Innholdet i repoet er LF, og sjekken passerer med `--end-of-line auto`. Funnet gjelder ikke AC-ene for sluttsjekken (pytest, Vitest og Playwright er grønne), men en sensor på Windows får samme feil. Det er ført som åpent punkt i `.logs/yvonne/issues.md`. **Rettet 2026-12-02:** `"endOfLine": "auto"` i `frontend/.prettierrc.json`. `npx prettier --check .` passerer nå både i den vanlige arbeidskopien og i den nye klonen.

## Kobling fra AC i story 3.6 til stegene

| AC i `epics.md` (story 3.6) | Bevis |
|---|---|
| Startdelen: Docker og uten Docker, versjonskrav, adressen | README, kontrollert i story 3.6. Steg 2, 5 og 10 |
| Demomodus og nøkkel | README. Steg 10–12 |
| Feilsøking: global nøkkel, ugyldig nøkkel | README. Meldingen er testet i `messages.spec.ts` (steg 12) |
| Testdelen: kommandoene, uten nøkkel, `run_testset.py`, rapportene, revisjonen og brukertesten | README. Steg 4, 8 og 9 kjørt uten nøkkel |
| Ny klon: `docker compose up`, begge tjenestene starter, demobanneret vises | Steg 1 og 10–11 |
| UJ-2: «Bruk eksempel» → «Analyser», alle trinn og et nedgradert krav, endret annonse gir nøkkelmeldingen | Steg 11–12 |
| pytest, Vitest og Playwright med axe grønne uten nøkkel | Steg 4, 8 og 9 |
| Resultatet notert i `.docs/`, og ingen sporede filer med CV-tekst utover de fiktive | Dette dokumentet. Steg 13 |
