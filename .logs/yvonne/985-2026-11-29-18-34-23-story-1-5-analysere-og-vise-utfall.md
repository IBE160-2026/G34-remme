# Story 1.5: Analysere og vise utfall

## 2026-11-29 kl. 18:34 — Yvonne

### Oppgave
Kjøre `bmad-build-auto` uten menneske for story 1.5 (epic 1, sprint-nøkkel `1-5-analysere-og-vise-utfall`): koble «Analyser» til `POST /api/analyze` og vise «Analyserer …», resultat eller rolig melding. Deretter nettleserkontroll i demomodus med Playwright.

### Plan
- Spec: [spec-1-5-analysere-og-vise-utfall.md](../../.docs/implementation-artifacts/spec-1-5-analysere-og-vise-utfall.md) (bygd på epic-1-kontekst, story 1.4-spec, EXPERIENCE og mockup 02/04).
- Implementering via subagent, verifisering, fire review-lag (blind, edge case, verification gap, intent alignment), triage og patch.
- Nettleserkontroll: demo-backend (`ANTHROPIC_API_KEY=`) + `next dev`, Playwright-skript i scratch-mappa.

### Resultat
- Commit `74a28fe627e973029c3a25ab6f6858999206de56` (gren `epic/1`, ikke pushet): `analyze()` i `frontend/lib/api/client.ts`, tilstandsmaskin i `components/home.tsx`, `analyzing`/`message` i `input-wizard.tsx`, ny `components/result-view.tsx` (minimal: «Du er på X %.» + «← Endre CV eller annonse»), tekster i `lib/messages.ts`, tester.
- Review: 26 funn (0 high, 0 medium, 20 low, 6 false). Tre patcher: fokus på scoren når resultatet vises, skrivebeskyttet åpent felt og deaktivert «Neste» under analyse, test av 90 s-tidsgrensen. Ingenting utsatt.
- Verifisering: lint, prettier, tsc, 126 Vitest-tester, `next build`; pytest 284 bestått; genererte API-filer uendret. CRLF i subagentens filer ble normalisert til LF før commit.
- Nettleserkontroll (demomodus, `/api/status` → `demo: true`): «Bruk eksempel» → «Analyser» → «Analyserer …» (knapp, «Endre» og «Bruk eksempel» deaktivert, live-region) → «Du er på 63 %.» med `#oversikt`, én POST, fokus på scoren, ingenting i storage. Omlasting → input med feltene, ingen hash. Egen tekst → «Ekte analyse krever API-nøkkel – se README». Simulert `no_requirements`, `text_too_long`, 500 og nettverksfeil gir riktige meldinger med «Analyser» aktiv. Tilbakelenken virker. To konsollfeil, begge Chromiums nettverkslogg for den bevisst simulerte 500-en og nettverksfeilen; ingen app-feil, ingen rettelser.

### Åpne punkter
- `inFlight`-vakta i `Home` dekkes ikke av en test (den deaktiverte knappen stopper klikkene først).
- En utfallsmelding blir stående etter at et felt endres, til neste «Analyser».
- Story 1.6: resultatvisningen er en plassholder uten overskrift; fokusrammen rundt scoren går over hele bredden, og tilbakelenken åpner ikke steg 1.
- Meldingen får en ekstra hårfin linje under seg (meldingens `border-y` + steg 3-blokkens `border-t`).
- Verifiseringskommandoen `git diff --exit-code lib/api` i specene slår ut på håndskrevne `client.ts`-endringer; den bør avgrenses til de genererte filene.
