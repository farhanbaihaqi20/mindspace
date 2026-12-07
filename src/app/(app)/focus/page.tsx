import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { FocusWorkspace } from "@/features/focus/components/focus-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  getFocusTodayDate,
  resolveDefaultFocusMinutes,
  resolveFocusTimezone,
} from "@/lib/focus/constants";
import { loadFocusPageData, type FocusPageData } from "@/lib/focus/queries";
import { createClient } from "@/lib/supabase/server";

async function FocusContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{
    taskId?: string | string[];
    planItemId?: string | string[];
  }>;
}) {
  await connection();
  const [session, resolvedSearchParams] = await Promise.all([
    getAuthenticatedSession(),
    searchParamsPromise,
  ]);

  if (!session) {
    redirect("/login");
  }

  const rawTaskId = Array.isArray(resolvedSearchParams.taskId)
    ? resolvedSearchParams.taskId[0]
    : resolvedSearchParams.taskId;
  const rawPlanItemId = Array.isArray(resolvedSearchParams.planItemId)
    ? resolvedSearchParams.planItemId[0]
    : resolvedSearchParams.planItemId;

  const supabase = await createClient();
  const loaded = await loadFocusPageData({
    supabase,
    userId: session.user.id,
    profile: session.profile,
    requestedTaskId: rawTaskId,
    requestedPlanItemId: rawPlanItemId,
  });

  const timezone = resolveFocusTimezone(session.profile?.timezone);
  const fallbackData: FocusPageData = {
    timezone,
    todayLocalDate: getFocusTodayDate(timezone),
    serverNowIso: new Date().toISOString(),
    defaultFocusMinutes: resolveDefaultFocusMinutes(
      session.profile?.focus_preference,
    ),
    activeSession: null,
    activeTasks: [],
    recentSessions: [],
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
  };

  return (
    <FocusWorkspace
      initialData={loaded.data ?? fallbackData}
      initialLoadError={
        loaded.error
          ? "Gagal memuat data sesi fokus. Silakan coba lagi."
          : null
      }
    />
  );
}

function FocusPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Focus & Recovery"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="h-9 w-56 rounded-control bg-tint" />
          <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
        </div>
        <div className="h-11 w-full rounded-control bg-tint lg:w-64" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex h-[420px] w-full flex-col items-center justify-center gap-4 rounded-card border border-border bg-surface p-8">
          <div className="size-24 rounded-full bg-tint" />
          <div className="h-6 w-40 rounded-badge bg-tint" />
          <div className="h-14 w-36 rounded-control bg-tint" />
          <div className="h-11 w-48 rounded-control bg-tint" />
        </div>
        <div className="flex flex-col gap-4">
          <div className="h-[340px] w-full rounded-card border border-border bg-surface p-6" />
          <div className="h-[150px] w-full rounded-card border border-border bg-surface p-6" />
        </div>
      </div>

      <div className="h-[220px] w-full rounded-card border border-border bg-surface p-6" />
    </div>
  );
}

export default function FocusPage({
  searchParams,
}: {
  searchParams: Promise<{
    taskId?: string | string[];
    planItemId?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<FocusPageSkeleton />}>
      <FocusContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
