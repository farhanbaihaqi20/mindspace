"use server";

import { revalidatePath } from "next/cache";
import {
  FOCUS_SESSION_SELECT_COLUMNS,
  getFocusTodayDate,
  resolveDefaultFocusMinutes,
  resolveFocusTimezone,
} from "@/lib/focus/constants";
import {
  loadFocusPageData,
  type FocusPageData,
  type FocusSessionWithTask,
} from "@/lib/focus/queries";
import {
  sessionIdSchema,
  startFocusSessionSchema,
  stopFocusSessionSchema,
  type SessionIdInput,
  type StartFocusSessionInput,
  type StopFocusSessionInput,
} from "@/lib/focus/schemas";
import { markInsightReportsStale } from "@/lib/insights/stale";
import { createClient } from "@/lib/supabase/server";
import type {
  FocusSessionRow,
  ProfileRow,
  ScheduleItemRow,
  SchedulePlanRow,
  TaskRow,
} from "@/types/database";

const GENERIC_SESSION_NOT_FOUND_MESSAGE =
  "Sesi fokus tidak ditemukan atau kamu tidak memiliki akses.";
const GENERIC_TASK_NOT_FOUND_MESSAGE =
  "Tugas tidak ditemukan atau kamu tidak memiliki akses.";
const GENERIC_PLAN_ITEM_NOT_FOUND_MESSAGE =
  "Item jadwal tidak ditemukan atau kamu tidak memiliki akses.";

export type FocusErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_STATE"
  | "INTERNAL_ERROR";

export type FocusActionResult<T = FocusMutationPayload> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: FocusErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
      activeSession?: FocusSessionWithTask | null;
    };

export type FocusMutationPayload = {
  session: FocusSessionWithTask;
  pageData: FocusPageData;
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

async function fetchProfileForFocus(userId: string): Promise<{
  profile: Pick<ProfileRow, "timezone" | "focus_preference"> | null;
  error: boolean;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("timezone, focus_preference")
    .eq("id", userId)
    .maybeSingle<Pick<ProfileRow, "timezone" | "focus_preference">>();

  if (error) {
    return { profile: null, error: true };
  }
  return { profile: data ?? null, error: false };
}

async function enrichSingleSession(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  session: FocusSessionRow,
): Promise<FocusSessionWithTask> {
  if (!session.task_id) {
    return {
      ...session,
      task_title: null,
      task_status: null,
    };
  }

  const { data: taskRow } = await supabase
    .from("tasks")
    .select("id, title, status")
    .eq("id", session.task_id)
    .eq("user_id", userId)
    .maybeSingle<Pick<TaskRow, "id" | "title" | "status">>();

  return {
    ...session,
    task_title: taskRow?.title ?? null,
    task_status: taskRow?.status ?? null,
  };
}

async function buildMutationSuccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  profile: Pick<ProfileRow, "timezone" | "focus_preference"> | null,
  session: FocusSessionRow,
  message?: string,
): Promise<FocusActionResult<FocusMutationPayload>> {
  const [enrichedSession, loaded] = await Promise.all([
    enrichSingleSession(supabase, userId, session),
    loadFocusPageData({
      supabase,
      userId,
      profile,
    }),
  ]);

  if (loaded.error || !loaded.data) {
    // Even if summary reload has a transient issue, construct minimal safe payload
    const fallbackTimezone = resolveFocusTimezone(profile?.timezone);
    const nowIso = new Date().toISOString();
    return {
      ok: true,
      data: {
        session: enrichedSession,
        pageData: {
          timezone: fallbackTimezone,
          todayLocalDate: getFocusTodayDate(fallbackTimezone),
          serverNowIso: nowIso,
          defaultFocusMinutes: resolveDefaultFocusMinutes(
            profile?.focus_preference,
          ),
          activeSession:
            enrichedSession.status === "running" ||
            enrichedSession.status === "paused"
              ? enrichedSession
              : null,
          activeTasks: [],
          recentSessions: [enrichedSession],
          todaySummary: {
            completedFocusCount: 0,
            totalFocusSeconds: 0,
            totalBreakSeconds: 0,
          },
          initialPlanItemContext: null,
          initialSelectedTaskId: null,
          initialPhaseSuggestion: null,
          initialDurationSuggestion: null,
          missingContextMessage: null,
        },
      },
      message,
    };
  }

  return {
    ok: true,
    data: {
      session: enrichedSession,
      pageData: loaded.data,
    },
    message,
  };
}

export async function getFocusDataAction(params?: {
  taskId?: string | null;
  planItemId?: string | null;
}): Promise<FocusActionResult<FocusPageData>> {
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

  const profileRes = await fetchProfileForFocus(user.id);
  if (profileRes.error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat profil pengguna. Silakan coba lagi.",
    };
  }

  const loaded = await loadFocusPageData({
    supabase,
    userId: user.id,
    profile: profileRes.profile,
    requestedTaskId: params?.taskId,
    requestedPlanItemId: params?.planItemId,
  });

  if (loaded.error || !loaded.data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat data sesi fokus. Silakan coba lagi.",
    };
  }

  return {
    ok: true,
    data: loaded.data,
  };
}

export async function startFocusSessionAction(
  input: StartFocusSessionInput,
): Promise<FocusActionResult<FocusMutationPayload>> {
  const parsed = startFocusSessionSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.task_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_TASK_NOT_FOUND_MESSAGE,
      };
    }
    if (fieldErrors.plan_item_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_PLAN_ITEM_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        fieldErrors.duration_minutes ??
        "Periksa kembali pengaturan sesi sebelum memulai.",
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

  // Guard FR-FOC-10: only one active (running or paused) session per user
  const { data: existingActiveRows, error: activeCheckError } = await supabase
    .from("focus_sessions")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .in("status", ["running", "paused"])
    .order("started_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .returns<FocusSessionRow[]>();

  if (activeCheckError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa sesi aktif. Silakan coba lagi.",
    };
  }

  if (existingActiveRows && existingActiveRows.length > 0) {
    const activeEnriched = await enrichSingleSession(
      supabase,
      user.id,
      existingActiveRows[0],
    );
    return {
      ok: false,
      code: "CONFLICT",
      message:
        "Kamu masih memiliki sesi aktif yang berjalan atau dijeda. Lanjutkan atau hentikan sesi tersebut terlebih dahulu.",
      activeSession: activeEnriched,
    };
  }

  let resolvedTaskId: string | null = parsed.data.task_id ?? null;
  const resolvedPlanItemId: string | null = parsed.data.plan_item_id ?? null;

  // Guard ownership of optional task_id
  if (resolvedTaskId) {
    const { data: taskRow, error: taskError } = await supabase
      .from("tasks")
      .select("id, status")
      .eq("id", resolvedTaskId)
      .eq("user_id", user.id)
      .is("archived_at", null)
      .maybeSingle<Pick<TaskRow, "id" | "status">>();

    if (taskError) {
      return {
        ok: false,
        code: "INTERNAL_ERROR",
        message: "Gagal memverifikasi tugas terpilih. Silakan coba lagi.",
      };
    }

    if (!taskRow) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_TASK_NOT_FOUND_MESSAGE,
      };
    }

    if (
      parsed.data.phase === "focus" &&
      (taskRow.status === "completed" || taskRow.status === "cancelled")
    ) {
      return {
        ok: false,
        code: "INVALID_STATE",
        message:
          "Tugas yang sudah selesai atau dibatalkan tidak dapat dipilih untuk sesi fokus baru.",
      };
    }
  }

  // Guard ownership & accepted state of optional plan_item_id
  if (resolvedPlanItemId) {
    const { data: planItemRow, error: planItemError } = await supabase
      .from("schedule_items")
      .select("id, task_id, schedule_plans!inner(user_id, status)")
      .eq("id", resolvedPlanItemId)
      .eq("schedule_plans.user_id", user.id)
      .maybeSingle<
        Pick<ScheduleItemRow, "id" | "task_id"> & {
          schedule_plans: Pick<SchedulePlanRow, "user_id" | "status">;
        }
      >();

    if (planItemError) {
      return {
        ok: false,
        code: "INTERNAL_ERROR",
        message: "Gagal memverifikasi item jadwal. Silakan coba lagi.",
      };
    }

    if (!planItemRow) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_PLAN_ITEM_NOT_FOUND_MESSAGE,
      };
    }

    if (planItemRow.schedule_plans.status !== "accepted") {
      return {
        ok: false,
        code: "INVALID_STATE",
        message:
          "Item jadwal harus berasal dari rencana yang sudah diterima.",
      };
    }

    if (planItemRow.task_id) {
      if (resolvedTaskId && resolvedTaskId !== planItemRow.task_id) {
        return {
          ok: false,
          code: "VALIDATION_ERROR",
          message: "Tugas tidak cocok dengan item jadwal yang dipilih.",
        };
      }
      resolvedTaskId = planItemRow.task_id;
    }
  }

  const nowIso = new Date().toISOString();
  const plannedSeconds = parsed.data.duration_minutes * 60;

  // CON-12 (locked 2026-12-07): each phase (focus or break) is stored as its own row.
  const { data: createdRow, error: insertError } = await supabase
    .from("focus_sessions")
    .insert({
      user_id: user.id,
      task_id: resolvedTaskId,
      plan_item_id: resolvedPlanItemId,
      status: "running",
      phase: parsed.data.phase,
      started_at: nowIso,
      ended_at: null,
      planned_seconds: plannedSeconds,
      actual_seconds: 0,
      paused_seconds: 0,
    })
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .single<FocusSessionRow>();

  if (insertError || !createdRow) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memulai sesi. Silakan coba lagi.",
    };
  }

  const profileRes = await fetchProfileForFocus(user.id);

  revalidatePath("/focus");
  revalidatePath("/dashboard");

  return buildMutationSuccess(
    supabase,
    user.id,
    profileRes.profile,
    createdRow,
    parsed.data.phase === "break"
      ? "Fase pemulihan dimulai."
      : "Sesi fokus dimulai.",
  );
}

export async function pauseFocusSessionAction(
  input: SessionIdInput,
): Promise<FocusActionResult<FocusMutationPayload>> {
  const parsed = sessionIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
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

  const { data: existing, error: fetchError } = await supabase
    .from("focus_sessions")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .eq("id", parsed.data.session_id)
    .eq("user_id", user.id)
    .maybeSingle<FocusSessionRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa sesi fokus. Silakan coba lagi.",
    };
  }

  if (!existing) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
    };
  }

  const profileRes = await fetchProfileForFocus(user.id);

  if (existing.status === "paused") {
    return buildMutationSuccess(
      supabase,
      user.id,
      profileRes.profile,
      existing,
      "Sesi sudah dijeda.",
    );
  }

  if (existing.status !== "running") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Hanya sesi yang sedang berjalan yang dapat dijeda.",
    };
  }

  const nowMs = Date.now();
  const startedMs = existing.started_at
    ? Date.parse(existing.started_at)
    : nowMs;
  const wallElapsed = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
  const activeElapsed = Math.min(
    existing.planned_seconds,
    Math.max(0, wallElapsed - existing.paused_seconds),
  );

  const { data: updatedRow, error: updateError } = await supabase
    .from("focus_sessions")
    .update({
      status: "paused",
      actual_seconds: activeElapsed,
    })
    .eq("id", existing.id)
    .eq("user_id", user.id)
    .eq("status", "running")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .maybeSingle<FocusSessionRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menjeda sesi. Silakan coba lagi.",
    };
  }

  if (!updatedRow) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Status sesi baru saja berubah. Muat ulang halaman.",
    };
  }

  revalidatePath("/focus");

  return buildMutationSuccess(
    supabase,
    user.id,
    profileRes.profile,
    updatedRow,
    "Sesi dijeda.",
  );
}

export async function resumeFocusSessionAction(
  input: SessionIdInput,
): Promise<FocusActionResult<FocusMutationPayload>> {
  const parsed = sessionIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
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

  const { data: existing, error: fetchError } = await supabase
    .from("focus_sessions")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .eq("id", parsed.data.session_id)
    .eq("user_id", user.id)
    .maybeSingle<FocusSessionRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa sesi fokus. Silakan coba lagi.",
    };
  }

  if (!existing) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
    };
  }

  const profileRes = await fetchProfileForFocus(user.id);

  if (existing.status === "running") {
    return buildMutationSuccess(
      supabase,
      user.id,
      profileRes.profile,
      existing,
      "Sesi sudah berjalan.",
    );
  }

  if (existing.status !== "paused") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Hanya sesi yang sedang dijeda yang dapat dilanjutkan.",
    };
  }

  // Guard: no other running session may exist
  const { data: otherRunning } = await supabase
    .from("focus_sessions")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "running")
    .neq("id", existing.id)
    .limit(1);

  if (otherRunning && otherRunning.length > 0) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Sudah ada sesi lain yang sedang berjalan.",
    };
  }

  // Since actual_seconds was frozen at pause, total pause time up to resume is:
  // (now - started_at) - actual_seconds. This ensures elapsed = (t - started_at) - paused_seconds
  // continues cleanly from actual_seconds without ever counting pause duration.
  const nowMs = Date.now();
  const startedMs = existing.started_at
    ? Date.parse(existing.started_at)
    : nowMs;
  const wallElapsed = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
  const nextPausedSeconds = Math.max(
    existing.paused_seconds,
    wallElapsed - existing.actual_seconds,
  );

  const { data: updatedRow, error: updateError } = await supabase
    .from("focus_sessions")
    .update({
      status: "running",
      paused_seconds: nextPausedSeconds,
    })
    .eq("id", existing.id)
    .eq("user_id", user.id)
    .eq("status", "paused")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .maybeSingle<FocusSessionRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal melanjutkan sesi. Silakan coba lagi.",
    };
  }

  if (!updatedRow) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Status sesi baru saja berubah. Muat ulang halaman.",
    };
  }

  revalidatePath("/focus");

  return buildMutationSuccess(
    supabase,
    user.id,
    profileRes.profile,
    updatedRow,
    "Sesi dilanjutkan.",
  );
}

export async function finishFocusSessionAction(
  input: SessionIdInput,
): Promise<FocusActionResult<FocusMutationPayload>> {
  const parsed = sessionIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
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

  const { data: existing, error: fetchError } = await supabase
    .from("focus_sessions")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .eq("id", parsed.data.session_id)
    .eq("user_id", user.id)
    .maybeSingle<FocusSessionRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa sesi fokus. Silakan coba lagi.",
    };
  }

  if (!existing) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
    };
  }

  const profileRes = await fetchProfileForFocus(user.id);

  // FR-FOC-10: Idempotent completion (duplicate finish calls must not modify actual_seconds or add rows)
  if (existing.status === "completed") {
    return buildMutationSuccess(
      supabase,
      user.id,
      profileRes.profile,
      existing,
      existing.phase === "break"
        ? "Fase pemulihan selesai."
        : "Sesi fokus selesai.",
    );
  }

  if (existing.status === "cancelled" || existing.status === "interrupted") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Sesi ini sudah dihentikan sebelumnya.",
    };
  }

  if (existing.status === "ready") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Sesi belum dimulai.",
    };
  }

  const now = new Date();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const startedMs = existing.started_at
    ? Date.parse(existing.started_at)
    : nowMs;
  const wallElapsed = Math.max(0, Math.floor((nowMs - startedMs) / 1000));

  let nextPausedSeconds = existing.paused_seconds;
  let currentActiveElapsed = 0;

  if (existing.status === "running") {
    currentActiveElapsed = Math.max(0, wallElapsed - existing.paused_seconds);
  } else {
    // status === "paused"
    currentActiveElapsed = Math.max(0, existing.actual_seconds);
    nextPausedSeconds = Math.max(
      existing.paused_seconds,
      wallElapsed - currentActiveElapsed,
    );
  }

  // Guard against premature completion (allow 2s tolerance for client/server sub-second timing)
  if (currentActiveElapsed + 2 < existing.planned_seconds) {
    return {
      ok: false,
      code: "INVALID_STATE",
      message:
        "Durasi sesi belum selesai. Gunakan Hentikan Sesi untuk mengakhiri lebih awal.",
    };
  }

  const finalActualSeconds = existing.planned_seconds;

  const { data: updatedRow, error: updateError } = await supabase
    .from("focus_sessions")
    .update({
      status: "completed",
      ended_at: nowIso,
      actual_seconds: finalActualSeconds,
      paused_seconds: nextPausedSeconds,
    })
    .eq("id", existing.id)
    .eq("user_id", user.id)
    .in("status", ["running", "paused"])
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .maybeSingle<FocusSessionRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menyelesaikan sesi. Silakan coba lagi.",
    };
  }

  if (!updatedRow) {
    // Handle concurrent finish race condition idempotently
    const { data: refetched } = await supabase
      .from("focus_sessions")
      .select(FOCUS_SESSION_SELECT_COLUMNS)
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .maybeSingle<FocusSessionRow>();

    if (refetched && refetched.status === "completed") {
      return buildMutationSuccess(
        supabase,
        user.id,
        profileRes.profile,
        refetched,
        refetched.phase === "break"
          ? "Fase pemulihan selesai."
          : "Sesi fokus selesai.",
      );
    }

    return {
      ok: false,
      code: "CONFLICT",
      message: "Status sesi baru saja berubah. Muat ulang halaman.",
    };
  }

  // FR-FOC-09: NEVER automatically complete or mutate task status here.
  await markInsightReportsStale(user.id);
  revalidatePath("/focus");
  revalidatePath("/dashboard");
  revalidatePath("/insights");

  return buildMutationSuccess(
    supabase,
    user.id,
    profileRes.profile,
    updatedRow,
    updatedRow.phase === "break"
      ? "Fase pemulihan selesai."
      : "Sesi fokus selesai. Status tugas tetap berada di kendalimu.",
  );
}

// R1 (audit S9+S10, keputusan 2026-12-07): the final status of a stopped
// session is decided HERE on the server by which exported action the caller
// used, never by a client-supplied outcome. `cancelled` = confirmed stop from
// the regular timer controls; `interrupted` = a session that was left behind
// (tab closed/reloaded) and later ended from the recovery banner.
async function stopSessionWithStatus(
  input: StopFocusSessionInput,
  finalStatus: "cancelled" | "interrupted",
): Promise<FocusActionResult<FocusMutationPayload>> {
  const parsed = stopFocusSessionSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.session_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Konfirmasi penghentian sesi diperlukan.",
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

  const { data: existing, error: fetchError } = await supabase
    .from("focus_sessions")
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .eq("id", parsed.data.session_id)
    .eq("user_id", user.id)
    .maybeSingle<FocusSessionRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa sesi fokus. Silakan coba lagi.",
    };
  }

  if (!existing) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_SESSION_NOT_FOUND_MESSAGE,
    };
  }

  const profileRes = await fetchProfileForFocus(user.id);

  if (existing.status === "cancelled" || existing.status === "interrupted") {
    return buildMutationSuccess(
      supabase,
      user.id,
      profileRes.profile,
      existing,
      "Sesi sudah dihentikan.",
    );
  }

  if (existing.status === "completed") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Sesi yang sudah selesai tidak dapat dihentikan.",
    };
  }

  if (existing.status === "ready") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Sesi belum dimulai.",
    };
  }

  const now = new Date();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const startedMs = existing.started_at
    ? Date.parse(existing.started_at)
    : nowMs;
  const wallElapsed = Math.max(0, Math.floor((nowMs - startedMs) / 1000));

  let partialActualSeconds = 0;
  let finalPausedSeconds = existing.paused_seconds;

  if (existing.status === "running") {
    partialActualSeconds = Math.min(
      existing.planned_seconds,
      Math.max(0, wallElapsed - existing.paused_seconds),
    );
  } else {
    partialActualSeconds = Math.min(
      existing.planned_seconds,
      Math.max(0, existing.actual_seconds),
    );
    finalPausedSeconds = Math.max(
      existing.paused_seconds,
      wallElapsed - partialActualSeconds,
    );
  }

  const { data: updatedRow, error: updateError } = await supabase
    .from("focus_sessions")
    .update({
      status: finalStatus,
      ended_at: nowIso,
      actual_seconds: partialActualSeconds,
      paused_seconds: finalPausedSeconds,
    })
    .eq("id", existing.id)
    .eq("user_id", user.id)
    .in("status", ["running", "paused"])
    .select(FOCUS_SESSION_SELECT_COLUMNS)
    .maybeSingle<FocusSessionRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menghentikan sesi. Silakan coba lagi.",
    };
  }

  if (!updatedRow) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Status sesi baru saja berubah. Muat ulang halaman.",
    };
  }

  // FR-FOC-09: NEVER change task status; CON-12: cancelling break never alters prior focus row.
  await markInsightReportsStale(user.id);
  revalidatePath("/focus");
  revalidatePath("/dashboard");
  revalidatePath("/insights");

  return buildMutationSuccess(
    supabase,
    user.id,
    profileRes.profile,
    updatedRow,
    finalStatus === "interrupted"
      ? "Sesi sebelumnya dihentikan dan dicatat sebagai terputus."
      : "Sesi dihentikan. Durasi parsial berhasil disimpan.",
  );
}

export async function stopFocusSessionAction(
  input: StopFocusSessionInput,
): Promise<FocusActionResult<FocusMutationPayload>> {
  return stopSessionWithStatus(input, "cancelled");
}

export async function interruptFocusSessionAction(
  input: StopFocusSessionInput,
): Promise<FocusActionResult<FocusMutationPayload>> {
  return stopSessionWithStatus(input, "interrupted");
}
