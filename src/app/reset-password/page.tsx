import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthShell } from "@/components/layout/auth-shell";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import { getAuthenticatedSession } from "@/lib/auth/session";

async function ResetPasswordGate() {
  await connection();
  const session = await getAuthenticatedSession();
  const verifiedUserId = await getRecoveryVerifiedUserId();

  if (!session || !verifiedUserId || verifiedUserId !== session.user.id) {
    redirect("/forgot-password");
  }

  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <AuthShell
      switchPrefix="Sudah punya akun?"
      switchPrompt="Masuk"
      switchHref="/login"
      mobileBackHref="/login"
      footerNote="Data akunmu hanya digunakan untuk menyimpan tugas, check-in, dan jadwal pribadimu."
      cardMaxWidth="448"
    >
      <Suspense fallback={<div className="h-[360px] w-full" />}>
        <ResetPasswordGate />
      </Suspense>
    </AuthShell>
  );
}
