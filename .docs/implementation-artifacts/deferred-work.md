# Deferred work

- source_spec: `.docs/implementation-artifacts/spec-3-2-kjoreskript-og-rapport-for-testsettet.md`
  summary: `commit_info()` i `backend/scripts/run_testset.py` har ingen test for ren tre, ucommittede endringer og `ukjent`.
  evidence: ingen test i `backend/tests/` nevner `commit_info` eller «ucommittede» (verification-gap-review 2026-11-30); en invertert `if dirty` ville bestått alle tester.

- source_spec: `.docs/implementation-artifacts/spec-3-4-tilgjengelighetsrevisjon-etter-wcag-2-2-aa.md`
  summary: Resultatsiden ruller vannrett i vinduer mellom 1280 og 1439 px, fordi det faste gridet (120+240+40+640+40+240+120) er 1440 px bredt; inputsiden tilsvarende mellom 1280 og 1359 px.
  evidence: `frontend/components/home.tsx` RESULT_MAIN/INPUT_MAIN bruker `min-[1280px]:` med fast grid og `px-page-margin`; fantes før story 3.4, og avgjørelsen sier oppsettet fra 1280 px er som før. Rettes ved å heve bruddpunktet til 1440/1360 px eller krympe sidemargen.
  resolved: 2026-12-01 — sidemargen er `spacing-5` opp til 1440 px (`min-[1440px]:px-page-margin`), testet ved 1280, 1366 og 1439 px.
