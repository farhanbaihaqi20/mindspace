import { formatInTimeZone } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import {
  DEFAULT_FOCUS_PREFERENCE,
  DEFAULT_TIMEZONE,
  isValidIanaTimezone,
} from "@/lib/profile/constants";
import type {
  FocusPhase,
  FocusSessionRow,
  FocusSessionStatus,
} from "@/types/database";

export const FOCUS_SESSION_SELECT_COLUMNS =
  "id, user_id, task_id, plan_item_id, status, phase, started_at, ended_at, planned_seconds, actual_seconds, paused_seconds, created_at, updated_at";

export const FOCUS_MIN_MINUTES = 25;
export const FOCUS_MAX_MINUTES = 50;
export const FOCUS_DEFAULT_MINUTES = DEFAULT_FOCUS_PREFERENCE; // 45
export const FOCUS_PRESET_MINUTES = [25, 45, 50] as const;

export const BREAK_MIN_MINUTES = 5;
export const BREAK_MAX_MINUTES = 10;
export const BREAK_DEFAULT_MINUTES = 5;
export const BREAK_PRESET_MINUTES = [5, 10] as const;

export const FOCUS_HISTORY_LIMIT = 20;

export const FOCUS_PHASE_LABELS: Record<FocusPhase, string> = {
  focus: "Fase Fokus",
  break: "Fase Pemulihan",
};

export const FOCUS_PHASE_BADGE_LABELS: Record<FocusPhase, string> = {
  focus: "Fokus",
  break: "Pemulihan",
};

export const FOCUS_STATUS_LABELS: Record<FocusSessionStatus, string> = {
  ready: "Siap",
  running: "Berjalan",
  paused: "Dijeda",
  completed: "Selesai",
  cancelled: "Dihentikan",
  interrupted: "Terputus",
};

export function resolveFocusTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function resolveDefaultFocusMinutes(
  focusPreference?: number | null,
): number {
  if (
    typeof focusPreference === "number" &&
    Number.isInteger(focusPreference) &&
    focusPreference >= FOCUS_MIN_MINUTES &&
    focusPreference <= FOCUS_MAX_MINUTES
  ) {
    return focusPreference;
  }
  return FOCUS_DEFAULT_MINUTES;
}

export function getFocusTodayDate(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveFocusTimezone(timezone);
  return formatInTimeZone(referenceDate, safeTz, "yyyy-MM-dd");
}

export function getFocusShortTimezoneTag(
  timezone: string,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveFocusTimezone(timezone);
  if (safeTz === "Asia/Jakarta") return "WIB";
  if (safeTz === "Asia/Makassar") return "WITA";
  if (safeTz === "Asia/Jayapura") return "WIT";
  return formatInTimeZone(referenceDate, safeTz, "zzz");
}

/**
 * Computes elapsed active seconds strictly from persisted server timestamps.
 * Pause intervals are excluded via `paused_seconds` (when running) or frozen
 * at `actual_seconds` (when paused).
 */
export function computeSessionElapsedSeconds(
  session: Pick<
    FocusSessionRow,
    | "status"
    | "started_at"
    | "planned_seconds"
    | "actual_seconds"
    | "paused_seconds"
  >,
  nowMs: number = Date.now(),
): number {
  if (session.status === "ready") {
    return 0;
  }

  if (
    session.status === "completed" ||
    session.status === "cancelled" ||
    session.status === "interrupted"
  ) {
    return Math.max(0, session.actual_seconds);
  }

  if (session.status === "paused") {
    return Math.min(
      session.planned_seconds,
      Math.max(0, session.actual_seconds),
    );
  }

  // status === "running"
  if (!session.started_at) {
    return 0;
  }

  const startedMs = Date.parse(session.started_at);
  if (Number.isNaN(startedMs)) {
    return 0;
  }

  const wallElapsedSeconds = Math.max(
    0,
    Math.floor((nowMs - startedMs) / 1000),
  );
  const activeSeconds = Math.max(0, wallElapsedSeconds - session.paused_seconds);
  return Math.min(session.planned_seconds, activeSeconds);
}

export function computeSessionRemainingSeconds(
  session: Pick<
    FocusSessionRow,
    | "status"
    | "started_at"
    | "planned_seconds"
    | "actual_seconds"
    | "paused_seconds"
  >,
  nowMs: number = Date.now(),
): number {
  const elapsed = computeSessionElapsedSeconds(session, nowMs);
  return Math.max(0, session.planned_seconds - elapsed);
}

export function formatCountdownClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatDurationSecondsCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < 60) {
    return `${safe} dtk`;
  }
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  if (seconds === 0) {
    return `${minutes} mnt`;
  }
  return `${minutes} mnt ${seconds} dtk`;
}

export function formatMinutesRoundedSummary(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  if (minutes === 0 && safe > 0) {
    return `${safe} detik`;
  }
  return `${minutes} menit`;
}

export function formatSessionTimestamp(
  isoString: string,
  timezone?: string | null,
): string {
  const safeTz = resolveFocusTimezone(timezone);
  const dateObj = new Date(isoString);
  const formatted = formatInTimeZone(
    dateObj,
    safeTz,
    "d MMM yyyy, HH.mm",
    { locale: idLocale },
  );
  const tag = getFocusShortTimezoneTag(safeTz, dateObj);
  return `${formatted} ${tag}`;
}

export function formatSessionTimeRange(
  startedAtIso: string | null,
  endedAtIso: string | null,
  createdAtIso: string,
  timezone?: string | null,
): string {
  const safeTz = resolveFocusTimezone(timezone);
  const anchorIso = startedAtIso ?? createdAtIso;
  const anchorDate = new Date(anchorIso);
  const dayLabel = formatInTimeZone(anchorDate, safeTz, "EEE, d MMM yyyy", {
    locale: idLocale,
  });
  const startTime = formatInTimeZone(anchorDate, safeTz, "HH.mm");
  const tag = getFocusShortTimezoneTag(safeTz, anchorDate);

  if (!endedAtIso) {
    return `${dayLabel} · ${startTime} ${tag}`;
  }

  const endDate = new Date(endedAtIso);
  const startDayKey = formatInTimeZone(anchorDate, safeTz, "yyyy-MM-dd");
  const endDayKey = formatInTimeZone(endDate, safeTz, "yyyy-MM-dd");
  const endTime = formatInTimeZone(endDate, safeTz, "HH.mm");

  if (startDayKey === endDayKey) {
    return `${dayLabel} · ${startTime}–${endTime} ${tag}`;
  }

  const endFull = formatInTimeZone(endDate, safeTz, "d MMM, HH.mm", {
    locale: idLocale,
  });
  return `${dayLabel}, ${startTime} – ${endFull} ${tag}`;
}

export type FocusSessionAggregateInput = Pick<
  FocusSessionRow,
  "phase" | "status" | "actual_seconds"
>;

export type FocusR4AggregateSummary = {
  completedFocusCount: number;
  totalFocusSeconds: number;
  completedBreakCount: number;
  totalBreakSeconds: number;
};

/**
 * Shared R4 focus aggregation helper (keputusan pemilik produk 2026-12-07):
 * total focus seconds/minutes ONLY sums sessions with phase === "focus"
 * AND status === "completed". Cancelled/interrupted focus sessions and all
 * break sessions are never added to totalFocusSeconds.
 */
export function summarizeFocusSessionsR4(
  rows: ReadonlyArray<FocusSessionAggregateInput>,
): FocusR4AggregateSummary {
  let completedFocusCount = 0;
  let totalFocusSeconds = 0;
  let completedBreakCount = 0;
  let totalBreakSeconds = 0;

  for (const row of rows) {
    const safeSeconds =
      typeof row.actual_seconds === "number" &&
      Number.isFinite(row.actual_seconds) &&
      row.actual_seconds > 0
        ? Math.floor(row.actual_seconds)
        : 0;

    if (row.phase === "focus") {
      if (row.status === "completed") {
        completedFocusCount += 1;
        totalFocusSeconds += safeSeconds;
      }
    } else if (row.phase === "break") {
      if (row.status === "completed") {
        completedBreakCount += 1;
      }
      totalBreakSeconds += safeSeconds;
    }
  }

  return {
    completedFocusCount,
    totalFocusSeconds,
    completedBreakCount,
    totalBreakSeconds,
  };
}
