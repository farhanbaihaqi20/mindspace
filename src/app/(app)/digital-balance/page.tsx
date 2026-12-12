import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DigitalBalanceWorkspace } from "@/features/digital-balance/components/digital-balance-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { loadDigitalBalancePageData } from "@/lib/digital-balance/queries";
import { createClient } from "@/lib/supabase/server";
import { DigitalBalancePageSkeleton } from "./skeleton";

async function DigitalBalanceContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const supabase = await createClient();
  const initialData = await loadDigitalBalancePageData({
    supabase,
    userId: session.user.id,
    profile: session.profile,
  });

  return <DigitalBalanceWorkspace initialData={initialData} />;
}

export default function DigitalBalancePage() {
  return (
    <Suspense fallback={<DigitalBalancePageSkeleton />}>
      <DigitalBalanceContent />
    </Suspense>
  );
}
