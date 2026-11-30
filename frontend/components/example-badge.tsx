import { EXAMPLE_BADGE } from "@/lib/messages";

/** The «Eksempeldata» mark used on example fields and over the example score. */
export function ExampleBadge() {
  return (
    <span className="rounded-sm bg-demo-band px-2 py-1 text-meta text-ink">{EXAMPLE_BADGE}</span>
  );
}
