import * as React from "react";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  wrapperClassName?: string;
};

/**
 * Dropdown bersama: native select dengan color palette DESIGN.md
 * (surface, border, ink, muted, primary untuk fokus, tint untuk hover).
 * Warna daftar opsi diatur di globals.css (select option) dari token yang
 * sama. Ikon expand_more Material Symbols Rounded seperti frame Figma.
 */
const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, wrapperClassName, children, ...props }, ref) => {
    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        <select
          ref={ref}
          data-slot="select"
          className={cn(
            "h-11 w-full cursor-pointer appearance-none rounded-control border border-border bg-surface pr-10 pl-4 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none hover:border-primary/50 hover:bg-tint/30 focus-visible:border-[1.5px] focus-visible:border-primary/75 focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60",
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <MaterialIcon
          name="expand_more"
          size={20}
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
        />
      </div>
    );
  },
);
Select.displayName = "Select";

export { Select };
