"use client";

import { useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { GOOD_MATCH_NO, GOOD_MATCH_QUESTION, GOOD_MATCH_YES, NEW_AD } from "@/lib/messages";

export type GoodMatchState = "ask" | "closed" | "accepted";

type GoodMatchProps = {
  state: GoodMatchState;
  onChange: (state: GoodMatchState) => void;
  onNewAd: () => void;
};

/**
 * «Godt treff, klar til å søke?» between two ink hairlines. The caller decides whether it shows
 * at all (only from `show_good_match`); this renders nothing once closed. «Ja» swaps the buttons
 * for «Analyser ny annonse» and moves focus to it.
 */
export function GoodMatch({ state, onChange, onNewAd }: GoodMatchProps) {
  const headingId = useId();
  const newAdRef = useRef<HTMLButtonElement | null>(null);
  const focusNewAd = useRef(false);

  useEffect(() => {
    if (state === "accepted" && focusNewAd.current) {
      focusNewAd.current = false;
      newAdRef.current?.focus();
    }
  }, [state]);

  if (state === "closed") return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 border-y border-ink py-5">
      <h2 id={headingId} className="font-serif text-headline text-ink">
        {GOOD_MATCH_QUESTION}
      </h2>
      <div className="flex items-center gap-4">
        {state === "accepted" ? (
          <Button ref={newAdRef} variant="primary" onClick={onNewAd}>
            {NEW_AD}
          </Button>
        ) : (
          <>
            <Button
              variant="primary"
              onClick={() => {
                focusNewAd.current = true;
                onChange("accepted");
              }}
            >
              {GOOD_MATCH_YES}
            </Button>
            <Button variant="secondary" onClick={() => onChange("closed")}>
              {GOOD_MATCH_NO}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
