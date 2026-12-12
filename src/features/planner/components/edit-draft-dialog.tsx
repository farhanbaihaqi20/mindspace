"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TimePicker } from "@/components/ui/date-time-picker";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import type { UsableWindowSnapshot } from "@/lib/engine/types";
import { editDraftPlanAction } from "@/lib/planner/actions";
import {
  formatPlanTimeInputValue,
  formatPlanTimeRange,
  getDurationMinutes,
} from "@/lib/planner/constants";
import type { PlannerDayData, PlannerTaskMeta } from "@/lib/planner/queries";
import { TIME_HH_MM_REGEX } from "@/lib/planner/schemas";
import type { ScheduleItemRow } from "@/types/database";

const editDialogFormSchema = z
  .object({
    item_id: z.string().uuid("Pilih sesi fokus yang ingin diubah."),
    operation: z.enum(["move_item", "remove_item"]),
    new_start_time: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.operation === "move_item" &&
      (!data.new_start_time || !TIME_HH_MM_REGEX.test(data.new_start_time))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["new_start_time"],
        message: "Jam mulai harus berformat HH:mm yang valid.",
      });
    }
  });

type EditDialogFormValues = z.infer<typeof editDialogFormSchema>;

type EditDraftDialogProps = {
  planId: string;
  planVersion: number;
  focusItems: ScheduleItemRow[];
  initialItemId: string;
  timezone: string;
  usableWindows: UsableWindowSnapshot[];
  taskMetaMap: Record<string, PlannerTaskMeta>;
  onClose: () => void;
  onEdited: (nextData: PlannerDayData, message: string) => void;
};

export function EditDraftDialog({
  planId,
  planVersion,
  focusItems,
  initialItemId,
  timezone,
  usableWindows,
  taskMetaMap,
  onClose,
  onEdited,
}: EditDraftDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);

  const initialItem =
    focusItems.find((item) => item.id === initialItemId) ?? focusItems[0];

  const form = useForm<EditDialogFormValues>({
    resolver: zodResolver(editDialogFormSchema),
    defaultValues: {
      item_id: initialItem?.id ?? "",
      operation: "move_item",
      new_start_time: initialItem
        ? formatPlanTimeInputValue(initialItem.starts_at, timezone)
        : "09:00",
    },
  });

  const watchedItemId = useWatch({
    control: form.control,
    name: "item_id",
  });
  const watchedOperation = useWatch({
    control: form.control,
    name: "operation",
  });

  const selectedItem =
    focusItems.find((item) => item.id === watchedItemId) ?? initialItem;
  const selectedDuration = selectedItem
    ? getDurationMinutes(selectedItem.starts_at, selectedItem.ends_at)
    : 0;
  const canRemoveItem = focusItems.length > 1;

  function handleSelectItemChange(nextItemId: string) {
    form.setValue("item_id", nextItemId, { shouldValidate: true });
    const nextItem = focusItems.find((item) => item.id === nextItemId);
    if (nextItem) {
      form.setValue(
        "new_start_time",
        formatPlanTimeInputValue(nextItem.starts_at, timezone),
        { shouldValidate: true },
      );
    }
    setServerError(null);
  }

  async function onSubmit(values: EditDialogFormValues) {
    setServerError(null);
    form.clearErrors();

    try {
      const result = await editDraftPlanAction({
        plan_id: planId,
        item_id: values.item_id,
        operation: values.operation,
        new_start_time:
          values.operation === "move_item" ? values.new_start_time : undefined,
      });

      if (!result.ok) {
        if (result.fieldErrors?.new_start_time) {
          form.setError("new_start_time", {
            type: "server",
            message: result.fieldErrors.new_start_time,
          });
        }
        setServerError(result.message);
        return;
      }

      onEdited(
        result.data,
        result.message ?? `Draft diperbarui ke versi baru.`,
      );
    } catch {
      setServerError("Gagal menyimpan perubahan draft. Silakan coba lagi.");
    }
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-draft-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="max-h-[90vh] w-full max-w-[480px] overflow-y-auto p-6 shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="edit-draft-dialog-title"
              className="text-[18px] leading-[26px] font-semibold text-ink"
            >
              Edit Draft v{planVersion}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted">
              Perubahan akan disimpan sebagai versi draft baru tanpa menimpa
              riwayat draft sebelumnya.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Tutup dialog edit"
            onClick={onClose}
            disabled={form.formState.isSubmitting}
          >
            <MaterialIcon name="close" size={20} />
          </Button>
        </div>

        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-5 flex flex-col gap-4"
          aria-busy={form.formState.isSubmitting}
        >
          <fieldset disabled={form.formState.isSubmitting} className="contents">
          <Field
            label="Pilih Sesi Fokus"
            htmlFor="edit-draft-item"
            error={form.formState.errors.item_id?.message}
          >
            <Select
              id="edit-draft-item"
              value={watchedItemId}
              onValueChange={handleSelectItemChange}
              disabled={form.formState.isSubmitting}
              aria-invalid={Boolean(form.formState.errors.item_id)}
              aria-describedby={
                form.formState.errors.item_id
                  ? "edit-draft-item-error"
                  : undefined
              }
              options={focusItems.map((item) => {
                const title = item.task_id
                  ? (taskMetaMap[item.task_id]?.title ?? "Sesi Fokus")
                  : "Sesi Fokus";
                const timeRange = formatPlanTimeRange(
                  item.starts_at,
                  item.ends_at,
                  timezone,
                );
                const duration = getDurationMinutes(item.starts_at, item.ends_at);
                return {
                  value: item.id,
                  label: `${timeRange} · ${title} (${duration} mnt)`,
                };
              })}
            />
          </Field>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] leading-5 font-medium text-ink">
              Tindakan
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  form.setValue("operation", "move_item");
                  setServerError(null);
                }}
                disabled={form.formState.isSubmitting}
                className={`flex h-11 items-center justify-center gap-2 rounded-control border px-3 text-[14px] font-medium transition-colors cursor-pointer ${
                  watchedOperation === "move_item"
                    ? "border-primary bg-tint text-primary"
                    : "border-border bg-background text-ink hover:bg-tint/40"
                }`}
              >
                <MaterialIcon name="schedule" size={18} />
                Geser Jam
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canRemoveItem) return;
                  form.setValue("operation", "remove_item");
                  setServerError(null);
                }}
                disabled={form.formState.isSubmitting || !canRemoveItem}
                className={`flex h-11 items-center justify-center gap-2 rounded-control border px-3 text-[14px] font-medium transition-colors ${
                  !canRemoveItem
                    ? "cursor-not-allowed border-border bg-background text-muted opacity-50"
                    : watchedOperation === "remove_item"
                      ? "cursor-pointer border-danger bg-danger/10 text-danger"
                      : "cursor-pointer border-border bg-background text-ink hover:bg-danger/10"
                }`}
              >
                <MaterialIcon name="delete" size={18} />
                Hapus Item
              </button>
            </div>
          </div>

          {watchedOperation === "move_item" ? (
            <>
              <Field
                label={`Jam Mulai Baru (durasi tetap ${selectedDuration} menit)`}
                htmlFor="edit-draft-new-start"
                error={form.formState.errors.new_start_time?.message}
              >
                <Controller
                  control={form.control}
                  name="new_start_time"
                  render={({ field }) => (
                    <TimePicker
                      id="edit-draft-new-start"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value ?? ""}
                      onValueChange={field.onChange}
                      disabled={form.formState.isSubmitting}
                      aria-invalid={Boolean(
                        form.formState.errors.new_start_time,
                      )}
                    />
                  )}
                />
              </Field>

              {usableWindows.length > 0 ? (
                <div className="rounded-control border border-border bg-background p-3">
                  <p className="text-[12px] leading-4 font-medium text-muted">
                    Slot Waktu Tersedia pada tanggal ini:
                  </p>
                  <ul className="mt-1.5 flex flex-col gap-1 text-[13px] text-ink">
                    {usableWindows.map((win) => (
                      <li key={`${win.source_block_id}-${win.starts_at}`}>
                        {win.label ? `${win.label}: ` : ""}
                        {formatPlanTimeRange(
                          win.starts_at,
                          win.ends_at,
                          timezone,
                        )}{" "}
                        ({win.minutes} menit)
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          ) : (
            <div className="rounded-control border border-danger/30 bg-sand/40 p-3 text-[13px] leading-5 text-ink">
              Sesi ini ({selectedDuration} menit) akan dihapus dari draft versi
              baru dan tercatat sebagai tugas yang belum terjadwal.
            </div>
          )}

          {serverError ? (
            <div
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
            >
              {serverError}
            </div>
          ) : null}

          <div className="mt-2 flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={form.formState.isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant={
                watchedOperation === "remove_item" ? "destructive" : "primary"
              }
              disabled={form.formState.isSubmitting}
          loading={form.formState.isSubmitting}
          loadingLabel="Menyimpan..."
            >
              {form.formState.isSubmitting
                ? "Menyimpan..."
                : watchedOperation === "remove_item"
                  ? "Simpan & Hapus Item"
                  : "Simpan Versi Baru"}
            </Button>
          </div>
            </fieldset>
          </form>
      </Card>
    </div>
  );
}
