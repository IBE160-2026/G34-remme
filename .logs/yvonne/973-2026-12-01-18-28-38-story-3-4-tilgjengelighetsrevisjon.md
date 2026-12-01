# Story 3.4: Tilgjengelighetsrevisjon etter WCAG 2.2 AA

## 2026-12-01 kl. 18:28 — Yvonne

### Oppgave
Implementere spec-en for story 3.4: de maskinelle WCAG 2.2 AA-sjekkene i Playwright, rette fokusringen og bygge et smalt oppsett under 1280 px, og skrive revisjonen med en tom sjekkliste for de manuelle sjekkene.

### Plan
- Spec: [spec-3-4-tilgjengelighetsrevisjon-etter-wcag-2-2-aa.md](../../.docs/implementation-artifacts/spec-3-4-tilgjengelighetsrevisjon-etter-wcag-2-2-aa.md)
- Flytte `tabTo` til `e2e/fixtures.ts`, skrive `e2e/wcag.spec.ts` (synlig fokus, fokus ikke skjult, reflow ved 640 px, 1440 px uendret).
- Rette `buttonVariants` og banner-lenken, legge `min-[1280px]:` på gridene, sticky og demolinjen.
- Skrive `.docs/tilgjengelighetsrevisjon-2026-12-01.md`.

### Resultat
- `frontend/components/ui/button.tsx`: `focus-visible:outline-solid` (fokusringen var usynlig, F-1, serious).
- `frontend/components/demo-banner.tsx`: lenken får `FOCUS_RING` (F-2). Sidemarg `px-5`, `min-[1280px]:px-page-margin`.
- `frontend/components/home.tsx`: én spalte under 1280 px (640/680 px maks), dagens grid fra 1280 px (F-4, 1.4.10). Topptekst med `flex-wrap`.
- `frontend/components/result-view.tsx`: sticky og demolinjen bare fra 1280 px. `result/steps.tsx`: `flex-wrap` på Forrige/Neste (F-5).
- Enhetstestene i `home.test.tsx` og `result-view.test.tsx` sjekker nå `min-[1280px]:`-klassene.
- Ny `frontend/e2e/wcag.spec.ts` (9 tester). Kontroll: uten rettingen i `button.tsx` feiler den med `outline-style none`.
- Revisjonen: `.docs/tilgjengelighetsrevisjon-2026-12-01.md` (Chromium 159.0.8154.6, axe-core 4.14.1).
- Verifisert: `npx playwright test` 31/31, `npm test` 218/218, lint og `tsc` rene. Skjermbilder ved 640 px sett.
- Koden er ikke committet i denne økten.

### Åpne punkter
- Manuell sjekkliste i revisjonen (NVDA, kontrastverktøy, tastatur, ekte 200 % zoom) er ikke utført; storyen står til review til den er fylt ut.
- F-3 (minor, 2.4.7): Chromium runder 1,5 px fokusring ned til 1 px. Avgjør 1,5 px (DESIGN.md) eller 2 px.
