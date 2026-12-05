import * as React from "react";
import { cn } from "@/lib/utils";

type FieldProps = {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
};

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("flex w-full flex-col gap-1", className)}>
      <label
        htmlFor={htmlFor}
        className="text-[14px] leading-5 font-medium text-ink"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[12px] leading-4 font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="text-[14px] leading-[22px] font-normal text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
