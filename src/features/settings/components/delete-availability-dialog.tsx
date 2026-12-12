"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { deleteAvailabilityBlockAction } from "@/lib/availability/actions";
import { formatAvailabilityRangeLabel } from "@/lib/availability/constants";
import type { AvailabilityBlockRow } from "@/types/database";

type DeleteAvailabilityDialogProps = {
  block: AvailabilityBlockRow;
  timezone: string;
  onClose: () => void;
  onDeleted: (deletedId: string, message: string) => void;
};

export function DeleteAvailabilityDialog({
  block,
  timezone,
  onClose,
  onDeleted,
}: DeleteAvailabilityDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  const rangeLabel = formatAvailabilityRangeLabel(
    block.starts_at,
    block.ends_at,
    timezone,
  );

  async function handleConfirmDelete() {
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await deleteAvailabilityBlockAction({
        block_id: block.id,
        confirm: true,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onDeleted(result.data.id, result.message ?? "Blok waktu berhasil dihapus.");
    } catch {
      setErrorMessage("Gagal menghapus blok waktu. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-availability-dialog-title"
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
              id="delete-availability-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Hapus blok waktu ini?
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Blok waktu{" "}
              <span className="font-medium text-ink">
                {block.label ? `"${block.label}" (${rangeLabel})` : rangeLabel}
              </span>{" "}
              akan dihapus secara permanen dari daftar waktu tersedia.
              Penghapusan ini tidak dapat dibatalkan.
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
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={isSubmitting}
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
