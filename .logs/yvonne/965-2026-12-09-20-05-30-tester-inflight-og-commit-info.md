# Tester for inFlight-vakta og commit_info()

## 2026-12-09 kl. 20:05 — Yvonne

### Oppgave
Legge til de to manglende testene fra «Kjente begrensninger» i README: vakta mot dobbel innsending (`inFlight` i `Home`) og `commit_info()` i `run_testset.py`.

### Plan
- `bmad-build`, oneshot-rute. Spec: [spec-tests-inflight-and-commit-info.md](../../.docs/implementation-artifacts/spec-tests-inflight-and-commit-info.md).
- Bare tester, ingen endring i produksjonskoden. Hver test skal feile når det den sjekker, fjernes.

### Resultat
- Commit b63336c:
  - `home.test.tsx`: to klikk på «Analyser» i samme `act()` gir én forespørsel. Med vakta fjernet blir det to, og testen feiler.
  - `test_run_testset.py`: 8 tester for `commit_info()` mot ekte midlertidige git-repoer (ren tre, endret, usporet og staget fil, repo uten commit, utenfor repo, uten git, `git status` som feiler). Med `if dirty` snudd feiler tre av dem. Testene er skjermet mot brukerens git-oppsett (identitet, signering, hooks og arvede `GIT_*`-variabler).
  - README: «To hull i testdekningen» er fjernet fra «Kjente begrensninger». `deferred-work.md`: `commit_info()` er merket løst.
- Verifisert: ruff, pytest 475/475, lint, Prettier, tsc, Vitest 231/231.
- Review (blind hunter, 10 funn): 6 rettet, 3 avvist, 1 usant. Begrunnelsene står i specens Review Triage Log.
- Lukket i `issues.md`: begge punktene.
- Ikke pushet.

### Åpne punkter
Ingen.
