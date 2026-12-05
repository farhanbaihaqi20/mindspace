"use server";

import { redirect } from "next/navigation";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "@/lib/auth/schemas";
import { getPostAuthRedirectPath } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export type AuthErrorCode =
  | "VALIDATION_ERROR"
  | "AUTH_EMAIL_IN_USE"
  | "AUTH_INVALID_CREDENTIALS"
  | "AUTH_PROVIDER_ERROR"
  | "PROFILE_CREATE_FAILED";

export type AuthActionResult =
  | {
      ok: true;
      redirectTo: "/dashboard" | "/onboarding";
    }
  | {
      ok: false;
      code: AuthErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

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
  await supabase.auth.signOut();
  redirect("/login");
}
