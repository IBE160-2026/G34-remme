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
- Språk: krav og hint på engelsk bare når både CV og annonse er på engelsk, ellers norsk. Modellen skriver aldri brukermeldinger og gir aldri tall, score eller poeng.
- Feil (API svarer ikke, ugyldig nøkkel, rate limit, overbelastning, 5xx, tilkoblingsfeil, tidsavbrudd, `stop_reason` ≠ `end_turn`, `refusal`, ugyldig svar) gir `analysis_failed`: ingen delvise resultater, feltene er utfylt, og «Analyser» er tilgjengelig igjen.
- Annonse uten krav gir tom kravliste og meldingen «Ingen krav funnet, har du husket annonsen?».
- Ytelse: vanligvis 15–30 s, tidsgrense 60 s. Kostnad: maks 2 kr per analyse, også med fallback.
- Personvern: CV-, annonse-, sitat-, hint-, kravtekst og modellsvar logges eller lagres aldri. Testdata og fixtures er fiktive eller offentlige.
- Tester kjører uten nøkkel og uten nettverkskall. Manuelle røyktester mot ekte Claude noteres uten CV-tekst i `.docs/testset-results/` eller i arkitekturens memlog.

## Technical Decisions

- **Port og adaptere:** `extract(cv, annonse) -> Extraction {result, model, usage{input_tokens, output_tokens} | null}`, eller `ExtractionFailed(reason, usage=None, *, model=None)` (`model` bare for logglinjen) med `reason` ∈ `timeout | api_error | stop_reason | refusal | invalid`. Begge adaptere validerer med den felles `parse_extraction(text)`. Bare `backend/app/llm/` importerer `anthropic` (import-linter håndhever det).
- **Modusvalg:** app-fabrikken i `main.py` gir `demo=False` + `AnthropicExtractor` når `ANTHROPIC_API_KEY.strip()` ikke er tom, ellers `demo=True` + `FixtureExtractor("app/fixtures/example/response.json")`. Modusen logges ved oppstart uten nøkkelen.
- **SDK-kall (anthropic 2.9.0):** `Anthropic(timeout=60.0, max_retries=0)` og `client.beta.messages.parse(model=settings.anthropic_model, max_tokens=6000, output_format=ExtractionResult, output_config={"effort": "medium"}, betas=["server-side-fallback-2026-07-01"], fallbacks="default")`. `output_config` får ingen `format`-nøkkel (SDK-en avviser begge i samme kall). Modell fra `ANTHROPIC_MODEL`, standard `claude-opus-5-5`; `.env.example` dokumenterer begge variablene. CV og annonse går i brukermeldingen; systemprompten ligger i `llm/prompt.py`.
- **Feilmapping:** `APITimeoutError` → `timeout`; `AuthenticationError`, 429, 529, 5xx og `APIConnectionError` → `api_error`; `stop_reason` `refusal` → `refusal`; annen ikke-`end_turn` → `stop_reason`; valideringsfeil → `invalid`. Ingen retry. Unntak logges bare med `type(e).__name__`.
- **Usage:** input- og output-tokens summeres over fallback og brukes bare til logging og kostnad.
- **Tidsbudsjett strengt økende:** SDK 60 s < Next-proxy `experimental.proxyTimeout: 75000` < frontend-`fetch` med `AbortSignal.timeout(90_000)`. Om `proxyTimeout` støttes i Next 16.4.6 er ikke bekreftet; det skal verifiseres mot dokumentasjon og kildekode og skrives som `(decision)` i `architecture-G34-remme-2026-11-16/.memlog.md`. Alternativ hvis den ikke støttes: nettleseren kaller backenden direkte, med CORS som bare tillater `http://127.0.0.1:3000`; nøkkelen blir fortsatt bare i backenden, og README og `docker-compose.yml` må stemme med valget.
- **Logging per analyse:** én JSON-linje til stdout med `outcome`, `duration_ms`, `model`, `tokens {input, output}` og beregnet kostnad. I demo er `model` `"fixture"` og tokens/kostnad `null` eller 0, aldri anslått. Ved `ExtractionFailed` logges tokens når `usage` er satt, ellers `null`.
- **Kostnad:** Opus 5.5 koster $4 per million input-tokens og $20 per million output-tokens, med kurs 1 USD = 9,61 kr. Priser og kurs er konstanter på ett sted i backenden (12 000 inn + 6 000 ut = $0,168 ≈ 1,61 kr). `max_tokens` og effort settes på ett sted i adapteren; endres de, oppdateres testene og memloggen med gammel og ny verdi og begrunnelse.
- **Testing:** pytest med `ANTHROPIC_API_KEY=""` og en autouse-sperre som feiler hvis `AnthropicExtractor` lages med ekte klient. Adapteren testes med mocket SDK-klient. Fixtures er konvolutter `{stop_reason, text}` i `backend/tests/fixtures/` og kjøres gjennom `analyze` med `demo=False` + `FixtureExtractor(<sti>)`.

## Cross-Story Dependencies

- Bygger på Epic 1: porten, `parse_extraction`, `FixtureExtractor`, pipelinen (sitatkontroll, score, sortering), API-kontrakten og frontendens felles feilvei for `analysis_failed` finnes allerede og skal ikke endres.
- 2.1 lager adapteren og en første systemprompt; 2.2 finjusterer og røyktester prompten mot ekte Claude.
- 2.3 avhenger av at 2.1 gir `analysis_failed` før 60 s, slik at backenden svarer før proxy-grensen.
- 2.4 avhenger av `usage` fra 2.1. Måles verste tilfelle til `max_tokens`, over 2 kr eller over 60 s, må verdiene i 2.1 og testene der justeres.
- Endelig valg av effort og `max_tokens` ut fra testsettet skjer i Epic 3 (Story 3.3).
