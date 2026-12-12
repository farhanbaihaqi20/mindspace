import "server-only";

import { cache } from "react";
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

const PROFILE_SELECT_COLUMNS =
  "id, display_name, timezone, focus_preference, active_hours, onboarding_completed, consent_data_processing, consent_data_processing_at, consent_notifications, consent_notifications_at, created_at, updated_at";

/**
 * Sesi terautentikasi untuk satu render pass.
 *
 * React `cache()` mendedupe pemanggilan dalam satu request/render pass yang
 * sama (layout + page berbagi satu hasil), dan tidak menyimpan apa pun antar
 * request, jadi tidak ada sesi yang bocor ke pengguna lain. Di luar render
 * pass (Server Action/Route Handler) wrapper ini tidak berpengaruh.
 *
 * `getUser()` tetap otoritatif: sesi hanya dikembalikan bila Auth server
 * mengonfirmasi pengguna. `getClaims()` hanya dipakai untuk mengetahui id
 * pengguna lebih awal (verifikasi JWT lokal untuk kunci asimetris, fallback
 * ke Auth server untuk kunci simetris) supaya query `profiles` bisa berjalan
 * paralel dengan `getUser()`, bukan berurutan sesudahnya. Baris profil hasil
 * query paralel hanya dipakai bila id-nya sama persis dengan pengguna yang
 * dikonfirmasi `getUser()`; RLS juga tetap membatasi baris ke pemilik JWT.
 */
export const getAuthenticatedSession = cache(
  async (): Promise<AuthenticatedSession | null> => {
    await connection();

    const supabase = await createClient();
    const { data: claimsData, error: claimsError } =
      await supabase.auth.getClaims();

    // Tidak ada cookie sesi sama sekali: getClaims selesai lokal tanpa
    // error dan tanpa klaim. Tidak perlu round-trip getUser() untuk
    // memastikan ketiadaan sesi (kasus tamu membuka halaman auth).
    if (!claimsData && !claimsError) {
      return null;
    }

    const claimedUserId = claimsData?.claims.sub ?? null;

    const profilePromise = claimedUserId
      ? supabase
          .from("profiles")
          .select(PROFILE_SELECT_COLUMNS)
          .eq("id", claimedUserId)
          .maybeSingle<ProfileRow>()
          .then(
            (result) => result,
            () => ({ data: null }),
          )
      : null;

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    let profile: ProfileRow | null = null;
    if (profilePromise && claimedUserId === user.id) {
      const { data } = await profilePromise;
      profile = data ?? null;
    } else {
      const { data } = await supabase
        .from("profiles")
        .select(PROFILE_SELECT_COLUMNS)
        .eq("id", user.id)
        .maybeSingle<ProfileRow>();
      profile = data ?? null;
    }

    return {
      user,
      profile,
    };
  },
);
