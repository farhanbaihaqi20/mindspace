import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { InsightsWorkspace } from "@/features/insights/components/insights-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { loadOrGenerateInsightReport } from "@/lib/insights/queries";
import { createClient } from "@/lib/supabase/server";

async function InsightsContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const supabase = await createClient();
  const initialResult = await loadOrGenerateInsightReport({
    supabase,
    userId: session.user.id,
    profile: session.profile,
    weekOffset: 0,
  });

  return <InsightsWorkspace initialResult={initialResult} />;
}

function InsightsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Weekly Insight"
      className="flex w-full animate-pulse flex-col gap-4 lg:gap-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="hidden flex-col gap-2 lg:flex">
          <div className="h-9 w-[340px] rounded-control bg-border/60" />
          <div className="h-5 w-[420px] rounded-control bg-border/40" />
        </div>
        <div className="h-[44px] w-full rounded-control border border-border bg-surface lg:w-[290px]" />
      </div>
      <div className="h-[116px] rounded-card border border-border bg-tint p-4 lg:p-6" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 lg:gap-6">
        <div className="hidden h-[128px] rounded-card border border-border bg-surface p-6 lg:block" />
        <div className="h-[92px] rounded-card border border-border bg-surface p-4 lg:h-[128px] lg:p-6" />
        <div className="h-[92px] rounded-card border border-border bg-surface p-4 lg:h-[128px] lg:p-6" />
      </div>
      <div className="h-[260px] rounded-card border border-border bg-surface p-4 lg:h-[310px] lg:p-6" />
    </div>
  );
}

export default function InsightsPage() {
  return (
    <Suspense fallback={<InsightsPageSkeleton />}>
      <InsightsContent />
    </Suspense>
  );
}
