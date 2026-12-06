"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
import { ScaleInput } from "@/components/ui/scale-input";
import {
  getDailyCheckinAction,
  upsertDailyCheckinAction,
} from "@/lib/checkin/actions";
import {
  CHECKIN_SKIPPED_LABEL,
  formatCheckinLocalDateLabel,
  formatCheckinUpdatedAtLabel,
  formatMoodValueLabel,
  formatScaleValueLabel,
  formatSleepMinutesDuration,
  formatSleepSummaryLabel,
  MOOD_OPTIONS,
  SCALE_METRIC_CONFIGS,
} from "@/lib/checkin/constants";
import {
  checkinFormClientSchema,
  parseSleepMinutesInput,
  type CheckinFormClientValues,
} from "@/lib/checkin/schemas";
import { cn } from "@/lib/utils";
import type { DailyCheckinRow, MoodLevel } from "@/types/database";

type CheckinStage = "form" | "review" | "summary";

type CheckinWorkspaceProps = {
  initialCheckin: DailyCheckinRow | null;
  profileTimezone: string;
  initialLocalDate: string;
  initialDateLabel: string;
  initialLoadError?: string | null;
};

function toFormValues(
  checkin: DailyCheckinRow | null,
): CheckinFormClientValues {
  return {
    mood: checkin?.mood ?? null,
    energy: checkin?.energy ?? null,
    stress: checkin?.stress ?? null,
    focus: checkin?.focus ?? null,
    sleepMinutesInput:
      checkin?.sleep_minutes !== null && checkin?.sleep_minutes !== undefined
        ? String(checkin.sleep_minutes)
        : "",
  };
}

function MoodRadioGroup({
  value,
  onChange,
  error,
  disabled = false,
  firstButtonRef,
}: {
  value: MoodLevel | null;
  onChange: (next: MoodLevel | null) => void;
  error?: string;
  disabled?: boolean;
  firstButtonRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const labelId = React.useId();
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function focusAndSelect(index: number) {
    const wrapped = (index + MOOD_OPTIONS.length) % MOOD_OPTIONS.length;
    onChange(MOOD_OPTIONS[wrapped].value);
    buttonRefs.current[wrapped]?.focus();
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (disabled) return;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusAndSelect(index + 1);
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusAndSelect(index - 1);
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      if (value !== null) {
        event.preventDefault();
        onChange(null);
      }
    }
  }

  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span
          id={labelId}
          className="text-[16px] leading-6 font-semibold text-ink"
        >
          Suasana Hati (Mood)
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted">
            Pilih yang paling sesuai · Opsional
          </span>
          {value !== null && !disabled ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="cursor-pointer text-[12px] leading-4 font-medium text-muted underline-offset-2 hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
            >
              Lewati
            </button>
          ) : null}
        </div>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-invalid={Boolean(error)}
        className="flex flex-wrap gap-2"
      >
        {MOOD_OPTIONS.map((option, index) => {
          const isSelected = value === option.value;
          const isTabTarget = value === null ? index === 0 : isSelected;

          return (
            <button
              key={option.value}
              ref={(el) => {
                buttonRefs.current[index] = el;
                if (index === 0 && firstButtonRef) {
                  firstButtonRef.current = el;
                }
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isTabTarget ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(isSelected ? null : option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "flex min-h-11 min-w-[96px] flex-1 basis-[calc(50%-0.25rem)] cursor-pointer items-center justify-center gap-1 rounded-control px-3 py-2 text-center text-[13px] leading-4 whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50 sm:basis-auto",
                isSelected
                  ? "border border-primary bg-tint font-semibold text-primary ring-1 ring-primary"
                  : "border-[1.5px] border-primary/75 bg-background font-medium text-ink hover:bg-tint/40",
                error && !isSelected ? "border-danger" : null,
              )}
            >
              {isSelected ? (
                <MaterialIcon
                  name="check"
                  size={18}
                  className="shrink-0"
                  aria-hidden="true"
                />
              ) : null}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="text-[12px] leading-4 font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SummaryMetricRow({
  label,
  valueText,
  skipped,
}: {
  label: string;
  valueText: string;
  skipped: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/70 py-2 last:border-b-0">
      <span className="text-[14px] leading-5 text-muted">{label}</span>
      {skipped ? (
        <Badge variant="neutral">{CHECKIN_SKIPPED_LABEL}</Badge>
      ) : (
        <span className="text-right text-[14px] leading-5 font-medium text-ink">
          {valueText}
        </span>
      )}
    </div>
  );
}

export function CheckinWorkspace({
  initialCheckin,
  profileTimezone,
  initialLocalDate,
  initialDateLabel,
  initialLoadError = null,
}: CheckinWorkspaceProps) {
  const router = useRouter();
  const [savedCheckin, setSavedCheckin] =
    React.useState<DailyCheckinRow | null>(initialCheckin);
  const [localDate, setLocalDate] = React.useState<string>(initialLocalDate);
  const [dateLabel, setDateLabel] = React.useState<string>(initialDateLabel);
  const [stage, setStage] = React.useState<CheckinStage>(
    initialCheckin ? "summary" : "form",
  );
  const [hasStartedEmptyForm, setHasStartedEmptyForm] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(
    initialLoadError,
  );
  const [refetchPending, setRefetchPending] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [successToast, setSuccessToast] = React.useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);
  const firstMoodButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const formCardRef = React.useRef<HTMLDivElement | null>(null);

  const form = useForm<CheckinFormClientValues>({
    resolver: zodResolver(checkinFormClientSchema),
    defaultValues: toFormValues(initialCheckin),
    mode: "onSubmit",
  });

  const watchedFormValues = useWatch({ control: form.control });
  const watchedValues: CheckinFormClientValues = {
    mood: watchedFormValues.mood ?? null,
    energy: watchedFormValues.energy ?? null,
    stress: watchedFormValues.stress ?? null,
    focus: watchedFormValues.focus ?? null,
    sleepMinutesInput: watchedFormValues.sleepMinutesInput ?? "",
  };
  const parsedSleepPreview = parseSleepMinutesInput(
    watchedValues.sleepMinutesInput,
  );

  const showSuccessToast = React.useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setSuccessToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setSuccessToast(null);
    }, 4000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function handleStartCheckin() {
    setHasStartedEmptyForm(true);
    setStage("form");
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    window.setTimeout(() => {
      firstMoodButtonRef.current?.focus();
    }, 60);
  }

  function handleEnterEdit() {
    setSubmitError(null);
    form.clearErrors();
    form.reset(toFormValues(savedCheckin));
    setStage("form");
  }

  function handleCancelEdit() {
    if (!savedCheckin) return;
    setSubmitError(null);
    form.clearErrors();
    form.reset(toFormValues(savedCheckin));
    setStage("summary");
  }

  const handleProceedToReview = form.handleSubmit(() => {
    setSubmitError(null);
    setHasStartedEmptyForm(true);
    setStage("review");
  });

  async function handleRefetchCheckin() {
    if (refetchPending) return;
    setRefetchPending(true);
    setLoadError(null);

    try {
      const result = await getDailyCheckinAction();
      if (!result.ok) {
        setLoadError(result.message);
        return;
      }

      setLocalDate(result.data.localDate);
      setDateLabel(
        formatCheckinLocalDateLabel(
          result.data.localDate,
          result.data.timezone,
        ),
      );
      setSavedCheckin(result.data.checkin);

      // Keep local unsaved draft intact when user is currently editing/reviewing.
      if (stage === "summary") {
        if (result.data.checkin) {
          form.reset(toFormValues(result.data.checkin));
        } else {
          form.reset(toFormValues(null));
          setStage("form");
        }
      }
    } catch {
      setLoadError("Gagal memuat ulang check-in hari ini. Silakan coba lagi.");
    } finally {
      setRefetchPending(false);
    }
  }

  async function handleConfirmSave() {
    if (isSubmitting) return;

    const valid = await form.trigger();
    if (!valid) {
      setStage("form");
      return;
    }

    const values = form.getValues();
    const sleepMinutes = parseSleepMinutesInput(values.sleepMinutesInput);

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await upsertDailyCheckinAction({
        mood: values.mood,
        energy: values.energy,
        stress: values.stress,
        focus: values.focus,
        sleep_minutes: sleepMinutes,
      });

      if (!result.ok) {
        setSubmitError(result.message);
        if (result.fieldErrors) {
          if (result.fieldErrors.mood) {
            form.setError("mood", { message: result.fieldErrors.mood });
          }
          if (result.fieldErrors.energy) {
            form.setError("energy", { message: result.fieldErrors.energy });
          }
          if (result.fieldErrors.stress) {
            form.setError("stress", { message: result.fieldErrors.stress });
          }
          if (result.fieldErrors.focus) {
            form.setError("focus", { message: result.fieldErrors.focus });
          }
          if (result.fieldErrors.sleep_minutes) {
            form.setError("sleepMinutesInput", {
              message: result.fieldErrors.sleep_minutes,
            });
          }
        }
        return;
      }

      setSavedCheckin(result.data);
      setLocalDate(result.data.local_date);
      setDateLabel(
        formatCheckinLocalDateLabel(result.data.local_date, profileTimezone),
      );
      form.reset(toFormValues(result.data));
      setStage("summary");
      showSuccessToast(
        result.message ??
          "Check-in tersimpan. Terima kasih sudah refleksi hari ini.",
      );
      router.refresh();
    } catch {
      setSubmitError("Gagal menyimpan check-in. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const sleepPreviewValid =
    (watchedValues.sleepMinutesInput ?? "").trim() !== "" &&
    parsedSleepPreview !== null;

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-border bg-surface lg:size-16">
            <Image
              src="/assets/mori/mori-calm.png"
              alt="Maskot MORI"
              width={64}
              height={64}
              className="size-full object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[24px] leading-8 font-semibold text-ink lg:text-[28px] lg:leading-9">
                Refleksi Harian
              </h1>
              <Pill variant="surface">Sukarela · {localDate}</Pill>
            </div>
            <p className="text-[14px] leading-[22px] text-muted">
              Catatan subjektif tentang kondisimu hari ini—bukan penilaian atau
              diagnosis.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleRefetchCheckin()}
            disabled={refetchPending || isSubmitting}
          >
            <MaterialIcon name="refresh" size={18} />
            <span>{refetchPending ? "Memuat ulang..." : "Muat ulang"}</span>
          </Button>
          {stage !== "summary" ? (
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "text-muted hover:text-ink",
              )}
            >
              Lewati untuk sekarang
            </Link>
          ) : null}
        </div>
      </div>

      {/* Load / Refetch Error Banner */}
      {loadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/40 bg-surface px-4 py-3 text-[14px] text-danger"
        >
          <div className="flex items-center gap-2">
            <MaterialIcon name="error_outline" size={20} />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleRefetchCheckin()}
            disabled={refetchPending}
          >
            Coba Lagi
          </Button>
        </div>
      ) : null}

      {/* Empty State Banner (QA 250:159) */}
      {!savedCheckin && stage === "form" && !hasStartedEmptyForm ? (
        <Card
          size="default"
          tone="surface"
          className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Pill variant="default">Hari ini · {dateLabel}</Pill>
            </div>
            <p className="text-[14px] leading-5 font-semibold text-ink">
              Belum check-in hari ini.
            </p>
            <p className="text-[14px] leading-[22px] text-muted">
              Kamu dapat mengisi sebagian atau seluruh pertanyaan, atau
              melewatkannya kapan saja.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={handleStartCheckin}
            className="w-full shrink-0 sm:w-auto"
          >
            Mulai Check-in
          </Button>
        </Card>
      ) : null}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.85fr)]">
        {/* Left Primary Column */}
        <div ref={formCardRef} className="min-w-0">
          {stage === "form" ? (
            <Card size="lg" tone="surface" className="p-4 lg:p-6">
              <form
                onSubmit={handleProceedToReview}
                noValidate
                className="flex flex-col gap-6"
              >
                <Controller
                  control={form.control}
                  name="mood"
                  render={({ field, fieldState }) => (
                    <MoodRadioGroup
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                      firstButtonRef={firstMoodButtonRef}
                    />
                  )}
                />

                <Controller
                  control={form.control}
                  name="energy"
                  render={({ field, fieldState }) => (
                    <ScaleInput
                      label={SCALE_METRIC_CONFIGS.energy.label}
                      minLabel={SCALE_METRIC_CONFIGS.energy.minLabel}
                      maxLabel={SCALE_METRIC_CONFIGS.energy.maxLabel}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />

                <Controller
                  control={form.control}
                  name="stress"
                  render={({ field, fieldState }) => (
                    <ScaleInput
                      label={SCALE_METRIC_CONFIGS.stress.label}
                      minLabel={SCALE_METRIC_CONFIGS.stress.minLabel}
                      maxLabel={SCALE_METRIC_CONFIGS.stress.maxLabel}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />

                <Controller
                  control={form.control}
                  name="focus"
                  render={({ field, fieldState }) => (
                    <ScaleInput
                      label={SCALE_METRIC_CONFIGS.focus.label}
                      minLabel={SCALE_METRIC_CONFIGS.focus.minLabel}
                      maxLabel={SCALE_METRIC_CONFIGS.focus.maxLabel}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />

                <div className="flex flex-col gap-2 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="checkin-sleep-minutes"
                      className="text-[16px] leading-6 font-semibold text-ink"
                    >
                      Durasi Tidur
                    </label>
                    <Badge variant="todo">Opsional</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Input
                      id="checkin-sleep-minutes"
                      type="text"
                      inputMode="numeric"
                      placeholder="Contoh: 390"
                      aria-invalid={Boolean(form.formState.errors.sleepMinutesInput)}
                      disabled={isSubmitting}
                      className="w-full sm:w-48"
                      {...form.register("sleepMinutesInput")}
                    />
                    <span className="text-[14px] leading-5 font-medium text-muted">
                      {sleepPreviewValid && parsedSleepPreview !== null
                        ? `menit (${formatSleepMinutesDuration(parsedSleepPreview)})`
                        : "menit (0–1440)"}
                    </span>
                  </div>

                  {form.formState.errors.sleepMinutesInput?.message ? (
                    <p
                      role="alert"
                      className="text-[12px] leading-4 font-medium text-danger"
                    >
                      {form.formState.errors.sleepMinutesInput.message}
                    </p>
                  ) : (
                    <p className="text-[14px] leading-[22px] text-muted">
                      Boleh dikosongkan jika tidak ingin mencatat tidur hari ini.
                    </p>
                  )}
                </div>

                {/* Form Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {savedCheckin ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancelEdit}
                        disabled={isSubmitting}
                      >
                        Batal
                      </Button>
                    ) : (
                      <Link
                        href="/dashboard"
                        className={buttonVariants({ variant: "outline" })}
                      >
                        Lewati
                      </Link>
                    )}
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="mobilePrimary"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    <span>Tinjau Check-in</span>
                    <MaterialIcon name="arrow_forward" size={18} />
                  </Button>
                </div>
              </form>
            </Card>
          ) : null}

          {stage === "review" ? (
            <Card size="lg" tone="surface" className="flex flex-col gap-5 p-4 lg:p-6">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[20px] leading-[26px] font-semibold text-ink">
                    Tinjau Check-in Hari Ini
                  </h2>
                  <Pill variant="tint">{dateLabel}</Pill>
                </div>
                <p className="text-[14px] leading-[22px] text-muted">
                  Satu catatan per hari sesuai zona waktu profilmu ({profileTimezone}).
                  Periksa kembali jawabanmu sebelum menyimpan.
                </p>
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-control border border-danger/40 bg-background p-4 text-[14px] text-danger sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2">
                    <MaterialIcon
                      name="error_outline"
                      size={20}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">
                        Gagal menyimpan check-in.
                      </span>
                      <span className="text-ink">{submitError}</span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleConfirmSave()}
                    disabled={isSubmitting}
                    className="shrink-0 border-primary/75 text-primary"
                  >
                    Coba Lagi
                  </Button>
                </div>
              ) : null}

              <div className="rounded-control border border-border bg-background px-4 py-2">
                <SummaryMetricRow
                  label="Suasana Hati (Mood)"
                  valueText={formatMoodValueLabel(watchedValues.mood)}
                  skipped={watchedValues.mood === null}
                />
                <SummaryMetricRow
                  label={SCALE_METRIC_CONFIGS.energy.label}
                  valueText={formatScaleValueLabel("energy", watchedValues.energy)}
                  skipped={watchedValues.energy === null}
                />
                <SummaryMetricRow
                  label={SCALE_METRIC_CONFIGS.stress.label}
                  valueText={formatScaleValueLabel("stress", watchedValues.stress)}
                  skipped={watchedValues.stress === null}
                />
                <SummaryMetricRow
                  label={SCALE_METRIC_CONFIGS.focus.label}
                  valueText={formatScaleValueLabel("focus", watchedValues.focus)}
                  skipped={watchedValues.focus === null}
                />
                <SummaryMetricRow
                  label="Durasi Tidur"
                  valueText={formatSleepSummaryLabel(parsedSleepPreview)}
                  skipped={parsedSleepPreview === null}
                />
              </div>

              {watchedValues.mood === null &&
              watchedValues.energy === null &&
              watchedValues.stress === null &&
              watchedValues.focus === null &&
              parsedSleepPreview === null ? (
                <p className="rounded-control border border-border bg-sand/40 px-4 py-3 text-[13px] leading-5 text-ink">
                  Semua pertanyaan saat ini ditandai Dilewati. Kamu tetap bisa
                  menyimpan catatan ini atau kembali untuk mengisi sebagian.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSubmitError(null);
                    setStage("form");
                  }}
                  disabled={isSubmitting}
                >
                  <MaterialIcon name="arrow_back" size={18} />
                  <span>Ubah</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="mobilePrimary"
                  onClick={() => void handleConfirmSave()}
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  <MaterialIcon name="check" size={18} />
                  <span>
                    {isSubmitting ? "Menyimpan..." : "Simpan Check-in"}
                  </span>
                </Button>
              </div>
            </Card>
          ) : null}

          {stage === "summary" && savedCheckin ? (
            <Card size="lg" tone="surface" className="flex flex-col gap-5 p-4 lg:p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[20px] leading-[26px] font-semibold text-ink">
                      Catatan Check-in Hari Ini
                    </h2>
                    <Badge variant="inProgress">Tersimpan</Badge>
                  </div>
                  <p className="text-[14px] leading-[22px] text-muted">
                    {dateLabel} · Terakhir diperbarui{" "}
                    {formatCheckinUpdatedAtLabel(
                      savedCheckin.updated_at,
                      profileTimezone,
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleEnterEdit}
                  className="shrink-0"
                >
                  <MaterialIcon name="edit" size={18} />
                  <span>Edit Check-in</span>
                </Button>
              </div>

              <div className="rounded-control border border-border bg-background px-4 py-2">
                <SummaryMetricRow
                  label="Suasana Hati (Mood)"
                  valueText={formatMoodValueLabel(savedCheckin.mood)}
                  skipped={savedCheckin.mood === null}
                />
                <SummaryMetricRow
                  label={SCALE_METRIC_CONFIGS.energy.label}
                  valueText={formatScaleValueLabel("energy", savedCheckin.energy)}
                  skipped={savedCheckin.energy === null}
                />
                <SummaryMetricRow
                  label={SCALE_METRIC_CONFIGS.stress.label}
                  valueText={formatScaleValueLabel("stress", savedCheckin.stress)}
                  skipped={savedCheckin.stress === null}
                />
                <SummaryMetricRow
                  label={SCALE_METRIC_CONFIGS.focus.label}
                  valueText={formatScaleValueLabel("focus", savedCheckin.focus)}
                  skipped={savedCheckin.focus === null}
                />
                <SummaryMetricRow
                  label="Durasi Tidur"
                  valueText={formatSleepSummaryLabel(savedCheckin.sleep_minutes)}
                  skipped={savedCheckin.sleep_minutes === null}
                />
              </div>

              <p className="rounded-control border border-border bg-tint/50 px-4 py-3 text-[13px] leading-5 text-ink">
                Ringkasan ini hanya mencatat jawaban yang kamu pilih untuk hari
                ini, tanpa skor klinis maupun kesimpulan medis. Kamu bisa
                memperbaruinya kapan saja hari ini.
              </p>
            </Card>
          ) : null}
        </div>

        {/* Right Side Panel */}
        <Card size="lg" tone="surface" className="flex flex-col gap-4 p-4 lg:p-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              {stage === "summary"
                ? "Tentang Check-in Harian"
                : "Ringkasan Sementara"}
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Satu catatan per hari sesuai zona waktu profilmu (
              {profileTimezone}). Kamu bisa memperbaruinya kapan saja hari ini.
            </p>
          </div>

          <div className="rounded-control border border-border bg-background px-4 py-2">
            <SummaryMetricRow
              label="Mood"
              valueText={formatMoodValueLabel(
                stage === "summary" && savedCheckin
                  ? savedCheckin.mood
                  : watchedValues.mood,
              )}
              skipped={
                (stage === "summary" && savedCheckin
                  ? savedCheckin.mood
                  : watchedValues.mood) === null
              }
            />
            <SummaryMetricRow
              label="Energi"
              valueText={formatScaleValueLabel(
                "energy",
                stage === "summary" && savedCheckin
                  ? savedCheckin.energy
                  : watchedValues.energy,
              )}
              skipped={
                (stage === "summary" && savedCheckin
                  ? savedCheckin.energy
                  : watchedValues.energy) === null
              }
            />
            <SummaryMetricRow
              label="Stres"
              valueText={formatScaleValueLabel(
                "stress",
                stage === "summary" && savedCheckin
                  ? savedCheckin.stress
                  : watchedValues.stress,
              )}
              skipped={
                (stage === "summary" && savedCheckin
                  ? savedCheckin.stress
                  : watchedValues.stress) === null
              }
            />
            <SummaryMetricRow
              label="Fokus"
              valueText={formatScaleValueLabel(
                "focus",
                stage === "summary" && savedCheckin
                  ? savedCheckin.focus
                  : watchedValues.focus,
              )}
              skipped={
                (stage === "summary" && savedCheckin
                  ? savedCheckin.focus
                  : watchedValues.focus) === null
              }
            />
            <SummaryMetricRow
              label="Tidur"
              valueText={formatSleepSummaryLabel(
                stage === "summary" && savedCheckin
                  ? savedCheckin.sleep_minutes
                  : parsedSleepPreview,
              )}
              skipped={
                (stage === "summary" && savedCheckin
                  ? savedCheckin.sleep_minutes
                  : parsedSleepPreview) === null
              }
            />
          </div>

          <div className="rounded-control border border-border bg-tint/50 p-3 text-[13px] leading-5 text-ink">
            Semua isian bersifat opsional. Jawaban yang dilewati tidak akan diisi
            otomatis oleh sistem.
          </div>
        </Card>
      </div>

      {/* Auto-dismissing Success Toast */}
      {successToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 flex max-w-sm items-center gap-2 rounded-control border border-primary/40 bg-surface px-4 py-3 text-[14px] font-medium text-ink shadow-md lg:right-6 lg:bottom-6"
        >
          <MaterialIcon
            name="check_circle"
            size={20}
            className="shrink-0 text-primary"
          />
          <span>{successToast}</span>
        </div>
      ) : null}
    </div>
  );
}
