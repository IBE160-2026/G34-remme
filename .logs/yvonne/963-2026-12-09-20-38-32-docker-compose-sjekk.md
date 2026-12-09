# Docker compose-sjekk

## 2026-12-09 kl. 20:38 — Yvonne

### Oppgave
Kjør `docker compose up --build` og sjekk at appen virker i Docker. Dette er Docker-delen av det åpne punktet fra den endelige kodegjennomgangen ([964](964-2026-12-09-20-29-38-endelig-kodegjennomgang.md)).

### Plan
- Start Docker Desktop (motoren kjørte ikke), og sjekk at port 3000 og 8000 er ledige.
- `docker compose up --build -d`, og sjekk containerstatus, `/api/status` direkte og via frontendproxyen, og forsiden.
- Kjør en analyse gratis i demomodus med en midlertidig override-fil (i scratchpad, ikke i repoet) som setter `ANTHROPIC_API_KEY: ""`, og gå deretter tilbake til vanlig oppsett.

### Resultat
- Begge bildene ble bygget (Docker 29.7.2, Compose v5.5.0). Backenden er `healthy`, og frontenden startet etter den (`depends_on: service_healthy`).
- `/api/status` svarer `{"demo":false,"max_chars":15000}` både på 8000 og via proxyen på 3000, fordi `.env` har en nøkkel. Forsiden på 3000 gir HTTP 200 med tittelen «CV & Jobb applikasjonsassistent».
- Demomodus (override): `/api/status` ga `demo:true`, og `/api/example` ga 200. `POST /api/analyze` med eksempelet via proxyen ga 200 og et resultat (match 63, potensial 75, 7,5 av 12 poeng). Loggen viste `startup mode=demo` og én `analysis`-linje uten tokens eller kostnad.
- Ingen error, exception eller traceback i containerloggene.
- Containerne kjører nå i vanlig oppsett med nøkkel (`demo:false`). Ingen kodeendringer.
- Lukket Docker-delen av punktet fra den endelige kodegjennomgangen i `issues.md`. `npm run dev` er ført som eget punkt.

### Åpne punkter
- `npm run dev` er ikke sjekket for hånd. Ingen nettlesertest kjører `next dev`; sjekk før innleveringen og ved oppgradering av Next.
