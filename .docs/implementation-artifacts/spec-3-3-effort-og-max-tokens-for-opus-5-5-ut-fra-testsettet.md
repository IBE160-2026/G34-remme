---
title: 'Story 3.3: Effort og max_tokens for Opus 5.5 ut fra testsettet'
type: 'chore'
created: '2026-11-30'
status: 'done'
baseline_commit: 'ac3c69a8d449c1d8db2b6b2d4c322d41cbee22ef'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Effort og `max_tokens` (nå `low`/7000 fra 2.4) er ikke valgt ut fra testsettet. Storyen krever en rapport for startoppsettet `medium`/6000, en sammenligning og et begrunnet valg.

**Approach:** Kjør testsettet med `medium`/6000, sammenlign med `low`/7000 og velg det billigste oppsettet som består alle målene. Valget føres i memloggen og AD-8.

## Boundaries & Constraints

**Always:**
- **Avgjørelse (Yvonne, 2026-11-30):** ingen ny `low`/7000-kjøring. Bruk `2026-11-30-claude-opus-5-5-2.md` med tallene i «Ny kobling etter norske nøkkelord for A3».
- **Avgjørelse (Yvonne, 2026-11-30):** én `medium`/6000-kjøring med `--max-usd 1.30`. Det gjenstår 1,46 USD, og ett par koster maks ca. 0,14 USD.
- **Avgjørelse (Yvonne, 2026-11-30):** for ukoblede må-krav som er `met` («foreløpig») foreslår Claude avgjørelser fra den lokale fila. Forslagene skrives med bare ID og merkes «forslag – bekreftes av Yvonne», og de brukes i valget.
- **Avgjørelse (Yvonne, 2026-11-30):** grensetilfellene fra 2.2 (års-krav `met` på et datospenn og betinget hint) står i sammenligningen som «ikke målt (AD-7)» og føres i `issues.md` til 3.5.
- Valgregel: SM-2, SM-3 (≥ 70 %, 0 må-krav som mangler blir truffet) og SM-C1 (≤ 20 %) består. Ingen analyse er over 2 kr eller 60 s, og ingen er `analysis_failed`. Består begge, velges det billigste. Verste tilfelle fra 2.4 tas med i vurderingen: der endte `medium`/6000 med `max_tokens` og feilet.
- Bare `claude-opus-5-5`. AD-7: bare ID, `M<n>`, status og tall.

**Never:**
- Ingen endring i prompt, domene, API, frontend, fasit eller `run_testset.py`. Epic 3 skal ikke gå over 2 USD.

## I/O & Edge-Case Matrix

| Scenario | Expected Behavior |
|----------|-------------------|
| Begge består | `low`/7000 velges, verdiene er uendret, og valget føres i memloggen |
| Bare `medium` består | `medium` velges bare hvis verste tilfelle er løst. Ellers står det rett ut hva som ikke holder, og det blir et issue |
| Ingen består | de målene som ikke holder navngis, med tiltak (prompt eller issue). Verdiene beholdes |
| Kjøringen stoppes | delrapporten merkes ufullstendig i sammenligningen |

</frozen-after-approval>

## Code Map

- `backend/scripts/run_testset.py` -- uendret. Gir `<dato>-claude-opus-5-5-effort-medium-max-tokens-6000.md` og `lokal/<navn>.json`.
- `.docs/testset-results/2026-11-30-claude-opus-5-5-2.md` -- `low`/7000 etter ny kobling: SM-1 100 %, SM-2 5/5, SM-3 78,7 %, SM-C1 −16,1 %, 0 feilet, kr høyest 0,4281 og snitt 0,3451, s høyest 11,4 og snitt 8,5. Det foreløpige må-kravet er A2/C2 M2, som tilsvarer det uttatte A2-03.
- `.docs/testset-results/2026-11-30-claude-opus-5-5.md` -- verste tilfelle fra 2.4.
- `backend/app/llm/anthropic_adapter.py:38-39`, `backend/tests/test_anthropic_adapter.py:86-114`, `backend/tests/test_run_testset.py:204,408-431` -- endres bare hvis verdiene endres.
- `architecture-G34-remme-2026-11-16/.memlog.md` og `ARCHITECTURE-SPINE.md:146,339` -- AD-8-linjen og Deferred-raden.
- `.env.example:4`, `backend/app/config.py:11` -- standard `claude-opus-5-5`. Verifiseres.

## Tasks & Acceptance

**Execution:**
- [x] Rapport -- `cd backend && uv run python scripts/run_testset.py --effort medium --max-tokens 6000 --max-usd 1.30` etter grønn pytest.
- [x] `.docs/testset-results/valg-av-effort-og-max-tokens.md` (ny) -- tabell per oppsett, forslag til avgjørelser, verste tilfelle, valget med begrunnelse og lenker, fallback-risiko og grensetilfellene.
- [x] `.memlog.md`, `ARCHITECTURE-SPINE.md` -- dato, gammel og ny verdi eller «uendret», lenke til sammenligningen.
- [x] Adapter og tester -- bare ved endring.

**Acceptance Criteria:**
- Given sammenligningen, when den leses, then hvert oppsett har SM-1, SM-2, SM-3, SM-C1, antall `analysis_failed` og snitt og høyest for kr og s, og valget viser til rapportene.
- Given valgt oppsett, when rapporten for det leses, then valgregelen holder.
- Given repoet, when `ANTHROPIC_API_KEY= uv run pytest -q` kjøres i `backend/`, then alt er grønt.

## Implementation Notes

- Implementert direkte i hovedsesjonen, uten subagent, fordi det ekte kallet skulle kjøres under oppsyn.
- Ekte kjøring med `medium`/6000: 15/15 `result`, 0,855536 USD (8,22 kr). Epic 3 har nå brukt ca. 1,40 av 2 USD (0,54 før + 0,86), og det gjenstår ca. 0,60 USD. SM-1 100 %, SM-2 5/5, SM-3 83,0 %, SM-C1 −5,4 %. Høyest 0,78 kr og 26,2 s.
- Begge oppsettene består. Matriseraden «Begge består» gjelder: `low`/7000 er valgt, og adapter og tester er uendret. Derfor er det ingen nye tester. Matriseradene er valgregler, ikke kodeoppførsel.
- Det foreløpige må-kravet i begge rapportene er det samme kravet: «reisevei», det uttatte A2-03. Forslaget står i sammenligningen.
- Personvernsjekk: ingen ord på 8 tegn eller mer fra CV-ene finnes i den nye rapporten. I sammenligningen fantes bare «eksempel», som er et vanlig ord. `lokal/` er ignorert. Etter review er det også sjekket for egennavn fra CV-ene (store forbokstaver, 4 tegn eller mer): 0 treff i begge filene.
- Verifisering: `ANTHROPIC_API_KEY= uv run pytest -q` ga 467 passed. `ruff check` og `ruff format --check` er rene.

## Spec Change Log

## Review Triage Log

### 2026-11-30 — Review pass
- verdicts: 17 funn — high 0, medium 1, low 10, false 3, avvist på regel 3
- findings:
  - `[medium]` `[patch]` (blind, edge) Sammenligningen sier at grensetilfellene er ført i `issues.md`, men issues sendte dem fortsatt til testsettet — punktene i `issues.md` er sendt videre til story 3.5. `effort: low` er markert løst, og fallback-punktet er merket at det fortsatt er åpent.
  - `[low]` `[patch]` (blind, edge) AD-8 sa «åpen risiko, Story 3.3» — peker nå til sammenligningen som fortsatt åpen.
  - `[low]` `[patch]` (blind) «god margin» overdrev SM-C1 — teksten sier nå at marginen er smal og at det er én kjøring per oppsett.
  - `[low]` `[patch]` (blind) skjevheten fra uavklarte koblinger var bare forklart for SM-3 — SM-C1 og forskjellen mellom oppsettene er nevnt.
  - `[low]` `[patch]` (blind) medium-rapporten hadde ingen forslag og nevnte story 3.2 — merknad i «Manuelle avgjørelser» med story, ucommittede endringer (bare dokumenter) og forslaget.
  - `[low]` `[patch]` (edge) forslaget bygger på en lokal fil som ikke er i repoet — det står nå.
  - `[low]` `[patch]` (blind) budsjettet var avrundet til 1,39 — rettet til 1,40, og ca. 0,60 USD gjenstår.
  - `[low]` `[patch]` (blind) tegn og tokens ble blandet i 7 400-grensen — utregningen er vist.
  - `[low]` `[patch]` (blind) personvernsjekken så bare på ord på 8 tegn eller mer — utvidet med egennavn, 0 treff.
  - `[low]` `[patch]` (blind) ingen verifiseringsbevis — pytest 467 passed og ruff rent står i Implementation Notes.
  - `[low]` `[reject]` (blind) Spec Change Log var tom uten «none»-merke — malen ber om tom logg; å rette det betyr å redigere spec-en (regel).
  - `[false]` (blind, edge) `sprint-status` `in-progress` mot spec `in-review` — synkes i step 5.
  - `[false]` (blind) ukoblede må-krav med `partial` er utelatt — SM-3-regelen teller bare `missing`→`met` (`compute_metrics`), så `partial` kan ikke gi brudd.
  - `[false]` (verification-gap) ingen gap — ingen kode er endret, og konstantene er 7000/low.

## Verification

**Commands:**
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: grønt.
- `cd backend && uv run ruff check . && uv run ruff format --check .` -- expected: rent.

**Manual checks:**
- Ny rapport og sammenligning har ingen ord fra CV-ene.
