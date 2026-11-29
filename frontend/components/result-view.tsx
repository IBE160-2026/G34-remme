"use client";

import { useEffect, useRef } from "react";

import type { AnalysisResult } from "@/lib/api/client";
import { BACK_TO_INPUT, formatScore } from "@/lib/messages";

export type ResultViewProps = {
  result: AnalysisResult;
  onBack: () => void;
};

/**
 * Minimal result view: the score sentence in a polite live region and the way back to the
 * input. Story 1.6 builds the full overview on top of this. The score takes focus on mount, so
 * focus does not fall to <body> when «Analyser» unmounts and the score is read out.
 */
export function ResultView({ result, onBack }: ResultViewProps) {
  const scoreRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    scoreRef.current?.focus();
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-label text-clay underline decoration-clay decoration-1 underline-offset-2 outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid"
        >
          {BACK_TO_INPUT}
        </button>
      </div>
      <div aria-live="polite">
        <p
          ref={scoreRef}
          tabIndex={-1}
          className="font-serif text-score text-ink outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid"
        >
          {formatScore(result.match_score)}
        </p>
      </div>
    </div>
  );
}
