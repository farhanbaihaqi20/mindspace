import { z } from "zod";
import { SLEEP_MAX_MINUTES, SLEEP_MIN_MINUTES } from "@/lib/checkin/constants";

export const moodLevelSchema = z.enum(
  ["very_low", "low", "neutral", "good", "very_good"],
  {
    message: "Pilihan suasana hati tidak valid.",
  },
);

function createScaleScoreSchema(label: string) {
  return z
    .number({ message: `${label} harus berupa angka 1 sampai 5.` })
    .int(`${label} harus berupa bilangan bulat 1 sampai 5.`)
    .min(1, `${label} minimal 1.`)
    .max(5, `${label} maksimal 5.`);
}

export const sleepMinutesSchema = z
  .number({ message: "Durasi tidur harus berupa angka menit." })
  .int("Durasi tidur harus berupa bilangan bulat.")
  .min(
    SLEEP_MIN_MINUTES,
    `Durasi tidur minimal ${SLEEP_MIN_MINUTES} menit.`,
  )
  .max(
    SLEEP_MAX_MINUTES,
    `Durasi tidur maksimal ${SLEEP_MAX_MINUTES} menit (24 jam).`,
  );

export const upsertCheckinServerSchema = z.object({
  mood: moodLevelSchema.nullable().optional(),
  energy: createScaleScoreSchema("Tingkat energi").nullable().optional(),
  stress: createScaleScoreSchema("Tingkat stres").nullable().optional(),
  focus: createScaleScoreSchema("Kesiapan fokus").nullable().optional(),
  sleep_minutes: sleepMinutesSchema.nullable().optional(),
});

export type UpsertCheckinInput = z.infer<typeof upsertCheckinServerSchema>;

export const checkinFormClientSchema = z.object({
  mood: moodLevelSchema.nullable(),
  energy: createScaleScoreSchema("Tingkat energi").nullable(),
  stress: createScaleScoreSchema("Tingkat stres").nullable(),
  focus: createScaleScoreSchema("Kesiapan fokus").nullable(),
  sleepMinutesInput: z
    .string()
    .trim()
    .superRefine((raw, ctx) => {
      if (raw === "") return;
      if (!/^-?\d+$/.test(raw)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Durasi tidur harus berupa bilangan bulat dalam menit (0–1440).",
        });
        return;
      }
      const parsed = Number(raw);
      if (!Number.isSafeInteger(parsed) || parsed < SLEEP_MIN_MINUTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Durasi tidur minimal ${SLEEP_MIN_MINUTES} menit.`,
        });
        return;
      }
      if (parsed > SLEEP_MAX_MINUTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Durasi tidur maksimal ${SLEEP_MAX_MINUTES} menit (24 jam).`,
        });
      }
    }),
});

export type CheckinFormClientValues = z.infer<typeof checkinFormClientSchema>;

export function parseSleepMinutesInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < SLEEP_MIN_MINUTES ||
    parsed > SLEEP_MAX_MINUTES
  ) {
    return null;
  }
  return parsed;
}
