"use client";

import { useEffect, useRef, useState } from "react";

import { DemoBanner } from "@/components/demo-banner";
import { InputWizard } from "@/components/input-wizard";
import { Intro } from "@/components/intro";
import { ResultView } from "@/components/result-view";
import { analyze, fetchStatus, type AnalysisResult, type StatusResponse } from "@/lib/api/client";
import {
  APP_NAME_SHORT,
  APP_NAME_SUFFIX,
  BACKEND_UNAVAILABLE,
  FOOTER_TEXT,
  HEADER_NO_LOGIN,
  OUTCOME_MESSAGES,
  type MessageOutcome,
} from "@/lib/messages";
import { clearAnnonse, type Fields } from "@/lib/storage";

type Phase =
  | { phase: "input"; startAtCv?: boolean; newAd?: boolean }
  | { phase: "analyzing" }
  | { phase: "message"; outcome: MessageOutcome }
  | { phase: "result"; result: AnalysisResult };

const RESULT_HASH = "#oversikt";

/*
 * Below 1280 px (200 % zoom of a 1280 px window is 640 CSS px) the page is one column: the
 * regions stack in DOM order (table of contents, reading column, sidenotes; intro, wizard), each
 * at most as wide as its column at full width, with a `spacing-5` side margin. From 1280 px the
 * layout is the fixed grid of the mockups. The grid is 1200 px wide, so the side margin stays
 * `spacing-5` up to 1440 px and is `page-margin` (120 px) only from there; between 1280 and
 * 1439 px the page then never scrolls sideways.
 */
const MAIN = "grid items-start gap-column-gap px-5 py-8 min-[1440px]:px-page-margin";
const RESULT_MAIN = `${MAIN} grid-cols-[minmax(0,var(--spacing-reading-column))] min-[1280px]:grid-cols-[var(--spacing-margin-left-width)_var(--spacing-reading-column)_var(--spacing-margin-right-width)]`;
const INPUT_MAIN = `${MAIN} grid-cols-[minmax(0,680px)] min-[1280px]:grid-cols-[400px_680px]`;

/** Removes any hash without a history entry or a `hashchange` event. */
function clearHash() {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

/**
 * The single page. Fetches `/api/status` once per page load; the response drives both the demo
 * banner and the character limit. A failed fetch leaves the limit unknown, shows no banner and
 * shows «Fant ikke backenden …» instead, since «Analyser» cannot be enabled without the limit.
 * Owns the state machine input → analyzing → message | result. The result lives only in React
 * state; a reload always lands on the input view.
 */
export function Home() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  // A failed status fetch leaves the limit unknown, so «Analyser» stays disabled: say why.
  const [statusFailed, setStatusFailed] = useState(false);
  const [state, setState] = useState<Phase>({ phase: "input" });
  const inFlight = useRef(false);

  // A hash left from an earlier result means nothing after a reload (AD-15).
  useEffect(() => {
    clearHash();
  }, []);

  useEffect(() => {
    let active = true;
    fetchStatus().then((result) => {
      if (!active) return;
      setStatus(result);
      setStatusFailed(result === null);
    });
    return () => {
      active = false;
    };
  }, []);

  const demo = status?.demo === true;

  async function runAnalysis(fields: Fields) {
    if (inFlight.current) return;
    inFlight.current = true;
    setState({ phase: "analyzing" });
    try {
      const outcome = await analyze(fields);
      if (outcome.outcome === "result") {
        setState({ phase: "result", result: outcome.result });
        window.history.replaceState(null, "", RESULT_HASH);
      } else {
        setState({ phase: "message", outcome: outcome.outcome });
      }
    } finally {
      inFlight.current = false;
    }
  }

  /** An edit makes an outcome message stale: back to plain input (the wizard stays mounted). */
  function dismissMessage() {
    setState((current) => (current.phase === "message" ? { phase: "input" } : current));
  }

  function backToInput() {
    setState({ phase: "input", startAtCv: true });
    clearHash();
  }

  /** «Analyser ny annonse»: empties the ad (storage first, so the new wizard reads it), keeps the CV. */
  function startNewAd() {
    clearAnnonse();
    setState({ phase: "input", newAd: true });
    clearHash();
  }

  return (
    <>
      <header className="flex flex-wrap items-baseline justify-between gap-x-5 border-b border-rule px-5 py-5 min-[1440px]:px-page-margin">
        <p className="font-serif text-title text-ink">
          {APP_NAME_SHORT} <span className="text-ink-muted">{APP_NAME_SUFFIX}</span>
        </p>
        <p className="text-meta text-ink-muted">{HEADER_NO_LOGIN}</p>
      </header>
      {demo ? <DemoBanner /> : null}
      {state.phase === "result" ? (
        <main className={RESULT_MAIN}>
          <ResultView result={state.result} demo={demo} onBack={backToInput} onNewAd={startNewAd} />
        </main>
      ) : (
        <main className={INPUT_MAIN}>
          <Intro />
          <InputWizard
            demo={demo}
            maxChars={status?.max_chars ?? null}
            analyzing={state.phase === "analyzing"}
            message={
              state.phase === "message"
                ? OUTCOME_MESSAGES[state.outcome]
                : statusFailed
                  ? BACKEND_UNAVAILABLE
                  : null
            }
            onAnalyze={runAnalysis}
            onEdit={dismissMessage}
            startAtCv={state.phase === "input" && state.startAtCv === true}
            cvKept={state.phase === "input" && state.newAd === true}
          />
        </main>
      )}
      <footer className="border-t border-rule px-5 py-5 min-[1440px]:px-page-margin">
        <p className="text-meta text-ink-muted">{FOOTER_TEXT}</p>
      </footer>
    </>
  );
}
