# README: kjente begrensninger

## 2026-12-09 kl. 19:30 — Yvonne

### Oppgave
Skrive seksjonen «Kjente begrensninger» i README, slik at det sensor kan møte er dokumentert, i stedet for å rette alt før innleveringen. Forslaget kom fra `bmad-help`: alle epics og retrospektivet er ferdige, og 13 punkter i `issues.md` var fortsatt åpne.

### Plan
- Gikk gjennom de 13 åpne punktene i `issues.md`, loggene de kommer fra, og `deferred-work.md`.
- Gruppert etter hvem de angår: analysen og kostnaden, grensesnittet, utvikling og testing.
- Sjekket påstanden om byggestempelet mot `frontend/e2e/build-state.mjs` (stempelet ligger i `.next/e2e-stamp.json`).

### Resultat
- `README.md`: ny seksjon «Kjente begrensninger» før «Dokumentasjon av kvalitetssikringen». Den har tre underseksjoner og dekker alle 13 åpne punkter.
- Råd for utviklere: slett `frontend/.next` hvis du har bygget med `BACKEND_URL` utenfor Docker.
- README er committet (f5247a1) og pushet til `origin/main` etter at Yvonne ba om det.
- `issues.md` er uendret. Punktene er dokumentert i README, men ikke løst, så de står fortsatt åpne.

### Åpne punkter
Ingen.

## 2026-12-09 kl. 19:40 — Yvonne

### Oppgave
Gjennomgå README med `bmad-review` og rette gruppe 1–3 av funnene: hva appen er og veien til dokumentasjonen, instruksjoner som kan gå galt for sensor, og testseksjonen.

### Plan
- `bmad-review` med fire linser (adversarial, edge-case-hunter, struktur, prosa): 53 funn, ingen som stopper oppstarten. Påstandene om `docker compose` uten `--build` og Node `>=26` er sjekket mot repoet. Funnet om at `.env.example` motsier README, er forkastet.
- Rettet bare gruppe 1–3, som Yvonne valgte.

### Resultat
- `README.md`:
  - Avsnitt om hva appen gjør (fra PRD og FR4–FR11).
  - Ny seksjon «Dokumentasjon» rett etter Medlemmer, med lenker til brief, PRD, UX, arkitektur, epics og `.logs/yvonne/`. Erstatter «Dokumentasjon av kvalitetssikringen» nederst.
  - `docker compose up --build` etter kodeendringer.
  - Advarsel om at `cp .env.example .env` overskriver en eksisterende `.env`.
  - Grensen på 15 000 tegn er nevnt.
  - Merkede PowerShell- og bash-blokker; tom global nøkkel slått sammen med hovedpunktet.
  - «Analysen feiler» peker også på `ANTHROPIC_MODEL` og en global nøkkel.
  - «Tester og kodestil» er nå H2 med forutsetningene først, uten gjentakelser.
- Alle relative lenker i README finnes. README er committet (c1a9745) og pushet til `origin/main` etter at Yvonne ba om det.

### Åpne punkter
- README-reviewen: resten av funnene (adversarial, edge-case, prosa) er ikke vurdert, blant annet valutakurs for USD/kr, forklaring på ett medlem, sammendrag av testsettresultatet og ordlyden i «Kjente begrensninger».
