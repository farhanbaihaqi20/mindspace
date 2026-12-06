import { z } from "zod";

export const LOCAL_DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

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

export type AvailabilityFormInput = z.infer<typeof availabilityFormSchema>;
export type CreateAvailabilityBlockInput = z.infer<
  typeof createAvailabilityBlockServerSchema
>;
export type UpdateAvailabilityBlockInput = z.infer<
  typeof updateAvailabilityBlockServerSchema
>;
export type DeleteAvailabilityBlockInput = z.infer<
  typeof deleteAvailabilityBlockSchema
>;
