import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ResourcesWorkspace } from "@/features/resources/components/resources-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { loadResourcesPageData } from "@/lib/resources/queries";
import { createClient } from "@/lib/supabase/server";
import { ResourcesPageSkeleton } from "./skeleton";

async function ResourcesContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const supabase = await createClient();
  const initialData = await loadResourcesPageData({
    supabase,
    profile: session.profile,
  });

  return <ResourcesWorkspace initialData={initialData} />;
}

export default function ResourcesPage() {
  return (
    <Suspense fallback={<ResourcesPageSkeleton />}>
      <ResourcesContent />
    </Suspense>
  );
}
