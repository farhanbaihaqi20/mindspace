"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AVAILABILITY_SELECT_COLUMNS } from "@/lib/availability/constants";
import { CHECKIN_SELECT_COLUMNS } from "@/lib/checkin/constants";
import {
  isValidCalendarDate,
  runRecommendationEngine,
} from "@/lib/engine/engine";
import type {
  GeneratedPlanSummary,
  PlanInputSnapshot,
} from "@/lib/engine/types";
import { createClient } from "@/lib/supabase/server";
import type {
  AvailabilityBlockRow,
  DailyCheckinRow,
  ProfileRow,
  ScheduleItemRow,
  SchedulePlanRow,
  TaskRow,
} from "@/types/database";

const PLAN_DATE_SCHEMA = z
  .string()
  .trim()
  .refine(isValidCalendarDate, {
    message: "Format tanggal rencana harus YYYY-MM-DD yang valid.",
  });

const SCHEDULE_PLAN_SELECT_COLUMNS =
  "id, user_id, plan_date, version, status, input_snapshot, generated_at, accepted_at, created_at, updated_at";

const SCHEDULE_ITEM_SELECT_COLUMNS =
  "id, plan_id, task_id, starts_at, ends_at, item_type, status, reason, created_at, updated_at";

export type EngineErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INSUFFICIENT_INPUT"
  | "ENGINE_FAILED"
  | "INTERNAL_ERROR";

export type EngineActionResult<T> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: EngineErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export async function generatePlanAction(
  planDate: string,
): Promise<EngineActionResult<GeneratedPlanSummary>> {
  const parsedDate = PLAN_DATE_SCHEMA.safeParse(planDate);
  if (!parsedDate.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Tanggal rencana tidak valid.",
      fieldErrors: {
        plan_date:
          parsedDate.error.issues[0]?.message ??
          "Tanggal rencana tidak valid.",
      },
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

  const targetDate = parsedDate.data;

  // Step 1: Collect user-owned domain inputs from Supabase
  const [
    profileResult,
    tasksResult,
    availabilityResult,
    checkinResult,
    acceptedPlanResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("timezone, focus_preference, active_hours")
      .eq("id", user.id)
      .maybeSingle<
        Pick<ProfileRow, "timezone" | "focus_preference" | "active_hours">
      >(),
    supabase
      .from("tasks")
      .select(
        "id, title, deadline_at, estimated_minutes, difficulty, priority, category, status, archived_at, created_at",
      )
      .eq("user_id", user.id)
      .is("archived_at", null)
      .in("status", ["todo", "in_progress"])
      .returns<
        Array<
          Pick<
            TaskRow,
            | "id"
            | "title"
            | "deadline_at"
            | "estimated_minutes"
            | "difficulty"
            | "priority"
            | "category"
            | "status"
            | "archived_at"
            | "created_at"
          >
        >
      >(),
    supabase
      .from("availability_blocks")
      .select(AVAILABILITY_SELECT_COLUMNS)
      .eq("user_id", user.id)
      .order("starts_at", { ascending: true })
      .returns<AvailabilityBlockRow[]>(),
    supabase
      .from("daily_checkins")
      .select(CHECKIN_SELECT_COLUMNS)
      .eq("user_id", user.id)
      .order("local_date", { ascending: false })
      .limit(1)
      .returns<DailyCheckinRow[]>(),
    supabase
      .from("schedule_plans")
      .select("id, plan_date, version, accepted_at")
      .eq("user_id", user.id)
      .eq("status", "accepted")
      .order("accepted_at", { ascending: false })
      .limit(1)
      .returns<
        Array<
          Pick<SchedulePlanRow, "id" | "plan_date" | "version" | "accepted_at">
        >
      >(),
  ]);

  if (
    profileResult.error ||
    tasksResult.error ||
    availabilityResult.error ||
    checkinResult.error ||
    acceptedPlanResult.error
  ) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal mengumpulkan data perencanaan. Silakan coba lagi.",
    };
  }

  const referenceNowIso = new Date().toISOString();

  // Step 2: Run deterministic rule-based engine
  const engineResult = runRecommendationEngine({
    planDate: targetDate,
    referenceNowIso,
    profile: profileResult.data ?? null,
    checkin: checkinResult.data?.[0] ?? null,
    tasks: tasksResult.data ?? [],
    availabilityBlocks: availabilityResult.data ?? [],
    acceptedPlan: acceptedPlanResult.data?.[0] ?? null,
  });

  if (!engineResult.ok) {
    return {
      ok: false,
      code: engineResult.code,
      message: engineResult.message,
      fieldErrors: engineResult.fieldErrors,
    };
  }

  // Step 3: Persist new versioned schedule_plan + schedule_items (retry once on version race)
  let insertedPlan: SchedulePlanRow | null = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { data: latestVersionRows, error: versionError } = await supabase
      .from("schedule_plans")
      .select("version")
      .eq("user_id", user.id)
      .eq("plan_date", targetDate)
      .order("version", { ascending: false })
      .limit(1)
      .returns<Array<{ version: number }>>();

    if (versionError) {
      return {
        ok: false,
        code: "INTERNAL_ERROR",
        message: "Gagal menentukan versi rencana. Silakan coba lagi.",
      };
    }

    const nextVersion = (latestVersionRows?.[0]?.version ?? 0) + 1;

    const { data: createdPlan, error: planInsertError } = await supabase
      .from("schedule_plans")
      .insert({
        user_id: user.id,
        plan_date: targetDate,
        version: nextVersion,
        status: engineResult.planStatus,
        input_snapshot: engineResult.snapshot,
        generated_at: referenceNowIso,
        accepted_at: null,
      })
      .select(SCHEDULE_PLAN_SELECT_COLUMNS)
      .single<SchedulePlanRow>();

    if (!planInsertError && createdPlan) {
      insertedPlan = createdPlan;
      break;
    }

    if (planInsertError?.code !== "23505" || attempt === 1) {
      return {
        ok: false,
        code: planInsertError?.code === "23505" ? "CONFLICT" : "INTERNAL_ERROR",
        message:
          planInsertError?.code === "23505"
            ? "Terjadi pembaruan versi bersamaan. Silakan coba buat rencana lagi."
            : "Gagal menyimpan draft rencana. Silakan coba lagi.",
      };
    }
  }

  if (!insertedPlan) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menyimpan draft rencana. Silakan coba lagi.",
    };
  }

  let insertedItems: ScheduleItemRow[] = [];
  if (engineResult.items.length > 0) {
    const itemPayloads = engineResult.items.map((item) => ({
      plan_id: insertedPlan.id,
      task_id: item.task_id,
      starts_at: item.starts_at,
      ends_at: item.ends_at,
      item_type: item.item_type,
      status: item.status,
      reason: item.reason,
    }));

    const { data: createdItems, error: itemsInsertError } = await supabase
      .from("schedule_items")
      .insert(itemPayloads)
      .select(SCHEDULE_ITEM_SELECT_COLUMNS)
      .order("starts_at", { ascending: true })
      .returns<ScheduleItemRow[]>();

    if (itemsInsertError || !createdItems) {
      await supabase
        .from("schedule_plans")
        .update({ status: "failed" })
        .eq("id", insertedPlan.id)
        .eq("user_id", user.id);

      return {
        ok: false,
        code: "ENGINE_FAILED",
        message: "Gagal menyimpan item jadwal rekomendasi. Silakan coba lagi.",
      };
    }

    insertedItems = createdItems;
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  if (engineResult.planStatus === "failed") {
    return {
      ok: false,
      code: "ENGINE_FAILED",
      message:
        "Tidak ada item jadwal valid yang dapat ditempatkan pada slot waktu tersedia.",
    };
  }

  return {
    ok: true,
    data: {
      plan: insertedPlan,
      items: insertedItems,
      feasibility: engineResult.snapshot.feasibility,
      checkinFallbackLabel: engineResult.capacity.checkinFallbackLabel,
      checkinStatus: engineResult.capacity.checkinStatus,
      checkinDateUsed: engineResult.capacity.checkinDateUsed,
    },
    message: "Draft rencana berhasil disusun.",
  };
}

export async function getLatestDraftPlanAction(
  planDate: string,
): Promise<EngineActionResult<GeneratedPlanSummary | null>> {
  const parsedDate = PLAN_DATE_SCHEMA.safeParse(planDate);
  if (!parsedDate.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Tanggal rencana tidak valid.",
      fieldErrors: {
        plan_date:
          parsedDate.error.issues[0]?.message ??
          "Tanggal rencana tidak valid.",
      },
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

  const { data: draftPlan, error: planError } = await supabase
    .from("schedule_plans")
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .eq("plan_date", parsedDate.data)
    .eq("status", "draft")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle<SchedulePlanRow>();

  if (planError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat draft rencana. Silakan coba lagi.",
    };
  }

  if (!draftPlan) {
    return {
      ok: true,
      data: null,
    };
  }

  const { data: items, error: itemsError } = await supabase
    .from("schedule_items")
    .select(SCHEDULE_ITEM_SELECT_COLUMNS)
    .eq("plan_id", draftPlan.id)
    .order("starts_at", { ascending: true })
    .returns<ScheduleItemRow[]>();

  if (itemsError || !items) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat item jadwal draft. Silakan coba lagi.",
    };
  }

  const snapshot = draftPlan.input_snapshot as Partial<PlanInputSnapshot>;

  return {
    ok: true,
    data: {
      plan: draftPlan,
      items,
      feasibility: snapshot.feasibility ?? {
        status: "feasible",
        total_task_minutes: 0,
        total_usable_minutes: 0,
        placed_focus_minutes: 0,
        placed_break_minutes: 0,
        deficit_minutes: 0,
        outside_active_hours_minutes: 0,
        has_overlap_conflict: false,
        unplaced_tasks: [],
        conflicts: [],
        adjustments: [],
      },
      checkinFallbackLabel:
        snapshot.checkin?.fallback_label ??
        "Rekomendasi tidak memakai check-in hari ini; menggunakan preferensi ritme dasar.",
      checkinStatus: snapshot.checkin?.status ?? "none",
      checkinDateUsed: snapshot.checkin?.local_date ?? null,
    },
  };
}
