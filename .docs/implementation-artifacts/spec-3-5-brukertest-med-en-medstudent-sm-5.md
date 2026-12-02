---
title: 'Story 3.5: Brukertest med en medstudent (SM-5)'
type: 'chore'
created: '2026-12-01'
status: 'in-review'
baseline_commit: '1e4b76c49fde1da1cf5308f751b449fe7a7c0bd0'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** SM-5 (NFR13, FR-6, FR-9) er ikke dokumentert. Det finnes ingen protokoll for brukertesten, og ingen plass å føre resultatet.

**Approach:** Skriv protokollen i `.docs/` med fiktiv CV og annonse fra testsettet, oppgaveteksten som leses høyt, forberedelsen og hva observatøren noterer. Lag også et tomt skjema for resultatet. Yvonne forbereder og gjennomfører testen og fyller ut skjemaet. Storyen står `in-review` til det er gjort, slik som i 3.4.

## Boundaries & Constraints

**Always:**
- **Avgjørelse (Yvonne, 2026-12-01):** paret er A5/C2 (St. Olavs sykepleier-trainee og sykepleier-CV), og A2/C1 er reservepar. Begge hadde alle tre statusene og både må- og bør-krav i begge kjøringene.
- **Avgjørelse (Yvonne, 2026-12-01):** medstudenten får resultatsiden og en utskrift av CV-en, men ikke annonsen. En konkret endring er et bestemt krav pluss hva som skal legges til eller skrives om i CV-en. Den kan pekes ut på utskriften eller i et hint på siden.
- Protokollen inneholder:
  - CV og annonse (ID og fil)
  - forberedelsen: oppsettet fra 3.3 (`claude-opus-5-5`, `low`/7000), at medstudenten bare ser resultatsiden, og at sjekken av statusene og typene i resultatet gjøres før testen
  - oppgaveteksten ordrett
  - at gruppen ikke hjelper, med et fast svar på spørsmål underveis
  - tidsgrensen på 5 minutter: når tiden starter og stopper, og hva som regnes som en konkret endring
  - spørsmålene om må- og bør-krav etter testen
  - hva observatøren noterer
  - når SM-5 er bestått
- CV-en er fiktiv (`backend/testset/cv-*.txt`), og annonsen er offentlig og fra testsettet (NFR8).
- Ingen personopplysninger om medstudenten. Medstudenten føres bare som «medstudent», med studieprogram. Det er ingen lyd- eller skjermopptak.
- Skjemaet sammenlignes med det faktiske resultatet i appen, ikke med fasiten.
- Grensetilfellene fra 2.2 (`issues.md` linje 65–66) får hvert sitt felt i observatørskjemaet: et års-krav som er `met` bare på et datospenn, og et hint som foreslår erfaring CV-en ikke har (betinget eller ikke). Feltet kan fylles ut med «ikke til stede».
- Protokollen sier ikke at testen er gjennomført før Yvonne har gjort den.

**Never:**
- Ingen endring i kode, prompt, testsett, fasit eller innstillinger. Testsettet kjøres ikke på nytt.
- Jeg gjør ingen ekte Claude-kall. Forhåndsanalysen gjør Yvonne i appen (ca. 0,03 USD).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Forhåndsanalysen dekker vilkårene | minst ett krav av hver status, minst ett må-krav og ett bør-krav | testen kan gjennomføres. Antallet per type og status føres i skjemaet | — |
| Vilkårene dekkes ikke (modellen varierer) | for eksempel ingen `partial` | analysen kjøres én gang til. Dekkes vilkårene fortsatt ikke, brukes reserveparet | det føres i skjemaet |
| Analysen feiler | melding i stedet for resultat | den kjøres på nytt. Testen bruker aldri demodata | det føres i skjemaet |
| Medstudenten spør | under de 5 minuttene | observatøren gir det faste svaret, og klokka går | spørsmålet noteres |
| Ingen endring innen 5 minutter | — | SM-5 er ikke bestått. Spørsmålene om kravene stilles likevel | det føres i `issues.md` |

</frozen-after-approval>

## Code Map

- `.docs/implementation-artifacts/epic-3-context.md` -- SM-5 og at 3.5 bruker standardoppsettet fra 3.3.
- `.docs/testset-results/valg-av-effort-og-max-tokens.md` -- valgt oppsett `low`/7000. Protokollen lenker hit.
- `backend/testset/fasit.json` -- kilde, URL og hentedato for annonsen, og beskrivelsen av CV-en (bare ID og fil i protokollen, ingen CV-tekst).
- `.docs/testset-results/lokal/*.json` (ignorert) -- type og status per par, som er grunnlaget for valget av par. Bare tall går inn i protokollen.
- `README.md:27-52` -- oppstart og `.env` for ekte analyse. Protokollen viser hit i stedet for å gjenta.
- `.docs/tilgjengelighetsrevisjon-2026-12-01.md` -- mønster for et dokument med en manuell sjekkliste og tomme felt.
- `.logs/Yvonne/issues.md:65-66` -- grensetilfellene fra 2.2. De peker til protokollen, men lukkes ikke før testen er gjort.
- `.docs/implementation-artifacts/sprint-status.yaml` -- `3-5-…` blir `in-progress` og så `review`, og `done` etter testen.

## Tasks & Acceptance

**Execution:**
- [x] `.docs/brukertest-sm-5.md` (ny) -- skriv protokollen etter Always og matrisen, med:
  - en forberedelse steg for steg
  - oppgaveteksten
  - det faste svaret
  - spørsmålene etter testen
  - skjemaet: dato, maskin og nettleser, kjøringer, antall per type og status, tid til første endring, endringen med ord, svarene om må- og bør-krav mot resultatet, spørsmål underveis, de to grensetilfellene og om SM-5 er bestått
  - en AC-tabell som kobler hvert AC til en del av protokollen eller et felt i skjemaet
- [x] `.logs/Yvonne/issues.md` -- nytt punkt: gjennomfør brukertesten og fyll ut skjemaet. Linje 65–66 får en henvisning til skjemafeltene.

**Acceptance Criteria:**
- Given protokollen, when den leses, then den dekker hvert punkt i Always uten tomme plassholdere utenfor skjemaet.
- Given protokollen, when den søkes etter tekst fra CV-filene, then den har ingen CV-tekst, sitater eller hint.
- Given skjemaet, when Yvonne fyller det ut, then hvert AC i story 3.5 i `epics.md` har et felt.

## Verification

**Manual checks (if no CLI):**
- Søk etter ord på 8 tegn eller mer fra den valgte CV-en og etter egennavn i `.docs/brukertest-sm-5.md` (samme sjekk som i 3.3). Det skal gi 0 treff, utenom vanlige ord.
- Yvonne: forberedelsen og testen etter protokollen.

## Review Triage Log

| # | Finding | Verdict | Route | Evidence |
|---|---------|---------|-------|----------|
| 1 | Last AC in `epics.md` story 3.5 (observations on what was unclear; each change-requiring observation logged as an issue) has no form field or AC-table row | medium | patch | `epics.md:932-935`; the protocol logs an issue only on a 5-minute failure |
| 2 | Pass rule adds a second condition (requirement answers, with a one-error leniency) that is not in the epic | medium | patch | `epics.md:926`: SM-5 passes on ≥1 concrete change within 5 min; FR-9 is "observatøren noterer" |
| 3 | Path `.logs/Yvonne/issues.md` in the protocol; the real folder is `.logs/yvonne/` | low | patch | `git ls-files .logs` shows lowercase |
| 4 | The clock starts after the task text, but the page is already visible while it is read; the AC measures from seeing the page | low | patch | Rammer and the start rule together |
| 5 | No rule when the student names a change that is not concrete | low | patch | the stop rule only covers concrete changes |
| 6 | 5:00 boundary not stated (inclusive or not) | low | patch | the timing section |
| 7 | Served model unchecked; `FALLBACKS = "default"` can serve another model while field 6 shows the configured one | low | patch | `anthropic_adapter.py:41`; `routes.py:45-50` logs the served `model` per analysis |
| 8 | No endpoint if the reserve pair also fails, and no cap on paid reruns after errors | low | patch | matrix rows end at the reserve pair; epic 3 budget cap |
| 9 | Result lost (reload) before the test: no rerun instruction | low | patch | step 9 only warns |
| 10 | No briefing or consent before the task text | low | patch | Rammer |
| 11 | Task text says the job is "shown on the screen", but only the result page is shown | low | patch | task text |
| 12 | The new issue says to close the 2.2 edge-case items even if they were "not present" | low | patch | `issues.md` new item |
| 13 | Selection counts come from the ignored `lokal/` folder and cannot be checked | false | reject | the spec's Code Map makes this choice: only numbers, from the ignored files |
| 14 | `in-review` (spec) vs `review` (sprint-status) inconsistent | false | reject | two separate vocabularies by design (spec template vs sprint-status) |
| 15 | Merged issue item marked `[x]` looks done | false | reject | the closing text says "slått sammen med punktet under" |
| 16 | AC rows for the task text and NFR8 map to sections, not form fields | low | reject | AC 1 in the epic is about protocol content, not the form; cosmetic |
