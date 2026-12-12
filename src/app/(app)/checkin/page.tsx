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
import { CheckinPageSkeleton } from "./skeleton";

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

export default function CheckinPage() {
  return (
    <Suspense fallback={<CheckinPageSkeleton />}>
      <CheckinContent />
    </Suspense>
  );
}
