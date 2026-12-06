import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-6 shrink-0 items-center justify-center rounded-badge px-2 text-[12px] leading-4 font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        todo: "border border-border bg-surface text-ink",
        inProgress: "bg-tint text-primary",
        completed: "bg-primary text-white",
        overdue: "bg-danger text-white",
        outline: "border border-border bg-surface text-ink",
        outlineDanger: "border border-border bg-surface text-danger",
        neutral: "border border-border bg-background text-muted",
      },
    },
    defaultVariants: {
      variant: "todo",
    },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { badgeVariants };
