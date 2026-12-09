# Inputveiviser: nådd steg og utdatert melding

## 2026-12-09 kl. 19:59 — Yvonne

### Oppgave
Rette de to feilene i inputveiviseren fra story 1.4 og 1.5 (oppført under «Kjente begrensninger» i README): nådd steg fulgte ikke med når et felt ble tømt, og utfallsmeldingen ble stående etter at et felt ble endret.

### Plan
- `bmad-build`, oneshot-rute. Spec: [spec-input-wizard-reached-step-and-stale-message.md](../../.docs/implementation-artifacts/spec-input-wizard-reached-step-and-stale-message.md).
- Steget som vises som nådd, avgrenses av det første tomme feltet (EXPERIENCE.md: bare ferdige steg er klikkbare). En redigering kaller `onEdit`, og `Home` går da ut av meldingsfasen.

### Resultat
- Commit 16742d8: `input-wizard.tsx`, `home.tsx`, testene for begge, README («Kjente begrensninger» › Grensesnittet: to punkter fjernet) og specen.
- Etter at CV-en er tømt, er «Annonse» og «Analyser» kommende steg til CV-en er fylt ut igjen. Annonsen beholdes, og hintet «Neste steg: én stillingsannonse.» vises bare når annonsen er tom.
- Verifisert: lint, tsc, Vitest 230/230, Playwright 39/39. De nye testene feiler på den gamle koden.
- Review (blind hunter, 9 funn): 5 rettet, 2 avvist som sjeldne, 2 usanne. Begrunnelsene står i specens Review Triage Log.
- `npx prettier --check .` advarer om `frontend/.impeccable/hook.cache.json`: lokal cache fra designhooken, utelatt i `.git/info/exclude`, finnes ikke i en ny klon.
- Lukket i `issues.md`: begge punktene fra story 1.4 og 1.5.
- Ikke pushet.

### Åpne punkter
Ingen.
