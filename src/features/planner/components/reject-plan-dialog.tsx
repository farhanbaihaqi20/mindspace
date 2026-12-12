"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { rejectPlanAction } from "@/lib/planner/actions";
import type { PlannerDayData } from "@/lib/planner/queries";

type RejectPlanDialogProps = {
  planId: string;
  planVersion: number;
  hasAcceptedPlan: boolean;
  onClose: () => void;
  onRejected: (nextData: PlannerDayData, message: string) => void;
};

export function RejectPlanDialog({
  planId,
  planVersion,
  hasAcceptedPlan,
  onClose,
  onRejected,
}: RejectPlanDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  async function handleConfirmReject() {
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await rejectPlanAction({ plan_id: planId });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onRejected(
        result.data,
        result.message ?? `Draft v${planVersion} berhasil ditolak.`,
      );
    } catch {
      setErrorMessage("Gagal menolak draft rencana. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-plan-dialog-title"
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
            <MaterialIcon name="close" size={20} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2
              id="reject-plan-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Tolak Draft v{planVersion}?
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              {hasAcceptedPlan
                ? "Draft ini akan ditandai ditolak. Rencana aktif yang sudah kamu terima sebelumnya tidak akan berubah, dan kamu tetap bisa membuat draft baru."
                : "Draft ini akan ditandai ditolak. Kamu dapat menyusun draft baru kapan saja dengan menekan Generate Plan."}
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
            onClick={handleConfirmReject}
            disabled={isSubmitting}
          loading={isSubmitting}
          loadingLabel="Menolak..."
          >
            {isSubmitting ? "Menolak..." : "Ya, Tolak Draft"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
