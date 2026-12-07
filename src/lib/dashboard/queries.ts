import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { formatInTimeZone } from "date-fns-tz";
import { CHECKIN_SELECT_COLUMNS } from "@/lib/checkin/constants";
import {
  DASHBOARD_ACTIVE_TASKS_LIMIT,
  getDashboardTodayDate,
  resolveDashboardTimezone,
  selectDashboardScheduleWindow,
} from "@/lib/dashboard/constants";
import type { PlanInputSnapshot } from "@/lib/engine/types";
import {
  SCHEDULE_ITEM_SELECT_COLUMNS,
  SCHEDULE_PLAN_SELECT_COLUMNS,
} from "@/lib/planner/constants";
import type {
  DailyCheckinRow,
  FocusSessionRow,
  ProfileRow,
  ScheduleItemRow,
  SchedulePlanRow,
  TaskRow,
} from "@/types/database";

export type WidgetQueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type DashboardCheckinWidgetData = {
  localDate: string;
  checkin: DailyCheckinRow | null;
};

export type DashboardTasksWidgetData = {
  totalActiveCount: number;
  tasks: TaskRow[];
  serverNowIso: string;
};

export type DashboardScheduleItem = ScheduleItemRow & {
  title: string;
};

export type DashboardDraftNotice = {
  id: string;
  plan_date: string;
  version: number;
  isStale: boolean;
  isForToday: boolean;
};

export type DashboardScheduleWidgetData = {
  todayLocalDate: string;
  acceptedPlan: {
    id: string;
    planDate: string;
    version: number;
    accepted_at: string | null;
    totalItemsCount: number;
    hiddenItemsCount: number;
    items: DashboardScheduleItem[];
  } | null;
  pendingDraft: DashboardDraftNotice | null;
};

export type DashboardFocusActivityWidgetData = {
  todayLocalDate: string;
  completedFocusCount: number;
  totalFocusSeconds: number;
  totalBreakSeconds: number;
  completedBreakCount: number;
};

export type DashboardInitialData = {
  userId: string;
  displayName: string | null;
  timezone: string;
  todayLocalDate: string;
  serverNowIso: string;
  checkinWidget: WidgetQueryResult<DashboardCheckinWidgetData>;
  tasksWidget: WidgetQueryResult<DashboardTasksWidgetData>;
  scheduleWidget: WidgetQueryResult<DashboardScheduleWidgetData>;
  focusWidget: WidgetQueryResult<DashboardFocusActivityWidgetData>;
};

const TASK_SELECT_COLUMNS =
  "id, user_id, title, description, deadline_at, estimated_minutes, difficulty, priority, category, status, completed_at, archived_at, created_at, updated_at";

export async function loadCheckinWidget({
  supabase,
  userId,
  todayLocalDate,
}: {
  supabase: SupabaseClient;
  userId: string;
  todayLocalDate: string;
}): Promise<WidgetQueryResult<DashboardCheckinWidgetData>> {
  const { data, error } = await supabase
    .from("daily_checkins")
    .select(CHECKIN_SELECT_COLUMNS)
    .eq("user_id", userId)
    .eq("local_date", todayLocalDate)
    .maybeSingle<DailyCheckinRow>();

  if (error) {
    return {
      ok: false,
      error: "Gagal memuat status check-in hari ini.",
    };
  }

  return {
    ok: true,
    data: {
      localDate: todayLocalDate,
      checkin: data ?? null,
    },
  };
}

export async function loadTasksWidget({
  supabase,
  userId,
}: {
  supabase: SupabaseClient;
  userId: string;
}): Promise<WidgetQueryResult<DashboardTasksWidgetData>> {
  const serverNowIso = new Date().toISOString();
  const [listRes, countRes] = await Promise.all([
    supabase
      .from("tasks")
      .select(TASK_SELECT_COLUMNS)
      .eq("user_id", userId)
      .is("archived_at", null)
      .in("status", ["todo", "in_progress"])
      .order("deadline_at", { ascending: true })
      .limit(DASHBOARD_ACTIVE_TASKS_LIMIT)
      .returns<TaskRow[]>(),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("archived_at", null)
      .in("status", ["todo", "in_progress"]),
  ]);

  if (listRes.error || countRes.error) {
    return {
      ok: false,
      error: "Gagal memuat daftar tugas aktif.",
    };
  }

  return {
    ok: true,
    data: {
      totalActiveCount: countRes.count ?? listRes.data?.length ?? 0,
      tasks: listRes.data ?? [],
      serverNowIso,
    },
  };
}

export async function loadScheduleWidget({
  supabase,
  userId,
  todayLocalDate,
  timezone,
  nowDate = new Date(),
}: {
  supabase: SupabaseClient;
  userId: string;
  todayLocalDate: string;
  timezone: string;
  nowDate?: Date;
}): Promise<WidgetQueryResult<DashboardScheduleWidgetData>> {
  const [acceptedRes, todayDraftRes, otherDraftRes] = await Promise.all([
    supabase
      .from("schedule_plans")
      .select(SCHEDULE_PLAN_SELECT_COLUMNS)
      .eq("user_id", userId)
      .eq("plan_date", todayLocalDate)
      .eq("status", "accepted")
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<SchedulePlanRow>(),
    supabase
      .from("schedule_plans")
      .select("id, plan_date, version, status, input_snapshot")
      .eq("user_id", userId)
      .eq("plan_date", todayLocalDate)
      .eq("status", "draft")
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<
        Pick<
          SchedulePlanRow,
          "id" | "plan_date" | "version" | "status" | "input_snapshot"
        >
      >(),
    supabase
      .from("schedule_plans")
      .select("id, plan_date, version, status, input_snapshot")
      .eq("user_id", userId)
      .neq("plan_date", todayLocalDate)
      .eq("status", "draft")
      .gte("plan_date", todayLocalDate)
      .order("plan_date", { ascending: true })
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<
        Pick<
          SchedulePlanRow,
          "id" | "plan_date" | "version" | "status" | "input_snapshot"
        >
      >(),
  ]);

  if (acceptedRes.error || todayDraftRes.error || otherDraftRes.error) {
    return {
      ok: false,
      error: "Gagal memuat jadwal hari ini.",
    };
  }

  const acceptedPlanRow = acceptedRes.data ?? null;
  let acceptedPlan: DashboardScheduleWidgetData["acceptedPlan"] = null;

  if (acceptedPlanRow) {
    const { data: itemsRaw, error: itemsError } = await supabase
      .from("schedule_items")
      .select(SCHEDULE_ITEM_SELECT_COLUMNS)
      .eq("plan_id", acceptedPlanRow.id)
      .order("starts_at", { ascending: true })
      .returns<ScheduleItemRow[]>();

    if (itemsError) {
      return {
        ok: false,
        error: "Gagal memuat item jadwal aktif.",
      };
    }

    const snapshot = (
      acceptedPlanRow.input_snapshot &&
      typeof acceptedPlanRow.input_snapshot === "object" &&
      !Array.isArray(acceptedPlanRow.input_snapshot)
        ? acceptedPlanRow.input_snapshot
        : {}
    ) as Partial<PlanInputSnapshot>;

    const titleMap = new Map<string, string>();
    for (const t of snapshot.tasks ?? []) {
      titleMap.set(t.id, t.title);
    }

    const items = itemsRaw ?? [];
    const missingTaskIds = items
      .map((item) => item.task_id)
      .filter((id): id is string => Boolean(id && !titleMap.has(id)));

    if (missingTaskIds.length > 0) {
      const { data: taskRows } = await supabase
        .from("tasks")
        .select("id, title")
        .eq("user_id", userId)
        .in("id", missingTaskIds)
        .returns<Array<Pick<TaskRow, "id" | "title">>>();

      for (const row of taskRows ?? []) {
        titleMap.set(row.id, row.title);
      }
    }

    const enrichedItems: DashboardScheduleItem[] = items.map((item) => {
      const title =
        item.item_type === "break"
          ? "Pemulihan"
          : item.item_type === "general"
            ? "Sesi Fokus Umum"
            : item.task_id
              ? (titleMap.get(item.task_id) ?? "Sesi Fokus")
              : "Sesi Fokus";
      return {
        ...item,
        title,
      };
    });

    const windowed = selectDashboardScheduleWindow(
      enrichedItems,
      timezone,
      nowDate,
    );

    acceptedPlan = {
      id: acceptedPlanRow.id,
      planDate: acceptedPlanRow.plan_date,
      version: acceptedPlanRow.version,
      accepted_at: acceptedPlanRow.accepted_at,
      totalItemsCount: enrichedItems.length,
      hiddenItemsCount: windowed.hiddenItemsCount,
      items: windowed.visibleItems,
    };
  }

  // Only surface a draft notice if it wasn't superseded by an accepted plan of a higher version on the same date
  let draftCandidate = todayDraftRes.data ?? null;
  if (
    draftCandidate &&
    acceptedPlanRow &&
    draftCandidate.version < acceptedPlanRow.version
  ) {
    draftCandidate = null;
  }
  if (!draftCandidate) {
    draftCandidate = otherDraftRes.data ?? null;
  }

  const pendingDraft: DashboardDraftNotice | null = draftCandidate
    ? {
        id: draftCandidate.id,
        plan_date: draftCandidate.plan_date,
        version: draftCandidate.version,
        isStale:
          Boolean(
            draftCandidate.input_snapshot &&
              typeof draftCandidate.input_snapshot === "object" &&
              (draftCandidate.input_snapshot as Partial<PlanInputSnapshot>)
                .stale === true,
          ),
        isForToday: draftCandidate.plan_date === todayLocalDate,
      }
    : null;

  return {
    ok: true,
    data: {
      todayLocalDate,
      acceptedPlan,
      pendingDraft,
    },
  };
}

export async function loadFocusActivityWidget({
  supabase,
  userId,
  todayLocalDate,
  timezone,
}: {
  supabase: SupabaseClient;
  userId: string;
  todayLocalDate: string;
  timezone: string;
}): Promise<WidgetQueryResult<DashboardFocusActivityWidgetData>> {
  const { data: rowsRaw, error } = await supabase
    .from("focus_sessions")
    .select("id, status, phase, started_at, actual_seconds, created_at")
    .eq("user_id", userId)
    .in("status", ["completed", "cancelled", "interrupted"])
    .order("started_at", { ascending: false, nullsFirst: false })
    .limit(200)
    .returns<
      Array<
        Pick<
          FocusSessionRow,
          | "id"
          | "status"
          | "phase"
          | "started_at"
          | "actual_seconds"
          | "created_at"
        >
      >
    >();

  if (error) {
    return {
      ok: false,
      error: "Gagal memuat ringkasan aktivitas fokus.",
    };
  }

  let completedFocusCount = 0;
  let totalFocusSeconds = 0;
  let totalBreakSeconds = 0;
  let completedBreakCount = 0;

  for (const row of rowsRaw ?? []) {
    const anchorIso = row.started_at ?? row.created_at;
    const rowLocalDate = formatInTimeZone(
      new Date(anchorIso),
      timezone,
      "yyyy-MM-dd",
    );
    if (rowLocalDate !== todayLocalDate) continue;

    if (row.phase === "focus") {
      if (row.status === "completed") {
        completedFocusCount += 1;
        // R4 (keputusan pemilik produk 2026-12-07): total focus minutes only
        // sum completed sessions, consistent with the session count.
        totalFocusSeconds += Math.max(0, row.actual_seconds);
      }
    } else if (row.phase === "break") {
      if (row.status === "completed") {
        completedBreakCount += 1;
      }
      totalBreakSeconds += Math.max(0, row.actual_seconds);
    }
  }

  return {
    ok: true,
    data: {
      todayLocalDate,
      completedFocusCount,
      totalFocusSeconds,
      totalBreakSeconds,
      completedBreakCount,
    },
  };
}

export async function loadDashboardInitialData({
  supabase,
  userId,
  profile,
}: {
  supabase: SupabaseClient;
  userId: string;
  profile: Pick<ProfileRow, "display_name" | "timezone"> | null;
}): Promise<DashboardInitialData> {
  const timezone = resolveDashboardTimezone(profile?.timezone);
  const todayLocalDate = getDashboardTodayDate(timezone);
  const serverNowIso = new Date().toISOString();

  const [checkinWidget, tasksWidget, scheduleWidget, focusWidget] =
    await Promise.all([
      loadCheckinWidget({ supabase, userId, todayLocalDate }),
      loadTasksWidget({ supabase, userId }),
      loadScheduleWidget({
        supabase,
        userId,
        todayLocalDate,
        timezone,
      }),
      loadFocusActivityWidget({
        supabase,
        userId,
        todayLocalDate,
        timezone,
      }),
    ]);

  return {
    userId,
    displayName: profile?.display_name ?? null,
    timezone,
    todayLocalDate,
    serverNowIso,
    checkinWidget,
    tasksWidget,
    scheduleWidget,
    focusWidget,
  };
}
