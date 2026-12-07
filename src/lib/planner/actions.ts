"use server";

import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";
import { AVAILABILITY_SELECT_COLUMNS } from "@/lib/availability/constants";
import {
  ENGINE_CAPACITY_CONFIG,
  resolveEngineActiveHours,
  resolveEngineTimezone,
} from "@/lib/engine/constants";
import {
  checkScheduleFeasibility,
  intersectAvailabilityWithActiveHours,
} from "@/lib/engine/engine";
import type {
  EngineTaskInput,
  PlanInputSnapshot,
  UnplacedTaskSummary,
} from "@/lib/engine/types";
import {
  formatPlanTimeOnly,
  getDurationMinutes,
  SCHEDULE_ITEM_SELECT_COLUMNS,
  SCHEDULE_PLAN_SELECT_COLUMNS,
} from "@/lib/planner/constants";
import { loadPlannerDayData, type PlannerDayData } from "@/lib/planner/queries";
import {
  editDraftPlanSchema,
  planActionSchema,
  planDateSchema,
  type EditDraftPlanInput,
  type PlanActionInput,
} from "@/lib/planner/schemas";
import { createClient } from "@/lib/supabase/server";
import type {
  AvailabilityBlockRow,
  ProfileRow,
  ScheduleItemRow,
  SchedulePlanRow,
  TaskRow,
} from "@/types/database";

const GENERIC_NOT_FOUND_MESSAGE =
  "Rencana jadwal tidak ditemukan atau kamu tidak memiliki akses.";

export type PlannerErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_STATE"
  | "INTERNAL_ERROR";

export type PlannerActionResult<T = PlannerDayData> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: PlannerErrorCode;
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

async function fetchProfileForPlanner(
  userId: string,
): Promise<{
  profile: Pick<
    ProfileRow,
    "timezone" | "focus_preference" | "active_hours"
  > | null;
  error: boolean;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("timezone, focus_preference, active_hours")
    .eq("id", userId)
    .maybeSingle<
      Pick<ProfileRow, "timezone" | "focus_preference" | "active_hours">
    >();

  if (error) {
    return { profile: null, error: true };
  }
  return { profile: data ?? null, error: false };
}

export async function getPlannerDataAction(
  planDate: string,
): Promise<PlannerActionResult<PlannerDayData>> {
  const parsedDate = planDateSchema.safeParse(planDate);
  if (!parsedDate.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Tanggal rencana tidak valid.",
      fieldErrors: {
        plan_date:
          parsedDate.error.issues[0]?.message ?? "Tanggal rencana tidak valid.",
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

  const profileRes = await fetchProfileForPlanner(user.id);
  if (profileRes.error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat profil pengguna. Silakan coba lagi.",
    };
  }

  const loaded = await loadPlannerDayData({
    supabase,
    userId: user.id,
    planDate: parsedDate.data,
    profile: profileRes.profile,
  });

  if (loaded.error || !loaded.data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat data rencana jadwal. Silakan coba lagi.",
    };
  }

  return {
    ok: true,
    data: loaded.data,
  };
}

export async function acceptPlanAction(
  input: PlanActionInput,
): Promise<PlannerActionResult<PlannerDayData>> {
  const parsed = planActionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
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

  const { data: targetPlan, error: fetchError } = await supabase
    .from("schedule_plans")
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .eq("id", parsed.data.plan_id)
    .eq("user_id", user.id)
    .maybeSingle<SchedulePlanRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa rencana jadwal. Silakan coba lagi.",
    };
  }

  if (!targetPlan) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  if (targetPlan.status !== "draft") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message:
        targetPlan.status === "accepted"
          ? "Rencana ini sudah diterima sebagai jadwal aktif."
          : "Hanya draft yang dapat diterima sebagai jadwal aktif.",
    };
  }

  const { data: existingAcceptedRows, error: acceptedFetchError } =
    await supabase
      .from("schedule_plans")
      .select("id, accepted_at")
      .eq("user_id", user.id)
      .eq("plan_date", targetPlan.plan_date)
      .eq("status", "accepted")
      .returns<Array<{ id: string; accepted_at: string | null }>>();

  if (acceptedFetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa rencana aktif sebelumnya. Silakan coba lagi.",
    };
  }

  const priorAccepted = existingAcceptedRows ?? [];
  if (priorAccepted.length > 0) {
    const { error: supersedeError } = await supabase
      .from("schedule_plans")
      .update({ status: "superseded" })
      .in(
        "id",
        priorAccepted.map((row) => row.id),
      )
      .eq("user_id", user.id)
      .eq("status", "accepted");

    if (supersedeError) {
      return {
        ok: false,
        code: "CONFLICT",
        message:
          "Gagal menggantikan rencana aktif sebelumnya. Muat ulang lalu coba lagi.",
      };
    }
  }

  const acceptedAtIso = new Date().toISOString();
  const { data: acceptedPlan, error: acceptError } = await supabase
    .from("schedule_plans")
    .update({
      status: "accepted",
      accepted_at: acceptedAtIso,
    })
    .eq("id", targetPlan.id)
    .eq("user_id", user.id)
    .eq("status", "draft")
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .maybeSingle<SchedulePlanRow>();

  if (acceptError || !acceptedPlan) {
    // Roll back superseded status on prior accepted plan if draft acceptance conflicted
    for (const prev of priorAccepted) {
      await supabase
        .from("schedule_plans")
        .update({ status: "accepted", accepted_at: prev.accepted_at })
        .eq("id", prev.id)
        .eq("user_id", user.id)
        .eq("status", "superseded");
    }

    return {
      ok: false,
      code: acceptError ? "INTERNAL_ERROR" : "CONFLICT",
      message: acceptError
        ? "Gagal menerima rencana jadwal. Silakan coba lagi."
        : "Status draft baru saja berubah. Muat ulang lalu coba lagi.",
    };
  }

  // Supersede any older lingering drafts for the same date
  await supabase
    .from("schedule_plans")
    .update({ status: "superseded" })
    .eq("user_id", user.id)
    .eq("plan_date", targetPlan.plan_date)
    .eq("status", "draft")
    .lt("version", targetPlan.version);

  const profileRes = await fetchProfileForPlanner(user.id);
  const loaded = await loadPlannerDayData({
    supabase,
    userId: user.id,
    planDate: targetPlan.plan_date,
    profile: profileRes.profile,
  });

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  if (loaded.error || !loaded.data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Rencana diterima, tetapi gagal memuat ulang tampilan terbaru.",
    };
  }

  return {
    ok: true,
    data: loaded.data,
    message: `Rencana v${acceptedPlan.version} diterima sebagai jadwal aktif.`,
  };
}

export async function rejectPlanAction(
  input: PlanActionInput,
): Promise<PlannerActionResult<PlannerDayData>> {
  const parsed = planActionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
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

  const { data: targetPlan, error: fetchError } = await supabase
    .from("schedule_plans")
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .eq("id", parsed.data.plan_id)
    .eq("user_id", user.id)
    .maybeSingle<SchedulePlanRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa draft rencana. Silakan coba lagi.",
    };
  }

  if (!targetPlan) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  if (targetPlan.status !== "draft") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Hanya draft yang dapat ditolak.",
    };
  }

  const { data: rejectedPlan, error: rejectError } = await supabase
    .from("schedule_plans")
    .update({ status: "rejected" })
    .eq("id", targetPlan.id)
    .eq("user_id", user.id)
    .eq("status", "draft")
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .maybeSingle<SchedulePlanRow>();

  if (rejectError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Draft gagal ditolak. Silakan coba lagi.",
    };
  }

  if (!rejectedPlan) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Status draft baru saja berubah. Muat ulang lalu coba lagi.",
    };
  }

  // Supersede any older unaccepted drafts for the same date so they don't resurface
  await supabase
    .from("schedule_plans")
    .update({ status: "superseded" })
    .eq("user_id", user.id)
    .eq("plan_date", targetPlan.plan_date)
    .eq("status", "draft")
    .lt("version", targetPlan.version);

  const profileRes = await fetchProfileForPlanner(user.id);
  const loaded = await loadPlannerDayData({
    supabase,
    userId: user.id,
    planDate: targetPlan.plan_date,
    profile: profileRes.profile,
  });

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  if (loaded.error || !loaded.data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Draft ditolak, tetapi gagal memuat ulang tampilan terbaru.",
    };
  }

  return {
    ok: true,
    data: loaded.data,
    message: `Draft v${rejectedPlan.version} ditolak. Rencana aktif sebelumnya tetap aman.`,
  };
}

export async function editDraftPlanAction(
  input: EditDraftPlanInput,
): Promise<PlannerActionResult<PlannerDayData>> {
  const parsed = editDraftPlanSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.plan_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali perubahan item jadwal.",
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

  const { data: sourcePlan, error: planError } = await supabase
    .from("schedule_plans")
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .eq("id", parsed.data.plan_id)
    .eq("user_id", user.id)
    .maybeSingle<SchedulePlanRow>();

  if (planError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa draft sumber. Silakan coba lagi.",
    };
  }

  if (!sourcePlan) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  if (sourcePlan.status !== "draft") {
    return {
      ok: false,
      code: "INVALID_STATE",
      message: "Hanya draft aktif yang dapat diedit.",
    };
  }

  const [itemsResult, profileRes, availabilityResult, tasksResult] =
    await Promise.all([
      supabase
        .from("schedule_items")
        .select(SCHEDULE_ITEM_SELECT_COLUMNS)
        .eq("plan_id", sourcePlan.id)
        .order("starts_at", { ascending: true })
        .returns<ScheduleItemRow[]>(),
      fetchProfileForPlanner(user.id),
      supabase
        .from("availability_blocks")
        .select(AVAILABILITY_SELECT_COLUMNS)
        .eq("user_id", user.id)
        .order("starts_at", { ascending: true })
        .returns<AvailabilityBlockRow[]>(),
      supabase
        .from("tasks")
        .select(
          "id, title, deadline_at, estimated_minutes, difficulty, priority, category, status, archived_at, created_at",
        )
        .eq("user_id", user.id)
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
    ]);

  if (
    itemsResult.error ||
    !itemsResult.data ||
    profileRes.error ||
    availabilityResult.error ||
    tasksResult.error
  ) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat konteks validasi edit draft. Silakan coba lagi.",
    };
  }

  const sourceItems = itemsResult.data;
  const targetItem = sourceItems.find(
    (item) => item.id === parsed.data.item_id,
  );

  if (!targetItem) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Item jadwal tidak ditemukan di draft ini.",
    };
  }

  if (targetItem.item_type !== "focus") {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Hanya item sesi fokus yang dapat diubah pada draft.",
    };
  }

  const tzResolved = resolveEngineTimezone(profileRes.profile?.timezone);
  const activeHoursResolved = resolveEngineActiveHours(
    profileRes.profile?.active_hours,
  );

  const {
    usableSnapshots,
    outsideActiveHoursMinutes,
    availabilityOverlapConflicts,
  } = intersectAvailabilityWithActiveHours({
    availabilityBlocks: availabilityResult.data ?? [],
    planDate: sourcePlan.plan_date,
    timezone: tzResolved.timezone,
    activeHours: activeHoursResolved.activeHours,
  });

  const sourceSnapshot = (
    sourcePlan.input_snapshot &&
    typeof sourcePlan.input_snapshot === "object" &&
    !Array.isArray(sourcePlan.input_snapshot)
      ? sourcePlan.input_snapshot
      : {}
  ) as Partial<PlanInputSnapshot>;

  // Reconstruct task list for duration integrity verification
  const dbTaskById = new Map((tasksResult.data ?? []).map((t) => [t.id, t]));
  const snapshotTaskIds = new Set(
    (sourceSnapshot.tasks ?? []).map((t) => t.id),
  );
  const tasksForCheck: EngineTaskInput[] = (sourceSnapshot.tasks ?? []).map(
    (snap) => {
      const dbTask = dbTaskById.get(snap.id);
      return {
        id: snap.id,
        title: dbTask?.title ?? snap.title,
        deadline_at: dbTask?.deadline_at ?? snap.deadline_at,
        estimated_minutes: snap.estimated_minutes,
        difficulty: dbTask?.difficulty ?? snap.difficulty,
        priority: dbTask?.priority ?? snap.priority,
        category: dbTask?.category ?? snap.category,
        status: dbTask?.status ?? snap.status,
        archived_at: dbTask?.archived_at ?? null,
        created_at: dbTask?.created_at ?? snap.created_at,
      };
    },
  );
  for (const item of sourceItems) {
    if (item.task_id && !snapshotTaskIds.has(item.task_id)) {
      const dbTask = dbTaskById.get(item.task_id);
      if (dbTask) {
        tasksForCheck.push(dbTask);
      }
    }
  }

  const nextUnplacedTasks: UnplacedTaskSummary[] = [
    ...(sourceSnapshot.feasibility?.unplaced_tasks ?? []),
  ];

  let candidateItems: Array<{
    task_id: string | null;
    starts_at: string;
    ends_at: string;
    item_type: ScheduleItemRow["item_type"];
    status: "pending";
    reason: string;
  }> = [];

  const targetDurationMinutes = getDurationMinutes(
    targetItem.starts_at,
    targetItem.ends_at,
  );

  if (parsed.data.operation === "move_item") {
    const newStartDate = fromZonedTime(
      `${sourcePlan.plan_date}T${parsed.data.new_start_time}:00`,
      tzResolved.timezone,
    );
    const newStartIso = newStartDate.toISOString();
    const newEndIso = new Date(
      newStartDate.getTime() + targetDurationMinutes * 60_000,
    ).toISOString();

    const startLabel = formatPlanTimeOnly(newStartIso, tzResolved.timezone);
    const endLabel = formatPlanTimeOnly(newEndIso, tzResolved.timezone);

    candidateItems = sourceItems.map((item) => {
      if (item.id !== targetItem.id) {
        return {
          task_id: item.task_id,
          starts_at: item.starts_at,
          ends_at: item.ends_at,
          item_type: item.item_type,
          status: "pending",
          reason: item.reason,
        };
      }
      return {
        task_id: item.task_id,
        starts_at: newStartIso,
        ends_at: newEndIso,
        item_type: item.item_type,
        status: "pending",
        reason: `Jadwal sesi fokus ini diubah manual oleh pengguna ke ${startLabel}–${endLabel} (${targetDurationMinutes} menit).`,
      };
    });
  } else {
    // remove_item: remove target focus item and clean redundant leading/consecutive breaks
    const remainingRaw = sourceItems.filter((item) => item.id !== targetItem.id);
    const remainingFocusCount = remainingRaw.filter(
      (item) => item.item_type === "focus",
    ).length;

    if (remainingFocusCount === 0) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message:
          "Minimal harus ada satu item fokus di dalam draft. Gunakan Tolak Draft bila tidak ingin memakai rencana ini.",
      };
    }

    const cleaned: ScheduleItemRow[] = [];
    for (const item of remainingRaw) {
      if (item.item_type === "break") {
        const prev = cleaned[cleaned.length - 1];
        if (!prev || prev.item_type === "break") {
          continue;
        }
      }
      cleaned.push(item);
    }

    // Audit fix B4 (2026-12-07): also drop a break left dangling at the very
    // end of the edited list (it only existed as a separator before the
    // removed focus item).
    while (
      cleaned.length > 0 &&
      cleaned[cleaned.length - 1].item_type === "break"
    ) {
      cleaned.pop();
    }

    candidateItems = cleaned.map((item) => ({
      task_id: item.task_id,
      starts_at: item.starts_at,
      ends_at: item.ends_at,
      item_type: item.item_type,
      status: "pending",
      reason: item.reason,
    }));

    if (targetItem.task_id) {
      const taskMeta = tasksForCheck.find((t) => t.id === targetItem.task_id);
      const existingIdx = nextUnplacedTasks.findIndex(
        (u) => u.task_id === targetItem.task_id,
      );
      if (existingIdx >= 0) {
        const existing = nextUnplacedTasks[existingIdx];
        nextUnplacedTasks[existingIdx] = {
          ...existing,
          placed_minutes: Math.max(
            0,
            existing.placed_minutes - targetDurationMinutes,
          ),
          unplaced_minutes: existing.unplaced_minutes + targetDurationMinutes,
          reason: `Sebagian sesi (${targetDurationMinutes} menit) dihapus secara manual oleh pengguna dari draft ini.`,
        };
      } else if (taskMeta) {
        const remainingPlacedForTask = candidateItems
          .filter((i) => i.item_type === "focus" && i.task_id === taskMeta.id)
          .reduce(
            (sum, i) => sum + getDurationMinutes(i.starts_at, i.ends_at),
            0,
          );
        nextUnplacedTasks.push({
          task_id: taskMeta.id,
          title: taskMeta.title,
          estimated_minutes: taskMeta.estimated_minutes,
          placed_minutes: remainingPlacedForTask,
          unplaced_minutes: Math.max(
            0,
            taskMeta.estimated_minutes - remainingPlacedForTask,
          ),
          deadline_at: taskMeta.deadline_at,
          reason: `Sesi fokus (${targetDurationMinutes} menit) dihapus secara manual oleh pengguna dari draft ini.`,
        });
      }
    }
  }

  candidateItems.sort(
    (a, b) =>
      new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );

  const nowIso = new Date().toISOString();

  // Audit fix B2 (2026-12-07): the edit path must use the same break length
  // the engine used for the source draft (10 minutes when the source
  // check-in reported high stress or low energy/focus, otherwise 5),
  // derived from the source snapshot check-in with the engine constants,
  // instead of a hardcoded 5 that made edited drafts report a different
  // deficit than a regeneration with identical inputs.
  const sourceCheckin = sourceSnapshot.checkin;
  const sourceEnergy = sourceCheckin?.energy ?? null;
  const sourceFocus = sourceCheckin?.focus ?? null;
  const sourceStress = sourceCheckin?.stress ?? null;
  const sourceHasWellbeingMetrics =
    sourceEnergy !== null || sourceFocus !== null || sourceStress !== null;
  const sourceLowEnergyOrFocus =
    sourceHasWellbeingMetrics &&
    ((sourceEnergy !== null &&
      sourceEnergy <=
        ENGINE_CAPACITY_CONFIG.wellbeingThresholds.lowEnergyMax) ||
      (sourceFocus !== null &&
        sourceFocus <=
          ENGINE_CAPACITY_CONFIG.wellbeingThresholds.lowFocusMax));
  const sourceHighStress =
    sourceHasWellbeingMetrics &&
    sourceStress !== null &&
    sourceStress >= ENGINE_CAPACITY_CONFIG.wellbeingThresholds.highStressMin;
  const editBreakMinutes =
    sourceHighStress || sourceLowEnergyOrFocus
      ? ENGINE_CAPACITY_CONFIG.breakMinutes.recovery
      : ENGINE_CAPACITY_CONFIG.breakMinutes.standard;

  const feasibility = checkScheduleFeasibility({
    items: candidateItems,
    tasks: tasksForCheck,
    usableWindows: usableSnapshots,
    outsideActiveHoursMinutes,
    availabilityOverlapConflicts,
    unplacedTasks: nextUnplacedTasks,
    breakMinutesPerTransition: editBreakMinutes,
    timezone: tzResolved.timezone,
    referenceNowIso: sourceSnapshot.reference_now ?? nowIso,
  });

  if (feasibility.has_overlap_conflict) {
    const overlapConflict = feasibility.conflicts.find(
      (c) => c.code === "OVERLAP",
    );
    return {
      ok: false,
      code: "CONFLICT",
      message:
        overlapConflict?.reason ??
        "Perubahan jam menyebabkan benturan dengan item jadwal lain.",
      fieldErrors: {
        new_start_time:
          overlapConflict?.reason ??
          "Jam baru bertabrakan dengan item jadwal lain.",
      },
    };
  }

  const outsideConflict = feasibility.conflicts.find(
    (c) => c.code === "OUTSIDE_AVAILABILITY",
  );
  if (outsideConflict) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        outsideConflict.reason ??
        "Jam baru berada di luar blok Waktu Tersedia atau jam aktif profil.",
      fieldErrors: {
        new_start_time:
          outsideConflict.reason ??
          "Slot berada di luar waktu tersedia atau jam aktif.",
      },
    };
  }

  const integrityConflict = feasibility.conflicts.find(
    (c) => c.code === "DURATION_INTEGRITY",
  );
  if (integrityConflict) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: integrityConflict.reason,
    };
  }

  // Persist new draft version and supersede the source draft
  const { data: latestVersionRows, error: versionError } = await supabase
    .from("schedule_plans")
    .select("version")
    .eq("user_id", user.id)
    .eq("plan_date", sourcePlan.plan_date)
    .order("version", { ascending: false })
    .limit(1)
    .returns<Array<{ version: number }>>();

  if (versionError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menentukan versi draft baru. Silakan coba lagi.",
    };
  }

  const nextVersion = (latestVersionRows?.[0]?.version ?? sourcePlan.version) + 1;

  // Audit fix A2 (2026-12-07): the edited version INHERITS the stale flag
  // from the source snapshot. Editing an item does not refresh the task list
  // or check-in the draft was built from, so dropping the flag here let a
  // quietly outdated draft present itself as fresh.
  const { ...cleanSnapshotBase } = sourceSnapshot;

  const nextSnapshot: PlanInputSnapshot & { edited_from_version: number } = {
    engine_version: cleanSnapshotBase.engine_version ?? "1.0.0",
    plan_date: sourcePlan.plan_date,
    reference_now: cleanSnapshotBase.reference_now ?? nowIso,
    score_reference_at: cleanSnapshotBase.score_reference_at,
    ...(cleanSnapshotBase.stale === true
      ? {
          stale: true as const,
          stale_at: cleanSnapshotBase.stale_at,
          stale_reason: cleanSnapshotBase.stale_reason,
        }
      : {}),
    profile: cleanSnapshotBase.profile ?? {
      timezone: tzResolved.timezone,
      timezone_fallback_used: false,
      focus_preference: profileRes.profile?.focus_preference ?? 45,
      focus_preference_fallback_used: !profileRes.profile?.focus_preference,
      active_hours: activeHoursResolved.activeHours,
      active_hours_fallback_used: activeHoursResolved.fallbackUsed,
    },
    checkin: cleanSnapshotBase.checkin ?? {
      status: "none",
      checkin_id: null,
      local_date: null,
      mood: null,
      energy: null,
      stress: null,
      focus: null,
      sleep_minutes_ignored: true,
      fallback_label:
        "Rekomendasi tidak memakai check-in hari ini; menggunakan preferensi ritme dasar.",
    },
    tasks: cleanSnapshotBase.tasks ?? [],
    availability_blocks: cleanSnapshotBase.availability_blocks ?? [],
    usable_windows: usableSnapshots,
    accepted_plan_context: cleanSnapshotBase.accepted_plan_context ?? null,
    feasibility,
    edited_from_version: sourcePlan.version,
  };

  const { data: createdDraft, error: insertPlanError } = await supabase
    .from("schedule_plans")
    .insert({
      user_id: user.id,
      plan_date: sourcePlan.plan_date,
      version: nextVersion,
      status: "draft",
      input_snapshot: nextSnapshot,
      generated_at: nowIso,
      accepted_at: null,
    })
    .select(SCHEDULE_PLAN_SELECT_COLUMNS)
    .single<SchedulePlanRow>();

  if (insertPlanError || !createdDraft) {
    return {
      ok: false,
      code: insertPlanError?.code === "23505" ? "CONFLICT" : "INTERNAL_ERROR",
      message:
        insertPlanError?.code === "23505"
          ? "Terjadi pembaruan versi bersamaan. Muat ulang lalu coba lagi."
          : "Gagal menyimpan versi draft baru. Silakan coba lagi.",
    };
  }

  const { error: insertItemsError } = await supabase
    .from("schedule_items")
    .insert(
      candidateItems.map((item) => ({
        plan_id: createdDraft.id,
        task_id: item.task_id,
        starts_at: item.starts_at,
        ends_at: item.ends_at,
        item_type: item.item_type,
        status: item.status,
        reason: item.reason,
      })),
    );

  if (insertItemsError) {
    await supabase
      .from("schedule_plans")
      .update({ status: "failed" })
      .eq("id", createdDraft.id)
      .eq("user_id", user.id);

    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal menyimpan item pada versi draft baru.",
    };
  }

  // Supersede source draft only after new version and items succeed
  await supabase
    .from("schedule_plans")
    .update({ status: "superseded" })
    .eq("id", sourcePlan.id)
    .eq("user_id", user.id)
    .eq("status", "draft");

  const loaded = await loadPlannerDayData({
    supabase,
    userId: user.id,
    planDate: sourcePlan.plan_date,
    profile: profileRes.profile,
  });

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  if (loaded.error || !loaded.data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Draft diperbarui, tetapi gagal memuat ulang tampilan terbaru.",
    };
  }

  return {
    ok: true,
    data: loaded.data,
    message:
      parsed.data.operation === "move_item"
        ? `Perubahan jam disimpan sebagai Draft v${createdDraft.version}.`
        : `Item dihapus dan disimpan sebagai Draft v${createdDraft.version}.`,
  };
}
