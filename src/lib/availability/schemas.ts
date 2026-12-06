import { z } from "zod";

export const LOCAL_DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export const LOCAL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const LOCAL_TIME_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isValidLocalCalendarDate(value: string): boolean {
  if (!LOCAL_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const labelSchema = z
  .string()
  .trim()
  .max(120, "Label maksimal 120 karakter.");

const isoDateTimeSchema = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "Format tanggal dan waktu tidak valid.",
    );

export const availabilityFormSchema = z
  .object({
    label: labelSchema,
    startsAtLocal: z
      .string()
      .trim()
      .regex(LOCAL_DATE_TIME_REGEX, "Waktu mulai wajib diisi lengkap."),
    endsAtLocal: z
      .string()
      .trim()
      .regex(LOCAL_DATE_TIME_REGEX, "Waktu selesai wajib diisi lengkap."),
  })
  .superRefine((data, ctx) => {
    if (
      LOCAL_DATE_TIME_REGEX.test(data.startsAtLocal) &&
      LOCAL_DATE_TIME_REGEX.test(data.endsAtLocal) &&
      data.endsAtLocal <= data.startsAtLocal
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAtLocal"],
        message: "Waktu selesai harus lebih besar dari waktu mulai.",
      });
    }
  });

export const createAvailabilityBlockServerSchema = z
  .object({
    label: labelSchema.optional().nullable(),
    starts_at: isoDateTimeSchema("Waktu mulai wajib diisi."),
    ends_at: isoDateTimeSchema("Waktu selesai wajib diisi."),
  })
  .superRefine((data, ctx) => {
    const startMs = Date.parse(data.starts_at);
    const endMs = Date.parse(data.ends_at);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ends_at"],
        message: "Waktu selesai harus lebih besar dari waktu mulai.",
      });
    }
  });

export const updateAvailabilityBlockServerSchema = z
  .object({
    block_id: z.string().uuid("ID blok tidak valid."),
    label: labelSchema.optional().nullable(),
    starts_at: isoDateTimeSchema("Waktu mulai wajib diisi."),
    ends_at: isoDateTimeSchema("Waktu selesai wajib diisi."),
  })
  .superRefine((data, ctx) => {
    const startMs = Date.parse(data.starts_at);
    const endMs = Date.parse(data.ends_at);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ends_at"],
        message: "Waktu selesai harus lebih besar dari waktu mulai.",
      });
    }
  });

export const deleteAvailabilityBlockSchema = z.object({
  block_id: z.string().uuid("ID blok tidak valid."),
  confirm: z.literal(true, {
    error: "Konfirmasi penghapusan wajib disetujui.",
  }),
});

export const availabilitySplitFormSchema = z
  .object({
    label: labelSchema,
    date: z
      .string()
      .trim()
      .refine(isValidLocalCalendarDate, "Tanggal wajib diisi lengkap."),
    startTime: z
      .string()
      .trim()
      .regex(LOCAL_TIME_REGEX, "Jam mulai wajib diisi lengkap."),
    endTime: z
      .string()
      .trim()
      .regex(LOCAL_TIME_REGEX, "Jam selesai wajib diisi lengkap."),
  })
  .superRefine((data, ctx) => {
    if (
      LOCAL_TIME_REGEX.test(data.startTime) &&
      LOCAL_TIME_REGEX.test(data.endTime) &&
      data.endTime <= data.startTime
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "Waktu selesai harus lebih besar dari waktu mulai.",
      });
    }
  });

export type AvailabilityFormInput = z.infer<typeof availabilityFormSchema>;
export type AvailabilitySplitFormInput = z.infer<
  typeof availabilitySplitFormSchema
>;
export type CreateAvailabilityBlockInput = z.infer<
  typeof createAvailabilityBlockServerSchema
>;
export type UpdateAvailabilityBlockInput = z.infer<
  typeof updateAvailabilityBlockServerSchema
>;
export type DeleteAvailabilityBlockInput = z.infer<
  typeof deleteAvailabilityBlockSchema
>;
