import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { formatInTimeZone } from "date-fns-tz";
import {
  BREAK_MAX_MINUTES,
  BREAK_MIN_MINUTES,
  FOCUS_HISTORY_LIMIT,
  FOCUS_MAX_MINUTES,
  FOCUS_MIN_MINUTES,
  FOCUS_SESSION_SELECT_COLUMNS,
  getFocusTodayDate,
  resolveDefaultFocusMinutes,
  resolveFocusTimezone,
} from "@/lib/focus/constants";
import type {
  FocusPhase,
  FocusSessionRow,
  ProfileRow,
  ScheduleItemRow,
  SchedulePlanRow,
  TaskRow,
  TaskStatus,
} from "@/types/database";

export type FocusTaskOption = {
  id: string;
  title: string;
  status: TaskStatus;
  estimated_minutes: number;
  deadline_at: string;
};

export type FocusPlanItemContext = {
  id: string;
  plan_id: string;
  plan_date: string;
  task_id: string | null;
  task_title: string | null;
  item_type: ScheduleItemRow["item_type"];
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
};

export type FocusSessionWithTask = FocusSessionRow & {
  task_title: string | null;
  task_status: TaskStatus | null;
};

export type FocusTodaySummary = {
  completedFocusCount: number;
  totalFocusSeconds: number;
  totalBreakSeconds: number;
};

export type FocusPageData = {
  timezone: string;
  todayLocalDate: string;
  serverNowIso: string;
  defaultFocusMinutes: number;
  activeSession: FocusSessionWithTask | null;
  activeTasks: FocusTaskOption[];
  recentSessions: FocusSessionWithTask[];
  todaySummary: FocusTodaySummary;
  initialPlanItemContext: FocusPlanItemContext | null;
  initialSelectedTaskId: string | null;
  initialPhaseSuggestion: FocusPhase | null;
  initialDurationSuggestion: number | null;
  missingContextMessage: string | null;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clampDurationForPhase(phase: FocusPhase, minutes: number): number {
  if (phase === "break") {
    return Math.min(BREAK_MAX_MINUTES, Math.max(BREAK_MIN_MINUTES, minutes));
  }
  return Math.min(FOCUS_MAX_MINUTES, Math.max(FOCUS_MIN_MINUTES, minutes));
}

export async function loadFocusPageData({
  supabase,
  userId,
  profile,
  requestedTaskId,
  requestedPlanItemId,
}: {
  supabase: SupabaseClient;
  userId: string;
  profile: Pick<ProfileRow, "timezone" | "focus_preference"> | null;
  requestedTaskId?: string | null;
  requestedPlanItemId?: string | null;
}): Promise<{ data: FocusPageData | null; error: boolean }> {
  const timezone = resolveFocusTimezone(profile?.timezone);
  const todayLocalDate = getFocusTodayDate(timezone);
  const defaultFocusMinutes = resolveDefaultFocusMinutes(
    profile?.focus_preference,
  );
  const serverNowIso = new Date().toISOString();

  const [activeSessionsRes, recentSessionsRes, activeTasksRes, todayRes] =
    await Promise.all([
      supabase
        .from("focus_sessions")
        .select(FOCUS_SESSION_SELECT_COLUMNS)
        .eq("user_id", userId)
        .in("status", ["running", "paused"])
        .order("started_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .returns<FocusSessionRow[]>(),
      supabase
        .from("focus_sessions")
        .select(FOCUS_SESSION_SELECT_COLUMNS)
        .eq("user_id", userId)
        .order("started_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(FOCUS_HISTORY_LIMIT)
        .returns<FocusSessionRow[]>(),
      supabase
        .from("tasks")
        .select("id, title, status, estimated_minutes, deadline_at")
        .eq("user_id", userId)
        .is("archived_at", null)
        .in("status", ["todo", "in_progress"])
        .order("deadline_at", { ascending: true })
        .returns<FocusTaskOption[]>(),
      // Fetch today's finished sessions cleanly in case more than
      // FOCUS_HISTORY_LIMIT exist today. Query ini independen dari tiga
      // query di atas, jadi berjalan paralel dalam batch yang sama.
      supabase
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
        >(),
    ]);

  if (
    activeSessionsRes.error ||
    recentSessionsRes.error ||
    activeTasksRes.error ||
    todayRes.error
  ) {
    return { data: null, error: true };
  }

  const activeRaw = activeSessionsRes.data?.[0] ?? null;
  const recentRaw = recentSessionsRes.data ?? [];
  const activeTasks = activeTasksRes.data ?? [];
  const todayRowsRaw = todayRes.data;

  let completedFocusCount = 0;
  let totalFocusSeconds = 0;
  let totalBreakSeconds = 0;

  for (const row of todayRowsRaw ?? []) {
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
      totalBreakSeconds += Math.max(0, row.actual_seconds);
    }
  }


  // Collect all task_ids referenced in active + recent sessions to resolve
  // titles & statuses. Query tugas tambahan dimulai sekarang supaya berjalan
  // paralel dengan resolusi konteks URL di bawah, bukan berurutan sesudahnya.
  const referencedTaskIds = new Set<string>();
  if (activeRaw?.task_id) referencedTaskIds.add(activeRaw.task_id);
  for (const row of recentRaw) {
    if (row.task_id) referencedTaskIds.add(row.task_id);
  }

  const taskMetaMap = new Map<
    string,
    Pick<TaskRow, "id" | "title" | "status">
  >();
  for (const t of activeTasks) {
    taskMetaMap.set(t.id, { id: t.id, title: t.title, status: t.status });
  }

  const missingTaskIds = Array.from(referencedTaskIds).filter(
    (id) => !taskMetaMap.has(id),
  );
  const extraTasksPromise =
    missingTaskIds.length > 0
      ? supabase
          .from("tasks")
          .select("id, title, status")
          .eq("user_id", userId)
          .in("id", missingTaskIds)
          .returns<Array<Pick<TaskRow, "id" | "title" | "status">>>()
          .then(
            (result) => result.data ?? [],
            () => [],
          )
      : Promise.resolve([]);

  // Resolve optional URL context (?planItemId= and/or ?taskId=)
  let initialPlanItemContext: FocusPlanItemContext | null = null;
  let initialSelectedTaskId: string | null = null;
  let initialPhaseSuggestion: FocusPhase | null = null;
  let initialDurationSuggestion: number | null = null;
  let missingContextMessage: string | null = null;

  const trimmedPlanItemId = requestedPlanItemId?.trim() || null;
  const trimmedTaskId = requestedTaskId?.trim() || null;

  if (trimmedPlanItemId) {
    if (!UUID_REGEX.test(trimmedPlanItemId)) {
      missingContextMessage =
        "Item jadwal tidak ditemukan atau kamu tidak memiliki akses.";
    } else {
      const { data: planItemRow, error: planItemError } = await supabase
        .from("schedule_items")
        .select(
          "id, plan_id, task_id, starts_at, ends_at, item_type, schedule_plans!inner(id, user_id, plan_date, status)",
        )
        .eq("id", trimmedPlanItemId)
        .eq("schedule_plans.user_id", userId)
        .maybeSingle<
          Pick<
            ScheduleItemRow,
            "id" | "plan_id" | "task_id" | "starts_at" | "ends_at" | "item_type"
          > & {
            schedule_plans: Pick<
              SchedulePlanRow,
              "id" | "user_id" | "plan_date" | "status"
            >;
          }
        >();

      if (planItemError || !planItemRow) {
        missingContextMessage =
          "Item jadwal tidak ditemukan atau kamu tidak memiliki akses.";
      } else if (planItemRow.schedule_plans.status !== "accepted") {
        missingContextMessage =
          "Item jadwal tersebut belum berasal dari rencana yang diterima.";
      } else {
        const rawDurationMinutes = Math.max(
          1,
          Math.round(
            (Date.parse(planItemRow.ends_at) -
              Date.parse(planItemRow.starts_at)) /
              60_000,
          ),
        );
        const mappedPhase: FocusPhase =
          planItemRow.item_type === "break" ? "break" : "focus";
        initialPhaseSuggestion = mappedPhase;
        initialDurationSuggestion = clampDurationForPhase(
          mappedPhase,
          rawDurationMinutes,
        );

        let linkedTaskTitle: string | null = null;
        if (planItemRow.task_id) {
          const matchedActive = activeTasks.find(
            (t) => t.id === planItemRow.task_id,
          );
          if (matchedActive) {
            linkedTaskTitle = matchedActive.title;
            initialSelectedTaskId = matchedActive.id;
          }
        }

        initialPlanItemContext = {
          id: planItemRow.id,
          plan_id: planItemRow.plan_id,
          plan_date: planItemRow.schedule_plans.plan_date,
          task_id: planItemRow.task_id,
          task_title: linkedTaskTitle,
          item_type: planItemRow.item_type,
          starts_at: planItemRow.starts_at,
          ends_at: planItemRow.ends_at,
          duration_minutes: rawDurationMinutes,
        };
      }
    }
  } else if (trimmedTaskId) {
    if (!UUID_REGEX.test(trimmedTaskId)) {
      missingContextMessage =
        "Tugas tidak ditemukan atau kamu tidak memiliki akses.";
    } else {
      const matchedTask = activeTasks.find((t) => t.id === trimmedTaskId);
      if (matchedTask) {
        initialSelectedTaskId = matchedTask.id;
      } else {
        missingContextMessage =
          "Tugas tidak ditemukan, sudah selesai, atau kamu tidak memiliki akses.";
      }
    }
  }



  for (const extra of await extraTasksPromise) {
    taskMetaMap.set(extra.id, extra);
  }

  const enrichSession = (row: FocusSessionRow): FocusSessionWithTask => {
    const taskMeta = row.task_id ? taskMetaMap.get(row.task_id) : undefined;
    return {
      ...row,
      task_title: taskMeta?.title ?? null,
      task_status: taskMeta?.status ?? null,
    };
  };

  return {
    data: {
      timezone,
      todayLocalDate,
      serverNowIso,
      defaultFocusMinutes,
      activeSession: activeRaw ? enrichSession(activeRaw) : null,
      activeTasks,
      recentSessions: recentRaw.map(enrichSession),
      todaySummary: {
        completedFocusCount,
        totalFocusSeconds,
        totalBreakSeconds,
      },
      initialPlanItemContext,
      initialSelectedTaskId,
      initialPhaseSuggestion,
      initialDurationSuggestion,
      missingContextMessage,
    },
    error: false,
  };
}
