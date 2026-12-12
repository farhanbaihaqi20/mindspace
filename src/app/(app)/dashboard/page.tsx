import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { DashboardWorkspace } from "@/features/dashboard/components/dashboard-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { resolveDashboardTimezone } from "@/lib/dashboard/constants";
import { loadDashboardInitialData } from "@/lib/dashboard/queries";
import { createClient } from "@/lib/supabase/server";
import { DashboardPageSkeleton } from "./skeleton";

async function DashboardContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const timezone = resolveDashboardTimezone(session.profile?.timezone);
  const nowDate = new Date();
  const tomorrowDate = new Date(nowDate.getTime() + 24 * 60 * 60 * 1000);
  const defaultDeadlineLocal = formatInTimeZone(
    tomorrowDate,
    timezone,
    "yyyy-MM-dd'T'17:00",
  );

  const supabase = await createClient();
  const initialData = await loadDashboardInitialData({
    supabase,
    userId: session.user.id,
    profile: session.profile,
  });

  return (
    <DashboardWorkspace
      initialData={initialData}
      defaultDeadlineLocal={defaultDeadlineLocal}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
