# Omstart for autonom kjøring

## 2026-11-29 kl. 14:22 — Yvonne

### Oppgave
Starte story 1.1 på nytt, slik at alle epics og stories kan kjøres automatisk uten noen i loopen (én subagent per story). Først skulle den forrige story 1.1-grenen ryddes bort, og forberedelsene listes opp: API-nøkler, CLI-verktøy og hva som krever et menneske.

### Plan
- Ta vare på story 1.1-arbeidet i en tag, lukke PR #1 uten merge og slette `story/1-1`.
- Sjekke hvilke CLI-verktøy som er installert, og hvilke stories i `epics.md` som har manuelle steg eller trenger ekte Claude.
- Forklare hvordan `.env` med `ANTHROPIC_API_KEY` legges inn.

### Resultat
- **Taggen `story-1-1-arkiv`** er pushet. Den inneholder hele story 1.1: kode, spec, review og sesjonsloggene 988–990 fra 22. og 29.11. Den kan hentes tilbake med `git checkout story-1-1-arkiv`.
- **PR #1** er lukket uten merge, med en kommentar som viser til taggen.
- **`story/1-1`** er slettet lokalt og på GitHub.
- **`main` (`570ea83`)** har 1-1 i `backlog` og ingen spec for den. De ignorerte restene i `backend/` og `frontend/` (`.venv`, `node_modules`, cache) er slettet.
- **Verktøyene er på plass:** git 2.55, gh 2.100 (innlogget som YvonneRemme), uv 0.12.10 med Python 3.14.7, Node 26.7, npm 11.19, Docker 29.7 og Compose v5.5.
- **Stories som krever et menneske ifølge epics.md:**
  - 3.1: 5 ekte offentlige annonser, og manuell kontroll av CV-er og fasit.
  - 3.4: tastatur, NVDA og kontrastmåling.
  - 3.5: brukertest med en ekte medstudent.
  - Manuelle kontroller mot ekte Claude i 2.1, 2.2, 2.4, 3.2 og 3.3.
- **Forslag:** kjør epic 1 og 2 automatisk og stopp ved epic 3.

### Åpne punkter
- Lag `.env` i prosjektroten med `ANTHROPIC_API_KEY` og `ANTHROPIC_MODEL=claude-opus-5-5`. Sett en grense for forbruk i Anthropic-konsollen.
- Bestem kostnadstaket for ekte kjøringer (2.4, 3.2 og 3.3) under den automatiske kjøringen.
- Bestem tillatelser for automatisk kjøring (auto mode eller en liste over tillatte kommandoer) og git-regler: gren og PR per story eller per epic, automatisk push, ingen merge.
- Bestem om den automatiske kjøringen skal stoppe før epic 3, siden 3.1, 3.4 og 3.5 krever et menneske.

### Oppfølging samme dag: nøkkel og beslutninger
- **`.env`:** laget i prosjektroten med `ANTHROPIC_API_KEY` og `ANTHROPIC_MODEL=claude-opus-5-5`. Kallet til `GET /v1/models` ga HTTP 200, og nøkkelen har tilgang til `claude-opus-5-5`.
- **Hendelse:** det første forsøket på `.env` manglet `ANTHROPIC_API_KEY=` foran nøkkelen, og valideringen skrev ut hele nøkkelen i samtalen. Den nøkkelen må slettes i konsollen. Fila ble laget på nytt med en ny nøkkel. Valideringen sjekker nå bare navn og om verdiene er tomme.
- **Beslutninger:**
  - Ingen API-nøkler utover `ANTHROPIC_API_KEY`, fordi v1 er bare lokal, uten database, sky og deploy.
  - Én subagent per story.
  - Én gren og én PR per epic (`epic/1`, `epic/2`). Push automatisk, aldri merge.
  - Kostnadstak for ekte Claude-kall: 1,20 USD.
  - Auto mode.
  - Stopp før epic 3.
- **CLI:** ingenting mer må installeres. Docker Desktop må kjøre under kjøringen.

### Åpne punkter (oppfølging)
- Slett den lekkede API-nøkkelen i console.anthropic.com hvis det ikke er gjort.

