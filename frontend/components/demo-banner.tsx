import { DEMO_BANNER_LINK_TEXT, DEMO_BANNER_TEXT, README_URL } from "@/lib/messages";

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
      className="flex min-h-[52px] w-full items-center gap-3 bg-demo-band px-page-margin py-2 text-ink"
    >
      <InfoIcon />
      <p className="text-body">{DEMO_BANNER_TEXT}</p>
      <a
        href={README_URL}
        className="text-label text-clay underline decoration-clay decoration-1 underline-offset-2"
      >
        {DEMO_BANNER_LINK_TEXT}
      </a>
    </div>
  );
}
