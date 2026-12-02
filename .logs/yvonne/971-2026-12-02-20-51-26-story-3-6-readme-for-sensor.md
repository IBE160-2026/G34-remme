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
