import {
  act,
  fireEvent,
  getDefaultNormalizer,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { ResultView } from "@/components/result-view";
import type { AnalysisResult } from "@/lib/api/client";
import {
  BACK_TO_INPUT,
  BACK_TO_OVERVIEW,
  CLOSING_HEADING,
  CLOSING_TEXT,
  DEMO_MARGIN_LINE,
  DOWNGRADED_HINT,
  EDIT_CV_OR_AD,
  HINT_LABEL,
  NEXT_MISSING,
  NEXT_PARTIAL,
  PREV_GOOD,
  PREV_OVERVIEW,
  PREV_PARTIAL,
  QUOTE_LABEL,
  SHOW_ALL,
  SHOW_ONE,
  STEP_EMPTY,
  DISTRIBUTION_HEADING,
  EXAMPLE_BADGE,
  GOOD_MATCH_NO,
  GOOD_MATCH_QUESTION,
  GOOD_MATCH_YES,
  MATCH_SCORE_AGAINST,
  NEW_AD,
  NBSP,
  NEXT_GOOD,
  QUOTES_ALL_FOUND,
  SIDENOTE_QUOTES_TITLE,
  SIDENOTE_SCORE_TEXT,
  SIDENOTE_SCORE_TITLE,
  STEP_PROGRESS_1,
  TOC_LABEL,
} from "@/lib/messages";

/** Matches exactly, so the no-break space is verified too. */
const EXACT = { normalizer: getDefaultNormalizer({ collapseWhitespace: false }) };

type Req = AnalysisResult["requirements"][number];

function req(
  text: string,
  type: Req["type"],
  status: Req["status"],
  extra: Partial<Req> = {},
): Req {
  return {
    text,
    type,
    status,
    quote: status === "missing" ? null : "sitat",
    hint: status === "met" ? null : "hint",
    downgraded: false,
    rejected_quote: null,
    points: 0,
    points_max: type === "must" ? 2 : 1,
    ...extra,
  };
}

/** Shaped like the demo example: 8 requirements, every status, one downgraded. */
const EXAMPLE: AnalysisResult = {
  match_score: 63,
  potential_score: 77,
  show_good_match: false,
  points_achieved: 7.5,
  points_max: 12,
  requirements: [
    req("Bachelorgrad", "must", "met"),
    req("Python", "must", "met"),
    req("Norsk", "must", "met"),
    req("Scrum", "should", "met"),
    req("SQL", "must", "partial"),
    req("Dataanalyse", "should", "partial"),
    req("Skytjenester", "should", "missing"),
    req("Førerkort klasse B", "should", "missing", {
      downgraded: true,
      quote: null,
      hint: null,
      rejected_quote: "Har førerkort klasse B og egen bil",
    }),
  ],
  counts: {
    met: { must: 3, should: 1, total: 4 },
    partial: { must: 1, should: 1, total: 2 },
    missing: { must: 0, should: 2, total: 2 },
    downgraded: 1,
  },
};

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  window.sessionStorage.clear();
});

afterAll(() => {
  window.history.replaceState(null, "", "/");
});

/** Sets the hash without a history entry, then fires `hashchange` like a link or Back would. */
function goTo(hash: string) {
  act(() => {
    window.history.replaceState(null, "", hash === "" ? "/" : hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

function renderView(
  result: AnalysisResult = EXAMPLE,
  demo = false,
  onBack = () => {},
  onNewAd = () => {},
) {
  return render(
    <main>
      <ResultView result={result} demo={demo} onBack={onBack} onNewAd={onNewAd} />
    </main>,
  );
}

describe("ResultView overview", () => {
  it("shows the example result in demo mode with every part", () => {
    const { container } = renderView(EXAMPLE, true);

    const heading = screen.getByRole("heading", { level: 1, name: `Du er på 63${NBSP}%.` });
    expect(heading).toHaveFocus();
    expect(heading).toHaveClass("w-fit");
    expect(heading.closest('[aria-live="polite"]')).not.toBeNull();
    expect(
      screen.getByText(`Fikser du de 2 delvis truffede kravene, kan du nå 77${NBSP}%.`, EXACT),
    ).toBeInTheDocument();
    expect(screen.getByText(MATCH_SCORE_AGAINST)).toBeInTheDocument();
    expect(screen.getByText("7,5 av 12 poeng")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: DISTRIBUTION_HEADING })).toBeVisible();
    expect(
      screen.getByText(
        "Dette mangler – 2 krav mangler · 2 bør-krav · 1 nedgradert av sitatkontrollen",
      ),
    ).toBeInTheDocument();

    const strip = screen.getByTestId("score-strip");
    expect(strip.children).toHaveLength(8);

    const quotes = screen.getByRole("complementary", { name: SIDENOTE_QUOTES_TITLE });
    expect(within(quotes).getByText("Førerkort klasse B")).toBeInTheDocument();
    expect(within(quotes).getByText("«Har førerkort klasse B og egen bil»")).toBeInTheDocument();
    expect(within(quotes).queryByText("Skytjenester")).not.toBeInTheDocument();

    expect(screen.getByText(EXAMPLE_BADGE)).toBeInTheDocument();
    const badge = screen.getByText(EXAMPLE_BADGE);
    expect(badge.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const line = screen.getByText(DEMO_MARGIN_LINE);
    expect(line).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent).not.toContain("!");
  });

  it("orders the regions nav, reading column, sidenotes", () => {
    const { container } = renderView();
    const main = container.querySelector("main")!;
    const regions = Array.from(main.children);
    expect(regions).toHaveLength(3);
    expect(within(regions[0] as HTMLElement).getByRole("navigation", { name: TOC_LABEL })).toBe(
      screen.getByRole("navigation", { name: TOC_LABEL }),
    );
    expect(within(regions[1] as HTMLElement).getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      within(regions[2] as HTMLElement)
        .getAllByRole("complementary")
        .map((el) => el.textContent),
    ).toEqual([
      SIDENOTE_SCORE_TITLE + SIDENOTE_SCORE_TEXT,
      expect.stringContaining(SIDENOTE_QUOTES_TITLE),
    ]);
  });

  it("shows no lede and a zero partial row when nothing is partial", () => {
    renderView({
      ...EXAMPLE,
      potential_score: null,
      requirements: EXAMPLE.requirements.filter((r) => r.status !== "partial"),
      counts: { ...EXAMPLE.counts, partial: { must: 0, should: 0, total: 0 } },
    });
    expect(screen.queryByText(/Fikser du/)).not.toBeInTheDocument();
    expect(
      screen.getByText("Dette kan bli tydeligere – 0 krav delvis truffet"),
    ).toBeInTheDocument();
  });

  it("uses the singular lede for one partial requirement", () => {
    renderView({
      ...EXAMPLE,
      potential_score: 80,
      counts: { ...EXAMPLE.counts, partial: { must: 1, should: 0, total: 1 } },
    });
    expect(
      screen.getByText(`Fikser du det delvis truffede kravet, kan du nå 80${NBSP}%.`, EXACT),
    ).toBeInTheDocument();
  });

  it("shows no downgrade text and the all-found sidenote without downgrades", () => {
    renderView({
      ...EXAMPLE,
      requirements: EXAMPLE.requirements.map((r) => ({
        ...r,
        downgraded: false,
        rejected_quote: null,
      })),
      counts: { ...EXAMPLE.counts, downgraded: 0 },
    });
    expect(screen.getByText("Dette mangler – 2 krav mangler · 2 bør-krav")).toBeInTheDocument();
    expect(screen.queryByText(/nedgradert/)).not.toBeInTheDocument();
    const quotes = screen.getByRole("complementary", { name: SIDENOTE_QUOTES_TITLE });
    expect(within(quotes).getByText(QUOTES_ALL_FOUND)).toBeInTheDocument();
  });

  it("formats half points with a decimal comma", () => {
    renderView({ ...EXAMPLE, points_achieved: 6.5, points_max: 11 });
    expect(screen.getByText("6,5 av 11 poeng")).toBeInTheDocument();
  });

  it("shows neither badge nor margin line outside demo mode", () => {
    renderView(EXAMPLE, false);
    expect(screen.queryByText(EXAMPLE_BADGE)).not.toBeInTheDocument();
    expect(screen.queryByText(DEMO_MARGIN_LINE)).not.toBeInTheDocument();
  });

  it("calls onBack from «← Endre CV eller annonse» inside the nav", () => {
    const onBack = vi.fn();
    renderView(EXAMPLE, false, onBack);
    const nav = screen.getByRole("navigation", { name: TOC_LABEL });
    fireEvent.click(within(nav).getByRole("button", { name: BACK_TO_INPUT }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe("ResultView table of contents", () => {
  it("lists four items with sign and count, and marks only «Oversikt»", () => {
    renderView();
    const nav = screen.getByRole("navigation", { name: TOC_LABEL });
    expect(within(nav).getByText(TOC_LABEL).tagName).toBe("P");
    expect(within(nav).queryByRole("heading")).not.toBeInTheDocument();
    const links = within(within(nav).getByRole("list")).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#oversikt",
      "#bra",
      "#tydeligere",
      "#mangler",
    ]);
    expect(links.map((link) => link.textContent)).toEqual([
      `Oversikt 63${NBSP}%`,
      "Dette er bra 4",
      "Dette kan bli tydeligere 2",
      "Dette mangler 2",
    ]);
    for (const link of links) {
      expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    }
    expect(links[0]).toHaveAttribute("aria-current", "step");
    expect(links[0]).toHaveClass("bg-toc-active");
    for (const link of links.slice(1)) {
      expect(link).not.toHaveAttribute("aria-current");
      expect(link).not.toHaveClass("bg-toc-active");
    }
    expect(links[1].querySelector("svg")).toHaveAttribute("data-status", "met");
    expect(links[2].querySelector("svg")).toHaveAttribute("data-status", "partial");
    expect(links[3].querySelector("svg")).toHaveAttribute("data-status", "missing");
  });
});

describe("ResultView reads counts from the response", () => {
  it("takes the TOC counts, rows and downgrade suffix from counts, not requirements", () => {
    renderView({
      ...EXAMPLE,
      counts: {
        ...EXAMPLE.counts,
        met: { must: 5, should: 4, total: 9 },
        downgraded: 3,
      },
    });
    const nav = screen.getByRole("navigation", { name: TOC_LABEL });
    expect(within(nav).getAllByRole("link")[1].textContent).toBe("Dette er bra 9");
    expect(
      screen.getByText("Dette er bra – 9 krav truffet · 5 må-krav, 4 bør-krav"),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Dette mangler – /).textContent).toMatch(
      / · 3 nedgradert av sitatkontrollen$/,
    );
  });

  it("lists downgraded requirements in response order in «Sitatkontrollen»", () => {
    const downgrade = (r: Req, quote: string): Req => ({
      ...r,
      status: "missing",
      quote: null,
      hint: null,
      downgraded: true,
      rejected_quote: quote,
    });
    const requirements = [...EXAMPLE.requirements];
    requirements[1] = downgrade(requirements[1], "Sitat B");
    requirements[6] = downgrade(requirements[6], "Sitat A");
    renderView({ ...EXAMPLE, requirements, counts: { ...EXAMPLE.counts, downgraded: 3 } });
    const quotes = screen.getByRole("complementary", { name: SIDENOTE_QUOTES_TITLE });
    expect(
      within(quotes)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual([
      "Python«Sitat B»",
      "Skytjenester«Sitat A»",
      "Førerkort klasse B«Har førerkort klasse B og egen bil»",
    ]);
  });
});

describe("ResultView score strip", () => {
  it("has one aria-hidden segment per requirement in order, must twice as wide", () => {
    renderView();
    const strip = screen.getByTestId("score-strip");
    expect(strip).toHaveAttribute("aria-hidden", "true");
    const segments = Array.from(strip.children) as HTMLElement[];
    expect(segments.map((s) => s.dataset.status)).toEqual(
      EXAMPLE.requirements.map((r) => r.status),
    );
    segments.forEach((segment, i) => {
      const r = EXAMPLE.requirements[i];
      expect(segment).toHaveClass(r.type === "must" ? "grow-2" : "grow");
      expect(segment).not.toHaveClass(r.type === "must" ? "grow" : "grow-2");
      if (r.status === "met") expect(segment).toHaveClass("bg-status-met");
      if (r.status === "partial") {
        expect(segment).toHaveClass("border-solid", "border-status-partial");
        expect(segment.firstElementChild).toHaveClass("w-1/2", "bg-status-partial");
      }
      if (r.status === "missing") {
        expect(segment).toHaveClass("border-dashed", "border-status-missing");
        expect(segment.children).toHaveLength(0);
      }
    });
  });
});

describe("ResultView links", () => {
  it("links the distribution rows and «Neste» to the steps", () => {
    renderView();
    expect(
      screen.getByText("Dette er bra – 4 krav truffet · 3 må-krav, 1 bør-krav").closest("a"),
    ).toHaveAttribute("href", "#bra");
    expect(
      screen
        .getByText("Dette kan bli tydeligere – 2 krav delvis truffet · 1 må-krav, 1 bør-krav")
        .closest("a"),
    ).toHaveAttribute("href", "#tydeligere");
    expect(screen.getByText(/^Dette mangler – /).closest("a")).toHaveAttribute("href", "#mangler");
    expect(screen.getByRole("link", { name: NEXT_GOOD })).toHaveAttribute("href", "#bra");
    expect(screen.getByText(STEP_PROGRESS_1)).toBeInTheDocument();
  });
});

function tocLinks() {
  const nav = screen.getByRole("navigation", { name: TOC_LABEL });
  return within(within(nav).getByRole("list")).getAllByRole("link");
}

function itemTexts() {
  const section = screen.getByRole("heading", { level: 1 }).closest("section")!;
  return within(within(section).getByRole("list"))
    .getAllByRole("listitem")
    .map((li) => li.querySelector("p.text-title")!.textContent);
}

describe("ResultView steps", () => {
  it("shows step 2 on hashchange to #bra with focus, items, TOC and progress", () => {
    renderView();
    goTo("#bra");

    const heading = screen.getByRole("heading", { level: 1, name: "Dette er bra." });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(heading).toHaveClass("text-display", "w-fit");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("Sitatene viser hvor i CV-en det står, ordrett.")).toBeInTheDocument();
    expect(itemTexts()).toEqual(["Bachelorgrad", "Python", "Norsk", "Scrum"]);
    expect(screen.getAllByText(QUOTE_LABEL)).toHaveLength(4);
    const quote = screen.getAllByText("«sitat»")[0];
    expect(quote).toHaveClass("bg-highlight", "box-decoration-clone");
    expect(quote.parentElement).toHaveClass("italic", "text-quote", "font-serif");
    expect(screen.queryByText(HINT_LABEL)).not.toBeInTheDocument();
    expect(screen.getAllByText("Truffet")).toHaveLength(4);
    expect(screen.getAllByText("Truffet")[0]).toHaveClass("text-label", "text-status-met");

    const links = tocLinks();
    expect(links.filter((l) => l.hasAttribute("aria-current"))).toEqual([links[1]]);
    expect(links[1]).toHaveAttribute("aria-current", "step");
    expect(links[1]).toHaveClass("bg-toc-active");
    expect(links[0]).not.toHaveClass("bg-toc-active");

    expect(screen.getByText("Trinn 2 av 4")).toBeInTheDocument();
    expect(screen.queryByText(STEP_PROGRESS_1)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: PREV_OVERVIEW })).toHaveAttribute("href", "#oversikt");
    expect(screen.getByRole("link", { name: NEXT_PARTIAL })).toHaveAttribute("href", "#tydeligere");
    expect(screen.queryByText(CLOSING_HEADING)).not.toBeInTheDocument();
    // The overview is gone, the sidenotes stay.
    expect(screen.queryByText(MATCH_SCORE_AGAINST)).not.toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: SIDENOTE_QUOTES_TITLE })).toBeInTheDocument();
  });

  it("keeps response order within a step, must and should as received", () => {
    renderView({
      ...EXAMPLE,
      requirements: [
        req("Bør først", "should", "met"),
        req("Må etter", "must", "met"),
        req("Annet", "must", "missing"),
        req("Bør sist", "should", "met"),
      ],
    });
    goTo("#bra");
    expect(itemTexts()).toEqual(["Bør først", "Må etter", "Bør sist"]);
    const badges = screen.getAllByText(/^(Må|Bør)-krav$/);
    expect(badges.map((b) => b.textContent)).toEqual(["Bør-krav", "Må-krav", "Bør-krav"]);
    expect(badges[0]).toHaveClass("border", "border-ink", "text-ink");
    expect(badges[0]).not.toHaveClass("bg-ink");
    expect(badges[1]).toHaveClass("bg-ink", "text-on-ink");
    // Same size and weight as the status word, so the type is noticed (SM-5, field 15).
    for (const badge of badges) expect(badge).toHaveClass("text-label");
  });

  it("shows partial requirements with quote, hint label and hint", () => {
    renderView({
      ...EXAMPLE,
      requirements: EXAMPLE.requirements.map((r) =>
        r.status === "partial" ? { ...r, quote: `Sitat ${r.text}`, hint: `Hint ${r.text}` } : r,
      ),
    });
    goTo("#tydeligere");
    expect(
      screen.getByRole("heading", { level: 1, name: "Dette kan bli tydeligere." }),
    ).toHaveFocus();
    expect(itemTexts()).toEqual(["SQL", "Dataanalyse"]);
    expect(screen.getByText("«Sitat SQL»")).toBeInTheDocument();
    expect(screen.getByText("Hint SQL")).toHaveClass("text-body");
    expect(screen.getByText("Hint Dataanalyse")).toBeInTheDocument();
    expect(screen.getAllByText(HINT_LABEL)).toHaveLength(2);
    expect(screen.getAllByText(HINT_LABEL)[0]).toHaveClass("text-label", "text-status-partial");
    expect(screen.getAllByText("Delvis truffet")[0]).toHaveClass("text-status-partial");
    expect(screen.getByText("Må-krav")).toBeInTheDocument();
    expect(screen.getByText("Bør-krav")).toBeInTheDocument();
    const progress = screen.getByText("Trinn 3 av 4");
    const dots = Array.from(
      progress.parentElement!.querySelector('[aria-hidden="true"]')!.children,
    );
    expect(dots).toHaveLength(4);
    expect(dots.map((dot) => dot.classList.contains("bg-ink"))).toEqual([true, true, true, false]);
    expect(screen.getByRole("link", { name: PREV_GOOD })).toHaveAttribute("href", "#bra");
    expect(screen.getByRole("link", { name: NEXT_MISSING })).toHaveAttribute("href", "#mangler");
    expect(tocLinks()[2]).toHaveAttribute("aria-current", "step");
  });

  it("shows missing requirements with hints, the downgraded hint and the closing", () => {
    const onBack = vi.fn();
    const { container } = renderView(EXAMPLE, false, onBack);
    goTo("#mangler");
    expect(screen.getByRole("heading", { level: 1, name: "Dette mangler." })).toHaveFocus();
    expect(itemTexts()).toEqual(["Skytjenester", "Førerkort klasse B"]);
    expect(screen.queryByText(QUOTE_LABEL)).not.toBeInTheDocument();
    expect(screen.getAllByText(HINT_LABEL)).toHaveLength(2);
    expect(screen.getByText("hint")).toBeInTheDocument();
    expect(screen.getByText(DOWNGRADED_HINT)).toBeInTheDocument();
    expect(screen.getAllByText("Mangler")[0]).toHaveClass("text-status-missing");

    expect(screen.getByRole("heading", { level: 2, name: CLOSING_HEADING })).toHaveClass(
      "font-serif",
      "text-title",
    );
    expect(screen.getByText(CLOSING_TEXT)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Neste/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: PREV_PARTIAL })).toHaveAttribute("href", "#tydeligere");
    expect(screen.getByRole("link", { name: BACK_TO_OVERVIEW })).toHaveAttribute(
      "href",
      "#oversikt",
    );
    const progress = screen.getByText("Trinn 4 av 4");
    expect(
      screen.getByText(CLOSING_TEXT).compareDocumentPosition(progress) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(tocLinks()[3]).toHaveAttribute("aria-current", "step");

    fireEvent.click(screen.getByRole("button", { name: EDIT_CV_OR_AD }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain("!");
  });

  it("shows the downgraded hint even when a hint is set, and no block without one", () => {
    renderView({
      ...EXAMPLE,
      requirements: [
        req("Nedgradert", "must", "missing", { downgraded: true, hint: "Annet hint" }),
        req("Uten hint", "should", "missing", { hint: null }),
      ],
    });
    goTo("#mangler");
    expect(screen.getByText(DOWNGRADED_HINT)).toBeInTheDocument();
    expect(screen.queryByText("Annet hint")).not.toBeInTheDocument();
    expect(screen.getAllByText(HINT_LABEL)).toHaveLength(1);
  });

  it("shows no quote for a missing requirement even when one is set", () => {
    renderView({
      ...EXAMPLE,
      requirements: [req("Med sitat", "must", "missing", { quote: "x" })],
    });
    goTo("#mangler");
    expect(screen.queryByText(QUOTE_LABEL)).not.toBeInTheDocument();
    expect(screen.queryByText("x")).not.toBeInTheDocument();
    expect(screen.queryByText("«x»")).not.toBeInTheDocument();
  });

  it("shows no hint for a met requirement even when one is set", () => {
    renderView({ ...EXAMPLE, requirements: [req("Med hint", "must", "met", { hint: "y" })] });
    goTo("#bra");
    expect(screen.queryByText(HINT_LABEL)).not.toBeInTheDocument();
    expect(screen.queryByText("y")).not.toBeInTheDocument();
  });

  it("shows no quote block for a met requirement without a quote", () => {
    renderView({ ...EXAMPLE, requirements: [req("Uten sitat", "must", "met", { quote: null })] });
    goTo("#bra");
    expect(screen.queryByText(QUOTE_LABEL)).not.toBeInTheDocument();
  });

  it("shows the empty sentence and both links in an empty step", () => {
    renderView({
      ...EXAMPLE,
      potential_score: null,
      requirements: EXAMPLE.requirements.filter((r) => r.status !== "partial"),
      counts: { ...EXAMPLE.counts, partial: { must: 0, should: 0, total: 0 } },
    });
    goTo("#tydeligere");
    const heading = screen.getByRole("heading", { level: 1, name: "Dette kan bli tydeligere." });
    expect(heading).toHaveFocus();
    expect(screen.getByText(STEP_EMPTY)).toBeInTheDocument();
    expect(within(heading.closest("section")!).queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: PREV_GOOD })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: NEXT_MISSING })).toBeInTheDocument();
  });

  it.each(["#foo", ""])("shows the overview for the hash %j", (hash) => {
    renderView();
    goTo("#bra");
    goTo(hash);
    expect(screen.getByRole("heading", { level: 1, name: `Du er på 63${NBSP}%.` })).toHaveFocus();
    expect(tocLinks()[0]).toHaveAttribute("aria-current", "step");
    expect(screen.getByText(STEP_PROGRESS_1)).toBeInTheDocument();
    expect(window.location.hash).toBe(hash);
  });

  it("reads the hash on mount", () => {
    window.history.replaceState(null, "", "#tydeligere");
    renderView();
    expect(
      screen.getByRole("heading", { level: 1, name: "Dette kan bli tydeligere." }),
    ).toHaveFocus();
  });

  it("follows back/forward from #mangler to #tydeligere", () => {
    renderView();
    goTo("#mangler");
    goTo("#tydeligere");
    expect(
      screen.getByRole("heading", { level: 1, name: "Dette kan bli tydeligere." }),
    ).toHaveFocus();
    expect(tocLinks()[2]).toHaveAttribute("aria-current", "step");
    expect(tocLinks()[3]).not.toHaveAttribute("aria-current");
  });

  it("moves focus to the new step when «Neste» is followed", async () => {
    renderView();
    goTo("#bra");
    fireEvent.click(screen.getByRole("link", { name: NEXT_PARTIAL }));
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 1, name: "Dette kan bli tydeligere." }),
      ).toHaveFocus(),
    );
    expect(window.location.hash).toBe("#tydeligere");
  });

  it("moves focus to «Dette mangler» when its distribution row is followed", async () => {
    renderView();
    fireEvent.click(screen.getByText(/^Dette mangler – /).closest("a")!);
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Dette mangler." })).toHaveFocus(),
    );
    expect(window.location.hash).toBe("#mangler");
  });

  it("moves focus to «Dette er bra» when «Neste: Dette er bra» is followed", async () => {
    renderView();
    fireEvent.click(screen.getByRole("link", { name: NEXT_GOOD }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Dette er bra." })).toHaveFocus(),
    );
    expect(window.location.hash).toBe("#bra");
  });

  it("removes the same hashchange listener on unmount that it added", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderView();
    const added = add.mock.calls.filter(([type]) => type === "hashchange");
    expect(added).toHaveLength(1);
    const before = remove.mock.calls.length;
    unmount();
    const removed = remove.mock.calls.slice(before).filter(([type]) => type === "hashchange");
    expect(removed).toHaveLength(1);
    expect(removed[0][1]).toBe(added[0][1]);
    add.mockRestore();
    remove.mockRestore();
  });

  it("links «Vis alt på én side» to #alt in single-step views", () => {
    renderView();
    const nav = screen.getByRole("navigation", { name: TOC_LABEL });
    const link = within(nav).getByRole("link", { name: SHOW_ALL });
    expect(link).toHaveAttribute("href", "#alt");
    expect(link).toHaveClass("text-clay", "underline");
    expect(
      link.compareDocumentPosition(within(nav).getByRole("button", { name: BACK_TO_INPUT })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(nav.parentElement).toHaveClass(
      "min-[1280px]:sticky",
      "min-[1280px]:top-6",
      "self-start",
    );
  });
});

describe("ResultView all on one page", () => {
  it("stacks overview, three steps and the closing with one h1", () => {
    renderView(EXAMPLE, true);
    goTo("#alt");

    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe(`Du er på 63${NBSP}%.`);
    expect(h1s[0]).toHaveFocus();
    expect(screen.getByText(EXAMPLE_BADGE)).toBeInTheDocument();

    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((h) => h.textContent)
      .filter((t) => t !== SIDENOTE_SCORE_TITLE && t !== SIDENOTE_QUOTES_TITLE);
    expect(headings).toEqual([
      DISTRIBUTION_HEADING,
      "Dette er bra.",
      "Dette kan bli tydeligere.",
      "Dette mangler.",
      CLOSING_HEADING,
    ]);
    expect(screen.getByRole("heading", { level: 2, name: "Dette er bra." })).not.toHaveAttribute(
      "tabindex",
    );
    expect(screen.getByText(DOWNGRADED_HINT)).toBeInTheDocument();
    expect(screen.getAllByText(QUOTE_LABEL)).toHaveLength(6);

    expect(screen.queryByRole("link", { name: NEXT_GOOD })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: NEXT_PARTIAL })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: PREV_OVERVIEW })).not.toBeInTheDocument();
    expect(screen.queryByText(/^Trinn \d av 4$/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: EDIT_CV_OR_AD })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: PREV_PARTIAL })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: BACK_TO_OVERVIEW })).toBeInTheDocument();

    for (const link of tocLinks()) expect(link).not.toHaveAttribute("aria-current");
    const nav = screen.getByRole("navigation", { name: TOC_LABEL });
    expect(within(nav).getByRole("link", { name: SHOW_ONE })).toHaveAttribute("href", "#oversikt");
    expect(within(nav).queryByRole("link", { name: SHOW_ALL })).not.toBeInTheDocument();
    expect(screen.getByText(DEMO_MARGIN_LINE)).toBeInTheDocument();
  });
});

describe("Good match", () => {
  const GOOD: AnalysisResult = { ...EXAMPLE, match_score: 92, show_good_match: true };

  function question() {
    return screen.queryByRole("heading", { level: 2, name: GOOD_MATCH_QUESTION });
  }

  it("shows the question with «Ja» primary and «Nei» secondary between the distribution and «Neste»", () => {
    renderView(GOOD);

    const heading = question()!;
    expect(heading).toHaveClass("font-serif", "text-headline", "text-ink");
    const section = heading.closest("section")!;
    expect(section).toHaveAttribute("aria-labelledby", heading.id);
    expect(section).toHaveClass("border-y", "border-ink");
    expect(section.className).not.toMatch(/shadow|bg-|rounded/);

    const yes = screen.getByRole("button", { name: GOOD_MATCH_YES });
    const no = screen.getByRole("button", { name: GOOD_MATCH_NO });
    expect(yes).toHaveClass("bg-ink");
    expect(no).toHaveClass("border-ink", "bg-transparent");
    expect(yes.compareDocumentPosition(no) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const distribution = screen.getByRole("heading", { level: 2, name: DISTRIBUTION_HEADING });
    const next = screen.getByRole("link", { name: NEXT_GOOD });
    expect(
      distribution.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(heading.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The score heading keeps focus on mount.
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it.each([
    ["score 89", 89],
    ["score 95", 95],
  ])("shows no question when the flag is false (%s)", (_name, score) => {
    renderView({ ...EXAMPLE, match_score: score, show_good_match: false });
    expect(question()).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: GOOD_MATCH_YES })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: GOOD_MATCH_NO })).not.toBeInTheDocument();
  });

  it("shows the question for a low score when the flag is true", () => {
    renderView({ ...EXAMPLE, match_score: 10, show_good_match: true });
    expect(question()).toBeInTheDocument();
  });

  it("closes on «Nei» and leaves the view, hash and fields alone", () => {
    window.sessionStorage.setItem("cvjobb:fields", JSON.stringify({ v: 1, cv: "c", annonse: "a" }));
    goTo("#oversikt");
    renderView(GOOD);
    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_NO }));

    expect(question()).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(window.location.hash).toBe("#oversikt");
    expect(JSON.parse(window.sessionStorage.getItem("cvjobb:fields")!)).toEqual({
      v: 1,
      cv: "c",
      annonse: "a",
    });
  });

  it("moves focus to the score heading on «Nei»", () => {
    renderView(GOOD);
    const no = screen.getByRole("button", { name: GOOD_MATCH_NO });
    no.focus();
    fireEvent.click(no);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("swaps «Ja»/«Nei» for a focused «Analyser ny annonse» on «Ja»", () => {
    const onNewAd = vi.fn();
    renderView(GOOD, false, () => {}, onNewAd);
    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_YES }));

    expect(question()).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: GOOD_MATCH_YES })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: GOOD_MATCH_NO })).not.toBeInTheDocument();
    const newAd = screen.getByRole("button", { name: NEW_AD });
    expect(newAd).toHaveClass("bg-ink");
    expect(newAd).toHaveFocus();

    fireEvent.click(newAd);
    expect(onNewAd).toHaveBeenCalledTimes(1);
  });

  it("stays closed across views", () => {
    renderView(GOOD);
    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_NO }));
    goTo("#bra");
    expect(question()).not.toBeInTheDocument();
    goTo("#oversikt");
    expect(question()).not.toBeInTheDocument();
  });

  it("keeps «Analyser ny annonse» across views without stealing focus", () => {
    renderView(GOOD);
    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_YES }));
    goTo("#bra");
    goTo("#oversikt");
    expect(screen.getByRole("button", { name: NEW_AD })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("shows the question in the stacked overview of #alt", () => {
    goTo("#alt");
    renderView(GOOD);
    expect(question()).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: NEXT_GOOD })).not.toBeInTheDocument();
  });

  it("asks again in a fresh mount (a new analysis)", () => {
    const { unmount } = renderView(GOOD);
    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_NO }));
    unmount();
    renderView(GOOD);
    expect(question()).toBeInTheDocument();
  });
});
