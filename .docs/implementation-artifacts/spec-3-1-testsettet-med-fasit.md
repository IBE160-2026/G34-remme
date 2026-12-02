---
title: 'Story 3.1: Testsettet med fasit'
type: 'feature'
baseline_revision: '11b298d591e972021db7a49b24dd342fae52fbf0'
created: '2026-11-30'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** SM-2, SM-3 og SM-C1 kan ikke måles før det finnes et fast testsett: 5 ekte trainee-annonser, 3 fiktive CV-er og en fasit som er skrevet før appen kjøres mot dem. Uten fasit på forhånd blir målingen tilpasset modellens svar.

**Approach:** Legg de 5 annonsene (kopiert byte for byte fra Yvonnes filer), 3 nye fiktive CV-er og én maskinlesbar fasit (`fasit.json`) i `backend/testset/`. Fasiten har kilde per annonse, krav med fast ID, type, ordrett utdrag og nøkkelord, og forventet status med korte begrunnelser for alle 15 kombinasjoner. En pytest-test låser strukturen og reglene i akseptkriteriene, uten nettverk.

## Boundaries & Constraints

**Always:**
- `backend/testset/` har nøyaktig 9 filer: `annonse-1-glamox.txt`, `annonse-2-romerike-trainee.txt`, `annonse-3-ge-healthcare.txt`, `annonse-4-thansen.txt`, `annonse-5-st-olavs-hospital.txt`, `cv-1-maskiningenior.txt`, `cv-2-sykepleier.txt`, `cv-3-project-finance-en.txt` og `fasit.json`. Ingen README eller andre filer (AC: «nøyaktig 5 annonser og 3 CV-er … og én fasitfil»), så kildene står i fasiten.
- Annonsefilene er byte for byte like Yvonnes filer i scratch-mappa `annonser/` (1–5). Teksten endres ikke.
- Alle 9 filer er UTF-8 uten BOM med LF, og hver tekstfil har maks 15 000 kodepunkter (`len(s)`, AD-13). `.gitattributes` får `backend/testset/** text eol=lf`.
- CV-ene har bare oppdiktede navn, adresser, telefonnumre (ugyldige nummer som begynner på 000), e-post på `eksempel.no`/`example.com`, skoler og arbeidsgivere, og ingen personnummer. De følger prosjektets konvensjon med linjen «Fiktiv person, laget som testdata» (engelsk: «Fictional person, created as test data»). CV 3 er på engelsk, slik at språkregelen testes mot GE-annonsen.
- Typen følger appens regel i `backend/app/llm/prompt.py`: «krav», «må», «nødvendig», «vi forventer» og engelske motsvar («required», «must», «we expect») gir `must`; «ønskelig», «en fordel», «gjerne», «et pluss», «an advantage» gir `should`; ellers `should`. Et enten-eller-krav er ett krav. Statusverdiene er appens `met`/`partial`/`missing` med appens definisjoner.
- Fasiten (`fasit.json`): `annonser` (id `A1`–`A5`, fil, arbeidsgiver, stilling, språk, kilde-URL, portal, hentet `2026-11-30`, merknad, `krav` med `id` `A<n>-<nn>`, `type`, `tekst`, `utdrag` (ordrett fra annonsen), `nokkelord`, og `utelatt` for tekst som bevisst ikke er krav), `cver`, `prinsipper` for vurderingen, og `kombinasjoner` (15, hver med `status` for alle krav i annonsen og `begrunnelser` for statuser som ikke er opplagte).
- Kilde A3: siden viser ikke annonsen lenger (stillingen er besatt); teksten er kopiert av Yvonne. Kilde A5: `https://7483.webcruiter.no/Main2/Recruit/Public/5211777044?language=nb&link_source_id=0` (Webcruiter, oppgitt av Yvonne), uten merknad.

**Never:**
- Ingen kall mot Claude og ingen kjøring av appen (0 USD). Fasiten skrives før første kjøring.
- Ingen commit eller push i denne kjøringen; Yvonne leser og retter fasiten først. Ingen sesjonslogg.
- Ingen endring i appkode, prompt, frontend eller `run_testset.py` (Story 3.2). Hjelpeskript ligger i scratch-mappa.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Struktur | `backend/testset/` listes | nøyaktig 5 annonser, 3 CV-er, 1 fasit | testen feiler ved ekstra eller manglende fil |
| Lengde og koding | hver fil | ≤ 15 000 kodepunkter, UTF-8 uten BOM, ingen `\r` | testen feiler |
| Fasitens krav | hvert krav | unik ID med riktig prefiks, type `must`/`should`, ikke-tomme nøkkelord, `utdrag` finnes ordrett i annonsefilen | testen feiler |
| Kombinasjoner | 15 par | hvert par finnes én gang, og `status` har nøyaktig kravene i annonsen | testen feiler |
| Dekning | hele fasiten | ≥ 2 annonser med må-krav, alle tre statuser, ≥ 1 må-krav `missing` | testen feiler |

</intent-contract>

## Code Map

- `backend/testset/` (ny) -- testsettet; AD-9 legger fasiten her, og `run_testset.py` i 3.2 leser den.
- Planleggingsnotatet (krav, CV-innhold, prinsipper og forventede statuser) var et midlertidig arbeidsnotat. Innholdet ligger nå i `backend/testset/fasit.json` og CV-filene, som er kilden.
- Annonsetekstene ble limt inn av Yvonne og kopiert byte for byte til `backend/testset/annonse-*.txt` (UTF-8, LF, uten BOM, 3 151–5 253 tegn).
- `backend/app/llm/prompt.py` -- skrivebeskyttet; type- og statusreglene fasiten følger.
- `backend/app/config.py` -- `MAX_CHARS = 15000`, importeres av testen.
- `backend/tests/test_pipeline.py` L325-338 -- `test_data_files_are_lf_utf8_without_bom`, mønster for koding-sjekken.
- `backend/tests/fixtures/smoke/cv_no.txt` -- mønster for fiktiv CV med «Fiktiv person»-linje.
- `.gitattributes` -- har allerede `eol=lf` for fixtures; testsettet legges til.

## Tasks & Acceptance

**Execution:**
- `backend/testset/annonse-*.txt` -- kopier de 5 filene byte for byte og bekreft med `cmp` -- ekte annonser uten endring.
- `backend/testset/cv-*.txt` -- skriv 3 fiktive CV-er: norsk maskiningeniør (sterk mot Glamox), norsk sykepleierstudent med butikkjobb i bil- og dekkbutikk (sterk mot St. Olavs og thansen), engelsk prosjektøkonom med ingeniørbakgrunn og norsk på B1 (sterk mot GE, uten førerkort) -- realistisk blanding i hver kombinasjon.
- `backend/testset/fasit.json` -- skriv kilder, krav og forventet status med begrunnelser som beskrevet over.
- `.gitattributes` -- legg til `backend/testset/** text eol=lf`.
- `backend/tests/test_testset.py` (ny) -- test matrisen over og at `.gitattributes` har regelen.

**Acceptance Criteria:**
- Given `backend/testset/`, when innholdet listes, then det er nøyaktig 5 annonser og 3 CV-er som ren tekst og én fasitfil, hver tekst på maks 15 000 kodepunkter.
- Given hver annonse i fasiten, when kildeoppføringen leses, then den har arbeidsgiver, URL eller portal og hentedato, og annonsen er ekte og offentlig (A3 med merknad om at siden ikke viser annonsen lenger).
- Given fasiten, when må-kravene telles, then hver annonse har krav med fast ID, type og nøkkelord, og minst 2 annonser har må-krav merket med «krav», «må» eller «vi forventer».
- Given fasiten, when de 15 kombinasjonene leses, then hvert krav har forventet status, alle tre statuser forekommer, og minst ett må-krav mangler.
- Given CV-ene, when de gjennomgås, then de har bare oppdiktede personopplysninger, og `.gitattributes` gir `eol=lf`.
- Given endringene, when `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` kjøres, then alle tester består uten nettverk.
- AC-en om commit før første kjøring er manuell: endringene står ucommittet til Yvonne har godkjent fasiten.

## Spec Change Log

## Review Triage Log

### 2026-11-30 — Review pass
- verdicts: 35 findings — high 0, medium 0, low 30, false 5, maybe-false 0
- findings:
  - `[low]` `[patch]` (verification-gap) telefonmønsteret fant bare 3-2-3-gruppering — nytt mønster finner alle 8-sifrede tall med valgfrie mellomrom og krever 000-prefiks.
  - `[low]` `[patch]` (verification-gap) `MUST_WORDS` hadde «requirements» og delstreng-treff («må» i «måned») — erstattet med `MUST_RE`, helord over appens liste.
  - `[low]` `[patch]` (blind) typene A3-01–07, A2-06 og A5-02 avviker fra en streng ordliste — A5 fikk merknad om A5-02, A3-merknaden navngir hvert must-krav; A2-06 var allerede forklart. Valgene står i rapporten til Yvonne.
  - `[low]` `[reject]` (blind) A3-08 burde vært utelatt — «We expect» står i appens must-liste, så modellen forventes å ta det med som must; flagget som usikkert for Yvonne.
  - `[low]` `[reject]` (blind) fasiten mangler felt for alternativ status — AC-en krever én forventet status; de tvilsomme er begrunnet og flagget, og 3.2 har manuell avgjørelse.
  - `[low]` `[patch]` (blind) ingen test av at must-typen er begrunnet — ny `test_every_must_krav_is_justified`.
  - `[low]` `[patch]` (blind) `MUST_WORDS` avviker fra regelen — samme fiks som over.
  - `[low]` `[patch]` (blind) for generelle eller overlappende nøkkelord — fjernet «data», «interesse», «interessert» og «avdelinger» (A5-03 fikk «åpen for rotering»).
  - `[low]` `[reject]` (blind) SHA-256 for annonsene — git-historikken viser endringer, og AC-en krever begrunnelse i commit-meldingen; en ekstra kontrollsum gir dobbel kilde.
  - `[low]` `[reject]` (blind) spec-en peker på scratch-stier — fiksen er å redigere denne spec-en; nevnt for Yvonne.
  - `[low]` `[reject]` (blind) ekte kontaktpersoner i annonsene (A1, A4) — intensjonen sier at teksten kopieres byte for byte uten endring, og annonsene er offentlige; nevnt i rapporten.
  - `[false]` `[reject]` (blind) feil hentedato for A3 — intensjonen sier at alle kildene er hentet 30.11.2026.
  - `[low]` `[patch]` (blind) telefon- og e-postmønster — samme fiks som over, og e-postdomenet fjerner punktum på slutten.
  - `[low]` `[reject]` (blind) `utelatt` er ikke forankret i annonsen — omstrukturering gir mer format; `utelatt` er en lesehjelp, ikke en del av målingen.
  - `[low]` `[reject]` (blind) overlappende sjekk av må-krav — ufarlig, sjekker et svakere, men eget vilkår.
  - `[false]` `[reject]` (blind) ingen test av fordelingen av statuser — AC-en krever bare at alle tre forekommer; tallene per CV gis til Yvonne.
  - `[low]` `[patch]` (intent) typeriktighet testes ikke mot appens regel — dekkes av den nye must-begrunnelsestesten; selve valgene vurderes av Yvonne.
  - `[false]` `[reject]` (intent) statusene testes ikke — statusene er en manuell fasit per AC-en; testen kan ikke avgjøre dem.
  - `[low]` `[patch]` (intent) testene låser utkastinnhold — fjernet `merknad is None` og kravet om fortløpende ID-er; URL-en for A5 er beholdt, fordi den kommer fra Yvonne.
  - `[low]` `[reject]` (intent) A1 har tom må-liste — Glamox har ingen må-ord; AC-en krever merkede må-krav i minst 2 av 5 annonser. Flagget i rapporten.
  - `[low]` `[reject]` (intent) forventet språk står ikke i fasiten — språkregelen sjekkes ved kjøringen i 3.2 og er ikke en AC her.
  - `[false]` `[reject]` (intent) prosessreglene kan ikke ses i diffen — pytest kjørte (440 passed) og ingen modellkall ble gjort.
  - `[low]` `[patch]` (edge) `MUST_WORDS` som delstreng — samme fiks som over.
  - `[low]` `[patch]` (edge) «requirements» i `MUST_WORDS` — samme fiks som over.
  - `[low]` `[reject]` (edge) dupliserte JSON-nøkler — lite sannsynlig, og fiksen legger til en egen parser-hook.
  - `[low]` `[patch]` (edge) `nokkelord` som streng — `isinstance(..., list)` lagt til.
  - `[false]` `[reject]` (edge) AttributeError når portal er null — testen feiler fortsatt tydelig.
  - `[low]` `[patch]` (edge) umulig `hentet`-dato — `date.fromisoformat`.
  - `[low]` `[patch]` (edge) CV-feltene valideres ikke — `sprak` og `beskrivelse` sjekkes.
  - `[low]` `[patch]` (edge) e-post med punktum på slutten — samme fiks som over.
  - `[low]` `[patch]` (edge) telefonformater — samme fiks som over.
  - `[low]` `[reject]` (edge) en senere `.gitattributes`-linje kan overstyre — LF-testen sjekker bytene i hver fil; `git check-attr` ble kjørt manuelt.
  - `[low]` `[patch]` (edge) A5-02 er must uten må-ord — A5-merknaden forklarer det.
  - `[low]` `[reject]` (edge) A2-06 «forutsetning» — prompten sier «words like», og avviket står i merknaden; Yvonne avgjør.
  - `[low]` `[patch]` (edge) A3-typene fra overskriften — A3-merknaden navngir hvert krav.

## Design Notes

- Kildene står i `fasit.json` fordi AC-en krever nøyaktig 9 filer og annonsene ikke kan endres.
- `utdrag` er ankeret for hvert krav: testen sjekker at det står ordrett i annonsen, og Yvonne ser hvilken setning typen er satt etter. Nøkkelordene brukes av 3.2 til å koble modellens krav til fasit-ID.
- `utelatt` lister tekst som modellen kan tolke som krav, men som fasiten ikke regner med (søknadsrutiner, turnus, arbeidssted). Et slikt ekstra krav fra modellen er ikke en feil (FR-4).
- Vurderingsprinsipper (står også i fasiten): personlige egenskaper er `met` når CV-en sier egenskapen med ord, `partial` når bare en handling eller en del av et sammensatt krav peker mot den; «personlig egnethet» er `partial` for alle (CV-en har en profil, men egnethet avgjøres ikke av CV-en); utdanning i beslektet fag er `partial`; språk på B1 eller «godt muntlig» er `partial`.

## Verification

**Commands:**
- `cmp` mellom hver kildefil og kopien -- expected: ingen forskjell.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: alle består.
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run lint-imports` -- expected: rent, 3 kontrakter holder.
- `git check-attr eol -- backend/testset/fasit.json` -- expected: `eol: lf`.

**Manual checks (if no CLI):**
- Les CV-ene: ingen ekte navn, skoler, arbeidsgivere eller personnummer.
- Yvonne leser fasiten og retter før commit.

## Auto Run Result

Status: done (fasiten er lest og rettet av Yvonne 2026-11-30 før commit: A2-03 og A3-08 er tatt ut som krav, A2-01 for C2 er satt til partial, og typene for A2-06 og A3 er bekreftet som must)

**Oppsummering:** `backend/testset/` har de 5 annonsene (byte for byte like kildefilene, sjekket med `cmp`), 3 fiktive CV-er (norsk maskiningeniør, norsk sykepleierstudent, engelsk prosjektøkonom) og `fasit.json` med kilder, 49 krav (13 must) med fast ID, type, ordrett utdrag og nøkkelord, vurderingsprinsipper og forventet status med begrunnelser for alle 15 kombinasjoner (57 met, 47 partial, 43 missing; 8 må-krav mangler). En ny pytest-fil låser strukturen. Ingen modellkall (0 USD).

**Filer:**
- `backend/testset/annonse-1…5-*.txt` (nye) -- de ekte annonsene, uendret.
- `backend/testset/cv-1-maskiningenior.txt`, `cv-2-sykepleier.txt`, `cv-3-project-finance-en.txt` (nye) -- fiktive CV-er.
- `backend/testset/fasit.json` (ny) -- kilder, krav, prinsipper og forventet status.
- `backend/tests/test_testset.py` (ny) -- struktur, koding, lengde, ankring av utdrag, begrunnet must-type, 15 kombinasjoner, dekning og personvernmarkører.
- `.gitattributes` -- `backend/testset/** text eol=lf`.
- `.docs/implementation-artifacts/epic-3-context.md` (ny) -- kompilert epic-kontekst.

**Review:** 35 funn (high 0, medium 0, low 30, false 5). 19 rader ble patchet (7 grupper: must-ord som helord etter appens liste, test av begrunnet must-type, merknader for A3 og A5, ID-er uten krav om rekkefølge, feltvalidering, telefon- og e-postmønster, generelle nøkkelord). Ingen ble utsatt. De avviste står med grunn i triageloggen.

**Follow-up review recommended:** false. Bare low-funn ble patchet (high 0, medium 0, low 19 rader).

**Verifisering:**
- `cmp` mot kildefilene -- alle 5 like.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 440 passed.
- `uv run ruff check . && uv run ruff format --check . && uv run lint-imports` -- rent, 3 kontrakter holder.
- `git check-attr eol -- backend/testset/fasit.json` -- `eol: lf`.

**Gjenstående risiko:** typevalgene A2-03, A2-06, A3-01–07, A3-08 og A5-02, og statusene for de myke egenskapene, er skjønn som Yvonne må vurdere. Annonsene A1 og A4 har navn og telefonnumre til ekte kontaktpersoner fra de offentlige annonsene. Code Map peker på planleggingsnotatet i scratch-mappa, som ikke er varig.
