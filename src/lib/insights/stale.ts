import "server-only";

import { createClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Marks existing ready or insufficient_data insight reports for `userId` as `stale`
 * when source data (check-in, tasks, focus sessions, or profile timezone) changes
 * after generation (FR-INS-08).
 */
export async function markInsightReportsStale(
  userId: string,
): Promise<{ updatedCount: number; error: boolean }> {
  if (!UUID_REGEX.test(userId)) {
    return { updatedCount: 0, error: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("insight_reports")
      .update({ status: "stale" })
      .eq("user_id", userId)
      .in("status", ["ready", "insufficient_data"])
      .select("id");

    if (error) {
      return { updatedCount: 0, error: true };
    }

    return { updatedCount: data?.length ?? 0, error: false };
  } catch {
    return { updatedCount: 0, error: true };
  }
}
