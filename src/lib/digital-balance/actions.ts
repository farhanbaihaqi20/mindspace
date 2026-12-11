"use server";

import { revalidatePath } from "next/cache";
import { DIGITAL_LOG_SELECT_COLUMNS } from "@/lib/digital-balance/constants";
import {
  createDigitalLogServerSchema,
  deleteDigitalLogServerSchema,
  updateDigitalLogServerSchema,
  type CreateDigitalLogInput,
  type DeleteDigitalLogInput,
  type UpdateDigitalLogInput,
} from "@/lib/digital-balance/schemas";
import { markInsightReportsStale } from "@/lib/insights/stale";
import { createClient } from "@/lib/supabase/server";
import type { DigitalActivityLogRow } from "@/types/database";

export type DigitalBalanceErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "INTERNAL_ERROR";

export type DigitalBalanceActionResult<T> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: DigitalBalanceErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

const NOT_FOUND_MESSAGE =
  "Catatan tidak ditemukan atau kamu tidak memiliki akses.";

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

function revalidateDigitalBalancePaths() {
  revalidatePath("/digital-balance");
  revalidatePath("/insights");
}

export async function createDigitalLogAction(
  input: CreateDigitalLogInput,
): Promise<DigitalBalanceActionResult<DigitalActivityLogRow>> {
  const parsed = createDigitalLogServerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali isian catatan digital kamu.",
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

  const note = parsed.data.note?.trim() ? parsed.data.note.trim() : null;
  const { data, error } = await supabase
    .from("digital_activity_logs")
    .insert({
      user_id: user.id,
      local_date: parsed.data.local_date,
      category: parsed.data.category,
      duration_minutes: parsed.data.duration_minutes,
      note,
    })
    .select(DIGITAL_LOG_SELECT_COLUMNS)
    .single<DigitalActivityLogRow>();

  if (error || !data) {
    if (error?.code === "42501") {
      return {
        ok: false,
        code: "FORBIDDEN",
        message: "Kamu tidak memiliki izin untuk menyimpan catatan ini.",
      };
    }
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menyimpan catatan digital. Coba lagi nanti.",
    };
  }

  await markInsightReportsStale(user.id);
  revalidateDigitalBalancePaths();

  return { ok: true, data, message: "Catatan digital tersimpan." };
}

export async function updateDigitalLogAction(
  input: UpdateDigitalLogInput,
): Promise<DigitalBalanceActionResult<DigitalActivityLogRow>> {
  const parsed = updateDigitalLogServerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali isian catatan digital kamu.",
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

  const note = parsed.data.note?.trim() ? parsed.data.note.trim() : null;
  // Ownership + active-only guard: another user's log and an already
  // soft-deleted log both match zero rows and get the same generic answer.
  const { data, error } = await supabase
    .from("digital_activity_logs")
    .update({
      local_date: parsed.data.local_date,
      category: parsed.data.category,
      duration_minutes: parsed.data.duration_minutes,
      note,
    })
    .eq("id", parsed.data.log_id)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .select(DIGITAL_LOG_SELECT_COLUMNS)
    .maybeSingle<DigitalActivityLogRow>();

  if (error) {
    if (error.code === "42501") {
      return {
        ok: false,
        code: "FORBIDDEN",
        message: "Kamu tidak memiliki izin untuk mengubah catatan ini.",
      };
    }
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal mengubah catatan digital. Coba lagi nanti.",
    };
  }

  if (!data) {
    return { ok: false, code: "NOT_FOUND", message: NOT_FOUND_MESSAGE };
  }

  await markInsightReportsStale(user.id);
  revalidateDigitalBalancePaths();

  return { ok: true, data, message: "Catatan digital diperbarui." };
}

export async function deleteDigitalLogAction(
  input: DeleteDigitalLogInput,
): Promise<DigitalBalanceActionResult<DigitalActivityLogRow>> {
  const parsed = deleteDigitalLogServerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Konfirmasi hapus wajib disetujui.",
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

  // Soft delete only (FR-DIG-05): deleted_at is filled, the row stays.
  const { data, error } = await supabase
    .from("digital_activity_logs")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.log_id)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .select(DIGITAL_LOG_SELECT_COLUMNS)
    .maybeSingle<DigitalActivityLogRow>();

  if (error) {
    if (error.code === "42501") {
      return {
        ok: false,
        code: "FORBIDDEN",
        message: "Kamu tidak memiliki izin untuk menghapus catatan ini.",
      };
    }
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menghapus catatan digital. Coba lagi nanti.",
    };
  }

  if (!data) {
    return { ok: false, code: "NOT_FOUND", message: NOT_FOUND_MESSAGE };
  }

  await markInsightReportsStale(user.id);
  revalidateDigitalBalancePaths();

  return { ok: true, data, message: "Catatan digital dihapus." };
}
