import { z } from "zod";
import {
  focusPreferenceSchema,
  TIME_HH_MM_REGEX,
  timeStringToMinutes,
  timezoneSchema,
} from "@/lib/profile/schemas";

/**
 * Skema validasi per section untuk halaman Settings. Blok bangunnya memakai
 * skema yang sama dari lib/profile agar pesan validasi identik dengan server;
 * pemisahan per section memastikan validasi satu section tidak pernah
 * memblokir simpan di section lain.
 */

export const profileSectionSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama panggilan wajib diisi.")
    .max(80, "Nama panggilan maksimal 80 karakter."),
  timezone: timezoneSchema,
});

export const rhythmSectionSchema = z
  .object({
    focusPreference: focusPreferenceSchema,
    activeHoursStart: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam mulai harus HH:mm."),
    activeHoursEnd: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam selesai harus HH:mm."),
  })
  .refine(
    (value) =>
      timeStringToMinutes(value.activeHoursEnd) >
      timeStringToMinutes(value.activeHoursStart),
    {
      message: "Jam selesai harus lebih akhir daripada jam mulai.",
      path: ["activeHoursEnd"],
    },
  );

export const privacySectionSchema = z.object({
  consentDataProcessing: z.boolean(),
  consentNotifications: z.boolean(),
});

export type ProfileSectionInput = z.infer<typeof profileSectionSchema>;
export type RhythmSectionInput = z.infer<typeof rhythmSectionSchema>;
export type PrivacySectionInput = z.infer<typeof privacySectionSchema>;
