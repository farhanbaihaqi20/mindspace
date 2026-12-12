"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { archiveTaskAction } from "@/lib/tasks/actions";
import type { TaskRow } from "@/types/database";

type ArchiveTaskDialogProps = {
  task: TaskRow;
  onClose: () => void;
  onArchived: (archivedTask: TaskRow, message: string) => void;
};

export function ArchiveTaskDialog({
  task,
  onClose,
  onArchived,
}: ArchiveTaskDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  async function handleConfirmArchive() {
    if (!task || isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const result = await archiveTaskAction({
        task_id: task.id,
        confirm: true,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      onArchived(result.data, result.message ?? "Tugas berhasil diarsipkan.");
    } catch {
      setErrorMessage("Gagal mengarsipkan tugas. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-task-dialog-title"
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
            <MaterialIcon name="archive" size={20} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2
              id="archive-task-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Arsipkan tugas ini?
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Tugas{" "}
              <span className="font-medium text-ink">&ldquo;{task.title}&rdquo;</span>{" "}
              akan dipindahkan dari daftar tugas aktif. Kamu bisa
              memulihkannya lagi dari filter Diarsipkan.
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
            onClick={handleConfirmArchive}
            disabled={isSubmitting}
          loading={isSubmitting}
          loadingLabel="Mengarsipkan..."
          >
            {isSubmitting ? "Mengarsipkan..." : "Ya, Arsipkan"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
