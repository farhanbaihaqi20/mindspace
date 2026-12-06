import { Suspense } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { logoutAction } from "@/lib/auth/actions";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";

async function OnboardingGate() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const verifiedUserId = await getRecoveryVerifiedUserId();
  if (verifiedUserId && verifiedUserId === session.user.id) {
    redirect("/reset-password");
  }

  if (session.profile?.onboarding_completed) {
    redirect("/dashboard");
  }

  const displayName =
    session.profile?.display_name?.trim() ||
    (typeof session.user.user_metadata?.display_name === "string"
      ? session.user.user_metadata.display_name.trim()
      : "") ||
    "Mahasiswa";

  return (
    <div className="flex min-h-screen w-full flex-col bg-background px-4 py-6 lg:px-8 lg:py-8">
      <header className="mx-auto flex w-full max-w-[1024px] items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-[16px] leading-6 font-semibold text-ink">
            MindSpace
          </span>
          <Pill variant="tint">Onboarding</Pill>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm" className="h-9 px-3">
            <MaterialIcon name="logout" size={18} />
            <span>Keluar</span>
          </Button>
        </form>
      </header>

      <main className="mx-auto my-8 flex w-full max-w-[720px] flex-1 items-center justify-center">
        <Card size="lg" tone="surface" className="flex w-full flex-col gap-6 p-6 lg:p-8">
          <div className="flex items-center gap-4">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
              <Image
                src="/assets/mori/mori-wave.png"
                alt="Maskot MORI"
                width={56}
                height={56}
                className="size-full object-cover"
              />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-[22px] leading-7 font-semibold text-ink">
                Halo, {displayName}! Kenali ritme harianmu
              </h1>
              <p className="text-[14px] leading-[22px] text-muted">
                Pengaturan zona waktu, preferensi fokus, dan jam aktif untuk planner.
              </p>
            </div>
          </div>
          <div className="rounded-control border border-border bg-background p-4 text-[14px] leading-[22px] text-muted">
            Langkah pengaturan awal tersedia pada tahap integrasi profil.
          </div>
        </Card>
      </main>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-background" />}>
      <OnboardingGate />
    </Suspense>
  );
}
