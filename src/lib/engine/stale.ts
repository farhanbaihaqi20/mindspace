import "server-only";

import { formatInTimeZone } from "date-fns-tz";
import { resolveEngineTimezone } from "@/lib/engine/constants";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow, SchedulePlanRow } from "@/types/database";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Marks active `draft` schedule_plans belonging to `userId` as stale
 * inside `input_snapshot` without modifying plan status (`draft`), schedule_items,
 * accepted plans, or triggering automatic re-generation (PRD CON-08, FR-CHK-08, FR-TSK-10).
 *
 * Audit fix B3 (2026-12-07): only drafts for today or future plan dates (in
 * the user's profile timezone) are marked; drafts for past dates are history
 * and no longer actionable, so flagging them only produced false positives.
 * Callers are responsible for invoking this only when a value actually
 * changed (check-in and task/profile mutations compare before calling).
 */
export async function markPlansStale(
  userId: string,
  reason = "Input perencanaan berubah setelah draft dibuat.",
): Promise<{ updatedCount: number; error: boolean }> {
  if (!UUID_REGEX.test(userId)) {
    return { updatedCount: 0, error: true };
  }

  const supabase = await createClient();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle<Pick<ProfileRow, "timezone">>();

  if (profileError) {
    return { updatedCount: 0, error: true };
  }

  const tzResolved = resolveEngineTimezone(profile?.timezone);
  const todayLocalDate = formatInTimeZone(
    new Date(),
    tzResolved.timezone,
    "yyyy-MM-dd",
  );

  const { data: draftPlans, error: selectError } = await supabase
    .from("schedule_plans")
    .select("id, input_snapshot")
    .eq("user_id", userId)
    .eq("status", "draft")
    .gte("plan_date", todayLocalDate)
    .returns<Array<Pick<SchedulePlanRow, "id" | "input_snapshot">>>();

  if (selectError) {
    return { updatedCount: 0, error: true };
  }

  if (!draftPlans || draftPlans.length === 0) {
    return { updatedCount: 0, error: false };
  }

  const staleAtIso = new Date().toISOString();
  let updatedCount = 0;
  let hadError = false;

  for (const plan of draftPlans) {
    const baseSnapshot =
      plan.input_snapshot &&
      typeof plan.input_snapshot === "object" &&
      !Array.isArray(plan.input_snapshot)
        ? plan.input_snapshot
        : {};

    const nextSnapshot = {
      ...baseSnapshot,
      stale: true,
      stale_at: staleAtIso,
      stale_reason: reason,
    };

    const { error: updateError } = await supabase
      .from("schedule_plans")
      .update({ input_snapshot: nextSnapshot })
      .eq("id", plan.id)
      .eq("user_id", userId)
      .eq("status", "draft")
      .gte("plan_date", todayLocalDate);

    if (updateError) {
      hadError = true;
    } else {
      updatedCount += 1;
    }
  }

  return { updatedCount, error: hadError };
}
