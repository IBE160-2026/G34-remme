import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded px-5 font-sans text-label whitespace-nowrap outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary: "bg-ink text-on-ink disabled:bg-disabled disabled:text-on-disabled",
        secondary:
          "border-[1.5px] border-ink bg-transparent text-ink disabled:border-transparent disabled:bg-disabled disabled:text-on-disabled",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

function Button({
  className,
  variant,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
