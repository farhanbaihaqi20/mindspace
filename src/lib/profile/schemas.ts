import { z } from "zod";
import { isValidIanaTimezone } from "@/lib/profile/constants";

export const TIME_HH_MM_REGEX = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;

export function timeStringToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export const timezoneSchema = z
  .string()
  .trim()
  .min(1, "Zona waktu wajib dipilih.")
  .refine(isValidIanaTimezone, "Zona waktu IANA tidak valid.");

export const focusPreferenceSchema = z
  .number({
    error: "Durasi fokus harus berupa angka.",
  })
  .int("Durasi fokus harus bilangan bulat.")
  .min(25, "Durasi fokus minimal 25 menit.")
  .max(50, "Durasi fokus maksimal 50 menit.");

export const activeHoursSchema = z
  .object({
    start: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam mulai harus HH:mm (00:00–23:59)."),
    end: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam selesai harus HH:mm (00:00–23:59)."),
  })
  .refine(
    (value) => timeStringToMinutes(value.end) > timeStringToMinutes(value.start),
    {
      message: "Jam selesai harus lebih akhir daripada jam mulai.",
      path: ["end"],
    },
  );

export const onboardingConsentSchema = z.object({
  consentDataProcessing: z
    .boolean()
    .refine(
      (value) => value === true,
      "Setujui pemrosesan data untuk melanjutkan.",
    ),
  // Pengingat notifikasi bersifat opsional: boleh tidak dicentang dan
  // tidak menggerbang tombol "Saya Setuju & Lanjut".
  consentNotifications: z.boolean(),
});

export const onboardingRhythmSchema = z
  .object({
    timezone: timezoneSchema,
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

export const updateProfileSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Nama panggilan wajib diisi.")
    .max(80, "Nama panggilan maksimal 80 karakter.")
    .optional(),
  timezone: timezoneSchema,
  focus_preference: focusPreferenceSchema,
  active_hours: activeHoursSchema,
  consent_data_processing: z.boolean().optional(),
  consent_notifications: z.boolean().optional(),
});

export const settingsFormSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Nama panggilan wajib diisi.")
      .max(80, "Nama panggilan maksimal 80 karakter."),
    timezone: timezoneSchema,
    focusPreference: focusPreferenceSchema,
    activeHoursStart: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam mulai harus HH:mm."),
    activeHoursEnd: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam selesai harus HH:mm."),
    consentDataProcessing: z.boolean(),
    consentNotifications: z.boolean(),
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

export type OnboardingConsentInput = z.infer<typeof onboardingConsentSchema>;
export type OnboardingRhythmInput = z.infer<typeof onboardingRhythmSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SettingsFormInput = z.infer<typeof settingsFormSchema>;

export const deleteAccountSchema = z
  .object({
    confirmEmail: z
      .string()
      .min(1, "Masukkan alamat email akunmu untuk mengonfirmasi."),
  })
  .strict();

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
