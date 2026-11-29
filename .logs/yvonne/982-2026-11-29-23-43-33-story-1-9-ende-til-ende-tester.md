# Story 1.9: hele flyten testet ende til ende i demomodus med tilgjengelighet

## 2026-11-29 kl. 23:43 — Yvonne

### Oppgave
Kjøre story 1.9 autonomt med `bmad-build-auto`. Målet var en Playwright- og axe-suite som tester hele demoflyten ende til ende. Suiten skulle kjøre mot produksjonsbygget (lite minne), med `fastapi run` uten reload, tom `ANTHROPIC_API_KEY`, én worker og bare Chromium. I tillegg skulle det felles tilgjengelige navnet «Analyser» løses, og de gamle trinn-hashene i historikken skulle vurderes.

### Plan
- Spec: [spec-1-9](../../.docs/implementation-artifacts/spec-1-9-hele-flyten-testet-ende-til-ende-i-demomodus-med-tilgjengelighet.md).
- Implementere med en subagent, så verifisere og kjøre review i fire lag (blind, edge case, verification gap, intent). Patcher fra reviewen ble lagt inn, og alt ble verifisert på nytt.

### Resultat
- Commit `6a05b4830ba3005fe6c9c6136e12374915394f74` på `epic/1`, ikke pushet.
- Playwright-oppsett:
  - `frontend/playwright.config.ts` starter backend og frontend selv.
  - `frontend/e2e/serve.mjs` og `build-state.mjs` bygger bare når bygget er gammelt, og kjører så `next start`.
- Specs i `frontend/e2e/`: `flow`, `messages`, `a11y` og `style`. Hver test feiler hvis en forespørsel går til en annen vert enn 127.0.0.1:3000.
- Stegindikatoren har nå unike navn («Steg 3: Analyser»). Det ble lagt til en Vitest-test som går gjennom alle tekstene og sjekker at de ikke har «!» eller emoji.
- README har fått en seksjon om e2e-testene.
- Verifisering:
  - lint, prettier, tsc, Vitest (216 tester) og build: grønt
  - `npx playwright test`: 22 av 22, 0 axe-brudd, og bygget ble gjenbrukt
  - pytest: 284 bestått
  - OpenAPI: ingen diff
  - Ingen prosesser lytter på 3000 eller 8000 etterpå.
- Review: 42 funn, hvorav 7 ble patchet (1 medium, 6 low). Resten er avvist med begrunnelse i specens Review Triage Log.
- Lukket i issues.md:
  - Det like navnet på «Analyser» er løst.
  - Trinn-hashene i historikken er vurdert og beholdt; begrunnelsen står i Design Notes i spec 1.9.

### Åpne punkter
- Et bygg laget med `BACKEND_URL=X npm run build` mangler stempel og blir derfor gjenbrukt av e2e-suiten. Det gjelder bare hvis noen bygger med `BACKEND_URL` satt utenfor Docker.
- Prefikset «Steg n:» i stegindikatoren er ikke sjekket med en ekte skjermleser (NVDA).
