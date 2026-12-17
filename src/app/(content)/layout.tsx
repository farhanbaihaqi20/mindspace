import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { AppShellSkeleton } from "@/components/layout/app-shell-skeleton";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import { getAuthenticatedSession } from "@/lib/auth/session";

async function AuthenticatedContentShell({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const verifiedUserId = await getRecoveryVerifiedUserId();
  if (verifiedUserId && verifiedUserId === session.user.id) {
    redirect("/reset-password");
  }

  return (
    <AppShell
      role="content-manager"
      userEmail={session.user.email ?? undefined}
      timezoneLabel={session.profile?.timezone ?? ""}
    >
      {children}
    </AppShell>
  );
}

export default function ContentManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AuthenticatedContentShell>{children}</AuthenticatedContentShell>
    </Suspense>
  );
}
