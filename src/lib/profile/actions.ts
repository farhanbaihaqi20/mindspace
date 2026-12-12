"use server";

import { revalidatePath } from "next/cache";
import { clearRecoveryCookies } from "@/lib/auth/recovery";
import {
  deleteAccountSchema,
  onboardingConsentSchema,
  onboardingRhythmSchema,
  updateProfileSchema,
  type DeleteAccountInput,
  type OnboardingConsentInput,
  type OnboardingRhythmInput,
  type UpdateProfileInput,
} from "@/lib/profile/schemas";
import {
  clearOnboardingSkippedCookie,
  setOnboardingSkippedCookie,
} from "@/lib/profile/skip-cookie";
import { markPlansStale } from "@/lib/engine/stale";
import { markInsightReportsStale } from "@/lib/insights/stale";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

const PROFILE_SELECT_COLUMNS =
  "id, display_name, timezone, focus_preference, active_hours, onboarding_completed, consent_data_processing, consent_data_processing_at, consent_notifications, consent_notifications_at, created_at, updated_at";

export type ProfileErrorCode =
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "CONFLICT"
  | "PROFILE_UPDATE_FAILED";

export type ProfileActionResult =
  | {
      ok: true;
      profile: ProfileRow;
      message?: string;
    }
  | {
      ok: false;
      code: ProfileErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export type OnboardingRedirectResult =
  | {
      ok: true;
      redirectTo: "/dashboard";
    }
  | {
      ok: false;
      code: ProfileErrorCode;
      message: string;
    };

function mapZodIssues(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const joined = issue.path
      .filter((segment): segment is string => typeof segment === "string")
      .join(".");
    if (joined && !fieldErrors[joined]) {
      fieldErrors[joined] = issue.message;
    }
  }
  return fieldErrors;
}

export async function saveOnboardingConsentAction(
  input: OnboardingConsentInput,
): Promise<ProfileActionResult> {
  const parsed = onboardingConsentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Setujui pemrosesan data untuk melanjutkan.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const nowIso = new Date().toISOString();
  const { data: profile, error: updateError } = await supabase
    .from("profiles")
    .update({
      consent_data_processing: true,
      consent_data_processing_at: nowIso,
      consent_notifications: parsed.data.consentNotifications,
      consent_notifications_at: parsed.data.consentNotifications
        ? nowIso
        : null,
    })
    .eq("id", user.id)
    .select(PROFILE_SELECT_COLUMNS)
    .single<ProfileRow>();

  if (updateError || !profile) {
    return {
      ok: false,
      code: "PROFILE_UPDATE_FAILED",
      message: "Persetujuan gagal disimpan. Silakan coba lagi.",
    };
  }

  revalidatePath("/onboarding");
  revalidatePath("/settings");

  return {
    ok: true,
    profile,
  };
}

export async function updateProfileAction(
  input: UpdateProfileInput,
): Promise<ProfileActionResult> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali data profil dan ritme harianmu.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data: existingProfile, error: existingError } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT_COLUMNS)
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (existingError || !existingProfile) {
    return {
      ok: false,
      code: "PROFILE_UPDATE_FAILED",
      message: "Profil akun tidak ditemukan.",
    };
  }

  const nowIso = new Date().toISOString();
  const updatePayload: Partial<ProfileRow> = {
    timezone: parsed.data.timezone,
    focus_preference: parsed.data.focus_preference,
    active_hours: parsed.data.active_hours,
  };

  if (parsed.data.display_name !== undefined) {
    updatePayload.display_name = parsed.data.display_name;
  }

  if (parsed.data.consent_data_processing !== undefined) {
    updatePayload.consent_data_processing = parsed.data.consent_data_processing;
    if (
      existingProfile.consent_data_processing !==
        parsed.data.consent_data_processing ||
      existingProfile.consent_data_processing_at === null
    ) {
      updatePayload.consent_data_processing_at = nowIso;
    }
  }

  if (parsed.data.consent_notifications !== undefined) {
    updatePayload.consent_notifications = parsed.data.consent_notifications;
    if (
      existingProfile.consent_notifications !==
        parsed.data.consent_notifications ||
      existingProfile.consent_notifications_at === null
    ) {
      updatePayload.consent_notifications_at = nowIso;
    }
  }

  const { data: updatedProfile, error: updateError } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", user.id)
    .select(PROFILE_SELECT_COLUMNS)
    .single<ProfileRow>();

  if (updateError || !updatedProfile) {
    return {
      ok: false,
      code: "PROFILE_UPDATE_FAILED",
      message: "Perubahan profil gagal disimpan. Silakan coba lagi.",
    };
  }

  const rhythmChanged =
    existingProfile.timezone !== updatedProfile.timezone ||
    existingProfile.focus_preference !== updatedProfile.focus_preference ||
    existingProfile.active_hours?.start !== updatedProfile.active_hours?.start ||
    existingProfile.active_hours?.end !== updatedProfile.active_hours?.end;

  if (rhythmChanged) {
    const tasksToRun: Promise<unknown>[] = [
      markPlansStale(
        user.id,
        "Preferensi ritme atau zona waktu profil berubah setelah draft dibuat.",
      ),
    ];
    if (existingProfile.timezone !== updatedProfile.timezone) {
      tasksToRun.push(markInsightReportsStale(user.id));
    }
    await Promise.all(tasksToRun);
  }

  revalidatePath("/onboarding");
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/insights");

  return {
    ok: true,
    profile: updatedProfile,
    message: "Perubahan profil dan preferensi berhasil disimpan.",
  };
}

export async function saveOnboardingRhythmAction(
  input: OnboardingRhythmInput,
): Promise<ProfileActionResult> {
  const parsed = onboardingRhythmSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali zona waktu, durasi fokus, dan jam aktifmu.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  return updateProfileAction({
    timezone: parsed.data.timezone,
    focus_preference: parsed.data.focusPreference,
    active_hours: {
      start: parsed.data.activeHoursStart,
      end: parsed.data.activeHoursEnd,
    },
  });
}

export async function completeOnboardingAction(): Promise<OnboardingRedirectResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT_COLUMNS)
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (fetchError || !profile) {
    return {
      ok: false,
      code: "PROFILE_UPDATE_FAILED",
      message: "Gagal memuat profil. Silakan coba lagi.",
    };
  }

  if (
    profile.consent_data_processing !== true ||
    !profile.timezone?.trim() ||
    !profile.focus_preference ||
    !profile.active_hours
  ) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Lengkapi persetujuan dan preferensi ritme harian terlebih dahulu.",
    };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", user.id);

  if (updateError) {
    return {
      ok: false,
      code: "PROFILE_UPDATE_FAILED",
      message: "Gagal menyelesaikan onboarding. Silakan coba lagi.",
    };
  }

  await clearOnboardingSkippedCookie();
  revalidatePath("/onboarding");
  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return {
    ok: true,
    redirectTo: "/dashboard",
  };
}

export async function skipOnboardingSessionAction(): Promise<OnboardingRedirectResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  await setOnboardingSkippedCookie(user.id);
  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return {
    ok: true,
    redirectTo: "/dashboard",
  };
}

export type DeleteAccountErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "DELETE_FAILED";

export type DeleteAccountActionResult =
  | {
      ok: true;
      redirectTo: "/login?account=deleted";
    }
  | {
      ok: false;
      code: DeleteAccountErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

/**
 * Permanently deletes the currently authenticated user's auth record and all
 * user-owned rows (CON-20: no retention period, no soft delete, no grace period).
 * Relies on S1 ON DELETE CASCADE FKs from all 9 user tables to auth.users(id)
 * so deletion executes atomically in a single database transaction.
 */
export async function deleteAccountAction(
  input: DeleteAccountInput,
): Promise<DeleteAccountActionResult> {
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        "Masukkan alamat email akunmu persis untuk mengonfirmasi penghapusan permanen.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message:
        "Sesi akun tidak aktif. Silakan masuk kembali untuk melanjutkan.",
    };
  }

  if (parsed.data.confirmEmail !== user.email) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message:
        "Alamat email konfirmasi tidak cocok dengan akun yang sedang masuk.",
      fieldErrors: {
        confirmEmail:
          "Alamat email harus sama persis dengan email akun yang sedang masuk.",
      },
    };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      ok: false,
      code: "DELETE_FAILED",
      message:
        "Layanan penghapusan akun belum tersedia saat ini. Tidak ada data yang dihapus.",
    };
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(
    user.id,
    false,
  );

  if (deleteError) {
    return {
      ok: false,
      code: "DELETE_FAILED",
      message:
        "Penghapusan akun gagal diproses di server. Tidak ada perubahan yang dikonfirmasi; silakan coba lagi.",
    };
  }

  await clearRecoveryCookies();
  await clearOnboardingSkippedCookie();

  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Session is already removed on auth.users deletion.
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    redirectTo: "/login?account=deleted",
  };
}
