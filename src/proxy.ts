import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_ROUTES,
  isPrivateRoute,
  proxyRouteNeedsAuth,
} from "@/lib/auth/proxy-routes";
import {
  RECOVERY_EMAIL_COOKIE,
  RECOVERY_VERIFIED_COOKIE,
} from "@/lib/auth/recovery-constants";
import { ONBOARDING_SKIP_COOKIE } from "@/lib/profile/skip-constants";
import { getSupabaseEnv } from "@/lib/supabase/env";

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
  const { pathname } = request.nextUrl;

  // Route publik (landing, /privacy, path tidak dikenal) tidak pernah
  // di-redirect berdasarkan sesi. Lewati pemeriksaan sesi sepenuhnya supaya
  // halaman publik tidak menunggu round-trip ke Supabase Auth; refresh token
  // yang tertunda akan terjadi pada request route auth/private berikutnya.
  if (!proxyRouteNeedsAuth(pathname)) {
    return NextResponse.next({ request });
  }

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

  // Proxy hanya butuh keberadaan sesi + id pengguna untuk keputusan redirect.
  // getClaims() memverifikasi JWT secara lokal terhadap JWKS (ter-cache)
  // untuk kunci asimetris, tetap me-refresh sesi yang akan kedaluwarsa lewat
  // getSession() internal, dan fallback ke Auth server (seperti getUser())
  // untuk kunci simetris. Pemeriksaan otoritatif tetap getUser() di
  // getAuthenticatedSession() pada layout/page.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub ?? null;

  const recoveryVerifiedUserId = request.cookies.get(
    RECOVERY_VERIFIED_COOKIE,
  )?.value;
  const isVerifiedRecoverySession =
    Boolean(userId) && recoveryVerifiedUserId === userId;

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

  if (!userId && isPrivateRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    return redirectWithCookies(supabaseResponse, loginUrl);
  }

  if (
    !userId &&
    pathname === "/forgot-password/verify" &&
    !request.cookies.get(RECOVERY_EMAIL_COOKIE)?.value
  ) {
    const forgotUrl = request.nextUrl.clone();
    forgotUrl.pathname = "/forgot-password";
    forgotUrl.search = "";
    return redirectWithCookies(supabaseResponse, forgotUrl);
  }

  if (userId && AUTH_ROUTES.has(pathname)) {
    if (isVerifiedRecoverySession) {
      const resetUrl = request.nextUrl.clone();
      resetUrl.pathname = "/reset-password";
      resetUrl.search = "";
      return redirectWithCookies(supabaseResponse, resetUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", userId)
      .maybeSingle<{ onboarding_completed: boolean }>();

    const skippedUserId = request.cookies.get(ONBOARDING_SKIP_COOKIE)?.value;
    const isOnboardingSkippedInSession = skippedUserId === userId;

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
