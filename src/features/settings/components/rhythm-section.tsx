"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { TimePicker } from "@/components/ui/date-time-picker";
import { Field } from "@/components/ui/field";
import { updateProfileAction } from "@/lib/profile/actions";
import {
  buildFocusSelectOptions,
  DEFAULT_ACTIVE_HOURS,
  DEFAULT_FOCUS_PREFERENCE,
} from "@/lib/profile/constants";
import {
  savedRhythmValues,
  SectionErrorBanner,
  SectionHeading,
  SectionSaveBar,
} from "@/features/settings/components/settings-shared";
import {
  rhythmSectionSchema,
  type RhythmSectionInput,
} from "@/features/settings/components/settings-section-schemas";
import type { ProfileRow } from "@/types/database";

type RhythmSectionProps = {
  profile: ProfileRow;
  onSaved: (profile: ProfileRow, message?: string) => void;
};

function valuesFromProfile(profile: ProfileRow): RhythmSectionInput {
  return {
    focusPreference: profile.focus_preference ?? DEFAULT_FOCUS_PREFERENCE,
    activeHoursStart:
      profile.active_hours?.start ?? DEFAULT_ACTIVE_HOURS.start,
    activeHoursEnd: profile.active_hours?.end ?? DEFAULT_ACTIVE_HOURS.end,
  };
}

export function RhythmSection({ profile, onSaved }: RhythmSectionProps) {
  const [sectionError, setSectionError] = React.useState<string | null>(null);

  const form = useForm<RhythmSectionInput>({
    resolver: zodResolver(rhythmSectionSchema),
    defaultValues: valuesFromProfile(profile),
  });

  // Sinkronkan dari profil tersimpan terbaru hanya bila form tidak sedang
  // diedit, agar simpan dari section lain tidak menimpa ketikan pengguna.
  React.useEffect(() => {
    if (!form.formState.isDirty) {
      form.reset(valuesFromProfile(profile));
    }
  }, [profile, form]);

  const focusOptions = React.useMemo(
    () => buildFocusSelectOptions(profile.focus_preference),
    [profile.focus_preference],
  );

  async function onSubmit(values: RhythmSectionInput) {
    setSectionError(null);

    try {
      const saved = savedRhythmValues(profile);
      const result = await updateProfileAction({
        timezone: saved.timezone,
        focus_preference: values.focusPreference,
        active_hours: {
          start: values.activeHoursStart,
          end: values.activeHoursEnd,
        },
      });

      if (!result.ok) {
        if (result.fieldErrors) {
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

  return (
    <section aria-labelledby="settings-section-rhythm">
      <Card size="lg" tone="surface" className="p-5 lg:p-6">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
          noValidate
          aria-busy={isSubmitting}
        >
          <fieldset disabled={isSubmitting} className="contents">
          <SectionHeading
            id="settings-section-rhythm"
            icon="schedule"
            title="Preferensi Ritme"
            description="Durasi sesi fokus bawaan dan jendela jam aktif harianmu."
          />

          {sectionError ? <SectionErrorBanner message={sectionError} /> : null}

          <div className="flex flex-col gap-4 border-t border-border pt-4">
            <Field
              label="Preferensi Durasi Fokus"
              htmlFor="settings-focus-preference"
              error={form.formState.errors.focusPreference?.message}
            >
              <Controller
                control={form.control}
                name="focusPreference"
                render={({ field }) => (
                  <Select
                    id="settings-focus-preference"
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
                      form.formState.errors.focusPreference,
                    )}
                    aria-describedby={
                      form.formState.errors.focusPreference
                        ? "settings-focus-preference-error"
                        : undefined
                    }
                    disabled={isSubmitting}
                  />
                )}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Aktif Mulai"
                htmlFor="settings-active-start"
                error={form.formState.errors.activeHoursStart?.message}
              >
                <Controller
                  control={form.control}
                  name="activeHoursStart"
                  render={({ field }) => (
                    <TimePicker
                      id="settings-active-start"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(form.formState.errors.activeHoursStart)}
                    />
                  )}
                />
              </Field>

              <Field
                label="Aktif Selesai"
                htmlFor="settings-active-end"
                error={form.formState.errors.activeHoursEnd?.message}
              >
                <Controller
                  control={form.control}
                  name="activeHoursEnd"
                  render={({ field }) => (
                    <TimePicker
                      id="settings-active-end"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(form.formState.errors.activeHoursEnd)}
                    />
                  )}
                />
              </Field>
            </div>
          </div>

          <SectionSaveBar
            isDirty={form.formState.isDirty}
            isSubmitting={isSubmitting}
            submitLabel="Simpan Preferensi"
          />
            </fieldset>
          </form>
      </Card>
    </section>
  );
}
