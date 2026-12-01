# Tilgjengelighetsrevisjon etter WCAG 2.2 AA

Story 3.4. Revisjonen dekker inputsiden, «Analyserer …», de fire meldingene, resultatoversikten, de tre trinnene, avslutningen og «Vis alt på én side». Alt er kjørt i demomodus, uten ekte Claude-kall og uten kostnad.

| | |
|---|---|
| Dato | 2026-12-01 |
| Nettleser i testene | Chromium 159.0.8154.6 (Playwright 1.65.1) |
| axe | axe-core 4.14.1 (`@axe-core/playwright` 4.14.1), taggene `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, ingen regler slått av |
| Vindu | 1440 × 900 (standard), 1280 og 1279 px (bruddpunktet), 640 × 450 (≈ 200 % zoom av et 1280 px bredt vindu) og 320 × 256 (referansebredden i 1.4.10, ≈ 400 % zoom) |
| Manuelle sjekker | Utført av Yvonne 2026-12-01 med NVDA 2026.1 i Firefox 140. Alle sjekkene er ok. Ingen kontrastverktøy er brukt; kontrasten bygger på den utregnede fargetabellen. Se sjekklisten nederst. |

## Metode

- **Maskinelt (Playwright):** `frontend/e2e/a11y.spec.ts` (axe, live-regioner, tastaturflyten, fra story 1.9) og `frontend/e2e/wcag.spec.ts` (ny i denne storyen):
  - *Synlig fokus:* Tab gjennom hele siden fra der fokus står, med nettleserens egen rulling. Hvert fokusert element skal ha `outline-style: solid`, utregnet outline-bredde ≥ 1 px (se F-3) og outline-farge ≥ 3:1 mot bakgrunnen ringen tegnes på. Kjøres ved 1440 og 640 px på input (tom og med eksempel), oversikten med «Godt treff» før og etter «Ja», hvert trinn, avslutningen og «Vis alt på én side». «Ja» og «Nei» aktiveres med tastaturet.
  - *Fokus ikke skjult:* det fokuserte elementet er helt i vinduet, og `focused.contains(elementFromPoint(midten))`. Tekstfeltet er unntatt fra kravet om å være *helt* i vinduet, fordi nettleseren bare ruller markøren inn i bildet. Der må den synlige delen være i vinduet og ikke dekket.
  - *Reflow:* ved 640 px har dokumentet ingen vannrett rulling, alle regionene i `<main>` og alle handlinger (lenker, knapper, tekstfelt) ligger innenfor vinduet, og ingen to handlinger overlapper. axe kjøres i tillegg ved 640 px på input, oversikten og «Vis alt på én side». Ved 320 px kjøres samme reflow-sjekk på input og oversikten. Sjekkes på input (tom og med eksempel), oversikten, hvert trinn, «Vis alt på én side» og en melding.
  - *1440 px uendret:* gridene er `400px 680px` og `240px 640px 240px`, sidemargen er 120 px, innholdsfortegnelsen er sticky og demolinjen vises.
- **Utregnet:** kontrasten i fargetabellen er regnet ut fra tokenene i `frontend/app/globals.css` med formelen for relativ luminans i WCAG.
- **Manuelt:** sjekklisten nederst, utført av Yvonne 2026-12-01.

## Fargepar

Alle parene som brukes, er regnet ut fra tokenene. Alle består.

| Par | Bruk | Ratio | Krav |
|---|---|---|---|
| `ink` / `paper` | tekst, fokusring | 13,6:1 | 4,5:1 (3:1 for ring) |
| `ink-muted` / `paper` | tekst | 6,6:1 | 4,5:1 |
| `status-met` / `paper` | tekst | 5,8:1 | 4,5:1 |
| `status-partial` / `paper` | tekst | 5,8:1 | 4,5:1 |
| `status-missing` / `paper` | tekst | 6,8:1 | 4,5:1 |
| `clay` / `paper` | tekst (lenker) | 5,5:1 | 4,5:1 |
| `clay` / `demo-band` | tekst, laveste par i bruk | 4,90:1 | 4,5:1 |
| `ink` / `demo-band` | tekst, fokusring på banner-lenken | 12,1:1 | 4,5:1 |
| `on-ink` / `ink` | tekst | 13,6:1 | 4,5:1 |
| `on-disabled` / `disabled` | tekst på deaktivert knapp | 5,02:1 | 4,5:1 |
| `ink` / `field` | tekst, fokusramme i tekstfeltet | 15,1:1 | 4,5:1 |
| `ink` / `highlight` | tekst (sitat), fokusring | 11,6:1 | 4,5:1 |
| `ink` / `toc-active` | tekst, fokusring | 12,0:1 | 4,5:1 |
| `ink-muted` / `toc-active` | tekst | 5,8:1 | 4,5:1 |
| `field-border` / `paper` | ramme | 3,4:1 | 3:1 |
| `field-border` / `field` | ramme | 3,8:1 | 3:1 |
| `status-missing` / `field` | feilramme | 7,5:1 | 3:1 |
| fyll og kant i poengstripen / `paper` | grafikk | ≥ 5,8:1 | 3:1 |

`rule` (1,45:1) brukes bare i skillelinjer, som er pynt. Den deaktiverte «Analyser»-knappen har bakgrunn `disabled` mot `paper` (1,23:1). Det er unntatt etter 1.4.11, fordi komponenten er inaktiv, og teksten har 5,02:1.

## Funn

Alvorlighet følger skalaen til axe (minor, moderate, serious, critical).

| ID | Funn | WCAG | Alvorlighet | Status |
|---|---|---|---|---|
| F-1 | Fokusringen var usynlig på alt som bruker `buttonVariants` («Analyser», «Bruk eksempel», «Neste»/«Forrige», «Ja»/«Nei», «Analyser ny annonse», knappene og lenkene i avslutningen). Klassen `outline-none` satte `outline-style: none`, og `focus-visible:` satte bare bredde, avstand og farge. | 2.4.7 Fokus synlig | serious | **Rettet:** `focus-visible:outline-solid` i `frontend/components/ui/button.tsx`. Bevist av `wcag.spec.ts` (feiler med `outline-style none` uten rettingen). |
| F-2 | Lenken i demobanneret hadde ingen fokusklasser, så Chromium tegnet sin egen ring (`outline-style: auto`), utenfor designet og uten kjent kontrast. | 2.4.7 Fokus synlig | moderate | **Rettet:** lenken får `FOCUS_RING` (`frontend/components/demo-banner.tsx`). |
| F-3 | Fokusringen er spesifisert 1,5 px (DESIGN `border-focus`), men Chromium 159 runder outline-bredden ned til hele piksler: utregnet bredde er 1 px, også ved `deviceScaleFactor: 2`. Ringen er heltrukket med 13,6:1, så 2.4.7 (AA) er oppfylt. 2.4.7 har ikke noe krav til tykkelse (det har 2.4.13, som er AAA). Kravet i storyen om «minst 1,5 px» kan likevel ikke måles som oppfylt. Testen krever derfor ≥ 1 px. | 2.4.7 Fokus synlig (2.4.13 AAA) | minor | **Avgjort (Yvonne, 2026-12-01):** 1,5 px beholdes slik DESIGN.md sier, og 1 px tegnet bredde godtas. Ingen endring. |
| F-4 | Ved 640 px (200 % zoom av 1280 px) måtte man rulle sidelengs: resultatsiden var et fast grid på 1440 px og inputsiden 1360 px. | 1.4.10 Reflow | serious | **Rettet for 640 px:** under 1280 px er det én spalte (se nedenfor). Bevist av `wcag.spec.ts`, «reflow at 640 px». Testet ved 640 px (200 %) og 320 px (400 %, referansebredden i 1.4.10). Ved 320 px består både input og oversikten etter rettingen av F-6. Mellom 1280 og 1439 px måtte man også rulle sidelengs, fordi sidemargen på 120 px gjorde det faste gridet 1440 px bredt (fantes før storyen). **Rettet 2026-12-01:** sidemargen er 24 px opp til 1440 px, så gridet på 1200 px får plass. Bevist av `wcag.spec.ts` «at 1280/1366/1439 px three columns, 24 px margin and no horizontal scroll». |
| F-5 | Ved 640 px kunne «Forrige» og «Neste» i trinnene ikke brytes til ny linje. | 1.4.10 Reflow | minor | **Rettet:** `flex-wrap` i `frontend/components/result/steps.tsx`. |
| F-6 | Ved 320 px måtte man rulle sidelengs på inputsiden (`scrollWidth` 369 > 320). Stegindikatoren brytes ikke, så «Analyser» slutter ved 369 px. Med eksempelet utfylt går også de sammenslåtte feltradene utenfor: «Endre» slutter ved 366 og 397 px, og «690 / 15 000 tegn» ved 347 px. | 1.4.10 Reflow | serious | **Rettet:** i `frontend/components/input-wizard.tsx` brytes stegindikatoren og de sammenslåtte feltradene under 1280 px (`flex-wrap`, teksten `min-w-0 flex-1 truncate`). Fra 1280 px er raden det samme gridet som før. Bevist av `wcag.spec.ts` «reflow at 320 px … › input». |

Ingen funn med alvorlighet serious eller critical står åpne. axe fant ingen brudd, verken før eller etter rettingene, heller ikke ved 640 px.

### Smalt oppsett (F-4)

Under 1280 px (avgjørelse fra Yvonne 2026-12-01, etter EXPERIENCE.md «Responsive»):

- Resultatsiden: innholdsfortegnelsen og «Endre CV eller annonse» står over lesekolonnen og er ikke sticky. Sidenotene står under lesekolonnen.
- Inputsiden: presentasjonen står over veiviseren.
- Sidemargen er `spacing-5` (24 px) i topptekst, banner, innhold og bunntekst.
- Spalten er maks like bred som den bredeste spalten før: 640 px (lesekolonnen) på resultatsiden og 680 px (veiviseren) på inputsiden.
- Den loddrette demolinjen skjules. Banneret og «Eksempeldata» viser fortsatt demostatus.
- Fra 1280 px og bredere er oppsettet som før (`min-[1280px]:` i `frontend/components/home.tsx` og `result-view.tsx`).

EXPERIENCE.md sier at sidenotene flyttes inn under kravet de hører til. Sidenotene er generelle og ikke knyttet til ett krav, så de står under lesekolonnen etter avgjørelsen i storyen.

## Kobling fra krav i storyen til bevis

| Krav i storyen | Bevis |
|---|---|
| Synlig fokus, heltrukket, ≥ 3:1, også `buttonVariants`-lenker og banner-lenken (1440 og 640 px) | `wcag.spec.ts` «focus visible and not obscured, 1440 px / 640 px». Bredden: ≥ 1 px målt, avgjort i F-3. Manuell sjekk 7. |
| Fokus ikke skjult | `wcag.spec.ts` (samme tester, `elementFromPoint`). Ekte 200 % zoom: manuell sjekk 10. |
| 640 px: ingen vannrett rulling, lesekolonnen og alle handlinger i vinduet, ingen overlapp (input, oversikt, hvert trinn, «Vis alt», melding) | `wcag.spec.ts` «reflow at 640 px … » og «one column …». Ved 320 px: input og oversikten består (`wcag.spec.ts` «reflow at 320 px …», F-6 rettet). Ekte 200 % zoom: manuell sjekk 8. |
| 1440 px: oppsettet uendret, eksisterende tester grønne | `wcag.spec.ts` «at 1440 px the layout is the fixed grid as before» (grid, sticky, demolinje, sidemarg 120 px i topptekst, banner, innhold og bunntekst) og «the 1280 px breakpoint», og hele suiten grønn (se testresultater). |
| Deaktivert knapp: bakgrunnen unntatt, teksten 5,02:1 | Fargetabellen over. |
| Tastaturgjennomgang med «Vis alt på én side» og «Godt treff» Ja/Nei | `wcag.spec.ts` (Ja og Nei med Enter, «Vis alt» med Enter), `a11y.spec.ts` «keyboard only …». Manuell sjekk 7. |
| Live-regioner: «Analyserer …», meldinger, ny score | `a11y.spec.ts` «live regions, decorative elements and the points line». NVDA: manuell sjekk 2–3. |
| `aria-current` i stegindikatoren og innholdsfortegnelsen | `a11y.spec.ts` «stepper items …» og «keyboard only …». NVDA: manuell sjekk 4. |
| Status og type som ord, ikke bare farge (1.4.1) | `style.spec.ts` (uendret). NVDA: manuell sjekk 5. |
| Poengstripen er pynt, «X av Y poeng» er teksten | `a11y.spec.ts` (`aria-hidden` på stripen). NVDA: manuell sjekk 6. |
| Demolinjen er pynt | `a11y.spec.ts` (`aria-hidden`). Ved < 1280 px skjult (`wcag.spec.ts`). NVDA: manuell sjekk 6. |
| axe uten brudd på alle sider | `a11y.spec.ts` «axe, WCAG 2.2 AA». |
| Funn serious/critical rettet | F-1 og F-4 (640 px) rettet. F-2 og F-5 rettet. F-6 (serious, 320 px) rettet. F-3 (minor) avgjort: 1,5 px beholdes. |
| Revisjonen sier ikke at NVDA eller kontrastverktøy er brukt før det er gjort | NVDA 2026.1 er brukt (sjekk 2–6). Kontrastverktøy er ikke brukt, og det står i sjekk 1. |

## Testresultater etter rettingene

Kjørt 2026-12-01 i `frontend/`:

| Kommando | Resultat |
|---|---|
| `npx playwright test` | 31 av 31 grønne ved første kjøring. Etter at `wcag.spec.ts` ble utvidet: `wcag.spec.ts`, `a11y.spec.ts` og `style.spec.ts` 24 av 24 grønne etter rettingen av F-6. `input-wizard.test.tsx` 37 av 37 grønne. Hele suiten kjøres på nytt av koordinatoren. |
| `npm run lint` | rent |
| `npx tsc --noEmit` | rent |
| `npm test` (Vitest) | 218 av 218 grønne i 10 filer |

Kontrollen av testen: med rettingen i `button.tsx` tatt bort feiler «result: overview …» med `outline-style none` på «Ja», «Nei» og «Neste: Dette er bra».

## Manuell sjekkliste (Yvonne)

Utført av Yvonne 2026-12-01. Ingen funn. Åpne punkter føres i `.logs/yvonne/issues.md` med WCAG-kriterium.

| | |
|---|---|
| Dato | 2026-12-01 |
| Skjermleser og versjon | NVDA 2026.1 |
| Nettleser og versjon | Firefox 140 |
| Kontrastverktøy og versjon | Ingen |

| # | Sjekk | WCAG | Resultat (ok / funn) | Merknad |
|---|---|---|---|---|
| 1 | Kontrastverktøy på parene i fargetabellen, særlig `clay` / `demo-band` (4,90:1) og fokusringen | 1.4.3, 1.4.11 | ok | kontrollert mot den utregnede fargetabellen, ikke målt med verktøy |
| 2 | NVDA leser de fire meldingene (ingen krav funnet, analysen feilet, demo krever nøkkel, teksten er for lang) og «Analyserer …» uten at fokus flyttes | 4.1.3 | ok |  |
| 3 | NVDA leser ny score når resultatet kommer | 4.1.3 | ok |  |
| 4 | NVDA leser «gjeldende trinn» (`aria-current`) i stegindikatoren og innholdsfortegnelsen | 1.3.1 | ok |  |
| 5 | Status (truffet, delvis, mangler) og type (må, bør) leses som ord | 1.3.1, 1.4.1 | ok |  |
| 6 | For poengstripen leses bare «X av Y poeng». Demolinjen leses ikke | 1.1.1 | ok |  |
| 7 | Hele flyten med bare tastatur: fra sideinnlasting til avslutningen, «Vis alt på én side», «Godt treff» Ja og Nei, og tilbake til input. Fokusringen er synlig overalt | 2.1.1, 2.4.3, 2.4.7 | ok |  |
| 8 | Ekte 200 % zoom i et 1280 px bredt vindu (testen bare etterligner zoom med et 640 px vindu): ingen vannrett rulling i lesekolonnen, ingenting forsvinner eller overlapper | 1.4.10, 1.4.4 | ok |  |
| 9 | Avgjørelse om F-3: beholde 1,5 px eller gå til 2 px | 2.4.7 | Avgjort 2026-12-01: 1,5 px beholdes | Yvonne |
| 10 | Ekte 200 % zoom: Tab gjennom input og resultat. Det fokuserte elementet er aldri helt skjult (av rulling, innholdsfortegnelsen eller annet innhold) | 2.4.11 | ok |  |
