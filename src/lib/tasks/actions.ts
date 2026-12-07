"use server";

import { revalidatePath } from "next/cache";
import { getNextTaskStatus } from "@/lib/tasks/constants";
import {
  archiveTaskSchema,
  createTaskServerSchema,
  transitionTaskSchema,
  updateTaskServerSchema,
  type ArchiveTaskInput,
  type CreateTaskInput,
  type TransitionTaskInput,
  type UpdateTaskInput,
} from "@/lib/tasks/schemas";
import { markPlansStale } from "@/lib/engine/stale";
import { markInsightReportsStale } from "@/lib/insights/stale";
import { createClient } from "@/lib/supabase/server";
import type { TaskRow } from "@/types/database";

const TASK_SELECT_COLUMNS =
  "id, user_id, title, description, deadline_at, estimated_minutes, difficulty, priority, category, status, completed_at, archived_at, created_at, updated_at";

const GENERIC_NOT_FOUND_MESSAGE =
  "Tugas tidak ditemukan atau kamu tidak memiliki akses.";

export type TaskErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_STATE"
  | "INTERNAL_ERROR";

export type TaskActionResult<T = TaskRow> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: TaskErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

function mapZodIssues(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function normalizeDescription(value?: string | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function listTasksAction(): Promise<TaskActionResult<TaskRow[]>> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .order("deadline_at", { ascending: true })
    .returns<TaskRow[]>();

  if (error || !data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat daftar tugas. Silakan coba lagi.",
    };
  }

  return {
    ok: true,
    data,
  };
}

export async function listArchivedTasksAction(): Promise<
  TaskActionResult<TaskRow[]>
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    .returns<TaskRow[]>();

  if (error || !data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat daftar tugas terarsip. Silakan coba lagi.",
    };
  }

  return {
    ok: true,
    data,
  };
}

export async function createTaskAction(
  input: CreateTaskInput,
): Promise<TaskActionResult<TaskRow>> {
  const parsed = createTaskServerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali data tugas yang dimasukkan.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const normalizedDeadline = new Date(parsed.data.deadline_at).toISOString();

  const { data: createdTask, error: insertError } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: normalizeDescription(parsed.data.description),
      deadline_at: normalizedDeadline,
      estimated_minutes: parsed.data.estimated_minutes,
      difficulty: parsed.data.difficulty,
      category: parsed.data.category,
      priority: parsed.data.priority,
      status: "todo",
      completed_at: null,
      archived_at: null,
    })
    .select(TASK_SELECT_COLUMNS)
    .single<TaskRow>();

  if (insertError || !createdTask) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Tugas gagal dibuat. Silakan coba lagi.",
    };
  }

  await Promise.all([
    markPlansStale(user.id, "Tugas baru ditambahkan setelah draft dibuat."),
    markInsightReportsStale(user.id),
  ]);

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  return {
    ok: true,
    data: createdTask,
    message: "Tugas berhasil ditambahkan.",
  };
}

export async function updateTaskAction(
  input: UpdateTaskInput,
): Promise<TaskActionResult<TaskRow>> {
  const parsed = updateTaskServerSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.task_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali perubahan data tugas.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS)
    .eq("id", parsed.data.task_id)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .maybeSingle<TaskRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa data tugas. Silakan coba lagi.",
    };
  }

  if (!existingTask) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  // Audit fix A5 (2026-12-07): terminal tasks (completed/cancelled) are
  // immutable, matching the guard transitionTaskStatusAction already
  // enforces; previously this edit path only checked archived_at.
  if (
    existingTask.status === "completed" ||
    existingTask.status === "cancelled"
  ) {
    return {
      ok: false,
      code: "INVALID_STATE",
      message:
        existingTask.status === "completed"
          ? "Tugas yang sudah selesai tidak dapat diubah."
          : "Tugas yang sudah dibatalkan tidak dapat diubah lagi.",
    };
  }

  const normalizedDeadline = new Date(parsed.data.deadline_at).toISOString();
  const normalizedDescription = normalizeDescription(parsed.data.description);

  const { data: updatedTask, error: updateError } = await supabase
    .from("tasks")
    .update({
      title: parsed.data.title,
      description: normalizedDescription,
      deadline_at: normalizedDeadline,
      estimated_minutes: parsed.data.estimated_minutes,
      difficulty: parsed.data.difficulty,
      category: parsed.data.category,
      priority: parsed.data.priority,
    })
    .eq("id", existingTask.id)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .select(TASK_SELECT_COLUMNS)
    .maybeSingle<TaskRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Perubahan tugas gagal disimpan. Silakan coba lagi.",
    };
  }

  if (!updatedTask) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  // Audit fix B3 (2026-12-07): only flag drafts when a submitted field
  // actually differs from the stored task; identical re-saves stay silent.
  const taskChanged =
    existingTask.title !== parsed.data.title ||
    existingTask.description !== normalizedDescription ||
    new Date(existingTask.deadline_at).toISOString() !== normalizedDeadline ||
    existingTask.estimated_minutes !== parsed.data.estimated_minutes ||
    existingTask.difficulty !== parsed.data.difficulty ||
    existingTask.category !== parsed.data.category ||
    existingTask.priority !== parsed.data.priority;

  if (taskChanged) {
    await Promise.all([
      markPlansStale(user.id, "Data tugas diperbarui setelah draft dibuat."),
      markInsightReportsStale(user.id),
    ]);
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  return {
    ok: true,
    data: updatedTask,
    message: "Perubahan tugas berhasil disimpan.",
  };
}

export async function transitionTaskStatusAction(
  input: TransitionTaskInput,
): Promise<TaskActionResult<TaskRow>> {
  const parsed = transitionTaskSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.task_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Permintaan perubahan status tidak valid.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data: existingTask, error: fetchError } = await supabase
    .from("tasks")
    .select(TASK_SELECT_COLUMNS)
    .eq("id", parsed.data.task_id)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .maybeSingle<TaskRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat status tugas. Silakan coba lagi.",
    };
  }

  if (!existingTask) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  const nextStatus = getNextTaskStatus(existingTask.status, parsed.data.action);
  if (!nextStatus) {
    const message =
      existingTask.status === "completed"
        ? "Tugas yang sudah selesai tidak dapat diubah atau diselesaikan ulang."
        : existingTask.status === "cancelled"
          ? "Tugas yang sudah dibatalkan tidak dapat diubah lagi."
          : "Perubahan status tugas ini tidak diizinkan.";
    return {
      ok: false,
      code: "INVALID_STATE",
      message,
    };
  }

  const updateFields: Pick<TaskRow, "status" | "completed_at"> = {
    status: nextStatus,
    completed_at:
      nextStatus === "completed"
        ? new Date().toISOString()
        : existingTask.completed_at,
  };

  const { data: updatedTask, error: updateError } = await supabase
    .from("tasks")
    .update(updateFields)
    .eq("id", existingTask.id)
    .eq("user_id", user.id)
    .eq("status", existingTask.status)
    .is("archived_at", null)
    .select(TASK_SELECT_COLUMNS)
    .maybeSingle<TaskRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memperbarui status tugas. Silakan coba lagi.",
    };
  }

  if (!updatedTask) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Status tugas baru saja berubah. Muat ulang lalu coba lagi.",
    };
  }

  await Promise.all([
    markPlansStale(user.id, "Status tugas berubah setelah draft dibuat."),
    markInsightReportsStale(user.id),
  ]);

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  const statusMessages: Record<TransitionTaskInput["action"], string> = {
    start: "Tugas dimulai.",
    complete: "Tugas ditandai selesai.",
    cancel: "Tugas dibatalkan.",
  };

  return {
    ok: true,
    data: updatedTask,
    message: statusMessages[parsed.data.action],
  };
}

export async function archiveTaskAction(
  input: ArchiveTaskInput,
): Promise<TaskActionResult<TaskRow>> {
  const parsed = archiveTaskSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.task_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Konfirmasi pengarsipan diperlukan.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const archivedAtIso = new Date().toISOString();

  const { data: archivedTask, error: updateError } = await supabase
    .from("tasks")
    .update({
      archived_at: archivedAtIso,
    })
    .eq("id", parsed.data.task_id)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .select(TASK_SELECT_COLUMNS)
    .maybeSingle<TaskRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Tugas gagal diarsipkan. Silakan coba lagi.",
    };
  }

  if (!archivedTask) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  await Promise.all([
    markPlansStale(user.id, "Tugas diarsipkan setelah draft dibuat."),
    markInsightReportsStale(user.id),
  ]);

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  return {
    ok: true,
    data: archivedTask,
    message: "Tugas berhasil diarsipkan.",
  };
}

export async function unarchiveTaskAction(
  input: ArchiveTaskInput,
): Promise<TaskActionResult<TaskRow>> {
  const parsed = archiveTaskSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.task_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Konfirmasi pemulihan diperlukan.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data: restoredTask, error: updateError } = await supabase
    .from("tasks")
    .update({
      archived_at: null,
    })
    .eq("id", parsed.data.task_id)
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .select(TASK_SELECT_COLUMNS)
    .maybeSingle<TaskRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Tugas gagal dipulihkan. Silakan coba lagi.",
    };
  }

  if (!restoredTask) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  await Promise.all([
    markPlansStale(user.id, "Tugas dipulihkan setelah draft dibuat."),
    markInsightReportsStale(user.id),
  ]);

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  return {
    ok: true,
    data: restoredTask,
    message: "Tugas berhasil dipulihkan.",
  };
}
