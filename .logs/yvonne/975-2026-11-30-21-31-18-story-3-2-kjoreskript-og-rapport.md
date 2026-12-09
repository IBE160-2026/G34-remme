# Story 3.2: Kjøreskript og rapport for testsettet

## 2026-11-30 kl. 21:31 — Yvonne

### Oppgave
Yvonne spurte hva som var neste steg i BMad (`bmad-help`), satte et kostnadsbudsjett på 2 USD for ekte Claude-kall i epic 3 og ba om å bygge story 3.2 med `bmad-build`: et skript som kjører testsettet mot ekte Claude og skriver en rapport med SM-1, SM-2, SM-3, SM-C1, tokens og kostnad.

### Plan
- Spec: [spec-3-2-kjoreskript-og-rapport-for-testsettet.md](../../.docs/implementation-artifacts/spec-3-2-kjoreskript-og-rapport-for-testsettet.md).
- Yvonnes avgjørelser: modellens kravtekster lagres i en lokal, git-ignorert hjelpefil for manuell kobling (1a); én ekte kjøring med standardoppsettet i storyen (2a); spec-en på ca. 2 300 tokens beholdes samlet.
- Implementert direkte fra spec-en, så review med tre uavhengige reviewere (blind, edge case, verification gap), patcher og ny verifisering.

### Resultat
- Commit `4e3cc5d` på `epic/3`:
  - `backend/scripts/run_testset.py` (nytt): kjører alle 15 par, kobler krav til fasit-ID med nøkkelord (ordgrense) og skriver rapporten. Har `--effort`, `--max-tokens` og `--max-usd`, og Ctrl-C gir delrapport.
  - `AnthropicExtractor` tar valgfrie `effort`/`max_tokens` (standard uendret).
  - `.gitignore` ignorerer `.docs/testset-results/lokal/`.
  - Nye tester i `backend/tests/test_run_testset.py`.
  - Sprint-status: 3.2 = `review`.
- Ekte kjøring (low/7000): 15/15 `result`, 0,54 USD (5,18 kr), høyest 0,43 kr og 11,4 s. Det gjenstår 1,46 USD av budsjettet for epic 3.
  - Rapport: `.docs/testset-results/2026-11-30-claude-opus-5-5-2.md` (fikk `-2` fordi 2.4-rapporten har standardnavnet).
  - Målene: SM-1 100 % ✅, SM-3 71,6 % ✅, 0 manglende må-krav truffet ✅ (foreløpig), SM-C1 −19,6 % ✅, SM-2 ❌.
  - SM-2 feiler mest fordi modellen skriver kravene på CV-ens språk, mens A3 (GE) bare har engelske nøkkelord. A3 kobles helt for den engelske CV-en, men nesten ikke for de to norske.
- Review: 24 funn (medium 3, low 16, false 2, 3 avvist etter regel). 13 patchet, 1 utsatt (`commit_info`-test i `deferred-work.md`), resten avvist med begrunnelse i spec-ens triagelogg.
- Etter økten ba Yvonne om norske nøkkelord for A3, push og PR: commit `103446e` (fasitendring med begrunnelse i commit-meldingen). Samme svar koblet på nytt uten nye kall: SM-2 bestått (5 av 5), SM-3 78,7 %, SM-C1 −16,1 %, 11 uavklarte (før 22). Lagt til som merknad i rapporten. `epic/3` pushet og PR åpnet mot `main`.
- Yvonne godkjente storyen: sprint-status 3.2 = `done` (commit `336a3a2`, ikke pushet). Story 3.3 startes i en ny økt.
- Verifisering: 467 tester grønne uten nett. ruff og formatsjekk rene, 3 importkontrakter holder, og skriptet stopper med exit 1 uten nøkkel. Ny kobling gir samme koblinger på det ekte svaret (sjekket mot den lokale fila).

### Åpne punkter
- Avgjør de 11 uavklarte koblingene etter ny kobling (kravtekst i `.docs/testset-results/lokal/`); «må-krav truffet» er foreløpig til da.
- Nøkkelordene for A1-01/A1-07/A1-10 overlapper eller treffer ikke (A1-07 og A1-10 kobles aldri). Vurder en fasitendring med begrunnelse.
- Test av `commit_info()` i `run_testset.py` er utsatt (`deferred-work.md`).
