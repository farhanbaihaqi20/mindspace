import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CenteredCardSkeleton } from "@/components/layout/app-shell-skeleton";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import {
  getAuthenticatedSession,
  getPostAuthRedirectPath,
} from "@/lib/auth/session";

async function GuestOnlyGate({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await getAuthenticatedSession();

  if (session) {
    const verifiedUserId = await getRecoveryVerifiedUserId();
    if (verifiedUserId && verifiedUserId === session.user.id) {
      redirect("/reset-password");
    }
    redirect(getPostAuthRedirectPath(session.profile));
  }

  return <>{children}</>;
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<CenteredCardSkeleton label="Memuat halaman masuk" />}>
      <GuestOnlyGate>{children}</GuestOnlyGate>
    </Suspense>
  );
}
