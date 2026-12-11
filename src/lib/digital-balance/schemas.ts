import { z } from "zod";
import {
  DIGITAL_CATEGORY_VALUES,
  DIGITAL_DURATION_MAX_MINUTES,
  DIGITAL_DURATION_MIN_MINUTES,
  DIGITAL_NOTE_MAX_LENGTH,
  isValidDigitalLocalDateString,
} from "@/lib/digital-balance/constants";

export const digitalCategorySchema = z.enum(DIGITAL_CATEGORY_VALUES, {
  error: "Kategori tidak dikenal. Pilih salah satu kategori yang tersedia.",
});

const localDateSchema = z
  .string()
  .trim()
  .min(1, "Tanggal wajib diisi.")
  .refine(
    isValidDigitalLocalDateString,
    "Format tanggal tidak valid.",
  );

// FR-DIG-02 + keputusan S13: durasi 0 ditolak sebagai input tidak bermakna
// (PRD hanya menetapkan tidak negatif; lihat celah dokumen (c) di prompt S13).
const durationMinutesSchema = z
  .number({ error: "Durasi harus berupa angka menit." })
  .int("Durasi harus berupa bilangan bulat dalam menit.")
  .min(
    DIGITAL_DURATION_MIN_MINUTES,
    `Durasi minimal ${DIGITAL_DURATION_MIN_MINUTES} menit.`,
  )
  .max(
    DIGITAL_DURATION_MAX_MINUTES,
    `Durasi maksimal ${DIGITAL_DURATION_MAX_MINUTES} menit (24 jam).`,
  );

const noteSchema = z
  .string()
  .trim()
  .max(
    DIGITAL_NOTE_MAX_LENGTH,
    `Catatan maksimal ${DIGITAL_NOTE_MAX_LENGTH} karakter.`,
  );

export const createDigitalLogServerSchema = z.object({
  local_date: localDateSchema,
  category: digitalCategorySchema,
  duration_minutes: durationMinutesSchema,
  note: noteSchema.optional().nullable(),
});

export const updateDigitalLogServerSchema = z.object({
  log_id: z.string().uuid("ID catatan tidak valid."),
  local_date: localDateSchema,
  category: digitalCategorySchema,
  duration_minutes: durationMinutesSchema,
  note: noteSchema.optional().nullable(),
});

export const deleteDigitalLogServerSchema = z.object({
  log_id: z.string().uuid("ID catatan tidak valid."),
  confirm: z.literal(true, {
    error: "Konfirmasi hapus wajib disetujui.",
  }),
});

export type CreateDigitalLogInput = z.infer<
  typeof createDigitalLogServerSchema
>;
export type UpdateDigitalLogInput = z.infer<
  typeof updateDigitalLogServerSchema
>;
export type DeleteDigitalLogInput = z.infer<
  typeof deleteDigitalLogServerSchema
>;

export const digitalLogFormSchema = z.object({
  localDate: localDateSchema,
  category: digitalCategorySchema,
  durationMinutesInput: z
    .string()
    .trim()
    .superRefine((raw, ctx) => {
      if (raw === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Durasi wajib diisi dalam menit.",
        });
        return;
      }
      if (!/^-?\d+$/.test(raw)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Durasi harus berupa bilangan bulat dalam menit.",
        });
        return;
      }
      const parsed = Number(raw);
      if (!Number.isSafeInteger(parsed) || parsed < DIGITAL_DURATION_MIN_MINUTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Durasi minimal ${DIGITAL_DURATION_MIN_MINUTES} menit.`,
        });
        return;
      }
      if (parsed > DIGITAL_DURATION_MAX_MINUTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Durasi maksimal ${DIGITAL_DURATION_MAX_MINUTES} menit (24 jam).`,
        });
      }
    }),
});

export type DigitalLogFormValues = z.infer<typeof digitalLogFormSchema>;

export function parseDigitalDurationInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < DIGITAL_DURATION_MIN_MINUTES ||
    parsed > DIGITAL_DURATION_MAX_MINUTES
  ) {
    return null;
  }
  return parsed;
}
