"use client";

import { useEffect, useState } from "react";

import { DemoBanner } from "@/components/demo-banner";

type Status = { demo: boolean; max_chars: number };

async function fetchStatus(): Promise<Status | null> {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as Status;
  } catch {
    return null;
  }
}

/** Fetches the mode in the browser on every page load and shows the demo banner when demo is true. */
export function DemoStatus() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    let active = true;
    fetchStatus().then((status) => {
      if (active) setDemo(status?.demo === true);
    });
    return () => {
      active = false;
    };
  }, []);

  return demo ? <DemoBanner /> : null;
}
