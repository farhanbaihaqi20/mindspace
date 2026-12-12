"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

export type SwitchProps = {
  id?: string;
  name?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onBlur?: React.FocusEventHandler<HTMLElement>;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

/**
 * Toggle custom bertema penuh (token DESIGN.md) memakai primitif Switch
 * Base UI yang sudah jadi dependency proyek, pengganti checkbox native
 * tersembunyi di balik visual toggle buatan tangan.
 */
const Switch = React.forwardRef<HTMLElement, SwitchProps>(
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
    },
    ref,
  ) => {
    return (
      <SwitchPrimitive.Root
        ref={ref}
        id={id}
        name={name}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onBlur={onBlur}
        aria-label={ariaLabel}
        onCheckedChange={(nextChecked) => onCheckedChange?.(nextChecked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill border border-border bg-background transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 data-[checked]:border-primary data-[checked]:bg-primary data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          className,
        )}
      >
        <SwitchPrimitive.Thumb className="pointer-events-none absolute left-0.5 size-5 rounded-full bg-muted transition-transform data-[checked]:translate-x-5 data-[checked]:bg-surface" />
      </SwitchPrimitive.Root>
    );
  },
);
Switch.displayName = "Switch";

export { Switch };
