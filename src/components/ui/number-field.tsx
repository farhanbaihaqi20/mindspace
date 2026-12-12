"use client";

import * as React from "react";
import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export type NumberFieldProps = {
  id?: string;
  name?: string;
  value?: number | null;
  defaultValue?: number;
  onValueChange?: (value: number | null) => void;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  className?: string;
  wrapperClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/**
 * Input angka custom bertema penuh (token DESIGN.md), pengganti input
 * number native beserta panah spinner bawaan browser: tetap bisa diketik
 * manual, ditambah tombol kurang/tambah bertema di sisi kanan. Memakai
 * primitif NumberField Base UI yang sudah jadi dependency proyek.
 * Nilai kosong diteruskan sebagai null, pemanggil yang menentukan
 * pemetaannya ke form (mis. string kosong atau NaN) agar validasi yang
 * sudah ada tidak berubah.
 */
const NumberField = React.forwardRef<HTMLInputElement, NumberFieldProps>(
  (
    {
      id,
      name,
      value,
      defaultValue,
      onValueChange,
      onBlur,
      disabled,
      min,
      max,
      step,
      placeholder,
      className,
      wrapperClassName,
      "aria-label": ariaLabel,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
    },
    ref,
  ) => {
    const stepperClassName =
      "flex w-9 shrink-0 cursor-pointer items-center justify-center text-muted transition-colors outline-none select-none hover:bg-tint hover:text-ink focus-visible:bg-tint focus-visible:text-ink disabled:cursor-not-allowed disabled:opacity-40 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40";

    return (
      <NumberFieldPrimitive.Root
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        allowOutOfRange
        onValueChange={(nextValue) => onValueChange?.(nextValue)}
        className={cn("w-full", wrapperClassName)}
      >
        <NumberFieldPrimitive.Group
          className={cn(
            "flex h-11 w-full items-stretch overflow-hidden rounded-control border border-border bg-surface transition-colors focus-within:border-[1.5px] focus-within:border-primary/75 focus-within:ring-2 focus-within:ring-primary/20 has-[input[aria-invalid=true]]:border-[1.5px] has-[input[aria-invalid=true]]:border-danger data-[disabled]:bg-background data-[disabled]:opacity-60",
            className,
          )}
        >
          <NumberFieldPrimitive.Input
            ref={ref}
            inputMode="numeric"
            placeholder={placeholder}
            onBlur={onBlur}
            aria-label={ariaLabel}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedBy}
            className="min-w-0 flex-1 bg-transparent pr-2 pl-4 text-[14px] leading-[22px] font-normal text-ink tabular-nums outline-none placeholder:text-muted disabled:cursor-not-allowed disabled:text-muted"
          />
          <div aria-hidden="true" className="w-px shrink-0 bg-border" />
          <NumberFieldPrimitive.Decrement
            aria-label="Kurangi"
            className={stepperClassName}
          >
            <MaterialIcon name="remove" size={18} />
          </NumberFieldPrimitive.Decrement>
          <div aria-hidden="true" className="w-px shrink-0 bg-border" />
          <NumberFieldPrimitive.Increment
            aria-label="Tambah"
            className={stepperClassName}
          >
            <MaterialIcon name="add" size={18} />
          </NumberFieldPrimitive.Increment>
        </NumberFieldPrimitive.Group>
      </NumberFieldPrimitive.Root>
    );
  },
);
NumberField.displayName = "NumberField";

export { NumberField };
