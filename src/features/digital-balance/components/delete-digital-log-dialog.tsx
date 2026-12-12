"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { deleteDigitalLogAction } from "@/lib/digital-balance/actions";
import {
  DIGITAL_CATEGORY_LABELS,
  formatDigitalLocalDateLabel,
} from "@/lib/digital-balance/constants";
import type { DigitalActivityLogRow } from "@/types/database";

type DeleteDigitalLogDialogProps = {
  log: DigitalActivityLogRow;
  timezone: string;
  onClose: () => void;
  onDeleted: (deletedLog: DigitalActivityLogRow, message: string) => void;
};

export function DeleteDigitalLogDialog({
  log,
  timezone,
  onClose,
  onDeleted,
}: DeleteDigitalLogDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  async function handleConfirmDelete() {
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const result = await deleteDigitalLogAction({
        log_id: log.id,
        confirm: true,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onDeleted(result.data, result.message ?? "Catatan digital dihapus.");
    } catch {
      setErrorMessage("Gagal menghapus catatan digital. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-digital-log-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="w-full max-w-[440px] p-6 shadow-md"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
            <MaterialIcon name="delete" size={20} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2
              id="delete-digital-log-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Hapus catatan ini?
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Catatan{" "}
              <span className="font-medium text-ink">
                {DIGITAL_CATEGORY_LABELS[log.category]} ·{" "}
                {log.duration_minutes} menit
              </span>{" "}
              pada {formatDigitalLocalDateLabel(log.local_date, timezone)} akan
              dihapus dari riwayat dan tidak lagi dihitung di total kategori.
            </p>
          </div>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-[44px]"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={isSubmitting}
            className="min-h-[44px]"
          loading={isSubmitting}
          loadingLabel="Menghapus..."
          >
            {isSubmitting ? "Menghapus..." : "Ya, Hapus"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
