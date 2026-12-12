"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { acceptPlanAction } from "@/lib/planner/actions";
import type { PlannerDayData } from "@/lib/planner/queries";

type AcceptPlanDialogProps = {
  planId: string;
  planVersion: number;
  isStale: boolean;
  staleReason: string | null;
  onClose: () => void;
  onAccepted: (nextData: PlannerDayData, message: string) => void;
};

export function AcceptPlanDialog({
  planId,
  planVersion,
  isStale,
  staleReason,
  onClose,
  onAccepted,
}: AcceptPlanDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  async function handleConfirmAccept() {
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await acceptPlanAction({ plan_id: planId });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onAccepted(
        result.data,
        result.message ?? `Rencana v${planVersion} diterima sebagai jadwal aktif.`,
      );
    } catch {
      setErrorMessage("Gagal menerima rencana. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="accept-plan-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="w-full max-w-[440px] p-6 shadow-md"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MaterialIcon name="check_circle" size={20} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2
              id="accept-plan-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Terima Draft v{planVersion}?
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Draft ini akan menjadi jadwal aktif untuk tanggal rencananya.
              Rencana aktif sebelumnya pada tanggal yang sama akan digantikan.
            </p>
          </div>
        </div>

        {isStale ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-control border border-danger/40 bg-sand/40 px-4 py-3"
          >
            <MaterialIcon
              name="warning"
              size={18}
              className="mt-0.5 shrink-0 text-danger"
            />
            <p className="text-[13px] leading-5 text-ink">
              <span className="font-semibold">
                Draft ini ditandai perlu diperbarui.
              </span>{" "}
              Input berubah sejak draft ini dibuat
              {staleReason ? ` (${staleReason})` : "."} Menerima draft ini
              tetap diperbolehkan, tetapi isinya mungkin tidak lagi sesuai
              dengan data terbarumu. Kamu juga bisa menutup dialog ini lalu
              menekan Generate Draft Ulang terlebih dahulu.
            </p>
          </div>
        ) : null}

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
            variant="primary"
            onClick={handleConfirmAccept}
            disabled={isSubmitting}
          loading={isSubmitting}
          loadingLabel="Menerima..."
          >
            {isSubmitting ? "Menerima..." : "Ya, Terima Rencana"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
