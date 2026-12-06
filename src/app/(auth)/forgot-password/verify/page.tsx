import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthShell } from "@/components/layout/auth-shell";
import { VerifyOtpForm } from "@/features/auth/components/verify-otp-form";
import { getRecoveryPendingState } from "@/lib/auth/recovery";

async function VerifyOtpGate() {
  await connection();
  const pending = await getRecoveryPendingState();

  if (!pending) {
    redirect("/forgot-password");
  }

  return (
    <VerifyOtpForm
      maskedEmail={pending.maskedEmail}
      initialCooldownSeconds={pending.cooldownRemainingSeconds}
    />
  );
}

export default function VerifyOtpPage() {
  return (
    <AuthShell
      switchPrefix="Sudah punya akun?"
      switchPrompt="Masuk"
      switchHref="/login"
      mobileBackHref="/forgot-password"
      footerNote="Data akunmu hanya digunakan untuk menyimpan tugas, check-in, dan jadwal pribadimu."
      cardMaxWidth="448"
    >
      <Suspense fallback={<div className="h-[360px] w-full" />}>
        <VerifyOtpGate />
      </Suspense>
    </AuthShell>
  );
}
