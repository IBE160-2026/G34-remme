---
title: 'Story 1.7: Trinnvis gjennomgang'
type: 'feature'
created: '2026-11-29'
baseline_revision: '47582e79250574bf5eabce145cb1a205cc5110eb'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/EXPERIENCE.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The result page shows only the overview (step 1 of 4). The TOC links (`#oversikt`, `#bra`, `#tydeligere`, `#mangler`), the distribution rows and «Neste: Dette er bra» only change the hash; nothing renders steps 2–4, so the user never sees the quotes and hints per requirement, cannot step forward/back, and «Vis alt på én side» does not exist.

**Approach:** Make the hash the router of `ResultView`: it reads `window.location.hash` on mount and on every `hashchange` and renders the overview, one of the three steps, or all four stacked (`#alt`). Steps 2–4 list the requirements filtered by status in response order, each with type badge, status sign and word, serif text, quote and/or «Forbedringshint». Steps get «Forrige»/«Neste» links, step 4 gets the closing. The TOC marks the active view and becomes sticky; a left-margin link toggles «Vis alt på én side» / «Vis ett trinn om gangen». Navigation is plain `<a href="#…">`, so browser back/forward works for free.

## Boundaries & Constraints

**Always:**
- All Norwegian text in `frontend/lib/messages.ts`; no `!`, no emoji. Fixed texts (exact): headings «Dette er bra.», «Dette kan bli tydeligere.», «Dette mangler.»; ledes «Sitatene viser hvor i CV-en det står, ordrett.», «Erfaringen finnes, men er ikke formulert tydelig opp mot kravet.», «Her fant appen ikke belegg i CV-en. Den foreslår aldri å legge til erfaring du ikke har.»; empty step «Ingen krav i dette trinnet.»; type badges «Må-krav», «Bør-krav»; status words «Truffet», «Delvis truffet», «Mangler»; quote label «Sitat fra CV-en»; hint label «Forbedringshint»; `DOWNGRADED_HINT` «Fant ikke belegg i CV-en for dette kravet»; nav «Forrige: Oversikt», «Neste: Dette kan bli tydeligere», «Forrige: Dette er bra», «Neste: Dette mangler», «Forrige: Dette kan bli tydeligere», «Tilbake til oversikten», «Endre CV eller annonse» (no arrow); closing «Ferdig med gjennomgangen.» and «Rediger CV-en i ditt eget verktøy, og lim den inn på nytt med «Endre CV eller annonse». Annonsen står der fortsatt så lenge fanen er åpen.»; «Vis alt på én side», «Vis ett trinn om gangen»; `formatStepProgress(n)` → «Trinn N av 4» (keep `STEP_PROGRESS_1` equal to `formatStepProgress(1)`).
- **Routing:** view = `oversikt | bra | tydeligere | mangler | alt` from `window.location.hash`; any other or empty hash → overview (hash left as is). Read on mount and on `hashchange` (listener removed on unmount). Home keeps setting `#oversikt` via `replaceState` on result and clearing it on back; no other history writes in code — navigation is `<a href>` so each click adds a history entry and back/forward fire `hashchange`.
- **Focus:** on mount the score `h1` is focused (unchanged). On every later `hashchange`, focus the heading of the new view: the score `h1` for `oversikt`/`alt`, the step heading for a step. Step headings are `h1 tabIndex={-1}` in single-step view (serif `text-display`, `w-fit`, same `FOCUS_RING`); in `#alt` they are `h2` and the score stays the only `h1`.
- **Step view (2–4):** heading, lede (serif `text-lede`), then `result.requirements.filter(r => r.status === S)` in response order as a `<ul>` with `border-rule` hairlines between items; empty list → the empty sentence instead. Then the nav row and the dots «Trinn N av 4» (dots 1..N filled, aria-hidden). Step 2: secondary «Forrige: Oversikt» `#oversikt` + primary «Neste: Dette kan bli tydeligere» `#tydeligere`; step 3: «Forrige: Dette er bra» `#bra` + «Neste: Dette mangler» `#mangler`; step 4: no «Neste»; after the list the closing: «Ferdig med gjennomgangen.» (serif `text-title`, h2), the closing text, primary `<button>` «Endre CV eller annonse» calling `onBack`, secondary links «Forrige: Dette kan bli tydeligere» `#tydeligere` and «Tilbake til oversikten» `#oversikt`, then «Trinn 4 av 4». Links styled with `buttonVariants({variant})`.
- **Requirement item:** row with type badge (`must`: `bg-ink text-on-ink`; `should`: `border border-ink text-ink` transparent; both `rounded-sm px-2 text-meta`), `StatusSign` and status word (`text-label` in `text-status-*`); requirement `text` in serif `text-title`; for `met`/`partial` with non-null `quote`: label «Sitat fra CV-en» (`text-meta text-ink-muted`) and the quote as italic serif `text-quote` via `formatQuote`, wrapped in a `bg-highlight` span (`box-decoration-clone`); for `partial`/`missing`: label «Forbedringshint» (`text-label` in status colour) and the hint (`text-body`) — `DOWNGRADED_HINT` when `downgraded` is true regardless of `hint`, otherwise `hint`; block omitted when not downgraded and `hint` is null. No cards, shadows or coloured backgrounds besides the quote highlight.
- **Overview** unchanged except: rendered only when view is `oversikt` (or as the first part of `alt`); «Neste: Dette er bra» and dots hidden in `#alt`. The demo badge stays over the score; the margin line shows on every view.
- **`#alt`:** overview, then the three steps (h2 headings, ledes, lists) in order bra, tydeligere, mangler, then the closing. No Forrige/Neste/dots in `#alt` except the closing's own buttons.
- **TOC:** active item follows the view (`bg-toc-active` + `aria-current="step"` on exactly that link; none in `#alt`). Below the list, before «← Endre CV eller annonse», a clay underlined link «Vis alt på én side» (`#alt`), or «Vis ett trinn om gangen» (`#oversikt`) when the view is `alt`. The left-margin wrapper is `sticky top-6 self-start` so the TOC follows scrolling.
- `isAnalysisResult` additionally checks each requirement's `quote` and `hint` are string|null (failure → `analysis_failed`).
- Files keep LF line endings; Prettier must pass.

**Never:** No backend, OpenAPI or generated-type changes. No arithmetic, counting, sorting or threshold checks on result data (filtering by `status` with preserved order is the only allowed operation; dots/step numbers are constants per view). No Good-match question or «Analyser ny annonse» (story 1.8). No Playwright/axe suite (story 1.9). No layout below 1280 px. No `console.*`, no storage of the result, no `pushState` in code. Never modify `sprint-status.yaml`. Never read or print `.env`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Step via hash | result, `hashchange` to `#bra` | «Dette er bra.» h1 focused, 4 met reqs in response order with badges and quotes, TOC «Dette er bra» has `aria-current="step"`, «Trinn 2 av 4» | No error expected |
| Partial step | `#tydeligere` | partial reqs with quote and «Forbedringshint» + hint | No error expected |
| Missing + downgraded | `#mangler`, one req `downgraded: true, hint: null` | that req shows «Fant ikke belegg i CV-en for dette kravet»; closing, three closing buttons, no «Neste» | No error expected |
| Empty step | `counts.partial.total: 0`, no partial reqs, `#tydeligere` | heading + «Ingen krav i dette trinnet.», Forrige/Neste present | No error expected |
| Unknown hash | `#foo` or empty | overview, «Oversikt» active | No error expected |
| Back/forward | `hashchange` from `#mangler` back to `#tydeligere` | step 3 shown, heading focused, TOC follows | No error expected |
| All on one page | `#alt` | overview + three steps + closing stacked, one h1, link reads «Vis ett trinn om gangen» → `#oversikt`, no TOC item `aria-current` | No error expected |
| Closing back | click «Endre CV eller annonse» in step 4 | `onBack` called (input, step 1 open, fields restored, hash cleared — existing Home behaviour) | No error expected |
| Bad nested field | requirement `quote: 5` | input view with «Klarte ikke å analysere, prøv igjen» | Rejected in `analyze()` |

</intent-contract>

## Code Map

- `frontend/components/result-view.tsx` -- `ResultView` (overview, focus-on-mount via `scoreRef`), `STATUSES`, `STATUS_HASHES`, `FOCUS_RING`, `Toc` (hard-coded `active = index === 0` → derive from view; add «Vis alt» link), `OverviewDot`, exported `StatusSign` (reuse per requirement), `ScoreStrip`, `Sidenotes` (stay on every view). Overview «Neste» link + dots block → extract a `StepProgress` component. Add view routing, `StepView`, `RequirementItem`, `Closing`; split into `components/result/*` if the file grows too large.
- `frontend/components/home.tsx` -- `RESULT_HASH`, `clearHash`, `runAnalysis` (`replaceState(#oversikt)` after `setState`), `backToInput`; result `<main>` grid `items-start` (needed for sticky). Expected unchanged; touch only if wiring requires it.
- `frontend/lib/messages.ts` -- `STATUS_LABELS`, `NEXT_GOOD`, `STEP_PROGRESS_1`, `formatQuote`, `RequirementStatus`, `Requirement` type alias. Add all texts listed in Boundaries.
- `frontend/lib/api/client.ts` -- `isAnalysisResult` requirement check: add `quote`/`hint` string|null.
- `frontend/components/ui/button.tsx` -- `buttonVariants` `primary` / `secondary`.
- `frontend/app/globals.css` -- tokens `highlight`, `toc-active`, `status-*`, `clay`, `rule`, `on-ink`, `text-display|headline|lede|title|quote|body|label|meta`. No new tokens.
- `frontend/components/result-view.test.tsx` -- `req()` helper and `EXAMPLE` fixture (8 reqs, one downgraded with `hint: null`), `renderView`; existing TOC test asserts only «Oversikt» active — keep valid for the default hash.
- `frontend/components/home.test.tsx`, `lib/api/client.test.ts`, `lib/messages.test.ts` -- existing patterns (fetch stub by URL, `sessionStorage.clear()`, no-`!` checks).
- `backend/app/fixtures/example/response.json` -- demo data: 8 requirements, met/partial/missing, one fabricated quote (downgraded). Read-only.
- `.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/mockups/03-resultat-debrief.svg` -- visual reference for steps 2–4, closing and «Vis alt» (spec text wins).

## Tasks & Acceptance

**Execution:**
- `frontend/lib/messages.ts` -- add step headings/ledes/empty text, type labels, status words, quote/hint labels, `DOWNGRADED_HINT`, nav labels, closing texts, show-all labels, `formatStepProgress` -- single text source.
- `frontend/lib/api/client.ts` -- check `quote`/`hint` string|null -- steps read them.
- `frontend/components/result-view.tsx` -- hash routing with `hashchange`, focus on view change, step views, requirement items, closing, `#alt`, active TOC, sticky margin, show-all link -- all ACs of story 1.7.
- `frontend/components/result-view.test.tsx`, `lib/messages.test.ts`, `lib/api/client.test.ts` -- one test per I/O matrix row plus: response order preserved within a step (must before should as received), type badge and status word per item, quote only for met/partial, hint only for partial/missing, step 2/3 link labels and hrefs, step 4 has no «Neste», focus moves to step heading on `hashchange`, listener removed on unmount, all new strings without `!`.

**Acceptance Criteria:**
- Given a result and hash `#bra`, `#tydeligere` or `#mangler`, when the view renders, then exactly the requirements with that status appear in response order, and the TOC marks that step with `toc-active` and `aria-current="step"`.
- Given any step, when «Neste: …» or «Forrige: …» is followed, then the hash changes, the new step shows and its heading has focus.
- Given `#alt`, when the page renders, then all four parts are stacked with the closing last, the toggle reads «Vis ett trinn om gangen» and links to `#oversikt`.
- Given the verification commands, when they run, then all pass.

## Spec Change Log

## Review Triage Log

### 2026-11-29 — Review pass
- verdicts: 25 findings — high 0, medium 0, low 17, false 8, maybe-false 0
- findings:
  - `[low]` `[patch]` (verification-gap) Status guards in `RequirementItem` (no quote on missing, no hint on met) never exercised by fixtures — tests added with a quote on a missing and a hint on a met requirement.
  - `[low]` `[patch]` (verification-gap) Dot fill rule 1..N not asserted — `#tydeligere` test now checks `[filled, filled, filled, empty]`.
  - `[false]` `[reject]` (blind) Links in `#alt` (TOC, rows, closing) leave stacked mode — the AC requires a TOC/row click to show the step the hash points to; `#alt` exits by design.
  - `[low]` `[reject]` (blind) Closing shows «Forrige: Dette kan bli tydeligere» in `#alt` — recorded decision (Design Notes: same closing in both modes); hiding it adds a branch for a cosmetic gain.
  - `[false]` `[reject]` (blind) Stale step hash makes a new analysis open mid-review — `runAnalysis` calls `replaceState(#oversikt)` synchronously after `setState`, before `ResultView` mounts and reads the hash.
  - `[low]` `[reject]` (blind) Hash strings duplicated across files — developer-only; routes are fixed by AR16, and a refactor adds surface without a named caller that diverges.
  - `[low]` `[reject]` (blind) `CLOSING_TEXT` repeats the button label literally — the AC fixes both texts verbatim; interpolation changes nothing visible.
  - `[low]` `[reject]` (blind) «4» hard-coded in `formatStepProgress` and `StepProgress` — the four-step structure is fixed by UX; a constant adds surface for no named harm.
  - `[low]` `[patch]` (blind) No «missing quote» client test — row added to the `analysis_failed` table (null quote/hint already pass in existing valid fixtures).
  - `[low]` `[patch]` (blind) Leftover `export { StatusSign }` re-export with no importer — removed.
  - `[false]` `[reject]` (blind) `readView` in the `useState` initializer risks a hydration mismatch — `ResultView` only renders after a client-side analysis (Home starts in `input`), so it is never server-rendered.
  - `[low]` `[reject]` (blind) Step tests assert Tailwind classes — same pattern accepted in story 1.6; visual tokens are part of the spec.
  - `[low]` `[patch]` (blind) Unmount test does not compare handler references — now spies on add/remove and asserts the same function.
  - `[low]` `[reject]` (blind) No current-location indicator in `#alt` — the hash names no step there; the spec says no `aria-current` in `#alt`, and the toggle label states the mode.
  - `[low]` `[reject]` (edge-case) Browser Back on the input view walks through stale step hashes — accepted in Design Notes; a Home-level listener adds state for a rare path, and a reload clears it.
  - `[false]` `[reject]` (edge-case) `#alt` closing/TOC links exit stacked mode — same refutation as the blind row.
  - `[low]` `[reject]` (edge-case) Sticky margin taller than a short viewport — layout targets ≥ 1280 px; the margin is about 350 px high.
  - `[false]` `[reject]` (edge-case) `#Bra` / encoded hashes fall back to the overview — that is the AC («en ukjent hash viser oversikten»).
  - `[low]` `[patch]` (intent-alignment) Distribution rows and «Neste: Dette er bra» never clicked in tests — click tests added that assert focus on the step heading.
  - `[low]` `[reject]` (intent-alignment) Real history back/forward not exercised in jsdom — covered by the browser check after this run.
  - `[low]` `[reject]` (intent-alignment) Sticky TOC checked only via classes — browser check after this run; story 1.9 adds Playwright.
  - `[low]` `[reject]` (intent-alignment) Visual criteria checked through classes — same browser check.
  - `[false]` `[reject]` (intent-alignment) «reads the hash on mount» exercises an unreachable surface — it is a unit test of `ResultView`'s contract, not a defect.
  - `[false]` `[reject]` (intent-alignment) Must-before-should not guaranteed on screen — the backend sorts must before should within each status (stable sort in the pipeline), so preserving order delivers it.
  - `[false]` `[reject]` (intent-alignment) Extra scope (client check, component split) — both come from the spec and serve the steps that read `quote`/`hint`.

## Design Notes

- **Texts without a PRD source** (decided here): the three ledes, «Ingen krav i dette trinnet.», «Sitat fra CV-en» (from mockup 03). Ledes avoid numbers so the frontend never phrases counts beyond what the TOC already shows.
- **Hash as router, links as navigation:** keeping every control an `<a href="#…">` means one code path (`hashchange`) serves TOC, distribution rows, Forrige/Neste and browser back/forward. Focus follows on every `hashchange` (not only Forrige/Neste) — simpler, and moving focus to the new heading also suits TOC and history navigation.
- **History after back to input:** `backToInput` clears only the current entry; older `#bra` entries stay in history. Pressing browser Back on the input view changes the hash but nothing renders it (ResultView is unmounted) — acceptable; a reload clears the hash anyway (AD-15).
- **`#alt` and the closing:** the closing keeps its three buttons in `#alt` so step 4 looks the same in both modes; the links lead into single-step views.

## Verification

**Commands:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- expected: no errors.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- expected: all pass (backend unchanged).
- `cd backend && uv run python scripts/export_openapi.py && cd ../frontend && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- expected: clean.

**Manual checks:**
- Demo backend (`ANTHROPIC_API_KEY=` `uv run fastapi dev` on 8000) + `npm run dev`; «Bruk eksempel» → «Analyser» → overview → «Neste» through steps 2–4 with quotes, hints and the downgraded hint → closing → browser Back → TOC click → «Vis alt på én side». No console errors. Stop both servers.

## Auto Run Result

Status: done

**Summary:** The hash now routes the result page. `ResultView` reads `window.location.hash` on mount and on every `hashchange` and shows the overview, one of the steps «Dette er bra.», «Dette kan bli tydeligere.», «Dette mangler.», or everything stacked (`#alt`); unknown or empty hashes show the overview. Each step lists the requirements with its status in response order, with type badge, status sign and word, serif text, quote with highlight and/or «Forbedringshint» (downgraded → «Fant ikke belegg i CV-en for dette kravet»). Steps 2–3 have Forrige/Neste and «Trinn N av 4»; step 4 ends with «Ferdig med gjennomgangen.» and its three buttons. The heading of the new view takes focus on every hash change. The TOC marks the active view (`toc-active`, `aria-current="step"`), is sticky, and toggles «Vis alt på én side» / «Vis ett trinn om gangen». TOC links, distribution rows and «Neste: Dette er bra» are now real navigation, and browser back/forward work.

**Files:**
- `frontend/components/result-view.tsx` -- hash routing, focus on view change, overview component, active TOC, show-all toggle, sticky margin.
- `frontend/components/result/steps.tsx` (new) -- `StepSection`, `RequirementItem`, `Closing`, `StepView`.
- `frontend/components/result/shared.tsx` (new) -- `FOCUS_RING`, `STATUSES`, `STATUS_HASHES`, `StatusSign`, `StepProgress`.
- `frontend/lib/messages.ts` (+ test) -- step texts, labels, closing, `formatStepProgress`.
- `frontend/lib/api/client.ts` (+ test) -- `quote`/`hint` string|null check.
- `frontend/components/result-view.test.tsx`, `home.test.tsx` -- step, routing, focus, `#alt` and closing tests.

**Review findings:** 25 findings (high 0, medium 0, low 17, false 8). Patches applied (all low): tests for the quote/hint status guards, the dot fill rule, clicks on a distribution row and «Neste: Dette er bra», handler identity on unmount, a missing-quote client case; removed the unused `StatusSign` re-export. Deferred: none. Rejected, with reasons in the Review Triage Log: closing «Forrige» in `#alt`, duplicated hash strings, literal label in `CLOSING_TEXT`, hard-coded 4, class-coupled tests, no `aria-current` in `#alt`, stale history entries after back to input, sticky margin on short viewports, real history/sticky/visuals only in jsdom (browser check follows); false: `#alt` links leaving stacked mode (two layers), stale hash at new analysis, hydration mismatch, hash case, mount-with-step-hash test, must-before-should, extra scope.

**Follow-up review recommendation:** false. Patched entries by verdict: high 0, medium 0, low 6.

**Verification:**
- `cd frontend && npm ci && npm run lint && npx prettier --check . && npx tsc --noEmit && npm test && npm run build` -- clean; 184 Vitest tests in 9 files.
- `cd backend && ANTHROPIC_API_KEY= uv run pytest -q` -- 284 passed.
- `uv run python scripts/export_openapi.py && npm run gen:api && git diff --exit-code lib/api/openapi.json lib/api/types.gen.ts` -- clean.
- Matrix audit: every I/O matrix row has a passing test in `components/result-view.test.tsx`, `components/home.test.tsx` or `lib/api/client.test.ts`.
- Orchestrator fix during verification: the stacked wrapper used `gap-9` (outside the DESIGN.md spacing scale); changed to `gap-7`.

**Residual risks:**
- Real browser history, sticky scrolling and visual details are only checked through jsdom and classes; the browser check follows as a separate step.
- Older step entries stay in history after «Endre CV eller annonse»; Back on the input view changes only the hash.
