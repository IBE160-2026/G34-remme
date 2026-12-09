import type { Ref } from "react";

import { FOCUS_RING, StatusSign, StepProgress } from "@/components/result/shared";
import { buttonVariants } from "@/components/ui/button";
import type { AnalysisResult } from "@/lib/api/client";
import {
  BACK_TO_OVERVIEW,
  CLOSING_HEADING,
  CLOSING_TEXT,
  DOWNGRADED_HINT,
  EDIT_CV_OR_AD,
  HINT_LABEL,
  NEXT_MISSING,
  NEXT_PARTIAL,
  PREV_GOOD,
  PREV_OVERVIEW,
  PREV_PARTIAL,
  QUOTE_LABEL,
  STATUS_WORDS,
  STEP_EMPTY,
  STEP_HEADINGS,
  STEP_LEDES,
  TYPE_LABELS,
  formatQuote,
  type RequirementStatus,
} from "@/lib/messages";
import { cn } from "@/lib/utils";

type Requirement = AnalysisResult["requirements"][number];

const STATUS_TEXT: Record<RequirementStatus, string> = {
  met: "text-status-met",
  partial: "text-status-partial",
  missing: "text-status-missing",
};

type NavLink = { href: string; label: string };

/** Step number and «Forrige»/«Neste» per step; step 4 ends with the closing instead of «Neste». */
const STEP_NAV: Record<RequirementStatus, { step: number; prev?: NavLink; next?: NavLink }> = {
  met: {
    step: 2,
    prev: { href: "#oversikt", label: PREV_OVERVIEW },
    next: { href: "#tydeligere", label: NEXT_PARTIAL },
  },
  partial: {
    step: 3,
    prev: { href: "#bra", label: PREV_GOOD },
    next: { href: "#mangler", label: NEXT_MISSING },
  },
  missing: { step: 4 },
};

type StepSectionProps = {
  status: RequirementStatus;
  requirements: AnalysisResult["requirements"];
  /** 1 in the single-step view (the heading takes focus), 2 when stacked under the score. */
  level: 1 | 2;
  headingRef?: Ref<HTMLHeadingElement>;
};

/** Heading, lede and the requirements with this status, in response order. */
export function StepSection({ status, requirements, level, headingRef }: StepSectionProps) {
  const items = requirements.filter((requirement) => requirement.status === status);
  const id = `step-${status}`;
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <Heading
        id={id}
        ref={headingRef}
        tabIndex={level === 1 ? -1 : undefined}
        className={cn("w-fit font-serif text-display text-ink", FOCUS_RING)}
      >
        {STEP_HEADINGS[status]}
      </Heading>
      <p className="font-serif text-lede text-ink">{STEP_LEDES[status]}</p>
      {items.length === 0 ? (
        <p className="text-body text-ink">{STEP_EMPTY}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-rule">
          {items.map((requirement, index) => (
            <RequirementItem key={index} requirement={requirement} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RequirementItem({ requirement }: { requirement: Requirement }) {
  const { status } = requirement;
  const quote = status === "missing" ? null : requirement.quote;
  const hint =
    status === "met" ? null : requirement.downgraded ? DOWNGRADED_HINT : requirement.hint;
  return (
    <li className="flex flex-col gap-3 py-5">
      <div className="flex items-center gap-3">
        <span
          data-type={requirement.type}
          className={cn(
            "rounded-sm px-2 py-1 text-label",
            requirement.type === "must"
              ? "bg-ink text-on-ink"
              : "border border-ink bg-transparent text-ink",
          )}
        >
          {TYPE_LABELS[requirement.type]}
        </span>
        <span className="flex items-center gap-2">
          <StatusSign status={status} />
          <span className={cn("text-label", STATUS_TEXT[status])}>{STATUS_WORDS[status]}</span>
        </span>
      </div>
      <p className="font-serif text-title text-ink">{requirement.text}</p>
      {quote !== null ? (
        <div className="flex flex-col gap-1">
          <p className="text-meta text-ink-muted">{QUOTE_LABEL}</p>
          <p className="font-serif text-quote text-ink italic">
            <span className="bg-highlight box-decoration-clone">{formatQuote(quote)}</span>
          </p>
        </div>
      ) : null}
      {hint !== null ? (
        <div className="flex flex-col gap-1">
          <p className={cn("text-label", STATUS_TEXT[status])}>{HINT_LABEL}</p>
          <p className="text-body text-ink">{hint}</p>
        </div>
      ) : null}
    </li>
  );
}

/** «Ferdig med gjennomgangen.» with its three ways on; same in step 4 and in `#alt`. */
export function Closing({ onBack }: { onBack: () => void }) {
  return (
    <section aria-labelledby="closing" className="flex flex-col gap-4 border-t border-rule pt-6">
      <h2 id="closing" className="font-serif text-title text-ink">
        {CLOSING_HEADING}
      </h2>
      <p className="text-body text-ink">{CLOSING_TEXT}</p>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button type="button" onClick={onBack} className={buttonVariants({ variant: "primary" })}>
          {EDIT_CV_OR_AD}
        </button>
        <a href="#tydeligere" className={buttonVariants({ variant: "secondary" })}>
          {PREV_PARTIAL}
        </a>
        <a href="#oversikt" className={buttonVariants({ variant: "secondary" })}>
          {BACK_TO_OVERVIEW}
        </a>
      </div>
    </section>
  );
}

type StepViewProps = {
  status: RequirementStatus;
  requirements: AnalysisResult["requirements"];
  headingRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
};

/** One step on its own: the section with an `h1`, then «Forrige»/«Neste» or the closing. */
export function StepView({ status, requirements, headingRef, onBack }: StepViewProps) {
  const { step, prev, next } = STEP_NAV[status];
  return (
    <div className="flex flex-col gap-6">
      <StepSection status={status} requirements={requirements} level={1} headingRef={headingRef} />
      {status === "missing" ? <Closing onBack={onBack} /> : null}
      <div className="flex flex-col items-start gap-4 pt-2">
        {prev || next ? (
          <div className="flex flex-wrap items-center gap-3">
            {prev ? (
              <a href={prev.href} className={buttonVariants({ variant: "secondary" })}>
                {prev.label}
              </a>
            ) : null}
            {next ? (
              <a href={next.href} className={buttonVariants({ variant: "primary" })}>
                {next.label}
              </a>
            ) : null}
          </div>
        ) : null}
        <StepProgress step={step} />
      </div>
    </div>
  );
}
