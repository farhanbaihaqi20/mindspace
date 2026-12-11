import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { DEFAULT_TIMEZONE, isValidIanaTimezone } from "@/lib/profile/constants";
import type { DigitalActivityLogRow, DigitalCategory } from "@/types/database";

export const DIGITAL_LOG_SELECT_COLUMNS =
  "id, user_id, local_date, category, duration_minutes, note, deleted_at, created_at, updated_at";

export const DIGITAL_CATEGORY_VALUES = [
  "academic",
  "social_media",
  "entertainment",
  "communication",
  "other",
] as const satisfies ReadonlyArray<DigitalCategory>;

export const DIGITAL_CATEGORY_LABELS: Record<DigitalCategory, string> = {
  academic: "Akademik",
  social_media: "Media Sosial",
  entertainment: "Hiburan",
  communication: "Komunikasi",
  other: "Lainnya",
};

export const DIGITAL_CATEGORY_OPTIONS: ReadonlyArray<{
  value: DigitalCategory;
  label: string;
}> = DIGITAL_CATEGORY_VALUES.map((value) => ({
  value,
  label: DIGITAL_CATEGORY_LABELS[value],
}));

export const DIGITAL_DURATION_MIN_MINUTES = 1;
export const DIGITAL_DURATION_MAX_MINUTES = 1440;
export const DIGITAL_NOTE_MAX_LENGTH = 280;
export const DIGITAL_HISTORY_FETCH_LIMIT = 50;
export const DIGITAL_HISTORY_VISIBLE_ROWS = 5;

export function resolveDigitalTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

/** Local calendar date (YYYY-MM-DD) in the profile timezone, never UTC. */
export function getDigitalTodayLocalDate(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTimezone = resolveDigitalTimezone(timezone);
  return formatInTimeZone(referenceDate, safeTimezone, "yyyy-MM-dd");
}

export function isValidDigitalLocalDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/** "4 Des 2026" — same short form the Figma frame draws for history rows. */
export function formatDigitalLocalDateLabel(
  localDate: string,
  timezone?: string | null,
): string {
  const safeTimezone = resolveDigitalTimezone(timezone);
  const zonedMidday = fromZonedTime(`${localDate}T12:00:00`, safeTimezone);
  return formatInTimeZone(zonedMidday, safeTimezone, "d MMM yyyy", {
    locale: idLocale,
  });
}

export type DigitalCategoryTotals = Record<DigitalCategory, number>;

export function emptyDigitalCategoryTotals(): DigitalCategoryTotals {
  return {
    academic: 0,
    social_media: 0,
    entertainment: 0,
    communication: 0,
    other: 0,
  };
}

type DigitalLogAggregateInput = Pick<
  DigitalActivityLogRow,
  "local_date" | "category" | "duration_minutes" | "deleted_at"
>;

/**
 * FR-DIG-03: several logs on the same day/category are summed, never
 * overwritten. Soft-deleted logs (deleted_at filled) never count.
 */
export function summarizeDigitalLogsForDate(
  logs: ReadonlyArray<DigitalLogAggregateInput>,
  localDate: string,
): { totalsByCategory: DigitalCategoryTotals; totalMinutes: number } {
  const totalsByCategory = emptyDigitalCategoryTotals();
  let totalMinutes = 0;

  for (const log of logs) {
    if (log.deleted_at !== null) continue;
    if (log.local_date !== localDate) continue;
    if (!DIGITAL_CATEGORY_VALUES.includes(log.category)) continue;
    if (!Number.isInteger(log.duration_minutes) || log.duration_minutes <= 0) {
      continue;
    }
    totalsByCategory[log.category] += log.duration_minutes;
    totalMinutes += log.duration_minutes;
  }

  return { totalsByCategory, totalMinutes };
}

/** Two categories with the highest totals; ties keep enum order (mobile stats). */
export function topDigitalCategories(
  totalsByCategory: DigitalCategoryTotals,
  count: number = 2,
): DigitalCategory[] {
  return [...DIGITAL_CATEGORY_VALUES]
    .sort((a, b) => totalsByCategory[b] - totalsByCategory[a])
    .slice(0, count);
}
