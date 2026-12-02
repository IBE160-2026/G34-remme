# Story 3.6: README for sensor og sluttsjekk

## 2026-12-02 kl. 20:51 — Yvonne

### Oppgave
Bygge story 3.6 («build story 3.6»): README for sensor og sluttsjekken fra en ny klon.

### Plan
- `bmad-build`:
  - Epic 3-konteksten var utdatert (arkitekturen var endret i 3.3) og ble kompilert på nytt.
  - Spec-en ble skrevet med tre åpne spørsmål og gjennomgått av en subagent før godkjenning.
  - En subagent implementerte, og tre review-lag gikk gjennom endringen.
- Spec: [spec-3-6-readme-for-sensor-og-sluttsjekk.md](../../.docs/implementation-artifacts/spec-3-6-readme-for-sensor-og-sluttsjekk.md)
- Avgjørelser (Yvonne):
  - Compose-kravet er 2.24, også i arkitekturen, epics og epic-konteksten.
  - Spec-en deles: README nå, og sluttsjekken utsettes i `deferred-work.md`.
  - Sluttsjekken gjør jeg i en ny klon i en midlertidig mappe, og Yvonne fører inn resten. Den venter ikke på 3.5.
  - README lenker til protokollen for brukertesten nå.

### Resultat
- README:
  - «Bruk eksempel» → «Analyser» og valgfri `ANTHROPIC_MODEL`
  - omstart med Docker (`docker compose up` på nytt)
  - ny «Feilsøking»: global eller tom `ANTHROPIC_API_KEY` uten Docker, «Klarte ikke å analysere, prøv igjen», porter, Compose eldre enn 2.24
  - ny «Testsettet»: kommando, nøkkel i `.env` eller miljøet, fast modell, tak 1 USD, ca. 5 kr per full kjøring, rapportmappen
  - ny «Dokumentasjon av kvalitetssikringen» med lenker
- 2.20 er endret til 2.24 i `ARCHITECTURE-SPINE.md`, `epics.md` og `epic-3-context.md`.
- Reviewen fant at den nykompilerte epic-konteksten hadde svekket noen krav: null analyser over 2 kr eller 60 s, bør-ordene, zoom og priser. De er satt inn igjen.
- Review: 8 funn rettet, 5 avvist (begrunnelsen står i spec-en). Sluttsjekken er utsatt.
- Sjekket: apptekstene er ordrett like `messages.ts`, alle seks lenkene finnes, og Prettier passerer på README. Ingen kode er endret, og det er ikke gjort noen Claude-kall.
- Spec-en har status `done`. Story 3.6 står som `review` i `sprint-status`, fordi sluttsjekken gjenstår.
- Commit `f73cb0c`, pushet til `origin/epic/3` sammen med loggcommiten.

### Åpne punkter
- Sluttsjekken for story 3.6 fra en ny klon (se `deferred-work.md`): installasjon, pytest, Vitest, Playwright med axe, sjekken av sporede CV-filer, og `docker compose up` med UJ-2. Docker-daemonen kjørte ikke i denne økten. Resultatet føres i `.docs/sluttsjekk-<dato>.md`, og story 3.6 settes til done etterpå.

## 2026-12-02 kl. 21:06 — Yvonne

### Oppgave
Starte Docker og fortsette med sluttsjekken for story 3.6 («start docker running for me and continue»).

### Plan
- Starte Docker Desktop, lage en ny klon av `epic/3` i en tom midlertidig mappe (uten `.env` og uten global nøkkel), og følge README-stegene.
- Kjøre UJ-2 mot appen fra `docker compose up` med `flow.spec.ts` og `messages.spec.ts`. Det brukes en egen Playwright-konfig uten egne servere, som bare ligger i klonen.

### Resultat
- Testene i den nye klonen:
  - pytest: 467 bestått
  - Vitest: 218 bestått
  - Playwright med axe: 39 bestått
  - ruff, ESLint og tsc: rene
- `docker compose up`: backend `healthy`, og `/api/status` gir `demo: true`. UJ-2 mot Docker-appen: 12 bestått, også det nedgraderte kravet og «Ekte analyse krever API-nøkkel – se README».
- `git status` var ren etter testene. De eneste sporede CV-filene er de fiktive.
- Funn F-1: `npx prettier --check .` feiler på Windows med `core.autocrlf=true`, fordi arbeidskopien har CRLF. Det gjelder også vanlig arbeidskopi. Sjekken passerer med `--end-of-line auto`.
- `.docs/sluttsjekk-2026-12-02.md` er skrevet, og README lenker til den. Entryen i `deferred-work.md` er løst, og story 3.6 er `done`.
- Commit `56611c4`, pushet til `origin/epic/3` sammen med loggcommiten. Containerne er stoppet med `docker compose down`.

### Åpne punkter
- F-1: gjør kodestilsjekken uavhengig av linjeskift på Windows, med `"endOfLine": "auto"` i `frontend/.prettierrc.json` eller `eol=lf` i `.gitattributes`.

## 2026-12-02 kl. 21:10 — Yvonne

### Oppgave
Rette funn F-1 fra sluttsjekken: Prettier og linjeskift på Windows («fix the prettier line endings»).

### Plan
- Legge `"endOfLine": "auto"` i `frontend/.prettierrc.json`. Da beholdes LF i repoet og CRLF i arbeidskopien, uten at filene normaliseres på nytt.

### Resultat
- `npx prettier --check .` i `frontend/` passerer nå både i den vanlige arbeidskopien og i den nye klonen. Før feilet 44 og 50 filer.
- `.docs/sluttsjekk-2026-12-02.md` sier at F-1 er rettet, og punktet i `issues.md` er lukket.
- Commit `22bc41f`, pushet til `origin/epic/3` sammen med loggcommiten.

### Åpne punkter
Ingen.

## 2026-12-02 kl. 21:12 — Yvonne

### Oppgave
Åpne en PR for epic 3 («open a PR for epic 3»).

### Plan
- PR #4 fra `epic/3` var allerede åpen (tittel «story 3.1–3.4»). Den ble oppdatert i stedet for å lage en ny.

### Resultat
- PR #4 (https://github.com/IBE160-2026/G34-remme/pull/4) har fått tittelen «Epic 3: Kvalitetssikret og klar til innlevering (story 3.1–3.6)».
- Beskrivelsen har fått nye deler for story 3.5 og 3.6 (README, Compose 2.24, sluttsjekken, linjeskift-rettingen) og review-resultatene.
- Advarselen mot å merge står fortsatt: brukertesten i 3.5 gjenstår.

### Åpne punkter
Ingen nye. Brukertesten i 3.5 står allerede i `issues.md`.
