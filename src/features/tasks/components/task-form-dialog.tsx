"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { NumberField } from "@/components/ui/number-field";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import { createTaskAction, updateTaskAction } from "@/lib/tasks/actions";
import {
  localDateTimeInputToUtcIso,
  TASK_CATEGORY_OPTIONS,
  TASK_DIFFICULTY_OPTIONS,
  TASK_PRIORITY_OPTIONS,
  utcIsoToLocalDateTimeInput,
} from "@/lib/tasks/constants";
import { taskFormSchema, type TaskFormInput } from "@/lib/tasks/schemas";
import type { TaskRow } from "@/types/database";

type TaskFormDialogProps = {
  mode: "create" | "edit";
  task: TaskRow | null;
  timezone: string;
  defaultDeadlineLocal: string;
  onClose: () => void;
  onSuccess: (savedTask: TaskRow, message: string) => void;
};

export function TaskFormDialog({
  mode,
  task,
  timezone,
  defaultDeadlineLocal,
  onClose,
  onSuccess,
}: TaskFormDialogProps) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = React.useState(false);

  const form = useForm<TaskFormInput>({
    resolver: zodResolver(taskFormSchema),
    defaultValues:
      mode === "edit" && task
        ? {
            title: task.title,
            description: task.description ?? "",
            deadlineLocal: utcIsoToLocalDateTimeInput(
              task.deadline_at,
              timezone,
            ),
            estimatedMinutes: task.estimated_minutes,
            difficulty: task.difficulty,
            category: task.category,
            priority: task.priority,
          }
        : {
            title: "",
            description: "",
            deadlineLocal: defaultDeadlineLocal,
            estimatedMinutes: 45,
            difficulty: "medium",
            category: "other",
            priority: "normal",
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

  async function onSubmit(values: TaskFormInput) {
    setSubmitError(null);

    let deadlineAtIso: string;
    try {
      deadlineAtIso = localDateTimeInputToUtcIso(values.deadlineLocal, timezone);
    } catch {
      form.setError("deadlineLocal", {
        message: "Tenggat waktu tidak valid.",
      });
      return;
    }

    try {
      const result =
        mode === "edit" && task
          ? await updateTaskAction({
              task_id: task.id,
              title: values.title,
              description: values.description,
              deadline_at: deadlineAtIso,
              estimated_minutes: values.estimatedMinutes,
              difficulty: values.difficulty,
              category: values.category,
              priority: values.priority,
            })
          : await createTaskAction({
              title: values.title,
              description: values.description,
              deadline_at: deadlineAtIso,
              estimated_minutes: values.estimatedMinutes,
              difficulty: values.difficulty,
              category: values.category,
              priority: values.priority,
            });

      if (!result.ok) {
        if (result.fieldErrors) {
          if (result.fieldErrors.title) {
            form.setError("title", { message: result.fieldErrors.title });
          }
          if (result.fieldErrors.description) {
            form.setError("description", {
              message: result.fieldErrors.description,
            });
          }
          if (result.fieldErrors.deadline_at) {
            form.setError("deadlineLocal", {
              message: result.fieldErrors.deadline_at,
            });
          }
          if (result.fieldErrors.estimated_minutes) {
            form.setError("estimatedMinutes", {
              message: result.fieldErrors.estimated_minutes,
            });
          }
          if (result.fieldErrors.difficulty) {
            form.setError("difficulty", {
              message: result.fieldErrors.difficulty,
            });
          }
          if (result.fieldErrors.category) {
            form.setError("category", {
              message: result.fieldErrors.category,
            });
          }
          if (result.fieldErrors.priority) {
            form.setError("priority", {
              message: result.fieldErrors.priority,
            });
          }
        }
        setSubmitError(result.message);
        return;
      }

      onSuccess(
        result.data,
        result.message ??
          (mode === "edit"
            ? "Perubahan tugas berhasil disimpan."
            : "Tugas berhasil ditambahkan."),
      );
    } catch {
      setSubmitError("Terjadi kesalahan saat menyimpan tugas. Silakan coba lagi.");
    }
  }

  const isEdit = mode === "edit";

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-form-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto p-6 shadow-md"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2
              id="task-form-dialog-title"
              className="text-[20px] leading-[26px] font-semibold text-ink"
            >
              {isEdit ? "Edit Tugas" : "Buat Tugas Baru"}
            </h2>
            <p className="text-[13px] leading-5 text-muted">
              {isEdit
                ? "Perbarui rincian, tenggat, atau estimasi durasi tugas."
                : "Tugas baru otomatis dimulai dari status Belum (todo)."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Tutup dialog tugas"
            disabled={form.formState.isSubmitting}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-control text-muted transition-colors hover:bg-tint/50 hover:text-ink disabled:opacity-50"
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="mb-4 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
          >
            {submitError}
          </div>
        ) : null}

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
          aria-busy={form.formState.isSubmitting}
        >
          <fieldset disabled={form.formState.isSubmitting} className="contents">
          <Field
            label="Judul Tugas"
            htmlFor="task-title"
            error={form.formState.errors.title?.message}
          >
            <Input
              id="task-title"
              placeholder="Contoh: Revisi Bab 2 Metodologi Penelitian"
              aria-invalid={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
          </Field>

          <Field
            label="Deskripsi (opsional)"
            htmlFor="task-description"
            error={form.formState.errors.description?.message}
          >
            <textarea
              id="task-description"
              rows={3}
              placeholder="Catatan atau detail langkah yang perlu dikerjakan..."
              aria-invalid={Boolean(form.formState.errors.description)}
              className="w-full resize-none rounded-control border border-border bg-surface px-4 py-2.5 [scrollbar-color:var(--ms-border)_transparent] [scrollbar-width:thin] text-[14px] leading-[22px] font-normal text-ink placeholder:text-muted transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger"
              {...form.register("description")}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label={`Tenggat Waktu (${timezone})`}
              htmlFor="task-deadline"
              error={form.formState.errors.deadlineLocal?.message}
            >
              <Controller
                control={form.control}
                name="deadlineLocal"
                render={({ field }) => (
                  <DateTimePicker
                    id="task-deadline"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={field.onChange}
                    aria-invalid={Boolean(
                      form.formState.errors.deadlineLocal,
                    )}
                  />
                )}
              />
            </Field>

            <Field
              label="Estimasi Durasi (menit)"
              htmlFor="task-estimated-minutes"
              error={form.formState.errors.estimatedMinutes?.message}
            >
              <Controller
                control={form.control}
                name="estimatedMinutes"
                render={({ field }) => (
                  <NumberField
                    id="task-estimated-minutes"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={
                      typeof field.value === "number" &&
                      !Number.isNaN(field.value)
                        ? field.value
                        : null
                    }
                    onValueChange={(nextValue) =>
                      field.onChange(nextValue ?? Number.NaN)
                    }
                    min={1}
                    max={1440}
                    step={5}
                    aria-invalid={Boolean(
                      form.formState.errors.estimatedMinutes,
                    )}
                  />
                )}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field
              label="Kategori"
              htmlFor="task-category"
              error={form.formState.errors.category?.message}
            >
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select
                    id="task-category"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={TASK_CATEGORY_OPTIONS}
                    aria-invalid={Boolean(form.formState.errors.category)}
                    aria-describedby={
                      form.formState.errors.category
                        ? "task-category-error"
                        : undefined
                    }
                  />
                )}
              />
            </Field>

            <Field
              label="Kesulitan"
              htmlFor="task-difficulty"
              error={form.formState.errors.difficulty?.message}
            >
              <Controller
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <Select
                    id="task-difficulty"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={TASK_DIFFICULTY_OPTIONS}
                    aria-invalid={Boolean(form.formState.errors.difficulty)}
                    aria-describedby={
                      form.formState.errors.difficulty
                        ? "task-difficulty-error"
                        : undefined
                    }
                  />
                )}
              />
            </Field>

            <Field
              label="Tingkat kepentingan"
              htmlFor="task-priority"
              error={form.formState.errors.priority?.message}
            >
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <Select
                    id="task-priority"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={TASK_PRIORITY_OPTIONS}
                    aria-invalid={Boolean(form.formState.errors.priority)}
                    aria-describedby={
                      form.formState.errors.priority
                        ? "task-priority-error"
                        : undefined
                    }
                  />
                )}
              />
            </Field>
          </div>

          <div className="mt-2 flex items-center justify-end gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={handleRequestClose}
              disabled={form.formState.isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
          loading={form.formState.isSubmitting}
          loadingLabel="Menyimpan..."
            >
              {form.formState.isSubmitting
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Simpan Tugas"}
            </Button>
          </div>
            </fieldset>
          </form>
      </Card>

      {discardConfirmOpen ? (
        <div
          ref={discardConfirmRef}
          className="absolute inset-0 z-10 flex items-center justify-center bg-ink/40 p-4"
        >
          <Card
            size="lg"
            tone="surface"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="discard-confirm-title"
            aria-describedby="discard-confirm-description"
            className="w-full max-w-[400px] p-6 shadow-md"
          >
            <div className="flex flex-col gap-1.5">
              <h3
                id="discard-confirm-title"
                className="text-[18px] leading-[26px] font-semibold text-ink"
              >
                Perubahan belum disimpan
              </h3>
              <p
                id="discard-confirm-description"
                className="text-[14px] leading-[22px] text-muted"
              >
                Isian tugas ini belum disimpan. Buang perubahan dan tutup
                formulir?
              </p>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDiscardConfirmOpen(false)}
              >
                Lanjut mengedit
              </Button>
              <Button type="button" variant="destructive" onClick={onClose}>
                Buang perubahan
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
