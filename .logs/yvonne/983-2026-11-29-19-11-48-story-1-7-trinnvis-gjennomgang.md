# Story 1.7: Trinnvis gjennomgang

## 2026-11-29 kl. 19:11 — Yvonne

### Oppgave
Kjøre `bmad-build-auto` for story 1.7 (epic 1): gjøre lenkene i innholdsfortegnelsen, fordelingsradene og «Neste: Dette er bra» til ekte navigering mellom trinnene, med trinn 2–4, sitater og hint, Forrige/Neste, avslutning og «Vis alt på én side». Deretter nettlesersjekk i demomodus.

### Plan
- Spesifikasjon: [spec-1-7-trinnvis-gjennomgang.md](../../.docs/implementation-artifacts/spec-1-7-trinnvis-gjennomgang.md)
- Hashen som ruter i `ResultView` (`hashchange`), vanlige `<a href="#…">` som navigering, fokus til overskriften ved hvert trinnbytte.
- Fire reviewlag (blind, edge case, verification gap, intent), deretter Playwright-sjekk mot demobackend.

### Resultat
- Commit `2f469a42aaa5803b121a5c5a572499c341df3919` (Story 1.7: trinnvis gjennomgang) på `epic/1`, ikke pushet.
- `frontend/components/result-view.tsx` (ruting, aktiv innholdsfortegnelse, sticky marg, «Vis alt»-veksling), nye `components/result/steps.tsx` og `shared.tsx`, tekster i `lib/messages.ts`, `quote`/`hint`-sjekk i `lib/api/client.ts`, tester.
- Review: 25 funn (17 low, 8 false); 6 low patchet (tester og fjernet re-eksport), ingen utsatt.
- Verifisering: lint, prettier, tsc, 184 Vitest-tester, build, 284 pytest og OpenAPI-diff grønne.
- Nettlesersjekk (Playwright, demomodus, 1440×1000): oversikt → Neste gjennom trinn 2–4 med sitater, hint og nedgradert hint → avslutning → Forrige → nettleserens tilbake/frem → innholdsfortegnelse og fordelingsrad → ukjent hash → `#alt` (sticky innholdsfortegnelse) → «Vis ett trinn om gangen» → «Endre CV eller annonse». Fokus og `aria-current` fulgte hver gang. 0 konsollfeil fra appen, ingen rettelser nødvendig. Skjermbilder `1-7-*.png` i scratch-mappa.

### Åpne punkter
- Eldre trinn-hasher blir liggende i nettleserhistorikken etter «Endre CV eller annonse»; tilbakeknappen på inputsiden endrer da bare hashen.
