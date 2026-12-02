import type { Page } from "@playwright/test";

import {
  ANALYSE,
  BACK_TO_INPUT,
  BACK_TO_OVERVIEW,
  CLOSING_HEADING,
  DEMO_BANNER_LINK_TEXT,
  DEMO_BANNER_TEXT,
  DEMO_MARGIN_LINE,
  EDIT_CV_OR_AD,
  GOOD_MATCH_NO,
  GOOD_MATCH_YES,
  NEW_AD,
  NEXT_GOOD,
  NEXT_MISSING,
  NEXT_PARTIAL,
  NO_REQUIREMENTS,
  PREV_GOOD,
  PREV_PARTIAL,
  SHOW_ALL,
  SHOW_ONE,
  STEP_ANALYSER,
  STEP_HEADINGS,
  TOC_LABEL,
  USE_EXAMPLE,
  WIZARD_LABEL,
  formatStepPrefix,
} from "@/lib/messages";

import {
  analyseButton,
  expect,
  expectNoAxeViolations,
  fillExample,
  fulfillAnalyze,
  mockResult,
  openApp,
  scoreHeading,
  stepper,
  tabTo,
  test,
} from "./fixtures";

/**
 * Story 3.4: the WCAG 2.2 AA checks a machine can make. Focus visible (2.4.7) with a solid ring
 * (1.5 px in the code, measured at least 1 px) and 3:1 (1.4.11), focus not obscured (2.4.11), and reflow (1.4.10) at
 * 640 CSS px, which is a 1280 px window at 200 % zoom. Demo mode only; no real Claude call.
 */

const NARROW = { width: 640, height: 450 };
const WIDE = { width: 1440, height: 900 };

type FocusReport = { name: string; seen: boolean; problems: string[] } | null;

/**
 * Checks the focused element: a solid outline, at least 1 px measured width, 3:1 against the background
 * it is drawn on, and the element (or, when larger than the window, its visible part) inside the
 * window and not covered by another element. Marks the element as seen, so a walk can stop when
 * focus comes round again.
 */
async function checkFocused(page: Page): Promise<FocusReport> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (el === null || el === document.body || el === document.documentElement) return null;
    const store = window as unknown as { __wcagSeen?: WeakSet<Element> };
    store.__wcagSeen ??= new WeakSet();
    const seen = store.__wcagSeen.has(el);
    store.__wcagSeen.add(el);

    const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 50);
    const name = `<${el.tagName.toLowerCase()}> «${label}»`;
    const problems: string[] = [];

    const parse = (colour: string): [number, number, number, number] => {
      const m = colour.match(/rgba?\(([^)]+)\)/);
      if (m === null) throw new Error(`unparseable colour: ${colour}`);
      const parts = m[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number);
      return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
    };
    const luminance = ([r, g, b]: number[]) => {
      const lin = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const ratio = (a: number[], b: number[]) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };

    const style = getComputedStyle(el);
    if (style.outlineStyle !== "solid") problems.push(`outline-style ${style.outlineStyle}`);
    // The ring is declared 1.5 px (DESIGN `border-focus`). Chromium floors outline widths to
    // whole pixels in the computed value and draws it 1 px wide, so 1 px is what can be
    // measured; anything thinner fails. Finding F-3 in the audit, settled 2026-12-01: 1.5 px is kept.
    const width = parseFloat(style.outlineWidth);
    if (!(width >= 1)) problems.push(`outline-width ${style.outlineWidth}`);

    // A ring drawn outside the element sits on the parent's background; one drawn inside, on
    // the element's own.
    let from: Element | null = parseFloat(style.outlineOffset) >= 0 ? el.parentElement : el;
    let background: number[] = [255, 255, 255];
    while (from !== null) {
      const bg = parse(getComputedStyle(from).backgroundColor);
      if (bg[3] > 0) {
        background = bg;
        break;
      }
      from = from.parentElement;
    }
    const contrast = ratio(parse(style.outlineColor), background);
    if (contrast < 3) problems.push(`ring contrast ${contrast.toFixed(2)}:1`);

    const rect = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    // A text field scrolls only its caret into view, so for it the visible part is what counts
    // (2.4.11: not entirely hidden). Every other control must be wholly in the window.
    const textField = el.tagName === "TEXTAREA";
    const fits = rect.width <= vw && rect.height <= vh;
    if (!fits && !textField) {
      problems.push(
        `larger than the window (${Math.round(rect.width)}×${Math.round(rect.height)})`,
      );
    }
    if (fits && !textField) {
      if (rect.left < -0.5 || rect.top < -0.5 || rect.right > vw + 0.5 || rect.bottom > vh + 0.5) {
        problems.push(`outside the window (${Math.round(rect.left)},${Math.round(rect.top)})`);
      }
    }
    const left = Math.max(rect.left, 0);
    const right = Math.min(rect.right, vw);
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, vh);
    if (right <= left || bottom <= top) {
      problems.push("not in the window");
    } else {
      const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
      if (hit === null || !el.contains(hit)) {
        problems.push(`covered by <${hit?.tagName.toLowerCase() ?? "nothing"}>`);
      }
    }
    return { name, seen, problems };
  });
}

/**
 * Tabs through the whole page from where focus is, letting the browser do its own scrolling,
 * and checks every focused element. Returns the names reached; fails with each problem named.
 */
async function walkFocus(page: Page, where: string): Promise<string[]> {
  await page.evaluate(() => {
    (window as unknown as { __wcagSeen?: WeakSet<Element> }).__wcagSeen = new WeakSet();
  });
  const names: string[] = [];
  const problems: string[] = [];
  let bodies = 0;
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab");
    const report = await checkFocused(page);
    if (report === null) {
      if (++bodies > 2) break;
      continue;
    }
    if (report.seen) break;
    names.push(report.name);
    for (const problem of report.problems) problems.push(`${where}: ${report.name}: ${problem}`);
  }
  expect(problems, problems.join("\n")).toEqual([]);
  expect(names.length, `${where}: nothing took focus`).toBeGreaterThan(0);
  return names;
}

const reached = (names: string[], text: string) => names.some((name) => name.includes(`«${text}`));

/**
 * Reflow at 640 px: no horizontal scroll, every region of `<main>` and every action inside the
 * window, and no two actions overlapping.
 */
async function expectReflow(page: Page, where: string) {
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    const doc = document.documentElement;
    const vw = doc.clientWidth;
    if (doc.scrollWidth > vw) out.push(`horizontal scroll: ${doc.scrollWidth} > ${vw}`);
    const describe = (el: Element) =>
      `<${el.tagName.toLowerCase()}> «${(el.textContent ?? "").trim().slice(0, 40)}»`;
    const main = document.querySelector("main");
    if (main === null) out.push("no <main>");
    for (const region of Array.from(main?.children ?? [])) {
      const rect = region.getBoundingClientRect();
      if (rect.width === 0) continue;
      if (rect.left < -0.5 || rect.right > vw + 0.5) {
        out.push(`region outside the window: ${describe(region)} ${rect.left}–${rect.right}`);
      }
    }
    const actions = Array.from(
      document.querySelectorAll<HTMLElement>("a[href], button, textarea, input, select"),
    ).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== "hidden";
    });
    const rects = actions.map((el) => el.getBoundingClientRect());
    actions.forEach((el, i) => {
      const r = rects[i];
      if (r.left < -0.5 || r.right > vw + 0.5) {
        out.push(`action outside the window: ${describe(el)} ${r.left}–${r.right}`);
      }
      for (let j = i + 1; j < actions.length; j++) {
        const s = rects[j];
        const w = Math.min(r.right, s.right) - Math.max(r.left, s.left);
        const h = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
        if (w > 0.5 && h > 0.5 && !el.contains(actions[j]) && !actions[j].contains(el)) {
          out.push(`actions overlap: ${describe(el)} and ${describe(actions[j])}`);
        }
      }
    });
    return out;
  });
  expect(problems, `${where}:\n${problems.join("\n")}`).toEqual([]);
}

async function analyseWithGoodMatch(page: Page) {
  await openApp(page);
  await fillExample(page);
  await fulfillAnalyze(page, mockResult({ show_good_match: true }));
  await analyseButton(page).click();
  await expect(scoreHeading(page)).toBeFocused();
}

for (const [label, size] of [
  ["1440 px", WIDE],
  ["640 px", NARROW],
] as const) {
  test.describe(`focus visible and not obscured, ${label}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(size);
    });

    test("input view, empty and with the example", async ({ page }) => {
      await openApp(page);
      const empty = await walkFocus(page, "input, empty");
      expect(reached(empty, DEMO_BANNER_LINK_TEXT), empty.join("\n")).toBe(true);
      expect(reached(empty, USE_EXAMPLE), empty.join("\n")).toBe(true);
      await fillExample(page);
      await expect(analyseButton(page)).toBeEnabled();
      const filled = await walkFocus(page, "input, with the example");
      expect(filled, filled.join("\n")).toContain(`<button> «${ANALYSE}»`);
    });

    test("result: overview with «Godt treff», steps, closing and «Vis alt på én side»", async ({
      page,
    }) => {
      await analyseWithGoodMatch(page);
      const overview = await walkFocus(page, "overview");
      for (const text of [GOOD_MATCH_YES, GOOD_MATCH_NO, SHOW_ALL, BACK_TO_INPUT, NEXT_GOOD]) {
        expect(reached(overview, text), `${text}\n${overview.join("\n")}`).toBe(true);
      }

      // «Ja» by keyboard: the new button takes focus and has a visible ring.
      await tabTo(page, page.getByRole("button", { name: GOOD_MATCH_YES, exact: true }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: NEW_AD, exact: true })).toBeFocused();
      const accepted = await walkFocus(page, "overview after «Ja»");
      expect(reached(accepted, NEW_AD)).toBe(true);

      await tabTo(page, page.getByRole("link", { name: NEXT_GOOD, exact: true }));
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("heading", { level: 1, name: STEP_HEADINGS.met, exact: true }),
      ).toBeFocused();
      const met = await walkFocus(page, "step «Dette er bra»");
      expect(reached(met, NEXT_PARTIAL)).toBe(true);

      await tabTo(page, page.getByRole("link", { name: NEXT_PARTIAL, exact: true }));
      await page.keyboard.press("Enter");
      const partial = await walkFocus(page, "step «Dette kan bli tydeligere»");
      expect(reached(partial, PREV_GOOD) && reached(partial, NEXT_MISSING)).toBe(true);

      await tabTo(page, page.getByRole("link", { name: NEXT_MISSING, exact: true }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: CLOSING_HEADING, exact: true })).toBeVisible();
      const missing = await walkFocus(page, "step «Dette mangler» with the closing");
      for (const text of [EDIT_CV_OR_AD, PREV_PARTIAL, BACK_TO_OVERVIEW]) {
        expect(reached(missing, text), `${text}\n${missing.join("\n")}`).toBe(true);
      }

      await tabTo(page, page.getByRole("link", { name: SHOW_ALL, exact: true }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("link", { name: SHOW_ONE, exact: true })).toBeVisible();
      const all = await walkFocus(page, "«Vis alt på én side»");
      expect(reached(all, SHOW_ONE)).toBe(true);
    });

    test("«Nei» by keyboard closes the question and focus goes to the score", async ({ page }) => {
      await analyseWithGoodMatch(page);
      await tabTo(page, page.getByRole("button", { name: GOOD_MATCH_NO, exact: true }));
      const report = await checkFocused(page);
      expect(report?.problems).toEqual([]);
      await page.keyboard.press("Enter");
      await expect(scoreHeading(page)).toBeFocused();
      await expect(page.getByRole("button", { name: GOOD_MATCH_NO, exact: true })).toHaveCount(0);
    });
  });
}

test.describe("reflow at 640 px (200 % of 1280)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(NARROW);
  });

  test("input, overview, every step, «Vis alt på én side» and a message", async ({ page }) => {
    await openApp(page);
    await expectReflow(page, "input, empty");
    await expectNoAxeViolations(page);
    await fillExample(page);
    await expectReflow(page, "input, with the example");

    await fulfillAnalyze(page, mockResult({ show_good_match: true }));
    await analyseButton(page).click();
    await expect(scoreHeading(page)).toBeVisible();
    await expectReflow(page, "overview");
    await expectNoAxeViolations(page);

    for (const [link, heading] of [
      [NEXT_GOOD, STEP_HEADINGS.met],
      [NEXT_PARTIAL, STEP_HEADINGS.partial],
      [NEXT_MISSING, STEP_HEADINGS.missing],
    ] as const) {
      await page.getByRole("link", { name: link, exact: true }).click();
      await expect(
        page.getByRole("heading", { level: 1, name: heading, exact: true }),
      ).toBeFocused();
      await expectReflow(page, heading);
    }

    await page.getByRole("link", { name: SHOW_ALL, exact: true }).click();
    await expect(page.getByRole("link", { name: SHOW_ONE, exact: true })).toBeVisible();
    await expectReflow(page, "«Vis alt på én side»");
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: BACK_TO_INPUT, exact: true }).click();
    await page.unroute("**/api/analyze");
    await fulfillAnalyze(page, { outcome: "no_requirements" });
    await stepper(page)
      .getByRole("button", { name: `${formatStepPrefix(3)}${STEP_ANALYSER}`, exact: true })
      .click();
    await analyseButton(page).click();
    await expect(page.getByText(NO_REQUIREMENTS, { exact: true })).toBeVisible();
    await expectReflow(page, "message");
  });

  test("one column: table of contents above the reading column, sidenotes below", async ({
    page,
  }) => {
    await analyseWithGoodMatch(page);
    const toc = page.getByRole("navigation", { name: TOC_LABEL, exact: true });
    const tocBox = (await toc.boundingBox())!;
    const scoreBox = (await scoreHeading(page).boundingBox())!;
    const sidenote = (await page.locator("aside").first().boundingBox())!;
    expect(tocBox.y + tocBox.height).toBeLessThanOrEqual(scoreBox.y);
    expect(sidenote.y).toBeGreaterThan(scoreBox.y + scoreBox.height);
    expect(await toc.evaluate((nav) => getComputedStyle(nav.parentElement!).position)).not.toBe(
      "sticky",
    );
    await expect(page.getByText(DEMO_MARGIN_LINE, { exact: true })).toBeHidden();
    const edit = (await page
      .getByRole("button", { name: BACK_TO_INPUT, exact: true })
      .boundingBox())!;
    expect(edit.y + edit.height).toBeLessThanOrEqual(scoreBox.y);
  });

  test("one column: the intro above the wizard", async ({ page }) => {
    await openApp(page);
    const intro = (await page.locator("main > section").first().boundingBox())!;
    const wizard = (await page
      .getByRole("region", { name: WIZARD_LABEL, exact: true })
      .boundingBox())!;
    expect(intro.y + intro.height).toBeLessThanOrEqual(wizard.y);
  });
});

test.describe("reflow at 320 px (WCAG 1.4.10 reference width)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
  });

  test("input", async ({ page }) => {
    await openApp(page);
    await expectReflow(page, "input, empty at 320 px");
    await fillExample(page);
    await expectReflow(page, "input, with the example at 320 px");
  });

  test("overview", async ({ page }) => {
    await analyseWithGoodMatch(page);
    await expectReflow(page, "overview at 320 px");
  });
});

test.describe("the 1280 px breakpoint", () => {
  const columns = (page: Page) =>
    page.locator("main").evaluate((main) => getComputedStyle(main).gridTemplateColumns);

  test("at 1279 px the input page is one column without horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 1279, height: 800 });
    await openApp(page);
    expect((await columns(page)).split(" ")).toHaveLength(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });

  test("at 1280 px the fixed grid columns", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openApp(page);
    expect(await columns(page)).toBe("400px 680px");
    await analyseWithGoodMatch(page);
    expect(await columns(page)).toBe("240px 640px 240px");
  });

  // The 1200 px grid fits with a `spacing-5` margin, so laptop widths scroll only vertically.
  for (const width of [1280, 1366, 1439]) {
    test(`at ${width} px three columns, 24 px margin and no horizontal scroll`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp(page);
      expect(await columns(page)).toBe("400px 680px");
      await expectReflow(page, `input at ${width} px`);
      await analyseWithGoodMatch(page);
      expect(await columns(page)).toBe("240px 640px 240px");
      expect(
        await page.locator("main").evaluate((main) => getComputedStyle(main).paddingLeft),
      ).toBe("24px");
      await expectReflow(page, `overview at ${width} px`);
    });
  }
});

test("at 1440 px the layout is the fixed grid as before", async ({ page }) => {
  await page.setViewportSize(WIDE);
  await openApp(page);
  const columns = () =>
    page.locator("main").evaluate((main) => getComputedStyle(main).gridTemplateColumns);
  expect(await columns()).toBe("400px 680px");
  await analyseWithGoodMatch(page);
  expect(await columns()).toBe("240px 640px 240px");
  const toc = page.getByRole("navigation", { name: TOC_LABEL, exact: true });
  expect(await toc.evaluate((nav) => getComputedStyle(nav.parentElement!).position)).toBe("sticky");
  await expect(page.getByText(DEMO_MARGIN_LINE, { exact: true })).toBeVisible();
  for (const [name, region] of [
    ["header", page.locator("header")],
    ["main", page.locator("main")],
    ["footer", page.locator("footer")],
    ["demo banner", page.getByRole("status").filter({ hasText: DEMO_BANNER_TEXT })],
  ] as const) {
    expect(await region.evaluate((el) => getComputedStyle(el).paddingLeft), name).toBe("120px");
  }
});
