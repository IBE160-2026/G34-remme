"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";

import { ExampleBadge } from "@/components/example-badge";
import { GoodMatch, type GoodMatchState } from "@/components/result/good-match";
import {
  FOCUS_RING,
  STATUSES,
  STATUS_HASHES,
  StatusSign,
  StepProgress,
} from "@/components/result/shared";
import { Closing, StepSection, StepView } from "@/components/result/steps";
import { buttonVariants } from "@/components/ui/button";
import type { AnalysisResult } from "@/lib/api/client";
import {
  BACK_TO_INPUT,
  DEMO_MARGIN_LINE,
  DISTRIBUTION_HEADING,
  MATCH_SCORE_AGAINST,
  NEXT_GOOD,
  QUOTES_ALL_FOUND,
  SHOW_ALL,
  SHOW_ONE,
  SIDENOTE_QUOTES_TITLE,
  SIDENOTE_SCORE_TEXT,
  SIDENOTE_SCORE_TITLE,
  STATUS_LABELS,
  TOC_LABEL,
  TOC_OVERVIEW,
  formatDistribution,
  formatPercent,
  formatPointsLine,
  formatPotential,
  formatQuote,
  formatScore,
  type RequirementStatus,
} from "@/lib/messages";
import { cn } from "@/lib/utils";

export type ResultViewProps = {
  result: AnalysisResult;
  /** Demo mode from `/api/status`: adds the «Eksempeldata» badge and the margin line. */
  demo?: boolean;
  onBack: () => void;
  /** «Analyser ny annonse» after «Ja» on the Good-match question. */
  onNewAd: () => void;
};

type View = "oversikt" | "bra" | "tydeligere" | "mangler" | "alt";

const VIEWS: readonly View[] = ["oversikt", "bra", "tydeligere", "mangler", "alt"];

const VIEW_STATUS: Partial<Record<View, RequirementStatus>> = {
  bra: "met",
  tydeligere: "partial",
  mangler: "missing",
};

/** The view named by the hash; any other or empty hash is the overview (the hash is left as is). */
function readView(): View {
  if (typeof window === "undefined") return "oversikt";
  const hash = window.location.hash.slice(1);
  return VIEWS.find((view) => view === hash) ?? "oversikt";
}

/**
 * The result in three regions: the «Gjennomgang» table of contents on the left, the reading
 * column and the sidenotes on the right. Rendered as siblings so the parent `<main>` grid places
 * them. The hash is the router: it picks the overview, one of the three steps, or all four
 * stacked (`#alt`), and is read on mount and on every `hashchange`. Navigation is plain links,
 * so browser back/forward work. The view's heading takes focus on mount and on every view change
 * (the score for the overview and `#alt`). Every number comes straight from the response.
 */
export function ResultView({ result, demo = false, onBack, onNewAd }: ResultViewProps) {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const [view, setView] = useState<View>(readView);
  // Lives here, not in Overview, so the answer survives a trip through the steps.
  const [goodMatch, setGoodMatch] = useState<GoodMatchState>("ask");

  function answerGoodMatch(state: GoodMatchState) {
    setGoodMatch(state);
    // «Nei» removes the focused button; the score heading takes focus instead of <body>.
    if (state === "closed") headingRef.current?.focus();
  }
  const [focusRequest, setFocusRequest] = useState(0);

  useEffect(() => {
    function onHashChange() {
      setView(readView());
      setFocusRequest((n) => n + 1);
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    headingRef.current?.focus();
  }, [focusRequest]);

  const status = VIEW_STATUS[view];

  return (
    <>
      <div className="self-start min-[1280px]:sticky min-[1280px]:top-6">
        <Toc result={result} view={view} onBack={onBack} />
        {demo ? (
          <p
            aria-hidden="true"
            className="absolute top-0 left-[calc(100%+var(--spacing-3))] hidden rotate-180 text-meta tracking-[0.12em] whitespace-nowrap text-ink-muted [writing-mode:vertical-rl] min-[1280px]:block"
          >
            {DEMO_MARGIN_LINE}
          </p>
        ) : null}
      </div>

      {status !== undefined ? (
        <StepView
          status={status}
          requirements={result.requirements}
          headingRef={headingRef}
          onBack={onBack}
        />
      ) : (
        <div className="flex flex-col gap-7">
          <Overview
            result={result}
            demo={demo}
            stacked={view === "alt"}
            headingRef={headingRef}
            goodMatch={goodMatch}
            onGoodMatch={answerGoodMatch}
            onNewAd={onNewAd}
          />
          {view === "alt" ? (
            <>
              {STATUSES.map((s) => (
                <StepSection key={s} status={s} requirements={result.requirements} level={2} />
              ))}
              <Closing onBack={onBack} />
            </>
          ) : null}
        </div>
      )}

      <Sidenotes requirements={result.requirements} downgradedCount={result.counts.downgraded} />
    </>
  );
}

type OverviewProps = {
  result: AnalysisResult;
  demo: boolean;
  /** In `#alt` the steps follow directly, so «Neste» and the dots are left out. */
  stacked: boolean;
  headingRef: Ref<HTMLHeadingElement>;
  goodMatch: GoodMatchState;
  onGoodMatch: (state: GoodMatchState) => void;
  onNewAd: () => void;
};

/**
 * Step 1: the score sentence, potential score, strip, distribution rows and, when the backend
 * says so, the Good-match question.
 */
function Overview({
  result,
  demo,
  stacked,
  headingRef,
  goodMatch,
  onGoodMatch,
  onNewAd,
}: OverviewProps) {
  const { counts } = result;
  return (
    <div className="flex flex-col gap-5">
      {demo ? (
        <div>
          <ExampleBadge />
        </div>
      ) : null}
      <div aria-live="polite">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className={cn("w-fit font-serif text-score text-ink", FOCUS_RING)}
        >
          {formatScore(result.match_score)}
        </h1>
      </div>
      {result.potential_score !== null ? (
        <p className="font-serif text-lede text-ink">
          {formatPotential(counts.partial.total, result.potential_score)}
        </p>
      ) : null}
      <p className="text-meta text-ink-muted">{MATCH_SCORE_AGAINST}</p>
      <div className="flex flex-col gap-2">
        <ScoreStrip requirements={result.requirements} />
        <p className="text-meta text-ink">
          {formatPointsLine(result.points_achieved, result.points_max)}
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-label text-ink">{DISTRIBUTION_HEADING}</h2>
        <ul className="flex flex-col border-y border-rule">
          {STATUSES.map((status) => (
            <li key={status} className="border-t border-rule first:border-t-0">
              <a
                href={STATUS_HASHES[status]}
                className={cn("flex items-center gap-3 py-3 text-body text-ink", FOCUS_RING)}
              >
                <StatusSign status={status} />
                <span>
                  {formatDistribution(
                    status,
                    counts[status],
                    status === "missing" ? counts.downgraded : 0,
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {result.show_good_match === true ? (
        <GoodMatch state={goodMatch} onChange={onGoodMatch} onNewAd={onNewAd} />
      ) : null}

      {stacked ? null : (
        <div className="flex flex-col items-start gap-4 pt-2">
          <a href="#bra" className={buttonVariants({ variant: "primary" })}>
            {NEXT_GOOD}
          </a>
          <StepProgress step={1} />
        </div>
      )}
    </div>
  );
}

type TocProps = { result: AnalysisResult; view: View; onBack: () => void };

function Toc({ result, view, onBack }: TocProps) {
  const items: { href: string; label: string; count: string; sign: ReactNode }[] = [
    {
      href: "#oversikt",
      label: TOC_OVERVIEW,
      count: formatPercent(result.match_score),
      sign: <OverviewDot />,
    },
    ...STATUSES.map((status) => ({
      href: STATUS_HASHES[status],
      label: STATUS_LABELS[status],
      count: String(result.counts[status].total),
      sign: <StatusSign status={status} />,
    })),
  ];
  const marginLink = cn(
    "text-left text-label text-clay underline decoration-clay decoration-1 underline-offset-2",
    FOCUS_RING,
  );
  return (
    <nav aria-label={TOC_LABEL} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-label text-ink">{TOC_LABEL}</p>
        <ol className="flex flex-col gap-1">
          {items.map((item) => {
            const active = item.href === `#${view}`;
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-sm px-2 py-1 text-body text-ink",
                    active && "bg-toc-active",
                    FOCUS_RING,
                  )}
                >
                  {item.sign}
                  <span className="grow">{item.label}</span>{" "}
                  <span className="text-meta text-ink-muted">{item.count}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex flex-col items-start gap-3">
        {view === "alt" ? (
          <a href="#oversikt" className={marginLink}>
            {SHOW_ONE}
          </a>
        ) : (
          <a href="#alt" className={marginLink}>
            {SHOW_ALL}
          </a>
        )}
        <button type="button" onClick={onBack} className={marginLink}>
          {BACK_TO_INPUT}
        </button>
      </div>
    </nav>
  );
}

function OverviewDot() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" className="shrink-0">
      <circle cx="7" cy="7" r="2.5" className="fill-ink" />
    </svg>
  );
}

function ScoreStrip({ requirements }: { requirements: AnalysisResult["requirements"] }) {
  return (
    <div aria-hidden="true" data-testid="score-strip" className="flex h-4 gap-1">
      {requirements.map((requirement, index) => (
        <span
          key={index}
          data-status={requirement.status}
          data-type={requirement.type}
          className={cn(
            "flex basis-0",
            requirement.type === "must" ? "grow-2" : "grow",
            requirement.status === "met" && "bg-status-met",
            requirement.status === "partial" && "border-[1.5px] border-solid border-status-partial",
            requirement.status === "missing" &&
              "border-[1.5px] border-dashed border-status-missing",
          )}
        >
          {requirement.status === "partial" ? (
            <span className="h-full w-1/2 bg-status-partial" />
          ) : null}
        </span>
      ))}
    </div>
  );
}

function Sidenotes({
  requirements,
  downgradedCount,
}: {
  requirements: AnalysisResult["requirements"];
  /** From the backend's counts (AD-1): the frontend never decides «all quotes found» itself. */
  downgradedCount: number;
}) {
  const downgraded = requirements.filter((requirement) => requirement.downgraded);
  return (
    <div className="flex flex-col gap-7">
      <aside
        aria-labelledby="sidenote-score"
        className="flex flex-col gap-2 border-t border-ink pt-3"
      >
        <h2 id="sidenote-score" className="text-label text-ink">
          {SIDENOTE_SCORE_TITLE}
        </h2>
        <p className="text-meta text-ink-muted">{SIDENOTE_SCORE_TEXT}</p>
      </aside>
      <aside
        aria-labelledby="sidenote-quotes"
        className="flex flex-col gap-2 border-t border-ink pt-3"
      >
        <h2 id="sidenote-quotes" className="text-label text-ink">
          {SIDENOTE_QUOTES_TITLE}
        </h2>
        {downgradedCount === 0 ? (
          <p className="text-meta text-ink-muted">{QUOTES_ALL_FOUND}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {downgraded.map((requirement, index) => (
              <li key={index} className="flex flex-col gap-1 text-meta text-ink-muted">
                <span>{requirement.text}</span>
                {requirement.rejected_quote !== null ? (
                  <span className="font-serif italic">
                    {formatQuote(requirement.rejected_quote)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
