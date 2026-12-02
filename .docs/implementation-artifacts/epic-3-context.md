# Epic 3 Context: Kvalitetssikret og klar til innlevering

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Gruppen dokumenterer med målinger at appen holder det som er lovet. Et fast testsett med fasit kjøres mot ekte Claude og gir en rapport om sitater, kravuttrekk, status, antall truffet, tokens og kostnad. Effort og `max_tokens` for `claude-opus-5-5` velges ut fra rapportene. Tilgjengeligheten revideres etter WCAG 2.2 AA, og en medstudent tester resultatsiden. Til slutt skal sensor kunne starte og vurdere appen ut fra README alene, uten egen nøkkel. Epicen legger ikke til nye funksjonelle krav. Den måler, justerer innstillinger og dokumenterer.

## Stories

- Story 3.1: Testsettet med fasit
- Story 3.2: Kjøreskript og rapport for testsettet
- Story 3.3: Effort og max_tokens for Opus 5.5 ut fra testsettet
- Story 3.4: Tilgjengelighetsrevisjon etter WCAG 2.2 AA
- Story 3.5: Brukertest med en medstudent (SM-5)
- Story 3.6: README for sensor og sluttsjekk

## Requirements & Constraints

- **Målene:**
  - SM-1: 100 % av sitatene for truffet og delvis truffet finnes ordrett i CV-en. Det kontrolleres automatisk med sitatkontrollen og `counts.downgraded`.
  - SM-2: For 5 ekte trainee-annonser finner appen alle må-krav i minst 4 av 5 annonser, og bommer på maks 1 må-krav i én annonse.
  - SM-3: For 3 fiktive CV-er får minst 70 % av kravene riktig status. Et må-krav som mangler, blir aldri truffet (mål: 0).
  - SM-C1: Antall krav markert som truffet avviker maks 20 % fra fasiten, summert over de 3 CV-ene og i begge retninger. Det hindrer at SM-1 nås ved å sitere lite.
  - SM-5: En medstudent peker ut fra resultatsiden alene, uten hjelp, på minst 1 konkret endring i CV-en innen 5 minutter. Medstudenten skal også kunne si hvilke må- og bør-krav som er truffet eller mangler.
- **Typeregelen for må/bør:** Ord som «krav», «må», «nødvendig» og «vi forventer» (og engelske motsvar) gir må-krav. «Ønskelig», «en fordel», «gjerne» og «et pluss» (og engelske motsvar) gir bør-krav. Krav uten slike ord er bør-krav. Et enten-eller-krav er ett krav. Minst 2 av annonsene skal ha tydelig merkede må-krav.
- **Testsettet:** Settet har nøyaktig 5 ekte, offentlige annonser med kilde og hentedato, 3 fiktive CV-er som ren tekst og én fasitfil. Hver fil har maks 15 000 kodepunkter. Fasiten har krav med fast ID, type og nøkkelord, og forventet status for alle 15 kombinasjoner. Alle tre statusene og minst ett må-krav som mangler skal forekomme. Fasiten committes før første kjøring, og senere endringer begrunnes i commit-meldingen.
- **Kostnad og tid:** Hver analyse har maks 2 kr og 60 s, også med fallback. Rapporten markerer alle analyser over grensene. Det valgte oppsettet skal ha null analyser over 2 kr eller over 60 s i rapporten.
- **Personvern:** CV-ene inneholder bare oppdiktede personopplysninger. Rapporter og terminalutskrift inneholder aldri CV-tekst, sitater, hint eller modellsvar. Krav vises bare med fasit-ID og status. Brukertesten bruker en fiktiv CV. Sluttsjekken bekrefter at ingen sporede filer har CV-tekst utover de fiktive.
- **Tilgjengelighet:** Appen følger WCAG 2.2 AA. Hele flyten skal fungere med bare tastatur og med NVDA. Vanlig tekst skal ha kontrast på minst 4,5:1. Stor tekst, grafikk og fokusindikator skal ha minst 3:1. Ved 200 % zoom og 1280 px bredde skal ingenting forsvinne eller overlappe, og lesekolonnen skal ikke trenge vannrett rulling. Funn med alvorlighet «serious» eller «critical» rettes før storyen er ferdig.
- **Dokumentasjon:** Revisjonen, brukertesten og sluttsjekken føres i `.docs/` med dato og bestått/ikke bestått. Observasjoner som krever endring, føres som issues.

## Technical Decisions

- **Tester går aldri mot nettet:** pytest kjører med `ANTHROPIC_API_KEY=""`, og en autouse-fixture stopper ekte klient. Playwright kjører i demomodus med `@axe-core/playwright`. Testsettet kjøres bare manuelt med `backend/scripts/run_testset.py`. pytest kjører aldri skriptet, og uten nøkkel stopper skriptet før noe kall.
- **Kjøreskriptet:** Skriptet kjører `analyze()` med `demo=False` og `AnthropicExtractor` gjennom hele pipelinen for alle 15 kombinasjoner. Fasiten ligger i `backend/testset/`. Rapporten skrives til `.docs/testset-results/<dato>-<modell>.md` med modell, effort, `max_tokens`, dato og commit-hash. Andre oppsett får egen fil og overskriver ikke tidligere rapporter.
- **Inputgrensen:** Ett tegn er ett kodepunkt. Testsettfilene har `eol=lf` i `.gitattributes`, slik at sitatkontrollen gir samme svar på alle maskiner.
- **Modell og innstillinger:** Appen bruker bare `claude-opus-5-5`, og ingen andre modeller sammenlignes. Adapteren kaller `client.beta.messages.create` med strukturert output, ikke `parse`. `EFFORT = "low"` og `MAX_TOKENS = 7000` står på ett sted i adapteren. Story 3.3 beholdt disse verdiene etter testsettet. Begrunnelsen står i `.docs/testset-results/valg-av-effort-og-max-tokens.md`, og den er ført i AD-8 og i arkitekturens memlog. Endres verdiene, skal testene og memloggen oppdateres.
- **Målte resultater med low/7000:** SM-1 100 %, SM-2 5/5, SM-3 78,7 %, SM-C1 −16,1 %. Snittet var 0,35 kr og 8,5 s per analyse. Analysene i brukertesten bruker dette standardoppsettet.
- **Kostnad:** Priser og kurs står bare i `backend/app/llm/pricing.py`: Opus 5.5 $4/$20 per million tokens, fallback-modellene $5/$25, og 1 USD = 9,61 kr. Kostnaden regnes per modell fra `usage.iterations`. Verste tilfelle er ca. 1,92 kr. En åpen risiko gjenstår: `fallbacks="default"` kan ikke begrense `max_tokens` for fallback-modellen.
- **Kjøring for sensor:** Appen startes med `docker compose up` på `http://127.0.0.1:3000`, eller uten Docker med `uv sync --frozen` og `uv run fastapi dev` i `backend/`, og `npm ci` og `npm run dev` i `frontend/`. Versjonskravene er Python 3.14, Node 26 og Docker Compose ≥ 2.24. `.env` i roten leses bare av backenden. En global `ANTHROPIC_API_KEY` slår av demomodus også når `.env` er tom.

## UX & Interaction Patterns

- «Analyserer …», meldinger og ny score annonseres med `aria-live="polite"`. «Teksten er for lang» er koblet til feltet med `aria-describedby`.
- «Neste: …» og «Forrige: …» flytter fokus til overskriften i det nye trinnet. Aktivt trinn har `aria-current="step"`.
- Status vises alltid med både tegn og ord, aldri bare med farge. Må/bør skilles på form og ord.
- Poengstripen er pynt for skjermlesere, med tekstekvivalenten «X av Y poeng». Den loddrette demolinjen er også pynt, og demostatusen leses fra banneret.
- Mikrotekst følger tonen i EXPERIENCE.md. Det betyr hele setninger, ingen utropstegn eller emoji, og PRD-tekstene ordrett.

## Cross-Story Dependencies

- Epicen bygger på Epic 1 (pipeline, sitatkontroll, Playwright med axe) og Epic 2 (ekte adapter, tokens og kostnad).
- 3.2 bygger på testsettet fra 3.1, og 3.3 bygger på rapportene fra 3.2.
- 3.5 kjører analysen på forhånd med standardoppsettet fra 3.3. Resultatet skal ha minst ett krav av hver status, og minst ett må-krav og ett bør-krav.
- 3.6 viser til testsettrapportene, revisjonen fra 3.4 og brukertesten fra 3.5. Storyen avslutter med en sluttsjekk på en ren klon i demomodus (UJ-2). Der skal pytest, Vitest og Playwright være grønne uten nøkkel.
