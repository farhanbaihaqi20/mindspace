/**
 * Klasifikasi route untuk proxy. Fungsi murni tanpa network supaya keputusan
 * "route ini butuh pemeriksaan sesi atau tidak" bisa diuji terpisah dan
 * proxy tidak memanggil Auth server untuk route yang hasil auth-nya tidak
 * dipakai (landing, privacy, dan path tidak dikenal).
 */

export const AUTH_ROUTES = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/forgot-password/verify",
]);

export const PRIVATE_ROUTE_PREFIXES = [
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

export type ProxyRouteKind = "public" | "auth" | "private" | "reset-password";

export function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function classifyProxyRoute(pathname: string): ProxyRouteKind {
  if (pathname === "/reset-password") {
    return "reset-password";
  }
  if (AUTH_ROUTES.has(pathname)) {
    return "auth";
  }
  if (isPrivateRoute(pathname)) {
    return "private";
  }
  return "public";
}

/**
 * Hanya route auth, private, dan reset-password yang keputusannya bergantung
 * pada keberadaan/id sesi. Route publik tidak pernah di-redirect proxy
 * berdasarkan sesi, jadi pemeriksaan sesi di sana hanya membuang round-trip
 * dan menunda streaming halaman.
 */
export function proxyRouteNeedsAuth(pathname: string): boolean {
  return classifyProxyRoute(pathname) !== "public";
}
