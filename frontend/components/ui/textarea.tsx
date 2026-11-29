import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * DESIGN `text-field`: field background, 1 px field-border, a 1.5 px ink frame on focus and a
 * 1.5 px tegl frame when `aria-invalid`. The frame is an outline drawn over the border, so the
 * text does not shift when it appears.
 */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block w-full resize-y rounded border border-field-border bg-field px-4 py-3 font-sans text-body text-ink",
        "outline-none focus:outline-[1.5px] focus:-outline-offset-1 focus:outline-ink focus:outline-solid",
        "aria-invalid:border-status-missing aria-invalid:outline-[1.5px] aria-invalid:-outline-offset-1 aria-invalid:outline-status-missing aria-invalid:outline-solid",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
