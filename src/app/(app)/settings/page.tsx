import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { DEFAULT_TIMEZONE } from "@/lib/profile/constants";
import type { ProfileRow } from "@/types/database";

async function SettingsContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const fallbackDisplayName =
    session.profile?.display_name?.trim() ||
    (typeof session.user.user_metadata?.display_name === "string"
      ? session.user.user_metadata.display_name.trim()
      : "") ||
    session.user.email?.split("@")[0] ||
    "Mahasiswa";

  const currentTime = new Date().toISOString();
  const effectiveProfile: ProfileRow = session.profile ?? {
    id: session.user.id,
    display_name: fallbackDisplayName,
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

  return (
    <SettingsForm
      initialProfile={effectiveProfile}
      fallbackDisplayName={fallbackDisplayName}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-[320px] w-full bg-background" />}>
      <SettingsContent />
    </Suspense>
  );
}
