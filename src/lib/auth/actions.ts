"use server";

import { redirect } from "next/navigation";
import {
  clearRecoveryCookies,
  getRecoveryPendingState,
  getRecoveryVerifiedUserId,
  RECOVERY_COOLDOWN_SECONDS,
  setRecoveryEmailCookies,
  setRecoveryVerifiedCookie,
} from "@/lib/auth/recovery";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type VerifyOtpInput,
} from "@/lib/auth/schemas";
import { getPostAuthRedirectPath } from "@/lib/auth/session";
import { clearOnboardingSkippedCookie } from "@/lib/profile/skip-cookie";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export type AuthErrorCode =
  | "VALIDATION_ERROR"
  | "AUTH_EMAIL_IN_USE"
  | "AUTH_INVALID_CREDENTIALS"
  | "AUTH_PROVIDER_ERROR"
  | "PROFILE_CREATE_FAILED"
  | "INVALID_OTP"
  | "RECOVERY_SESSION_EXPIRED"
  | "COOLDOWN_ACTIVE";

export type AuthActionResult =
  | {
      ok: true;
      redirectTo:
        | "/dashboard"
        | "/onboarding"
        | "/forgot-password/verify"
        | "/reset-password"
        | "/login?reset=success";
      message?: string;
    }
  | {
      ok: false;
      code: AuthErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export type ResendOtpResult =
  | { ok: true; cooldownSeconds: number; message: string }
  | { ok: false; code: AuthErrorCode; message: string; remainingSeconds?: number };

function extractZodFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function registerAction(
  input: RegisterInput,
): Promise<AuthActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali data pendaftaranmu.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { displayName, email, password } = parsed.data;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
      },
    },
  });

  if (error) {
    const normalized = error.message.toLowerCase();
    if (
      error.code === "user_already_exists" ||
      normalized.includes("already registered") ||
      normalized.includes("already exists")
    ) {
      return {
        ok: false,
        code: "AUTH_EMAIL_IN_USE",
        message: "Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.",
        fieldErrors: {
          email: "Email sudah terdaftar.",
        },
      };
    }

    return {
      ok: false,
      code: "AUTH_PROVIDER_ERROR",
      message: "Pendaftaran belum dapat diproses saat ini. Silakan coba lagi.",
    };
  }

  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      ok: false,
      code: "AUTH_EMAIL_IN_USE",
      message: "Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.",
      fieldErrors: {
        email: "Email sudah terdaftar.",
      },
    };
  }

  if (!data.user || !data.session) {
    return {
      ok: false,
      code: "AUTH_PROVIDER_ERROR",
      message:
        "Sesi akun belum aktif setelah pendaftaran. Coba masuk kembali atau periksa konfigurasi autentikasi.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: data.user.id,
        display_name: displayName,
        onboarding_completed: false,
      },
      { onConflict: "id" },
    )
    .select("onboarding_completed")
    .single<Pick<ProfileRow, "onboarding_completed">>();

  if (profileError || !profile) {
    return {
      ok: false,
      code: "PROFILE_CREATE_FAILED",
      message:
        "Akun berhasil dibuat, tetapi profil awal gagal disimpan. Silakan coba masuk kembali untuk melanjutkan.",
    };
  }

  await clearOnboardingSkippedCookie();

  return {
    ok: true,
    redirectTo: getPostAuthRedirectPath(profile),
  };
}

export async function loginAction(input: LoginInput): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali email dan kata sandimu.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { email, password } = parsed.data;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      code: "AUTH_INVALID_CREDENTIALS",
      message: "Email atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.",
    };
  }

  await clearRecoveryCookies();
  await clearOnboardingSkippedCookie();

  const { data: existingProfile, error: profileFetchError } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", data.user.id)
    .maybeSingle<Pick<ProfileRow, "onboarding_completed">>();

  if (profileFetchError) {
    return {
      ok: false,
      code: "AUTH_PROVIDER_ERROR",
      message: "Gagal memuat profil akun. Silakan coba lagi.",
    };
  }

  if (!existingProfile) {
    const fallbackName =
      typeof data.user.user_metadata?.display_name === "string" &&
      data.user.user_metadata.display_name.trim().length > 0
        ? data.user.user_metadata.display_name.trim()
        : null;

    const { data: createdProfile, error: createProfileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: data.user.id,
          display_name: fallbackName,
          onboarding_completed: false,
        },
        { onConflict: "id" },
      )
      .select("onboarding_completed")
      .single<Pick<ProfileRow, "onboarding_completed">>();

    if (createProfileError || !createdProfile) {
      return {
        ok: false,
        code: "PROFILE_CREATE_FAILED",
        message: "Profil akun belum siap. Silakan coba masuk kembali.",
      };
    }

    return {
      ok: true,
      redirectTo: getPostAuthRedirectPath(createdProfile),
    };
  }

  return {
    ok: true,
    redirectTo: getPostAuthRedirectPath(existingProfile),
  };
}

export async function logoutAction(): Promise<never> {
  const supabase = await createClient();
  await clearRecoveryCookies();
  await clearOnboardingSkippedCookie();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordResetOtpAction(
  input: ForgotPasswordInput,
): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali alamat emailmu.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  const email = parsed.data.email;
  const supabase = await createClient();

  await clearRecoveryCookies();
  // Always proceed identically regardless of whether the email exists (PRD 7.a non-enumeration).
  await supabase.auth.resetPasswordForEmail(email);
  await setRecoveryEmailCookies(email, Date.now());

  return {
    ok: true,
    redirectTo: "/forgot-password/verify",
    message:
      "Jika email terdaftar, kode verifikasi 6 digit telah dikirim ke kotak masukmu.",
  };
}

export async function resendRecoveryOtpAction(): Promise<ResendOtpResult> {
  const pending = await getRecoveryPendingState();
  if (!pending) {
    return {
      ok: false,
      code: "RECOVERY_SESSION_EXPIRED",
      message: "Sesi permintaan kode berakhir. Silakan masukkan email kembali.",
    };
  }

  if (pending.cooldownRemainingSeconds > 0) {
    return {
      ok: false,
      code: "COOLDOWN_ACTIVE",
      remainingSeconds: pending.cooldownRemainingSeconds,
      message: `Tunggu ${pending.cooldownRemainingSeconds} detik sebelum mengirim ulang kode.`,
    };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(pending.email);
  await setRecoveryEmailCookies(pending.email, Date.now());

  return {
    ok: true,
    cooldownSeconds: RECOVERY_COOLDOWN_SECONDS,
    message: "Jika email terdaftar, kode baru telah dikirim.",
  };
}

export async function verifyRecoveryOtpAction(
  input: VerifyOtpInput,
): Promise<AuthActionResult> {
  const parsed = verifyOtpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Masukkan 6 digit kode verifikasi.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  const pending = await getRecoveryPendingState();
  if (!pending) {
    return {
      ok: false,
      code: "RECOVERY_SESSION_EXPIRED",
      message: "Sesi permintaan kode berakhir. Silakan masukkan email kembali.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: pending.email,
    token: parsed.data.token,
    type: "recovery",
  });

  if (error || !data.user || !data.session) {
    return {
      ok: false,
      code: "INVALID_OTP",
      message: "Kode salah, coba lagi.",
    };
  }

  await setRecoveryVerifiedCookie(data.user.id);

  return {
    ok: true,
    redirectTo: "/reset-password",
  };
}

export async function resetPasswordAction(
  input: ResetPasswordInput,
): Promise<AuthActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali kata sandi barumu.",
      fieldErrors: extractZodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  const verifiedUserId = await getRecoveryVerifiedUserId();

  if (userError || !user || !verifiedUserId || verifiedUserId !== user.id) {
    await clearRecoveryCookies();
    return {
      ok: false,
      code: "RECOVERY_SESSION_EXPIRED",
      message:
        "Sesi reset kata sandi tidak valid atau sudah berakhir. Silakan ulangi verifikasi kode.",
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateError) {
    if (updateError.code === "same_password") {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Kata sandi baru harus berbeda dari kata sandi sebelumnya.",
        fieldErrors: {
          password: "Gunakan kata sandi yang berbeda dari sebelumnya.",
        },
      };
    }

    return {
      ok: false,
      code: "AUTH_PROVIDER_ERROR",
      message: "Gagal menyimpan kata sandi baru. Silakan coba lagi.",
    };
  }

  await clearRecoveryCookies();
  await supabase.auth.signOut();

  return {
    ok: true,
    redirectTo: "/login?reset=success",
  };
}

export async function cancelRecoveryAction(): Promise<never> {
  const supabase = await createClient();
  await clearRecoveryCookies();
  await supabase.auth.signOut();
  redirect("/login");
}
