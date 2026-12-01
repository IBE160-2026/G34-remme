import { FOCUS_RING } from "@/components/result/shared";
import { DEMO_BANNER_LINK_TEXT, DEMO_BANNER_TEXT, README_URL } from "@/lib/messages";
import { cn } from "@/lib/utils";

function InfoIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      className="shrink-0"
    >
      <circle cx="10" cy="10" r="8.25" />
      <line x1="10" y1="9" x2="10" y2="14" />
      <line x1="10" y1="6" x2="10" y2="6.01" />
    </svg>
  );
}

export function DemoBanner() {
  return (
    <div
      role="status"
      className="flex min-h-[52px] w-full items-center gap-3 bg-demo-band px-5 py-2 text-ink min-[1280px]:px-page-margin"
    >
      <InfoIcon />
      <p className="text-body">{DEMO_BANNER_TEXT}</p>
      <a
        href={README_URL}
        className={cn(
          "text-label text-clay underline decoration-clay decoration-1 underline-offset-2",
          FOCUS_RING,
        )}
      >
        {DEMO_BANNER_LINK_TEXT}
      </a>
    </div>
  );
}
