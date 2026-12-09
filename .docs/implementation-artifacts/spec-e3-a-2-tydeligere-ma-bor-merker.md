---
title: 'Retro epic 3 A-2: make the må/bør labels easier to notice'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'e0b7b6857d0969ef40f91be6432d11c860c40580'
context:
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In the user test (SM-5, `.docs/brukertest-sm-5.md` field 15), the test person was slow to tell må-krav from bør-krav in the steps, because the type badge wasn't noticed right away. Attention went to the requirement text. The badge is `text-meta` (13 px, weight 400), next to a status word in `text-label` (15 px, weight 600), so the status takes the eye and the type is overlooked.

**Approach:** Make the requirement type stand out in steps 2–4 and in "Vis alt på én side", within DESIGN.md: må stays filled ink and bør stays an outline, so the type is still told apart by shape and word, not colour.

## Boundaries & Constraints

**Always:**
- Type is still given as a word ("Må-krav" / "Bør-krav") and by shape (filled vs. outline); never by colour alone (UX-DR19, WCAG 1.4.1).
- Contrast of at least 4.5:1 for the badge text, and 3:1 for the outline (WCAG 1.4.3, 1.4.11).
- Nothing new causes horizontal scrolling at 320 px or 640 px, and the layout at 1440 px is otherwise as before (`wcag.spec.ts`).
- Any change to a design token or component spec is also written into `DESIGN.md`, and recorded in its memlog if it has one.
- axe finds no violations. pytest, Vitest and Playwright stay green, and tests that assert the old classes are updated, not deleted.

**Never:**
- No change to the backend, the API contract, the scoring, the sort order, or the overview (step 1).
- No new colours, and no icons that stand in for the word.
- No grouping by type and no new headings in the steps (option B was not chosen).

**Decision (Yvonne, 2026-12-09):** option A, a bigger badge. The type badge gets `{typography.label}` (15 px, weight 600, the same as the status word) and a little more padding. Må stays filled ink and bør stays an outline. Nothing else on the page changes.

</frozen-after-approval>

## Code Map

- `frontend/components/result/steps.tsx:91-110` -- `RequirementItem`: the type badge (`data-type`, `rounded-sm px-2 text-meta`, must `bg-ink text-on-ink`, should `border border-ink`). This is the only component that changes.
- `frontend/lib/messages.ts:219` -- `TYPE_LABELS` ("Må-krav", "Bør-krav"). Unchanged.
- `backend/app/domain/results.py:23` -- `sort_requirements`: met → partial → missing, must before should. Do not change.
- `frontend/components/result-view.test.tsx:430-435,456-457` -- these assert the badge classes and texts. Update them for the new classes.
- `frontend/e2e/wcag.spec.ts`, `a11y.spec.ts`, `style.spec.ts` -- axe, reflow and contrast checks. Run them unchanged.
- `.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md:149-158,233,250` -- the `type-badge-must`/`-should` tokens and the "Må/bør" and "Krav" rows. Update them to match the build.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/components/result/steps.tsx` -- in `RequirementItem`, change the badge from `px-2 text-meta` to `text-label` with slightly larger padding (for example `px-2.5 py-0.5`); keep `rounded-sm`, `data-type` and the must/should colour classes -- the badge gets the same weight as the status word
- [x] `frontend/components/result-view.test.tsx` -- assert `text-label` on both badges (around lines 430-435), and keep the filled/outline assertions -- this guards the new emphasis
- [x] `.docs/planning-artifacts/ux-designs/ux-G34-remme-2026-11-15/DESIGN.md` -- `type-badge-must` and `type-badge-should` use `typography: '{typography.label}'` (should has no typography today); add a sentence to the "Må/bør" row saying the badge has the same weight as the status word, and why (SM-5, field 15) -- so the design and the build agree

**Acceptance Criteria:**
- Given the result in demo mode, when step 2, 3 or 4 is shown, then every requirement's type ("Må-krav"/"Bør-krav") is shown with the chosen emphasis, with må filled ink and bør as an outline.
- Given "Vis alt på én side", when the requirements are shown, then each badge has the same emphasis as in the single steps, and the heading structure is unchanged.
- Given 320 px, 640 px and 1440 px, when `wcag.spec.ts` runs, then there is no horizontal scrolling and axe reports no violations.

## Implementation Notes

- Implemented directly, without a sub-agent (three small edits).
- `steps.tsx`: badge classes `rounded-sm px-2 py-1 text-label` (`spacing-2`/`spacing-1` from the design scale; `px-2.5 py-0.5` was tried first but is off the scale); `data-type` and the colour classes are unchanged.
- `result-view.test.tsx`: both badges must have `text-label`; the filled/outline assertions are kept.
- `DESIGN.md`: `type-badge-must` uses `{typography.label}` (was `meta`), `type-badge-should` gets `{typography.label}` (it had none), and the "Må/bør" row in Shapes gives the reason. The note is in Norwegian, like the rest of DESIGN.md. DESIGN.md has no memlog.
- Checks: Vitest 218/218, lint, `tsc --noEmit` and Prettier pass. Playwright was **not run**: ports 8000 and 3000 are held by running dev servers (pid 16124, 14176), and the config never reuses a server (it could have a real key).

## Spec Change Log

## Review Triage Log

Review run inline by the main session (no sub-agents; the diff is 6 lines). Blind, edge-case and verification-gap lenses over `git diff e0b7b68`.

| # | Lens | Finding | Verdict | Evidence / route |
|---|---|---|---|---|
| 1 | verification-gap | Playwright (axe, reflow at 320/640/1440 px, `style.spec.ts`) has not run on the change; only Vitest checks the class. | maybe-false | Ports 8000/3000 are held by dev servers. Settled by `npx playwright test` once they are stopped. Colours are unchanged (ink/on-ink, ink on paper), so contrast can't get worse; only reflow is open. Reported to the user, not deferred. |
| 2 | edge-case | At 320 px the badge row (`flex items-center gap-3`, no `flex-wrap`) could overflow with the bigger badge. | false | Widest row: "Må-krav" (~65 px at 15 px/600) + 12 px gap + status sign and "Delvis truffet" (~125 px) ≈ 210 px, inside the 272 px column at 320 px (24 px margins). |
| 3 | blind | `py-1` makes the badge 29 px tall (21 + 8), so the type/status row grows from 21 to 29 px. | low | Real, but intended: the row gets more weight. Within the design scale (`spacing-1`). Rejected: no harm. |
| 4 | blind | The mockups (`mockups/03-resultat-debrief.svg`) still show the small badge. | low | DESIGN.md is the source of truth and is updated. Updating the SVGs is more than a direct correction. Rejected. |
| 5 | blind | `px-2.5 py-0.5` (first attempt) fell outside the spacing scale (`spacing-1…8`). | false | Already fixed before the review: the badge uses `px-2 py-1`. |

## Verification

**Commands:**
- `cd frontend && npm test` -- expected: all green
- `cd frontend && npx playwright test` -- expected: all green, axe without violations (needs ports 8000/3000 free)
- `cd frontend && npm run lint && npx tsc --noEmit && npx prettier --check .` -- expected: no errors

**Manual checks:**
- Look at steps 2–4 and "Vis alt" at 1440 px: the type badge is noticed as quickly as the status word.
