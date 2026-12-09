---
title: 'Input wizard: reached step follows cleared fields, outcome message clears on edit'
type: 'bugfix'
created: '2026-12-09'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Two open points from stories 1.4 and 1.5, listed under «Kjente begrensninger» in the README. (1) When a field is cleared after a later step was reached, the wizard still counts that later step as reached. The user can then leave the blank step from the stepper or «Endre», and the collapsed row shows an empty first line. This goes against EXPERIENCE.md: only finished steps are clickable. (2) An outcome message («Ingen krav funnet …», «Klarte ikke å analysere …», «Ekte analyse krever API-nøkkel …») stays on screen after the user edits a field, until the next «Analyser».

**Approach:** (1) The wizard caps the reached step at the first step whose field is blank, so the steps after a cleared field become upcoming again and return when the field is filled. (2) Editing a field, or «Bruk eksempel», clears the outcome message: the wizard reports the edit, and `Home` leaves the message phase. Then remove both points from «Kjente begrensninger» in the README.

</frozen-after-approval>

## Implementation Notes

- `frontend/components/input-wizard.tsx`:
  - The state `reached` is renamed `furthest`, meaning the furthest step the user has opened.
  - What the stepper and the rows use is `reached = min(furthest, initialStep(fields))`. It's derived on every render, so it follows the fields both ways: a cleared field makes the later steps upcoming, and filling it brings them back.
  - The open step can't be past the first blank field, because only an open field can be edited.
  - New prop `onEdit`, called from `changeField` and `applyExample`.
- `frontend/components/home.tsx`: `dismissMessage` moves the state from `message` to `{ phase: "input" }`, without `startAtCv` or `newAd`. The wizard stays mounted, so focus and the open step are unchanged.
- Tests:
  - `input-wizard.test.tsx`: clearing and refilling the CV, clearing the ad, and `onEdit` from typing and from «Bruk eksempel».
  - `home.test.tsx`: the message disappears on edit.
  - The three new tests fail on the old code. The «Bruk eksempel» test in demo mode also failed there, but only as a knock-on effect of the `onEdit` test timing out.
- `README.md`: both points are removed from «Kjente begrensninger» › Grensesnittet.
- Verified: lint, tsc, Vitest 230/230, Playwright 39/39, and Prettier on the tracked code. `npx prettier --check .` warns only about `frontend/.impeccable/hook.cache.json`. That file is the design hook's local cache: it's excluded in `.git/info/exclude`, so it won't exist in a fresh clone.

- After review: the hint «Neste steg: én stillingsannonse.» is shown only when the ad is blank. The `startAtCv` doc comment is updated. The tests also check that «Analyser» is disabled, the ad is kept in storage, step 2 stays the open step, and opening a step does not clear the message. They select steps by name, not by position. Vitest 230/230, Playwright 39/39.

## Review Triage Log

One reviewer (blind hunter), 9 findings:

- **low → patch:** the `startAtCv` doc comment said reached steps stay reachable. Updated.
- **medium → patch:** with the CV cleared, the ad step shows as upcoming with the hint «Neste steg: én stillingsannonse.», even though the ad is kept. The hint is now shown only when the ad is blank. The ad itself is hidden until the CV is filled again, which matches the rule that only finished steps are shown as finished.
- **medium → patch:** nothing tested that opening a step keeps the message. The Home test now opens step 2 from the stepper and checks that the message is still there before typing.
- **low → patch:** tests selected «Endre» by position. They now open steps by name from the stepper.
- **low → patch:** missing state checks (open step after clearing the ad, «Analyser» disabled, the ad kept in storage). Added.
- **low → rejected:** if «Bruk eksempel» resolves after «Analyser» was clicked, the edit arrives during the analysis and the outcome message stays. This was already the case before this change: the button is disabled while analyzing, and the local example fetch takes milliseconds, so it's rare.
- **low → rejected:** no Home-level test for «Bruk eksempel» clearing the message. The wizard test covers `onEdit` from the example, and Home handles every edit through the same callback.
- **false:** "`onEdit` runs on every keystroke". It does, but `dismissMessage` returns the same state object outside the message phase, so nothing re-renders.
- **false:** "the README should describe the new behavior". The README doesn't describe the interface flow. The fix is recorded in this spec and in the session log.
