"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/card";
import {
  buildPrivacyShortSummary,
  PRIVACY_CONSENT_ITEMS,
  PRIVACY_LINK_LABEL,
  PRIVACY_PAGE_PATH,
  PRIVACY_SETTINGS_LEAD,
} from "@/lib/privacy/content";
import { updateProfileAction } from "@/lib/profile/actions";
import {
  savedRhythmValues,
  SectionErrorBanner,
  SectionHeading,
  SectionSaveBar,
} from "@/features/settings/components/settings-shared";
import {
  privacySectionSchema,
  type PrivacySectionInput,
} from "@/features/settings/components/settings-section-schemas";
import type { ProfileRow } from "@/types/database";

type PrivacySectionProps = {
  profile: ProfileRow;
  onSaved: (profile: ProfileRow, message?: string) => void;
};

function valuesFromProfile(profile: ProfileRow): PrivacySectionInput {
  return {
    consentDataProcessing: profile.consent_data_processing === true,
    consentNotifications: profile.consent_notifications === true,
  };
}

function ConsentToggleRow({
  id,
  title,
  description,
  ariaLabel,
  disabled,
  registration,
}: {
  id: string;
  title: string;
  description: string;
  ariaLabel: string;
  disabled: boolean;
  registration: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center justify-between gap-4 py-4 transition-colors hover:bg-tint/20"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] leading-5 font-medium text-ink">
          {title}
        </span>
        <span className="text-[13px] leading-5 text-muted">{description}</span>
      </div>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          aria-label={ariaLabel}
          disabled={disabled}
          className="peer sr-only"
          {...registration}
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
  );
}

export function PrivacySection({ profile, onSaved }: PrivacySectionProps) {
  const [sectionError, setSectionError] = React.useState<string | null>(null);

  const form = useForm<PrivacySectionInput>({
    resolver: zodResolver(privacySectionSchema),
    defaultValues: valuesFromProfile(profile),
  });

  // Sinkronkan dari profil tersimpan terbaru hanya bila form tidak sedang
  // diedit, agar simpan dari section lain tidak menimpa toggle pengguna.
  React.useEffect(() => {
    if (!form.formState.isDirty) {
      form.reset(valuesFromProfile(profile));
    }
  }, [profile, form]);

  async function onSubmit(values: PrivacySectionInput) {
    setSectionError(null);

    try {
      const saved = savedRhythmValues(profile);
      const result = await updateProfileAction({
        timezone: saved.timezone,
        focus_preference: saved.focusPreference,
        active_hours: saved.activeHours,
        consent_data_processing: values.consentDataProcessing,
        consent_notifications: values.consentNotifications,
      });

      if (!result.ok) {
        setSectionError(result.message);
        return;
      }

      form.reset(valuesFromProfile(result.profile));
      onSaved(result.profile, result.message);
    } catch {
      setSectionError("Gagal menyimpan perubahan. Silakan coba lagi.");
    }
  }

  const isSubmitting = form.formState.isSubmitting;
  const shortSummary = buildPrivacyShortSummary();

  return (
    <section aria-labelledby="settings-section-privacy">
      <Card size="lg" tone="surface" className="p-5 lg:p-6">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
          noValidate
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <SectionHeading
            id="settings-section-privacy"
            icon="shield"
            title={PRIVACY_LINK_LABEL}
            description={PRIVACY_SETTINGS_LEAD}
          />

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-[13px] leading-5 text-muted">{shortSummary}</p>
            <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-5 text-muted">
              <span>Baca halaman</span>
              <Link
                href={PRIVACY_PAGE_PATH}
                className="inline-flex min-h-[44px] items-center font-medium text-primary underline underline-offset-4 hover:text-primary/80"
              >
                {PRIVACY_LINK_LABEL}
              </Link>
            </div>
          </div>

          {sectionError ? <SectionErrorBanner message={sectionError} /> : null}

          <div className="divide-y divide-border border-t border-border">
            <ConsentToggleRow
              id="settings-consent-data"
              title={PRIVACY_CONSENT_ITEMS.dataProcessing.title}
              description={PRIVACY_CONSENT_ITEMS.dataProcessing.description}
              ariaLabel="Persetujuan pemrosesan data check-in, tugas, dan jadwal"
              disabled={isSubmitting}
              registration={form.register("consentDataProcessing")}
            />
            <ConsentToggleRow
              id="settings-consent-notifications"
              title={PRIVACY_CONSENT_ITEMS.notifications.title}
              description={PRIVACY_CONSENT_ITEMS.notifications.description}
              ariaLabel="Persetujuan pengingat notifikasi sesi fokus dan pemulihan"
              disabled={isSubmitting}
              registration={form.register("consentNotifications")}
            />
          </div>

          <SectionSaveBar
            isDirty={form.formState.isDirty}
            isSubmitting={isSubmitting}
            submitLabel="Simpan Persetujuan"
            buttonClassName="min-h-[44px]"
          />
            </fieldset>
          </form>
      </Card>
    </section>
  );
}
