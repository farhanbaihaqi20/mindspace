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
import { FocusPageSkeleton } from "./skeleton";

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
