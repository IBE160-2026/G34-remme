---
title: 'Story 3.6: README for sensor'
type: 'chore'
created: '2026-12-02'
status: 'done'
baseline_commit: 'd6144a107c9267a8c2e0656153f390c7c1d761a8'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Sensor skal kunne starte og prøve appen ut fra README alene, uten nøkkel (UJ-2, NFR3). README mangler i dag feilsøking, «Bruk eksempel»-flyten, `ANTHROPIC_MODEL`, testsettkjøringen og henvisninger til rapportene, revisjonen og brukertesten.

**Approach:** Utvid README med det som mangler, så de fire første AC-ene i story 3.6 i `epics.md` er dekket. Sluttsjekken fra en ny klon (de to siste AC-ene) er skilt ut i `deferred-work.md`.

## Boundaries & Constraints

**Always:**
- **Avgjørelse (Yvonne, 2026-12-02):** Compose-kravet er 2.24, fordi `env_file` med `required: false` krever det. README beholder 2.24. Der 2.20 står ellers, rettes det til 2.24: versjonstabellen i `ARCHITECTURE-SPINE.md`, AC-teksten i `epics.md` og `epic-3-context.md`.
- **Avgjørelse (Yvonne, 2026-12-02):** README lenker til protokollen for brukertesten nå, selv om testen ikke er gjennomført. Protokollen sier selv hva som er status.
- README dekker:
  - start med og uten Docker, versjonskravene (Python 3.14, Node 26, Compose 2.24) og `http://127.0.0.1:3000`
  - demomodus uten nøkkel, og at «Bruk eksempel» → «Analyser» viser eksempelresultatet
  - `.env` fra `.env.example`, med `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (valgfri, tom gir `claude-opus-5-5`) og omstart
  - feilsøking: en global `ANTHROPIC_API_KEY` slår av demomodus også når `.env` er tom, ved kjøring uten Docker, og fjernes for økten med `Remove-Item Env:ANTHROPIC_API_KEY` (PowerShell) eller `unset ANTHROPIC_API_KEY` (bash). Docker påvirkes ikke, fordi Compose bare leser `.env`. En ugyldig nøkkel gir meldingen for feilet analyse
  - alle testkommandoene uten nøkkel
  - testsettet manuelt med `run_testset.py` fra `backend/`: nøkkelen i `.env` eller i miljøet, modellen er alltid `claude-opus-5-5` (uansett `ANTHROPIC_MODEL`), kostnadstaket er 1 USD og endres med `--max-usd`, og rapporten skrives til `.docs/testset-results/<dato>-claude-opus-5-5….md`
  - lenker til testsettrapportene, `valg-av-effort-og-max-tokens.md`, revisjonen fra 3.4 og protokollen fra 3.5
- Tekstene fra appen står ordrett som i `frontend/lib/messages.ts`.
- Det som står i README fra før, beholdes med mindre det er feil. Samme tone og språk (norsk, kort).

**Never:**
- Ingen endring i appkode, tester, prompt, testsett eller innstillinger, og ingen ekte Claude-kall.
- Ingen nøkkelverdier i README eller andre filer.

</frozen-after-approval>

## Code Map

- `README.md` -- har allerede start med og uten Docker (Compose 2.24, uv 0.12, Node 26), demobanneret, `.env`, testkommandoene og `e2e:timeout`. Utvides, ikke skrives om. Python 3.14 nevnes eksplisitt (uv henter den).
- `frontend/lib/messages.ts:9,73,96,97` -- `DEMO_BANNER_TEXT`, `USE_EXAMPLE`, `DEMO_REQUIRES_KEY`, `ANALYSIS_FAILED`.
- `.env.example` -- `ANTHROPIC_API_KEY` (tom gir demomodus) og `ANTHROPIC_MODEL` (tom gir `claude-opus-5-5`).
- `backend/app/config.py` -- pydantic-settings: miljøvariabler går foran `.env`. Det er grunnen til feilsøkingspunktet.
- `docker-compose.yml` -- `env_file` med `required: false`, og ingen `environment:` for nøkkelen i backend.
- `backend/scripts/run_testset.py:1-14,47,50,59,617` -- bruken fra `backend/`: `uv run python scripts/run_testset.py [--effort E] [--max-tokens N] [--max-usd X]`. Nøkkelen kan ligge i `.env` eller i miljøet (`:59`), modellen er fast (`:47`) og taket er 1 USD som standard (`:50,617`). Rapporten skrives til `.docs/testset-results/`.
- `.docs/testset-results/` -- tre rapporter fra 2026-11-30 og `valg-av-effort-og-max-tokens.md`. `lokal/` er ignorert og lenkes ikke.
- `.docs/tilgjengelighetsrevisjon-2026-12-01.md`, `.docs/brukertest-sm-5.md` -- lenkes.
- `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md:244`, `.docs/planning-artifacts/epics.md:947`, `.docs/implementation-artifacts/epic-3-context.md:41` -- stedene som sier 2.20.
- `README.md:43-52` -- den eksisterende «Demomodus og ekte analyse», med kodeblokken på `:47-50`.

## Tasks & Acceptance

**Execution:**
- [x] `README.md` -- utvid den eksisterende «Demomodus og ekte analyse» med «Bruk eksempel» → «Analyser» før `.env`-delen, og legg `# Valgfritt: ANTHROPIC_MODEL=…` (tom gir `claude-opus-5-5`) i kodeblokken. Legg til nye deler etter den: «Feilsøking», «Testsettet» og «Dokumentasjon av kvalitetssikringen» med lenkene.
- [x] `ARCHITECTURE-SPINE.md:244`, `epics.md:947`, `epic-3-context.md:41` -- 2.20 blir 2.24.

**Acceptance Criteria:**
- Given startdelen i README, when den leses, then den viser `docker compose up` og start uten Docker (`uv sync --frozen` og `uv run fastapi dev`, `npm ci` og `npm run dev`), Python 3.14, Node 26, Compose 2.24 og `http://127.0.0.1:3000`.
- Given delen om demomodus, when den leses, then den nevner «Demomodus – ingen API-nøkkel funnet» og «Bruk eksempel» → «Analyser», og viser `.env` fra `.env.example` med `ANTHROPIC_API_KEY`, valgfri `ANTHROPIC_MODEL` og omstart.
- Given «Feilsøking», when den leses, then den viser `Remove-Item Env:ANTHROPIC_API_KEY` og `unset ANTHROPIC_API_KEY`, sier at Docker ikke påvirkes, og nevner «Klarte ikke å analysere, prøv igjen».
- Given «Testsettet», when den leses, then den viser kommandoen fra `backend/`, nøkkel i `.env` eller miljøet, fast modell, taket 1 USD og `--max-usd`, og rapportmappen.
- Given README, when apptekstene sammenlignes med `messages.ts`, then de er ordrett like.
- Given de relative lenkene i README, when de følges, then hver fil finnes.
- Given README og `docker-compose.yml`, when Compose-kravet sammenlignes, then de sier 2.24, og det gjør også arkitekturtabellen, `epics.md` og `epic-3-context.md`.

## Spec Change Log

## Review Triage Log


## Verification

**Commands:**
- `npx prettier --check --end-of-line auto ../README.md` i `frontend/` -- forventet: ingen avvik (prettierrc gjelder ikke rot-README, så standardoppsettet brukes. `--end-of-line auto` fordi arbeidskopien har CRLF).

**Manual checks (if no CLI):**
- Hver relativ lenke i README peker til en fil som finnes.
- Hver sitert apptekst finnes ordrett i `frontend/lib/messages.ts`.

| # | Finding | Verdict | Route | Evidence |
|---|---------|---------|-------|----------|
| 1 | The recompiled `epic-3-context.md` weakens or drops constraints: no analyses over 2 kr/60 s for the chosen setup, the should-words in the type rule, zoom with no overlap or horizontal scrolling, prices and rate | medium | patch | HEAD version lines 26, 28, 38, 47 against the new file; `epics.md:854` still requires zero over 2 kr/60 s |
| 2 | `epic-3-context.md:39` says README contains analyses with the standard setup | low | patch | README has no analyses |
| 3 | "Start appen på nytt" does not say that Docker must run `docker compose up` again (`restart` does not reread `.env`) | low | patch | `docker-compose.yml` `env_file` |
| 4 | An empty global `ANTHROPIC_API_KEY` also overrides `.env` | low | patch | `config.py` has no `env_ignore_empty`, and pydantic-settings defaults to False |
| 5 | «Klarte ikke å analysere» comes from any API error, not only an invalid key | low | patch | `anthropic_adapter.py:89-95` |
| 6 | Feilsøking lacks busy ports and Compose older than 2.24 | low | patch | ports are mentioned only under the tests; `required: false` needs 2.24 |
| 7 | Demo with empty or overlong own text gives another message than `DEMO_REQUIRES_KEY` | low | patch | the pipeline checks input before demo |
| 8 | The test-set section gives no expected cost | low | patch | reports: average 0,35 kr × 15 analyses |
| 9 | The model comment in the code block does not match `.env.example` | false | reject | the comment is accurate: `ANTHROPIC_MODEL` is optional, and empty gives the default |
| 10 | The documentation section lacks result summaries and does not say that SM-5 is not yet done | low | reject | decision: the protocol states its own status; the links meet the AC |
| 11 | The deferred final-check entry is underspecified | low | reject | it records Yvonne's decisions; detailed in its own spec |
| 12 | `sprint-status` (`in-progress`) and spec (`in-review`) disagree | false | reject | step 5 syncs to `review` |
| 13 | The spec file is untracked | false | reject | it is committed together with the change |
