import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, differenceInCalendarDays, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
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
  formatPlanDateLabel,
  getPlannerTodayDate,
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
  /**
   * Audit fix A3 (2026-12-07): item labels (title, priority, deadline) are
   * read from this plan's own input_snapshot, so a plan keeps showing the
   * task data it was decided with. Only draft bundles may fall back to
   * current task rows for tasks missing from the snapshot.
   */
  taskMetaMap: Record<string, PlannerTaskMeta>;
};

export type NearestAvailableDate = {
  date: string;
  label: string;
  shortLabel: string;
  totalMinutes: number;
};

export type PlannerDayData = {
  planDate: string;
  todayLocalDate: string;
  timezone: string;
  focusPreference: number;
  activeHours: ActiveHours;
  usableWindowsForDate: UsableWindowSnapshot[];
  nearestAvailableDates: NearestAvailableDate[];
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

  const taskMetaMap: Record<string, PlannerTaskMeta> = {};
  for (const snapTask of snapshot.tasks ?? []) {
    taskMetaMap[snapTask.id] = {
      id: snapTask.id,
      title: snapTask.title,
      deadline_at: snapTask.deadline_at,
      estimated_minutes: snapTask.estimated_minutes,
      priority: snapTask.priority,
    };
  }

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
    taskMetaMap,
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

  let activeTaskCount = 0;
  const currentTaskMetaById = new Map<string, PlannerTaskMeta>();
  for (const task of tasksResult.data ?? []) {
    currentTaskMetaById.set(task.id, {
      id: task.id,
      title: task.title,
      deadline_at: task.deadline_at,
      estimated_minutes: task.estimated_minutes,
      priority: task.priority,
    });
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

  // Audit fix A3 (2026-12-07): fallback to current task rows is allowed
  // ONLY for the not-yet-accepted draft bundle (its labels are still
  // provisional). The accepted bundle reads exclusively from its snapshot,
  // because an accepted plan is the record of a past decision.
  if (draftBundle) {
    for (const item of draftBundle.items) {
      if (item.task_id && !draftBundle.taskMetaMap[item.task_id]) {
        const currentMeta = currentTaskMetaById.get(item.task_id);
        if (currentMeta) {
          draftBundle.taskMetaMap[item.task_id] = currentMeta;
        }
      }
    }
  }

  // Day-level map kept for shared consumers (feasibility card, edit dialog):
  // it mirrors the active bundle (draft when present, otherwise accepted),
  // whose meta already follows the snapshot-first rule above.
  const taskMetaMap: Record<string, PlannerTaskMeta> =
    draftBundle?.taskMetaMap ?? acceptedBundle?.taskMetaMap ?? {};

  const allAvailabilityBlocks = availabilityResult.data ?? [];
  const todayLocalDate = getPlannerTodayDate(tzResolved.timezone);

  const { usableSnapshots } = intersectAvailabilityWithActiveHours({
    availabilityBlocks: allAvailabilityBlocks,
    planDate,
    timezone: tzResolved.timezone,
    activeHours: activeHoursResolved.activeHours,
  });

  const candidateDateSet = new Set<string>();
  for (const block of allAvailabilityBlocks) {
    const startLocalDate = formatInTimeZone(
      new Date(block.starts_at),
      tzResolved.timezone,
      "yyyy-MM-dd",
    );
    const endLocalDate = formatInTimeZone(
      new Date(block.ends_at),
      tzResolved.timezone,
      "yyyy-MM-dd",
    );

    let cursor = startLocalDate;
    for (let guard = 0; guard < 14; guard += 1) {
      // Audit fix B6 (2026-12-07): suggestions only point from today forward;
      // a "Pindah ke {tanggal}" button must never send the user to a past date.
      if (cursor !== planDate && cursor >= todayLocalDate) {
        candidateDateSet.add(cursor);
      }
      if (cursor >= endLocalDate) break;
      const [y, m, d] = cursor.split("-").map(Number);
      cursor = format(addDays(new Date(Date.UTC(y, m - 1, d)), 1), "yyyy-MM-dd");
    }
  }

  const [planYear] = planDate.split("-");
  const parseUtcDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  };
  const planUtcDate = parseUtcDate(planDate);

  const nearestAvailableDates: NearestAvailableDate[] = [];
  for (const candidateDate of candidateDateSet) {
    const { usableSnapshots: candidateWindows } =
      intersectAvailabilityWithActiveHours({
        availabilityBlocks: allAvailabilityBlocks,
        planDate: candidateDate,
        timezone: tzResolved.timezone,
        activeHours: activeHoursResolved.activeHours,
      });

    if (candidateWindows.length === 0) continue;

    const totalMinutes = candidateWindows.reduce(
      (sum, w) => sum + w.minutes,
      0,
    );
    const zonedMidday = fromZonedTime(
      `${candidateDate}T12:00:00`,
      tzResolved.timezone,
    );
    const [candYear] = candidateDate.split("-");
    const shortLabel = formatInTimeZone(
      zonedMidday,
      tzResolved.timezone,
      candYear === planYear ? "d MMM" : "d MMM yyyy",
      { locale: idLocale },
    );

    nearestAvailableDates.push({
      date: candidateDate,
      label: formatPlanDateLabel(candidateDate, tzResolved.timezone),
      shortLabel,
      totalMinutes,
    });
  }

  nearestAvailableDates.sort((a, b) => {
    const diffA = Math.abs(
      differenceInCalendarDays(parseUtcDate(a.date), planUtcDate),
    );
    const diffB = Math.abs(
      differenceInCalendarDays(parseUtcDate(b.date), planUtcDate),
    );
    if (diffA !== diffB) return diffA - diffB;
    const aFuture = a.date >= planDate ? 0 : 1;
    const bFuture = b.date >= planDate ? 0 : 1;
    if (aFuture !== bFuture) return aFuture - bFuture;
    return a.date.localeCompare(b.date);
  });

  return {
    error: false,
    data: {
      planDate,
      todayLocalDate,
      timezone: tzResolved.timezone,
      focusPreference: focusResolved.minutes,
      activeHours: activeHoursResolved.activeHours,
      usableWindowsForDate: usableSnapshots,
      nearestAvailableDates: nearestAvailableDates.slice(0, 3),
      activeTaskCount,
      acceptedPlan: acceptedBundle,
      draftPlan: draftBundle,
      taskMetaMap,
    },
  };
}
