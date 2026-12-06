import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { ONBOARDING_SKIP_COOKIE } from "@/lib/profile/skip-constants";

/**
 * Sets a browser-session-scoped HTTP-only cookie recording that the given user
 * chose to defer onboarding during the current authenticated session.
 */
export async function setOnboardingSkippedCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ONBOARDING_SKIP_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getOnboardingSkippedUserId(): Promise<string | null> {
  await connection();
  const cookieStore = await cookies();
  return cookieStore.get(ONBOARDING_SKIP_COOKIE)?.value ?? null;
}

export async function clearOnboardingSkippedCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ONBOARDING_SKIP_COOKIE);
}
