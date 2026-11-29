"use client";

import { useEffect, useState } from "react";

import { DemoBanner } from "@/components/demo-banner";
import { InputWizard } from "@/components/input-wizard";
import { Intro } from "@/components/intro";
import { fetchStatus, type StatusResponse } from "@/lib/api/client";
import { APP_NAME_SHORT, APP_NAME_SUFFIX, FOOTER_TEXT, HEADER_NO_LOGIN } from "@/lib/messages";

/**
 * The input page. Fetches `/api/status` once per page load; the response drives both the demo
 * banner and the character limit. A failed fetch leaves the limit unknown and shows no banner.
 */
export function Home() {
  const [status, setStatus] = useState<StatusResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetchStatus().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const demo = status?.demo === true;

  return (
    <>
      <header className="flex items-baseline justify-between border-b border-rule px-page-margin py-5">
        <p className="font-serif text-title text-ink">
          {APP_NAME_SHORT} <span className="text-ink-muted">{APP_NAME_SUFFIX}</span>
        </p>
        <p className="text-meta text-ink-muted">{HEADER_NO_LOGIN}</p>
      </header>
      {demo ? <DemoBanner /> : null}
      <main className="grid grid-cols-[400px_680px] items-start gap-column-gap px-page-margin py-8">
        <Intro />
        <InputWizard demo={demo} maxChars={status?.max_chars ?? null} />
      </main>
      <footer className="border-t border-rule px-page-margin py-5">
        <p className="text-meta text-ink-muted">{FOOTER_TEXT}</p>
      </footer>
    </>
  );
}
