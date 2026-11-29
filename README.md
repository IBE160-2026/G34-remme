# G34 — Lone Ranger

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

## Medlemmer

- Yvonne Engeset Remme

## Slik starter du appen

Appen kjører lokalt og starter i **demomodus** når det ikke finnes noen API-nøkkel. Da koster den ingenting, og du kan prøve hele flyten med eksempeldata.

### Med Docker (én kommando)

Krever Docker med Compose (2.24 eller nyere).

```bash
docker compose up
```

Åpne <http://127.0.0.1:3000> i nettleseren. Backenden svarer på <http://127.0.0.1:8000/api/status>.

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

Uten nøkkel viser appen banneret «Demomodus – ingen API-nøkkel funnet». For ekte analyse med Claude kopierer du `.env.example` til `.env` i prosjektroten og legger inn nøkkelen:

```bash
cp .env.example .env
# Rediger .env og sett ANTHROPIC_API_KEY=<din nøkkel>
```

Start appen på nytt etterpå. Nøkkelen leses bare av backenden, og `.env` skal aldri committes.

### Tester og kodestil

```bash
cd backend
uv run ruff check && uv run ruff format --check && uv run pytest
```

```bash
cd frontend
npm run lint && npx prettier --check . && npx tsc --noEmit && npm test
```

Testene kjører uten API-nøkkel og uten nett.
