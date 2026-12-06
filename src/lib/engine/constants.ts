import { isValidIanaTimezone, DEFAULT_ACTIVE_HOURS, DEFAULT_FOCUS_PREFERENCE, DEFAULT_TIMEZONE } from "@/lib/profile/constants";
import type { ActiveHours, TaskDifficulty, TaskPriority } from "@/types/database";

export const ENGINE_VERSION = "1.0.0";

/**
 * Locked scoring configuration (Product Owner decision 2026-12-06, PRD Section 10.4).
 * Numeric scores are strictly internal to the engine and must never be exposed in user-facing UI.
 */
export const ENGINE_SCORING_CONFIG = {
  weights: {
    urgency: 0.6,
    priority: 0.4,
  },
  urgencyBracketsHours: [
    { maxHours: 24, score: 100, label: "deadline lewat atau dalam 24 jam" },
    { maxHours: 48, score: 85, label: "deadline dalam 24-48 jam" },
    { maxHours: 72, score: 70, label: "deadline dalam 2-3 hari" },
    { maxHours: 168, score: 50, label: "deadline dalam 3-7 hari" },
  ],
  urgencyOverflowScore: 25,
  urgencyOverflowLabel: "deadline lebih dari 7 hari lagi",
  priorityWeights: {
    urgent: 100,
    high: 80,
    normal: 50,
    low: 25,
  } satisfies Record<TaskPriority, number>,
} as const;

export const ENGINE_PRIORITY_LABELS: Record<TaskPriority, string> = {
  urgent: "mendesak",
  high: "tinggi",
  normal: "normal",
  low: "rendah",
};

export const ENGINE_DIFFICULTY_LABELS: Record<TaskDifficulty, string> = {
  easy: "ringan",
  medium: "sedang",
  hard: "tinggi",
};

/**
 * Capacity, block size, and break configuration (PRD Sections 10.5-10.6).
 */
export const ENGINE_CAPACITY_CONFIG = {
  focusBlock: {
    minMinutes: 25,
    maxMinutes: 50,
    defaultMinutes: DEFAULT_FOCUS_PREFERENCE, // 45
    minPartialPlacementMinutes: 25,
    minSplitRemainderMinutes: 15,
  },
  breakMinutes: {
    standard: 5,
    recovery: 10,
    minMinutes: 5,
    maxMinutes: 10,
  },
  wellbeingThresholds: {
    lowEnergyMax: 2,
    lowFocusMax: 2,
    highEnergyMin: 4,
    highFocusMin: 4,
    highStressMin: 4,
  },
  adaptedBlockMinutes: {
    lowEnergyOrFocus: 25,
    highStressCap: 30,
    hardTaskDefaultCap: 35,
  },
  shortTaskThresholdMinutes: 30,
} as const;

export const ENGINE_FALLBACK_COPY = {
  noCheckin:
    "Rekomendasi tidak memakai check-in hari ini; menggunakan preferensi ritme dasar.",
  partialEmptyCheckinPrefix: "Catatan check-in",
  partialEmptyCheckinSuffix:
    "tidak memuat skor energi, fokus, atau stres; menggunakan preferensi ritme dasar.",
  historicalCheckinPrefix: "Menggunakan catatan check-in tanggal",
  historicalCheckinSuffix: "(bukan check-in hari ini).",
  currentCheckinPrefix: "Menggunakan catatan check-in hari ini",
} as const;

export const ENGINE_DEFAULTS = {
  timezone: DEFAULT_TIMEZONE,
  focusPreference: DEFAULT_FOCUS_PREFERENCE,
  activeHours: DEFAULT_ACTIVE_HOURS,
} as const;

export function resolveEngineTimezone(timezone?: string | null): {
  timezone: string;
  fallbackUsed: boolean;
} {
  const trimmed = timezone?.trim() ?? "";
  if (trimmed && isValidIanaTimezone(trimmed)) {
    return { timezone: trimmed, fallbackUsed: false };
  }
  return { timezone: ENGINE_DEFAULTS.timezone, fallbackUsed: true };
}

export function resolveEngineFocusPreference(focusPreference?: number | null): {
  minutes: number;
  fallbackUsed: boolean;
} {
  if (
    typeof focusPreference === "number" &&
    Number.isFinite(focusPreference) &&
    focusPreference > 0
  ) {
    const clamped = Math.min(
      ENGINE_CAPACITY_CONFIG.focusBlock.maxMinutes,
      Math.max(
        ENGINE_CAPACITY_CONFIG.focusBlock.minMinutes,
        Math.round(focusPreference),
      ),
    );
    return { minutes: clamped, fallbackUsed: false };
  }

  return {
    minutes: ENGINE_DEFAULTS.focusPreference,
    fallbackUsed: true,
  };
}

export function resolveEngineActiveHours(activeHours?: ActiveHours | null): {
  activeHours: ActiveHours;
  fallbackUsed: boolean;
} {
  const timeRegex = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (
    activeHours &&
    typeof activeHours.start === "string" &&
    typeof activeHours.end === "string" &&
    timeRegex.test(activeHours.start) &&
    timeRegex.test(activeHours.end) &&
    activeHours.end > activeHours.start
  ) {
    return { activeHours, fallbackUsed: false };
  }

  return {
    activeHours: ENGINE_DEFAULTS.activeHours,
    fallbackUsed: true,
  };
}
