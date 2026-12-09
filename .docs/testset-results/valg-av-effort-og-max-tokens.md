# Valg av effort og `max_tokens` for claude-opus-5-5

Story 3.3, 2026-11-30. Testsettet (5 annonser × 3 CV-er = 15 analyser) er kjørt med `backend/scripts/run_testset.py` mot `claude-opus-5-5` med to oppsett. Ingen andre modeller er kjørt eller sammenlignet. Dokumentet viser bare fasit-ID, `M<n>`, status og tall (AD-7).

## Rapportene

- `low` / 7000: [2026-11-30-claude-opus-5-5-2.md](2026-11-30-claude-opus-5-5-2.md). Tallene er hentet fra delen «Ny kobling etter norske nøkkelord for A3» i den rapporten. Svarene er de samme, men koblingen bruker de norske A3-nøkkelordene, slik den nye kjøringen gjør.
- `medium` / 6000 (startoppsettet): [2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.md](2026-11-30-claude-opus-5-5-effort-medium-max-tokens-6000.md).
- Verste tilfelle (15 000 tegn per felt) fra story 2.4: [2026-11-30-claude-opus-5-5.md](2026-11-30-claude-opus-5-5.md).

**Testsettets versjon:** begge rapportene ble kjørt på annonsene slik de var i commit `e6cf11a` (story 3.1). Etterpå er to annonser endret i `9eff732` (2026-12-09): `#LI-WRO` er fjernet fra A3, og den sørsamiske delen fra A5. Senere samme dag er navn, e-post og telefonnummer til kontaktpersonene i A1 (Glamox) og A4 (Thansen) erstattet med plassholdere. Kravene og fasiten er uendret, men en ny kjøring bruker litt annen annonsetekst enn rapportene.

## Sammenligning

| Oppsett | SM-1 | SM-2 | SM-3 riktig status | SM-3 må-krav som mangler, men er truffet | SM-C1 | `analysis_failed` | kr snitt / høyest | s snitt / høyest |
|---|---|---|---|---|---|---|---|---|
| `low` / 7000 | 100 % ✅ | 5 av 5 ✅ | 78,7 % ✅ | 0 ✅ | −16,1 % ✅ | 0 | 0,35 / 0,43 | 8,5 / 11,4 |
| `medium` / 6000 | 100 % ✅ | 5 av 5 ✅ | 83,0 % ✅ | 0 ✅ | −5,4 % ✅ | 0 | 0,55 / 0,78 | 17,6 / 26,2 |

Med de manuelle avgjørelsene for uavklarte koblinger (2026-12-09, se rapportene) blir SM-3 80,1 % for `low` og 85,1 % for `medium`, og SM-C1 −14,3 % og −3,6 %. Alle mål er fortsatt bestått, og valget nedenfor endres ikke.

Ingen analyse i noen av rapportene kostet over 2 kr eller tok over 60 s. Hele testsettet kostet 0,54 USD med `low`/7000 og 0,86 USD med `medium`/6000.

### Verste tilfelle (story 2.4)

| Oppsett | Utfall | kr | s |
|---|---|---|---|
| `low` / 7000 | `result` | 1,27 | 26,0 |
| `medium` / 6000 | `analysis_failed` (`max_tokens`) | 1,73 | 44,4 |

## Manuelle avgjørelser (bekreftet)

Forslag fra Claude, bekreftet av Yvonne 2026-12-01. Det gjelder ukoblede må-krav med status `met`, som gjorde «0 må-krav som mangler, men er truffet» foreløpig i begge rapportene.

| Rapport | Par | Modellkrav | Avgjørelse |
|---|---|---|---|
| `low` / 7000 | A2/C2 | M2 (must, met) | Ikke i fasiten. Det er kravet som ble tatt ut som A2-03 i story 3.1, så det kan ikke bryte regelen. |
| `medium` / 6000 | A2/C2 | M1 (must, met) | Samme krav som over: ikke i fasiten (A2-03 er tatt ut). |

Identiteten er sjekket mot kravteksten i de lokale filene (`lokal/<rapportnavn>.json`). De committes ikke, så sjekken kan bare gjentas på en maskin som har dem. Regelen gjelder bare `met`. Ukoblede må-krav med `partial` eller `missing` påvirker ikke tallet. Med disse avgjørelsene er tallet 0 i begge rapportene, og det er ikke lenger foreløpig.

## Valg: `low` / 7000 (uendret)

Begge oppsettene består SM-1, SM-2, SM-3 og SM-C1 på testsettet. Ingen analyse var over 2 kr eller 60 s, og ingen feilet. Etter valgregelen velges da det billigste oppsettet, og det er `low`/7000. Det koster i snitt 0,35 kr mot 0,55 kr per analyse og bruker halve tiden (snitt 8,5 s mot 17,6 s). `medium`/6000 gir bedre status (83,0 % mot 78,7 %) og treffer antall truffet bedre (−5,4 % mot −16,1 %). Forskjellen bygger på én kjøring per oppsett, så den kan delvis være tilfeldig. `low` består med margin på SM-3 (78,7 % mot 70 %), men marginen på SM-C1 er smal (−16,1 % mot grensen på ±20 %). Det viktigste argumentet er verste tilfelle: med `medium`/6000 brukte tenkingen så mye av `max_tokens` at svaret ble kuttet og analysen feilet. Mer `max_tokens` er ikke en løsning. Verste tilfelle har ca. 15 000 tokens inn, og 15 000 × $4 + 7 400 × $20 per million ≈ $0,21 ≈ 2 kr, så over ca. 7 400 output-tokens kan analysen koste mer enn 2 kr. `low`/7000 ga et fullt svar til 1,27 kr på 26 s.

`MAX_TOKENS = 7000` og `EFFORT = "low"` i `backend/app/llm/anthropic_adapter.py` er derfor uendret. Testene er uendret.

## Åpne punkter

- **Fallback (åpen risiko, ført i `issues.md`):** med `fallbacks="default"` kan ikke `max_tokens` begrenses for fallback-modellen ($5/$25). Et fullt fallback-svar etter et avslått forsøk kan derfor i teorien koste over 2 kr. Det skjedde ikke i noen kjøring.
- **Grensetilfellene fra story 2.2 er ikke målt (AD-7):** et års-krav satt til `met` bare på et datospenn, og et betinget hint («hvis du har brukt …»). Testsettet lagrer ikke sitater eller hint, så rapportene kan ikke vise dem. De skal sjekkes i brukertesten i story 3.5 og er ført i `issues.md`.
- **Uavklarte koblinger (avgjort 2026-12-09):** nøkkelordene lot 11 modellkrav (`low`, etter ny kobling) og 18 (`medium`) stå uavklart. Alle er nå avgjort i rapportene: modellkravene med grad og fordypning i A1 kobles til A1-07, og A2/C1 M6 (`medium`) til A2-01. Resten er ikke i fasiten. Tallene i tabellen over viser den automatiske koblingen; tallene med avgjørelsene står under tabellen.
