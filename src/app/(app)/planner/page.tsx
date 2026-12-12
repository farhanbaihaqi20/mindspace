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
import { PlannerPageSkeleton } from "./skeleton";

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
    todayLocalDate: todayPlanDate,
    timezone: profileTimezone,
    focusPreference:
      session.profile?.focus_preference ?? DEFAULT_FOCUS_PREFERENCE,
    activeHours: session.profile?.active_hours ?? DEFAULT_ACTIVE_HOURS,
    usableWindowsForDate: [],
    nearestAvailableDates: [],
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

export default function PlannerPage() {
  return (
    <Suspense fallback={<PlannerPageSkeleton />}>
      <PlannerContent />
    </Suspense>
  );
}
