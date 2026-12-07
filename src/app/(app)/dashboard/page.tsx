import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { DashboardWorkspace } from "@/features/dashboard/components/dashboard-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { resolveDashboardTimezone } from "@/lib/dashboard/constants";
import { loadDashboardInitialData } from "@/lib/dashboard/queries";
import { createClient } from "@/lib/supabase/server";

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

function DashboardPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Dashboard"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="h-[152px] rounded-card border border-border bg-surface p-6" />
        <div className="h-[152px] rounded-card border border-border bg-surface p-6" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="h-11 rounded-control border border-border bg-surface" />
        <div className="h-11 rounded-control border border-border bg-surface" />
        <div className="h-11 rounded-control border border-border bg-surface" />
        <div className="h-11 rounded-control border border-border bg-surface" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="h-[360px] rounded-card border border-border bg-surface p-6" />
        <div className="flex flex-col gap-6">
          <div className="h-[240px] rounded-card border border-border bg-surface p-6" />
          <div className="h-[200px] rounded-card border border-border bg-surface p-6" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
