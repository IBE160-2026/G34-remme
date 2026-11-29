"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { ExampleBadge } from "@/components/example-badge";
import { buttonVariants } from "@/components/ui/button";
import type { AnalysisResult } from "@/lib/api/client";
import {
  BACK_TO_INPUT,
  DEMO_MARGIN_LINE,
  DISTRIBUTION_HEADING,
  MATCH_SCORE_AGAINST,
  NEXT_GOOD,
  QUOTES_ALL_FOUND,
  SIDENOTE_QUOTES_TITLE,
  SIDENOTE_SCORE_TEXT,
  SIDENOTE_SCORE_TITLE,
  STATUS_LABELS,
  STEP_PROGRESS_1,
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
};

const FOCUS_RING =
  "outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid";

const STATUSES: readonly RequirementStatus[] = ["met", "partial", "missing"];

const STATUS_HASHES: Record<RequirementStatus, string> = {
  met: "#bra",
  partial: "#tydeligere",
  missing: "#mangler",
};

/**
 * The result overview (step 1 of 4) in three regions: the «Gjennomgang» table of contents on the
 * left, the reading column and the sidenotes on the right. Rendered as siblings so the parent
 * `<main>` grid places them. Every number comes straight from the response. The score heading
 * takes focus on mount, so focus does not fall to <body> when «Analyser» unmounts.
 */
export function ResultView({ result, demo = false, onBack }: ResultViewProps) {
  const scoreRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    scoreRef.current?.focus();
  }, []);

  const { counts } = result;

  return (
    <>
      <div className="relative">
        <Toc result={result} onBack={onBack} />
        {demo ? (
          <p
            aria-hidden="true"
            className="absolute top-0 left-[calc(100%+var(--spacing-3))] rotate-180 text-meta tracking-[0.12em] whitespace-nowrap text-ink-muted [writing-mode:vertical-rl]"
          >
            {DEMO_MARGIN_LINE}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-5">
        {demo ? (
          <div>
            <ExampleBadge />
          </div>
        ) : null}
        <div aria-live="polite">
          <h1
            ref={scoreRef}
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

        <div className="flex flex-col items-start gap-4 pt-2">
          <a href="#bra" className={buttonVariants({ variant: "primary" })}>
            {NEXT_GOOD}
          </a>
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="flex items-center gap-2">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "size-2 rounded-full border border-ink",
                    i === 0 ? "bg-ink" : "bg-transparent",
                  )}
                />
              ))}
            </span>
            <p className="text-meta text-ink-muted">{STEP_PROGRESS_1}</p>
          </div>
        </div>
      </div>

      <Sidenotes requirements={result.requirements} />
    </>
  );
}

function Toc({ result, onBack }: { result: AnalysisResult; onBack: () => void }) {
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
  return (
    <nav aria-label={TOC_LABEL} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-label text-ink">{TOC_LABEL}</p>
        <ol className="flex flex-col gap-1">
          {items.map((item, index) => {
            const active = index === 0;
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
      <div>
        <button
          type="button"
          onClick={onBack}
          className={cn(
            "text-left text-label text-clay underline decoration-clay decoration-1 underline-offset-2",
            FOCUS_RING,
          )}
        >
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

/** Status sign: met filled, partial half-filled, missing empty; one 1.5 px stroke. */
export function StatusSign({ status }: { status: RequirementStatus }) {
  const colour = {
    met: "stroke-status-met fill-status-met",
    partial: "stroke-status-partial fill-status-partial",
    missing: "stroke-status-missing fill-status-missing",
  }[status];
  return (
    <svg
      aria-hidden="true"
      data-status={status}
      width="14"
      height="14"
      viewBox="0 0 14 14"
      className={cn("shrink-0", colour)}
    >
      {status === "partial" ? <path d="M7 1.75 A5.25 5.25 0 0 0 7 12.25 Z" stroke="none" /> : null}
      <circle
        cx="7"
        cy="7"
        r="5.25"
        strokeWidth="1.5"
        className={status === "met" ? undefined : "fill-none"}
      />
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

function Sidenotes({ requirements }: { requirements: AnalysisResult["requirements"] }) {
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
        {downgraded.length === 0 ? (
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
