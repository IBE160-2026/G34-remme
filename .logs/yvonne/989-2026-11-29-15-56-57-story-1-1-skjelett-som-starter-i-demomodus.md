# Story 1.1: Skjelett som starter i demomodus

## 2026-11-29 kl. 15:56 — Yvonne

### Oppgave
Orkestratoren ba om at story 1.1 (epic 1) skulle kjøres helt på nytt med `bmad-build-auto`, uten menneske. Arbeidet skulle bli på grenen `epic/1`, uten push og uten ekte Claude-kall, og uten å bruke koden i taggen `story-1-1-arkiv`.

### Plan
- Kompilerte epic-konteksten til `.docs/implementation-artifacts/epic-1-context.md`.
- Skrev specen [spec-1-1-skjelett-som-starter-i-demomodus.md](../../.docs/implementation-artifacts/spec-1-1-skjelett-som-starter-i-demomodus.md) ut fra epics.md, arkitekturen og DESIGN.md.
- En subagent implementerte. Deretter kom fire review-lag: blind, edge case, verification gap og intent alignment. Funnene ble triagert og fire patcher lagt inn.

### Resultat
- **Commit:** `be50ce7b8e4341c380ceb9451bfc17b64cbfc2b7` på `epic/1` (44 filer, ikke pushet). Status i workflowen er `done`.
- **Backend:**
  - FastAPI med lagpakkene `domain`, `analysis`, `llm` og `api`.
  - `config.py` bruker absolutt `.env`-sti og har `MAX_CHARS = 15000`.
  - `GET /api/status` svarer, og oppstarten logges som én JSON-linje.
  - Testene er pytest, ruff og import-linter (3 kontrakter som test). Det er 10 tester, og alle består.
- **Frontend:**
  - Next 16.4.6 med alle DESIGN.md-tokens i Tailwind v4 `@theme`. shadcn-variablene peker bare på tokens.
  - `/api/*` blir rewritet til `BACKEND_URL`, og demobanneret vises ut fra `/api/status`.
  - Lint, Prettier, tsc, Vitest (7 tester) og build består alle.
- **Rot:** Docker Compose (`env_file` med `required: false`, porter på 127.0.0.1, healthcheck), `.env.example`, `.gitattributes` og et oppstartsavsnitt i README.
- **Manuell sjekk:** `curl 127.0.0.1:3000/api/status` gav `{"demo":true,"max_chars":15000}`. Implementøren kjørte også Docker Compose fra en kopi uten `.env` og fikk demomodus. Alle servere er stoppet.
- **Review:** 31 funn. 4 patcher ble lagt inn: test av rewrite-konfig, test av `ENV_FILE`, og to nye linjer i `frontend/.dockerignore` (`.env*` og `*.tsbuildinfo`). 27 funn ble avvist med begrunnelse i specens Review Triage Log.
- **Avvik fra specen** (logget i Spec Change Log): `next.config.ts` har også `allowedDevOrigins: ["127.0.0.1"]`. Uten den hydrerer ikke siden på 127.0.0.1.

### Åpne punkter
- README-lenken i demobanneret (`README_URL`) peker på roten av GitHub-repoet. Hvis repoet er privat for sensor, gir lenken 404. Bestem endelig lenkemål, eventuelt ankeret `#demomodus-og-ekte-analyse`.
- `npm ci` gir advarsler om peer-avhengigheter: ESLint 10 mot pluginene som `eslint-config-next` drar inn. Lint virker, men følg med ved oppgraderinger.
