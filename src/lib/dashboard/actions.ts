"use server";

import {
  getDashboardTodayDate,
  resolveDashboardTimezone,
} from "@/lib/dashboard/constants";
import {
  loadCheckinWidget,
  loadDashboardInitialData,
  loadFocusActivityWidget,
  loadScheduleWidget,
  loadTasksWidget,
  type DashboardCheckinWidgetData,
  type DashboardFocusActivityWidgetData,
  type DashboardInitialData,
  type DashboardScheduleWidgetData,
  type DashboardTasksWidgetData,
} from "@/lib/dashboard/queries";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export type DashboardReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: "UNAUTHENTICATED" | "INTERNAL_ERROR"; message: string };

async function getAuthedContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, timezone")
    .eq("id", user.id)
    .maybeSingle<Pick<ProfileRow, "display_name" | "timezone">>();

  const timezone = resolveDashboardTimezone(profile?.timezone);
  const todayLocalDate = getDashboardTodayDate(timezone);

  return {
    supabase,
    user,
    profile: profile ?? null,
    timezone,
    todayLocalDate,
  };
}

export async function refreshCheckinWidgetAction(): Promise<
  DashboardReadResult<DashboardCheckinWidgetData>
> {
  const ctx = await getAuthedContext();
  if (!ctx) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const res = await loadCheckinWidget({
    supabase: ctx.supabase,
    userId: ctx.user.id,
    todayLocalDate: ctx.todayLocalDate,
  });

  if (!res.ok) {
    return { ok: false, code: "INTERNAL_ERROR", message: res.error };
  }
  return { ok: true, data: res.data };
}

export async function refreshTasksWidgetAction(): Promise<
  DashboardReadResult<DashboardTasksWidgetData>
> {
  const ctx = await getAuthedContext();
  if (!ctx) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const res = await loadTasksWidget({
    supabase: ctx.supabase,
    userId: ctx.user.id,
  });

  if (!res.ok) {
    return { ok: false, code: "INTERNAL_ERROR", message: res.error };
  }
  return { ok: true, data: res.data };
}

export async function refreshScheduleWidgetAction(): Promise<
  DashboardReadResult<DashboardScheduleWidgetData>
> {
  const ctx = await getAuthedContext();
  if (!ctx) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const res = await loadScheduleWidget({
    supabase: ctx.supabase,
    userId: ctx.user.id,
    todayLocalDate: ctx.todayLocalDate,
    timezone: ctx.timezone,
  });

  if (!res.ok) {
    return { ok: false, code: "INTERNAL_ERROR", message: res.error };
  }
  return { ok: true, data: res.data };
}

export async function refreshFocusActivityWidgetAction(): Promise<
  DashboardReadResult<DashboardFocusActivityWidgetData>
> {
  const ctx = await getAuthedContext();
  if (!ctx) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const res = await loadFocusActivityWidget({
    supabase: ctx.supabase,
    userId: ctx.user.id,
    todayLocalDate: ctx.todayLocalDate,
    timezone: ctx.timezone,
  });

  if (!res.ok) {
    return { ok: false, code: "INTERNAL_ERROR", message: res.error };
  }
  return { ok: true, data: res.data };
}

export async function refreshAllDashboardAction(): Promise<
  DashboardReadResult<DashboardInitialData>
> {
  const ctx = await getAuthedContext();
  if (!ctx) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const data = await loadDashboardInitialData({
    supabase: ctx.supabase,
    userId: ctx.user.id,
    profile: ctx.profile,
  });

  return { ok: true, data };
}
