import {
  ANALYSIS_FAILED,
  DEMO_REQUIRES_KEY,
  EDIT,
  NEXT_ANALYSER,
  NO_REQUIREMENTS,
  STEP_ANNONSE,
  STEP_CV,
  TEXT_TOO_LONG,
  formatCharCount,
  formatStepPrefix,
} from "@/lib/messages";

import {
  adField,
  analyseButton,
  cvField,
  exampleTexts,
  expect,
  fulfillAnalyze,
  openApp,
  plain,
  scoreHeading,
  stepper,
  storedFields,
  test,
  fillExample,
} from "./fixtures";
import type { Page } from "@playwright/test";

const MAX = 15000;

/** Asserts a calm message in the live region, with both fields kept and «Analyser» enabled. */
async function expectMessage(page: Page, text: string, literal: string) {
  expect(text).toBe(literal);
  const message = page.getByText(text, { exact: true });
  await expect(message).toBeVisible();
  expect(await message.textContent()).toBe(literal);
  await expect(scoreHeading(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: /Du er på/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: EDIT, exact: true })).toHaveCount(2);
  await expect(analyseButton(page)).toBeEnabled();
  const fields = await storedFields(page);
  expect(fields.cv.length).toBeGreaterThan(0);
  expect(fields.annonse.length).toBeGreaterThan(0);
}

async function openCvStep(page: Page) {
  await stepper(page)
    .getByRole("button", { name: `${formatStepPrefix(1)}${STEP_CV}`, exact: true })
    .click();
  await expect(cvField(page)).toBeFocused();
}

test("demo with a changed ad asks for an API key", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  const example = await exampleTexts(page);

  await stepper(page)
    .getByRole("button", { name: `${formatStepPrefix(2)}${STEP_ANNONSE}`, exact: true })
    .click();
  const changed = `${example.annonse.slice(0, -1)}${example.annonse.endsWith("x") ? "y" : "x"}`;
  await adField(page).fill(changed);
  await page.getByRole("button", { name: NEXT_ANALYSER, exact: true }).click();
  await analyseButton(page).click();

  await expectMessage(page, DEMO_REQUIRES_KEY, "Ekte analyse krever API-nøkkel – se README");
  expect((await storedFields(page)).annonse).toBe(changed);
});

test("15 000 characters are allowed", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  await openCvStep(page);
  await cvField(page).fill("a".repeat(MAX));

  const counter = page.getByText(formatCharCount(MAX, MAX), { exact: true });
  await expect(counter).toBeVisible();
  expect(plain(await counter.textContent())).toBe("15 000 / 15 000 tegn");
  await expect(page.getByText(TEXT_TOO_LONG, { exact: true })).toHaveCount(0);
  await expect(analyseButton(page)).toBeEnabled();
});

test("15 001 characters show «Teksten er for lang» and disable «Analyser»", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  await openCvStep(page);
  await cvField(page).fill("a".repeat(MAX + 1));

  const error = page.getByText(TEXT_TOO_LONG, { exact: true });
  await expect(error).toBeVisible();
  expect(TEXT_TOO_LONG).toBe("Teksten er for lang");
  const errorId = await error.getAttribute("id");
  expect(errorId).toBeTruthy();
  const describedBy = (await cvField(page).getAttribute("aria-describedby")) ?? "";
  expect(describedBy.split(" ")).toContain(errorId);
  await expect(cvField(page)).toHaveAccessibleDescription(new RegExp(TEXT_TOO_LONG));
  await expect(cvField(page)).toHaveValue("a".repeat(MAX + 1));
  await expect(analyseButton(page)).toBeDisabled();
});

test("emoji count as one character each", async ({ page }) => {
  await openApp(page);
  await cvField(page).fill("😀😀");
  const counter = page.getByText(formatCharCount(2, MAX), { exact: true });
  await expect(counter).toBeVisible();
  expect(plain(await counter.textContent())).toBe("2 / 15 000 tegn");
});

test("HTTP 500 shows «Klarte ikke å analysere, prøv igjen»", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  await fulfillAnalyze(page, { detail: "error" }, 500);
  await analyseButton(page).click();
  await expectMessage(page, ANALYSIS_FAILED, "Klarte ikke å analysere, prøv igjen");
});

test("a network failure shows the same message", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  await page.route("**/api/analyze", (route) => route.abort());
  await analyseButton(page).click();
  await expectMessage(page, ANALYSIS_FAILED, "Klarte ikke å analysere, prøv igjen");
});

test("no requirements shows «Ingen krav funnet, har du husket annonsen?»", async ({ page }) => {
  await openApp(page);
  await fillExample(page);
  await fulfillAnalyze(page, { outcome: "no_requirements" });
  await analyseButton(page).click();
  await expectMessage(page, NO_REQUIREMENTS, "Ingen krav funnet, har du husket annonsen?");
});
