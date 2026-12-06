import "server-only";

import type { User } from "@supabase/supabase-js";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export type AuthenticatedSession = {
  user: User;
  profile: ProfileRow | null;
};

export function getPostAuthRedirectPath(
  profile: Pick<ProfileRow, "onboarding_completed"> | null,
): "/dashboard" | "/onboarding" {
  return profile?.onboarding_completed ? "/dashboard" : "/onboarding";
}

export async function getAuthenticatedSession(): Promise<AuthenticatedSession | null> {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, display_name, timezone, focus_preference, active_hours, onboarding_completed, consent_data_processing, consent_data_processing_at, consent_notifications, consent_notifications_at, created_at, updated_at",
    )
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  return {
    user,
    profile: profile ?? null,
  };
}
