import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  getAuthenticatedSession,
  getPostAuthRedirectPath,
} from "@/lib/auth/session";

async function GuestOnlyGate({ children }: { children: React.ReactNode }) {
  const session = await getAuthenticatedSession();

  if (session) {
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
    <Suspense fallback={<div className="min-h-screen w-full bg-background" />}>
      <GuestOnlyGate>{children}</GuestOnlyGate>
    </Suspense>
  );
}
