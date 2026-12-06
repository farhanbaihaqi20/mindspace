import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import type {
  TaskCategory,
  TaskDifficulty,
  TaskPriority,
  TaskRow,
  TaskStatus,
} from "@/types/database";

export const DEFAULT_TASK_TIMEZONE = "Asia/Jakarta";

export type TaskTransitionAction = "start" | "complete" | "cancel";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Belum",
  in_progress: "Berjalan",
  completed: "Selesai",
  cancelled: "Batal",
};

export const TASK_OVERDUE_LABEL = "Terlambat";

export const TASK_DIFFICULTY_OPTIONS: ReadonlyArray<{
  value: TaskDifficulty;
  label: string;
}> = [
  { value: "easy", label: "Ringan" },
  { value: "medium", label: "Sedang" },
  { value: "hard", label: "Tinggi" },
];

export const TASK_DIFFICULTY_LABELS: Record<TaskDifficulty, string> = {
  easy: "Ringan",
  medium: "Sedang",
  hard: "Tinggi",
};

export const TASK_PRIORITY_OPTIONS: ReadonlyArray<{
  value: TaskPriority;
  label: string;
}> = [
  { value: "low", label: "Rendah" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "Tinggi" },
  { value: "urgent", label: "Mendesak" },
];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Rendah",
  normal: "Normal",
  high: "Tinggi",
  urgent: "Mendesak",
};

export const TASK_PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  normal: 2,
  low: 1,
};

export const TASK_CATEGORY_OPTIONS: ReadonlyArray<{
  value: TaskCategory;
  label: string;
}> = [
  { value: "academic", label: "Akademik" },
  { value: "organization", label: "Organisasi" },
  { value: "personal", label: "Pribadi" },
  { value: "other", label: "Lainnya" },
];

export const TASK_CATEGORY_LABELS: Record<TaskCategory, string> = {
  academic: "Akademik",
  organization: "Organisasi",
  personal: "Pribadi",
  other: "Lainnya",
};

export type TaskFilterValue = "all" | TaskStatus | "archived";
export type TaskSortValue = "deadline_asc" | "priority_desc" | "created_desc";

export const TASK_SORT_OPTIONS: ReadonlyArray<{
  value: TaskSortValue;
  label: string;
}> = [
  { value: "deadline_asc", label: "Tenggat Terdekat" },
  { value: "priority_desc", label: "Kepentingan Tertinggi" },
  { value: "created_desc", label: "Terbaru Dibuat" },
];

/**
 * PRD Section 8.3 task status transition table.
 * Terminal statuses (completed, cancelled) have no outgoing transitions for MVP.
 */
export const ALLOWED_TASK_TRANSITIONS: Record<
  TaskStatus,
  Partial<Record<TaskTransitionAction, TaskStatus>>
> = {
  todo: {
    start: "in_progress",
    complete: "completed",
    cancel: "cancelled",
  },
  in_progress: {
    complete: "completed",
    cancel: "cancelled",
  },
  completed: {},
  cancelled: {},
};

export function getNextTaskStatus(
  currentStatus: TaskStatus,
  action: TaskTransitionAction,
): TaskStatus | null {
  return ALLOWED_TASK_TRANSITIONS[currentStatus][action] ?? null;
}

export function isTerminalTaskStatus(status: TaskStatus): boolean {
  return status === "completed" || status === "cancelled";
}

export function resolveSafeTimezone(timezone?: string | null): string {
  const candidate = timezone?.trim() || DEFAULT_TASK_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate });
    return candidate;
  } catch {
    return DEFAULT_TASK_TIMEZONE;
  }
}

/**
 * Overdue is a derived condition for active todo/in_progress tasks whose
 * deadline_at has passed relative to current time in the user's profile timezone.
 */
export function isTaskOverdue(
  task: Pick<TaskRow, "status" | "deadline_at">,
  nowIso: string,
  timezone: string,
): boolean {
  if (task.status !== "todo" && task.status !== "in_progress") {
    return false;
  }

  const safeTz = resolveSafeTimezone(timezone);
  const zonedDeadline = toZonedTime(new Date(task.deadline_at), safeTz);
  const zonedNow = toZonedTime(new Date(nowIso), safeTz);
  return zonedDeadline.getTime() < zonedNow.getTime();
}

export function localDateTimeInputToUtcIso(
  localDateTime: string,
  timezone: string,
): string {
  const safeTz = resolveSafeTimezone(timezone);
  return fromZonedTime(localDateTime, safeTz).toISOString();
}

export function utcIsoToLocalDateTimeInput(
  utcIso: string,
  timezone: string,
): string {
  const safeTz = resolveSafeTimezone(timezone);
  return formatInTimeZone(new Date(utcIso), safeTz, "yyyy-MM-dd'T'HH:mm");
}

function getTimezoneShortTag(timezone: string, referenceDate: Date): string {
  if (timezone === "Asia/Jakarta") return "WIB";
  if (timezone === "Asia/Makassar") return "WITA";
  if (timezone === "Asia/Jayapura") return "WIT";
  return formatInTimeZone(referenceDate, timezone, "zzz");
}

function getRelativeDayPrefix(
  targetIso: string,
  nowIso: string,
  timezone: string,
): string {
  const safeTz = resolveSafeTimezone(timezone);
  const targetDate = new Date(targetIso);
  const nowDate = new Date(nowIso);

  const targetDay = formatInTimeZone(targetDate, safeTz, "yyyy-MM-dd");
  const todayDay = formatInTimeZone(nowDate, safeTz, "yyyy-MM-dd");

  const oneDayMs = 24 * 60 * 60 * 1000;
  const tomorrowDay = formatInTimeZone(
    new Date(nowDate.getTime() + oneDayMs),
    safeTz,
    "yyyy-MM-dd",
  );
  const yesterdayDay = formatInTimeZone(
    new Date(nowDate.getTime() - oneDayMs),
    safeTz,
    "yyyy-MM-dd",
  );

  if (targetDay === todayDay) return "Hari ini";
  if (targetDay === tomorrowDay) return "Besok";
  if (targetDay === yesterdayDay) return "Kemarin";

  return formatInTimeZone(targetDate, safeTz, "d MMM yyyy", {
    locale: idLocale,
  });
}

export type TaskDeadlineDayKind = "today" | "tomorrow" | "yesterday" | "other";

/**
 * Relative day bucket for a deadline, derived from the same day comparison
 * used by formatTaskDeadlineLabel so card styling and text never disagree.
 */
export function getTaskDeadlineDayKind(
  deadlineAt: string,
  nowIso: string,
  timezone: string,
): TaskDeadlineDayKind {
  const prefix = getRelativeDayPrefix(deadlineAt, nowIso, timezone);
  if (prefix === "Hari ini") return "today";
  if (prefix === "Besok") return "tomorrow";
  if (prefix === "Kemarin") return "yesterday";
  return "other";
}

export function formatTaskDeadlineLabel(
  deadlineAt: string,
  timezone: string,
  nowIso: string,
): string {
  const safeTz = resolveSafeTimezone(timezone);
  const deadlineDate = new Date(deadlineAt);
  const dayLabel = getRelativeDayPrefix(deadlineAt, nowIso, safeTz);
  const timeLabel = formatInTimeZone(deadlineDate, safeTz, "HH.mm");
  const tzTag = getTimezoneShortTag(safeTz, deadlineDate);
  return `${dayLabel}, ${timeLabel} ${tzTag}`;
}

export function formatTaskCompletedLabel(
  completedAt: string,
  timezone: string,
  nowIso: string,
): string {
  const dayLabel = getRelativeDayPrefix(completedAt, nowIso, timezone);
  if (dayLabel === "Hari ini" || dayLabel === "Kemarin") {
    return `Selesai ${dayLabel.toLowerCase()}`;
  }
  return `Selesai ${dayLabel}`;
}
