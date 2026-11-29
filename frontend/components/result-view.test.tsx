import { fireEvent, getDefaultNormalizer, render, screen, within } from "@testing-library/react";

import { ResultView } from "@/components/result-view";
import type { AnalysisResult } from "@/lib/api/client";
import {
  BACK_TO_INPUT,
  DEMO_MARGIN_LINE,
  DISTRIBUTION_HEADING,
  EXAMPLE_BADGE,
  MATCH_SCORE_AGAINST,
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

function renderView(result: AnalysisResult = EXAMPLE, demo = false, onBack = () => {}) {
  return render(
    <main>
      <ResultView result={result} demo={demo} onBack={onBack} />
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
    const links = within(nav).getAllByRole("link");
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
