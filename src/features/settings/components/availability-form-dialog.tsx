"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import {
  createAvailabilityBlockAction,
  updateAvailabilityBlockAction,
} from "@/lib/availability/actions";
import {
  localDateTimeInputToUtcIso,
  utcIsoToLocalDateTimeInput,
} from "@/lib/availability/constants";
import {
  availabilityFormSchema,
  type AvailabilityFormInput,
} from "@/lib/availability/schemas";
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

const DATETIME_INPUT_CLASS_NAME =
  "h-11 w-full rounded-control border border-border bg-surface px-4 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50";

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

  const form = useForm<AvailabilityFormInput>({
    resolver: zodResolver(availabilityFormSchema),
    defaultValues:
      mode === "edit" && block
        ? {
            label: block.label ?? "",
            startsAtLocal: utcIsoToLocalDateTimeInput(block.starts_at, timezone),
            endsAtLocal: utcIsoToLocalDateTimeInput(block.ends_at, timezone),
          }
        : {
            label: "",
            startsAtLocal: defaultStartLocal,
            endsAtLocal: defaultEndLocal,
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

  const discardConfirmRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (discardConfirmOpen) {
      discardConfirmRef.current?.querySelector("button")?.focus();
    }
  }, [discardConfirmOpen]);

  async function onSubmit(values: AvailabilityFormInput) {
    setSubmitError(null);

    let startsAtIso: string;
    let endsAtIso: string;

    try {
      startsAtIso = localDateTimeInputToUtcIso(values.startsAtLocal, timezone);
    } catch {
      form.setError("startsAtLocal", { message: "Waktu mulai tidak valid." });
      return;
    }

    try {
      endsAtIso = localDateTimeInputToUtcIso(values.endsAtLocal, timezone);
    } catch {
      form.setError("endsAtLocal", { message: "Waktu selesai tidak valid." });
      return;
    }

    if (Date.parse(endsAtIso) <= Date.parse(startsAtIso)) {
      form.setError("endsAtLocal", {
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
            form.setError("startsAtLocal", {
              message: result.fieldErrors.starts_at,
            });
          }
          if (result.fieldErrors.ends_at) {
            form.setError("endsAtLocal", {
              message: result.fieldErrors.ends_at,
            });
          }
        }
        // Pesan yang sama persis dengan pesan field (mis. benturan jadwal)
        // cukup tampil satu kali di field-nya, tidak diulang di banner.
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
              Zona waktu profil: {timezone}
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
        >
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
            label="Waktu Mulai"
            htmlFor="availability-starts-at"
            error={form.formState.errors.startsAtLocal?.message}
          >
            <input
              id="availability-starts-at"
              type="datetime-local"
              aria-invalid={Boolean(form.formState.errors.startsAtLocal)}
              disabled={isSubmitting}
              className={DATETIME_INPUT_CLASS_NAME}
              {...form.register("startsAtLocal")}
            />
          </Field>

          <Field
            label="Waktu Selesai"
            htmlFor="availability-ends-at"
            error={form.formState.errors.endsAtLocal?.message}
          >
            <input
              id="availability-ends-at"
              type="datetime-local"
              aria-invalid={Boolean(form.formState.errors.endsAtLocal)}
              disabled={isSubmitting}
              className={DATETIME_INPUT_CLASS_NAME}
              {...form.register("endsAtLocal")}
            />
          </Field>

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
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting
                ? "Menyimpan..."
                : mode === "edit"
                  ? "Simpan Perubahan"
                  : "Simpan Blok"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
