import { z } from "zod";
import {
  BREAK_MAX_MINUTES,
  BREAK_MIN_MINUTES,
  FOCUS_MAX_MINUTES,
  FOCUS_MIN_MINUTES,
} from "@/lib/focus/constants";

export const FOCUS_PHASE_VALUES = ["focus", "break"] as const;
export const STOP_OUTCOME_VALUES = ["cancelled", "interrupted"] as const;

export const focusMinutesSchema = z
  .number({
    error: "Durasi fokus harus berupa angka.",
  })
  .int("Durasi fokus harus bilangan bulat.")
  .min(
    FOCUS_MIN_MINUTES,
    `Durasi fokus minimal ${FOCUS_MIN_MINUTES} menit.`,
  )
  .max(
    FOCUS_MAX_MINUTES,
    `Durasi fokus maksimal ${FOCUS_MAX_MINUTES} menit.`,
  );

export const breakMinutesSchema = z
  .number({
    error: "Durasi pemulihan harus berupa angka.",
  })
  .int("Durasi pemulihan harus bilangan bulat.")
  .min(
    BREAK_MIN_MINUTES,
    `Durasi pemulihan minimal ${BREAK_MIN_MINUTES} menit.`,
  )
  .max(
    BREAK_MAX_MINUTES,
    `Durasi pemulihan maksimal ${BREAK_MAX_MINUTES} menit.`,
  );

export const focusSetupFormSchema = z.object({
  taskId: z.string(),
  focusMinutes: focusMinutesSchema,
  breakMinutes: breakMinutesSchema,
});

export const startFocusSessionSchema = z
  .object({
    phase: z.enum(FOCUS_PHASE_VALUES, {
      error: "Fase sesi tidak valid.",
    }),
    duration_minutes: z
      .number({
        error: "Durasi sesi harus berupa angka.",
      })
      .int("Durasi sesi harus bilangan bulat.")
      .gt(0, "Durasi sesi harus lebih dari 0 menit."),
    task_id: z.string().uuid("ID tugas tidak valid.").nullable().optional(),
    plan_item_id: z
      .string()
      .uuid("ID item jadwal tidak valid.")
      .nullable()
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.phase === "focus") {
      if (
        value.duration_minutes < FOCUS_MIN_MINUTES ||
        value.duration_minutes > FOCUS_MAX_MINUTES
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["duration_minutes"],
          message: `Durasi fokus harus antara ${FOCUS_MIN_MINUTES} dan ${FOCUS_MAX_MINUTES} menit.`,
        });
      }
      return;
    }

    if (
      value.duration_minutes < BREAK_MIN_MINUTES ||
      value.duration_minutes > BREAK_MAX_MINUTES
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["duration_minutes"],
        message: `Durasi pemulihan harus antara ${BREAK_MIN_MINUTES} dan ${BREAK_MAX_MINUTES} menit.`,
      });
    }
  });

export const sessionIdSchema = z.object({
  session_id: z.string().uuid("ID sesi tidak valid."),
});

export const stopFocusSessionSchema = z.object({
  session_id: z.string().uuid("ID sesi tidak valid."),
  confirm: z.literal(true, {
    error: "Konfirmasi penghentian sesi diperlukan.",
  }),
  outcome: z.enum(STOP_OUTCOME_VALUES).default("cancelled"),
});

export type FocusSetupFormValues = z.infer<typeof focusSetupFormSchema>;
export type StartFocusSessionInput = z.infer<typeof startFocusSessionSchema>;
export type SessionIdInput = z.infer<typeof sessionIdSchema>;
export type StopFocusSessionInput = z.input<typeof stopFocusSessionSchema>;
