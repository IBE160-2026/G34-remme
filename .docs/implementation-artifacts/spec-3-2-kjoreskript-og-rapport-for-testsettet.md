---
title: 'Story 3.2: Kjøreskript og rapport for testsettet'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '9847b74c29e19521b7707f204c216cdead70f276'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** SM-1, SM-2, SM-3, SM-C1, tokens og kostnad kan ikke måles før noe kjører testsettet fra 3.1 mot ekte Claude og skriver en rapport. 3.3 trenger samme måling på nytt med annet effort eller `max_tokens`.

**Approach:** `backend/scripts/run_testset.py` kjører `analyze(demo=False)` med `AnthropicExtractor` (`claude-opus-5-5`) for alle 15 kombinasjoner, kobler modellens krav til fasit-ID med nøkkelordene og skriver `.docs/testset-results/<dato>-<modell>[-oppsett].md` med målene. Rapport og terminal har bare fasit-ID, status, tall og utfall.

## Boundaries & Constraints

**Always:**
- Uten `ANTHROPIC_API_KEY` (tom eller blank etter `Settings()`) stopper skriptet med en tydelig melding og exit-kode ≠ 0 før noen klient lages.
- Modellen er alltid `claude-opus-5-5` (`DEFAULT_MODEL`), uansett `ANTHROPIC_MODEL`. Standard effort og `max_tokens` er adapterens `EFFORT`/`MAX_TOKENS`; `--effort` og `--max-tokens` overstyrer for denne kjøringen.
- Filnavn: standardoppsett → `<dato>-claude-opus-5-5.md`; annet oppsett → `<dato>-claude-opus-5-5-effort-<e>-max-tokens-<n>.md`. Finnes fila, får den `-2`, `-3` … Ingen rapport overskrives (dagens fil fra 2.4 finnes allerede).
- Rapporten oppgir modell, effort, `max_tokens`, dato, full commit-hash (og «ucommittede endringer» når treet ikke er rent), prisene og kursen fra `pricing.py`.
- AD-7: ingen CV-tekst, annonsetekst, sitater, hint, kravtekst fra modellen eller modellsvar i rapport eller terminal. Modellens krav uten kobling vises som `M<n>` (rekkefølge i svaret) med type og status.
- pytest kjører aldri skriptet mot nettet; testene bruker en falsk extractor.
- **Avgjørelse (Yvonne, 2026-11-30): lokal hjelpefil.** Skriptet skriver modellens kravtekster (bare `text` per `M<n>` og par, aldri sitat, hint eller CV-tekst) til `.docs/testset-results/lokal/<rapportnavn>.json`. Mappa står i `.gitignore` og committes aldri. Rapporten viser stien og at Yvonne noterer avgjørelsen i rapporten.
- **Avgjørelse (Yvonne, 2026-11-30): én ekte kjøring i storyen** med standardoppsettet (15 kall, anslått 0,30–0,60 USD av budsjettet på 2 USD). Rapporten committes.

**Never:**
- Ingen endring i prompt, domene, API, frontend eller fasit. Ingen endring av `EFFORT`/`MAX_TOKENS`-verdiene (story 3.3).
- Ingen kjøring som kan gå over budsjettet på 2 USD for epic 3 uten å spørre Yvonne.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Uten nøkkel | `ANTHROPIC_API_KEY=""` | melding på norsk, exit 1 | ingen klient lages, ingen rapport |
| Normal kjøring | nøkkel, standardoppsett | 15 linjer i terminalen (par, utfall, s, kr), rapportfil | — |
| Analyse feiler | `analysis_failed` på ett par | raden viser utfall og årsak; parets fasitkrav telles som ikke funnet og feil status | kjøringen fortsetter |
| Rapport finnes | samme dato og oppsett | ny fil med `-2` | aldri overskriving |
| Uavklart kobling | modellkrav med 0 treff eller lik toppscore | listet som `M<n>` med kandidat-ID-er under «Til manuell avgjørelse» | teller som ikke koblet i tallene |

</frozen-after-approval>

## Code Map

- `backend/app/analysis/pipeline.py` -- `analyze(cv, annonse, *, demo, extractor)` → `AnalysisOutcome` (`outcome`, `result`, `model`, `usage`, `reason`). Gjenbrukes uendret.
- `backend/app/llm/anthropic_adapter.py` -- `AnthropicExtractor(api_key, model, client=None)`; `EFFORT`/`MAX_TOKENS` er modulkonstanter brukt i `extract`. Får valgfrie `effort`/`max_tokens` i konstruktøren (standard = konstantene), slik at skriptet ikke patcher modulen.
- `backend/app/llm/pricing.py` -- `cost_usd(usage, model)`, `PRICES_USD_PER_MTOK`, `USD_TO_NOK`. Eneste kilde til priser.
- `backend/app/config.py` -- `Settings()` leser `.env` i repo-roten; `DEFAULT_MODEL`.
- `backend/app/domain/model.py` -- `Requirement.downgraded`, `Counts.downgraded`; et nedgradert krav har `status="missing"`, så antall sitater = met + partial + downgraded.
- `backend/testset/fasit.json` -- `annonser[].krav[]` (`id`, `type`, `nokkelord`), `cver[]`, `kombinasjoner[]` (`annonse`, `cv`, `status`). 49 krav, 13 must, 147 forventede statuser, 57 met. A1 har ingen må-krav.
- `backend/scripts/lag_fasit_oversikt.py` -- mønster for stier (`BACKEND_DIR`, `parents[1]`) og skrivemåte (UTF-8, `newline="\n"`).
- `backend/tests/conftest.py` -- autouse-fixture stopper ekte `Anthropic`; `fake_anthropic` for adaptertester.
- `.docs/testset-results/2026-11-30-claude-opus-5-5.md` -- finnes fra 2.4; må ikke overskrives.

## Tasks & Acceptance

**Execution:**
- [x] `backend/app/llm/anthropic_adapter.py` -- valgfrie `effort`/`max_tokens` i `AnthropicExtractor.__init__`, brukt i kallet -- skriptet kan variere oppsettet uten å endre standardverdiene.
- [x] `backend/scripts/run_testset.py` (ny) -- argumenter, nøkkelsjekk, kjøring av 15 par med tidtaking, kobling, målene og rapport, delt i rene funksjoner (`match_requirements`, `compute_metrics`, `render_report`, `report_path`) og `main()`. `--max-usd` (standard 1,00) stopper før neste par når summert kostnad har passert grensen, og rapporten sier at kjøringen er ufullstendig.
- [x] `backend/tests/test_run_testset.py` (ny) -- matrisen over med falsk extractor: nøkkelsjekk, filnavn og `-2`, kobling (entydig, 0 treff, lik toppscore), mål med bestått/ikke bestått, flagg over 2 kr/60 s, og at rapport og terminal ikke har tekst fra CV, sitater, hint eller kravtekst.
- [x] `.gitignore` -- legg til `.docs/testset-results/lokal/` -- kravtekstene committes aldri.
- [x] `.docs/testset-results/<dato>-claude-opus-5-5[-n].md` -- én ekte kjøring med standardoppsettet etter grønn verifisering; stopp og spør hvis løpende kostnad passerer 1,00 USD.
- [x] `backend/tests/test_anthropic_adapter.py` -- overstyrt effort og `max_tokens` sendes i kallet; standard er uendret.

**Acceptance Criteria:**
- Given en kjøring, when rapporten leses, then SM-1 viser antall sitater, `downgraded` og andel ordrett, med 100 % som bestått/ikke bestått.
- Given rapporten, when SM-2 leses, then den viser per annonse funne og manglende må-ID-er og om målet holder (alle må-krav i ≥ 4 av 5 annonser, maks 1 bommet i én annonse).
- Given rapporten, when SM-3 og SM-C1 leses, then den viser andel riktig status (≥ 70 %), antall må-krav som er `missing` i fasiten men `met` (0) og avvik i antall truffet (≤ 20 %), hver med bestått/ikke bestått.
- Given rapporten, when kostnadsdelen leses, then den viser per par utfall, sekunder, tokens inn/ut, USD og kr, høyeste og gjennomsnitt, og markerer hver analyse over 2 kr eller 60 s.
- Given endringene, when `ANTHROPIC_API_KEY= uv run pytest -q` kjøres i `backend/`, then alle tester består uten nettverk.

## Implementation Notes

- Implementert direkte fra spec-en i hovedsesjonen (ingen subagent).
- Fasiten har nå 47 krav, 141 forventede statuser og 56 `met` (Yvonne tok ut A2-03 og A3-08 i 3.1). Code Map-tallene 49/147/57 er utdaterte; skriptet regner alt fra `fasit.json`.
- `M<n>` er rekkefølgen i det ferdige resultatet (etter sitatkontroll og sortering), ikke i modellsvaret. Rapport og lokal fil bruker samme nummerering.
- Terminalen settes til UTF-8 når skriptet kjøres direkte (Windows-konsollen viste æøå feil).
- Ekte kjøring 2026-11-30: 15/15 `result`, 0,5386 USD (5,18 kr), høyest 0,43 kr og 11,4 s. Rapporten ble `2026-11-30-claude-opus-5-5-2.md`, fordi 2.4-rapporten har standardnavnet. SM-1 100 %, SM-3 71,6 %, SM-C1 -19,6 %, SM-2 ikke bestått før manuelle avgjørelser.
- Funn: modellen skriver kravtekst på CV-ens språk. A3 (engelsk annonse, engelske nøkkelord) kobles nesten ikke for de norske CV-ene C1/C2 (22 uavklarte modellkrav totalt, 11 fra A3/C1–C2). SM-2-bommen for A3 er derfor trolig en koblingssvakhet, ikke uttrekksfeil. Fasiten er ikke endret (Never-regelen); norske nøkkelord for A3 er en avgjørelse for Yvonne.

## Spec Change Log

## Review Triage Log

### 2026-11-30 — Review pass
- verdicts: 24 findings — high 0, medium 3, low 16, false 2, maybe-false 0 (+3 reject on rule)
- findings:
  - `[medium]` `[patch]` (blind, edge) Ctrl-C midt i kjøringen mister alt som er betalt — `run()` fanger `KeyboardInterrupt` og gir delrapport; ny test.
  - `[medium]` `[patch]` (verification-gap) standardfabrikken i `main()` ble aldri kjørt, så `--effort`/`--max-tokens`/fast modell var utestet — ny test med `fake_anthropic` og `ANTHROPIC_MODEL=claude-other`.
  - `[medium]` `[patch]` (verification-gap) ingen test av at SM-2 kan feile — feilet-par-testen sjekker verdikten; ny test for 1 bom (bestått), 2 bom i én annonse og bom i to annonser (ikke bestått).
  - `[low]` `[patch]` (blind, edge, verification-gap) `--effort` var fri tekst (feil kall, rart filnavn) — `choices` med low/medium/high/xhigh/max.
  - `[low]` `[patch]` (blind, edge) ukjent pris telte ikke mot budsjettet — teller med dyreste kjente pris; ny test.
  - `[low]` `[patch]` (edge) `--max-usd` 0, negativ, nan eller inf — `parser.error`.
  - `[low]` `[patch]` (edge) `>=` mot «passert» — endret til `>`.
  - `[low]` `[patch]` (blind, edge) nøkkelord som delstreng («it» i «with») — treff må starte ved ordgrense; ny test. Gir samme koblinger på den ekte kjøringen (sjekket mot lokal fil).
  - `[low]` `[patch]` (blind) «må-krav som mangler, men er truffet = 0» kan være grønn fordi koblingen feilet — merkes «foreløpig» med antall ukoblede må-krav som er `met`.
  - `[low]` `[patch]` (blind) A1 uten må-krav teller som bestått annonse i SM-2 — står nå i rapporten.
  - `[low]` `[patch]` (edge) total og snitt undervurderes uten varsel når usage mangler — linja teller alle uten kjent kostnad; ny test for feil uten usage.
  - `[low]` `[patch]` (blind) 60 s-flagget ble ikke testet alene — ny test med billig par på 61 s.
  - `[low]` `[patch]` (blind) personverntesten sjekket ikke annonsetekst — sjekker nå annonselinjer også.
  - `[low]` `[defer]` (verification-gap) `commit_info()` er utestet — lite hjelpeverktøy, lett å sjekke mot `git log`; se deferred-work.
  - `[low]` `[reject]` (blind) manuelle avgjørelser endrer ikke tallene — intensjonen (frosset) sier at avgjørelsen noteres i rapporten; en re-score-funksjon er ny flate. Nevnt for Yvonne.
  - `[low]` `[reject]` (blind) A1-01/A1-07 og A1-10 kobles systematisk ikke — det er nøkkelordene i fasiten; fasiten endres ikke i denne storyen (Never).
  - `[low]` `[reject]` (blind) rapporten viser ikke `outcome.model` ved fallback — fallbackmodellen prises per modell i `usage.iterations`; egen kolonne er ny flate.
  - `[low]` `[reject]` (blind) `sm3_pass` brukes ikke i rapporten — AC-en vil ha andel og må-krav som egne rader med egen verdikt; feltet brukes av testene.
  - `[low]` `[reject]` (blind) rapporten peker på commit uten skriptet — rapport og skript committes i samme commit, og merknaden «ucommittede endringer» står i rapporten.
  - `[low]` `[reject]` (edge) lokal JSON kan overskrives hvis `.md` er slettet — krever manuell sletting; lite sannsynlig.
  - `[low]` `[reject]` (blind) `commit_info`-, usage-None- og ukjent-pris-grener utestet — usage-None og ukjent pris er dekket av nye tester; `commit_info` er utsatt over.
  - `[false]` `[reject]` (blind) sprint-status `in-progress` mot spec `in-review` — synkes i step 5.
  - `[false]` `[reject]` (verification-gap, other) feilet par teller ikke som feil status — sporet: `got` er tom for paret, testen dekker antallet indirekte via SM-2.
  - `[reject]` (blind) Design Notes har gamle tall (147/57) — fiksen er å redigere spec-en (regel); står i Implementation Notes.

## Design Notes

- **Kobling:** for hvert modellkrav telles fasitkravene i samme annonse der minst ett nøkkelord står i kravteksten (store/små bokstaver ignoreres). Én kandidat med høyest antall treff → koblet. 0 treff eller lik toppscore → uavklart. Flere modellkrav kan kobles til samme fasit-ID (modellen deler et krav); da gjelder den laveste statusen.
- **SM-2:** et må-krav er funnet for en annonse når det er koblet i alle 3 kjøringene for annonsen (strengt). Rapporten viser også 0–3 per ID.
- **SM-3:** andel av de 147 fasitstatusene der koblet status etter sitatkontrollen er lik fasiten. Ukoblet fasitkrav teller som feil.
- **SM-C1:** sum `met` over koblede fasitkrav i alle 15 par mot fasitens 57. Ukoblede `met` vises som eget tall.

## Verification

**Commands:**
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: alle består.
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run lint-imports` -- expected: rent, 3 kontrakter holder.
- `cd backend && ANTHROPIC_API_KEY= uv run python scripts/run_testset.py` -- expected: tydelig melding, exit 1, ingen kall.

**Manual checks (if no CLI):**
- Søk i rapporten etter ord fra CV-ene og sitater: ingen treff.
