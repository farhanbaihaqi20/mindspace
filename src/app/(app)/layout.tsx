import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { AppShellSkeleton } from "@/components/layout/app-shell-skeleton";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getOnboardingSkippedUserId } from "@/lib/profile/skip-cookie";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function AuthenticatedStudentShell({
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

  const skippedUserId = await getOnboardingSkippedUserId();
  const isOnboardingSkippedInSession = skippedUserId === session.user.id;

  if (!session.profile?.onboarding_completed && !isOnboardingSkippedInSession) {
    redirect("/onboarding");
  }

  const displayName =
    session.profile?.display_name?.trim() ||
    (typeof session.user.user_metadata?.display_name === "string"
      ? session.user.user_metadata.display_name.trim()
      : "") ||
    session.user.email?.split("@")[0] ||
    "Mahasiswa";

  return (
    <AppShell
      role="student"
      userName={displayName}
      userInitials={getInitials(displayName)}
      userEmail={session.user.email ?? undefined}
      timezoneLabel={session.profile?.timezone ?? ""}
    >
      {children}
    </AppShell>
  );
}

export default function StudentAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AuthenticatedStudentShell>{children}</AuthenticatedStudentShell>
    </Suspense>
  );
}
