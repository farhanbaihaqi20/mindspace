"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { TimePicker } from "@/components/ui/date-time-picker";
import { Spinner } from "@/components/ui/spinner";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
import {
  PRIVACY_LINK_LABEL,
  PRIVACY_PAGE_PATH,
} from "@/lib/privacy/content";
import {
  completeOnboardingAction,
  saveOnboardingConsentAction,
  saveOnboardingRhythmAction,
  skipOnboardingSessionAction,
} from "@/lib/profile/actions";
import {
  buildFocusSelectOptions,
  buildTimezoneSelectOptions,
  DEFAULT_ACTIVE_HOURS,
  DEFAULT_FOCUS_PREFERENCE,
  DEFAULT_TIMEZONE,
  formatTimezoneLabel,
  type OnboardingStep,
} from "@/lib/profile/constants";
import {
  onboardingConsentSchema,
  onboardingRhythmSchema,
  type OnboardingConsentInput,
  type OnboardingRhythmInput,
} from "@/lib/profile/schemas";
import type { ProfileRow } from "@/types/database";

type OnboardingWizardProps = {
  initialProfile: ProfileRow;
  initialStep: OnboardingStep;
};

export function OnboardingWizard({
  initialProfile,
  initialStep,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = React.useState<OnboardingStep>(initialStep);
  const [savedProfile, setSavedProfile] =
    React.useState<ProfileRow>(initialProfile);
  const [globalError, setGlobalError] = React.useState<string | null>(null);
  const [isCompleting, setIsCompleting] = React.useState(false);
  const [isSkipping, setIsSkipping] = React.useState(false);

  const consentForm = useForm<OnboardingConsentInput>({
    resolver: zodResolver(onboardingConsentSchema),
    defaultValues: {
      consentDataProcessing: initialProfile.consent_data_processing === true,
      consentNotifications: initialProfile.consent_notifications === true,
    },
  });

  const watchedConsentData = useWatch({
    control: consentForm.control,
    name: "consentDataProcessing",
  });
  // Notifikasi opsional: tombol aktif cukup dengan persetujuan data.
  const dataConsented = Boolean(watchedConsentData);

  const rhythmForm = useForm<OnboardingRhythmInput>({
    resolver: zodResolver(onboardingRhythmSchema),
    defaultValues: {
      timezone: initialProfile.timezone || DEFAULT_TIMEZONE,
      focusPreference:
        initialProfile.focus_preference ?? DEFAULT_FOCUS_PREFERENCE,
      activeHoursStart:
        initialProfile.active_hours?.start ?? DEFAULT_ACTIVE_HOURS.start,
      activeHoursEnd:
        initialProfile.active_hours?.end ?? DEFAULT_ACTIVE_HOURS.end,
    },
  });

  const timezoneOptions = React.useMemo(
    () => buildTimezoneSelectOptions(savedProfile.timezone),
    [savedProfile.timezone],
  );
  const focusOptions = React.useMemo(
    () => buildFocusSelectOptions(savedProfile.focus_preference),
    [savedProfile.focus_preference],
  );

  const progressWidth =
    step === 1 ? "33.3333%" : step === 2 ? "66.6667%" : "100%";

  function goToStep(targetStep: OnboardingStep) {
    setGlobalError(null);
    setStep(targetStep);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/onboarding?step=${targetStep}`);
    }
  }

  async function handleSkipSession() {
    if (isSkipping || isCompleting) {
      return;
    }

    setGlobalError(null);
    setIsSkipping(true);
    try {
      const result = await skipOnboardingSessionAction();
      if (!result.ok) {
        setGlobalError(result.message);
        return;
      }
      router.push(result.redirectTo);
      router.refresh();
    } catch {
      setGlobalError("Gagal melewati onboarding. Silakan coba lagi.");
    } finally {
      setIsSkipping(false);
    }
  }

  async function handleConsentSubmit(values: OnboardingConsentInput) {
    setGlobalError(null);
    try {
      const result = await saveOnboardingConsentAction(values);
      if (!result.ok) {
        setGlobalError(result.message);
        return;
      }
      setSavedProfile(result.profile);
      goToStep(2);
    } catch {
      setGlobalError("Persetujuan gagal disimpan. Silakan coba lagi.");
    }
  }

  async function handleRhythmSubmit(values: OnboardingRhythmInput) {
    setGlobalError(null);
    try {
      const result = await saveOnboardingRhythmAction(values);
      if (!result.ok) {
        if (result.fieldErrors) {
          if (result.fieldErrors.timezone) {
            rhythmForm.setError("timezone", {
              message: result.fieldErrors.timezone,
            });
          }
          if (result.fieldErrors.focus_preference) {
            rhythmForm.setError("focusPreference", {
              message: result.fieldErrors.focus_preference,
            });
          }
          if (result.fieldErrors["active_hours.start"]) {
            rhythmForm.setError("activeHoursStart", {
              message: result.fieldErrors["active_hours.start"],
            });
          }
          if (result.fieldErrors["active_hours.end"]) {
            rhythmForm.setError("activeHoursEnd", {
              message: result.fieldErrors["active_hours.end"],
            });
          }
        }
        setGlobalError(result.message);
        return;
      }
      setSavedProfile(result.profile);
      goToStep(3);
    } catch {
      setGlobalError("Preferensi ritme gagal disimpan. Silakan coba lagi.");
    }
  }

  async function handleCompleteOnboarding() {
    if (isCompleting || isSkipping) {
      return;
    }

    setGlobalError(null);
    setIsCompleting(true);
    try {
      const result = await completeOnboardingAction();
      if (!result.ok) {
        setGlobalError(result.message);
        return;
      }
      router.push(result.redirectTo);
      router.refresh();
    } catch {
      setGlobalError("Gagal menyelesaikan onboarding. Silakan coba lagi.");
    } finally {
      setIsCompleting(false);
    }
  }

  const moriSrc =
    step === 3 ? "/assets/mori/mori-celebrate.png" : "/assets/mori/mori-wave.png";

  const headingText =
    step === 1
      ? "Privasi & Persetujuan"
      : step === 2
        ? "Kenali ritme harianmu"
        : "Semua siap, ritmemu tersusun!";

  const subtitleText =
    step === 1
      ? "MORI hanya memakai datamu untuk menyusun ritme belajarmu — tidak dibagikan ke pihak lain."
      : step === 2
        ? "Pengaturan singkat ini membantu planner menyesuaikan jadwal dengan zona waktu dan kebiasaan fokusmu."
        : "Semua pilihanmu tersimpan. Kamu bisa mengubahnya kapan saja di Pengaturan.";

  const savedTimezoneLabel = formatTimezoneLabel(
    savedProfile.timezone || DEFAULT_TIMEZONE,
  );
  const savedFocusLabel = `${savedProfile.focus_preference ?? DEFAULT_FOCUS_PREFERENCE} menit fokus`;
  const savedActiveHoursLabel = savedProfile.active_hours
    ? `${savedProfile.active_hours.start} – ${savedProfile.active_hours.end}`
    : `${DEFAULT_ACTIVE_HOURS.start} – ${DEFAULT_ACTIVE_HOURS.end}`;

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-ink">
      <header className="mx-auto flex w-full max-w-[768px] items-center justify-between gap-4 px-4 pt-5 pb-3 lg:px-0 lg:pt-10 lg:pb-4">
        <div className="flex items-center gap-3">
          {step === 1 ? <BackButton fallbackHref="/" /> : null}
          <span className="hidden text-[18px] leading-6 font-semibold tracking-tight text-ink lg:inline">
            MindSpace
          </span>
          <Pill variant="tint">
            <span className="lg:hidden">Langkah {step} / 3</span>
            <span className="hidden lg:inline">Langkah {step} dari 3</span>
          </Pill>
        </div>

        <button
          type="button"
          onClick={handleSkipSession}
          disabled={isSkipping || isCompleting}
          aria-busy={isSkipping || undefined}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[13px] leading-5 font-medium text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 lg:text-[14px]"
        >
          {isSkipping ? <Spinner size={18} /> : null}
          <span role={isSkipping ? "status" : undefined}>
            {isSkipping ? "Memuat..." : "Lewati untuk sekarang"}
          </span>
        </button>
      </header>

      <div className="mx-auto w-full max-w-[768px] px-4 pb-5 lg:hidden">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-tint">
          <div
            className="h-full rounded-full bg-primary transition-all duration-200"
            style={{ width: progressWidth }}
          />
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-[768px] flex-1 flex-col px-4 pb-28 lg:justify-center lg:px-0 lg:pb-12">
        <div className="flex w-full flex-col gap-6 lg:rounded-card lg:border lg:border-border lg:bg-surface lg:p-8 lg:shadow-xs">
          <div className="hidden h-1.5 w-full overflow-hidden rounded-full bg-tint lg:block">
            <div
              className="h-full rounded-full bg-primary transition-all duration-200"
              style={{ width: progressWidth }}
            />
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:gap-5">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40 lg:size-20">
              <Image
                src={moriSrc}
                alt="Maskot MORI"
                width={80}
                height={80}
                className="size-full object-cover"
                priority
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-[22px] leading-7 font-semibold tracking-tight text-ink lg:text-[28px] lg:leading-9">
                {headingText}
              </h1>
              <p className="text-[14px] leading-[22px] text-muted lg:text-[15px]">
                {subtitleText}
              </p>
            </div>
          </div>

          {globalError ? (
            <div
              role="alert"
              className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
            >
              {globalError}
            </div>
          ) : null}

          {step === 1 ? (
            <form
              id="onboarding-step-1-form"
              onSubmit={consentForm.handleSubmit(handleConsentSubmit)}
              className="flex flex-col gap-6"
              noValidate
              aria-busy={consentForm.formState.isSubmitting}
            >
              <fieldset disabled={consentForm.formState.isSubmitting} className="contents">
              <Card
                size="lg"
                tone="surface"
                className="flex flex-col gap-4 border border-border p-4 lg:border-0 lg:bg-transparent lg:p-0"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 rounded-control border border-border bg-background/50 px-4 py-2 transition-colors hover:bg-tint/30">
                    <Controller
                      control={consentForm.control}
                      name="consentDataProcessing"
                      render={({ field }) => (
                        <Checkbox
                          id="onboarding-consent-data"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={consentForm.formState.isSubmitting}
                          aria-label={`Saya menyetujui ${PRIVACY_LINK_LABEL}`}
                        />
                      )}
                    />
                    <div className="flex flex-1 flex-wrap items-center gap-x-1 text-[14px] leading-[22px] font-medium text-ink">
                      <label
                        htmlFor="onboarding-consent-data"
                        className="inline-flex min-h-[44px] cursor-pointer items-center"
                      >
                        Saya menyetujui
                      </label>
                      <Link
                        href={PRIVACY_PAGE_PATH}
                        className="inline-flex min-h-[44px] items-center font-semibold text-primary underline underline-offset-4 hover:text-primary/80"
                      >
                        {PRIVACY_LINK_LABEL}
                      </Link>
                      <span aria-hidden="true">.</span>
                    </div>
                  </div>

                  <div className="flex min-h-[44px] items-center gap-3 rounded-control border border-border bg-background/50 px-4 py-3 transition-colors hover:bg-tint/30">
                    <Controller
                      control={consentForm.control}
                      name="consentNotifications"
                      render={({ field }) => (
                        <Checkbox
                          id="onboarding-consent-notifications"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={consentForm.formState.isSubmitting}
                          aria-label="Saya menyetujui pengingat notifikasi untuk sesi fokus dan pemulihan"
                        />
                      )}
                    />
                    <label
                      htmlFor="onboarding-consent-notifications"
                      className="cursor-pointer text-[14px] leading-[22px] font-medium text-ink"
                    >
                      Saya menyetujui pengingat notifikasi untuk sesi fokus dan
                      pemulihan. (Opsional)
                    </label>
                  </div>
                </div>

                <p className="text-[13px] leading-5 text-muted lg:text-[14px] lg:leading-[22px]">
                  Data hanya dipakai di akunmu dan tidak dibagikan ke pihak lain.
                  Kamu bisa mengubah persetujuan ini kapan saja di Pengaturan.
                </p>
              </Card>

              <div className="hidden items-center justify-end gap-4 border-t border-border pt-6 lg:flex">
                <Button
                  type="submit"
                  size="lg"
                  disabled={!dataConsented || consentForm.formState.isSubmitting}
          loading={consentForm.formState.isSubmitting}
          loadingLabel="Menyimpan..."
                >
                  <span>
                    {consentForm.formState.isSubmitting
                      ? "Menyimpan..."
                      : "Saya Setuju & Lanjut"}
                  </span>
                  <MaterialIcon name="arrow_forward" size={18} />
                </Button>
              </div>
            </fieldset>
          </form>
          ) : null}

          {step === 2 ? (
            <form
              id="onboarding-step-2-form"
              onSubmit={rhythmForm.handleSubmit(handleRhythmSubmit)}
              className="flex flex-col gap-6"
              noValidate
              aria-busy={rhythmForm.formState.isSubmitting}
            >
              <fieldset disabled={rhythmForm.formState.isSubmitting} className="contents">
              <Card
                size="lg"
                tone="surface"
                className="flex flex-col gap-5 border border-border p-4 lg:border-0 lg:bg-transparent lg:p-0"
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field
                    label="Zona Waktu Profil"
                    htmlFor="onboarding-timezone"
                    hint="Dipakai untuk tanggal check-in dan batas hari."
                    error={rhythmForm.formState.errors.timezone?.message}
                  >
                    <Controller
                      control={rhythmForm.control}
                      name="timezone"
                      render={({ field }) => (
                        <Select
                          id="onboarding-timezone"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={field.value}
                          onValueChange={field.onChange}
                          options={timezoneOptions}
                          aria-invalid={Boolean(
                            rhythmForm.formState.errors.timezone,
                          )}
                          aria-describedby={
                            rhythmForm.formState.errors.timezone
                              ? "onboarding-timezone-error"
                              : "onboarding-timezone-hint"
                          }
                        />
                      )}
                    />
                  </Field>

                  <Field
                    label="Preferensi Durasi Fokus"
                    htmlFor="onboarding-focus-preference"
                    hint="Bisa diubah kapan saja sesuai energimu."
                    error={rhythmForm.formState.errors.focusPreference?.message}
                  >
                    <Controller
                      control={rhythmForm.control}
                      name="focusPreference"
                      render={({ field }) => (
                        <Select
                          id="onboarding-focus-preference"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={String(field.value)}
                          onValueChange={(nextValue) =>
                            field.onChange(Number(nextValue))
                          }
                          options={focusOptions.map((option) => ({
                            value: String(option.value),
                            label: option.label,
                          }))}
                          aria-invalid={Boolean(
                            rhythmForm.formState.errors.focusPreference,
                          )}
                          aria-describedby={
                            rhythmForm.formState.errors.focusPreference
                              ? "onboarding-focus-preference-error"
                              : "onboarding-focus-preference-hint"
                          }
                        />
                      )}
                    />
                  </Field>
                </div>

                <div className="border-t border-border" />

                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="Jam Aktif Mulai"
                    htmlFor="onboarding-active-start"
                    error={rhythmForm.formState.errors.activeHoursStart?.message}
                  >
                    <Controller
                      control={rhythmForm.control}
                      name="activeHoursStart"
                      render={({ field }) => (
                        <TimePicker
                          id="onboarding-active-start"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={rhythmForm.formState.isSubmitting}
                          aria-invalid={Boolean(
                            rhythmForm.formState.errors.activeHoursStart,
                          )}
                        />
                      )}
                    />
                  </Field>

                  <Field
                    label="Jam Aktif Selesai"
                    htmlFor="onboarding-active-end"
                    error={rhythmForm.formState.errors.activeHoursEnd?.message}
                  >
                    <Controller
                      control={rhythmForm.control}
                      name="activeHoursEnd"
                      render={({ field }) => (
                        <TimePicker
                          id="onboarding-active-end"
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={rhythmForm.formState.isSubmitting}
                          aria-invalid={Boolean(
                            rhythmForm.formState.errors.activeHoursEnd,
                          )}
                        />
                      )}
                    />
                  </Field>
                </div>
              </Card>

              <div className="hidden items-center justify-between gap-4 border-t border-border pt-6 lg:flex">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  disabled={isSkipping || rhythmForm.formState.isSubmitting}
                  className="inline-flex cursor-pointer items-center gap-1 text-[14px] leading-5 font-medium text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MaterialIcon name="arrow_back" size={18} />
                  <span>Kembali</span>
                </button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={rhythmForm.formState.isSubmitting}
          loading={rhythmForm.formState.isSubmitting}
          loadingLabel="Menyimpan..."
                >
                  <span>
                    {rhythmForm.formState.isSubmitting
                      ? "Menyimpan..."
                      : "Lanjut"}
                  </span>
                  <MaterialIcon name="arrow_forward" size={18} />
                </Button>
              </div>
            </fieldset>
          </form>
          ) : null}

          {step === 3 ? (
            <div className="flex flex-col gap-6">
              <Card
                size="lg"
                tone="surface"
                className="flex flex-col divide-y divide-border border border-border p-4 lg:p-5"
              >
                <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                  <span className="text-[14px] leading-5 font-medium text-muted">
                    Zona Waktu
                  </span>
                  <span className="text-right text-[14px] leading-5 font-semibold text-ink">
                    {savedTimezoneLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-[14px] leading-5 font-medium text-muted">
                    Preferensi Durasi Fokus
                  </span>
                  <span className="text-right text-[14px] leading-5 font-semibold text-ink">
                    {savedFocusLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-[14px] leading-5 font-medium text-muted">
                    Jam Aktif Harian
                  </span>
                  <span className="text-right text-[14px] leading-5 font-semibold text-ink">
                    {savedActiveHoursLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
                  <span className="text-[14px] leading-5 font-medium text-muted">
                    Persetujuan Data
                  </span>
                  <Pill variant="tint">Disetujui</Pill>
                </div>
              </Card>

              <div className="hidden items-center justify-between gap-4 border-t border-border pt-6 lg:flex">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  disabled={isSkipping || isCompleting}
                  className="inline-flex cursor-pointer items-center gap-1 text-[14px] leading-5 font-medium text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MaterialIcon name="arrow_back" size={18} />
                  <span>Kembali</span>
                </button>
                <Button
                  type="button"
                  size="lg"
                  onClick={handleCompleteOnboarding}
                  disabled={isCompleting}
          loading={isCompleting}
          loadingLabel="Menyelesaikan..."
                >
                  <span>
                    {isCompleting
                      ? "Menyelesaikan..."
                      : "Selesai & Buka Dashboard"}
                  </span>
                  <MaterialIcon name="arrow_forward" size={18} />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 lg:hidden">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => goToStep(step === 3 ? 2 : 1)}
            disabled={
              isSkipping ||
              isCompleting ||
              consentForm.formState.isSubmitting ||
              rhythmForm.formState.isSubmitting
            }
            className="inline-flex cursor-pointer items-center gap-1 text-left text-[14px] leading-5 font-medium text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>Kembali</span>
          </button>
        ) : null}

        {step === 1 ? (
          <Button
            type="submit"
            form="onboarding-step-1-form"
            size="mobilePrimary"
            className="w-full px-4 text-[14px]"
            disabled={!dataConsented || consentForm.formState.isSubmitting}
          loading={consentForm.formState.isSubmitting}
          loadingLabel="Menyimpan..."
          >
            <span>
              {consentForm.formState.isSubmitting
                ? "Menyimpan..."
                : "Saya Setuju & Lanjut"}
            </span>
          </Button>
        ) : null}

        {step === 2 ? (
          <Button
            type="submit"
            form="onboarding-step-2-form"
            size="mobilePrimary"
            className="shrink-0 px-5 text-[14px]"
            disabled={rhythmForm.formState.isSubmitting}
          loading={rhythmForm.formState.isSubmitting}
          loadingLabel="Menyimpan..."
          >
            <span>
              {rhythmForm.formState.isSubmitting ? "Menyimpan..." : "Lanjut"}
            </span>
          </Button>
        ) : null}

        {step === 3 ? (
          <Button
            type="button"
            size="mobilePrimary"
            className="shrink-0 px-4 text-[13px]"
            onClick={handleCompleteOnboarding}
            disabled={isCompleting}
          loading={isCompleting}
          loadingLabel="Menyimpan..."
          >
            <span>
              {isCompleting ? "Menyimpan..." : "Selesai & Buka Dashboard"}
            </span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
