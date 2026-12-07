import { formatInTimeZone } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { DEFAULT_TIMEZONE, isValidIanaTimezone } from "@/lib/profile/constants";

export const DASHBOARD_ACTIVE_TASKS_LIMIT = 5;

export function resolveDashboardTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function getDashboardTodayDate(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveDashboardTimezone(timezone);
  return formatInTimeZone(referenceDate, safeTz, "yyyy-MM-dd");
}

export function getTimeOfDayGreeting(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveDashboardTimezone(timezone);
  const hour = Number(formatInTimeZone(referenceDate, safeTz, "H"));
  if (hour >= 4 && hour < 11) return "Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Selamat Siang";
  if (hour >= 15 && hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

export function extractFirstName(displayName?: string | null): string {
  const trimmed = displayName?.trim() ?? "";
  if (!trimmed) return "Teman";
  const first = trimmed.split(/\s+/)[0];
  return first || "Teman";
}

export function formatFocusStatValue(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe > 0 && safe < 60) {
    return `${safe} dtk`;
  }
  const minutes = Math.floor(safe / 60);
  return `${minutes} mnt`;
}

export function formatShortTimeRange(
  startsAtIso: string,
  endsAtIso: string,
  timezone?: string | null,
): string {
  const safeTz = resolveDashboardTimezone(timezone);
  const startText = formatInTimeZone(new Date(startsAtIso), safeTz, "HH.mm");
  const endText = formatInTimeZone(new Date(endsAtIso), safeTz, "HH.mm");
  return `${startText} – ${endText}`;
}

export function formatShortPlanDateLabel(
  planDate: string,
  timezone?: string | null,
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(planDate)) return planDate;
  const safeTz = resolveDashboardTimezone(timezone);
  const [y, m, d] = planDate.split("-").map(Number);
  const utcMidday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return formatInTimeZone(utcMidday, safeTz, "d MMM", { locale: idLocale });
}
