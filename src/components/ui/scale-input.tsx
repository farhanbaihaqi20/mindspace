"use client";

import * as React from "react";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

const SCALE_VALUES = [1, 2, 3, 4, 5] as const;

export type ScaleInputProps = {
  id?: string;
  label: string;
  minLabel: string;
  maxLabel: string;
  value: number | null;
  onChange: (value: number | null) => void;
  error?: string;
  disabled?: boolean;
  className?: string;
};

export function ScaleInput({
  id,
  label,
  minLabel,
  maxLabel,
  value,
  onChange,
  error,
  disabled = false,
  className,
}: ScaleInputProps) {
  const generatedId = React.useId();
  const groupId = id ?? generatedId;
  const labelId = `${groupId}-label`;
  const hintId = `${groupId}-hint`;
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function focusAndSelect(nextScore: number) {
    const clamped = Math.min(5, Math.max(1, nextScore));
    onChange(clamped);
    buttonRefs.current[clamped - 1]?.focus();
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    score: number,
  ) {
    if (disabled) return;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusAndSelect(score === 5 ? 1 : score + 1);
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusAndSelect(score === 1 ? 5 : score - 1);
      return;
    }

    if (event.key === "Backspace" || event.key === "Delete") {
      if (value !== null) {
        event.preventDefault();
        onChange(null);
      }
    }
  }

  function handleClick(score: number) {
    if (disabled) return;
    onChange(value === score ? null : score);
  }

  return (
    <div className={cn("flex w-full flex-col gap-1", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <span
          id={labelId}
          className="text-[16px] leading-6 font-semibold text-ink"
        >
          {label}
        </span>
        <div className="flex items-center gap-2">
          <span
            id={hintId}
            className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted"
          >
            1 = {minLabel} · 5 = {maxLabel}
          </span>
          {value !== null && !disabled ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="cursor-pointer text-[12px] leading-4 font-medium text-muted underline-offset-2 hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
            >
              Lewati
            </button>
          ) : null}
        </div>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        aria-invalid={Boolean(error)}
        className="grid w-full grid-cols-5 gap-2"
      >
        {SCALE_VALUES.map((score, index) => {
          const isSelected = value === score;
          const isTabTarget = value === null ? score === 1 : isSelected;
          const ariaLabel =
            score === 1
              ? `${score} — ${minLabel}`
              : score === 5
                ? `${score} — ${maxLabel}`
                : `${score} dari 5`;

          return (
            <button
              key={score}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={ariaLabel}
              tabIndex={isTabTarget ? 0 : -1}
              disabled={disabled}
              onClick={() => handleClick(score)}
              onKeyDown={(event) => handleKeyDown(event, score)}
              className={cn(
                "flex h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-control px-2 text-[14px] leading-5 transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50",
                isSelected
                  ? "border border-primary bg-tint font-semibold text-primary ring-1 ring-primary"
                  : "border-[1.5px] border-primary/75 bg-background font-medium text-ink hover:bg-tint/40",
                error && !isSelected ? "border-danger" : null,
              )}
            >
              {isSelected ? (
                <MaterialIcon name="check" size={18} aria-hidden="true" />
              ) : null}
              <span>{score}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 text-[12px] leading-4 text-muted">
        <span>1 · {minLabel}</span>
        <span className="text-right">5 · {maxLabel}</span>
      </div>

      {error ? (
        <p role="alert" className="text-[12px] leading-4 font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
