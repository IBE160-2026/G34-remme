# Story 1.6: Resultatoversikt

## 2026-11-29 kl. 18:44 — Yvonne

### Oppgave
Implementere `.docs/implementation-artifacts/spec-1-6-resultatoversikt.md`: bygge resultatoversikten (trinn 1 av 4) i tre marger, med innholdsfortegnelse, score, potensiell score, poengstripe, fordeling, sidenoter og demomerker, og la «← Endre CV eller annonse» åpne steg 1.

### Plan
- Spesifikasjon: [spec-1-6-resultatoversikt.md](../../.docs/implementation-artifacts/spec-1-6-resultatoversikt.md)
- Tekster og formatterere i `lib/messages.ts`, dypere `isAnalysisResult`, ny `ResultView`, `startAtCv` i veiviseren, kobling i `Home`, tester per I/O-rad.

### Resultat
- `frontend/lib/messages.ts`: innholdsfortegnelse-/status-/sidenotetekster, `DEMO_MARGIN_LINE`, `formatPercent`, `formatPoints`, `formatPointsLine`, `formatPotential`, `formatQuote`, `formatDistribution`.
- `frontend/lib/api/client.ts`: `isAnalysisResult` sjekker nå `counts.*` og hvert krav (text, type, status, downgraded, rejected_quote).
- `frontend/components/result-view.tsx`: oversikten med nav «Gjennomgang», h1-score (fokus, `w-fit`, i `aria-live`), ingress, stripe, poeng, fordelingsrader, «Neste: Dette er bra», «Trinn 1 av 4», sidenoter, demomerke og loddrett marglinje.
- `frontend/components/example-badge.tsx` (ny, flyttet ut av veiviseren), `input-wizard.tsx` (`startAtCv`, steg 3 mister `border-t` når melding vises), `home.tsx` (tre-marg-grid, `demo` og `startAtCv`).
- Tester: ny `result-view.test.tsx`, utvidet `home`, `input-wizard`, `client`, `messages`. 155 Vitest-tester, lint, prettier, tsc, build, 284 pytest og OpenAPI-diff er grønne. Demobackendens eksempelsvar har riktig form for den nye valideringen.
- Lukket punkter fra 1.5 (plassholder-visning, ekstra hårlinje) og 2026-11-17 (tekster uten PRD-kilde, avgjort i spec).
- Ikke committet (overlatt til den som kaller).

### Åpne punkter
- Manuell sjekk i nettleser (demo, «Bruk eksempel» → «Analyser» → oversikt → tilbake) er ikke gjort; utseendet til marglinje og stripe er ikke sett visuelt.
- Innholdsfortegnelsen og sidenotene bruker h2 før lesekolonnens h1 i DOM-rekkefølgen; sjekk mot axe i story 1.9.

## Tillegg etter review og nettlesersjekk

- Review: 26 funn (15 lave, 11 falske). Rettet: mellomrom mellom etikett og antall i innholdsfortegnelsen, «Gjennomgang» er ikke lenger overskrift (h1 kommer først), nye tester for `counts` og rekkefølgen i Sitatkontrollen, testdata for nedgraderte krav. Utsatt: to knapper med navnet «Analyser» (fra story 1.4).
- Kodecommit: a909f467ef2a29ea235d25c86f261e47e39b7b88.
- Nettlesersjekk i demomodus (Playwright, 1440 px): oversikt, stripe, fordeling, sidenoter, merke og marglinje, fokusramme rundt scoren, tilbakelenke til steg 1 og meldingslinjer stemmer. 0 konsollfeil fra appen.
