---
title: 'Story 3.4: Tilgjengelighetsrevisjon etter WCAG 2.2 AA'
type: 'chore'
created: '2026-12-01'
status: 'in-review'
baseline_commit: '0325e0c714c71ca3470dddc3257837f22b05acc9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 1.9 tester axe, tastaturflyten og live-regionene, men det finnes ingen dokumentert revisjon etter WCAG 2.2 AA. To brudd er kjent. Fokusringen er usynlig på alt som bruker `buttonVariants` (2.4.7). Ved 200 % zoom (640 CSS-px) må man rulle sidelengs for å lese lesekolonnen, fordi oppsettet har fast bredde (1.4.10).

**Approach:** Det som kan måles maskinelt, testes i Playwright, og kontrasten regnes ut. Fokusringen rettes, og det bygges et smalt oppsett under 1280 px. Revisjonen skrives i `.docs/` med en egen sjekkliste for de manuelle sjekkene som Yvonne gjør (NVDA, kontrastverktøy, tastatur og ekte 200 % zoom).

## Boundaries & Constraints

**Always:**
- **Avgjørelse (Yvonne, 2026-12-01):** det maskinelle gjøres først. Jeg skriver testene, retter funnene og skriver revisjonen med en sjekkliste og tomme felt for de manuelle sjekkene. Storyen står `in-review` til Yvonne har fylt dem ut, og settes `done` etterpå.
- **Avgjørelse (Yvonne, 2026-12-01):** smalt oppsett etter EXPERIENCE.md «Responsive». Under 1280 px blir det én spalte.
  - Resultatsiden: innholdsfortegnelsen og «Endre CV eller annonse» står over lesekolonnen og er ikke sticky. Sidenotene står under lesekolonnen.
  - Inputsiden: presentasjonen står over veiviseren.
  - Sidemargen blir `spacing-5`, og kolonnene er maks like brede som før.
  - Den loddrette demolinjen skjules. Banneret viser fortsatt demostatus.
  - Fra 1280 px og bredere er oppsettet som før.
- Funn med alvorlighet «serious» eller «critical» rettes i denne storyen. Åpne funn føres i `.logs/<bruker>/issues.md` med WCAG-kriterium.
- Alvorlighet følger skalaen til axe (minor, moderate, serious, critical). Hvert funn har WCAG-kriterium og status (rettet eller åpent).
- Rettingene følger DESIGN.md: ingen nye farger, skygger eller gradienter, og `style.spec.ts` skal fortsatt bestå.
- **Avgjørelse (Yvonne, 2026-12-01):** fokusringen beholdes på 1,5 px i koden, slik DESIGN.md sier. Chromium tegner den 1 px bred, og det godtas (2.4.7 AA har ikke noe krav til tykkelse). Testen krever ≥ 1 px målt bredde. F-3 er dermed avgjort og ikke åpent.
- Fokusringen skal være heltrukket, minst 1 px målt bredde og ha kontrast ≥ 3:1. Normen er `FOCUS_RING` (`ink`, 2 px avstand). Tekstfeltet er et unntak: det har sin egen ramme, og ved feil er rammen `status-missing`.
- Bare demomodus, ingen ekte Claude-kall og ingen kostnad.

**Never:**
- Ingen endring i backend, prompt, domene, API, tekstene i `lib/messages.ts` eller fargetokens.
- Revisjonen sier ikke at NVDA eller et kontrastverktøy er brukt før Yvonne har gjort det.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Synlig fokus | Tab gjennom input og resultat (1440 og 640 px) | hvert fokusert element har `outline-style: solid`, målt bredde ≥ 1 px (1,5 px i koden) og outline-farge ≥ 3:1 mot bakgrunnen. Det gjelder også `buttonVariants`-lenker og banner-lenken | testen navngir elementet |
| Fokus ikke skjult | samme gjennomgang, bare med nettleserens egen rulling | det fokuserte elementet er i vinduet, og `focused.contains(elementFromPoint(midten))` | testen navngir elementet |
| 640 px bredt (≈ 200 % av 1280) | input, oversikt, hvert trinn, «Vis alt», melding | dokumentet har ikke vannrett rulling, lesekolonnen og alle handlinger er innenfor vinduet, og ingen handlinger overlapper | testen navngir siden |
| 1440 px bredt | samme sider | oppsettet er uendret, og eksisterende tester er grønne | — |
| Deaktivert knapp | «Analyser» før det er tekst | bakgrunnen er unntatt (1.4.11), og teksten har 5,02:1 | står i revisjonen |

</frozen-after-approval>

## Code Map

- `frontend/components/ui/button.tsx:7` -- `outline-none` mangler `focus-visible:outline-solid`, så ringen er usynlig (bekreftet i bygd CSS). Rettes i `buttonVariants`. Det gjelder også `<a>` med `buttonVariants`: `result/steps.tsx:146,149,175,180` og `result-view.tsx:235`.
- `frontend/components/demo-banner.tsx:33` -- lenken har ingen fokusklasser, så Chrome bruker `outline-style: auto`. Den får `FOCUS_RING` fra `result/shared.tsx:4`.
- `frontend/components/ui/textarea.tsx:15-17` -- unntaket (`-outline-offset-1`, feilramme i `status-missing`).
- `frontend/components/home.tsx:100,104` -- de faste gridene (1440/1360 px), som får smalt oppsett først og `min-[1280px]:` for dagens oppsett. Det finnes ingen bruddpunkter i appen i dag.
- `frontend/components/result-view.tsx:106-115` -- den sticky innholdsfortegnelsen og demolinjen (`absolute`, `aria-hidden`). `:349-381` -- sidenotene (`aside`), som er generelle og ikke knyttet til ett krav, så de står under lesekolonnen.
- `frontend/e2e/a11y.spec.ts` -- testene fra 1.9. `tabTo` (`:203`) er lokal og flyttes til `fixtures.ts` og eksporteres. Testene som allerede dekker storyen: fokus til trinnoverskriften ved «Neste»/«Forrige» (`:236-263`), `aria-current` (`:179,233`), «Endre CV eller annonse» (`:266`), og live-regioner, poengstripen og demolinjen (`:172-200`).
- `frontend/e2e/style.spec.ts` -- status vises med tegn og ord (1.4.1). Endres ikke.
- `frontend/playwright.config.ts` -- standardvindu 1440×900. Testene for smal bredde bruker `page.setViewportSize({ width: 640, height: 450 })`.
- Fargepar som brukes (utregnet, alle består):

  | Par | Bruk | Ratio |
  |---|---|---|
  | `ink` / `paper` | tekst | 13,6:1 |
  | `ink-muted` / `paper` | tekst | 6,6:1 |
  | statusfargene / `paper` | tekst | 5,8–6,8:1 |
  | `clay` / `paper` | tekst | 5,5:1 |
  | `clay` / `demo-band` | tekst, laveste par i bruk | 4,90:1 |
  | `ink` / `demo-band` | tekst | 12,1:1 |
  | `on-ink` / `ink` | tekst | 13,6:1 |
  | `on-disabled` / `disabled` | tekst | 5,02:1 |
  | `ink` / `field` | tekst | 15,1:1 |
  | `ink` / `highlight` | tekst | 11,6:1 |
  | `ink` / `toc-active` | tekst | 12,0:1 |
  | `ink-muted` / `toc-active` | tekst | 5,8:1 |
  | `field-border` / `paper` | ramme | 3,4:1 |
  | `field-border` / `field` | ramme | 3,8:1 |
  | `status-missing` / `field` | feilramme | 7,5:1 |
  | fyll og kant i poengstripen / `paper` | grafikk | ≥ 5,8:1 |

  `rule` brukes bare i skillelinjer, som er pynt.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/e2e/fixtures.ts` -- flytt `tabTo` hit og eksporter den.
- [x] `frontend/e2e/wcag.spec.ts` (ny) -- dekker radene i matrisen. Tastaturgjennomgangen tar også med «Vis alt på én side» og «Godt treff» Ja/Nei.
- [x] `frontend/components/ui/button.tsx`, `frontend/components/demo-banner.tsx` -- rett fokusringen.
- [x] `frontend/components/home.tsx`, `frontend/components/result-view.tsx`, og `steps.tsx` ved behov -- smalt oppsett etter avgjørelsen.
- [x] `.docs/tilgjengelighetsrevisjon-2026-12-01.md` (ny):
  - dato, Chromium-versjon fra Playwright og axe-versjon
  - fargetabellen
  - funnene (kriterium, alvorlighet, status)
  - en tabell som kobler hvert AC i storyen til en test, en manuell sjekk eller et åpent funn
  - testresultater etter rettingene
  - en manuell sjekkliste: skjermleser og versjon, de fire meldingene og «Analyserer …», ny score, `aria-current`, at status og type leses som ord, at bare «X av Y poeng» leses for stripen, at demolinjen ikke leses, en tastaturgjennomgang og ekte 200 % zoom (vinduet i testen bare etterligner zoom)
- [x] `.logs/<bruker>/issues.md` -- åpne funn og manuelle sjekker som gjenstår.

**Acceptance Criteria:**
- Given rettingene, when `npx playwright test` kjøres i `frontend/`, then alle tester er grønne, også axe-testene fra 1.9 og `style.spec.ts`.
- Given revisjonen, when den leses, then hvert funn har WCAG-kriterium, alvorlighet og status, ingen serious eller critical står åpen, og hvert AC i storyen er koblet til et bevis.
- Given 1280 px eller bredere, when sidene vises, then oppsettet er som før.

## Implementation Notes

- **Fokusbredden (F-3):** Chromium 159 runder outline-bredden ned til hele piksler. `1.5px` gir utregnet og tegnet bredde 1 px, også ved `deviceScaleFactor: 2` (sjekket med et rått `1.5px solid`-element). Kravet «minst 1,5 px» kan derfor ikke måles som oppfylt uten å gå bort fra DESIGN `border-focus` (1,5 px). DESIGN.md er ikke endret. Testen krever ≥ 1 px, og funnet stod åpent til Yvonne avgjorde det 2026-12-01: 1,5 px beholdes, og 1 px tegnet bredde godtas.
- **Fokus ikke skjult for tekstfelt:** nettleseren ruller bare markøren i et tekstfelt inn i bildet, så ved 640 × 450 er tekstfeltet delvis utenfor vinduet etter Tab. For `<textarea>` krever testen at den synlige delen er i vinduet og ikke dekket (2.4.11), ikke at hele feltet er det.
- **Spaltebredden i smalt oppsett:** én grid-spalte, maks like bred som den bredeste spalten før (640 px på resultatsiden, 680 px på inputsiden). Innholdsfortegnelsen, sidenotene og presentasjonen får samme bredde som lesekolonnen.
- **Enhetstester:** `home.test.tsx` og `result-view.test.tsx` sjekket klassene `px-page-margin` og `sticky top-6`. De sjekker nå `min-[1280px]:`-variantene.
- `tabTo` er flyttet til `e2e/fixtures.ts`. Revisjonen: `.docs/tilgjengelighetsrevisjon-2026-12-01.md`.

## Spec Change Log

## Review Triage Log

### 2026-12-01 — Review pass
- verdicts: 24 funn — high 0, medium 3, low 12, false 2, avvist på regel 7
- findings:
  - `[medium]` `[patch]` (blind, edge) 1.4.10 er definert ved 320 CSS-px, men bare 640 px er testet, og F-4 sier «rettet» — 320 px-kjøring legges til og revisjonen sier hvilke bredder som er testet.
  - `[medium]` `[patch]` (blind) axe kjøres aldri på det smale oppsettet — axe ved 640 px på input, oversikt og «Vis alt».
  - `[medium]` `[defer]` (edge) mellom 1280 og 1439 px gir det faste gridet på 1440 px vannrett rulling på resultatsiden — fantes før storyen, og avgjørelsen sier at oppsettet fra 1280 px er som før; ført i `deferred-work.md`.
  - `[low]` `[patch]` (verification-gap) bruddpunktet 1280 px er ikke testet ved grensen — sjekk ved 1279 og 1280 px.
  - `[low]` `[patch]` (verification-gap, blind) sidemargen i header, footer og banner ved 1440 px er ikke testet — `paddingLeft` 120px.
  - `[low]` `[patch]` (blind) det smale oppsettet er bare delvis testet — presentasjonen over veiviseren og «Endre CV eller annonse» over lesekolonnen.
  - `[low]` `[patch]` (blind, edge) `parse()` gjør en ukjent fargeform til svart, som består — testen feiler nå på ukjent form.
  - `[low]` `[patch]` (edge) element større enn vinduet hopper stille over sjekken — gir nå et problem.
  - `[low]` `[patch]` (edge) reflow-sjekken består tomt uten `<main>` — gir nå et problem.
  - `[low]` `[patch]` (blind) inputgjennomgangen med eksempelet kan bestå uten å nå «Analyser» — sjekker nå knappen.
  - `[low]` `[patch]` (blind, edge) sesjonsloggen sa fortsatt at F-3 skulle avgjøres — rettet.
  - `[low]` `[patch]` (blind) fargetabellen nevnte ikke fokusringen på `toc-active` og `highlight` — lagt til (samme `ink`, 12,0:1 og 11,6:1).
  - `[low]` `[patch]` (blind) sjekklisten manglet 2.4.11, og issues-punktet manglet kriterier — lagt til.
  - `[low]` `[patch]` (blind, edge, verification-gap) tre ulike statusnavn (`in-review`, `in-progress`, `review`) — revisjonen sier `in-review`; `sprint-status.yaml` synkes i step 5.
  - `[low]` `[reject]` (blind) bare én melding testes ved 640 px — meldingene bruker samme komponent og plass; lite sannsynlig å treffe.
  - `[low]` `[reject]` (blind) enhetstestene dekker ikke de smale klassene — jsdom regner ikke media queries; Playwright dekker oppførselen.
  - `[low]` `[reject]` (blind) `400px`/`680px` er hardkodet — fantes før, og en felles token er mer enn en direkte retting.
  - `[low]` `[reject]` (edge) delvis gjennomsiktig bakgrunn blandes ikke — ingen slike bakgrunner i appen; vakt ville vært ny kompleksitet.
  - `[low]` `[reject]` (edge) innhold klippet av `overflow: hidden` oppdages ikke — ingen slike beholdere i `main`; vakt ville vært ny kompleksitet.
  - `[low]` `[reject]` (blind) sjekklisterad 9 er en avgjørelse, ikke en sjekk — kosmetisk.
  - `[reject]` (blind) Spec Change Log er tom selv om frosset blokk fikk F-3-avgjørelsen — avgjørelsen er Yvonnes og står i blokken; retting betyr å redigere spec-en (regel).
  - `[high]` `[patch]` (fra 320 px-testen etter review) F-6: inputsiden rullet vannrett ved 320 px (stepper, «Endre»-rader, tegnteller) — `flex-wrap` i `input-wizard.tsx`, uendret fra 1280 px; testen kjører og består.
  - `[false]` (verification-gap) testresultatene i revisjonen er ikke underbygget — kjørt i hovedsesjonen: Playwright 31/31, Vitest 218/218.
  - `[false]` (blind) «Analyserer …» sjekkes ikke ved 640 px — knappen bytter bare tekst og har samme plass som «Analyser», som er testet.

## Verification

**Commands:**
- `cd frontend && npx playwright test` -- expected: alle grønne.
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: rent og grønt.

**Manual checks (if no CLI):**
- Yvonne: sjekklisten i revisjonen.
- Skjermbilde ved 640 og 1440 px for å se at det smale oppsettet ser ryddig ut.
