# Story 2.4: Kostnad og tokens

## 2026-11-30 kl. 17:15 — Yvonne

### Oppgave
Gjennomføre story 2.4 «Kostnad og tokens per analyse», siste story i epic 2, med `bmad-build-auto` på grenen `epic/2`. De åpne punktene som pekte på 2.4 (tokens ved `max_tokens`, refusal, `ValidationError` og fallback; toppnivå-usage ved avvist fallback-hop; kall som forlates etter 60 s) skulle vurderes i spec-arbeidet. Taket for ekte Claude-kall var 0,50 USD, med bare fiktive tekster.

### Plan
- Spec: [spec-2-4-kostnad-og-tokens-per-analyse.md](../../.docs/implementation-artifacts/spec-2-4-kostnad-og-tokens-per-analyse.md)
- Workflowen: spec, implementering i egen subagent, verifisering, matrise-audit og review med fire linser.
- Bytte `beta.messages.parse` mot `beta.messages.create` med samme strukturerte output, slik at usage og modell beholdes ved alle besvarte kall. Summere `usage.iterations` per modell, prise med konstanter på ett sted, logge `cost {usd, nok}`, og logge en egen linje når et forlatt kall svarer sent.
- Måle verste tilfelle én gang mot ekte Claude med fiktive tekster på ca. 15 000 tegn per felt.

### Resultat
- Commits på `epic/2`, pushet til origin:
  - `b76235f` «Story 2.4: Kostnad og tokens per analyse»
  - `7f0b754` «Sprint-status: story 2.4 og epic 2 done»
- `backend/app/llm/pricing.py` (ny): priser og kurs på ett sted. Opus 5.5 $4/$20, fallback-målene Opus 5 og Opus 4.8 $5/$25, 1 USD = 9,61 kr. Ukjent modell gir `cost` null.
- `backend/app/llm/anthropic_adapter.py`: `create` i stedet for `parse` (samme kropp, låst i test mot SDK-ens format). Svaret er siste tekstblokk etter siste `fallback`-blokk. Tokens summeres over `usage.iterations`. Et forlatt kall som svarer etter fristen gir én linje `{"event": "abandoned_call", ...}` uten innhold.
- Avklart: toppnivå-usage dekker bare forsøket som ga svaret; `usage.iterations` er kilden per forsøk (claude-api-skillen, refusal-seksjonen).
- `MAX_TOKENS` 6000 → 7000 og `EFFORT` medium → low, fordi verste tilfelle endte i `max_tokens`. Begrunnelse og gamle/nye verdier står i memloggen.
- Ekte Claude-kall (fiktive tekster i `backend/tests/fixtures/worst_case/`, 14 917 og 14 950 tegn, 40 krav):

  | Kall | Innstilling | `stop_reason` | Utfall | Tokens inn / ut | USD | NOK | Tid |
  |------|-------------|---------------|--------|-----------------|-----|-----|-----|
  | 1 | 6000 / medium | `max_tokens` | `analysis_failed` | 14 966 / 6 000 | 0,179864 | 1,73 | 44,4 s |
  | 2 | 7000 / low | `end_turn` | `result` | 14 966 / 3 620 | 0,132264 | 1,27 | 26,0 s |

  Totalt 2 kall, 0,312 USD (tak 0,50 USD). Hele prosjektet har nå brukt ca. 0,43 USD av 1,20 USD. Tabellen står også i `.docs/testset-results/2026-11-30-claude-opus-5-5.md`.
- Review: 31 funn (7 medium, 19 lave, 5 falske). Fire rettet (deterministiske tester for kappløpet i `_call_with_deadline`, testnavn, `RESPONSE_MODEL` i rutetesten, advarsel i stedet for stille `pass`). Fire utsatt (se Åpne punkter), resten avvist med begrunnelse i spec-en.
- Verifisering:
  - pytest: 410 bestått. ruff, format og lint-imports (3 kontrakter) rene.
  - Vitest: 218 bestått.
  - Playwright (e2e): 22 bestått.
  - Ingen endring i `frontend/`, ingen CRLF i endrede filer, portene 3000 og 8000 ledige, ingen skript eller nøkkel i repoet.
- Lukket i `issues.md`: tokens ved `max_tokens`/refusal i `parse()`, toppnivå-usage ved avvist fallback-hop, `ValidationError` med feil modell og uten tokens, forlatt kall uten tokens i loggen, og (i kode) fallback med ikke-JSON-tekst fra avvist modell.

### Åpne punkter
- Verste tilfelle med 7000/low: svaret ble ikke lagret, og antall krav, nedgraderinger og `usage.iterations` ble ikke registrert (måleskriptet krasjet). Et tredje kall kunne gått over taket. Kjør på nytt i story 3.2/3.3.
- `effort: low` er ikke kvalitetsvurdert mot testsettet; prompten ble finjustert med medium i 2.2 (story 3.3).
- 2 kr-taket er ingen hard grense: tettere tekst gir flere tokens, og `fallbacks="default"` kan ikke begrense `max_tokens` for fallback-modellen ($5/$25, ca. 2,4 kr ved fullt svar) (story 3.3).
- Fallback-håndteringen (iterations, fallback-blokk, tekst fra avvist forsøk) er bare testet med fakes; ingen ekte fallback-svar er sett.
- AD-8 i `ARCHITECTURE-SPINE.md` nevner fortsatt `parse`, 6000 og medium; endringene står bare i memloggen.
