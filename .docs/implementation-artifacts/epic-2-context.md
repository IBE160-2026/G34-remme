# Epic 2 Context: Ekte analyse av egen CV med Claude

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Yvonne legger API-nøkkelen i `.env` og får en ekte analyse av sin egen CV fra Claude: alle krav fra annonsen med type (må/bør), status, ordrette sitater og hint, innenfor 60 s og under 2 kr per analyse. Går noe galt, vises den samme rolige meldingen «Klarte ikke å analysere, prøv igjen» som i Epic 1. Epicen kobler en ekte Anthropic-adapter til porten og pipelinen fra Epic 1, uten å endre domenet, API-kontrakten eller frontendflyten.

## Stories

- Story 2.1: Claude-tilkoblingen med strukturert output og feilhåndtering
- Story 2.2: Prompten: kravuttrekk, status, sitater og hint
- Story 2.3: Tidsbudsjettet gjennom kjeden
- Story 2.4: Kostnad og tokens per analyse

## Requirements & Constraints

- Kravuttrekk: alle krav fra annonsen, i annonsens rekkefølge. Et ekstra krav er en mindre feil enn et manglende. Type etter ordene i annonsen: «krav», «må», «nødvendig», «vi forventer» (og engelske motsvar) gir `must`; «ønskelig», «en fordel», «gjerne», «et pluss» gir `should`; krav uten slike ord er `should`. Et enten-eller-krav er ett krav.
- Status: `met` = dekker kravet tydelig, `partial` = nevner noe som hører til uten å dekke det fullt, `missing` = nevner ingenting som hører til. `met`/`partial` krever sitat kopiert ordrett tegn for tegn fra CV-en; `missing` har `quote: null`. Et må-krav uten belegg er aldri `met`.
- Hint: `partial`/`missing` har et kort, ikke-tomt hint som viser til innhold som allerede finnes i CV-en (formulere tydeligere eller flytte høyere opp). Aldri ferdig omskrevne setninger, aldri forslag om ny erfaring. Finnes ikke noe relevant, sier hintet det rett ut. `met` har `hint: null`.
- Språk: krav og hint på engelsk bare når både CV og annonse er på engelsk, ellers norsk. Modellen skriver aldri brukermeldinger og vurderer aldri matchen (ingen score, poeng, prosent eller rangering); tall som er del av kravet i annonsen (år, førerkortklasse, nivå) beholdes i kravteksten.
- Feil (API svarer ikke, ugyldig nøkkel, rate limit, overbelastning, 5xx, tilkoblingsfeil, tidsavbrudd, `stop_reason` ≠ `end_turn`, `refusal`, ugyldig svar) gir `analysis_failed`: ingen delvise resultater, feltene er utfylt, og «Analyser» er tilgjengelig igjen.
- Annonse uten krav gir tom kravliste og meldingen «Ingen krav funnet, har du husket annonsen?».
- Ytelse: vanligvis 15–30 s, tidsgrense 60 s. Kostnad: maks 2 kr per analyse, også med fallback.
- Personvern: CV-, annonse-, sitat-, hint-, kravtekst og modellsvar logges eller lagres aldri. Testdata og fixtures er fiktive eller offentlige.
- Tester kjører uten nøkkel og uten nettverkskall. Manuelle røyktester mot ekte Claude noteres uten CV-tekst i `.docs/testset-results/` eller i arkitekturens memlog.

## Technical Decisions

- **Port og adaptere:** `extract(cv, annonse) -> Extraction {result, model, usage{input_tokens, output_tokens} | null}`, eller `ExtractionFailed(reason, usage=None, *, model=None)` med `reason` ∈ `timeout | api_error | stop_reason | refusal | invalid`. `model` (konfigurert modell, eller `response.model` når et svar finnes; `"fixture"` i demo) brukes bare i logglinjen. Begge adaptere validerer med den felles `parse_extraction(text)`.
- **Importgrense:** bare `backend/app/llm/` importerer `anthropic`. Import-linter-kontrakten har ett eneste unntak, `app.main -> app.llm.anthropic_adapter` (koblingen i app-fabrikken); alle andre moduler er fortsatt sperret, direkte og indirekte.
- **Modusvalg:** app-fabrikken i `main.py` gir `demo=False` + `AnthropicExtractor` når `ANTHROPIC_API_KEY.strip()` ikke er tom, ellers `demo=True` + `FixtureExtractor("app/fixtures/example/response.json")`. Modusen logges ved oppstart uten nøkkelen.
- **SDK-kall (anthropic 2.9.0):** `Anthropic(timeout=60.0, max_retries=0)` og `client.beta.messages.create(model=settings.anthropic_model, max_tokens=7000, output_config={"effort": "low", "format": {"type": "json_schema", "schema": anthropic.transform_schema(ExtractionResult)}}, betas=["server-side-fallback-2026-07-01"], fallbacks="default")`. Formatet er det samme som SDK-ens `parse(output_format=ExtractionResult)` bygde (låst i test), men svaret valideres bare av `parse_extraction`, slik at usage og modell beholdes også ved `max_tokens`, refusal og avslått fallback-tekst (Story 2.4; `parse` og den deprecated `output_format` brukes ikke lenger). Svaret er siste tekstblokk etter siste `fallback`-blokk. Bare `claude-opus-5-5` brukes (standard, overstyres med `ANTHROPIC_MODEL`); Sonnet sammenlignes ikke. CV og annonse går i brukermeldingen; systemprompten ligger i `llm/prompt.py` og låses av `test_prompt.py`.
- **Feilmapping:** `APITimeoutError` → `timeout`; `AuthenticationError`, 429, 529, 5xx og `APIConnectionError` → `api_error`; `stop_reason` `refusal` (også etter fallback) → `refusal`; annen ikke-`end_turn` → `stop_reason`; valideringsfeil → `invalid`. Ingen retry. Unntak logges bare med `type(e).__name__`.
- **Tidsbudsjett strengt økende:** SDK 60 s < Next-proxy `experimental.proxyTimeout: 75000` < frontend-`fetch` med `AbortSignal.timeout(90_000)`. Story 2.3 verifiserte at `proxyTimeout` støttes i Next 16.4.6 (kildekode og e2e-bevis; udokumentert) og satte `experimental.proxyTimeout: 75000` i `frontend/next.config.ts`. Adapteren har i tillegg en hard totalgrense på 60 s, siden SDK-ens tidsgrense gjelder per fase. Proxy-ruten beholdes, og CORS og direkte kall fra nettleseren brukes ikke. Se `(decision)` fra 2026-11-30 i `architecture-G34-remme-2026-11-16/.memlog.md`.
- **Logging per analyse:** én JSON-linje til stdout med `outcome`, `duration_ms`, `model`, `tokens {input, output}` og `cost {usd, nok}` (fra `app/llm/pricing.py`). I demo er `model` `"fixture"` og tokens og kostnad `null`, aldri anslått. Ved `ExtractionFailed` logges tokens og kostnad når `usage` er satt, ellers `null`. Tokens summeres over `usage.iterations` (`message` + `fallback_message`), og kostnaden regnes per modell. Ukjent modell gir `cost` `null`. Et kall som er forlatt ved fristen, men som svarer senere, gir én ekstra linje `{"event": "abandoned_call", "model", "tokens", "cost"}`.
- **Kostnad:** Opus 5.5 koster $4/$20 per million input/output-tokens, og fallback-målene Opus 5 og Opus 4.8 koster $5/$25. Kurs: 1 USD = 9,61 kr. Priser og kurs er konstanter bare i `backend/app/llm/pricing.py`. `max_tokens` (7000) og effort (`low`) settes på ett sted i adapteren; endres de, oppdateres testene og memloggen med gammel og ny verdi og begrunnelse. Verste tilfelle er ca. 15 000 inn + 7 000 ut = $0,20 ≈ 1,92 kr.
- **Målt så langt:** røyktester i 2.1/2.2 (fiktive par) ga ca. 2 000–2 200 input- og 700–1 150 output-tokens, ca. 0,02–0,03 USD (≈ 0,2–0,3 kr) og 7–11 s per analyse; annonse uten krav ga `no_requirements` med 11 output-tokens. Verste tilfelle (Story 2.4, ca. 15 000 tegn per felt, 40 krav) ga med 6000/medium `max_tokens` (14 966 inn + 6 000 ut, 1,73 kr, 44 s) og med 7000/low `result` (14 966 inn + 3 620 ut, 1,27 kr, 26 s). Se `.docs/testset-results/2026-11-30-claude-opus-5-5.md`.
- **Testing:** pytest med `ANTHROPIC_API_KEY=""` og en autouse-sperre som feiler hvis `AnthropicExtractor` lages med ekte klient. Adapteren testes med mocket SDK-klient. Fixtures er konvolutter `{stop_reason, text}` i `backend/tests/fixtures/` og kjøres gjennom `analyze` med `demo=False` + `FixtureExtractor(<sti>)`. Ekte svar fra 2.2 ligger som `smoke_no.json`, `smoke_en.json` og `smoke_no_requirements.json`, med de fiktive parene i `backend/tests/fixtures/smoke/`.

## UX & Interaction Patterns

- Mens analysen pågår vises «Analyserer …», og «Analyser» er deaktivert, også ved lange svar (et svar etter 45 s skal komme fram).
- Alle brudd (proxy-grense, `5xx`, `422`, nettverksfeil, `fetch` på 90 s) går samme feilvei som `analysis_failed`: «Klarte ikke å analysere, prøv igjen», ingen delvise resultater, feltene beholdes.
- Ekte analyse viser ingen «Eksempeldata»-merker og ikke demobanneret. Nedgraderte sitater vises med «Fant ikke belegg i CV-en for dette kravet»; frontenden eier alle norske meldinger.

## Cross-Story Dependencies

- Bygger på Epic 1: porten, `parse_extraction`, `FixtureExtractor`, pipelinen (sitatkontroll, score, sortering), API-kontrakten og frontendens felles feilvei for `analysis_failed` finnes allerede og skal ikke endres.
- 2.1 og 2.2 er ferdige: adapteren, feilmappingen og den finjusterte prompten er på plass.
- 2.3 avhenger av at 2.1 gir `analysis_failed` før 60 s, slik at backenden svarer før proxy-grensen.
- 2.4 avhenger av `usage` og `model` fra 2.1. Måles verste tilfelle til `max_tokens`, over 2 kr eller over 60 s, må verdiene i adapteren og testene fra 2.1 justeres.
- Grensetilfeller fra røyktesten (et års-krav satt til `met` på et datospenn, et betinget hint) vurderes i testsettet i Epic 3; endelig valg av effort og `max_tokens` skjer i Story 3.3.
