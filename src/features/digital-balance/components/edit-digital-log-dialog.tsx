"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-time-picker";
import { NumberField } from "@/components/ui/number-field";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { updateDigitalLogAction } from "@/lib/digital-balance/actions";
import { DIGITAL_CATEGORY_OPTIONS } from "@/lib/digital-balance/constants";
import {
  digitalLogFormSchema,
  parseDigitalDurationInput,
  type DigitalLogFormValues,
} from "@/lib/digital-balance/schemas";
import type { DigitalActivityLogRow } from "@/types/database";

type EditDigitalLogDialogProps = {
  log: DigitalActivityLogRow;
  onClose: () => void;
  onUpdated: (updatedLog: DigitalActivityLogRow, message: string) => void;
};

export function EditDigitalLogDialog({
  log,
  onClose,
  onUpdated,
}: EditDigitalLogDialogProps) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = React.useState(false);

  const form = useForm<DigitalLogFormValues>({
    resolver: zodResolver(digitalLogFormSchema),
    defaultValues: {
      localDate: log.local_date,
      category: log.category,
      durationMinutesInput: String(log.duration_minutes),
    },
  });

  const handleRequestClose = React.useCallback(() => {
    if (discardConfirmOpen) {
      setDiscardConfirmOpen(false);
      return;
    }
    if (form.formState.isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onClose();
  }, [discardConfirmOpen, form.formState.isDirty, onClose]);

  const { containerRef, handleBackdropMouseDown } =
    useDialogBehavior(handleRequestClose);

  async function handleSubmit(values: DigitalLogFormValues) {
    const durationMinutes = parseDigitalDurationInput(
      values.durationMinutesInput,
    );
    if (durationMinutes === null) {
      form.setError("durationMinutesInput", {
        message: "Durasi harus berupa bilangan bulat dalam menit.",
      });
      return;
    }

    setSubmitError(null);
    try {
      const result = await updateDigitalLogAction({
        log_id: log.id,
        local_date: values.localDate,
        category: values.category,
        duration_minutes: durationMinutes,
        note: log.note,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          if (result.fieldErrors.local_date) {
            form.setError("localDate", {
              message: result.fieldErrors.local_date,
            });
          }
          if (result.fieldErrors.category) {
            form.setError("category", {
              message: result.fieldErrors.category,
            });
          }
          if (result.fieldErrors.duration_minutes) {
            form.setError("durationMinutesInput", {
              message: result.fieldErrors.duration_minutes,
            });
          }
        }
        setSubmitError(result.message);
        return;
      }

      onUpdated(result.data, result.message ?? "Catatan digital diperbarui.");
    } catch {
      setSubmitError("Gagal mengubah catatan digital. Silakan coba lagi.");
    }
  }

  const categoryError = form.formState.errors.category?.message;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-digital-log-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="w-full max-w-[440px] p-6 shadow-md"
      >
        <h2
          id="edit-digital-log-dialog-title"
          className="text-[18px] leading-[26px] font-semibold text-ink"
        >
          Edit Catatan Digital
        </h2>

        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="mt-4 flex flex-col gap-4"
          noValidate
          aria-busy={form.formState.isSubmitting}
        >
          <fieldset disabled={form.formState.isSubmitting} className="contents">
          <Field
            label="Tanggal"
            htmlFor="edit-digital-local-date"
            error={form.formState.errors.localDate?.message}
          >
            <Controller
              control={form.control}
              name="localDate"
              render={({ field }) => (
                <DatePicker
                  id="edit-digital-local-date"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={form.formState.isSubmitting}
                  aria-invalid={Boolean(form.formState.errors.localDate)}
                />
              )}
            />
          </Field>

          <Field
            label="Kategori"
            htmlFor="edit-digital-category"
            error={categoryError}
          >
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select
                  id="edit-digital-category"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={DIGITAL_CATEGORY_OPTIONS}
                  aria-invalid={Boolean(categoryError)}
                  aria-describedby={
                    categoryError ? "edit-digital-category-error" : undefined
                  }
                />
              )}
            />
          </Field>

          <Field
            label="Durasi (menit)"
            htmlFor="edit-digital-duration"
            error={form.formState.errors.durationMinutesInput?.message}
          >
            <Controller
              control={form.control}
              name="durationMinutesInput"
              render={({ field }) => (
                <NumberField
                  id="edit-digital-duration"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={
                    field.value.trim() === "" ? null : Number(field.value)
                  }
                  onValueChange={(nextValue) =>
                    field.onChange(nextValue === null ? "" : String(nextValue))
                  }
                  min={1}
                  max={1440}
                  step={1}
                  disabled={form.formState.isSubmitting}
                  aria-invalid={Boolean(
                    form.formState.errors.durationMinutesInput,
                  )}
                />
              )}
            />
          </Field>

          {submitError ? (
            <div
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
            >
              {submitError}
            </div>
          ) : null}

          {discardConfirmOpen ? (
            <div className="flex flex-col gap-3 rounded-control border border-border bg-background px-4 py-3">
              <p className="text-[14px] leading-[22px] text-ink">
                Perubahan belum disimpan. Buang perubahan ini?
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDiscardConfirmOpen(false)}
                  className="min-h-[44px]"
                >
                  Tetap Edit
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={onClose}
                  className="min-h-[44px]"
                >
                  Buang
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={handleRequestClose}
                disabled={form.formState.isSubmitting}
                className="min-h-[44px]"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="min-h-[44px]"
          loading={form.formState.isSubmitting}
          loadingLabel="Menyimpan..."
              >
                {form.formState.isSubmitting
                  ? "Menyimpan..."
                  : "Simpan Perubahan"}
              </Button>
            </div>
          )}
            </fieldset>
          </form>
      </Card>
    </div>
  );
}
