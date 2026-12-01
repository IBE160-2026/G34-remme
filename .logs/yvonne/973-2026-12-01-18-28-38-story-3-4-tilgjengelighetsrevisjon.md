# Story 3.4: Tilgjengelighetsrevisjon etter WCAG 2.2 AA

## 2026-12-01 kl. 18:48 — Yvonne

### Oppgave
Starte og gjennomføre story 3.4: revidere appen etter WCAG 2.2 AA, rette funnene og dokumentere revisjonen, med en sjekkliste for de manuelle sjekkene Yvonne gjør selv.

### Plan
- Spec: [spec-3-4-tilgjengelighetsrevisjon-etter-wcag-2-2-aa.md](../../.docs/implementation-artifacts/spec-3-4-tilgjengelighetsrevisjon-etter-wcag-2-2-aa.md) (bmad-build, review av spec før godkjenning).
- Avgjørelser (Yvonne): det maskinelle gjøres først, og storyen står `review` til den manuelle sjekklisten er fylt ut. Smalt oppsett med én spalte under 1280 px. Fokusringen beholdes på 1,5 px (Chromium tegner 1 px), etter sammenligning med skjermbilder av 2 px.
- Implementert av en subagent; tre reviewere (blind, edge case, testgap) etterpå.

### Resultat
- Commit `bd309c8` på `epic/3` (ikke pushet).
- Rettet: F-1 usynlig fokusring på `buttonVariants` (serious), F-2 banner-lenken, F-4 vannrett rulling ved 640 px (serious, én spalte under 1280 px), F-5 Forrige/Neste bryter, F-6 vannrett rulling ved 320 px på inputsiden (serious, `flex-wrap` i `input-wizard.tsx`). F-3 avgjort: 1,5 px beholdes.
- Ny `frontend/e2e/wcag.spec.ts`: synlig fokus, fokus ikke skjult, reflow ved 640 og 320 px, axe ved 640 px, bruddpunktet 1279/1280 og 1440 px uendret.
- Revisjonen: [tilgjengelighetsrevisjon-2026-12-01.md](../../.docs/tilgjengelighetsrevisjon-2026-12-01.md).
- Review: 24 funn, 15 rettet, 1 utsatt (`deferred-work.md`), resten avvist med begrunnelse i spec-en.
- Verifisert: `npx playwright test` 36/36, `npm test` 218/218, lint og `tsc` rene.
- `sprint-status.yaml`: 3-4 = `review`.
- `epic/3` pushet; PR #4 (mot `main`) oppdatert med tittel «story 3.1–3.4» og en egen seksjon for 3.4. Ikke merget.

### Åpne punkter
- Manuell sjekkliste i revisjonen (NVDA, kontrastverktøy, tastatur, ekte 200 % zoom) er ikke utført; deretter story 3.4 til done.
- Resultatsiden ruller vannrett i vinduer mellom 1280 og 1439 px (inputsiden 1280–1359 px), fordi det faste gridet er 1440 px. Fantes før storyen; ført i `deferred-work.md`.

## 2026-12-01 kl. 20:15 — Yvonne

### Oppgave
Fylle ut den manuelle sjekklisten i revisjonen og avslutte story 3.4.

### Plan
- Yvonne testet selv og meldte resultatene; jeg førte dem inn.

### Resultat
- Sjekk 1–8 og 10 ok. NVDA 2026.1 i Firefox 140, dato 2026-12-01. Ingen kontrastverktøy: sjekk 1 bygger på den utregnede fargetabellen, og det står i revisjonen.
- Spec og `sprint-status.yaml`: story 3.4 = `done`. Punktet om sjekklisten i `issues.md` er lukket.

### Åpne punkter
- Vannrett rulling mellom 1280 og 1439 px (fra før; står allerede i `issues.md` og `deferred-work.md`).

## 2026-12-01 kl. 20:19 — Yvonne

### Oppgave
Få resultatsiden til å rulle opp og ned i stedet for sidelengs i vinduer mellom 1280 og 1439 px.

### Plan
- Alternativ 1 (valgt av Yvonne): sidemargen er 24 px opp til 1440 px, så gridet på 1200 px får plass og tre spalter beholdes. Alternativet med én spalte opp til 1440 px ble valgt bort.

### Resultat
- `home.tsx` (main, header, footer) og `demo-banner.tsx`: `min-[1280px]:px-page-margin` → `min-[1440px]:px-page-margin`. `home.test.tsx` oppdatert.
- `wcag.spec.ts`: ny test ved 1280, 1366 og 1439 px for tre spalter, 24 px marg og ingen vannrett rulling på input og oversikt.
- Revisjonen (F-4), `deferred-work.md` og `issues.md` sier at det er rettet.
- Verifisert: Playwright 39/39, Vitest 218/218, lint og `tsc` rene.
- `epic/3` pushet; PR #4 oppdatert (3.4 ferdig, manuelle sjekker ok, 1280–1439 px rettet). Ikke merget.

### Åpne punkter
Ingen.
