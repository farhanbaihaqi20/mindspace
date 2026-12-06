import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CheckinWorkspace } from "@/features/checkin/components/checkin-workspace";
import { getAuthenticatedSession } from "@/lib/auth/session";
import {
  CHECKIN_SELECT_COLUMNS,
  formatCheckinLocalDateLabel,
  getCheckinLocalDate,
  resolveCheckinTimezone,
} from "@/lib/checkin/constants";
import { createClient } from "@/lib/supabase/server";
import type { DailyCheckinRow } from "@/types/database";

async function CheckinContent() {
  await connection();
  const session = await getAuthenticatedSession();

  if (!session) {
    redirect("/login");
  }

  const profileTimezone = resolveCheckinTimezone(session.profile?.timezone);
  const todayLocalDate = getCheckinLocalDate(profileTimezone);
  const todayDateLabel = formatCheckinLocalDateLabel(
    todayLocalDate,
    profileTimezone,
  );

  const supabase = await createClient();
  const { data: checkin, error } = await supabase
    .from("daily_checkins")
    .select(CHECKIN_SELECT_COLUMNS)
    .eq("user_id", session.user.id)
    .eq("local_date", todayLocalDate)
    .maybeSingle<DailyCheckinRow>();

  return (
    <CheckinWorkspace
      initialCheckin={error ? null : (checkin ?? null)}
      profileTimezone={profileTimezone}
      initialLocalDate={todayLocalDate}
      initialDateLabel={todayDateLabel}
      initialLoadError={
        error
          ? "Gagal memuat catatan check-in hari ini. Silakan coba lagi."
          : null
      }
    />
  );
}

function CheckinPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman Daily Check-in"
      className="flex w-full animate-pulse flex-col gap-6"
    >
      <div className="flex items-center gap-4">
        <div className="size-14 shrink-0 rounded-full bg-tint lg:size-16" />
        <div className="flex flex-col gap-2">
          <div className="h-8 w-52 rounded-control bg-tint" />
          <div className="h-5 w-80 max-w-full rounded-control bg-tint" />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.85fr)]">
        <div className="flex flex-col gap-6 rounded-card border border-border bg-surface p-4 lg:p-6">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="h-5 w-36 rounded-badge bg-tint" />
                <div className="h-4 w-44 rounded-badge bg-tint" />
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div
                    key={item}
                    className="h-11 rounded-control bg-background"
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <div className="h-5 w-40 rounded-badge bg-tint" />
            <div className="h-11 w-48 rounded-control bg-background" />
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 lg:p-6">
          <div className="h-6 w-48 rounded-control bg-tint" />
          <div className="h-40 rounded-control bg-background" />
          <div className="h-14 rounded-control bg-tint/60" />
        </div>
      </div>
    </div>
  );
}

export default function CheckinPage() {
  return (
    <Suspense fallback={<CheckinPageSkeleton />}>
      <CheckinContent />
    </Suspense>
  );
}
