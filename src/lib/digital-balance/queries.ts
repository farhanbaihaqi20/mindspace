import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DIGITAL_HISTORY_FETCH_LIMIT,
  DIGITAL_LOG_SELECT_COLUMNS,
  getDigitalTodayLocalDate,
  resolveDigitalTimezone,
} from "@/lib/digital-balance/constants";
import type { DigitalActivityLogRow, ProfileRow } from "@/types/database";

export type DigitalBalancePageData = {
  timezone: string;
  todayLocalDate: string;
  /** Active logs for today (profile timezone); null when that area failed. */
  todayLogs: DigitalActivityLogRow[] | null;
  /** Most recent active logs across dates; null when that area failed. */
  historyLogs: DigitalActivityLogRow[] | null;
};

/**
 * Loads the two page areas independently so a failure in one area does not
 * blank the other (state per area, prompt S13 butir 9).
 */
export async function loadDigitalBalancePageData({
  supabase,
  userId,
  profile,
}: {
  supabase: SupabaseClient;
  userId: string;
  profile: Pick<ProfileRow, "timezone"> | null;
}): Promise<DigitalBalancePageData> {
  const timezone = resolveDigitalTimezone(profile?.timezone);
  const todayLocalDate = getDigitalTodayLocalDate(timezone);

  const [todayRes, historyRes] = await Promise.all([
    supabase
      .from("digital_activity_logs")
      .select(DIGITAL_LOG_SELECT_COLUMNS)
      .eq("user_id", userId)
      .eq("local_date", todayLocalDate)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .returns<DigitalActivityLogRow[]>(),
    supabase
      .from("digital_activity_logs")
      .select(DIGITAL_LOG_SELECT_COLUMNS)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("local_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(DIGITAL_HISTORY_FETCH_LIMIT)
      .returns<DigitalActivityLogRow[]>(),
  ]);

  return {
    timezone,
    todayLocalDate,
    todayLogs: todayRes.error ? null : (todayRes.data ?? []),
    historyLogs: historyRes.error ? null : (historyRes.data ?? []),
  };
}
