"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export type CheckboxProps = {
  id?: string;
  name?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onBlur?: React.FocusEventHandler<HTMLElement>;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/**
 * Checkbox custom bertema penuh (token DESIGN.md), pengganti checkbox
 * native: kotak surface/border, tercentang bg primary dengan ikon check
 * putih, fokus ring primary. Memakai primitif Checkbox Base UI yang sudah
 * jadi dependency proyek (span + hidden input, role checkbox, keyboard
 * Space), sehingga tidak ada bentuk native yang terlihat.
 */
const Checkbox = React.forwardRef<HTMLElement, CheckboxProps>(
  (
    {
      id,
      name,
      checked,
      defaultChecked,
      onCheckedChange,
      onBlur,
      disabled,
      className,
      "aria-label": ariaLabel,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
    },
    ref,
  ) => {
    return (
      <CheckboxPrimitive.Root
        ref={ref}
        id={id}
        name={name}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onBlur={onBlur}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onCheckedChange={(nextChecked) => onCheckedChange?.(nextChecked)}
        className={cn(
          "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-badge border border-border bg-surface text-primary-foreground transition-colors outline-none select-none hover:border-primary/50 hover:bg-tint/40 focus-visible:ring-2 focus-visible:ring-primary/30 data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:hover:bg-primary aria-invalid:border-danger data-[disabled]:cursor-not-allowed data-[disabled]:bg-background data-[disabled]:opacity-60 data-[checked]:data-[disabled]:bg-primary/60",
          className,
        )}
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center">
          <MaterialIcon name="check" size={18} />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
    );
  },
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
