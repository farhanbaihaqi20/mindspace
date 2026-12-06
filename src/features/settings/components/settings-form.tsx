"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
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
};

const SELECT_CLASS_NAME =
  "h-11 w-full cursor-pointer rounded-control border border-border bg-surface px-3.5 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50";

const TIME_INPUT_CLASS_NAME =
  "h-11 w-full rounded-control border border-border bg-surface px-4 text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none focus-visible:border-[1.5px] focus-visible:border-primary/75 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50";

export function SettingsForm({
  initialProfile,
  fallbackDisplayName,
}: SettingsFormProps) {
  const router = useRouter();
  const [savedProfile, setSavedProfile] =
    React.useState<ProfileRow>(initialProfile);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = React.useState<string | null>(null);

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

  const watchedDataConsent = useWatch({
    control: form.control,
    name: "consentDataProcessing",
  });
  const watchedNotificationConsent = useWatch({
    control: form.control,
    name: "consentNotifications",
  });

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
    setSubmitSuccess(null);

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
      setSubmitSuccess(
        result.message ?? "Perubahan profil dan preferensi berhasil disimpan.",
      );
      router.refresh();
    } catch {
      setSubmitError("Gagal menyimpan perubahan. Silakan coba lagi.");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[832px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-ink lg:text-[28px] lg:leading-9">
            Pengaturan &amp; Privasi
          </h1>
        </div>
        <p className="text-[14px] leading-[22px] text-muted">
          Atur profil, preferensi ritme, dan kendali atas data pribadimu.
        </p>
      </div>

      {submitError ? (
        <div
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
        >
          {submitError}
        </div>
      ) : null}

      {submitSuccess ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-control border border-primary/25 bg-tint/60 px-4 py-3 text-[13px] leading-5 font-medium text-ink"
        >
          <MaterialIcon name="check_circle" size={18} className="text-primary" />
          <span>{submitSuccess}</span>
        </div>
      ) : null}

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
        noValidate
      >
        <Card size="lg" tone="surface" className="flex flex-col gap-5 p-6 lg:p-8">
          <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
            Profil &amp; Preferensi
          </h2>

          <Field
            label="Nama Panggilan"
            htmlFor="settings-display-name"
            error={form.formState.errors.displayName?.message}
          >
            <Input
              id="settings-display-name"
              placeholder="Contoh: Nadia Putri"
              aria-invalid={Boolean(form.formState.errors.displayName)}
              {...form.register("displayName")}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              label="Zona Waktu"
              htmlFor="settings-timezone"
              error={form.formState.errors.timezone?.message}
            >
              <select
                id="settings-timezone"
                aria-invalid={Boolean(form.formState.errors.timezone)}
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

            <Field
              label="Preferensi Durasi Fokus"
              htmlFor="settings-focus-preference"
              error={form.formState.errors.focusPreference?.message}
            >
              <select
                id="settings-focus-preference"
                aria-invalid={Boolean(form.formState.errors.focusPreference)}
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Aktif Mulai"
              htmlFor="settings-active-start"
              error={form.formState.errors.activeHoursStart?.message}
            >
              <input
                id="settings-active-start"
                type="time"
                aria-invalid={Boolean(form.formState.errors.activeHoursStart)}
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
                className={TIME_INPUT_CLASS_NAME}
                {...form.register("activeHoursEnd")}
              />
            </Field>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              size="lg"
              disabled={form.formState.isSubmitting}
              className="w-full sm:w-auto"
            >
              {form.formState.isSubmitting
                ? "Menyimpan..."
                : "Simpan Perubahan"}
            </Button>
          </div>
        </Card>

        <Card size="lg" tone="surface" className="flex flex-col gap-5 p-6 lg:p-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              Privasi &amp; Penggunaan Data
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              Data refleksi, tugas, dan jadwal hanya dipakai di akunmu dan tidak
              dibagikan kepada pihak kampus atau pihak lain.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-control border border-border bg-background/50 p-4 transition-colors hover:bg-tint/30">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  aria-label="Persetujuan pemrosesan data check-in, tugas, dan jadwal"
                  className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-[4px] border border-border accent-primary"
                  {...form.register("consentDataProcessing")}
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[14px] leading-5 font-medium text-ink">
                    Pemrosesan data check-in, tugas, dan jadwal
                  </span>
                  <span className="text-[13px] leading-5 text-muted">
                    Dipakai untuk menyusun rekomendasi ritme dan jadwal belajar.
                  </span>
                </div>
              </div>
              <Pill variant={watchedDataConsent ? "tint" : "default"}>
                {watchedDataConsent ? "Aktif" : "Nonaktif"}
              </Pill>
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-control border border-border bg-background/50 p-4 transition-colors hover:bg-tint/30">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  aria-label="Persetujuan pengingat notifikasi sesi fokus dan pemulihan"
                  className="mt-0.5 size-5 shrink-0 cursor-pointer rounded-[4px] border border-border accent-primary"
                  {...form.register("consentNotifications")}
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[14px] leading-5 font-medium text-ink">
                    Pengingat notifikasi sesi fokus dan pemulihan
                  </span>
                  <span className="text-[13px] leading-5 text-muted">
                    Mengingatkan waktu mulai blok fokus dan jeda pemulihan.
                  </span>
                </div>
              </div>
              <Pill variant={watchedNotificationConsent ? "tint" : "default"}>
                {watchedNotificationConsent ? "Aktif" : "Nonaktif"}
              </Pill>
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="outline"
              size="lg"
              disabled={form.formState.isSubmitting}
              className="w-full sm:w-auto"
            >
              {form.formState.isSubmitting
                ? "Menyimpan..."
                : "Simpan Persetujuan"}
            </Button>
          </div>
        </Card>
      </form>

      <Card size="lg" tone="surface" className="flex flex-col gap-4 p-6 lg:p-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
            Sesi aktif
          </h2>
          <p className="text-[14px] leading-[22px] text-muted">
            Keluar dari akunmu di perangkat ini.
          </p>
        </div>
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
          >
            <MaterialIcon name="logout" size={18} />
            <span>Keluar</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
