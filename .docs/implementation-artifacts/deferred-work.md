# Deferred work

- source_spec: `.docs/implementation-artifacts/spec-3-2-kjoreskript-og-rapport-for-testsettet.md`
  summary: `commit_info()` i `backend/scripts/run_testset.py` har ingen test for ren tre, ucommittede endringer og `ukjent`.
  evidence: ingen test i `backend/tests/` nevner `commit_info` eller «ucommittede» (verification-gap-review 2026-11-30); en invertert `if dirty` ville bestått alle tester.
  resolved: 2026-12-09 — fem tester i `backend/tests/test_run_testset.py` (ren tre, endret fil, usporet fil, utenfor repo, uten git); en invertert `if dirty` får tre av dem til å feile.

- source_spec: `.docs/implementation-artifacts/spec-3-4-tilgjengelighetsrevisjon-etter-wcag-2-2-aa.md`
  summary: Resultatsiden ruller vannrett i vinduer mellom 1280 og 1439 px, fordi det faste gridet (120+240+40+640+40+240+120) er 1440 px bredt; inputsiden tilsvarende mellom 1280 og 1359 px.
  evidence: `frontend/components/home.tsx` RESULT_MAIN/INPUT_MAIN bruker `min-[1280px]:` med fast grid og `px-page-margin`; fantes før story 3.4, og avgjørelsen sier oppsettet fra 1280 px er som før. Rettes ved å heve bruddpunktet til 1440/1360 px eller krympe sidemargen.
  resolved: 2026-12-01 — sidemargen er `spacing-5` opp til 1440 px (`min-[1440px]:px-page-margin`), testet ved 1280, 1366 og 1439 px.

- source_spec: `.docs/implementation-artifacts/spec-3-6-readme-for-sensor-og-sluttsjekk.md`
  summary: Sluttsjekken for story 3.6 fra en ny klon (de to siste AC-ene i `epics.md`), ført i `.docs/sluttsjekk-<dato>.md` med hvert steg bestått eller ikke.
  evidence: Skilt ut fra README-spec-en for å holde den under 1 600 tokens (Yvonne, 2026-12-02). Avgjort: Claude gjør det som kan gjøres i en ny klon i en midlertidig mappe (installasjon, pytest, Vitest, Playwright med axe, sjekken av sporede CV-filer, og `docker compose up` med UJ-2 hvis Docker kjører), og Yvonne fører inn resten. Sjekken gjøres nå, uten å vente på 3.5. README lenker til protokollen.
  resolved: 2026-12-02 — gjort i en ny klon, se `.docs/sluttsjekk-2026-12-02.md`. Alle AC-stegene er bestått. Kodestilsjekken feiler på linjeskift på Windows (F-1, åpent punkt).

## Deferred from: code review of ARCHITECTURE-SPINE.md, backend (2026-12-09)

- source_spec: `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md`
  summary: Nothing automated builds the Docker image or runs the compose healthcheck. A change to `backend/Dockerfile`, `.dockerignore` or `docker-compose.yml` that breaks `docker compose up` (for example `app/fixtures` added to `.dockerignore`, which makes `/api/example` return 500) still passes pytest and Playwright.
  evidence: Verification-gap review, 2026-12-09. Playwright starts the backend with `uv run fastapi run`, not from the image, and the repo has no CI. The practical safeguard is a manual `docker compose up --build` with UJ-2 before the hand-in, as in `.docs/sluttsjekk-2026-12-02.md`.

## Deferred from: code review of ARCHITECTURE-SPINE.md, frontend (2026-12-09)

- source_spec: `.docs/planning-artifacts/architecture/architecture-G34-remme-2026-11-16/ARCHITECTURE-SPINE.md`
  summary: No browser test runs the frontend under `next dev`, the mode that `frontend/Dockerfile` (`npm run dev`) and the README's setup without Docker both use. If a Next upgrade changes how `allowedDevOrigins` or `experimental.proxyTimeout` work in dev mode, the page can stop hydrating, or the 75 s limit can change, while every test still passes.
  evidence: Verification-gap review, 2026-12-09. `next.config.test.ts` checks only the config values. Both Playwright suites use `e2e/serve.mjs` (`next build` + `next start`). Closing the gap needs a dev-mode Playwright project or a Docker smoke test. Until then: check `docker compose up --build` and `npm run dev` by hand when Next is upgraded.
