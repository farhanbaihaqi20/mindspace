import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { DEFAULT_TIMEZONE, isValidIanaTimezone } from "@/lib/profile/constants";
import type { MoodLevel } from "@/types/database";

export const CHECKIN_SELECT_COLUMNS =
  "id, user_id, local_date, mood, energy, stress, focus, sleep_minutes, created_at, updated_at";

export const CHECKIN_SKIPPED_LABEL = "Dilewati";

export const SLEEP_MIN_MINUTES = 0;
export const SLEEP_MAX_MINUTES = 1440;

export const MOOD_OPTIONS: ReadonlyArray<{
  value: MoodLevel;
  label: string;
}> = [
  { value: "very_low", label: "Sangat Rendah" },
  { value: "low", label: "Rendah" },
  { value: "neutral", label: "Netral" },
  { value: "good", label: "Baik" },
  { value: "very_good", label: "Sangat Baik" },
];

export const MOOD_LABELS: Record<MoodLevel, string> = {
  very_low: "Sangat Rendah",
  low: "Rendah",
  neutral: "Netral",
  good: "Baik",
  very_good: "Sangat Baik",
};

export type ScaleMetricKey = "energy" | "stress" | "focus";

export type ScaleMetricConfig = {
  key: ScaleMetricKey;
  label: string;
  minLabel: string;
  maxLabel: string;
  levelLabels: Record<1 | 2 | 3 | 4 | 5, string>;
};

export const SCALE_METRIC_CONFIGS: Record<ScaleMetricKey, ScaleMetricConfig> = {
  energy: {
    key: "energy",
    label: "Tingkat Energi",
    minLabel: "Sangat tidak berenergi",
    maxLabel: "Sangat berenergi",
    levelLabels: {
      1: "Sangat tidak berenergi",
      2: "Rendah",
      3: "Sedang",
      4: "Tinggi",
      5: "Sangat berenergi",
    },
  },
  stress: {
    key: "stress",
    label: "Tingkat Stres",
    minLabel: "Sangat rileks",
    maxLabel: "Sangat stres",
    levelLabels: {
      1: "Sangat rileks",
      2: "Rendah",
      3: "Sedang",
      4: "Tinggi",
      5: "Sangat stres",
    },
  },
  focus: {
    key: "focus",
    label: "Kesiapan Fokus",
    minLabel: "Sangat sulit fokus",
    maxLabel: "Sangat fokus",
    levelLabels: {
      1: "Sangat sulit fokus",
      2: "Rendah",
      3: "Sedang",
      4: "Tinggi",
      5: "Sangat fokus",
    },
  },
};

export function resolveCheckinTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function getCheckinLocalDate(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTimezone = resolveCheckinTimezone(timezone);
  return formatInTimeZone(referenceDate, safeTimezone, "yyyy-MM-dd");
}

export function formatCheckinLocalDateLabel(
  localDate: string,
  timezone?: string | null,
): string {
  const safeTimezone = resolveCheckinTimezone(timezone);
  const zonedMidday = fromZonedTime(`${localDate}T12:00:00`, safeTimezone);
  return formatInTimeZone(zonedMidday, safeTimezone, "EEEE, d MMM yyyy", {
    locale: idLocale,
  });
}

function getShortTimezoneTag(timezone: string, referenceDate: Date): string {
  if (timezone === "Asia/Jakarta") return "WIB";
  if (timezone === "Asia/Makassar") return "WITA";
  if (timezone === "Asia/Jayapura") return "WIT";
  return formatInTimeZone(referenceDate, timezone, "zzz");
}

export function formatCheckinUpdatedAtLabel(
  updatedAtIso: string,
  timezone?: string | null,
): string {
  const safeTimezone = resolveCheckinTimezone(timezone);
  const updatedAtDate = new Date(updatedAtIso);
  const formatted = formatInTimeZone(
    updatedAtDate,
    safeTimezone,
    "d MMM yyyy, HH.mm",
    { locale: idLocale },
  );
  const tag = getShortTimezoneTag(safeTimezone, updatedAtDate);
  return `${formatted} ${tag}`;
}

export function formatScaleValueLabel(
  metric: ScaleMetricKey,
  value: number | null,
): string {
  if (value === null || value < 1 || value > 5) {
    return CHECKIN_SKIPPED_LABEL;
  }
  const rounded = value as 1 | 2 | 3 | 4 | 5;
  const levelLabel = SCALE_METRIC_CONFIGS[metric].levelLabels[rounded];
  return `${rounded} dari 5 (${levelLabel})`;
}

export function formatMoodValueLabel(mood: MoodLevel | null): string {
  if (!mood) return CHECKIN_SKIPPED_LABEL;
  return MOOD_LABELS[mood] ?? CHECKIN_SKIPPED_LABEL;
}

export function formatSleepMinutesDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours > 0 && remaining > 0) return `${hours}j ${remaining}m`;
  if (hours > 0) return `${hours}j 0m`;
  return `${remaining}m`;
}

export function formatSleepSummaryLabel(sleepMinutes: number | null): string {
  if (sleepMinutes === null) return CHECKIN_SKIPPED_LABEL;
  return `${sleepMinutes} menit (${formatSleepMinutesDuration(sleepMinutes)})`;
}
