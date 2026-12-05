import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const pillVariants = cva(
  "inline-flex h-6 shrink-0 items-center justify-center gap-1.5 rounded-pill px-[9px] text-[12px] leading-4 font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border border-border bg-background text-muted",
        surface: "border border-border bg-surface text-muted",
        tint: "border border-border bg-tint text-ink",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type PillProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof pillVariants>;

export function Pill({ className, variant, ...props }: PillProps) {
  return (
    <span
      data-slot="pill"
      className={cn(pillVariants({ variant }), className)}
      {...props}
    />
  );
}

export { pillVariants };
