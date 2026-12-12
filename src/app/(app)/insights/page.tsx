import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { InsightsWorkspace } from "@/features/insights/components/insights-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { loadOrGenerateInsightReport } from "@/lib/insights/queries";
import { createClient } from "@/lib/supabase/server";
import { InsightsPageSkeleton } from "./skeleton";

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

export default function InsightsPage() {
  return (
    <Suspense fallback={<InsightsPageSkeleton />}>
      <InsightsContent />
    </Suspense>
  );
}
