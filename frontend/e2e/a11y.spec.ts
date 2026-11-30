import type { Locator, Page } from "@playwright/test";

import {
  ANALYSE,
  ANALYSING,
  ANALYSIS_FAILED,
  BACK_TO_INPUT,
  BACK_TO_OVERVIEW,
  CLOSING_HEADING,
  DEMO_MARGIN_LINE,
  DEMO_REQUIRES_KEY,
  EDIT,
  EDIT_CV_OR_AD,
  GOOD_MATCH_QUESTION,
  GOOD_MATCH_YES,
  NEW_AD,
  NEXT_ANALYSER,
  NEXT_GOOD,
  NEXT_MISSING,
  NEXT_PARTIAL,
  NO_REQUIREMENTS,
  PREV_GOOD,
  SHOW_ALL,
  STATUS_LABELS,
  STEP_ANALYSER,
  STEP_ANNONSE,
  STEP_CV,
  STEP_HEADINGS,
  TEXT_TOO_LONG,
  TOC_LABEL,
  TOC_OVERVIEW,
  USE_EXAMPLE,
  formatPointsLine,
  formatStepPrefix,
} from "@/lib/messages";

import {
  adField,
  analyseButton,
  cvField,
  expect,
  expectNoAxeViolations,
  exampleTexts,
  fulfillAnalyze,
  holdAnalyze,
  mockResult,
  openApp,
  scoreHeading,
  stepper,
  test,
  fillExample,
} from "./fixtures";

const heading1 = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });

/** True when the element sits inside an `aria-live="polite"` region. */
async function inPoliteRegion(locator: Locator): Promise<boolean> {
  return locator.evaluate((element) => element.closest('[aria-live="polite"]') !== null);
}

test.describe("axe, WCAG 2.2 AA", () => {
  test("input view, empty and with the example", async ({ page }) => {
    await openApp(page);
    await expectNoAxeViolations(page);
    await fillExample(page);
    await expectNoAxeViolations(page);
  });

  test("text too long", async ({ page }) => {
    await openApp(page);
    await cvField(page).fill("a".repeat(15001));
    await expect(page.getByText(TEXT_TOO_LONG, { exact: true })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("«Analyserer …», overview, steps 2–4 and «Vis alt på én side»", async ({ page }) => {
    await openApp(page);
    await fillExample(page);
    const { held, release } = await holdAnalyze(page);
    await analyseButton(page).click();
    await held;
    await expect(page.getByRole("button", { name: ANALYSING, exact: true })).toBeDisabled();
    await expectNoAxeViolations(page);
    release();

    await expect(scoreHeading(page)).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: NEXT_GOOD, exact: true }).click();
    await expect(heading1(page, STEP_HEADINGS.met)).toBeFocused();
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: NEXT_PARTIAL, exact: true }).click();
    await expect(heading1(page, STEP_HEADINGS.partial)).toBeFocused();
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: NEXT_MISSING, exact: true }).click();
    await expect(heading1(page, STEP_HEADINGS.missing)).toBeFocused();
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: SHOW_ALL, exact: true }).click();
    await expect(page.getByRole("heading", { name: CLOSING_HEADING, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: STEP_HEADINGS.met })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("messages: no requirements, analysis failed, demo needs key", async ({ page }) => {
    await openApp(page);
    await fillExample(page);

    await fulfillAnalyze(page, { outcome: "no_requirements" });
    await analyseButton(page).click();
    await expect(page.getByText(NO_REQUIREMENTS, { exact: true })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.unroute("**/api/analyze");
    await fulfillAnalyze(page, {}, 500);
    await analyseButton(page).click();
    await expect(page.getByText(ANALYSIS_FAILED, { exact: true })).toBeVisible();
    await expectNoAxeViolations(page);

    // FR-17 through the real backend: one character changed in the ad.
    await page.unroute("**/api/analyze");
    await stepper(page)
      .getByRole("button", { name: `${formatStepPrefix(2)}${STEP_ANNONSE}`, exact: true })
      .click();
    const annonse = await adField(page).inputValue();
    await adField(page).fill(`${annonse.slice(0, -1)}${annonse.endsWith("x") ? "y" : "x"}`);
    await page.getByRole("button", { name: NEXT_ANALYSER, exact: true }).click();
    await analyseButton(page).click();
    await expect(page.getByText(DEMO_REQUIRES_KEY, { exact: true })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("Good-match block, before and after «Ja»", async ({ page }) => {
    await openApp(page);
    await fillExample(page);
    await fulfillAnalyze(page, mockResult({ show_good_match: true }));
    await analyseButton(page).click();
    await expect(
      page.getByRole("heading", { name: GOOD_MATCH_QUESTION, exact: true }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: GOOD_MATCH_YES, exact: true }).click();
    await expect(page.getByRole("button", { name: NEW_AD, exact: true })).toBeFocused();
    await expectNoAxeViolations(page);
  });
});

test("stepper items have unique names; only the main button is named «Analyser»", async ({
  page,
}) => {
  await openApp(page);
  await fillExample(page);
  await stepper(page)
    .getByRole("button", { name: `${formatStepPrefix(1)}${STEP_CV}`, exact: true })
    .click();
  await expect(cvField(page)).toBeFocused();

  const step3 = stepper(page).getByRole("button", { name: "Steg 3: Analyser", exact: true });
  await expect(step3).toBeVisible();
  await expect(step3).toHaveAccessibleName(`${formatStepPrefix(3)}${STEP_ANALYSER}`);
  await expect(
    stepper(page).getByRole("button", { name: "Steg 2: Annonse", exact: true }),
  ).toBeVisible();
  const current = stepper(page).locator('[aria-current="step"]');
  await expect(current).toHaveCount(1);
  await expect(current).toContainText(STEP_CV);

  const exact = page.getByRole("button", { name: ANALYSE, exact: true });
  await expect(exact).toHaveCount(1);
  expect(
    await stepper(page)
      .locator("button")
      .evaluateAll((b) => b.length),
  ).toBe(2);
  expect(await exact.evaluate((el) => el.closest("ol") === null)).toBe(true);
  // The visible label is still part of the name (WCAG 2.5.3).
  await expect(step3).toContainText(STEP_ANALYSER);
  expect(STEP_ANNONSE).toBe("Annonse");
});

test("live regions, decorative elements and the points line", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  const { held, release } = await holdAnalyze(page);
  await analyseButton(page).click();
  await held;
  const announcement = page.locator("p.sr-only", { hasText: ANALYSING });
  await expect(announcement).toHaveCount(1);
  expect(await inPoliteRegion(announcement)).toBe(true);
  release();

  const score = scoreHeading(page);
  await expect(score).toBeVisible();
  expect(await inPoliteRegion(score)).toBe(true);
  await expect(page.getByTestId("score-strip")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByText(DEMO_MARGIN_LINE, { exact: true })).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await expect(page.getByText(formatPointsLine(7.5, 12), { exact: true })).toBeVisible();
  expect(formatPointsLine(7.5, 12)).toBe("7,5 av 12 poeng");

  // A message lands in the same live region as «Analyserer …».
  await page.getByRole("button", { name: BACK_TO_INPUT, exact: true }).click();
  await fulfillAnalyze(page, { outcome: "no_requirements" });
  await page
    .getByRole("button", { name: `${formatStepPrefix(3)}${STEP_ANALYSER}`, exact: true })
    .click();
  await analyseButton(page).click();
  const message = page.getByText(NO_REQUIREMENTS, { exact: true });
  await expect(message).toBeVisible();
  expect(await inPoliteRegion(message)).toBe(true);
});

/** Presses Tab until the locator has focus; fails after `max` presses. */
async function tabTo(page: Page, target: Locator, max = 60) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

test("keyboard only: from page load to the closing and back to input", async ({ page }) => {
  await openApp(page);
  const example = await exampleTexts(page);

  // «Bruk eksempel» with Space, «Analyser» with Enter.
  await tabTo(page, page.getByRole("button", { name: USE_EXAMPLE, exact: true }));
  await page.keyboard.press("Space");
  await expect(analyseButton(page)).toBeEnabled();
  await expect(stepper(page).locator('[aria-current="step"]')).toContainText(STEP_ANALYSER);
  await tabTo(page, analyseButton(page));
  await page.keyboard.press("Enter");

  const score = scoreHeading(page);
  await expect(score).toBeFocused();
  const toc = page.getByRole("navigation", { name: TOC_LABEL, exact: true });
  await expect(toc.locator('[aria-current="step"]')).toContainText(TOC_OVERVIEW);

  await tabTo(page, page.getByRole("link", { name: NEXT_GOOD, exact: true }));
  await page.keyboard.press("Enter");
  await expect(heading1(page, STEP_HEADINGS.met)).toBeFocused();
  await expect(toc.locator('[aria-current="step"]')).toContainText(STATUS_LABELS.met);

  await tabTo(page, page.getByRole("link", { name: NEXT_PARTIAL, exact: true }));
  await page.keyboard.press("Enter");
  await expect(heading1(page, STEP_HEADINGS.partial)).toBeFocused();
  await expect(toc.locator('[aria-current="step"]')).toContainText(STATUS_LABELS.partial);

  // «Forrige» moves focus to the heading too.
  await tabTo(page, page.getByRole("link", { name: PREV_GOOD, exact: true }));
  await page.keyboard.press("Enter");
  await expect(heading1(page, STEP_HEADINGS.met)).toBeFocused();
  await tabTo(page, page.getByRole("link", { name: NEXT_PARTIAL, exact: true }));
  await page.keyboard.press("Enter");
  await expect(heading1(page, STEP_HEADINGS.partial)).toBeFocused();

  await tabTo(page, page.getByRole("link", { name: NEXT_MISSING, exact: true }));
  await page.keyboard.press("Enter");
  await expect(heading1(page, STEP_HEADINGS.missing)).toBeFocused();
  await expect(toc.locator('[aria-current="step"]')).toContainText(STATUS_LABELS.missing);
  await expect(page.getByRole("heading", { name: CLOSING_HEADING, exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: BACK_TO_OVERVIEW, exact: true })).toBeVisible();

  await tabTo(page, page.getByRole("button", { name: EDIT_CV_OR_AD, exact: true }));
  await page.keyboard.press("Enter");
  await expect(cvField(page)).toBeFocused();
  await expect(cvField(page)).toHaveValue(example.cv);

  // Through the wizard again, still by keyboard only.
  await tabTo(page, page.getByRole("button", { name: EDIT, exact: true }));
  await page.keyboard.press("Enter");
  await expect(adField(page)).toBeFocused();
  await expect(adField(page)).toHaveValue(example.annonse);
  await tabTo(page, page.getByRole("button", { name: NEXT_ANALYSER, exact: true }));
  await page.keyboard.press("Enter");
  await expect(analyseButton(page)).toBeEnabled();
});
