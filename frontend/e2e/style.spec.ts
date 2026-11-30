import type { Page } from "@playwright/test";

import {
  DISTRIBUTION_HEADING,
  NEXT_GOOD,
  NEXT_MISSING,
  NEXT_PARTIAL,
  STATUS_LABELS,
  STATUS_WORDS,
  STEP_HEADINGS,
  type RequirementStatus,
} from "@/lib/messages";

import { analyseExample, expect, openApp, test, fillExample } from "./fixtures";

/** Every visible element whose computed style has a shadow or a gradient. */
async function shadowsAndGradients(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .filter((element) => element.checkVisibility())
      .flatMap((element) => {
        const style = getComputedStyle(element);
        const problems: string[] = [];
        if (style.boxShadow !== "none") problems.push(`box-shadow ${style.boxShadow}`);
        if (style.backgroundImage.includes("gradient")) {
          problems.push(`background-image ${style.backgroundImage}`);
        }
        const tag = `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}`;
        return problems.map((problem) => `${tag}: ${problem}`);
      }),
  );
}

async function expectFlat(page: Page) {
  expect(await shadowsAndGradients(page)).toEqual([]);
}

/** Every requirement item in the open step shows a status sign and its status word. */
async function expectSignAndWord(page: Page, status: RequirementStatus, count: number) {
  const items = page.locator(`section[aria-labelledby="step-${status}"] ul > li`);
  await expect(items).toHaveCount(count);
  for (const item of await items.all()) {
    await expect(item.locator(`svg[data-status="${status}"]`)).toHaveCount(1);
    await expect(item.getByText(STATUS_WORDS[status], { exact: true })).toBeVisible();
  }
}

test("no shadows or gradients on the input page", async ({ page }) => {
  await openApp(page);
  await expectFlat(page);
  await fillExample(page);
  await expectFlat(page);
});

test("no shadows or gradients in the result; status always as sign and word", async ({ page }) => {
  await analyseExample(page);
  await expectFlat(page);

  const distribution = page.locator("section", {
    has: page.getByRole("heading", { name: DISTRIBUTION_HEADING, exact: true }),
  });
  const rows = distribution.locator("ul > li");
  await expect(rows).toHaveCount(3);
  const statuses: RequirementStatus[] = ["met", "partial", "missing"];
  for (const [index, status] of statuses.entries()) {
    const row = rows.nth(index);
    await expect(row.locator(`svg[data-status="${status}"]`)).toHaveCount(1);
    await expect(row).toContainText(STATUS_LABELS[status]);
  }

  const steps: [string, RequirementStatus, number][] = [
    [NEXT_GOOD, "met", 3],
    [NEXT_PARTIAL, "partial", 2],
    [NEXT_MISSING, "missing", 3],
  ];
  for (const [link, status, count] of steps) {
    await page.getByRole("link", { name: link, exact: true }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: STEP_HEADINGS[status], exact: true }),
    ).toBeFocused();
    await expectFlat(page);
    await expectSignAndWord(page, status, count);
  }
});
