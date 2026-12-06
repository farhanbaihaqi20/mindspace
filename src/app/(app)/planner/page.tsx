import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PlannerWorkspace } from "@/features/planner/components/planner-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  getPlannerTodayDate,
  resolvePlannerTimezone,
} from "@/lib/planner/constants";
import {
  loadPlannerDayData,
  type PlannerDayData,
} from "@/lib/planner/queries";
import { DEFAULT_ACTIVE_HOURS, DEFAULT_FOCUS_PREFERENCE } from "@/lib/profile/constants";
import { createClient } from "@/lib/supabase/server";

async function PlannerContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const profileTimezone = resolvePlannerTimezone(session.profile?.timezone);
  const todayPlanDate = getPlannerTodayDate(profileTimezone);

  const supabase = await createClient();
  const loaded = await loadPlannerDayData({
    supabase,
    userId: session.user.id,
    planDate: todayPlanDate,
    profile: session.profile,
  });

  const fallbackEmptyData: PlannerDayData = {
    planDate: todayPlanDate,
    timezone: profileTimezone,
    focusPreference:
      session.profile?.focus_preference ?? DEFAULT_FOCUS_PREFERENCE,
    activeHours: session.profile?.active_hours ?? DEFAULT_ACTIVE_HOURS,
    usableWindowsForDate: [],
    activeTaskCount: 0,
    acceptedPlan: null,
    draftPlan: null,
    taskMetaMap: {},
  };

  return (
    <PlannerWorkspace
      initialData={loaded.data ?? fallbackEmptyData}
      initialLoadError={
        loaded.error
          ? "Gagal memuat data rencana jadwal. Silakan coba lagi."
          : null
      }
    />
  );
}

function PlannerPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Adaptive Planner"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="h-8 w-56 rounded-control bg-tint" />
          <div className="h-5 w-96 max-w-full rounded-control bg-tint" />
        </div>
        <div className="h-11 w-44 rounded-control bg-tint" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(300px,355px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="h-[340px] w-full rounded-card border border-border bg-surface p-6" />
          <div className="h-[180px] w-full rounded-card border border-border bg-surface p-6" />
        </div>
        <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-6">
          <div className="h-20 w-full rounded-control bg-sand/40" />
          <div className="h-24 w-full rounded-card bg-background" />
          <div className="h-16 w-full rounded-card bg-sand/40" />
          <div className="h-24 w-full rounded-card bg-background" />
        </div>
      </div>
    </div>
  );
}

export default function PlannerPage() {
  return (
    <Suspense fallback={<PlannerPageSkeleton />}>
      <PlannerContent />
    </Suspense>
  );
}
