import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import {
  DEFAULT_TIMEZONE,
  isValidIanaTimezone,
} from "@/lib/profile/constants";
import type { FeasibilityStatus } from "@/lib/engine/types";
import type {
  SchedulePlanStatus,
  TaskPriority,
} from "@/types/database";

export type { FeasibilityStatus };

export const SCHEDULE_PLAN_SELECT_COLUMNS =
  "id, user_id, plan_date, version, status, input_snapshot, generated_at, accepted_at, created_at, updated_at";

export const SCHEDULE_ITEM_SELECT_COLUMNS =
  "id, plan_id, task_id, starts_at, ends_at, item_type, status, reason, created_at, updated_at";

export const PLAN_STATUS_LABELS: Record<SchedulePlanStatus, string> = {
  draft: "Draft",
  accepted: "Accepted",
  rejected: "Ditolak",
  superseded: "Digantikan",
  failed: "Gagal",
};

export const FEASIBILITY_STATUS_LABELS: Record<FeasibilityStatus, string> = {
  feasible: "Feasible",
  partial: "Partial",
  infeasible: "Tidak Memadai",
};

export const PRIORITY_BADGE_LABELS: Record<TaskPriority, string> = {
  urgent: "Prioritas Mendesak",
  high: "Prioritas Tinggi",
  normal: "Prioritas Normal",
  low: "Prioritas Rendah",
};

export function resolvePlannerTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function getPlannerTodayDate(
  timezone?: string | null,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolvePlannerTimezone(timezone);
  return formatInTimeZone(referenceDate, safeTz, "yyyy-MM-dd");
}

export function getShortTimezoneTag(
  timezone: string,
  referenceDate: Date = new Date(),
): string {
  if (timezone === "Asia/Jakarta") return "WIB";
  if (timezone === "Asia/Makassar") return "WITA";
  if (timezone === "Asia/Jayapura") return "WIT";
  return formatInTimeZone(referenceDate, timezone, "zzz");
}

export function formatPlanDateLabel(
  planDate: string,
  timezone?: string | null,
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(planDate)) {
    return planDate;
  }
  const safeTz = resolvePlannerTimezone(timezone);
  const zonedMidday = fromZonedTime(`${planDate}T12:00:00`, safeTz);
  if (Number.isNaN(zonedMidday.getTime())) {
    return planDate;
  }
  return formatInTimeZone(zonedMidday, safeTz, "EEEE, d MMM yyyy", {
    locale: idLocale,
  });
}

export function formatPlanTimeOnly(
  isoString: string,
  timezone?: string | null,
): string {
  const safeTz = resolvePlannerTimezone(timezone);
  return formatInTimeZone(new Date(isoString), safeTz, "HH.mm");
}

/**
 * Audit fix A3 (2026-12-07): the deadline badge shows date + time in the
 * profile timezone ("8 Des, 09.00"), so a deadline tomorrow morning no
 * longer reads as a deadline this morning. The year is included when the
 * deadline falls in a different year than the plan item's start.
 */
export function formatPlanDeadlineLabel(
  deadlineIso: string,
  itemStartIso: string,
  timezone?: string | null,
): string {
  const safeTz = resolvePlannerTimezone(timezone);
  const deadline = new Date(deadlineIso);
  const itemStart = new Date(itemStartIso);
  const includeYear =
    formatInTimeZone(deadline, safeTz, "yyyy") !==
    formatInTimeZone(itemStart, safeTz, "yyyy");
  return formatInTimeZone(
    deadline,
    safeTz,
    includeYear ? "d MMM yyyy, HH.mm" : "d MMM, HH.mm",
    { locale: idLocale },
  );
}

export function formatPlanTimeInputValue(
  isoString: string,
  timezone?: string | null,
): string {
  const safeTz = resolvePlannerTimezone(timezone);
  return formatInTimeZone(new Date(isoString), safeTz, "HH:mm");
}

export function formatPlanTimeRange(
  startsAtIso: string,
  endsAtIso: string,
  timezone?: string | null,
): string {
  const safeTz = resolvePlannerTimezone(timezone);
  const startText = formatInTimeZone(new Date(startsAtIso), safeTz, "HH.mm");
  const endText = formatInTimeZone(new Date(endsAtIso), safeTz, "HH.mm");
  return `${startText} – ${endText}`;
}

export function getDurationMinutes(
  startsAtIso: string,
  endsAtIso: string,
): number {
  const diffMs = new Date(endsAtIso).getTime() - new Date(startsAtIso).getTime();
  return Math.max(0, Math.round(diffMs / 60_000));
}

export function formatPlanTimestampLabel(
  isoString: string,
  timezone?: string | null,
): string {
  const safeTz = resolvePlannerTimezone(timezone);
  const dateObj = new Date(isoString);
  const formatted = formatInTimeZone(
    dateObj,
    safeTz,
    "d MMM yyyy, HH.mm",
    { locale: idLocale },
  );
  const tag = getShortTimezoneTag(safeTz, dateObj);
  return `${formatted} ${tag}`;
}
