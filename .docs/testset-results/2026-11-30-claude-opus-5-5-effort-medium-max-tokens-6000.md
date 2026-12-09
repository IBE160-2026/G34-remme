# Testsettet 2026-11-30, claude-opus-5-5

Story 3.2: hele testsettet i `backend/testset/` kjørt mot ekte Claude med `backend/scripts/run_testset.py` (`analyze(demo=False)` med `AnthropicExtractor`). Rapporten viser bare fasit-ID, status, tall og utfall (AD-7).

| Modell | Effort | `max_tokens` | Dato | Commit |
|--------|--------|--------------|------|--------|
| claude-opus-5-5 | medium | 6000 | 2026-11-30 | `ac3c69a8d449c1d8db2b6b2d4c322d41cbee22ef` (med ucommittede endringer) |

## Oppsummering

| Mål | Resultat | Mål | Vurdering |
|---|---|---|---|
| SM-1 sitater ordrett | 100,0 % | 100 % | ✅ bestått |
| SM-2 må-krav funnet | 5 av 5 annonser | ≥ 4, maks 1 bommet i én | ✅ bestått |
| SM-3 riktig status | 83,0 % (117 av 141) | ≥ 70 % | ✅ bestått |
| SM-3 må-krav som mangler, men er truffet | 0 | 0 | ✅ bestått (foreløpig: 1 ukoblede må-krav er truffet, se manuell avgjørelse) |
| SM-C1 avvik i antall truffet | -5,4 % (53 mot 56) | ≤ 20 % | ✅ bestått |

## SM-1: sitatkontrollen

- Sitater fra modellen (truffet og delvis før kontrollen): 113
- Nedgraderte krav (`counts.downgraded`, summert): 0
- Andel sitater som fantes ordrett i CV-en: 100,0 % — ✅ bestått

## SM-2: kravuttrekk (må-krav)

Et må-krav regnes som funnet for annonsen bare når det er koblet i alle kjøringene for annonsen. Tallet i parentes er antall kjøringer der det ble koblet.

| Annonse | Funnet | Mangler |
|---|---|---|
| A1 | ingen må-krav i fasiten | – |
| A2 | A2-05 (3/3), A2-06 (3/3) | – |
| A3 | A3-01 (3/3), A3-02 (3/3), A3-03 (3/3), A3-05 (3/3), A3-06 (3/3), A3-07 (3/3) | – |
| A4 | A4-07 (3/3) | – |
| A5 | A5-01 (3/3), A5-02 (3/3) | – |

Mål: alle må-krav funnet i minst 4 av 5 annonser, og maks 1 må-krav bommet i én annonse — ✅ bestått. En annonse uten må-krav i fasiten teller som en annonse der alle er funnet.

## SM-3 og SM-C1: status og antall truffet

- Riktig status: 117 av 141 = 83,0 % (mål ≥ 70 %) — ✅ bestått
- Må-krav som mangler i fasiten, men ble truffet: 0 (mål 0) — ✅ bestått (foreløpig: 1 ukoblede må-krav er truffet, se manuell avgjørelse)
- Truffet (koblede fasitkrav, summert over CV-ene): 53 mot fasitens 56, avvik -5,4 % (mål ≤ 20 % i begge retninger) — ✅ bestått
- Truffet uten kobling til fasiten (ikke med i tallet over): 3

### Status per par

Forventet → fått. `–` betyr at kravet ikke ble koblet.

- **A1/C1:** A1-01 met→met; A1-02 partial→partial; A1-03 met→met; A1-04 met→met; A1-05 missing→missing; A1-06 met→met; A1-07 met→– ✗; A1-08 met→met; A1-09 met→met; A1-10 met→met; A1-11 met→met; A1-12 met→met
  - Uten kobling: M5 (should, met)
- **A1/C2:** A1-01 missing→missing; A1-02 missing→missing; A1-03 partial→partial; A1-04 met→met; A1-05 partial→partial; A1-06 met→partial ✗; A1-07 missing→– ✗; A1-08 missing→missing; A1-09 missing→missing; A1-10 missing→missing; A1-11 missing→missing; A1-12 partial→partial
  - Uten kobling: M8 (should, missing)
- **A1/C3:** A1-01 partial→partial; A1-02 missing→missing; A1-03 missing→partial ✗; A1-04 partial→partial; A1-05 met→met; A1-06 met→met; A1-07 missing→– ✗; A1-08 partial→partial; A1-09 partial→partial; A1-10 partial→missing ✗; A1-11 partial→partial; A1-12 partial→partial
  - Uten kobling: M6 (should, partial)
- **A2/C1:** A2-01 partial→– ✗; A2-02 partial→partial; A2-04 met→met; A2-05 met→met; A2-06 met→met; A2-07 met→met; A2-08 missing→partial ✗; A2-09 missing→missing; A2-10 partial→partial; A2-11 missing→missing; A2-12 partial→partial; A2-13 partial→missing ✗
  - Uten kobling: M5 (must, partial), M6 (should, partial)
- **A2/C2:** A2-01 partial→partial; A2-02 missing→missing; A2-04 met→met; A2-05 met→met; A2-06 met→met; A2-07 met→met; A2-08 missing→partial ✗; A2-09 missing→partial ✗; A2-10 missing→missing; A2-11 partial→partial; A2-12 missing→partial ✗; A2-13 partial→partial
  - Uten kobling: M1 (must, met)
- **A2/C3:** A2-01 met→missing ✗; A2-02 met→partial ✗; A2-04 met→met; A2-05 partial→partial; A2-06 missing→missing; A2-07 partial→partial; A2-08 missing→partial ✗; A2-09 missing→partial ✗; A2-10 missing→missing; A2-11 met→met; A2-12 missing→partial ✗; A2-13 partial→partial
  - Uten kobling: M11 (must, missing)
- **A3/C1:** A3-01 partial→partial; A3-02 partial→partial; A3-03 partial→partial; A3-04 missing→missing; A3-05 met→met; A3-06 partial→partial; A3-07 partial→partial
  - Uten kobling: M7 (must, missing), M9 (should, missing)
- **A3/C2:** A3-01 missing→missing; A3-02 partial→partial; A3-03 missing→missing; A3-04 missing→missing; A3-05 partial→partial; A3-06 partial→partial; A3-07 met→met
  - Uten kobling: M6 (must, partial), M7 (should, partial)
- **A3/C3:** A3-01 met→met; A3-02 met→met; A3-03 met→met; A3-04 met→met; A3-05 partial→partial; A3-06 met→met; A3-07 met→met
  - Uten kobling: M9 (should, partial), M10 (must, missing)
- **A4/C1:** A4-01 partial→met ✗; A4-02 met→met; A4-03 partial→missing ✗; A4-04 met→met; A4-05 met→met; A4-06 met→met; A4-07 met→met
- **A4/C2:** A4-01 partial→met ✗; A4-02 partial→partial; A4-03 met→met; A4-04 met→met; A4-05 met→met; A4-06 partial→partial; A4-07 met→met
  - Uten kobling: M2 (should, met)
- **A4/C3:** A4-01 partial→partial; A4-02 missing→missing; A4-03 missing→missing; A4-04 met→met; A4-05 partial→partial; A4-06 met→met; A4-07 met→met
- **A5/C1:** A5-01 missing→missing; A5-02 met→met; A5-03 missing→missing; A5-04 missing→missing; A5-05 missing→missing; A5-06 partial→partial; A5-07 met→met; A5-08 missing→missing; A5-09 partial→– ✗
  - Uten kobling: M5 (should, missing)
- **A5/C2:** A5-01 met→met; A5-02 met→met; A5-03 met→met; A5-04 met→met; A5-05 met→met; A5-06 partial→partial; A5-07 met→met; A5-08 met→met; A5-09 partial→– ✗
  - Uten kobling: M9 (should, missing)
- **A5/C3:** A5-01 missing→missing; A5-02 partial→partial; A5-03 missing→missing; A5-04 missing→missing; A5-05 missing→missing; A5-06 met→partial ✗; A5-07 partial→partial; A5-08 partial→partial; A5-09 partial→missing ✗
  - Uten kobling: M6 (should, missing), M7 (should, missing)

## Til manuell avgjørelse

Modellkrav som nøkkelordene ikke kunne koble entydig. Kravteksten står i den lokale hjelpefila `lokal/2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.json` (committes ikke). Skriv avgjørelsen i kolonnen til høyre. Tallene over regner dem som ukoblet.

| Par | Modellkrav | Type | Status | Kandidater | Avgjørelse |
|---|---|---|---|---|---|
| A1/C1 | M5 | should | met | A1-01, A1-07 | A1-07. Kravet samler grad og fordypning; graden (A1-01) er allerede koblet til et annet modellkrav i paret, så dette er fordypningen. |
| A1/C2 | M8 | should | missing | A1-01, A1-07 | A1-07. Kravet samler grad og fordypning; graden (A1-01) er allerede koblet til et annet modellkrav i paret, så dette er fordypningen. |
| A1/C3 | M6 | should | partial | A1-01, A1-07 | A1-07. Kravet samler grad og fordypning; graden (A1-01) er allerede koblet til et annet modellkrav i paret, så dette er fordypningen. |
| A2/C1 | M5 | must | partial | ingen treff | Ikke i fasiten: kravet ble tatt ut som A2-03 i story 3.1. |
| A2/C1 | M6 | should | partial | A2-01, A2-02 | A2-01. Gradskravet; interessene (A2-02) er koblet til et annet modellkrav i paret. |
| A2/C2 | M1 | must | met | ingen treff | Ikke i fasiten: kravet ble tatt ut som A2-03 i story 3.1. |
| A2/C3 | M11 | must | missing | ingen treff | Ikke i fasiten: kravet ble tatt ut som A2-03 i story 3.1. |
| A3/C1 | M7 | must | missing | ingen treff | Ikke i fasiten: selskapets verdier står ikke under «Basic Qualifications and Requirements» (se merknaden for A3). |
| A3/C1 | M9 | should | missing | ingen treff | Ikke i fasiten: arbeidssted, ikke kvalifikasjon (som «Arbeidssted: Molde» i A1). |
| A3/C2 | M6 | must | partial | ingen treff | Ikke i fasiten: selskapets verdier står ikke under «Basic Qualifications and Requirements» (se merknaden for A3). |
| A3/C2 | M7 | should | partial | ingen treff | Ikke i fasiten: arbeidssted, ikke kvalifikasjon (som «Arbeidssted: Molde» i A1). |
| A3/C3 | M9 | should | partial | ingen treff | Ikke i fasiten: arbeidssted, ikke kvalifikasjon (som «Arbeidssted: Molde» i A1). |
| A3/C3 | M10 | must | missing | ingen treff | Ikke i fasiten: selskapets verdier står ikke under «Basic Qualifications and Requirements» (se merknaden for A3). |
| A4/C2 | M2 | should | met | ingen treff | Ikke i fasiten: annonsens innledende spørsmål om arbeidshverdagen, ikke et krav. |
| A5/C1 | M5 | should | missing | ingen treff | Ikke i fasiten: et vedlegg til søknaden, ikke en kvalifikasjon. |
| A5/C2 | M9 | should | missing | ingen treff | Ikke i fasiten: et vedlegg til søknaden, ikke en kvalifikasjon. |
| A5/C3 | M6 | should | missing | ingen treff | Ikke i fasiten: et vedlegg til søknaden, ikke en kvalifikasjon. |
| A5/C3 | M7 | should | missing | ingen treff | Ikke i fasiten: arbeidstid (turnus), ikke en kvalifikasjon. |

## Kostnad og tid

Priser (USD per million tokens inn/ut): claude-opus-5-5 $4,00 / $20,00; claude-opus-5 $5,00 / $25,00; claude-opus-4-8 $5,00 / $25,00. Kurs: 1 USD = 9,61 kr. ⚠ markerer en analyse over 2 kr eller 60 s.

| Par | Utfall | Sekunder | Tokens inn / ut | USD | kr | |
|---|---|---|---|---|---|---|
| A1/C1 | result | 18,7 | 4431 / 2338 | 0,064484 | 0,6197 |  |
| A1/C2 | result | 19,6 | 4214 / 2329 | 0,063436 | 0,6096 |  |
| A1/C3 | result | 18,4 | 4075 / 2265 | 0,061600 | 0,5920 |  |
| A2/C1 | result | 26,2 | 5018 / 3073 | 0,081532 | 0,7835 |  |
| A2/C2 | result | 22,3 | 4801 / 2487 | 0,068944 | 0,6626 |  |
| A2/C3 | result | 24,0 | 4662 / 2709 | 0,072828 | 0,6999 |  |
| A3/C1 | result | 21,4 | 3723 / 2266 | 0,060212 | 0,5786 |  |
| A3/C2 | result | 20,4 | 3506 / 2268 | 0,059384 | 0,5707 |  |
| A3/C3 | result | 13,6 | 3367 / 1624 | 0,045948 | 0,4416 |  |
| A4/C1 | result | 10,9 | 3978 / 1220 | 0,040312 | 0,3874 |  |
| A4/C2 | result | 11,3 | 3761 / 1218 | 0,039404 | 0,3787 |  |
| A4/C3 | result | 10,3 | 3622 / 1046 | 0,035408 | 0,3403 |  |
| A5/C1 | result | 13,9 | 5018 / 1544 | 0,050952 | 0,4896 |  |
| A5/C2 | result | 15,8 | 4801 / 1756 | 0,054324 | 0,5221 |  |
| A5/C3 | result | 17,4 | 4662 / 1906 | 0,056768 | 0,5455 |  |

- Kostnad: høyest 0,7835 kr, gjennomsnitt 0,5481 kr, totalt 0,855536 USD (8,22 kr)
- Varighet: høyest 26,2 s, gjennomsnitt 17,6 s
- Analyser over 2 kr eller 60 s: 0

## Manuelle avgjørelser

Kjørt i story 3.3. Innledningen nevner story 3.2 fordi teksten kommer fra skriptet. De ucommittede endringene da rapporten ble skrevet, var bare dokumenter: spec-en for 3.3 og `sprint-status.yaml`. Koden var den samme som i commiten.

Forslag fra Claude, som Yvonne bekrefter: A2/C2 M1 (must, met) er ikke i fasiten. Det er kravet som ble tatt ut som A2-03 i story 3.1. Se [valg-av-effort-og-max-tokens.md](valg-av-effort-og-max-tokens.md).

**Uavklarte koblinger, avgjort 2026-12-09 (retro epic 3, tiltak A-1).** Avgjort av Claude på Yvonnes oppdrag, ut fra kravteksten i den lokale fila og merknadene i `fasit.json`. Hver avgjørelse står i kolonnen «Avgjørelse» i «Til manuell avgjørelse» over. Kort: tre modellkrav i A1 kobles til A1-07, og A2/C1 M6 til A2-01. Resten er ikke i fasiten: reisevei (tatt ut som A2-03), arbeidssted, selskapets verdier (A3), vedlegg til søknaden og turnus (A5), og den innledende setningen om arbeidshverdagen i A4. Ingen av dem er et må-krav som mangler i fasiten, men er truffet.

Med avgjørelsene, regnet på nytt med `compute_metrics` fra de samme svarene (ingen nye kall):

| Mål | Før (automatisk kobling) | Etter avgjørelsene | Vurdering |
|---|---|---|---|
| SM-3 riktig status | 83,0 % (117 av 141) | 85,1 % (120 av 141) | ✅ bestått |
| SM-3 må-krav som mangler, men er truffet | 0 | 0 | ✅ bestått |
| SM-C1 avvik i antall truffet | −5,4 % (53 mot 56) | −3,6 % (54 mot 56) | ✅ bestått |

SM-2 er uendret (5 av 5). Tallene i tabellene over viser fortsatt den automatiske koblingen.
