import { addDays } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { DEFAULT_TIMEZONE, isValidIanaTimezone } from "@/lib/profile/constants";
import type { MoodLevel } from "@/types/database";

/**
 * Centralized minimum distinct days threshold (FR-INS-04).
 * Can be calibrated in one place without changing aggregation logic.
 */
export const INSIGHT_MIN_DISTINCT_DAYS = 7;

export const INSIGHT_PERIOD_DAYS = 7;
export const INSIGHT_PERIOD_PRESETS_COUNT = 4;
export const INSIGHT_MAX_NARRATIVE_BULLETS = 5;

export const INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE =
  "Sumber Digital Balance belum tersedia.";

export const MOOD_NUMERIC_SCORES: Record<MoodLevel, number> = {
  very_low: 1,
  low: 2,
  neutral: 3,
  good: 4,
  very_good: 5,
};

const SHORT_WEEKDAY_MAP: Record<string, string> = {
  "1": "Sen",
  "2": "Sel",
  "3": "Rab",
  "4": "Kam",
  "5": "Jum",
  "6": "Sab",
  "7": "Min",
};

export type InsightPeriodOption = {
  weekOffset: number;
  periodStart: string;
  periodEnd: string;
  timezone: string;
  timezoneTag: string;
  rangeLabel: string;
  desktopLabel: string;
};

export function resolveInsightTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function getInsightShortTimezoneTag(
  timezone: string,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveInsightTimezone(timezone);
  if (safeTz === "Asia/Jakarta") return "WIB";
  if (safeTz === "Asia/Makassar") return "WITA";
  if (safeTz === "Asia/Jayapura") return "WIT";
  return formatInTimeZone(referenceDate, safeTz, "zzz");
}

export function getInsightTodayLocalDate(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveInsightTimezone(timezone);
  return formatInTimeZone(referenceDate, safeTz, "yyyy-MM-dd");
}

export function isValidLocalDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return (
    utc.getUTCFullYear() === y &&
    utc.getUTCMonth() === m - 1 &&
    utc.getUTCDate() === d
  );
}

/**
 * Shifts a YYYY-MM-DD local date by `deltaDays` in the user's profile timezone
 * using `date-fns-tz` anchored at local midday to avoid DST edge issues.
 */
export function shiftInsightLocalDate(
  localDate: string,
  deltaDays: number,
  timezone: string,
): string {
  const safeTz = resolveInsightTimezone(timezone);
  const zonedMidday = fromZonedTime(`${localDate}T12:00:00`, safeTz);
  const shifted = addDays(zonedMidday, deltaDays);
  return formatInTimeZone(shifted, safeTz, "yyyy-MM-dd");
}

export function listPeriodLocalDates(
  periodStart: string,
  periodEnd: string,
  timezone: string,
): string[] {
  const dates: string[] = [];
  let cursor = periodStart;
  for (let i = 0; i < INSIGHT_PERIOD_DAYS * 2; i += 1) {
    dates.push(cursor);
    if (cursor >= periodEnd) break;
    cursor = shiftInsightLocalDate(cursor, 1, timezone);
  }
  return dates;
}

export function formatShortWeekdayId(
  localDate: string,
  timezone: string,
): string {
  const safeTz = resolveInsightTimezone(timezone);
  const zonedMidday = fromZonedTime(`${localDate}T12:00:00`, safeTz);
  const isoDay = formatInTimeZone(zonedMidday, safeTz, "i");
  return SHORT_WEEKDAY_MAP[isoDay] ?? formatInTimeZone(zonedMidday, safeTz, "EEE", { locale: idLocale });
}

export function formatFullWeekdayId(
  localDate: string,
  timezone: string,
): string {
  const safeTz = resolveInsightTimezone(timezone);
  const zonedMidday = fromZonedTime(`${localDate}T12:00:00`, safeTz);
  return formatInTimeZone(zonedMidday, safeTz, "EEEE", { locale: idLocale });
}

export function formatPeriodRangeLabel(
  periodStart: string,
  periodEnd: string,
  timezone: string,
): string {
  const safeTz = resolveInsightTimezone(timezone);
  const startMidday = fromZonedTime(`${periodStart}T12:00:00`, safeTz);
  const endMidday = fromZonedTime(`${periodEnd}T12:00:00`, safeTz);

  const startYear = formatInTimeZone(startMidday, safeTz, "yyyy");
  const endYear = formatInTimeZone(endMidday, safeTz, "yyyy");
  const startMonth = formatInTimeZone(startMidday, safeTz, "MM");
  const endMonth = formatInTimeZone(endMidday, safeTz, "MM");

  if (startYear === endYear && startMonth === endMonth) {
    const startDay = formatInTimeZone(startMidday, safeTz, "d", { locale: idLocale });
    const endFull = formatInTimeZone(endMidday, safeTz, "d MMM yyyy", { locale: idLocale });
    return `${startDay} – ${endFull}`;
  }

  if (startYear === endYear) {
    const startPart = formatInTimeZone(startMidday, safeTz, "d MMM", { locale: idLocale });
    const endFull = formatInTimeZone(endMidday, safeTz, "d MMM yyyy", { locale: idLocale });
    return `${startPart} – ${endFull}`;
  }

  const startFull = formatInTimeZone(startMidday, safeTz, "d MMM yyyy", { locale: idLocale });
  const endFull = formatInTimeZone(endMidday, safeTz, "d MMM yyyy", { locale: idLocale });
  return `${startFull} – ${endFull}`;
}

export function buildWeeklyPeriodRange(
  timezone?: string | null,
  weekOffset: number = 0,
  referenceDate: Date = new Date(),
): InsightPeriodOption {
  const safeTz = resolveInsightTimezone(timezone);
  const safeOffset = Math.max(
    0,
    Math.min(INSIGHT_PERIOD_PRESETS_COUNT - 1, Math.floor(weekOffset)),
  );
  const todayLocalDate = getInsightTodayLocalDate(safeTz, referenceDate);
  const periodEnd = shiftInsightLocalDate(
    todayLocalDate,
    -safeOffset * INSIGHT_PERIOD_DAYS,
    safeTz,
  );
  const periodStart = shiftInsightLocalDate(
    periodEnd,
    -(INSIGHT_PERIOD_DAYS - 1),
    safeTz,
  );
  const timezoneTag = getInsightShortTimezoneTag(safeTz, referenceDate);
  const rangeLabel = formatPeriodRangeLabel(periodStart, periodEnd, safeTz);

  return {
    weekOffset: safeOffset,
    periodStart,
    periodEnd,
    timezone: safeTz,
    timezoneTag,
    rangeLabel,
    desktopLabel: `${rangeLabel} (${INSIGHT_PERIOD_DAYS} Hari · ${timezoneTag})`,
  };
}

export function listWeeklyPeriodOptions(
  timezone?: string | null,
  count: number = INSIGHT_PERIOD_PRESETS_COUNT,
  referenceDate: Date = new Date(),
): InsightPeriodOption[] {
  const options: InsightPeriodOption[] = [];
  for (let offset = 0; offset < count; offset += 1) {
    options.push(buildWeeklyPeriodRange(timezone, offset, referenceDate));
  }
  return options;
}

export function formatDecimalId(value: number): string {
  return value.toFixed(1).replace(".", ",");
}
