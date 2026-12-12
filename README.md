# G34 — Lone Ranger

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Appen, **CV & Jobb applikasjonsassistent**, sammenligner en CV med en stillingsannonse. Du limer inn begge, og Claude trekker ut kravene i annonsen og merker hvert som må- eller bør-krav. Hvert krav får status truffet, delvis truffet eller mangler, med sitat fra CV-en som belegg og et hint om hva som kan bli tydeligere. Koden kontrollerer at sitatene finnes ordrett i CV-en, og beregner en match-score. Appen finner aldri på erfaring som ikke står i CV-en.

Repoet inneholder appen og dokumentasjonen av planlegging, utvikling, testing og kvalitetssikring med KI. Se [Dokumentasjon](#dokumentasjon).

## Medlemmer

- Yvonne Engeset Remme

Gruppen har ett medlem.

## Dokumentasjon

Planlegging og utvikling er gjort med BMAD-metoden i Claude Code. Hver arbeidsøkt er logget i [`.logs/yvonne/`](.logs/yvonne/), med åpne punkter i [`issues.md`](.logs/yvonne/issues.md).

**Planlegging**

- [Product brief](.docs/planning-artifacts/briefs/brief-G34-remme-2026-09-17/brief.md)
- [PRD](.docs/planning-artifacts/prds/prd-G34-remme-2026-11-04/prd.md)
- UX: [DESIGN.md](.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md) og [EXPERIENCE.md](.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/EXPERIENCE.md)
- [Arkitektur](.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md)
- [Epics og stories](.docs/planning-artifacts/epics.md), med spec per story og retrospektiv per epic i [`.docs/implementation-artifacts/`](.docs/implementation-artifacts/)

**Kvalitetssikring**

Alle suksessmålene i PRD-en er bestått:

| Mål                            | Resultat                                                                                           | Kilde                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| SM-1: ingen oppdiktede sitater | Alle sitatene fantes ordrett i CV-en (100 %)                                                       | [Testsettet](.docs/testset-results/valg-av-effort-og-max-tokens.md) |
| SM-2: kravuttrekk              | Alle må-krav funnet, 5 av 5 annonser                                                               | [Testsettet](.docs/testset-results/valg-av-effort-og-max-tokens.md) |
| SM-3: riktig status            | 80,1 % riktig med de manuelle avgjørelsene (mål: 70 %), ingen manglende må-krav merket som truffet | [Testsettet](.docs/testset-results/valg-av-effort-og-max-tokens.md) |
| SM-C1: motvekt til SM-1        | Antall truffet avviker −14,3 % fra fasiten (grense: ±20 %)                                         | [Testsettet](.docs/testset-results/valg-av-effort-og-max-tokens.md) |
| SM-4: scoreberegning           | Automatiske tester av formelen og grensetilfellene består (`backend/tests/test_domain_scoring.py`) | [Tester og kodestil](#tester-og-kodestil)                           |
| SM-5: brukertest               | En medstudent fant en konkret endring etter 1 min 12 s, uten hjelp (2026-12-09)                    | [Brukertesten](.docs/brukertest-sm-5.md)                            |

Ingen analyse i testsettet kostet over 2 kr eller tok over 60 s. Tilgjengelighetsrevisjonen etter WCAG 2.2 AA har ingen alvorlige funn igjen.

- Testsettrapportene: [standardoppsett](.docs/testset-results/2026-11-30-claude-opus-5-5-2.md) og [effort medium, max_tokens 6000](.docs/testset-results/2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.md)
- [Måling av verste tilfelle (15 000 tegn per felt, story 2.4)](.docs/testset-results/2026-11-30-claude-opus-5-5.md)
- [Valg av effort og max_tokens](.docs/testset-results/valg-av-effort-og-max-tokens.md)
- [Tilgjengelighetsrevisjon etter WCAG 2.2 AA (2026-12-01)](.docs/tilgjengelighetsrevisjon-2026-12-01.md)
- [Brukertesten (SM-5): protokoll og resultat, bestått 2026-12-09](.docs/brukertest-sm-5.md)
- [Sluttsjekk fra en ny klon (2026-12-02)](.docs/sluttsjekk-2026-12-02.md), kjørt på nytt før innlevering [2026-12-12](.docs/sluttsjekk-2026-12-12.md)
- [Kjente begrensninger](#kjente-begrensninger)

## Slik starter du appen

Appen kjører lokalt og starter i **demomodus** når det ikke finnes noen API-nøkkel. Da koster den ingenting, og du kan prøve hele flyten med eksempeldata.

Appen består av to deler som må kjøre samtidig: en **backend** (Python, port 8000) og en **frontend** (Next.js, port 3000). Du kan starte dem på to måter. **Velg én av dem**, du trenger ikke begge:

|                   | Med Docker                                | Uten Docker                                   |
| ----------------- | ----------------------------------------- | --------------------------------------------- |
| Du trenger        | Docker Desktop (Compose 2.24 eller nyere) | uv 0.12 eller nyere og Node.js 26 eller nyere |
| Antall terminaler | én                                        | to: én for backend og én for frontend         |
| Må Docker kjøre?  | ja                                        | nei                                           |

Med Docker starter én kommando begge delene. Uten Docker starter du hver del selv, i hver sin terminal.

Kommandoene i README er skrevet for bash og PowerShell 7. Windows PowerShell 5.1 støtter ikke `&&`. Der kjører du kommandoene én og én.

### Med Docker (én terminal)

1. Start Docker Desktop, og vent til den viser at motoren kjører («Engine running»). På Linux holder det at Docker-tjenesten kjører.
2. Åpne en terminal i prosjektmappen (mappen med `docker-compose.yml`) og kjør:

   ```bash
   docker compose up
   ```

   Kommandoen starter både backend og frontend. La terminalen stå åpen mens du bruker appen. Den viser loggen fra begge.

3. Åpne <http://127.0.0.1:3000> i nettleseren. Backenden svarer på <http://127.0.0.1:8000/api/status>.

Første oppstart bygger bildene og tar noen minutter. Har koden endret seg siden sist (for eksempel etter `git pull`), bygger du på nytt med `docker compose up --build`. Uten `--build` kjører Compose de gamle bildene.

Stopp appen med Ctrl+C, eller med `docker compose down` fra en annen terminal. Feiler kommandoen med «failed to connect to the docker API», kjører ikke Docker. Se [Feilsøking](#feilsøking).

### Uten Docker (to terminaler)

Her trengs ikke Docker. Krever [uv](https://docs.astral.sh/uv/) (0.12 eller nyere; uv henter Python 3.14 selv) og Node.js 26 eller nyere.

Backend og frontend er to programmer som må kjøre samtidig, så du trenger **to terminaler**. Begge må stå åpne så lenge du bruker appen.

1. **Terminal 1: backend.** Åpne en terminal i prosjektmappen og kjør:

   ```bash
   cd backend
   uv sync --frozen
   uv run fastapi dev
   ```

   Vent til terminalen viser at serveren kjører på <http://127.0.0.1:8000>.

2. **Terminal 2: frontend.** Åpne en ny terminal i prosjektmappen (Terminal 1 skal fortsatt kjøre) og kjør:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

   Vent til terminalen viser adressen <http://localhost:3000>.

3. Åpne <http://127.0.0.1:3000> i nettleseren. Backenden svarer på <http://127.0.0.1:8000/api/status>.

`uv sync --frozen` og `npm ci` trengs bare første gang og etter `git pull`. Neste gang holder `uv run fastapi dev` og `npm run dev`. Viser siden «Fant ikke backenden. Start den og last siden på nytt.», kjører ikke backenden. Sjekk Terminal 1, og last siden på nytt.

Stopp appen med Ctrl+C i hver av de to terminalene.

### Demomodus og ekte analyse

Uten nøkkel viser appen banneret «Demomodus – ingen API-nøkkel funnet». Trykk «Bruk eksempel», så fylles CV og annonse med eksempeldata. Trykk deretter «Analyser» for å se eksempelresultatet. Demomodus kaller aldri Claude. Hvert felt tar inntil 15 000 tegn. Over det vises «Teksten er for lang», og «Analyser» er deaktivert. Limer du inn egen tekst innenfor tegngrensen, eller endrer eksempelteksten, svarer appen «Ekte analyse krever API-nøkkel – se README».

For ekte analyse med Claude kopierer du `.env.example` til `.env` i prosjektroten og legger inn nøkkelen. Finnes `.env` fra før, hopper du over kopieringen, ellers overskrives nøkkelen som står der:

```bash
cp .env.example .env
# Rediger .env og sett ANTHROPIC_API_KEY=<din nøkkel>
# Valgfritt: ANTHROPIC_MODEL=… (tom gir claude-opus-5-5)
```

Start appen på nytt etterpå. Med Docker stopper du appen og kjører `docker compose up` igjen, fordi `docker compose restart` ikke leser `.env` på nytt. Nøkkelen leses bare av backenden, og `.env` skal aldri committes.

Appen er utviklet og testet med `claude-opus-5-5`. Andre modeller er ikke testet, og kostnadsanslagene gjelder bare denne.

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

**Analysen feiler selv om nøkkelen er satt.** En ugyldig nøkkel gir meldingen «Klarte ikke å analysere, prøv igjen». Samme melding kommer ved andre feil fra API-et. Terminalen til backenden viser feiltypen. Sjekk nøkkelen og `ANTHROPIC_MODEL` i `.env`, at kontoen i console.anthropic.com har kreditt og ikke har nådd forbruksgrensen, og at ingen global `ANTHROPIC_API_KEY` går foran (se punktet over). Start deretter appen på nytt.

**Appen starter ikke fordi en port er opptatt.** Appen bruker portene 3000 og 8000. Slik finner du programmet som bruker en port:

Windows (PowerShell):

```powershell
netstat -ano | findstr :3000
```

macOS og Linux (bash):

```bash
lsof -i :3000
```

Kan du ikke stoppe programmet, kan du uten Docker starte appen på andre porter, for eksempel 8001 og 3001:

```bash
cd backend
uv run fastapi dev --port 8001
```

```bash
cd frontend
BACKEND_URL=http://127.0.0.1:8001 npx next dev -p 3001
```

I PowerShell setter du først `$env:BACKEND_URL="http://127.0.0.1:8001"` og kjører så `npx next dev -p 3001`. Åpne <http://127.0.0.1:3001>. Ende-til-ende-testene trenger likevel 3000 og 8000.

**`docker compose up` feiler med «failed to connect to the docker API».** Docker kjører ikke. Start Docker Desktop, vent til den melder at motoren kjører, og prøv igjen.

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

Testene starter selv backend i demomodus og produksjonsbygget av frontend, så portene 3000 og 8000 må være ledige. Første kjøring bygger frontend og kan ta noen minutter. Senere bygges frontend på nytt bare når koden eller `.env`-filene i `frontend/` er endret siden forrige bygg. Fjern `BACKEND_URL` fra miljøet og fra `.env`-filer i `frontend/` før testene, ellers bygges frontend mot feil backend. Se også [Kjente begrensninger](#utvikling-og-testing) om bygg laget med `BACKEND_URL`.

Tidsgrensene er lagdelt (backend 60 s < Next-proxy 75 s < `fetch` 90 s), slik at brukeren alltid får en feilmelding fra appen og aldri et kall som henger. De sjekkes i en egen, tregere testpakke fra `frontend/`, med en falsk backend på port 8000 og samme produksjonsbygg. Portene 3000 og 8000 må være ledige. Testpakken kaller aldri Claude og tar ca. 2 minutter:

```bash
npm run e2e:timeout
```

## Testsettet

Testsettet i `backend/testset/` (5 annonser og 3 fiktive CV-er med fasit) kjøres bare manuelt mot ekte Claude og koster penger. Testene over kjører det aldri. Kjør fra `backend/`:

```bash
cd backend
uv run python scripts/run_testset.py [--effort E] [--max-tokens N] [--max-usd X]
```

- Nøkkelen leses fra `.env` i prosjektroten eller fra miljøet. Som for backenden går en global `ANTHROPIC_API_KEY` foran `.env`, også når den er tom (se [Feilsøking](#feilsøking)). Uten nøkkel stopper skriptet før noe kall.
- Modellen er alltid `claude-opus-5-5`, uansett hva `ANTHROPIC_MODEL` sier.
- Skriptets kostnadstak per kjøring er 1 USD. Skriptet stopper før neste CV–annonse-par når taket er passert, så den siste analysen kan føre totalen litt over taket. Endre taket med `--max-usd`. En full kjøring (15 analyser) koster ca. 5 kr. Rapportene viser et snitt på ca. 0,35 kr per analyse. Kronebeløpene er regnet med 1 USD = 9,61 kr (`backend/app/llm/pricing.py`).
- Rapporten skrives til `.docs/testset-results/<dato>-claude-opus-5-5….md`. Andre innstillinger enn standard gir eget filnavn, og tidligere rapporter overskrives aldri.

**Resultat:** standardoppsettet (`effort: low`, 7000 tokens) besto SM-1, SM-2, SM-3 og motvekten SM-C1, med de manuelle avgjørelsene som er ført i rapportene (se tabellen under [Dokumentasjon](#dokumentasjon)). Snittet var 0,35 kr og 8,5 s per analyse. Detaljene står i [Valg av effort og max_tokens](.docs/testset-results/valg-av-effort-og-max-tokens.md).

## Kjente begrensninger

Svakhetene under er kjente, men ikke rettet før innleveringen. Ingen av dem hindrer hovedflyten, verken i demomodus eller med ekte analyse.

### Analysen og kostnaden

- **Kostnadstaket på 2 kr per analyse (kravet i PRD-en) er et mål, ikke en hard grense.** `max_tokens` (7000) begrenser svaret fra `claude-opus-5-5`, men tettere tekst gir flere tokens. Svarer en fallback-modell, kan appen ikke begrense `max_tokens` for den, og et fullt svar koster da ca. 2,4 kr. Testsettet har ikke truffet noen av disse tilfellene.
- **Verste tilfelle med `effort: low` og 7000 tokens er bare delvis dokumentert.** Kostnaden (1,27 kr) og tiden (26 s) er [målt](.docs/testset-results/2026-11-30-claude-opus-5-5.md), men svaret er ikke lagret, så antall krav og nedgraderinger er ikke registrert.
- **Fallback-håndteringen er bare testet med falske svar.** Ingen ekte fallback-svar fra API-et er sett.
- **Skillet mellom «delvis» og «mangler» er ikke verifisert.** Promptregelen om at et krav uten belegg er «mangler», kan overlappe med «delvis». Testsettet måler ikke dette skillet.

### Grensesnittet

- **Prefikset «Steg n:» i stegindikatoren er ikke sjekket med skjermleser.** Resten av appen er sjekket med NVDA i tilgjengelighetsrevisjonen.

### Utvikling og testing

- **En Vitest-test feiler av og til, og det er ikke funnet ut hvilken.** Det har skjedd to ganger: 2026-11-30 under story 2.3, og 2026-12-09 (1 av 238 tester). Begge gangene var de neste kjøringene grønne (7 og 17), og feilen lot seg ikke gjenskape.
- **Grensen på 75 s i Next-proxyen sjekkes bare av `npm run e2e:timeout`.** Kjør testpakken ved oppgradering av Next.
- **Et bygg laget med `BACKEND_URL=X npm run build` utenfor Docker blir gjenbrukt av ende-til-ende-testene (`npx playwright test`)**, fordi det mangler byggestempel. Slett `frontend/.next` før `npx playwright test` hvis du har bygget slik.
- **Pluginene i `eslint-config-next` gir peer-advarsler om ESLint 10.** Lint-sjekken består likevel.
