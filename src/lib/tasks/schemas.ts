import { z } from "zod";

export const TASK_DIFFICULTY_VALUES = ["easy", "medium", "hard"] as const;
export const TASK_PRIORITY_VALUES = [
  "low",
  "normal",
  "high",
  "urgent",
] as const;
export const TASK_CATEGORY_VALUES = [
  "academic",
  "organization",
  "personal",
  "other",
] as const;
export const TASK_STATUS_VALUES = [
  "todo",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export const TASK_TRANSITION_ACTIONS = ["start", "complete", "cancel"] as const;

export const LOCAL_DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const titleSchema = z
  .string()
  .trim()
  .min(1, "Judul tugas wajib diisi.")
  .max(160, "Judul tugas maksimal 160 karakter.");

const descriptionSchema = z
  .string()
  .trim()
  .max(2000, "Deskripsi maksimal 2000 karakter.");

const estimatedMinutesSchema = z
  .number({
    error: "Estimasi durasi harus berupa angka.",
  })
  .int("Estimasi durasi harus bilangan bulat.")
  .gt(0, "Estimasi durasi harus lebih dari 0 menit.")
  .max(1440, "Estimasi durasi maksimal 1440 menit.");

const difficultySchema = z.enum(TASK_DIFFICULTY_VALUES, {
  error: "Tingkat kesulitan tidak valid.",
});

const prioritySchema = z.enum(TASK_PRIORITY_VALUES, {
  error: "Tingkat kepentingan tidak valid.",
});

const categorySchema = z.enum(TASK_CATEGORY_VALUES, {
  error: "Kategori tugas tidak valid.",
});

const isoDateTimeSchema = z
  .string()
  .trim()
  .min(1, "Tenggat waktu wajib diisi.")
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "Format tenggat waktu tidak valid.",
  );

export const taskFormSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  deadlineLocal: z
    .string()
    .trim()
    .regex(LOCAL_DATE_TIME_REGEX, "Tenggat waktu wajib diisi lengkap."),
  estimatedMinutes: estimatedMinutesSchema,
  difficulty: difficultySchema,
  category: categorySchema,
  priority: prioritySchema,
});

export const createTaskServerSchema = z.object({
  title: titleSchema,
  description: descriptionSchema.optional().nullable(),
  deadline_at: isoDateTimeSchema,
  estimated_minutes: estimatedMinutesSchema,
  difficulty: difficultySchema,
  category: categorySchema,
  priority: prioritySchema,
});

export const updateTaskServerSchema = z.object({
  task_id: z.string().uuid("ID tugas tidak valid."),
  title: titleSchema,
  description: descriptionSchema.optional().nullable(),
  deadline_at: isoDateTimeSchema,
  estimated_minutes: estimatedMinutesSchema,
  difficulty: difficultySchema,
  category: categorySchema,
  priority: prioritySchema,
});

export const transitionTaskSchema = z.object({
  task_id: z.string().uuid("ID tugas tidak valid."),
  action: z.enum(TASK_TRANSITION_ACTIONS, {
    error: "Aksi perubahan status tidak valid.",
  }),
});

export const archiveTaskSchema = z.object({
  task_id: z.string().uuid("ID tugas tidak valid."),
  confirm: z.literal(true, {
    error: "Konfirmasi arsip wajib disetujui.",
  }),
});

export type TaskFormInput = z.infer<typeof taskFormSchema>;
export type CreateTaskInput = z.infer<typeof createTaskServerSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskServerSchema>;
export type TransitionTaskInput = z.infer<typeof transitionTaskSchema>;
export type ArchiveTaskInput = z.infer<typeof archiveTaskSchema>;
