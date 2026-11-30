# Story 3.3: Effort og max_tokens for Opus 5.5

## 2026-11-30 kl. 21:53 — Yvonne

### Oppgave
Velge effort og `max_tokens` for `claude-opus-5-5` ut fra testsettet (`/bmad-build 3-3-…`), med en rapport for startoppsettet `medium`/6000, en sammenligning og et begrunnet valg.

### Plan
- Spec: [spec-3-3-effort-og-max-tokens-for-opus-5-5-ut-fra-testsettet.md](../../.docs/implementation-artifacts/spec-3-3-effort-og-max-tokens-for-opus-5-5-ut-fra-testsettet.md).
- Avgjørelser fra Yvonne: ingen ny `low`/7000-kjøring (rapport -2 med norske A3-nøkkelord brukes), én `medium`/6000-kjøring, Claude foreslår manuelle koblinger, og grensetilfellene fra 2.2 sendes videre til 3.5.
- Kjøre testsettet, skrive sammenligningen, velge oppsett etter valgregelen, føre valget i memloggen og AD-8, og kjøre review i tre lag.

### Resultat
- Ekte kjøring med `medium`/6000: 15/15 `result`, 0,855536 USD. SM-1 100 %, SM-2 5/5, SM-3 83,0 %, SM-C1 −5,4 %, høyest 0,78 kr og 26,2 s. Epic 3 har brukt ca. 1,40 av 2 USD.
- Valg: `low`/7000 beholdes. Begge oppsettene består alle målene, men `low` er billigst (0,35 mot 0,55 kr i snitt), og `medium`/6000 feilet på verste tilfelle i 2.4. Adapter og tester er uendret.
- Nye filer: `.docs/testset-results/valg-av-effort-og-max-tokens.md` og `2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.md`. Memloggen, AD-8 og Deferred-raden i spinen er oppdatert.
- Det foreløpige må-kravet i begge rapportene er det uttatte A2-03, foreslått som «ikke i fasiten».
- pytest: 467 passed. ruff er rent. Review: 10 rettelser, ingen funn utsatt.
- Commit `0576e1d`. Sprint-status for 3.3 er `review`.
- `epic/3` er pushet (til `f870bff`), og PR #4 har fått story 3.3 i tittel og beskrivelse (ikke merget).
- Lukket i `issues.md`: «`effort: low` er ikke kvalitetsvurdert mot testsettet». Grensetilfellene fra 2.2 er sendt videre til story 3.5.

### Åpne punkter
- Bekreft forslagene til manuelle avgjørelser (A2/C2 M2 i `low` og M1 i `medium` = uttatt A2-03) i `valg-av-effort-og-max-tokens.md`.
