import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { TasksWorkspace } from "@/features/tasks/components/tasks-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { resolveSafeTimezone } from "@/lib/tasks/constants";
import { createClient } from "@/lib/supabase/server";
import type { TaskRow } from "@/types/database";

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

function TasksPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat daftar tugas"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-8 w-44 rounded-control bg-tint" />
          <div className="h-5 w-72 max-w-full rounded-control bg-tint" />
        </div>
        <div className="hidden h-11 w-44 rounded-control bg-tint lg:block" />
      </div>
      <div className="h-[68px] w-full rounded-card border border-border bg-surface p-4">
        <div className="h-9 w-64 max-w-full rounded-pill bg-tint" />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="h-[118px] w-full rounded-control border border-border bg-surface" />
          <div className="h-[118px] w-full rounded-control border border-border bg-surface" />
          <div className="h-[118px] w-full rounded-control border border-border bg-surface" />
        </div>
        <div className="hidden h-[420px] w-full rounded-card border border-border bg-surface lg:block" />
      </div>
    </div>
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
