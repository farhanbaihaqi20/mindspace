"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import {
  interruptFocusSessionAction,
  stopFocusSessionAction,
} from "@/lib/focus/actions";
import {
  FOCUS_PHASE_LABELS,
  formatDurationSecondsCompact,
} from "@/lib/focus/constants";
import type { FocusMutationPayload } from "@/lib/focus/actions";
import type { FocusSessionWithTask } from "@/lib/focus/queries";

type StopSessionDialogProps = {
  session: FocusSessionWithTask;
  elapsedSeconds: number;
  source?: "controls" | "recovery";
  onClose: () => void;
  onStopped: (payload: FocusMutationPayload, message: string) => void;
};

export function StopSessionDialog({
  session,
  elapsedSeconds,
  source = "controls",
  onClose,
  onStopped,
}: StopSessionDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  const isRecoveryStop = source === "recovery";
  const phaseLabel = FOCUS_PHASE_LABELS[session.phase];
  const durationLabel = formatDurationSecondsCompact(elapsedSeconds);

  async function handleConfirmStop() {
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      // R1: the client only names the path it came from; the server action
      // chosen here fixes the recorded status (controls -> cancelled,
      // recovery banner -> interrupted). No outcome is sent by the client.
      const result = await (isRecoveryStop
        ? interruptFocusSessionAction({
            session_id: session.id,
            confirm: true,
          })
        : stopFocusSessionAction({
            session_id: session.id,
            confirm: true,
          }));

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onStopped(
        result.data,
        result.message ??
          (isRecoveryStop
            ? "Sesi sebelumnya diakhiri sebagai terputus."
            : "Sesi dihentikan. Durasi parsial berhasil disimpan."),
      );
    } catch {
      setErrorMessage("Gagal menghentikan sesi. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="stop-session-dialog-title"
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
            <MaterialIcon name="stop_circle" size={20} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2
              id="stop-session-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              {isRecoveryStop ? "Akhiri sesi sebelumnya?" : "Hentikan sesi ini?"}
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              {isRecoveryStop ? (
                <>
                  {phaseLabel} sebelumnya akan dicatat sebagai{" "}
                  <span className="font-medium text-ink">Terputus</span> dengan
                  durasi tersimpan{" "}
                  <span className="font-medium text-ink">{durationLabel}</span>.
                </>
              ) : (
                <>
                  {phaseLabel} akan dihentikan dan dicatat dengan durasi parsial{" "}
                  <span className="font-medium text-ink">{durationLabel}</span>.
                  Status tugasmu tidak akan berubah otomatis.
                </>
              )}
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
            onClick={() => void handleConfirmStop()}
            disabled={isSubmitting}
          loading={isSubmitting}
          loadingLabel="Menyimpan..."
          >
            {isSubmitting
              ? "Menyimpan..."
              : isRecoveryStop
                ? "Ya, Akhiri Sesi"
                : "Ya, Hentikan Sesi"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
