import {
  CLOSING_HEADING,
  CV_KEPT,
  DEMO_BANNER_TEXT,
  DOWNGRADED_HINT,
  EDIT_CV_OR_AD,
  EXAMPLE_BADGE,
  GOOD_MATCH_QUESTION,
  GOOD_MATCH_YES,
  HINT_LABEL,
  NEW_AD,
  NEXT_GOOD,
  NEXT_MISSING,
  NEXT_PARTIAL,
  QUOTE_LABEL,
  STEP_ANNONSE,
  STEP_HEADINGS,
  ANALYSING,
  formatQuote,
  formatScore,
  formatStepPrefix,
} from "@/lib/messages";

import {
  adField,
  analyseButton,
  analyseExample,
  cvField,
  exampleTexts,
  expect,
  fulfillAnalyze,
  holdAnalyze,
  mockResult,
  openApp,
  plain,
  scoreHeading,
  stepper,
  storedFields,
  test,
  fillExample,
} from "./fixtures";

const stepHeading = (page: import("@playwright/test").Page, text: string) =>
  page.getByRole("heading", { level: 1, name: text, exact: true });

test("demo happy path: example, «Analyserer …», overview at 63 %", async ({ page }) => {
  await openApp(page);
  const banner = page.getByRole("status").filter({ hasText: DEMO_BANNER_TEXT });
  await expect(banner).toContainText("Demomodus – ingen API-nøkkel funnet");

  await fillExample(page);
  await expect(page.getByText(EXAMPLE_BADGE, { exact: true })).toHaveCount(2);

  const { held, release } = await holdAnalyze(page);
  await analyseButton(page).click();
  await held;
  const busy = page.getByRole("button", { name: ANALYSING, exact: true });
  await expect(busy).toBeDisabled();
  await expect(busy).toHaveText("Analyserer …");
  // The fields stay visible while analysing.
  await expect(page.getByText(EXAMPLE_BADGE, { exact: true })).toHaveCount(2);
  release();

  const heading = scoreHeading(page);
  await expect(heading).toBeVisible();
  await expect(heading).toHaveText(formatScore(63));
  expect(plain(await heading.textContent())).toBe("Du er på 63 %.");

  const badge = page.getByText(EXAMPLE_BADGE, { exact: true });
  await expect(badge).toHaveCount(1);
  const badgeBox = await badge.boundingBox();
  const headingBox = await heading.boundingBox();
  expect(badgeBox && headingBox && badgeBox.y + badgeBox.height <= headingBox.y).toBe(true);
});

test("walkthrough: three steps with quotes, hints, the downgraded item and the closing", async ({
  page,
}) => {
  await analyseExample(page);

  await page.getByRole("link", { name: NEXT_GOOD, exact: true }).click();
  const good = stepHeading(page, STEP_HEADINGS.met);
  await expect(good).toBeFocused();
  await expect(page.getByText(QUOTE_LABEL, { exact: true })).toHaveCount(3);
  await expect(page.getByText(formatQuote("Norsk (morsmål)"), { exact: true })).toBeVisible();
  await expect(page.getByText(HINT_LABEL, { exact: true })).toHaveCount(0);

  await page.getByRole("link", { name: NEXT_PARTIAL, exact: true }).click();
  await expect(stepHeading(page, STEP_HEADINGS.partial)).toBeFocused();
  await expect(page.getByText(QUOTE_LABEL, { exact: true })).toHaveCount(2);
  await expect(page.getByText(HINT_LABEL, { exact: true })).toHaveCount(2);

  await page.getByRole("link", { name: NEXT_MISSING, exact: true }).click();
  await expect(stepHeading(page, STEP_HEADINGS.missing)).toBeFocused();
  await expect(page.getByText(QUOTE_LABEL, { exact: true })).toHaveCount(0);
  await expect(page.getByText(HINT_LABEL, { exact: true })).toHaveCount(3);
  await expect(page.getByText(DOWNGRADED_HINT, { exact: true })).toHaveCount(1);
  await expect(page.getByText("Fant ikke belegg i CV-en for dette kravet")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: CLOSING_HEADING, exact: true })).toBeVisible();
  expect(CLOSING_HEADING).toBe("Ferdig med gjennomgangen.");
});

test("back to input from step 4 keeps both example texts, also after browser Back", async ({
  page,
}) => {
  await analyseExample(page);
  const example = await exampleTexts(page);
  await page.getByRole("link", { name: NEXT_GOOD, exact: true }).click();
  await page.getByRole("link", { name: NEXT_PARTIAL, exact: true }).click();
  await page.getByRole("link", { name: NEXT_MISSING, exact: true }).click();
  await expect(stepHeading(page, STEP_HEADINGS.missing)).toBeFocused();

  await page.getByRole("button", { name: EDIT_CV_OR_AD, exact: true }).click();
  await expect(cvField(page)).toHaveValue(example.cv);
  await expect(cvField(page)).toBeFocused();
  expect(await storedFields(page)).toEqual(example);

  // Browser Back only changes the hash: the input view stays, the result is not restored.
  await page.goBack();
  await expect(cvField(page)).toHaveValue(example.cv);
  await expect(page.getByRole("heading", { level: 1, name: /Du er på/ })).toHaveCount(0);
  expect(await storedFields(page)).toEqual(example);

  await stepper(page)
    .getByRole("button", { name: `${formatStepPrefix(2)}${STEP_ANNONSE}`, exact: true })
    .click();
  await expect(adField(page)).toHaveValue(example.annonse);
});

test("reload on the result lands on the input view with the fields and no hash", async ({
  page,
}) => {
  await analyseExample(page);
  expect(new URL(page.url()).hash).toBe("#oversikt");
  const example = await exampleTexts(page);

  await page.reload();
  await expect(analyseButton(page)).toBeEnabled();
  await expect(scoreHeading(page)).toHaveCount(0);
  expect(new URL(page.url()).hash).toBe("");
  expect(await storedFields(page)).toEqual(example);
  await expect(page.getByText(EXAMPLE_BADGE, { exact: true })).toHaveCount(2);
});

test("Good match: «Ja» → «Analyser ny annonse» opens step 2 with the CV kept", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  const example = await exampleTexts(page);
  await fulfillAnalyze(page, mockResult({ show_good_match: true }));
  await analyseButton(page).click();

  await expect(page.getByRole("heading", { name: GOOD_MATCH_QUESTION, exact: true })).toBeVisible();
  await page.getByRole("button", { name: GOOD_MATCH_YES, exact: true }).click();
  const newAd = page.getByRole("button", { name: NEW_AD, exact: true });
  await expect(newAd).toBeFocused();
  await newAd.click();

  await expect(adField(page)).toHaveValue("");
  await expect(adField(page)).toBeFocused();
  await expect(page.getByText(CV_KEPT, { exact: true })).toBeVisible();
  expect(CV_KEPT).toBe("CV-en er beholdt");
  expect(await storedFields(page)).toEqual({ cv: example.cv, annonse: "" });
});
