---
title: 'e2e build staleness: frontend .env files and edits during the build'
type: 'bugfix'
created: '2026-12-09'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `frontend/e2e/build-state.mjs` decides whether the e2e suite can reuse `.next`. It misses two cases, so a stale build is reused silently: (1) `frontend/.env*` files (for example `BACKEND_URL` in `.env.local`, which Next loads at build time) are not build inputs; (2) a source file edited while `next build` runs ends up older than `.next/BUILD_ID`. Open point from the README review, 2026-12-09 (`.logs/yvonne/issues.md`).

**Approach:** `serve.mjs` records a snapshot of the inputs in the stamp before it starts `next build`: the newest input mtime and a hash of the frontend `.env*` files (except `*.example`). `staleReason` rebuilds when an input is newer than the snapshot (or than `BUILD_ID`, whichever is older), or when the `.env*` hash differs from the stamp. A stamp-less build counts as built with no `.env*` files.

</frozen-after-approval>

## Implementation Notes

- `frontend/e2e/build-state.mjs`: new `snapshot(root, backendUrl)` returns `{ backendUrl, inputsAt, envHash }`. `envHash` is a SHA-256 of the names and contents of the files in `frontend/` that match `.env*` (example files ignored), so an added, changed or removed file is seen even when mtimes don't change. `staleReason` compares inputs against `min(BUILD_ID mtime, stamp.inputsAt)` and returns the new reason `".env files changed"`. A missing stamp is treated as `{}`, so the BACKEND_URL behavior is unchanged: missing stamp means `""`, an unreadable stamp means "BACKEND_URL changed".
- The `.env*` check uses a content hash rather than mtimes, because the frontend root directory can't be an input: Playwright writes `test-results/` there, so its mtime changes on every run.
- `frontend/e2e/serve.mjs`: the stamp is taken before `next build` and written after a successful build.
- `frontend/e2e/build-state.d.mts`: types for `snapshot` and the new reason.
- `frontend/e2e/build-state.test.ts`: 5 new tests (an edit during the build; reuse when everything matches; `.env` added, changed and removed; a stamp-less build with `.env.local`; `.env.example` ignored).
- Verified: lint, Prettier, tsc and Vitest (223 passed). `npx playwright test` passed 39 of 39 twice: the first run rebuilt and wrote the new stamp, and the second reused the build.
- Existing stamps (`{ backendUrl }` only) still work: without `inputsAt` the comparison falls back to `BUILD_ID`, and a missing `envHash` counts as "no `.env*` files".

- After review: `.env*` matching is limited to the four files `next build` loads (`.env`, `.env.local`, `.env.production`, `.env.production.local`). Added 5 tests (`.env` changed during the build, old stamp without `envHash`, `BUILD_ID` as the bound when `inputsAt` is later, unreadable stamp, `.env.development.local` ignored): 15 of 15 in `build-state.test.ts`. README line 162 now says that frontend `.env` files trigger a rebuild, and that `BACKEND_URL` must also be removed from them.

## Review Triage Log

One reviewer (blind hunter), 8 findings:

- **low → patch:** `ENV_FILE` matched more than `next build` loads (`.env.development*`, `.env.local.bak`), which caused needless rebuilds. Now limited to the four production files.
- **medium → patch:** README line 162 didn't mention that `.env` files trigger a rebuild. Updated. Line 208 is still correct: a stamp-less build made with `BACKEND_URL` in the environment is still reused.
- **medium → patch:** the stamp-reading branches had no tests (old stamp, `Math.min`, unreadable stamp, `.env` changed during the build). Added.
- **low → rejected:** with `BACKEND_URL` in `.env.local`, the stamp records `process.env`, not the URL the build used. Reuse is still correct, because the `.env` hash catches any change. A wrong URL in `.env.local` is the user's configuration, and the README now tells the user to remove it. A warning would be new behavior, not a correction.
- **low → rejected:** a corrupt stamp gives the reason `.env files changed` or "BACKEND_URL changed" instead of "stamp unreadable". Either way the build is rebuilt; only the log text is imprecise, and corrupt stamps are rare.
- **low → rejected:** the order in `serve.mjs` (snapshot → build → write) has no test. It's a script of a few lines with a comment, and testing it would mean spawning the build.
- **low → rejected:** `envHash` can throw on a broken symlink, or on a file deleted between the check and the read. That's very rare in `frontend/` and fails loudly.
- **low → rejected:** a CRLF/LF-only change in a `.env` file gives an unnecessary rebuild. It's rare, and the only cost is the time of one rebuild.
