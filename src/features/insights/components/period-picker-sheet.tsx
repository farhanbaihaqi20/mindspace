"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import type { InsightPeriodOption } from "@/lib/insights/constants";
import { cn } from "@/lib/utils";

type PeriodPickerSheetProps = {
  options: ReadonlyArray<InsightPeriodOption>;
  selectedWeekOffset: number;
  activeTimezone: string;
  currentCoverageLabel?: string | null;
  onSelect: (weekOffset: number) => void;
  onClose: () => void;
};

export function PeriodPickerSheet({
  options,
  selectedWeekOffset,
  activeTimezone,
  currentCoverageLabel,
  onSelect,
  onClose,
}: PeriodPickerSheetProps) {
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="insight-period-sheet-title"
      data-slot="insight-period-sheet-backdrop"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:hidden"
    >
      <Card
        size="lg"
        tone="surface"
        data-slot="insight-period-sheet"
        className="w-full max-w-[480px] rounded-t-card rounded-b-none border-x-0 border-b-0 p-4 pb-6 shadow-md"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <h2
              id="insight-period-sheet-title"
              className="text-[16px] leading-6 font-semibold text-ink"
            >
              Pilih Periode Laporan
            </h2>
            <p className="text-[12px] leading-4 font-medium text-muted">
              Zona waktu: {activeTimezone}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup pemilih periode"
            onClick={onClose}
            className="flex size-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-tint/50 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        <div className="mt-3 flex flex-col divide-y divide-border border-t border-border">
          {options.map((option) => {
            const isSelected = option.weekOffset === selectedWeekOffset;
            const optionText =
              isSelected && currentCoverageLabel
                ? currentCoverageLabel
                : option.desktopLabel;

            return (
              <button
                key={option.weekOffset}
                type="button"
                aria-pressed={isSelected}
                data-slot="insight-period-sheet-option"
                onClick={() => onSelect(option.weekOffset)}
                className={cn(
                  "flex min-h-[48px] w-full items-center justify-between gap-3 px-2 py-2.5 text-left text-[14px] leading-5 transition-colors hover:bg-tint/40 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                  isSelected ? "font-semibold text-primary" : "font-medium text-ink",
                )}
              >
                <span>{optionText}</span>
                {isSelected ? (
                  <MaterialIcon
                    name="check"
                    size={20}
                    className="shrink-0 text-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
