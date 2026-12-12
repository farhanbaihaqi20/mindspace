import type { ActiveHours, ProfileRow } from "@/types/database";

export const DEFAULT_TIMEZONE = "Asia/Jakarta";
export const DEFAULT_FOCUS_PREFERENCE = 45;
export const DEFAULT_ACTIVE_HOURS: ActiveHours = {
  start: "09:00",
  end: "21:00",
};

export const FOCUS_DURATION_OPTIONS: ReadonlyArray<{
  value: number;
  label: string;
}> = [
  { value: 25, label: "25 menit fokus" },
  { value: 30, label: "30 menit fokus" },
  { value: 35, label: "35 menit fokus" },
  { value: 40, label: "40 menit fokus" },
  { value: 45, label: "45 menit fokus" },
  { value: 50, label: "50 menit fokus" },
];

export const TIMEZONE_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "Asia/Jakarta", label: "Asia/Jakarta (WIB)" },
  { value: "Asia/Makassar", label: "Asia/Makassar (WITA)" },
  { value: "Asia/Jayapura", label: "Asia/Jayapura (WIT)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { value: "Asia/Kuala_Lumpur", label: "Asia/Kuala_Lumpur (MYT)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (JST)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEST/AEDT)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "America/New_York", label: "America/New_York (EST/EDT)" },
  { value: "UTC", label: "UTC" },
];

export function isValidIanaTimezone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export function formatTimezoneLabel(timezone: string): string {
  const matched = TIMEZONE_OPTIONS.find((item) => item.value === timezone);
  return matched ? matched.label : timezone;
}

export function buildTimezoneSelectOptions(
  currentTimezone?: string | null,
): Array<{ value: string; label: string }> {
  const trimmed = currentTimezone?.trim();
  if (
    trimmed &&
    isValidIanaTimezone(trimmed) &&
    !TIMEZONE_OPTIONS.some((item) => item.value === trimmed)
  ) {
    return [{ value: trimmed, label: trimmed }, ...TIMEZONE_OPTIONS];
  }
  return [...TIMEZONE_OPTIONS];
}

export function buildFocusSelectOptions(
  currentFocus?: number | null,
): Array<{ value: number; label: string }> {
  if (
    typeof currentFocus === "number" &&
    Number.isInteger(currentFocus) &&
    currentFocus >= 25 &&
    currentFocus <= 50 &&
    !FOCUS_DURATION_OPTIONS.some((item) => item.value === currentFocus)
  ) {
    return [
      ...FOCUS_DURATION_OPTIONS,
      { value: currentFocus, label: `${currentFocus} menit fokus` },
    ].sort((a, b) => a.value - b.value);
  }
  return [...FOCUS_DURATION_OPTIONS];
}

export type OnboardingStep = 1 | 2 | 3;

/**
 * Determines which onboarding step a user should resume at based on saved profile data.
 */
export function getPendingOnboardingStep(
  profile: ProfileRow | null,
): OnboardingStep {
  // Persetujuan notifikasi opsional, jadi tidak menentukan langkah.
  if (!profile || profile.consent_data_processing !== true) {
    return 1;
  }

  const hasValidFocus =
    typeof profile.focus_preference === "number" &&
    Number.isInteger(profile.focus_preference) &&
    profile.focus_preference >= 25 &&
    profile.focus_preference <= 50;

  if (
    !profile.timezone?.trim() ||
    !hasValidFocus ||
    !profile.active_hours?.start ||
    !profile.active_hours?.end
  ) {
    return 2;
  }

  return 3;
}
