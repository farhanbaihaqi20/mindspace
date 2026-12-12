"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { DatePicker, TimePicker } from "@/components/ui/date-time-picker";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import {
  createAvailabilityBlockAction,
  updateAvailabilityBlockAction,
} from "@/lib/availability/actions";
import {
  addTwoHoursCappedAtSameDay,
  formatAvailabilityLivePreview,
  localDateTimeInputToUtcIso,
  utcIsoToLocalDateTimeInput,
} from "@/lib/availability/constants";
import {
  availabilitySplitFormSchema,
  type AvailabilitySplitFormInput,
} from "@/lib/availability/schemas";
import { formatTimezoneLabel } from "@/lib/profile/constants";
import type { AvailabilityBlockRow } from "@/types/database";

type AvailabilityFormDialogProps = {
  mode: "create" | "edit";
  block: AvailabilityBlockRow | null;
  timezone: string;
  defaultStartLocal: string;
  defaultEndLocal: string;
  onClose: () => void;
  onSuccess: (savedBlock: AvailabilityBlockRow, message: string) => void;
};

function splitLocalDateTime(localDateTime: string): {
  date: string;
  time: string;
} {
  const [datePart = "", timePart = ""] = localDateTime.split("T");
  return {
    date: datePart.slice(0, 10),
    time: timePart.slice(0, 5),
  };
}

export function AvailabilityFormDialog({
  mode,
  block,
  timezone,
  defaultStartLocal,
  defaultEndLocal,
  onClose,
  onSuccess,
}: AvailabilityFormDialogProps) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = React.useState(false);
  const [endTimeTouched, setEndTimeTouched] = React.useState<boolean>(
    mode === "edit",
  );

  const initialParts = React.useMemo(() => {
    if (mode === "edit" && block) {
      const startParts = splitLocalDateTime(
        utcIsoToLocalDateTimeInput(block.starts_at, timezone),
      );
      const endParts = splitLocalDateTime(
        utcIsoToLocalDateTimeInput(block.ends_at, timezone),
      );
      return {
        label: block.label ?? "",
        date: startParts.date,
        startTime: startParts.time,
        endTime: endParts.time,
      };
    }

    const startParts = splitLocalDateTime(defaultStartLocal);
    const endParts = splitLocalDateTime(defaultEndLocal);
    return {
      label: "",
      date: startParts.date,
      startTime: startParts.time,
      endTime: endParts.time,
    };
  }, [block, defaultEndLocal, defaultStartLocal, mode, timezone]);

  const form = useForm<AvailabilitySplitFormInput>({
    resolver: zodResolver(availabilitySplitFormSchema),
    defaultValues: initialParts,
  });

  const watchedDate = useWatch({ control: form.control, name: "date" });
  const watchedStartTime = useWatch({
    control: form.control,
    name: "startTime",
  });
  const watchedEndTime = useWatch({ control: form.control, name: "endTime" });

  const livePreviewText = React.useMemo(
    () =>
      formatAvailabilityLivePreview({
        date: watchedDate ?? "",
        startTime: watchedStartTime ?? "",
        endTime: watchedEndTime ?? "",
        timezone,
      }),
    [timezone, watchedDate, watchedEndTime, watchedStartTime],
  );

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

  const discardConfirmRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (discardConfirmOpen) {
      discardConfirmRef.current?.querySelector("button")?.focus();
    }
  }, [discardConfirmOpen]);

  function handleStartTimeChange(nextStart: string) {
    if (
      !endTimeTouched &&
      /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(nextStart)
    ) {
      form.setValue("endTime", addTwoHoursCappedAtSameDay(nextStart), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }

  function handleEndTimeChange() {
    setEndTimeTouched(true);
  }

  async function onSubmit(values: AvailabilitySplitFormInput) {
    setSubmitError(null);

    let startsAtIso: string;
    let endsAtIso: string;

    try {
      startsAtIso = localDateTimeInputToUtcIso(
        `${values.date}T${values.startTime}`,
        timezone,
      );
    } catch {
      form.setError("startTime", { message: "Waktu mulai tidak valid." });
      return;
    }

    try {
      endsAtIso = localDateTimeInputToUtcIso(
        `${values.date}T${values.endTime}`,
        timezone,
      );
    } catch {
      form.setError("endTime", { message: "Waktu selesai tidak valid." });
      return;
    }

    if (Date.parse(endsAtIso) <= Date.parse(startsAtIso)) {
      form.setError("endTime", {
        message: "Waktu selesai harus lebih besar dari waktu mulai.",
      });
      return;
    }

    try {
      const result =
        mode === "edit" && block
          ? await updateAvailabilityBlockAction({
              block_id: block.id,
              label: values.label,
              starts_at: startsAtIso,
              ends_at: endsAtIso,
            })
          : await createAvailabilityBlockAction({
              label: values.label,
              starts_at: startsAtIso,
              ends_at: endsAtIso,
            });

      if (!result.ok) {
        if (result.fieldErrors) {
          if (result.fieldErrors.label) {
            form.setError("label", { message: result.fieldErrors.label });
          }
          if (result.fieldErrors.starts_at) {
            form.setError("startTime", {
              message: result.fieldErrors.starts_at,
            });
          }
          if (result.fieldErrors.ends_at) {
            form.setError("endTime", {
              message: result.fieldErrors.ends_at,
            });
          }
        }
        const fieldMessages = result.fieldErrors
          ? Object.values(result.fieldErrors)
          : [];
        if (!fieldMessages.includes(result.message)) {
          setSubmitError(result.message);
        }
        return;
      }

      onSuccess(
        result.data,
        result.message ??
          (mode === "edit"
            ? "Perubahan blok waktu berhasil disimpan."
            : "Blok waktu tersedia berhasil ditambahkan."),
      );
    } catch {
      setSubmitError(
        "Terjadi kesalahan saat menyimpan blok waktu. Silakan coba lagi.",
      );
    }
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="availability-form-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto p-6 shadow-md"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex flex-col gap-1">
            <h2
              id="availability-form-dialog-title"
              className="text-[20px] leading-[26px] font-semibold text-ink"
            >
              {mode === "edit"
                ? "Edit Blok Waktu Tersedia"
                : "Tambah Blok Waktu Tersedia"}
            </h2>
            <p className="text-[13px] leading-5 text-muted">
              Zona waktu profil: {formatTimezoneLabel(timezone)}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleRequestClose}
            aria-label="Tutup form blok waktu"
            disabled={isSubmitting}
          >
            <MaterialIcon name="close" size={20} />
          </Button>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-5 flex flex-col gap-4"
          noValidate
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          {submitError ? (
            <div
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
            >
              {submitError}
            </div>
          ) : null}

          <Field
            label="Label (Opsional)"
            htmlFor="availability-label"
            error={form.formState.errors.label?.message}
          >
            <Input
              id="availability-label"
              placeholder="Contoh: Sesi belajar pagi"
              aria-invalid={Boolean(form.formState.errors.label)}
              disabled={isSubmitting}
              {...form.register("label")}
            />
          </Field>

          <Field
            label="Tanggal"
            htmlFor="availability-date"
            error={form.formState.errors.date?.message}
          >
            <Controller
              control={form.control}
              name="date"
              render={({ field }) => (
                <DatePicker
                  id="availability-date"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onValueChange={field.onChange}
                  aria-invalid={Boolean(form.formState.errors.date)}
                  disabled={isSubmitting}
                />
              )}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Jam Mulai"
              htmlFor="availability-start-time"
              error={form.formState.errors.startTime?.message}
            >
              <Controller
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <TimePicker
                    id="availability-start-time"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={(nextValue) => {
                      field.onChange(nextValue);
                      handleStartTimeChange(nextValue);
                    }}
                    aria-invalid={Boolean(form.formState.errors.startTime)}
                    disabled={isSubmitting}
                  />
                )}
              />
            </Field>

            <Field
              label="Jam Selesai"
              htmlFor="availability-end-time"
              error={form.formState.errors.endTime?.message}
            >
              <Controller
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <TimePicker
                    id="availability-end-time"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={(nextValue) => {
                      field.onChange(nextValue);
                      handleEndTimeChange();
                    }}
                    aria-invalid={Boolean(form.formState.errors.endTime)}
                    disabled={isSubmitting}
                  />
                )}
              />
            </Field>
          </div>

          {livePreviewText ? (
            <div
              data-slot="availability-live-preview"
              className="flex items-center gap-2 rounded-control border border-border bg-tint/60 px-3 py-2.5 text-[13px] leading-5 font-medium text-ink"
            >
              <MaterialIcon
                name="schedule"
                size={18}
                className="shrink-0 text-primary"
              />
              <span>{livePreviewText}</span>
            </div>
          ) : null}

          {discardConfirmOpen ? (
            <div
              ref={discardConfirmRef}
              role="alertdialog"
              aria-labelledby="discard-availability-title"
              className="flex flex-col gap-3 rounded-control border border-border bg-sand/40 p-4"
            >
              <p
                id="discard-availability-title"
                className="text-[13px] leading-5 font-medium text-ink"
              >
                Perubahan belum disimpan. Tetap tutup form ini?
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setDiscardConfirmOpen(false)}
                >
                  Lanjut mengedit
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onClose}
                >
                  Buang perubahan
                </Button>
              </div>
            </div>
          ) : null}

          <div className="mt-2 flex items-center justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={handleRequestClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}
          loading={isSubmitting}
          loadingLabel="Menyimpan..."
            >
              {isSubmitting
                ? "Menyimpan..."
                : mode === "edit"
                  ? "Simpan Perubahan"
                  : "Simpan Blok"}
            </Button>
          </div>
            </fieldset>
          </form>
      </Card>
    </div>
  );
}
