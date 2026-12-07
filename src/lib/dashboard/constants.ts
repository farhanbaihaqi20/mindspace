import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { DEFAULT_TIMEZONE, isValidIanaTimezone } from "@/lib/profile/constants";

export const DASHBOARD_ACTIVE_TASKS_LIMIT = 3;
export const DASHBOARD_SCHEDULE_ITEMS_LIMIT = 5;

export function selectDashboardScheduleWindow<
  T extends { starts_at: string; ends_at: string },
>(
  items: T[],
  timezone?: string | null,
  nowDate: Date = new Date(),
  limit: number = DASHBOARD_SCHEDULE_ITEMS_LIMIT,
): {
  visibleItems: T[];
  hiddenItemsCount: number;
} {
  if (items.length <= limit) {
    return {
      visibleItems: items,
      hiddenItemsCount: 0,
    };
  }

  const safeTz = resolveDashboardTimezone(timezone);
  const zonedNowMs = toZonedTime(nowDate, safeTz).getTime();

  // First item that is currently running (starts_at <= now < ends_at) or upcoming (ends_at > now)
  const firstActiveOrUpcomingIndex = items.findIndex((item) => {
    const zonedEndMs = toZonedTime(new Date(item.ends_at), safeTz).getTime();
    return zonedEndMs > zonedNowMs;
  });

  if (firstActiveOrUpcomingIndex === -1) {
    // All items today have passed -> show the last `limit` items.
    // R3 (audit S9+S10): nothing is "lagi" (still to come), so the
    // "+ N item lagi" summary must not render at all in this state.
    const visibleItems = items.slice(Math.max(0, items.length - limit));
    return {
      visibleItems,
      hiddenItemsCount: 0,
    };
  }

  const visibleItems = items.slice(
    firstActiveOrUpcomingIndex,
    firstActiveOrUpcomingIndex + limit,
  );
  // R3: count only items that have NOT passed yet AND are not visible.
  // Items before firstActiveOrUpcomingIndex already passed and must not be
  // counted as "lagi".
  const upcomingCount = items.length - firstActiveOrUpcomingIndex;
  return {
    visibleItems,
    hiddenItemsCount: Math.max(0, upcomingCount - visibleItems.length),
  };
}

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
