"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = {
  id?: string;
  name?: string;
  options: readonly SelectOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  onBlur?: React.FocusEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  wrapperClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/**
 * Dropdown bersama bertema penuh (token DESIGN.md): trigger surface/border/
 * ink, popup surface dengan item highlight tint dan tanda centang primary
 * untuk yang terpilih. Memakai primitif Select Base UI yang sudah jadi
 * dependency proyek untuk keyboard, typeahead, fokus, dan portal, sehingga
 * popup tidak terpotong overflow dialog dan tidak ada lagi popup biru
 * bawaan browser dari native select.
 */
const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      id,
      name,
      options,
      value,
      defaultValue,
      onValueChange,
      onBlur,
      disabled,
      placeholder,
      className,
      wrapperClassName,
      "aria-label": ariaLabel,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
    },
    ref,
  ) => {
    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        <SelectPrimitive.Root<string>
          id={id}
          name={name}
          items={options}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          onValueChange={(nextValue) => {
            if (nextValue !== null) {
              onValueChange?.(nextValue);
            }
          }}
        >
          <SelectPrimitive.Trigger
            ref={ref}
            data-slot="select"
            disabled={disabled}
            onBlur={onBlur}
            aria-label={ariaLabel}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            className={cn(
              "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-control border border-border bg-surface pr-3 pl-4 text-left text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none select-none hover:border-primary/50 hover:bg-tint/30 focus-visible:border-[1.5px] focus-visible:border-primary/75 focus-visible:ring-2 focus-visible:ring-primary/20 data-[popup-open]:border-primary/75 data-[popup-open]:ring-2 data-[popup-open]:ring-primary/20 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60",
              className,
            )}
          >
            <SelectPrimitive.Value
              placeholder={placeholder}
              className="min-w-0 flex-1 truncate"
            />
            <SelectPrimitive.Icon className="flex shrink-0 text-muted transition-transform duration-150 data-[popup-open]:rotate-180">
              <MaterialIcon name="expand_more" size={20} />
            </SelectPrimitive.Icon>
          </SelectPrimitive.Trigger>
          <SelectPrimitive.Portal>
            <SelectPrimitive.Positioner
              side="bottom"
              align="start"
              sideOffset={4}
              collisionPadding={8}
              alignItemWithTrigger={false}
              className="z-[60] outline-none"
            >
              <SelectPrimitive.Popup
                data-slot="select-popup"
                className="flex max-h-[min(20rem,var(--available-height))] w-[var(--anchor-width)] min-w-48 max-w-[calc(100vw-2rem)] origin-[var(--transform-origin)] flex-col overflow-hidden rounded-control border border-border bg-surface text-ink shadow-lg shadow-ink/10 transition-[opacity,transform] duration-150 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0">
                <SelectPrimitive.List className="overflow-x-hidden overflow-y-auto p-1.5 [scrollbar-color:var(--ms-border)_transparent] [scrollbar-width:thin]">
                  {options.map((option) => (
                    <SelectPrimitive.Item
                      key={option.value}
                      value={option.value}
                      label={option.label}
                      disabled={option.disabled}
                      className="relative flex min-h-10 cursor-pointer items-center rounded-badge py-2 pr-9 pl-3 text-[14px] leading-[22px] font-normal text-ink outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:text-muted data-[disabled]:opacity-60 data-[highlighted]:bg-tint data-[selected]:bg-tint/70 data-[selected]:font-medium data-[highlighted]:data-[selected]:bg-tint"
                    >
                      <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
                        {option.label}
                      </SelectPrimitive.ItemText>
                      <SelectPrimitive.ItemIndicator className="absolute right-3 flex text-primary">
                        <MaterialIcon name="check" size={18} />
                      </SelectPrimitive.ItemIndicator>
                    </SelectPrimitive.Item>
                  ))}
                </SelectPrimitive.List>
              </SelectPrimitive.Popup>
            </SelectPrimitive.Positioner>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
      </div>
    );
  },
);
Select.displayName = "Select";

export { Select };
