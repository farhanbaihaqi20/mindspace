"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { DeleteAccountSection } from "@/features/settings/components/delete-account-section";
import { PrivacySection } from "@/features/settings/components/privacy-section";
import { ProfileSection } from "@/features/settings/components/profile-section";
import { RhythmSection } from "@/features/settings/components/rhythm-section";
import { SectionHeading } from "@/features/settings/components/settings-shared";
import { logoutAction } from "@/lib/auth/actions";
import type { ProfileRow } from "@/types/database";

type SettingsFormProps = {
  initialProfile: ProfileRow;
  fallbackDisplayName: string;
  userEmail: string;
  availabilitySlot?: React.ReactNode;
};

export function SettingsForm({
  initialProfile,
  fallbackDisplayName,
  userEmail,
  availabilitySlot,
}: SettingsFormProps) {
  const router = useRouter();
  const [savedProfile, setSavedProfile] =
    React.useState<ProfileRow>(initialProfile);
  const [successToast, setSuccessToast] = React.useState<{
    count: number;
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!successToast) return;
    const timer = window.setTimeout(() => {
      setSuccessToast(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [successToast]);

  const handleSectionSaved = React.useCallback(
    (profile: ProfileRow, message?: string) => {
      setSavedProfile(profile);
      setSuccessToast((prev) => ({
        count: (prev?.count ?? 0) + 1,
        message: message ?? "Perubahan berhasil disimpan.",
      }));
      router.refresh();
    },
    [router],
  );

  return (
    <div className="mx-auto flex w-full max-w-[832px] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[24px] leading-8 font-semibold text-ink lg:text-[28px] lg:leading-9">
          Pengaturan &amp; Privasi
        </h1>
        <p className="text-[14px] leading-[22px] text-muted">
          Atur profil, preferensi ritme, waktu tersedia, dan kendali atas data
          pribadimu.
        </p>
      </div>

      {/* 1. Profil */}
      <ProfileSection
        profile={savedProfile}
        fallbackDisplayName={fallbackDisplayName}
        onSaved={handleSectionSaved}
      />

      {/* 2. Preferensi Ritme */}
      <RhythmSection profile={savedProfile} onSaved={handleSectionSaved} />

      {/* 3. Waktu Tersedia (S6) */}
      {availabilitySlot}

      {/* 4. Privasi & Penggunaan Data */}
      <PrivacySection profile={savedProfile} onSaved={handleSectionSaved} />

      {/* 5. Zona Berbahaya — Hapus Akun & Semua Data (S12) */}
      <DeleteAccountSection userEmail={userEmail} />

      {/* 6. Sesi */}
      <section aria-labelledby="settings-section-session">
        <Card size="lg" tone="surface" className="p-5 lg:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <SectionHeading
              id="settings-section-session"
              icon="logout"
              title="Sesi"
              description="Keluar dari akunmu di perangkat ini."
            />
            <form action={logoutAction} className="shrink-0">
              <Button
                type="submit"
                variant="outline"
                size="default"
                className="min-h-[44px] w-full sm:w-auto"
              >
                <MaterialIcon name="logout" size={18} />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
        </Card>
      </section>

      {successToast ? (
        <div
          key={successToast.count}
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 flex max-w-sm items-center gap-2 rounded-control border border-primary/40 bg-surface px-4 py-3 text-[14px] font-medium text-ink shadow-md lg:right-6 lg:bottom-6"
        >
          <MaterialIcon
            name="check_circle"
            size={20}
            className="shrink-0 text-primary"
          />
          <span>{successToast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
