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

## 2026-12-09 kl. 19:44 — Yvonne

### Oppgave
Rette resten av funnene fra README-reviewen (utenom gruppe 1–3).

### Plan
- Sjekket fakta før hver endring: kurs og priser i `pricing.py`, 2 kr-kravet i PRD-en, kostnadstaket og nøkkellesingen i `run_testset.py`, `BACKEND_URL` i `next.config.ts` og `serve.mjs`, `fastapi dev --port`, testsettresultatet i `valg-av-effort-og-max-tokens.md`, og Vitest-hendelsen i loggen for story 2.3.
- SM-2 er ikke beskrevet som «5 av 5», fordi A1 ikke har må-krav og SM-2 er bestått først etter de manuelle avgjørelsene.

### Resultat
- `README.md`:
  - «Gruppen har ett medlem.»
  - Stopp med Ctrl+C eller `docker compose down`; backend-URL og stopp også uten Docker.
  - Node.js 26 eller nyere; merknad om at PowerShell 5.1 ikke støtter `&&`.
  - Merknad om at bare `claude-opus-5-5` er testet.
  - Endret eksempeltekst regnes som egen tekst i demomodus.
  - Feilsøking for porter: `netstat`/`lsof`, og andre porter uten Docker (`--port 8001`, `BACKEND_URL`, `next dev -p 3001`).
  - Testseksjonen: fjern `BACKEND_URL` før testene, lenke til fallgruven i Kjente begrensninger, kortere avsnitt om tidsbudsjettet med begrunnelse.
  - Testsettet: global nøkkel går foran `.env`, siste analyse kan føre totalen over taket, kurs 1 USD = 9,61 kr, og et kort resultatavsnitt.
  - Kjente begrensninger: ny innledning (ingen hindrer hovedflyten), 2 kr er kravet i PRD-en, presisert ordlyd, Vitest-hendelsen med dato og sju grønne kjøringer etterpå, ett begrep («testpakke», «ende-til-ende-testene»).
  - Lenketeksten for SM-5 forklarer at det er et suksessmål i PRD-en.
- Alle relative lenker finnes. README er committet (50d2905) og pushet til `origin/main` etter at Yvonne ba om det.
- Lukket i `issues.md`: punktet om resten av README-funnene.
- Ikke rettet: to funn fra edge-case-linsen gjelder `frontend/e2e/build-state.mjs`, ikke README. De er ført som åpent punkt.

### Åpne punkter
- `build-state.mjs`: `frontend/.env*` (for eksempel `BACKEND_URL` i `.env.local`) tas ikke med i sjekken av om bygget er gammelt, og en kildeendring under `next build` kan gi et gammelt bygg som gjenbrukes (funn fra README-reviewen).
