import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { OnboardingWizard } from "@/features/onboarding/components/onboarding-wizard";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  DEFAULT_TIMEZONE,
  getPendingOnboardingStep,
} from "@/lib/profile/constants";
import type { ProfileRow } from "@/types/database";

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

  const fallbackName =
    typeof session.user.user_metadata?.display_name === "string" &&
    session.user.user_metadata.display_name.trim().length > 0
      ? session.user.user_metadata.display_name.trim()
      : null;

  const currentTime = new Date().toISOString();
  const effectiveProfile: ProfileRow = session.profile ?? {
    id: session.user.id,
    display_name: fallbackName,
    timezone: DEFAULT_TIMEZONE,
    focus_preference: null,
    active_hours: null,
    onboarding_completed: false,
    consent_data_processing: null,
    consent_data_processing_at: null,
    consent_notifications: null,
    consent_notifications_at: null,
    created_at: currentTime,
    updated_at: currentTime,
  };

  const initialStep = getPendingOnboardingStep(effectiveProfile);

  return (
    <OnboardingWizard
      initialProfile={effectiveProfile}
      initialStep={initialStep}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-background" />}>
      <OnboardingGate />
    </Suspense>
  );
}
