# Epic 3 Context: Kvalitetssikret og klar til innlevering

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Gruppen dokumenterer med målinger at appen holder det som er lovet: et fast testsett med fasit kjøres mot ekte Claude og gir en rapport for sitater, kravuttrekk, status og antall truffet, tokens og kostnad. Effort og `max_tokens` for `claude-opus-5-5` velges ut fra rapportene, tilgjengeligheten revideres etter WCAG 2.2 AA, og en medstudent tester resultatsiden. Til slutt kan sensor starte og vurdere appen ut fra README alene, uten egen nøkkel. Epicen legger ikke til nye funksjonelle krav. Den måler, justerer innstillinger og dokumenterer.

## Stories

- Story 3.1: Testsettet med fasit
- Story 3.2: Kjøreskript og rapport for testsettet
- Story 3.3: Effort og max_tokens for Opus 5.5 ut fra testsettet
- Story 3.4: Tilgjengelighetsrevisjon etter WCAG 2.2 AA
- Story 3.5: Brukertest med en medstudent (SM-5)
- Story 3.6: README for sensor og sluttsjekk

## Requirements & Constraints

- **Målene som testsettet måler:**
  - SM-1: 100 % av sitatene for truffet/delvis finnes ordrett i CV-en (sitatkontrollen, `counts.downgraded`).
  - SM-2 (kravuttrekk): for 5 ekte trainee-annonser med må-krav notert på forhånd finner appen alle må-krav i minst 4 av 5 annonser og bommer på maks 1 må-krav i én annonse. Minst 2 av annonsene skal ha tydelig merkede må-krav, siden umerkede krav regnes som bør-krav.
  - SM-3 (status): for 3 fiktive CV-er mot annonsene, med fasit skrevet på forhånd, får minst 70 % av kravene riktig status. Et må-krav som mangler, blir aldri truffet (mål: 0).
  - SM-C1 (motvekt): appen skal ikke nå SM-1 ved å sitere lite. Summert over de 3 CV-ene avviker antall krav markert som truffet maks 20 % fra fasiten, i begge retninger.
  - SM-5: en medstudent peker ut fra resultatsiden alene, uten hjelp, på minst 1 konkret endring i CV-en innen 5 minutter, og ser hvilke må- og bør-krav som er truffet eller mangler.
- **Typeregelen (må/bør) som fasit og modell følger:** «krav», «må», «nødvendig», «vi forventer» (og engelske motsvar) gir `must`. «Ønskelig», «en fordel», «gjerne», «et pluss» gir `should`. Krav uten slike ord er `should`. Et enten-eller-krav er ett krav.
- **Testsettet:** nøyaktig 5 ekte, offentlige trainee-annonser (kilde og hentedato oppgitt) og 3 fiktive CV-er som ren tekst, hver på maks 15 000 kodepunkter, og én fasitfil. Fasiten har per annonse krav med fast ID, type og nøkkelord for kobling, og forventet status for alle 15 kombinasjoner. Alle tre statusene og minst ett må-krav som mangler skal forekomme. Fasiten committes før første kjøring mot ekte modell, og senere endringer begrunnes i commit-meldingen.
- **Kostnad og tid:** maks 2 kr og 60 s per analyse, også med fallback. Det valgte oppsettet skal ha null analyser over 2 kr eller over 60 s i rapporten.
- **Personvern:** CV-ene har bare oppdiktede personopplysninger. Rapporter og terminalutskrift inneholder aldri CV-tekst, sitater, hint eller modellsvar. Krav vises bare med fasit-ID og status. Sluttsjekken bekrefter at ingen sporede filer har CV-tekst utover de fiktive.
- **Tilgjengelighet:** WCAG 2.2 AA. Hele flyten skal fungere med bare tastatur og NVDA, med kontrast ≥ 4,5:1 for tekst og ≥ 3:1 for stor tekst, grafikk og fokus. Funn med alvorlighet «serious» eller «critical» rettes før storyen er ferdig.

## Technical Decisions

- **Tester går aldri mot nettet:** pytest kjører med `ANTHROPIC_API_KEY=""`, og en autouse-fixture feiler hvis `AnthropicExtractor` lages med ekte klient. Faste svar ligger i `backend/tests/fixtures/`, og adapteren testes med mocket SDK. Playwright kjører i demomodus med `@axe-core/playwright` på input, resultat og meldinger. Testsettet kjøres bare manuelt med `backend/scripts/run_testset.py` mot ekte Claude. pytest kjører aldri skriptet, og uten nøkkel stopper skriptet før noe kall.
- **Kjøreskriptet** kjører `analyze()` med `demo=False` og `AnthropicExtractor` gjennom hele pipelinen for alle 15 kombinasjoner. Fasiten ligger i `backend/testset/`, og rapporten skrives til `.docs/testset-results/<dato>-<modell>.md` med modell, effort, `max_tokens`, dato og commit-hash. Kjøringer med `--effort` / `--max-tokens` gir egen fil med oppsettet i filnavnet og overskriver ikke tidligere rapporter. Koblinger skriptet ikke kan avgjøre med nøkkelordene, listes for manuell avgjørelse.
- **Inputgrensen:** ett tegn er ett Unicode-kodepunkt (`len(s)` i backend, `Array.from(s).length` i frontend), uten normalisering. `MAX_CHARS = 15000` finnes bare i backenden. Testsettfilene telles på samme måte, og de har `eol=lf` i `.gitattributes`, slik at sitatkontrollen gir samme svar på alle maskiner.
- **Modell og innstillinger:** bare `claude-opus-5-5`. Ingen andre modeller kjøres eller sammenlignes. Nåværende verdier er `MAX_TOKENS = 7000` og `EFFORT = "low"` (endret i Story 2.4 fra startverdiene 6000/`medium`, fordi verste tilfelle stoppet på `max_tokens`). Verdiene står på ett sted i adapteren. Endres de, oppdateres testene, og memloggen får dato, gammel og ny verdi og henvisning til begrunnelsen. `ANTHROPIC_MODEL` har fortsatt `claude-opus-5-5` som standard i `.env.example` og `config.py`.
- **Kostnad:** priser og kurs står bare i `backend/app/llm/pricing.py`: Opus 5.5 $4/$20 per million tokens, fallback-modellene $5/$25, og 1 USD = 9,61 kr. Kostnaden regnes per modell fra `usage.iterations`. Verste tilfelle (ca. 15 000 inn + 7 000 ut) er ≈ 1,92 kr. Åpen risiko: `fallbacks="default"` kan ikke begrense `max_tokens` for fallback-modellen, så et fullt fallback-svar kan i teorien gå over 2 kr.
- **Målt så langt:** vanlige par ga ca. 0,2–0,3 kr og 7–11 s. Verste tilfelle ga 1,27 kr og 26 s med 7000/low. Se `.docs/testset-results/2026-11-30-claude-opus-5-5.md`.

## UX & Interaction Patterns

- «Analyserer …», meldinger og ny score annonseres med `aria-live="polite"`. «Teksten er for lang» er koblet med `aria-describedby`.
- Når et nytt trinn åpnes, flyttes fokus til trinnoverskriften. Aktivt trinn har `aria-current="step"`.
- Status gis alltid med både tegn og ord, ikke bare farge. Må/bør skilles på form og ord.
- Poengstripen er pynt med tekstekvivalenten «X av Y poeng». Den loddrette demolinjen er pynt.
- Ved 200 % zoom og 1280 px bredde skal ingenting forsvinne eller overlappe, og lesekolonnen skal ikke trenge vannrett rulling.

## Cross-Story Dependencies

- Bygger på Epic 1 (pipeline, sitatkontroll, Playwright med axe) og Epic 2 (ekte adapter, logging av tokens og kostnad).
- 3.2 avhenger av testsettet fra 3.1. 3.3 avhenger av rapportene fra 3.2.
- 3.3 vurderer grensetilfellene fra røyktesten i Epic 2: et års-krav satt til `met` på bare et datospenn, og et betinget hint («hvis du har brukt …»). Består ingen oppsett alle målene, står det rett ut hvilke som ikke holder, og hva gruppen gjør (prompt eller issue).
- 3.5 bruker standardoppsettet fra 3.3, og analysen kjøres på forhånd med minst ett krav av hver status og minst ett må- og ett bør-krav.
- 3.6 viser til testsettrapportene, revisjonen fra 3.4 og brukertesten fra 3.5, og avslutter med sluttsjekk på en ren klon i demomodus.
