"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateProfileAction } from "@/lib/profile/actions";
import {
  buildTimezoneSelectOptions,
  DEFAULT_TIMEZONE,
} from "@/lib/profile/constants";
import {
  savedRhythmValues,
  SectionErrorBanner,
  SectionHeading,
  SectionSaveBar,
} from "@/features/settings/components/settings-shared";
import {
  profileSectionSchema,
  type ProfileSectionInput,
} from "@/features/settings/components/settings-section-schemas";
import type { ProfileRow } from "@/types/database";

type ProfileSectionProps = {
  profile: ProfileRow;
  fallbackDisplayName: string;
  onSaved: (profile: ProfileRow, message?: string) => void;
};

function valuesFromProfile(
  profile: ProfileRow,
  fallbackDisplayName: string,
): ProfileSectionInput {
  return {
    displayName: profile.display_name?.trim() || fallbackDisplayName,
    timezone: profile.timezone || DEFAULT_TIMEZONE,
  };
}

export function ProfileSection({
  profile,
  fallbackDisplayName,
  onSaved,
}: ProfileSectionProps) {
  const [sectionError, setSectionError] = React.useState<string | null>(null);

  const form = useForm<ProfileSectionInput>({
    resolver: zodResolver(profileSectionSchema),
    defaultValues: valuesFromProfile(profile, fallbackDisplayName),
  });

  // Sinkronkan dari profil tersimpan terbaru hanya bila form tidak sedang
  // diedit, agar simpan dari section lain tidak menimpa ketikan pengguna.
  React.useEffect(() => {
    if (!form.formState.isDirty) {
      form.reset(valuesFromProfile(profile, fallbackDisplayName));
    }
  }, [profile, fallbackDisplayName, form]);

  const timezoneOptions = React.useMemo(
    () => buildTimezoneSelectOptions(profile.timezone),
    [profile.timezone],
  );

  async function onSubmit(values: ProfileSectionInput) {
    setSectionError(null);

    try {
      const saved = savedRhythmValues(profile);
      const result = await updateProfileAction({
        display_name: values.displayName,
        timezone: values.timezone,
        focus_preference: saved.focusPreference,
        active_hours: saved.activeHours,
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
        }
        setSectionError(result.message);
        return;
      }

      form.reset(valuesFromProfile(result.profile, fallbackDisplayName));
      onSaved(result.profile, result.message);
    } catch {
      setSectionError("Gagal menyimpan perubahan. Silakan coba lagi.");
    }
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <section aria-labelledby="settings-section-profile">
      <Card size="lg" tone="surface" className="p-5 lg:p-6">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
          noValidate
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <SectionHeading
            id="settings-section-profile"
            icon="person"
            title="Profil"
            description="Nama tampilan dan zona waktu yang menjadi acuan tanggal serta jadwalmu."
          />

          {sectionError ? <SectionErrorBanner message={sectionError} /> : null}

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
              <Controller
                control={form.control}
                name="timezone"
                render={({ field }) => (
                  <Select
                    id="settings-timezone"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={timezoneOptions}
                    aria-invalid={Boolean(form.formState.errors.timezone)}
                    aria-describedby={
                      form.formState.errors.timezone
                        ? "settings-timezone-error"
                        : undefined
                    }
                    disabled={isSubmitting}
                  />
                )}
              />
            </Field>
          </div>

          <SectionSaveBar
            isDirty={form.formState.isDirty}
            isSubmitting={isSubmitting}
            submitLabel="Simpan Profil"
          />
            </fieldset>
          </form>
      </Card>
    </section>
  );
}
