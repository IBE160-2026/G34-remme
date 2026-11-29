# Deferred Work

- source_spec: `.docs/implementation-artifacts/spec-1-1-skjelett-som-starter-i-demomodus.md`
  summary: Add automated tests for the `/readme` page (README found via `README_PATH`, and the missing-file fallback «Fant ikke README-filen.»).
  evidence: Verification-gap review found that no test renders `ReadmePage`; testing an async server component under Vitest/jsdom needs extra setup. It was checked by hand during the Docker run (story 1.1).

## Deferred from: code review of spec-1-1-skjelett-som-starter-i-demomodus (2026-11-29)

- `DemoBanner` mounted in `RootLayout` is not verified by any test. Removing `<DemoBanner />` from `frontend/app/layout.tsx` leaves the suite green. Cover it in the Playwright e2e story (1.9) rather than rendering `<html>/<body>` under jsdom.
