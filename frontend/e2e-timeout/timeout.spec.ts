import type { Page } from "@playwright/test";

import { ANALYSING, ANALYSIS_FAILED, EDIT, NEXT_ANALYSER, NEXT_ANNONSE } from "@/lib/messages";

import {
  adField,
  analyseButton,
  cvField,
  expect,
  scoreHeading,
  storedFields,
  test,
} from "../e2e/fixtures";

// Time budget (AD-14): backend 60 s < Next proxyTimeout 75 s < fetch 90 s. The fake backend
// (`fake-backend.mjs`) picks its behaviour from a marker in the CV text.

const AD = "Vi søker en utvikler med Python. Erfaring med skytjenester er en fordel.";
const SLOW_SCORE = 67;

function cvWith(marker: string) {
  return `Profil\nPython fra studiet. ${marker}\n`;
}

/** Opens the app in real mode (the fake backend says demo: false) and fills both fields. */
async function fillFields(page: Page, cv: string) {
  const status = page.waitForResponse(
    (response) => response.url().endsWith("/api/status") && response.ok(),
  );
  await page.goto("/");
  await status;
  await cvField(page).fill(cv);
  await page.getByRole("button", { name: NEXT_ANNONSE, exact: true }).click();
  await adField(page).fill(AD);
  await page.getByRole("button", { name: NEXT_ANALYSER, exact: true }).click();
  await expect(analyseButton(page)).toBeEnabled();
}

function analysingButton(page: Page) {
  return page.getByRole("button", { name: ANALYSING, exact: true });
}

/** The shared failure path: the message, no result, both fields kept, «Analyser» enabled. */
async function expectFailure(page: Page, cv: string) {
  const message = page.getByText(ANALYSIS_FAILED, { exact: true });
  await expect(message).toBeVisible();
  expect(await message.textContent()).toBe("Klarte ikke å analysere, prøv igjen");
  await expect(scoreHeading(page, SLOW_SCORE)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: /Du er på/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: EDIT, exact: true })).toHaveCount(2);
  await expect(analyseButton(page)).toBeEnabled();
  expect(await storedFields(page)).toEqual({ cv, annonse: AD });
}

test("a result after 45 s still arrives, with «Analyserer …» shown while waiting", async ({
  page,
}) => {
  await fillFields(page, cvWith("SLOW45"));
  await analyseButton(page).click();

  await expect(analysingButton(page)).toBeVisible();
  await expect(analysingButton(page)).toBeDisabled();
  // Still waiting well past the old 30 s proxy default.
  await page.waitForTimeout(35_000);
  await expect(analysingButton(page)).toBeDisabled();
  await expect(page.getByText(ANALYSIS_FAILED, { exact: true })).toHaveCount(0);

  await expect(scoreHeading(page, SLOW_SCORE)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(ANALYSIS_FAILED, { exact: true })).toHaveCount(0);
});

test("a backend that never answers fails at the 75 s proxy limit, before fetch's 90 s", async ({
  page,
}) => {
  const cv = cvWith("HANG");
  await fillFields(page, cv);
  const response = page.waitForResponse((r) => r.url().endsWith("/api/analyze"), {
    timeout: 100_000,
  });
  const start = Date.now();
  await analyseButton(page).click();
  await expect(analysingButton(page)).toBeDisabled();

  // An HTTP response (not a fetch abort) proves the proxy, not the browser, gave up.
  expect((await response).status()).toBe(500);
  await expect(page.getByText(ANALYSIS_FAILED, { exact: true })).toBeVisible();
  const elapsed = Date.now() - start;
  expect(elapsed).toBeGreaterThanOrEqual(70_000);
  expect(elapsed).toBeLessThan(89_000);
  await expectFailure(page, cv);
});

for (const [marker, status, name] of [
  ["E503", 503, "a 503"],
  ["E422", 422, "a 422"],
  ["DROP", 500, "a dropped connection (proxy 500)"],
] as const) {
  test(`${name} shows the failure message and keeps the fields`, async ({ page }) => {
    const cv = cvWith(marker);
    await fillFields(page, cv);
    const response = page.waitForResponse((r) => r.url().endsWith("/api/analyze"));
    await analyseButton(page).click();
    expect((await response).status()).toBe(status);
    await expectFailure(page, cv);
  });
}
