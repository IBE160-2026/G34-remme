---
title: 'Tests for the inFlight guard in Home and commit_info() in run_testset.py'
type: 'chore'
created: '2026-12-09'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Two test gaps listed in the README («Kjente begrensninger» › Utvikling og testing) and in `issues.md`:
- The `inFlight` guard in `Home.runAnalysis` stops a second analysis while one is running. It has no test, and the existing test only clicks the already-disabled button, so removing the guard would pass every test.
- `commit_info()` in `backend/scripts/run_testset.py` has no test for a clean tree, uncommitted changes, or the `ukjent` fallback (`deferred-work.md`, story 3.2). An inverted `if dirty` would pass.

**Approach:** Add a Vitest test that fires two «Analyser» clicks before React re-renders and expects exactly one `/api/analyze` call. Add pytest tests for `commit_info()` against a real temporary git repository (clean, dirty, not a repository) and for git missing (`OSError`). Each test must fail when the guarded behavior is removed. Then remove the point from the README and close it in `issues.md` and `deferred-work.md`. No production code changes.

</frozen-after-approval>

## Implementation Notes

- `frontend/components/home.test.tsx`: a new test fires two `click()` calls inside a single `act()`. React renders only when `act` ends, so the button is still enabled for the second click. Checked: passes with the guard; with `if (inFlight.current) return;` removed it fails with 2 `/api/analyze` calls.
- `backend/tests/test_run_testset.py`: 5 tests for `commit_info()`:
  - against a real temporary git repo: clean tree, changed file, untracked file;
  - outside a repo (`GIT_CEILING_DIRECTORIES`, so git doesn't find a repo above `tmp_path`), giving `ukjent`;
  - git missing (`subprocess.run` raises `FileNotFoundError`), giving `ukjent`.

  The git identity and `commit.gpgsign=false` are passed with `-c`, so the tests don't depend on the user's git config. Checked: with `if dirty` inverted, 3 of the 5 fail.
- `README.md`: removed «To hull i testdekningen» from «Kjente begrensninger». `deferred-work.md`: added `resolved:` to the `commit_info()` entry.
- Verified: ruff, pytest 472/472, lint, Prettier on the tracked code, tsc, Vitest 231/231. No production code changed, so Playwright was not rerun.

- After review: the git tests now clear inherited `GIT_DIR`/`GIT_WORK_TREE`/`GIT_INDEX_FILE`/`GIT_COMMON_DIR` and pass `-c core.hooksPath=`. Three more `commit_info()` tests: a staged change, a repo with no commits (`ukjent`), and `git status` failing after `rev-parse` (`ukjent`), 8 in all. The double-click test now asserts that «Analyser» is still enabled between the two clicks. pytest 475/475, Vitest 231/231.

## Review Triage Log

One reviewer (blind hunter), 10 findings:

- **false:** "`issues.md` and spec 1.5 still list the gaps". `issues.md` is closed in the session log step after this commit. Spec 1.5 is a finished spec, and its notes record what was true then; old specs are not edited.
- **medium → patch:** a global `core.hooksPath` hook could break `git commit` in the fixture. Now passes `-c core.hooksPath=`.
- **medium → patch:** inherited `GIT_DIR`/`GIT_WORK_TREE`/`GIT_INDEX_FILE` would point git at the outer repo (pytest run from a git hook). An autouse fixture clears them.
- **low → patch:** no test for a repo with no commits. Added (`ukjent`).
- **low → patch:** no test for a staged change. Added.
- **low → patch:** no test for `git status` failing after `rev-parse`. Added.
- **low → rejected:** `main()` tests don't assert that `commit_info()` reaches the report. This was already the case, and it's outside these two gaps.
- **low → rejected:** the double-click test checks only the request count. Without the guard the count is 2 and the test fails, which is what it has to prove.
- **low → rejected:** no test that the guard is released after a race. `finally` is covered by the existing sequential test («clears an earlier message when a new analysis starts»).
- **low → patch:** the comment's premise (the button is still enabled at the second click) wasn't asserted. Now it is, so a change in batching fails the test instead of passing without exercising the guard.
