import { z } from "zod";
import { isValidCalendarDate } from "@/lib/engine/engine";

export const planDateSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, {
    message: "Format tanggal rencana harus YYYY-MM-DD yang valid.",
  });

export const planActionSchema = z.object({
  plan_id: z.string().uuid("ID rencana tidak valid."),
});

export const TIME_HH_MM_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export const editDraftPlanSchema = z
  .object({
    plan_id: z.string().uuid("ID rencana tidak valid."),
    item_id: z.string().uuid("ID item jadwal tidak valid."),
    operation: z.enum(["move_item", "remove_item"]),
    new_start_time: z
      .string()
      .trim()
      .regex(TIME_HH_MM_REGEX, "Format jam mulai harus HH:mm.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.operation === "move_item" && !data.new_start_time) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["new_start_time"],
        message: "Jam mulai baru wajib diisi.",
      });
    }
  });

export type PlanActionInput = z.infer<typeof planActionSchema>;
export type EditDraftPlanInput = z.infer<typeof editDraftPlanSchema>;
