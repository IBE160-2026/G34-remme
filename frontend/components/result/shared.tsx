import { formatStepProgress, type RequirementStatus } from "@/lib/messages";
import { cn } from "@/lib/utils";

export const FOCUS_RING =
  "outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid";

export const STATUSES: readonly RequirementStatus[] = ["met", "partial", "missing"];

export const STATUS_HASHES: Record<RequirementStatus, string> = {
  met: "#bra",
  partial: "#tydeligere",
  missing: "#mangler",
};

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

/** Four dots, 1..step filled, and «Trinn N av 4». The step is a constant per view. */
export function StepProgress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="flex items-center gap-2">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "size-2 rounded-full border border-ink",
              i <= step ? "bg-ink" : "bg-transparent",
            )}
          />
        ))}
      </span>
      <p className="text-meta text-ink-muted">{formatStepProgress(step)}</p>
    </div>
  );
}
