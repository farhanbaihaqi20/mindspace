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
