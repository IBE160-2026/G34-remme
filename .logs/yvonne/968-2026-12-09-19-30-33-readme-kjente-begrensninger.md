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
