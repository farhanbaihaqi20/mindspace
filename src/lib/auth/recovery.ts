import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  RECOVERY_COOLDOWN_SECONDS,
  RECOVERY_EMAIL_COOKIE,
  RECOVERY_SENT_AT_COOKIE,
  RECOVERY_VERIFIED_COOKIE,
} from "@/lib/auth/recovery-constants";

export {
  RECOVERY_COOLDOWN_SECONDS,
  RECOVERY_EMAIL_COOKIE,
  RECOVERY_SENT_AT_COOKIE,
  RECOVERY_VERIFIED_COOKIE,
};

const RECOVERY_EMAIL_TTL_SECONDS = 30 * 60;
const RECOVERY_VERIFIED_TTL_SECONDS = 15 * 60;

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) {
    return "***";
  }
  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);
  return `${localPart[0]}***@${domainPart}`;
}

function getCookieBaseOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function setRecoveryEmailCookies(
  email: string,
  sentAtMs: number = Date.now(),
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    RECOVERY_EMAIL_COOKIE,
    email,
    getCookieBaseOptions(RECOVERY_EMAIL_TTL_SECONDS),
  );
  cookieStore.set(
    RECOVERY_SENT_AT_COOKIE,
    String(sentAtMs),
    getCookieBaseOptions(RECOVERY_EMAIL_TTL_SECONDS),
  );
}

export async function setRecoveryVerifiedCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    RECOVERY_VERIFIED_COOKIE,
    userId,
    getCookieBaseOptions(RECOVERY_VERIFIED_TTL_SECONDS),
  );
}

export async function clearRecoveryCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(RECOVERY_EMAIL_COOKIE);
  cookieStore.delete(RECOVERY_SENT_AT_COOKIE);
  cookieStore.delete(RECOVERY_VERIFIED_COOKIE);
}

export async function getRecoveryPendingState(): Promise<{
  email: string;
  maskedEmail: string;
  cooldownRemainingSeconds: number;
} | null> {
  await connection();
  const cookieStore = await cookies();
  const email = cookieStore.get(RECOVERY_EMAIL_COOKIE)?.value?.trim();
  if (!email) {
    return null;
  }

  const rawSentAt = cookieStore.get(RECOVERY_SENT_AT_COOKIE)?.value;
  const sentAtMs = rawSentAt ? Number(rawSentAt) : 0;
  const elapsedMs = Number.isFinite(sentAtMs) && sentAtMs > 0
    ? Date.now() - sentAtMs
    : RECOVERY_COOLDOWN_SECONDS * 1000;
  const remaining = Math.max(
    0,
    Math.ceil((RECOVERY_COOLDOWN_SECONDS * 1000 - elapsedMs) / 1000),
  );

  return {
    email,
    maskedEmail: maskEmail(email),
    cooldownRemainingSeconds: remaining,
  };
}

export async function getRecoveryVerifiedUserId(): Promise<string | null> {
  await connection();
  const cookieStore = await cookies();
  return cookieStore.get(RECOVERY_VERIFIED_COOKIE)?.value ?? null;
}
