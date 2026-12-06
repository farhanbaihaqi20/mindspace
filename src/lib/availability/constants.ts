import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import { DEFAULT_TIMEZONE, isValidIanaTimezone } from "@/lib/profile/constants";
import type { AvailabilityBlockRow } from "@/types/database";

export const AVAILABILITY_SELECT_COLUMNS =
  "id, user_id, starts_at, ends_at, label, source, created_at, updated_at";

export const AVAILABILITY_MANUAL_SOURCE = "manual";

export function resolveAvailabilityTimezone(timezone?: string | null): string {
  const trimmed = timezone?.trim() ?? "";
  return trimmed && isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function localDateTimeInputToUtcIso(
  localDateTime: string,
  timezone: string,
): string {
  const safeTz = resolveAvailabilityTimezone(timezone);
  return fromZonedTime(localDateTime, safeTz).toISOString();
}

export function utcIsoToLocalDateTimeInput(
  utcIso: string,
  timezone: string,
): string {
  const safeTz = resolveAvailabilityTimezone(timezone);
  return formatInTimeZone(new Date(utcIso), safeTz, "yyyy-MM-dd'T'HH:mm");
}

export function formatAvailabilityRangeLabel(
  startsAtIso: string,
  endsAtIso: string,
  timezone: string,
): string {
  const safeTz = resolveAvailabilityTimezone(timezone);
  const startDate = new Date(startsAtIso);
  const endDate = new Date(endsAtIso);

  const startDayKey = formatInTimeZone(startDate, safeTz, "yyyy-MM-dd");
  const endDayKey = formatInTimeZone(endDate, safeTz, "yyyy-MM-dd");

  if (startDayKey === endDayKey) {
    const dayLabel = formatInTimeZone(startDate, safeTz, "EEE, d MMM yyyy", {
      locale: idLocale,
    });
    const startTime = formatInTimeZone(startDate, safeTz, "HH.mm");
    const endTime = formatInTimeZone(endDate, safeTz, "HH.mm");
    return `${dayLabel} · ${startTime}-${endTime}`;
  }

  const startFull = formatInTimeZone(
    startDate,
    safeTz,
    "EEE, d MMM yyyy, HH.mm",
    { locale: idLocale },
  );
  const endFull = formatInTimeZone(
    endDate,
    safeTz,
    "EEE, d MMM yyyy, HH.mm",
    { locale: idLocale },
  );
  return `${startFull} – ${endFull}`;
}

export function formatAvailabilityDurationLabel(
  startsAtIso: string,
  endsAtIso: string,
): string {
  const diffMinutes = Math.max(
    0,
    Math.round(
      (new Date(endsAtIso).getTime() - new Date(startsAtIso).getTime()) / 60000,
    ),
  );
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;

  if (hours > 0 && minutes > 0) return `${hours} jam ${minutes} menit`;
  if (hours > 0) return `${hours} jam`;
  return `${minutes} menit`;
}

export function formatAvailabilityCollisionMessage(
  conflictingBlock: Pick<AvailabilityBlockRow, "starts_at" | "ends_at" | "label">,
  timezone: string,
): string {
  const rangeText = formatAvailabilityRangeLabel(
    conflictingBlock.starts_at,
    conflictingBlock.ends_at,
    timezone,
  );
  const label = conflictingBlock.label?.trim();
  if (label) {
    return `Waktu bertabrakan dengan blok "${label}" (${rangeText}).`;
  }
  return `Waktu bertabrakan dengan blok pada ${rangeText}.`;
}

export function getAvailabilityShortTimezoneTag(
  timezone: string,
  referenceDate: Date = new Date(),
): string {
  const safeTz = resolveAvailabilityTimezone(timezone);
  if (safeTz === "Asia/Jakarta") return "WIB";
  if (safeTz === "Asia/Makassar") return "WITA";
  if (safeTz === "Asia/Jayapura") return "WIT";
  return formatInTimeZone(referenceDate, safeTz, "zzz");
}

/**
 * Adds 2 hours to a HH:mm string, capped at 23:59 on the same day.
 */
export function addTwoHoursCappedAtSameDay(startTime: string): string {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    return startTime;
  }
  const [hours, minutes] = startTime.split(":").map(Number);
  const totalMinutes = Math.min(23 * 60 + 59, hours * 60 + minutes + 120);
  const nextHours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const nextMinutes = String(totalMinutes % 60).padStart(2, "0");
  return `${nextHours}:${nextMinutes}`;
}

export function formatAvailabilityLivePreview(params: {
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
}): string | null {
  const { date, startTime, endTime, timezone } = params;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
    endTime <= startTime
  ) {
    return null;
  }

  try {
    const safeTz = resolveAvailabilityTimezone(timezone);
    const startsAtIso = localDateTimeInputToUtcIso(`${date}T${startTime}`, safeTz);
    const endsAtIso = localDateTimeInputToUtcIso(`${date}T${endTime}`, safeTz);
    if (Date.parse(endsAtIso) <= Date.parse(startsAtIso)) {
      return null;
    }

    const durationLabel = formatAvailabilityDurationLabel(startsAtIso, endsAtIso);
    const zonedMidday = fromZonedTime(`${date}T12:00:00`, safeTz);
    const dayDateLabel = formatInTimeZone(
      zonedMidday,
      safeTz,
      "EEEE, d MMM yyyy",
      { locale: idLocale },
    );
    const startDot = startTime.replace(":", ".");
    const endDot = endTime.replace(":", ".");
    const tzTag = getAvailabilityShortTimezoneTag(safeTz, new Date(startsAtIso));

    return `Durasi: ${durationLabel} · ${dayDateLabel} · ${startDot}-${endDot} ${tzTag}`;
  } catch {
    return null;
  }
}
