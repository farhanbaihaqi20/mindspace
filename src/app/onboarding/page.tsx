import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CenteredCardSkeleton } from "@/components/layout/app-shell-skeleton";
import { OnboardingWizard } from "@/features/onboarding/components/onboarding-wizard";
import { getRecoveryVerifiedUserId } from "@/lib/auth/recovery";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  DEFAULT_TIMEZONE,
  getPendingOnboardingStep,
  type OnboardingStep,
} from "@/lib/profile/constants";
import type { ProfileRow } from "@/types/database";

function parseRequestedStep(
  rawStep: string | string[] | undefined,
): OnboardingStep | null {
  const value = Array.isArray(rawStep) ? rawStep[0] : rawStep;
  if (value === "1") return 1;
  if (value === "2") return 2;
  if (value === "3") return 3;
  return null;
}

async function OnboardingGate({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ step?: string | string[] }>;
}) {
  await connection();
  const [session, resolvedSearchParams] = await Promise.all([
    getAuthenticatedSession(),
    searchParamsPromise,
  ]);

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

  const pendingStep = getPendingOnboardingStep(effectiveProfile);
  const requestedStep = parseRequestedStep(resolvedSearchParams.step);
  const initialStep: OnboardingStep =
    requestedStep !== null && requestedStep <= pendingStep
      ? requestedStep
      : pendingStep;

  return (
    <OnboardingWizard
      initialProfile={effectiveProfile}
      initialStep={initialStep}
    />
  );
}

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<CenteredCardSkeleton label="Memuat pengaturan awal" />}>
      <OnboardingGate searchParamsPromise={searchParams} />
    </Suspense>
  );
}
