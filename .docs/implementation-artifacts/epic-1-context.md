# Epic 1 Context: Hele flyten fungerer med eksempeldata

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Sensor og Yvonne kan starte appen (Docker Compose, eller uv og npm) uten API-nøkkel og uten kostnad, og gå gjennom hele flyten i demomodus: innliming i steg, analyse, oversikt med score, tre trinn med sitater og hint, sitatkontroll med nedgradering, Godt treff og alle meldinger. Epicen leverer også domenekjernen, analysepipelinen og API-kontrakten ferdig testet, slik at Epic 2 bare kobler en ekte Claude-adapter til porten uten å endre domene, kontrakt eller frontendflyt.

## Stories

- Story 1.1: Skjelett som starter i demomodus
- Story 1.2: Domenekjernen: sitatkontroll, score, potensiell score, sortering og counts
- Story 1.3: Analysepipeline med fixture-tilkobling og API-kontrakt
- Story 1.4: Inputveiviser: lime inn CV og annonse
- Story 1.5: Analysere og vise utfall
- Story 1.6: Resultatoversikt
- Story 1.7: Trinnvis gjennomgang
- Story 1.8: Godt treff og ny annonse
- Story 1.9: Hele flyten testet ende til ende i demomodus med tilgjengelighet

## Requirements & Constraints

- Én CV og én annonse per analyse; maks 15 000 tegn per felt (ett tegn = ett Unicode-kodepunkt). «Analyser» er deaktivert ved tomt/bare-mellomrom-felt eller over grensen; innlimt tekst kuttes aldri.
- Feltene beholdes i fanen (sessionStorage), også etter analyse. Ingen CV-/annonsetekst lagres på server, i filer, i logger eller i konsollen. Personvernvarselet «CV-en din sendes til Claude for analyse. Appen lagrer den ikke.» vises før «Analyser».
- Score: må 2/1/0, bør 1/0,5/0; oppnådde ÷ maks × 100, avrundet halv opp til hel prosent; alle truffet = 100; deterministisk; ingen score ved 0 krav. Potensiell score (partial regnet som met) vises bare når det finnes delvis truffede krav.
- Sitatkontroll på hver analyse før score: sitat må finnes ordrett i CV-en (bare whitespace-forskjeller tillatt); ellers nedgraderes kravet til `missing`, og frontenden viser «Fant ikke belegg i CV-en for dette kravet».
- Resultatrekkefølge: truffet → delvis → mangler, må før bør innen hver status. Godt treff-spørsmålet bare ved score ≥ 90.
- Meldinger (ordrett, uten utropstegn/emoji): «Ingen krav funnet, har du husket annonsen?», «Ekte analyse krever API-nøkkel – se README», «Teksten er for lang», «Klarte ikke å analysere, prøv igjen», «Demomodus – ingen API-nøkkel funnet», «Analyserer …». Etter melding er feltene utfylt og «Analyser» aktiv igjen; aldri delvise resultater.
- Demomodus: «Bruk eksempel» fyller feltene; bare eksakt eksempeltekst gir resultat, alt annet gir demo_requires_key-meldingen.
- Kjørbar lokalt etter README uten betalte kontoer; nøkkel i `.env` etter `.env.example`.
- Automatiske tester kjører uten nøkkel og uten nett (pytest, Vitest, Playwright med axe, WCAG 2.2 AA uten brudd).

## Technical Decisions

- **Monorepo:** `backend/` (Python 3.14, uv, FastAPI) og `frontend/` (Next.js 16, Node 26, React 19, Tailwind v4, shadcn/ui). Låsefiler committes (`uv sync --frozen`, `npm ci`). Compose: backend `fastapi run` på 8000 med `env_file: .env`; frontend `next dev` på 3000 med `BACKEND_URL=http://backend:8000`, uten env_file; porter på 127.0.0.1; healthcheck mot `/api/status`. Docker-images `python:3.14-slim`, `node:26-slim`.
- **Hexagonal backend:** `domain/` (ren, ingen I/O, importerer ingen andre lag), `analysis/` (`analyze()`), `llm/` (port, `fixture_adapter`, senere `anthropic_adapter`), `api/` (ruter, `schemas.py`), `config.py`, `main.py`. Bare `llm/` får importere `anthropic`. Håndheves med import-linter kjørt som pytest-test.
- **Port:** `extract(cv, annonse) -> Extraction {result, model, usage|null}` eller `ExtractionFailed(reason ∈ timeout|api_error|stop_reason|refusal|invalid, usage)`. Felles `parse_extraction(text)` validerer (met/partial krever ikke-tomt quote, partial/missing krever ikke-tomt hint). Fixture-konvolutt `{stop_reason, text}`; `FixtureExtractor(path)` gir `model: "fixture"`, `usage: null`. Fixturer inneholder aldri score/sortering.
- **Pipeline (fast rekkefølge, stopper ved første utfall):** tom → for lang → demosjekk (sammenligner etter `\r\n`→`\n`) → extract → 0 krav → sitatkontroll med `normalize = re.sub(r"\s+"," ",NFC(s)).strip()` (delstreng, case/tegnsetting må stemme) → heltallsscore i halvpoeng `(200·a2 + m2) // (2·m2)` (ingen float, ingen `round()`) → potential_score (null uten partial eller lik score) → stabil sortering → `show_good_match` → `counts`. Invarianttabell for quote/hint/downgraded/rejected_quote håndheves med `model_validator`.
- **Demomodus:** `ANTHROPIC_API_KEY.strip()` tom ved oppstart. `demo` og `extractor` injiseres separat fra app-fabrikken. Eksempeldata i `backend/app/fixtures/example/` (LF, UTF-8 uten BOM; `.gitattributes` `eol=lf`); eksempelsvaret har alle statuser og nøyaktig ett oppdiktet sitat.
- **API:** `GET /api/status` → `{demo, max_chars}`; `GET /api/example` (404 utenfor demo); `POST /api/analyze` → alltid 200 med diskriminert union på `outcome` (`result|empty_input|text_too_long|demo_requires_key|no_requirements|analysis_failed`), alle felt påkrevd, `null` eksplisitt. 422 bare ved feil form, uten `input`. Backenden sender ingen norske brukertekster.
- **Kontrakt:** Pydantic i `api/schemas.py` er eneste kilde; `scripts/export_openapi.py` → `frontend/lib/api/openapi.json`, `npm run gen:api` → `types.gen.ts` (snake_case). Test feiler ved utdatert openapi.json.
- **AnalysisResult:** `match_score`, `potential_score`, `show_good_match`, `points_achieved`, `points_max`, `requirements[]` (text, type, status, quote, hint, downgraded, rejected_quote, points, points_max), `counts {met|partial|missing: {must, should, total}, downgraded}`.
- **Frontend er tynn:** regner, teller, sorterer eller vurderer terskler aldri (unntak: speiling av inputgrense/tomhet). Filtrerer bare per status med bevart rekkefølge. Én rute `/`, tilstander `input → analyzing → outcome`, aktivt trinn i hash (`#oversikt`, `#bra`, `#tydeligere`, `#mangler`, `#alt`), resultat bare i React-tilstand; omlasting → input. `lib/storage.ts` eier `cvjobb:fields` `{v:1, cv, annonse}`; `lib/messages.ts` eier alle norske tekster og README-lenkekonstanten. `MAX_CHARS` bare i backenden.
- **Konfig og hemmeligheter:** `.env` i roten, lest bare av backenden via absolutt sti fra `config.py`. Frontenden har ingen hemmeligheter; `/api/*` rewrites til `BACKEND_URL`. `experimental.proxyTimeout` settes først i Epic 2. Frontend-fetch bruker `AbortSignal.timeout(90_000)`.
- **Logging:** én JSON-linje til stdout per analyse (`outcome`, `duration_ms`, `model`, `tokens`), aldri innhold; unntak med typenavn; `anthropic`/`httpx` på WARNING. Frontenden logger aldri kropper.
- **Testing:** pytest med `ANTHROPIC_API_KEY=""` og autouse-sperre mot ekte Anthropic-klient; ugyldige/gyldige fixtures i `backend/tests/fixtures/`; scoretest mot `Fraction` opp til 20 krav; MAX_CHARS-grensetester (14 999 / 15 000 / 15 001 / emoji) i både pytest og Vitest; Playwright i `frontend/e2e/` med `@axe-core/playwright`.
- **Kodestil:** ruff (lint+format), import-linter, ESLint, Prettier. Kode/API på engelsk, brukertekst på norsk.

## UX & Interaction Patterns

- **Tokens:** alle DESIGN.md-tokens (18 farger, typografinivåer score 64 … meta 13, Georgia/Segoe UI-systemstakker, rounded 3/4, spacing 4–64, page-margin 120) én gang i `globals.css` `@theme`; shadcn-variabler peker bare på dem. Ingen nedlastede fonter.
- **Do's and Don'ts:** ingen skygger, gradienter, kort i kort eller fargede statusbakgrunner; status alltid med både tegn og ord; ikoner med én strektykkelse. Meldinger som rolig serif-setning mellom to hårfine linjer, ikke farget boks.
- **Input:** to spalter (presentasjon med fire prinsipper til venstre, veiviser til høyre), stegindikator CV – Annonse – Analyser; ferdige steg slås sammen til rad med hake, første linje, teller og «Endre». Teller «357 / 15 000 tegn»; over grensen teglkant og «Teksten er for lang» via `aria-describedby`. Demo: bånd, «Bruk eksempel», «Eksempeldata»-merker.
- **Resultat:** tre marger (venstre innholdsfortegnelse «Gjennomgang» + «← Endre CV eller annonse», lesekolonne 640 px, høyre sidenoter «Slik er scoren regnet» og «Sitatkontrollen»). Oversikt med «Du er på X %.», potensiell-score-ingress, poengstripe (aria-hidden, må dobbel bredde) med «X av Y poeng», fordelingsrader og «Trinn 1 av 4». Trinn 2–4 med Forrige/Neste, fokus til trinnoverskrift; trinn 4 avsluttes med «Ferdig med gjennomgangen.». «Vis alt på én side» (`#alt`).
- **Tilgjengelighet:** Tab-rekkefølge = leserekkefølge; `aria-live="polite"` for «Analyserer …», meldinger og ny score; `aria-current="step"` på aktivt trinn; dekorative elementer `aria-hidden`.

## Cross-Story Dependencies

- 1.1 (skjelett, config, `/api/status`, tokens, lint/test-oppsett) er grunnlag for alle andre.
- 1.2 (domene) → 1.3 (pipeline, port, fixture-adapter, API, OpenAPI-eksport og genererte typer) → frontendstories 1.4–1.8 bruker de genererte typene og `/api/*`.
- 1.4 (input, storage, messages) → 1.5 (tilstandsmaskin, analysekall, meldinger) → 1.6 (oversikt) → 1.7 (trinn) og 1.8 (Godt treff, «Analyser ny annonse»).
- 1.9 (Playwright + axe) forutsetter hele flyten 1.1–1.8.
- Epic 2 kobler `AnthropicExtractor` til samme port og pipeline og setter `proxyTimeout`; Epic 1 må derfor holde port, kontrakt og feilvei (`analysis_failed`) stabile.
