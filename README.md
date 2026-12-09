# G34 — Lone Ranger

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Appen sammenligner en CV med en stillingsannonse. Du limer inn begge, og Claude trekker ut kravene i annonsen og merker hvert som må- eller bør-krav. Hvert krav får status truffet, delvis truffet eller mangler, med sitat fra CV-en som belegg og et hint om hva som kan bli tydeligere. Koden kontrollerer at sitatene finnes ordrett i CV-en, og beregner en match-score. Appen finner aldri på erfaring som ikke står i CV-en.

Repoet inneholder appen og dokumentasjonen av planlegging, utvikling, testing og kvalitetssikring med KI. Se [Dokumentasjon](#dokumentasjon).

## Medlemmer

- Yvonne Engeset Remme

## Dokumentasjon

Planlegging og utvikling er gjort med BMAD-metoden i Claude Code. Hver arbeidsøkt er logget i [`.logs/yvonne/`](.logs/yvonne/), med åpne punkter i [`issues.md`](.logs/yvonne/issues.md).

**Planlegging**

- [Product brief](.docs/planning-artifacts/briefs/brief-G34-remme-2026-09-17/brief.md)
- [PRD](.docs/planning-artifacts/prds/prd-G34-remme-2026-11-04/prd.md)
- UX: [DESIGN.md](.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md) og [EXPERIENCE.md](.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/EXPERIENCE.md)
- [Arkitektur](.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md)
- [Epics og stories](.docs/planning-artifacts/epics.md), med spec per story og retrospektiv i [`.docs/implementation-artifacts/`](.docs/implementation-artifacts/)

**Kvalitetssikring**

- Testsettrapportene: [standardoppsett](.docs/testset-results/2026-11-30-claude-opus-5-5.md), [standardoppsett, kjøring 2](.docs/testset-results/2026-11-30-claude-opus-5-5-2.md) og [effort medium, max_tokens 6000](.docs/testset-results/2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.md)
- [Valg av effort og max_tokens](.docs/testset-results/valg-av-effort-og-max-tokens.md)
- [Tilgjengelighetsrevisjon etter WCAG 2.2 AA (2026-12-01)](.docs/tilgjengelighetsrevisjon-2026-12-01.md)
- [Protokoll for brukertesten (SM-5)](.docs/brukertest-sm-5.md)
- [Sluttsjekk fra en ny klon (2026-12-02)](.docs/sluttsjekk-2026-12-02.md)
- [Kjente begrensninger](#kjente-begrensninger)

## Slik starter du appen

Appen kjører lokalt og starter i **demomodus** når det ikke finnes noen API-nøkkel. Da koster den ingenting, og du kan prøve hele flyten med eksempeldata.

### Med Docker (én kommando)

Krever Docker med Compose (2.24 eller nyere).

```bash
docker compose up
```

Åpne <http://127.0.0.1:3000> i nettleseren. Backenden svarer på <http://127.0.0.1:8000/api/status>.

Første oppstart bygger bildene og tar noen minutter. Har koden endret seg siden sist (for eksempel etter `git pull`), bygger du på nytt med `docker compose up --build`. Uten `--build` kjører Compose de gamle bildene.

### Uten Docker

Krever [uv](https://docs.astral.sh/uv/) (0.12 eller nyere, som henter Python 3.14 selv) og Node.js 26. Start backend og frontend i hver sin terminal:

```bash
cd backend
uv sync --frozen
uv run fastapi dev
```

```bash
cd frontend
npm ci
npm run dev
```

Åpne <http://127.0.0.1:3000> i nettleseren.

### Demomodus og ekte analyse

Uten nøkkel viser appen banneret «Demomodus – ingen API-nøkkel funnet». Trykk «Bruk eksempel», så fylles CV og annonse med eksempeldata. Trykk deretter «Analyser» for å se eksempelresultatet. Demomodus kaller aldri Claude. Hvert felt tar inntil 15 000 tegn. Over det vises «Teksten er for lang», og «Analyser» er deaktivert. Limer du inn egen tekst innenfor grensen, svarer appen «Ekte analyse krever API-nøkkel – se README».

For ekte analyse med Claude kopierer du `.env.example` til `.env` i prosjektroten og legger inn nøkkelen. Finnes `.env` fra før, hopper du over kopieringen, ellers overskrives nøkkelen som står der:

```bash
cp .env.example .env
# Rediger .env og sett ANTHROPIC_API_KEY=<din nøkkel>
# Valgfritt: ANTHROPIC_MODEL=… (tom gir claude-opus-5-5)
```

Start appen på nytt etterpå. Med Docker stopper du appen og kjører `docker compose up` igjen, fordi `docker compose restart` ikke leser `.env` på nytt. Nøkkelen leses bare av backenden, og `.env` skal aldri committes.

### Feilsøking

**Demomodus slås ikke på selv om `.env` er tom, eller nøkkelen i `.env` blir ikke brukt (uten Docker).** Backenden leser miljøvariabler før `.env`. En global `ANTHROPIC_API_KEY` i miljøet går derfor foran `.env`, også når den er tom. Fjern variabelen i terminalen der du starter backenden (det gjelder bare den terminaløkten), og start backenden på nytt.

Windows (PowerShell):

```powershell
Remove-Item Env:ANTHROPIC_API_KEY
```

macOS og Linux (bash):

```bash
unset ANTHROPIC_API_KEY
```

Docker påvirkes ikke, fordi Compose bare sender `.env` videre til backenden.

**Analysen feiler selv om nøkkelen er satt.** En ugyldig nøkkel gir meldingen «Klarte ikke å analysere, prøv igjen». Samme melding kommer ved andre feil fra API-et. Terminalen til backenden viser feiltypen. Sjekk nøkkelen og `ANTHROPIC_MODEL` i `.env`, og at ingen global `ANTHROPIC_API_KEY` går foran (se punktet over). Start deretter appen på nytt.

**Appen starter ikke fordi en port er opptatt.** Portene 3000 og 8000 må være ledige.

**`docker compose up` avviser `required` under `env_file`.** Compose eldre enn 2.24 støtter ikke dette. Oppdater Docker Compose.

## Tester og kodestil

Testene trenger uv og Node.js som beskrevet under [Uten Docker](#uten-docker). Kjør `uv sync --frozen` i `backend/` og `npm ci` i `frontend/` først. Bare dette og installasjonen av Chromium under trenger nett. Alle testene kjører i demomodus, uten API-nøkkel og uten nett, også når `.env` har en nøkkel.

```bash
cd backend
uv run ruff check && uv run ruff format --check && uv run pytest
```

```bash
cd frontend
npm run lint && npx prettier --check . && npx tsc --noEmit && npm test
```

Ende-til-ende-testene (Playwright med axe-sjekk mot WCAG 2.2 AA) kjører i Chromium. Installer nettleseren én gang, og kjør så testene fra `frontend/`:

```bash
cd frontend
npx playwright install chromium
npx playwright test
```

Testene starter selv backend i demomodus og produksjonsbygget av frontend, så portene 3000 og 8000 må være ledige. Første kjøring bygger frontend og kan ta noen minutter. Senere bygges frontend på nytt bare når koden er endret siden forrige bygg.

Tidsbudsjettet (backend 60 s < Next-proxy 75 s < `fetch` 90 s) sjekkes i en egen, tregere pakke, som også kjøres fra `frontend/`. Den starter selv en falsk backend på port 8000 i stedet for demobackenden, og bruker samme produksjonsbygg. Den falske backenden gir trege svar, svar som aldri kommer, 503, 422 og brutt tilkobling. Pakken kaller aldri Claude og tar ca. 3 minutter:

```bash
npm run e2e:timeout
```

## Testsettet

Testsettet i `backend/testset/` (5 annonser og 3 fiktive CV-er med fasit) kjøres bare manuelt mot ekte Claude og koster penger. Testene over kjører det aldri. Kjør fra `backend/`:

```bash
cd backend
uv run python scripts/run_testset.py [--effort E] [--max-tokens N] [--max-usd X]
```

- Nøkkelen leses fra `.env` i prosjektroten eller fra miljøet. Uten nøkkel stopper skriptet før noe kall.
- Modellen er alltid `claude-opus-5-5`, uansett hva `ANTHROPIC_MODEL` sier.
- Kostnadstaket er 1 USD. Skriptet stopper før neste par når taket er passert. Endre taket med `--max-usd`. En full kjøring (15 analyser) koster ca. 5 kr, med snitt på ca. 0,35 kr per analyse i rapportene.
- Rapporten skrives til `.docs/testset-results/<dato>-claude-opus-5-5….md`. Andre innstillinger enn standard gir eget filnavn, og tidligere rapporter overskrives aldri.

## Kjente begrensninger

Dette er kjent og ikke rettet før innleveringen.

### Analysen og kostnaden

- **Kostnadstaket på 2 kr per analyse er et mål, ikke en hard grense.** `max_tokens` (7000) begrenser svaret fra `claude-opus-5-5`, men tettere tekst gir flere tokens. Svarer en fallback-modell, kan ikke appen begrense `max_tokens` for den, og et fullt svar koster da ca. 2,4 kr. Testsettet har ikke truffet dette.
- **Verste tilfelle med `effort: low` og 7000 tokens er ikke dokumentert.** Svaret er ikke lagret, og antall krav og nedgraderinger er ikke registrert.
- **Fallback-håndteringen er bare testet med falske svar.** Ingen ekte fallback-svar fra API-et er sett.
- **Skillet mellom «delvis» og «mangler» er ikke verifisert.** Promptregelen om at et krav uten belegg er «mangler», kan overlappe med «delvis». Testsettet måler ikke dette skillet.

### Grensesnittet

- **Stegindikatoren går ikke tilbake når et felt tømmes.** Et steg som er nådd, regnes fortsatt som nådd, og den sammenslåtte raden kan vise en tom linje.
- **Utfallsmeldingen blir stående etter at et felt endres**, til neste «Analyser».
- **Prefikset «Steg n:» i stegindikatoren er ikke sjekket med skjermleser.** Resten av appen er sjekket med NVDA i tilgjengelighetsrevisjonen.

### Utvikling og testing

- **To hull i testdekningen:** vakta mot dobbel innsending (`inFlight` i `Home`) og `commit_info()` i `run_testset.py` har ingen egne tester.
- **En Vitest-test feilet én gang uten at den ble identifisert.** Den har ikke feilet igjen.
- **Grensen på 75 s i Next-proxyen sjekkes bare av `npm run e2e:timeout`.** Kjør pakken ved oppgradering av Next.
- **Et bygg laget med `BACKEND_URL=X npm run build` utenfor Docker blir gjenbrukt av e2e-suiten**, fordi det mangler byggestempel. Slett `frontend/.next` før `npx playwright test` hvis du har bygget slik.
- **Pluginene i `eslint-config-next` gir peer-advarsler om ESLint 10.** Lint-sjekken består likevel.
