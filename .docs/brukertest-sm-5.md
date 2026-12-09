# Brukertest med en medstudent (SM-5)

Story 3.5. Protokollen beskriver brukertesten som dokumenterer SM-5 (NFR13, FR-6, FR-9): en medstudent peker ut fra resultatsiden alene, uten hjelp, på minst 1 konkret endring i CV-en innen 5 minutter, og ser hvilke må- og bør-krav som er truffet eller mangler.

**Status:** testen er gjennomført 09.12.2026 med paret A5/C2, og SM-5 er bestått (se skjemaet nederst). Story 3.5 er `done`.

## CV og annonse

| | Par | CV | Annonse |
|---|---|---|---|
| Valgt | A5/C2 | C2, `backend/testset/cv-2-sykepleier.txt` (fiktiv) | A5, `backend/testset/annonse-5-st-olavs-hospital.txt` (offentlig, St. Olavs hospital, Sykepleier (traineesykepleier), Webcruiter, hentet 2026-11-30) |
| Reserve | A2/C1 | C1, `backend/testset/cv-1-maskiningenior.txt` (fiktiv) | A2, `backend/testset/annonse-2-romerike-trainee.txt` (offentlig, Romerike Trainee, Webcruiter, hentet 2026-11-30) |

- CV-ene er fiktive, med bare oppdiktede personopplysninger. Annonsene er offentlige og fra testsettet (NFR8). Kilde-URL står i `backend/testset/fasit.json`.
- **Avgjørelse (Yvonne, 2026-12-01):** paret er A5/C2, og A2/C1 er reservepar. Begge hadde alle tre statusene og både må- og bør-krav i begge kjøringene av testsettet:

| Par | Oppsett | Krav i alt | må, truffet | må, delvis | bør, truffet | bør, delvis | bør, mangler |
|---|---|---|---|---|---|---|---|
| A5/C2 | `low` / 7000 | 9 | 2 | 0 | 3 | 3 | 1 |
| A5/C2 | `medium` / 6000 | 9 | 2 | 0 | 5 | 1 | 1 |
| A2/C1 | `low` / 7000 | 12 | 2 | 1 | 2 | 6 | 1 |
| A2/C1 | `medium` / 6000 | 13 | 2 | 1 | 2 | 5 | 3 |

Tallene er telt fra de lokale filene i `.docs/testset-results/lokal/` (ikke committet). Ingen av parene hadde må-krav som mangler. Modellen varierer mellom kjøringer, så forhåndsanalysen sjekkes på nytt (steg 6 under).

- **Avgjørelse (Yvonne, 2026-12-01):** medstudenten får resultatsiden og en utskrift av CV-en, men ikke annonsen. Kravene fra annonsen ser medstudenten på resultatsiden.

## Forberedelse (Yvonne, før testen)

1. Skriv ut CV-filen for paret (`cv-2-sykepleier.txt`, eller `cv-1-maskiningenior.txt` hvis reserveparet brukes). Ikke skriv ut annonsen.
2. Sett opp ekte analyse etter `README.md`, delene «Uten Docker» og «Demomodus og ekte analyse» (`.env` med nøkkel, backend og frontend i hver sin terminal). Appen skal ikke vise demobanneret.
3. Kontroller at oppsettet er standardoppsettet fra story 3.3: `claude-opus-5-5`, effort `low` og `max_tokens` 7000. Modellen er `ANTHROPIC_MODEL` i `.env` (tom eller `claude-opus-5-5`), og effort og `max_tokens` står fast i `backend/app/llm/anthropic_adapter.py`, så ingenting skal endres. Se [valg-av-effort-og-max-tokens.md](testset-results/valg-av-effort-og-max-tokens.md).
4. Lim inn annonsen og CV-en fra testsettfilene i appen og trykk «Analyser». Én analyse koster ca. 0,03 USD.
5. Hvis analysen gir en melding i stedet for resultat (for eksempel «analysen feilet»), kjør den på nytt. Testen bruker aldri demodata. Før hver kjøring i skjemaet. Sjekk også at backendens JSON-logglinje med `"event": "analysis"` for kjøringen har `"model": "claude-opus-5-5"`. Fallback-innstillingen kan la en annen modell svare, og da kjøres analysen på nytt. Før modellen i felt 6.
6. Sjekk resultatet før medstudenten kommer. Tell antall krav per type (må, bør) og status (truffet, delvis, mangler) i oversikten og trinnene, og før tallene i skjemaet. Vilkårene er:
   - minst ett krav som er truffet, ett som er delvis og ett som mangler
   - minst ett må-krav og ett bør-krav
7. Dekkes ikke vilkårene, kjør analysen én gang til. Dekkes de fortsatt ikke, bruk reserveparet A2/C1, og gjør da steg 1–8 på nytt for det paret. Det er maks 3 kjøringer per par, uansett grunn (melding, annen modell eller vilkår som ikke dekkes). Feiler også reserveparet, utsettes testen. Det føres i skjemaet (felt 5) og som et åpent punkt i `.logs/yvonne/issues.md` med henvisning til denne protokollen.
8. Se etter de to grensetilfellene fra story 2.2 og før dem i skjemaet (felt 12 og 13): et års-krav som er satt til truffet bare på et datospenn i CV-en, og et hint som foreslår erfaring CV-en ikke har (betinget, som «hvis du har brukt …», eller ikke).
9. Gå til toppen av resultatsiden (oversikten). Ikke last inn siden på nytt: resultatet ligger bare i nettleseren og forsvinner ved ny innlasting. Lukk terminalene og andre vinduer, så medstudenten bare ser resultatsiden. Går resultatet tapt før testen (for eksempel ved ny innlasting), gjør steg 4–8 på nytt og før det i felt 5.
10. Ha klar en klokke med sekunder og skjemaet. Snu skjermen bort eller dekk den til før medstudenten kommer.

## Gjennomføring

### Rammer

- Én medstudent, som føres bare som «medstudent» med studieprogram. Ingen navn eller andre personopplysninger. Ingen lyd- eller skjermopptak.
- Observatøren er Yvonne. Gruppen hjelper ikke under testen.
- Medstudenten har resultatsiden på skjermen og utskriften av CV-en. Annonsen ligger ikke fremme.
- Skjermen er snudd bort eller dekket til mens orienteringen og oppgaveteksten leses. Den vises på «Tiden starter nå».

### Orientering (før oppgaveteksten)

Observatøren forteller med egne ord:

- at testen skal vise om resultatsiden i appen er forståelig uten hjelp, og at det er appen som testes, ikke medstudenten
- at bare tid, svar og studieprogram noteres, uten navn og uten lyd- eller skjermopptak
- at medstudenten kan avbryte når som helst

### Oppgaveteksten (leses høyt ordrett)

> Du skal søke på stillingen som resultatsiden gjelder, og har fått CV-en din vurdert mot annonsen av en app. Her er CV-en din på papir. Bruk bare resultatsiden på skjermen. Finn minst én konkret endring du ville gjort i CV-en før du søker: pek på et bestemt krav på siden, og si hva du ville lagt til eller skrevet om i CV-en. Si fra med en gang du har funnet en. Jeg kan ikke hjelpe deg underveis. Du har inntil 5 minutter. Tiden starter nå.

### Fast svar på spørsmål underveis

> Jeg kan ikke hjelpe deg under testen. Bruk det du ser på siden.

Klokka går mens observatøren svarer. Spørsmålet noteres i skjemaet (felt 10).

### Tidsgrensen på 5 minutter

- **Start:** på «Tiden starter nå», når skjermen vises og medstudenten ser resultatsiden.
- **Stopp:** når medstudenten peker på den første konkrete endringen.
- **Konkret endring:** et bestemt krav pluss hva som skal legges til eller skrives om i CV-en. Medstudenten kan peke på utskriften av CV-en eller på et hint på siden. «Jeg må skrive mer om erfaring» uten krav er ikke konkret. «Kravet om X er delvis truffet, så jeg ville lagt til Y under arbeidserfaring» er konkret.
- **Endring som ikke er konkret:** klokka går videre. Observatøren gir høyst det faste svaret, og forsøket noteres (felt 9).
- **Grensen:** en konkret endring ved nøyaktig 5:00 teller (5:00 er innenfor).
- Går det 5 minutter uten konkret endring, stoppes testen. SM-5 er ikke bestått, men spørsmålene om kravene stilles likevel, og det føres et åpent punkt i `.logs/yvonne/issues.md`.

### Spørsmålene etter testen

Medstudenten har fortsatt resultatsiden fremme. Observatøren spør:

1. Hvilke må-krav er truffet?
2. Hvilke må-krav mangler eller er bare delvis truffet?
3. Hvilke bør-krav er truffet?
4. Hvilke bør-krav mangler eller er bare delvis truffet?
5. Hvordan så du forskjell på må-krav og bør-krav, og på truffet, delvis og mangler?

Svarene sammenlignes med det faktiske resultatet i appen (tallene fra steg 6), ikke med fasiten. Finnes det ingen må-krav som mangler, er riktig svar på spørsmål 2 «ingen».

### Hva observatøren noterer

- tiden fra start til første konkrete endring, i minutter og sekunder
- endringen med egne ord: hvilket krav (med ordene fra annonsen) og hva medstudenten ville lagt til eller skrevet om. Ikke sitater fra CV-en og ikke hinttekst
- hvor medstudenten fant endringen: hint på siden, utskriften eller begge
- spørsmål underveis, med egne ord
- svarene på spørsmålene etter testen, mot resultatet
- om medstudenten gikk bort fra resultatsiden (for eksempel «Endre CV eller annonse» eller ny innlasting)
- observasjoner om hva som var uklart: det medstudenten nølte ved, misforsto, spurte om eller svarte feil på mot resultatet (felt 15)

Hver observasjon som krever en endring i appen, føres som et åpent punkt i `.logs/yvonne/issues.md` med henvisning til denne protokollen (`.docs/brukertest-sm-5.md`) og feltnummeret.

### Når SM-5 er bestått

SM-5 er bestått når medstudenten peker på minst 1 konkret endring i CV-en innen 5 minutter (5:00 inkludert), uten hjelp (NFR13, FR-6).

Svarene om må- og bør-krav avgjør ikke om SM-5 er bestått. De noteres mot resultatet i appen (FR-9). Avvik føres som observasjoner (felt 15), og som åpne punkter hvis de krever en endring.

## Skjema (fylles ut av Yvonne)

| # | Felt | Verdi |
|---|---|---|
| 1 | Dato | 09.12.2026 |
| 2 | Maskin og nettleser (med versjon) | HP, Microsoft Edge 158.0.4370.61 (offisiell build, 64-biters) |
| 3 | Medstudent (bare studieprogram) | Samboer, siden studiet er et nettstudium |
| 4 | Par brukt (A5/C2 eller reserve A2/C1, med grunn) | A5/C2, førstevalget oppfylte testvilkårene |
| 5 | Kjøringer (antall per par, maks 3, og utfallet av hver: resultat, melding, vilkårene dekket eller ikke; tapt resultat før testen; utsatt test) | 1 kjøring. Analysen ga resultat med 72 % matchscore. Testvilkårene er oppfylt. |
| 6 | Oppsett kontrollert (`claude-opus-5-5`, `low`, 7000), og `"model"` i logglinjen `"event": "analysis"` for hver kjøring | `claude-opus-5-5`, effort `low`, max tokens 7000. Modellen er bekreftet i loggen. |
| 7 | Vilkårene dekket (minst ett truffet, delvis, mangler, minst ett må og ett bør) | 7 krav truffet, 6 delvis og 1 mangler. Både må- og bør-krav er representert. |
| 8 | Tid til første konkrete endring (mm:ss, eller «ingen innen 5:00») | 01:12 |
| 9 | Endringen med ord (krav og hva som legges til eller skrives om, uten CV-tekst eller hinttekst) og hvor den ble funnet. Forsøk som ikke var konkrete | Bør-kravet «Personlig egnethet» (delvis truffet), funnet under «Kan bli tydeligere» på resultatsiden. Testpersonen ville knytte egenskapene i profilen til konkrete eksempler fra tidligere erfaring (sykehjem og praksis). Ingen forsøk som ikke var konkrete. |
| 10 | Spørsmål underveis | Ingen spørsmål underveis |
| 11 | Gikk medstudenten bort fra resultatsiden? | Nei. Testpersonen navigerte frem og tilbake mellom trinnene på resultatsiden. |
| 12 | Grensetilfelle 1: et års-krav som er truffet bare på et datospenn (til stede / ikke til stede, og hva medstudenten gjorde med det) | Til stede. Testpersonen la merke til grensetilfellet, men gjorde ikke noe mer med det. |
| 13 | Grensetilfelle 2: et hint som foreslår erfaring CV-en ikke har, betinget eller ikke (til stede / ikke til stede, og hva medstudenten gjorde med det) | Til stede. Testpersonen la merke til grensetilfellet, men gjorde ikke noe mer med det. |
| 14 | SM-5 bestått (ja / nei, med grunn) | Ja. Testpersonen pekte ut en konkret endring i CV-en etter 01:12, uten hjelp fra observatøren og innenfor grensen på 5 minutter. |
| 15 | Observasjoner om hva som var uklart (og hvilke som er ført i `.logs/yvonne/issues.md`) | Testpersonen nølte litt med å skille må- og bør-krav, fordi merkene ikke ble lagt merke til med en gang. Oppmerksomheten var mer på teksten enn på de visuelle markeringene på resultatsiden. Ført i `.logs/yvonne/issues.md`. |

### Antall per type og status i resultatet (steg 6)

| Type | Truffet | Delvis | Mangler |
|---|---|---|---|
| Må |1 |1 |0 |
| Bør |6 |5 |1 |

### Svarene om kravene mot resultatet

| Spørsmål | Medstudentens svar | Resultatet i appen | Samsvar (ja / delvis / nei) |
|---|---|---|---|
| 1 Må, truffet |2 |1 | Delvis|
| 2 Må, mangler eller delvis |1 delvis |1 delvis |ja |
| 3 Bør, truffet | 6 truffet|6 truffet |ja |
| 4 Bør, mangler eller delvis | 6 bør krav|1 mangler og 5 delvis |delvis |
| 5 Hvordan skilt | Så forskjellen på oversiktssiden, under matchscoren og over hver gruppe (bra, kan bli tydeligere, mangler) | — | — |

## Kobling fra AC i story 3.5 til protokollen

| AC i `epics.md` (story 3.5) | Del av protokollen eller felt i skjemaet |
|---|---|
| Protokollen beskriver den fiktive CV-en og annonsen | «CV og annonse». Felt 4 |
| … oppgaven som leses høyt | «Oppgaveteksten» |
| … at gruppen ikke hjelper | «Rammer», «Orientering» og «Fast svar på spørsmål underveis». Felt 10 |
| … tidsgrensen på 5 minutter | «Tidsgrensen på 5 minutter». Felt 8 |
| … hva observatøren noterer | «Hva observatøren noterer». Felt 8–13 og 15 |
| CV-en er fiktiv, annonsen offentlig fra testsettet (NFR8) | «CV og annonse» |
| Analysen er kjørt på forhånd med standardoppsettet fra 3.3 | «Forberedelse» steg 2–5 og 7. Felt 5 og 6 |
| Medstudenten ser bare resultatsiden | «Forberedelse» steg 9–10, «Rammer». Felt 11 |
| Minst ett krav av hver status, minst ett må- og ett bør-krav | «Forberedelse» steg 6–7. Felt 7 og tabellen «Antall per type og status» |
| Tiden måles fra resultatsiden vises til en konkret endring | «Tidsgrensen på 5 minutter». Felt 8 og 9 |
| SM-5 er bestått ved minst 1 konkret endring innen 5 minutter (NFR13) | «Når SM-5 er bestått». Felt 14 |
| Resultatet føres i `.docs/` med dato, tid, endringer, svaret om må- og bør-krav, om SM-5 er bestått og observasjoner om hva som var uklart | Skjemaet: felt 1, 8, 9, tabellen «Svarene om kravene mot resultatet», felt 14 og 15 |
| Hver observasjon som krever endring, er ført som et issue med henvisning til protokollen | «Hva observatøren noterer» (regelen under lista). Felt 15 |
| Observatøren noterer om medstudenten kan si hvilke må- og bør-krav som er truffet og mangler, mot resultatet (FR-9) | «Spørsmålene etter testen». Tabellen «Svarene om kravene mot resultatet» |
| Grensetilfellene fra story 2.2 (`issues.md`) | «Forberedelse» steg 8. Felt 12 og 13 |
