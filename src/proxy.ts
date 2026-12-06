import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  RECOVERY_EMAIL_COOKIE,
  RECOVERY_VERIFIED_COOKIE,
} from "@/lib/auth/recovery-constants";
import { ONBOARDING_SKIP_COOKIE } from "@/lib/profile/skip-constants";
import { getSupabaseEnv } from "@/lib/supabase/env";

const AUTH_ROUTES = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/forgot-password/verify",
]);

const PRIVATE_ROUTE_PREFIXES = [
  "/dashboard",
  "/checkin",
  "/tasks",
  "/planner",
  "/focus",
  "/digital-balance",
  "/resources",
  "/insights",
  "/settings",
  "/content",
  "/onboarding",
];

function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function redirectWithCookies(
  sourceResponse: NextResponse,
  targetUrl: URL,
): NextResponse {
  const redirectResponse = NextResponse.redirect(targetUrl);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const recoveryVerifiedUserId = request.cookies.get(
    RECOVERY_VERIFIED_COOKIE,
  )?.value;
  const isVerifiedRecoverySession =
    Boolean(user) && recoveryVerifiedUserId === user?.id;

  if (pathname === "/reset-password") {
    if (!isVerifiedRecoverySession) {
      const forgotUrl = request.nextUrl.clone();
      forgotUrl.pathname = "/forgot-password";
      forgotUrl.search = "";
      return redirectWithCookies(supabaseResponse, forgotUrl);
    }
    return supabaseResponse;
  }

  if (isVerifiedRecoverySession && isPrivateRoute(pathname)) {
    const resetUrl = request.nextUrl.clone();
    resetUrl.pathname = "/reset-password";
    resetUrl.search = "";
    return redirectWithCookies(supabaseResponse, resetUrl);
  }

  if (!user && isPrivateRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    return redirectWithCookies(supabaseResponse, loginUrl);
  }

  if (
    !user &&
    pathname === "/forgot-password/verify" &&
    !request.cookies.get(RECOVERY_EMAIL_COOKIE)?.value
  ) {
    const forgotUrl = request.nextUrl.clone();
    forgotUrl.pathname = "/forgot-password";
    forgotUrl.search = "";
    return redirectWithCookies(supabaseResponse, forgotUrl);
  }

  if (user && AUTH_ROUTES.has(pathname)) {
    if (isVerifiedRecoverySession) {
      const resetUrl = request.nextUrl.clone();
      resetUrl.pathname = "/reset-password";
      resetUrl.search = "";
      return redirectWithCookies(supabaseResponse, resetUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle<{ onboarding_completed: boolean }>();

    const skippedUserId = request.cookies.get(ONBOARDING_SKIP_COOKIE)?.value;
    const isOnboardingSkippedInSession = skippedUserId === user.id;

    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname =
      profile?.onboarding_completed || isOnboardingSkippedInSession
        ? "/dashboard"
        : "/onboarding";
    targetUrl.search = "";
    return redirectWithCookies(supabaseResponse, targetUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
