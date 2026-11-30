# Deferred work

- source_spec: `.docs/implementation-artifacts/spec-3-2-kjoreskript-og-rapport-for-testsettet.md`
  summary: `commit_info()` i `backend/scripts/run_testset.py` har ingen test for ren tre, ucommittede endringer og `ukjent`.
  evidence: ingen test i `backend/tests/` nevner `commit_info` eller «ucommittede» (verification-gap-review 2026-11-30); en invertert `if dirty` ville bestått alle tester.
