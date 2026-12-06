"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { logoutAction } from "@/lib/auth/actions";
import { updateProfileAction } from "@/lib/profile/actions";
import {
  buildFocusSelectOptions,
  buildTimezoneSelectOptions,
  DEFAULT_ACTIVE_HOURS,
  DEFAULT_FOCUS_PREFERENCE,
  DEFAULT_TIMEZONE,
} from "@/lib/profile/constants";
import {
  settingsFormSchema,
  type SettingsFormInput,
} from "@/lib/profile/schemas";
import type { ProfileRow } from "@/types/database";

type SettingsFormProps = {
  initialProfile: ProfileRow;
  fallbackDisplayName: string;
  availabilitySlot?: React.ReactNode;
};

const SELECT_CLASS_NAME =
  "h-11 w-full cursor-pointer rounded-control border border-border bg-surface px-3.5 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50";

const TIME_INPUT_CLASS_NAME =
  "h-11 w-full rounded-control border border-border bg-surface px-4 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50";

function SectionHeading({
  id,
  icon,
  title,
  description,
}: {
  id: string;
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-tint/60 text-primary">
        <MaterialIcon name={icon} size={20} aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2
          id={id}
          className="text-[18px] leading-[26px] font-semibold text-ink"
        >
          {title}
        </h2>
        <p className="text-[14px] leading-5 text-muted">{description}</p>
      </div>
    </div>
  );
}

export function SettingsForm({
  initialProfile,
  fallbackDisplayName,
  availabilitySlot,
}: SettingsFormProps) {
  const router = useRouter();
  const [savedProfile, setSavedProfile] =
    React.useState<ProfileRow>(initialProfile);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [successToast, setSuccessToast] = React.useState<{
    count: number;
    message: string;
  } | null>(null);

  const form = useForm<SettingsFormInput>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      displayName: initialProfile.display_name?.trim() || fallbackDisplayName,
      timezone: initialProfile.timezone || DEFAULT_TIMEZONE,
      focusPreference:
        initialProfile.focus_preference ?? DEFAULT_FOCUS_PREFERENCE,
      activeHoursStart:
        initialProfile.active_hours?.start ?? DEFAULT_ACTIVE_HOURS.start,
      activeHoursEnd:
        initialProfile.active_hours?.end ?? DEFAULT_ACTIVE_HOURS.end,
      consentDataProcessing: initialProfile.consent_data_processing === true,
      consentNotifications: initialProfile.consent_notifications === true,
    },
  });

  React.useEffect(() => {
    if (!successToast) return;
    const timer = window.setTimeout(() => {
      setSuccessToast(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [successToast]);

  const timezoneOptions = React.useMemo(
    () => buildTimezoneSelectOptions(savedProfile.timezone),
    [savedProfile.timezone],
  );
  const focusOptions = React.useMemo(
    () => buildFocusSelectOptions(savedProfile.focus_preference),
    [savedProfile.focus_preference],
  );

  async function onSubmit(values: SettingsFormInput) {
    setSubmitError(null);

    try {
      const result = await updateProfileAction({
        display_name: values.displayName,
        timezone: values.timezone,
        focus_preference: values.focusPreference,
        active_hours: {
          start: values.activeHoursStart,
          end: values.activeHoursEnd,
        },
        consent_data_processing: values.consentDataProcessing,
        consent_notifications: values.consentNotifications,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          if (result.fieldErrors.display_name) {
            form.setError("displayName", {
              message: result.fieldErrors.display_name,
            });
          }
          if (result.fieldErrors.timezone) {
            form.setError("timezone", {
              message: result.fieldErrors.timezone,
            });
          }
          if (result.fieldErrors.focus_preference) {
            form.setError("focusPreference", {
              message: result.fieldErrors.focus_preference,
            });
          }
          if (result.fieldErrors["active_hours.start"]) {
            form.setError("activeHoursStart", {
              message: result.fieldErrors["active_hours.start"],
            });
          }
          if (result.fieldErrors["active_hours.end"]) {
            form.setError("activeHoursEnd", {
              message: result.fieldErrors["active_hours.end"],
            });
          }
        }
        setSubmitError(result.message);
        return;
      }

      setSavedProfile(result.profile);
      setSuccessToast((prev) => ({
        count: (prev?.count ?? 0) + 1,
        message:
          result.message ?? "Perubahan profil dan preferensi berhasil disimpan.",
      }));
      router.refresh();
    } catch {
      setSubmitError("Gagal menyimpan perubahan. Silakan coba lagi.");
    }
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="mx-auto flex w-full max-w-[832px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[24px] leading-8 font-semibold text-ink lg:text-[28px] lg:leading-9">
          Pengaturan &amp; Privasi
        </h1>
        <p className="text-[14px] leading-[22px] text-muted">
          Atur profil, preferensi ritme, waktu tersedia, dan kendali atas data
          pribadimu.
        </p>
      </div>

      {submitError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
        >
          <MaterialIcon name="error_outline" size={18} className="shrink-0" />
          <span>{submitError}</span>
        </div>
      ) : null}

      {/* 1. Profil */}
      <section aria-labelledby="settings-section-profile">
        <Card size="lg" tone="surface" className="p-5 lg:p-6">
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-5"
            noValidate
          >
            <SectionHeading
              id="settings-section-profile"
              icon="person"
              title="Profil"
              description="Nama tampilan dan zona waktu yang menjadi acuan tanggal serta jadwalmu."
            />

            <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 md:grid-cols-2">
              <Field
                label="Nama Panggilan"
                htmlFor="settings-display-name"
                error={form.formState.errors.displayName?.message}
              >
                <Input
                  id="settings-display-name"
                  placeholder="Contoh: Nadia Putri"
                  aria-invalid={Boolean(form.formState.errors.displayName)}
                  disabled={isSubmitting}
                  {...form.register("displayName")}
                />
              </Field>

              <Field
                label="Zona Waktu"
                htmlFor="settings-timezone"
                error={form.formState.errors.timezone?.message}
              >
                <select
                  id="settings-timezone"
                  aria-invalid={Boolean(form.formState.errors.timezone)}
                  disabled={isSubmitting}
                  className={SELECT_CLASS_NAME}
                  {...form.register("timezone")}
                >
                  {timezoneOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                size="default"
                disabled={isSubmitting}
                className="w-full sm:w-auto"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Profil"}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      {/* 2. Preferensi Ritme */}
      <section aria-labelledby="settings-section-rhythm">
        <Card size="lg" tone="surface" className="p-5 lg:p-6">
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-5"
            noValidate
          >
            <SectionHeading
              id="settings-section-rhythm"
              icon="schedule"
              title="Preferensi Ritme"
              description="Durasi sesi fokus bawaan dan jendela jam aktif harianmu."
            />

            <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 md:grid-cols-3">
              <Field
                label="Preferensi Durasi Fokus"
                htmlFor="settings-focus-preference"
                error={form.formState.errors.focusPreference?.message}
              >
                <select
                  id="settings-focus-preference"
                  aria-invalid={Boolean(form.formState.errors.focusPreference)}
                  disabled={isSubmitting}
                  className={SELECT_CLASS_NAME}
                  {...form.register("focusPreference", { valueAsNumber: true })}
                >
                  {focusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Aktif Mulai"
                htmlFor="settings-active-start"
                error={form.formState.errors.activeHoursStart?.message}
              >
                <input
                  id="settings-active-start"
                  type="time"
                  aria-invalid={Boolean(form.formState.errors.activeHoursStart)}
                  disabled={isSubmitting}
                  className={TIME_INPUT_CLASS_NAME}
                  {...form.register("activeHoursStart")}
                />
              </Field>

              <Field
                label="Aktif Selesai"
                htmlFor="settings-active-end"
                error={form.formState.errors.activeHoursEnd?.message}
              >
                <input
                  id="settings-active-end"
                  type="time"
                  aria-invalid={Boolean(form.formState.errors.activeHoursEnd)}
                  disabled={isSubmitting}
                  className={TIME_INPUT_CLASS_NAME}
                  {...form.register("activeHoursEnd")}
                />
              </Field>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                size="default"
                disabled={isSubmitting}
                className="w-full sm:w-auto"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Preferensi"}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      {/* 3. Waktu Tersedia (S6) */}
      {availabilitySlot}

      {/* 4. Privasi & Penggunaan Data */}
      <section aria-labelledby="settings-section-privacy">
        <Card size="lg" tone="surface" className="p-5 lg:p-6">
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-5"
            noValidate
          >
            <SectionHeading
              id="settings-section-privacy"
              icon="shield"
              title="Privasi & Penggunaan Data"
              description="Data refleksi, tugas, dan jadwal hanya dipakai di akunmu dan tidak dibagikan ke pihak lain."
            />

            <div className="divide-y divide-border border-t border-border">
              <label
                htmlFor="settings-consent-data"
                className="flex cursor-pointer items-center justify-between gap-4 py-4 transition-colors hover:bg-tint/20"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[14px] leading-5 font-medium text-ink">
                    Pemrosesan data check-in, tugas, dan jadwal
                  </span>
                  <span className="text-[13px] leading-5 text-muted">
                    Dipakai untuk menyusun rekomendasi ritme dan jadwal belajar.
                  </span>
                </div>
                <span className="relative inline-flex shrink-0 items-center">
                  <input
                    id="settings-consent-data"
                    type="checkbox"
                    aria-label="Persetujuan pemrosesan data check-in, tugas, dan jadwal"
                    disabled={isSubmitting}
                    className="peer sr-only"
                    {...form.register("consentDataProcessing")}
                  />
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 w-11 items-center rounded-pill border border-border bg-background transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0.5 size-5 rounded-full bg-muted transition-transform peer-checked:translate-x-5 peer-checked:bg-surface"
                  />
                </span>
              </label>

              <label
                htmlFor="settings-consent-notifications"
                className="flex cursor-pointer items-center justify-between gap-4 py-4 transition-colors hover:bg-tint/20"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[14px] leading-5 font-medium text-ink">
                    Pengingat notifikasi sesi fokus dan pemulihan
                  </span>
                  <span className="text-[13px] leading-5 text-muted">
                    Mengingatkan waktu mulai blok fokus dan jeda pemulihan.
                  </span>
                </div>
                <span className="relative inline-flex shrink-0 items-center">
                  <input
                    id="settings-consent-notifications"
                    type="checkbox"
                    aria-label="Persetujuan pengingat notifikasi sesi fokus dan pemulihan"
                    disabled={isSubmitting}
                    className="peer sr-only"
                    {...form.register("consentNotifications")}
                  />
                  <span
                    aria-hidden="true"
                    className="inline-flex h-6 w-11 items-center rounded-pill border border-border bg-background transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0.5 size-5 rounded-full bg-muted transition-transform peer-checked:translate-x-5 peer-checked:bg-surface"
                  />
                </span>
              </label>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="submit"
                variant="primary"
                size="default"
                disabled={isSubmitting}
                className="w-full sm:w-auto"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Persetujuan"}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      {/* 5. Sesi */}
      <section aria-labelledby="settings-section-session">
        <Card size="lg" tone="surface" className="p-5 lg:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <SectionHeading
              id="settings-section-session"
              icon="logout"
              title="Sesi"
              description="Keluar dari akunmu di perangkat ini."
            />
            <form action={logoutAction} className="shrink-0">
              <Button
                type="submit"
                variant="outline"
                size="default"
                className="w-full sm:w-auto"
              >
                <MaterialIcon name="logout" size={18} />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
        </Card>
      </section>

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
          <span>{successToast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
