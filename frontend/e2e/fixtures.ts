import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page, type Route } from "@playwright/test";

import type { AnalysisResult } from "@/lib/api/client";
import {
  ANALYSE,
  DEMO_BANNER_TEXT,
  FIELD_LABEL_ANNONSE,
  FIELD_LABEL_CV,
  STEPPER_LABEL,
  USE_EXAMPLE,
  formatScore,
} from "@/lib/messages";

export const ORIGIN = "http://127.0.0.1:3000";

/**
 * Every spec imports `test` and `expect` from here. The auto fixture aborts and records every
 * request that leaves `127.0.0.1:3000`; each test then fails if any was made.
 */
export const test = base.extend<{ foreignRequests: string[] }>({
  foreignRequests: [
    async ({ context }, use) => {
      const blocked: string[] = [];
      await context.route(
        (url) => url.origin !== ORIGIN,
        async (route) => {
          blocked.push(route.request().url());
          await route.abort("blockedbyclient");
        },
      );
      await use(blocked);
      expect(blocked, "requests to foreign hosts").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Runs axe against WCAG 2.2 AA on the current page; no rule is ever disabled or excluded. */
export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const summary = results.violations
    .map(
      (violation) =>
        `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`,
    )
    .join("\n");
  expect(results.violations, summary).toEqual([]);
}

/** The example result as the real backend returns it in demo mode. */
export const EXAMPLE_RESULT: AnalysisResult = {
  match_score: 63,
  potential_score: 75,
  show_good_match: false,
  points_achieved: 7.5,
  points_max: 12,
  requirements: [
    {
      text: "Bachelorgrad innen informatikk, informasjonssystemer eller tilsvarende",
      type: "must",
      status: "met",
      quote: "Bachelor i informasjonssystemer, Eksempel høgskole (2023–2026)",
      hint: null,
      downgraded: false,
      rejected_quote: null,
      points: 2,
      points_max: 2,
    },
    {
      text: "Erfaring med programmering i Python",
      type: "must",
      status: "met",
      quote: "Python (to års erfaring fra studier og sommerjobb)",
      hint: null,
      downgraded: false,
      rejected_quote: null,
      points: 2,
      points_max: 2,
    },
    {
      text: "Gode norskkunnskaper, muntlig og skriftlig",
      type: "must",
      status: "met",
      quote: "Norsk (morsmål)",
      hint: null,
      downgraded: false,
      rejected_quote: null,
      points: 2,
      points_max: 2,
    },
    {
      text: "Kjennskap til SQL og relasjonsdatabaser",
      type: "must",
      status: "partial",
      quote: "Grunnleggende SQL fra emnet databaser",
      hint: "Beskriv et konkret prosjekt der du har brukt SQL mot en relasjonsdatabase.",
      downgraded: false,
      rejected_quote: null,
      points: 1,
      points_max: 2,
    },
    {
      text: "Interesse for dataanalyse og visualisering",
      type: "should",
      status: "partial",
      quote: "Laget enkle diagrammer i Excel for å vise bruken av grupperommene.",
      hint: "Vis interessen tydeligere, for eksempel med et emne eller verktøy innen dataanalyse.",
      downgraded: false,
      rejected_quote: null,
      points: 0.5,
      points_max: 1,
    },
    {
      text: "Erfaring med skytjenester som Azure eller AWS",
      type: "should",
      status: "missing",
      quote: null,
      hint: "Nevn eventuell erfaring med skytjenester, for eksempel fra emner eller egne prosjekter.",
      downgraded: false,
      rejected_quote: null,
      points: 0,
      points_max: 1,
    },
    {
      text: "Erfaring med smidig utvikling, gjerne Scrum",
      type: "should",
      status: "missing",
      quote: null,
      hint: null,
      downgraded: true,
      rejected_quote: "Scrum master i bachelorprosjektet med ukentlige sprinter",
      points: 0,
      points_max: 1,
    },
    {
      text: "Førerkort klasse B",
      type: "should",
      status: "missing",
      quote: null,
      hint: "Skriv om du har førerkort klasse B.",
      downgraded: false,
      rejected_quote: null,
      points: 0,
      points_max: 1,
    },
  ],
  counts: {
    met: { must: 3, should: 0, total: 3 },
    partial: { must: 1, should: 1, total: 2 },
    missing: { must: 0, should: 3, total: 3 },
    downgraded: 1,
  },
};

/** A valid `POST /api/analyze` body with outcome `result`: the example result plus overrides. */
export function mockResult(overrides: Partial<AnalysisResult> = {}) {
  return { outcome: "result" as const, result: { ...EXAMPLE_RESULT, ...overrides } };
}

/** Answers the next `/api/analyze` calls with this JSON body. */
export async function fulfillAnalyze(page: Page, body: unknown, status = 200) {
  await page.route("**/api/analyze", (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }),
  );
}

/**
 * Holds `/api/analyze` open until `release()` is called, then lets the real backend answer, so
 * the «Analyserer …» state can be observed.
 */
export async function holdAnalyze(page: Page) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrived!: () => void;
  const held = new Promise<void>((resolve) => {
    arrived = resolve;
  });
  await page.route("**/api/analyze", async (route: Route) => {
    arrived();
    await released;
    await route.continue();
  });
  return { held, release };
}

/** Opens the app and waits for the demo banner (the status call has answered). */
export async function openApp(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("status").filter({ hasText: DEMO_BANNER_TEXT })).toBeVisible();
}

export function stepper(page: Page): Locator {
  return page.getByRole("list", { name: STEPPER_LABEL, exact: true });
}

export function analyseButton(page: Page): Locator {
  return page.getByRole("button", { name: ANALYSE, exact: true });
}

export function cvField(page: Page): Locator {
  return page.getByLabel(FIELD_LABEL_CV, { exact: true });
}

export function adField(page: Page): Locator {
  return page.getByLabel(FIELD_LABEL_ANNONSE, { exact: true });
}

/** The fields as stored in the tab (`cvjobb:fields`). */
export async function storedFields(page: Page): Promise<{ cv: string; annonse: string }> {
  const stored = await page.evaluate(() =>
    JSON.parse(window.sessionStorage.getItem("cvjobb:fields") ?? "{}"),
  );
  return { cv: stored.cv, annonse: stored.annonse };
}

/** The example texts from the real backend. */
export async function exampleTexts(page: Page): Promise<{ cv: string; annonse: string }> {
  const response = await page.request.get("/api/example");
  expect(response.ok()).toBe(true);
  return response.json();
}

/** «Bruk eksempel», then waits until «Analyser» is enabled. */
export async function fillExample(page: Page) {
  await page.getByRole("button", { name: USE_EXAMPLE, exact: true }).click();
  await expect(analyseButton(page)).toBeEnabled();
}

export function scoreHeading(page: Page, score = 63): Locator {
  return page.getByRole("heading", { level: 1, name: formatScore(score), exact: true });
}

/** Opens the app, fills the example and analyses it with the real backend. */
export async function analyseExample(page: Page) {
  await openApp(page);
  await fillExample(page);
  await analyseButton(page).click();
  await expect(scoreHeading(page)).toBeVisible();
}

/** Text with no-break spaces turned into plain spaces, to compare with the literal in an AC. */
export function plain(text: string | null): string {
  return (text ?? "").replace(/ /g, " ");
}

/** Presses Tab until the locator has focus; fails after `max` presses. */
export async function tabTo(page: Page, target: Locator, max = 60) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}
