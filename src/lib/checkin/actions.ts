"use server";

import { revalidatePath } from "next/cache";
import {
  CHECKIN_SELECT_COLUMNS,
  getCheckinLocalDate,
  resolveCheckinTimezone,
} from "@/lib/checkin/constants";
import {
  upsertCheckinServerSchema,
  type UpsertCheckinInput,
} from "@/lib/checkin/schemas";
import { markPlansStale } from "@/lib/engine/stale";
import { markInsightReportsStale } from "@/lib/insights/stale";
import { createClient } from "@/lib/supabase/server";
import type { DailyCheckinRow } from "@/types/database";

export type CheckinErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export type CheckinActionResult<T> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: CheckinErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export type DailyCheckinPayload = {
  checkin: DailyCheckinRow | null;
  localDate: string;
  timezone: string;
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

async function resolveAuthenticatedTimezone(
  userId: string,
): Promise<{ timezone: string; error: boolean }> {
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle<{ timezone: string }>();

  if (error) {
    return { timezone: resolveCheckinTimezone(null), error: true };
  }

  return {
    timezone: resolveCheckinTimezone(profile?.timezone),
    error: false,
  };
}

export async function getDailyCheckinAction(): Promise<
  CheckinActionResult<DailyCheckinPayload>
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

  const tzResult = await resolveAuthenticatedTimezone(user.id);
  if (tzResult.error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat zona waktu profil. Silakan coba lagi.",
    };
  }

  const localDate = getCheckinLocalDate(tzResult.timezone);
  const { data, error } = await supabase
    .from("daily_checkins")
    .select(CHECKIN_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .eq("local_date", localDate)
    .maybeSingle<DailyCheckinRow>();

  if (error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat catatan check-in hari ini. Silakan coba lagi.",
    };
  }

  return {
    ok: true,
    data: {
      checkin: data ?? null,
      localDate,
      timezone: tzResult.timezone,
    },
  };
}

export async function upsertDailyCheckinAction(
  input: UpsertCheckinInput,
): Promise<CheckinActionResult<DailyCheckinRow>> {
  const parsed = upsertCheckinServerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali isian check-in kamu.",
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

  const tzResult = await resolveAuthenticatedTimezone(user.id);
  if (tzResult.error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menyimpan check-in. Coba lagi nanti.",
    };
  }

  const localDate = getCheckinLocalDate(tzResult.timezone);
  const payload = {
    user_id: user.id,
    local_date: localDate,
    mood: parsed.data.mood ?? null,
    energy: parsed.data.energy ?? null,
    stress: parsed.data.stress ?? null,
    focus: parsed.data.focus ?? null,
    sleep_minutes: parsed.data.sleep_minutes ?? null,
  };

  // Audit fix B3 (2026-12-07): read the previously stored check-in so drafts
  // are only marked stale when a value actually changed (or a check-in is
  // newly created); re-saving identical values must not flag drafts.
  const { data: existingCheckin } = await supabase
    .from("daily_checkins")
    .select(CHECKIN_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .eq("local_date", localDate)
    .maybeSingle<DailyCheckinRow>();

  const { data, error } = await supabase
    .from("daily_checkins")
    .upsert(payload, { onConflict: "user_id,local_date" })
    .select(CHECKIN_SELECT_COLUMNS)
    .single<DailyCheckinRow>();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        ok: false,
        code: "CONFLICT",
        message: "Terjadi pembaruan bersamaan untuk check-in hari ini. Silakan coba lagi.",
      };
    }

    if (error?.code === "42501") {
      return {
        ok: false,
        code: "FORBIDDEN",
        message: "Kamu tidak memiliki izin untuk menyimpan check-in ini.",
      };
    }

    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menyimpan check-in. Coba lagi nanti.",
    };
  }

  const checkinChanged =
    !existingCheckin ||
    existingCheckin.mood !== payload.mood ||
    existingCheckin.energy !== payload.energy ||
    existingCheckin.stress !== payload.stress ||
    existingCheckin.focus !== payload.focus ||
    existingCheckin.sleep_minutes !== payload.sleep_minutes;

  if (checkinChanged) {
    await Promise.all([
      markPlansStale(
        user.id,
        "Check-in harian diperbarui setelah draft dibuat.",
      ),
      markInsightReportsStale(user.id),
    ]);
  }

  revalidatePath("/checkin");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  return {
    ok: true,
    data,
    message: "Check-in tersimpan. Terima kasih sudah refleksi hari ini.",
  };
}
