import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { AVAILABILITY_SELECT_COLUMNS } from "@/lib/availability/constants";
import {
  resolveEngineActiveHours,
  resolveEngineFocusPreference,
  resolveEngineTimezone,
} from "@/lib/engine/constants";
import { intersectAvailabilityWithActiveHours } from "@/lib/engine/engine";
import type {
  PlanFeasibilityReport,
  PlanInputSnapshot,
  UsableWindowSnapshot,
} from "@/lib/engine/types";
import {
  SCHEDULE_ITEM_SELECT_COLUMNS,
  SCHEDULE_PLAN_SELECT_COLUMNS,
} from "@/lib/planner/constants";
import type {
  ActiveHours,
  AvailabilityBlockRow,
  ProfileRow,
  ScheduleItemRow,
  SchedulePlanRow,
  TaskPriority,
  TaskRow,
} from "@/types/database";

export type PlannerTaskMeta = {
  id: string;
  title: string;
  deadline_at: string;
  estimated_minutes: number;
  priority: TaskPriority;
};

export type PlannerPlanBundle = {
  plan: SchedulePlanRow;
  items: ScheduleItemRow[];
  snapshot: Partial<PlanInputSnapshot>;
  feasibility: PlanFeasibilityReport | null;
  isStale: boolean;
  staleReason: string | null;
  checkinFallbackLabel: string | null;
};

export type PlannerDayData = {
  planDate: string;
  timezone: string;
  focusPreference: number;
  activeHours: ActiveHours;
  usableWindowsForDate: UsableWindowSnapshot[];
  activeTaskCount: number;
  acceptedPlan: PlannerPlanBundle | null;
  draftPlan: PlannerPlanBundle | null;
  taskMetaMap: Record<string, PlannerTaskMeta>;
};

function buildPlanBundle(
  plan: SchedulePlanRow,
  items: ScheduleItemRow[],
): PlannerPlanBundle {
  const snapshot = (
    plan.input_snapshot &&
    typeof plan.input_snapshot === "object" &&
    !Array.isArray(plan.input_snapshot)
      ? plan.input_snapshot
      : {}
  ) as Partial<PlanInputSnapshot>;

  return {
    plan,
    items,
    snapshot,
    feasibility: snapshot.feasibility ?? null,
    isStale: snapshot.stale === true,
    staleReason:
      typeof snapshot.stale_reason === "string" && snapshot.stale_reason.trim()
        ? snapshot.stale_reason.trim()
        : null,
    checkinFallbackLabel:
      typeof snapshot.checkin?.fallback_label === "string" &&
      snapshot.checkin.fallback_label.trim()
        ? snapshot.checkin.fallback_label.trim()
        : null,
  };
}

export async function loadPlannerDayData(params: {
  supabase: SupabaseClient;
  userId: string;
  planDate: string;
  profile: Pick<
    ProfileRow,
    "timezone" | "focus_preference" | "active_hours"
  > | null;
}): Promise<{ data: PlannerDayData | null; error: boolean }> {
  const { supabase, userId, planDate, profile } = params;

  const tzResolved = resolveEngineTimezone(profile?.timezone);
  const focusResolved = resolveEngineFocusPreference(profile?.focus_preference);
  const activeHoursResolved = resolveEngineActiveHours(profile?.active_hours);

  const [
    acceptedPlanResult,
    latestActionablePlanResult,
    availabilityResult,
    tasksResult,
  ] = await Promise.all([
    supabase
      .from("schedule_plans")
      .select(SCHEDULE_PLAN_SELECT_COLUMNS)
      .eq("user_id", userId)
      .eq("plan_date", planDate)
      .eq("status", "accepted")
      .order("version", { ascending: false })
      .limit(1)
      .returns<SchedulePlanRow[]>(),
    supabase
      .from("schedule_plans")
      .select(SCHEDULE_PLAN_SELECT_COLUMNS)
      .eq("user_id", userId)
      .eq("plan_date", planDate)
      .in("status", ["draft", "accepted", "rejected"])
      .order("version", { ascending: false })
      .limit(1)
      .returns<SchedulePlanRow[]>(),
    supabase
      .from("availability_blocks")
      .select(AVAILABILITY_SELECT_COLUMNS)
      .eq("user_id", userId)
      .order("starts_at", { ascending: true })
      .returns<AvailabilityBlockRow[]>(),
    supabase
      .from("tasks")
      .select("id, title, deadline_at, estimated_minutes, priority, status, archived_at")
      .eq("user_id", userId)
      .returns<
        Array<
          Pick<
            TaskRow,
            | "id"
            | "title"
            | "deadline_at"
            | "estimated_minutes"
            | "priority"
            | "status"
            | "archived_at"
          >
        >
      >(),
  ]);

  if (
    acceptedPlanResult.error ||
    latestActionablePlanResult.error ||
    availabilityResult.error ||
    tasksResult.error
  ) {
    return { data: null, error: true };
  }

  const acceptedRow = acceptedPlanResult.data?.[0] ?? null;
  const latestActionable = latestActionablePlanResult.data?.[0] ?? null;
  const draftRow =
    latestActionable &&
    latestActionable.status === "draft" &&
    (!acceptedRow || latestActionable.version > acceptedRow.version)
      ? latestActionable
      : null;

  const planIds = [acceptedRow?.id, draftRow?.id].filter(
    (id): id is string => Boolean(id),
  );

  const itemsByPlan = new Map<string, ScheduleItemRow[]>();
  if (planIds.length > 0) {
    const { data: items, error: itemsError } = await supabase
      .from("schedule_items")
      .select(SCHEDULE_ITEM_SELECT_COLUMNS)
      .in("plan_id", planIds)
      .order("starts_at", { ascending: true })
      .returns<ScheduleItemRow[]>();

    if (itemsError || !items) {
      return { data: null, error: true };
    }

    for (const item of items) {
      const list = itemsByPlan.get(item.plan_id) ?? [];
      list.push(item);
      itemsByPlan.set(item.plan_id, list);
    }
  }

  const taskMetaMap: Record<string, PlannerTaskMeta> = {};
  let activeTaskCount = 0;
  for (const task of tasksResult.data ?? []) {
    taskMetaMap[task.id] = {
      id: task.id,
      title: task.title,
      deadline_at: task.deadline_at,
      estimated_minutes: task.estimated_minutes,
      priority: task.priority,
    };
    if (
      task.archived_at === null &&
      (task.status === "todo" || task.status === "in_progress")
    ) {
      activeTaskCount += 1;
    }
  }

  const acceptedBundle = acceptedRow
    ? buildPlanBundle(acceptedRow, itemsByPlan.get(acceptedRow.id) ?? [])
    : null;
  const draftBundle = draftRow
    ? buildPlanBundle(draftRow, itemsByPlan.get(draftRow.id) ?? [])
    : null;

  // Fill fallback task metadata from snapshots if a task row was later deleted/missing
  for (const bundle of [acceptedBundle, draftBundle]) {
    if (!bundle?.snapshot.tasks) continue;
    for (const snapTask of bundle.snapshot.tasks) {
      if (!taskMetaMap[snapTask.id]) {
        taskMetaMap[snapTask.id] = {
          id: snapTask.id,
          title: snapTask.title,
          deadline_at: snapTask.deadline_at,
          estimated_minutes: snapTask.estimated_minutes,
          priority: snapTask.priority,
        };
      }
    }
  }

  const { usableSnapshots } = intersectAvailabilityWithActiveHours({
    availabilityBlocks: availabilityResult.data ?? [],
    planDate,
    timezone: tzResolved.timezone,
    activeHours: activeHoursResolved.activeHours,
  });

  return {
    error: false,
    data: {
      planDate,
      timezone: tzResolved.timezone,
      focusPreference: focusResolved.minutes,
      activeHours: activeHoursResolved.activeHours,
      usableWindowsForDate: usableSnapshots,
      activeTaskCount,
      acceptedPlan: acceptedBundle,
      draftPlan: draftBundle,
      taskMetaMap,
    },
  };
}
