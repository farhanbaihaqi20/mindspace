import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { resolveSafeTimezone } from "@/lib/tasks/constants";
import { createClient } from "@/lib/supabase/server";
import type { TaskRow } from "@/types/database";
import { TasksPageSkeleton } from "./skeleton";

const TASK_SELECT_COLUMNS =
  "id, user_id, title, description, deadline_at, estimated_minutes, difficulty, priority, category, status, completed_at, archived_at, created_at, updated_at";

async function TasksContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ taskId?: string | string[] }>;
}) {
  await connection();
  const [session, resolvedSearchParams] = await Promise.all([
    getAuthenticatedSession(),
    searchParamsPromise,
  ]);

  if (!session) {
    redirect("/login");
  }

  const profileTimezone = resolveSafeTimezone(session.profile?.timezone);
  const nowDate = new Date();
  const serverNowIso = nowDate.toISOString();
  const tomorrowDate = new Date(nowDate.getTime() + 24 * 60 * 60 * 1000);
  const defaultDeadlineLocal = formatInTimeZone(
    tomorrowDate,
    profileTimezone,
    "yyyy-MM-dd'T'17:00",
  );

  const supabase = await createClient();
  const [{ data: tasks, error }, { count: archivedCount }] = await Promise.all([
    supabase
      .from("tasks")
      .select(TASK_SELECT_COLUMNS)
      .eq("user_id", session.user.id)
      .is("archived_at", null)
      .order("deadline_at", { ascending: true })
      .returns<TaskRow[]>(),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", session.user.id)
      .not("archived_at", "is", null),
  ]);

  if (error) {
    return (
      <div className="rounded-card border border-danger/30 bg-surface p-6 text-[14px] text-danger">
        Gagal memuat daftar tugas. Muat ulang halaman untuk mencoba lagi.
      </div>
    );
  }

  const rawTaskId = Array.isArray(resolvedSearchParams.taskId)
    ? resolvedSearchParams.taskId[0]
    : resolvedSearchParams.taskId;
  const requestedTaskId = rawTaskId?.trim() || null;
  const activeTasks = tasks ?? [];
  const hasRequestedTask = requestedTaskId
    ? activeTasks.some((item) => item.id === requestedTaskId)
    : true;

  return (
    <TasksWorkspace
      initialTasks={activeTasks}
      profileTimezone={profileTimezone}
      serverNowIso={serverNowIso}
      defaultDeadlineLocal={defaultDeadlineLocal}
      initialSelectedTaskId={hasRequestedTask ? requestedTaskId : null}
      missingRequestedTask={Boolean(requestedTaskId && !hasRequestedTask)}
      initialArchivedCount={archivedCount ?? 0}
    />
  );
}

export default function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ taskId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<TasksPageSkeleton />}>
      <TasksContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
