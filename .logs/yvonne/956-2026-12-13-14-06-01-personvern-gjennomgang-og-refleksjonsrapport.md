# Personvern-gjennomgang og refleksjonsrapport

## 2026-12-13 kl. 14:06 — Yvonne

### Oppgave
Gå gjennom kodebasen uten å endre noe og svare på hvordan appen lagrer data og håndterer personvern: database, midlertidig og permanent lagring, lagring i nettleseren, data sendt til Anthropic og hva som logges. Deretter committe `Refleksjonsrapport.md`.

### Plan
- Lest avhengigheter (`backend/pyproject.toml`, `frontend/package.json`, låsefilene), `docker-compose.yml`, `.env.example`, konfigurasjon, ruter, pipeline, LLM-adaptere, `frontend/lib/storage.ts` og `frontend/lib/api/client.ts`.
- Søkt etter databasepakker, filskriving, `localStorage`, `sessionStorage` og cookies, `console.*` og eksterne URL-er.

### Resultat
- Funn (gitt i chatten med fil- og linjehenvisninger): ingen database. Data finnes bare i minnet mens en forespørsel pågår. Resultatet ligger bare i React-tilstand. CV og annonse ligger i `sessionStorage` (`cvjobb:fields`). Verken localStorage eller cookies brukes. I ekte modus sendes hele CV-en og annonsen til Anthropic API (`prompt.py:60-62`, `anthropic_adapter.py:76-85`), i demomodus sendes ingenting. Loggene inneholder bare metadata (utfall, tid, modell, tokens, kostnad, feiltype), aldri innhold. Forbehold: Uvicorn har en egen tilgangslogg med sti og klient-IP.
- Ingen kodeendringer.
- `Refleksjonsrapport.md` committet som 96e294f på main. Det du har skrevet videre i rapporten (87 linjer lagt til, 12 fjernet) er committet som b7e6516. Ingenting er pushet.

### Åpne punkter
Ingen.

## 2026-12-14 kl. 22:58 — Yvonne

### Oppgave
Committe og pushe den reviderte `Refleksjonsrapport.md`.

### Plan
- Sett over diffen og committet rapporten alene.

### Resultat
- Rapporten er forkortet og språkvasket (116 linjer lagt til, 260 fjernet), og datoen er endret til 14-12-2026. Committet som 5c100f3 og pushet til origin/main.

### Åpne punkter
Ingen.
