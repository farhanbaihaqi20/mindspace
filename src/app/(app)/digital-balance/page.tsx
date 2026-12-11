import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DigitalBalanceWorkspace } from "@/features/digital-balance/components/digital-balance-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { loadDigitalBalancePageData } from "@/lib/digital-balance/queries";
import { createClient } from "@/lib/supabase/server";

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

function DigitalBalancePageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Digital Balance"
      className="flex w-full animate-pulse flex-col gap-4 lg:gap-6"
    >
      <div className="hidden flex-col gap-2 lg:flex">
        <div className="h-9 w-64 rounded-control bg-tint" />
        <div className="h-5 w-[520px] max-w-full rounded-control bg-tint" />
      </div>
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <div className="h-[76px] rounded-card border border-border bg-surface" />
        <div className="h-[76px] rounded-card border border-border bg-surface" />
      </div>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[443px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="h-[320px] rounded-card border border-border bg-surface lg:h-[420px]" />
        <div className="flex flex-col gap-4 lg:gap-6">
          <div className="h-[220px] rounded-card border border-border bg-surface lg:h-[154px]" />
          <div className="h-[260px] rounded-card border border-border bg-surface" />
        </div>
      </div>
    </div>
  );
}

export default function DigitalBalancePage() {
  return (
    <Suspense fallback={<DigitalBalancePageSkeleton />}>
      <DigitalBalanceContent />
    </Suspense>
  );
}
