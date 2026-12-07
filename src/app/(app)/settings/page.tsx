import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { AvailabilitySection } from "@/features/settings/components/availability-section";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  AVAILABILITY_SELECT_COLUMNS,
  resolveAvailabilityTimezone,
} from "@/lib/availability/constants";
import { DEFAULT_TIMEZONE } from "@/lib/profile/constants";
import { createClient } from "@/lib/supabase/server";
import type { AvailabilityBlockRow, ProfileRow } from "@/types/database";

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

  const nowDate = new Date();
  const currentTime = nowDate.toISOString();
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

  const profileTimezone = resolveAvailabilityTimezone(effectiveProfile.timezone);
  const tomorrowDate = new Date(nowDate.getTime() + 24 * 60 * 60 * 1000);
  const defaultStartLocal = formatInTimeZone(
    tomorrowDate,
    profileTimezone,
    "yyyy-MM-dd'T'09:00",
  );
  const defaultEndLocal = formatInTimeZone(
    tomorrowDate,
    profileTimezone,
    "yyyy-MM-dd'T'11:00",
  );

  const supabase = await createClient();
  const { data: blocks, error: blocksError } = await supabase
    .from("availability_blocks")
    .select(AVAILABILITY_SELECT_COLUMNS)
    .eq("user_id", session.user.id)
    .order("starts_at", { ascending: true })
    .returns<AvailabilityBlockRow[]>();

  return (
    <SettingsForm
      initialProfile={effectiveProfile}
      fallbackDisplayName={fallbackDisplayName}
      userEmail={session.user.email ?? ""}
      availabilitySlot={
        <AvailabilitySection
          initialBlocks={blocksError ? [] : (blocks ?? [])}
          profileTimezone={profileTimezone}
          defaultStartLocal={defaultStartLocal}
          defaultEndLocal={defaultEndLocal}
          initialLoadError={
            blocksError
              ? "Gagal memuat daftar blok waktu tersedia. Silakan coba lagi."
              : null
          }
        />
      }
    />
  );
}

function SettingsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Pengaturan"
      className="mx-auto flex w-full max-w-[832px] animate-pulse flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <div className="h-8 w-56 rounded-control bg-tint" />
        <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
      </div>

      {/* Profil & Preferensi skeletons */}
      {[1, 2].map((section) => (
        <div
          key={section}
          className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 lg:p-6"
        >
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-control bg-tint" />
            <div className="flex flex-col gap-1.5">
              <div className="h-5 w-36 rounded-control bg-tint" />
              <div className="h-4 w-64 max-w-full rounded-control bg-tint" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 md:grid-cols-2">
            <div className="h-11 rounded-control bg-background" />
            <div className="h-11 rounded-control bg-background" />
          </div>
        </div>
      ))}

      {/* Waktu Tersedia skeleton */}
      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 lg:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="h-6 w-44 rounded-control bg-tint" />
          <div className="h-11 w-32 rounded-control bg-tint" />
        </div>
        <div className="h-16 rounded-control bg-background" />
      </div>

      {/* Privasi, Hapus Akun & Sesi skeletons */}
      <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 lg:p-6">
        <div className="h-6 w-52 rounded-control bg-tint" />
        <div className="h-12 rounded-control bg-background" />
        <div className="h-12 rounded-control bg-background" />
      </div>
      <div className="h-24 rounded-card border border-danger/40 bg-surface p-5 lg:p-6" />
      <div className="h-20 rounded-card border border-border bg-surface p-5 lg:p-6" />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsPageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
