"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

/**
 * Pemilih tanggal/jam custom bertema penuh (token DESIGN.md), pengganti
 * input native date/time/datetime-local yang popup-nya biru bawaan browser.
 * Komponen hanya memilih string lokal yang sama persis seperti input native
 * sebelumnya ("yyyy-MM-dd", "HH:mm", "yyyy-MM-ddTHH:mm"); konversi zona
 * waktu tetap di pemanggil lewat date-fns-tz, tidak diubah di sini.
 */

export const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const MONTH_NAMES_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export const DAY_NAMES_ID = [
  "Min",
  "Sen",
  "Sel",
  "Rab",
  "Kam",
  "Jum",
  "Sab",
] as const;

export type CalendarDateParts = { year: number; month: number; day: number };

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function daysInMonth(year: number, month: number): number {
  // month 1-12; hari ke-0 bulan berikutnya = hari terakhir bulan ini.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseDateValue(
  value: string | null | undefined,
): CalendarDateParts | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function formatDateValue(parts: CalendarDateParts): string {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function formatDateLabel(value: string | null | undefined): string {
  const parts = parseDateValue(value);
  if (!parts) return "";
  return `${parts.day} ${MONTH_NAMES_SHORT_ID[parts.month - 1]} ${parts.year}`;
}

export function addDaysToDateValue(value: string, days: number): string {
  const parts = parseDateValue(value);
  if (!parts) return value;
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateValue({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

export function addMonthsToYearMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

export type CalendarCell = {
  value: string;
  day: number;
  inCurrentMonth: boolean;
};

/** 42 sel (6 minggu) mulai Minggu, termasuk ekor bulan sebelum/sesudah. */
export function buildCalendarCells(
  year: number,
  month: number,
): CalendarCell[] {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const startValue = addDaysToDateValue(
    formatDateValue({ year, month, day: 1 }),
    -firstWeekday,
  );
  return Array.from({ length: 42 }, (_, index) => {
    const value = addDaysToDateValue(startValue, index);
    const parts = parseDateValue(value);
    return {
      value,
      day: parts?.day ?? 0,
      inCurrentMonth: parts?.year === year && parts?.month === month,
    };
  });
}

export function parseTimeValue(
  value: string | null | undefined,
): { hour: number; minute: number } | null {
  if (!value) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function formatTimeValue(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

export function formatTimeLabel(value: string | null | undefined): string {
  const parts = parseTimeValue(value);
  if (!parts) return "";
  return `${pad2(parts.hour)}.${pad2(parts.minute)}`;
}

export function parseDateTimeValue(value: string | null | undefined): {
  date: string;
  time: string;
} | null {
  if (!value) return null;
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value.trim());
  if (!match) return null;
  if (!parseDateValue(match[1]) || !parseTimeValue(match[2])) return null;
  return { date: match[1], time: match[2] };
}

export function joinDateTimeValue(date: string, time: string): string {
  return `${date}T${time}`;
}

function todayDateValue(): string {
  const now = new Date();
  return formatDateValue({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

type PickerCommonProps = {
  id?: string;
  name?: string;
  value?: string | null;
  onValueChange?: (value: string) => void;
  onBlur?: React.FocusEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  wrapperClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const triggerClassName =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-control border border-border bg-surface pr-3 pl-4 text-left text-[14px] leading-[22px] font-normal text-ink transition-colors outline-none select-none hover:border-primary/50 hover:bg-tint/30 focus-visible:border-[1.5px] focus-visible:border-primary/75 focus-visible:ring-2 focus-visible:ring-primary/20 data-[popup-open]:border-primary/75 data-[popup-open]:ring-2 data-[popup-open]:ring-primary/20 aria-invalid:border-[1.5px] aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:opacity-60";

const popupClassName =
  "origin-[var(--transform-origin)] rounded-card border border-border bg-surface text-ink shadow-lg shadow-ink/10 transition-[opacity,transform] duration-150 outline-none data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0";

function PickerTrigger({
  id,
  disabled,
  onBlur,
  ariaLabel,
  ariaInvalid,
  ariaDescribedBy,
  className,
  icon,
  label,
  placeholder,
  triggerRef,
}: {
  id?: string;
  disabled?: boolean;
  onBlur?: React.FocusEventHandler<HTMLButtonElement>;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
  icon: string;
  label: string;
  placeholder: string;
  triggerRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <Popover.Trigger
      ref={triggerRef}
      id={id}
      type="button"
      disabled={disabled}
      onBlur={onBlur}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      aria-describedby={ariaDescribedBy}
      className={cn(triggerClassName, className)}
    >
      <span className={cn("min-w-0 flex-1 truncate", !label && "text-muted")}>
        {label || placeholder}
      </span>
      <MaterialIcon name={icon} size={20} className="text-muted" />
    </Popover.Trigger>
  );
}

function CalendarGrid({
  idPrefix,
  selectedValue,
  viewYear,
  viewMonth,
  onViewChange,
  onSelect,
}: {
  idPrefix: string;
  selectedValue: string;
  viewYear: number;
  viewMonth: number;
  onViewChange: (year: number, month: number) => void;
  onSelect: (value: string) => void;
}) {
  const today = todayDateValue();
  const [focusedOverride, setFocusedValue] = React.useState<string | null>(
    null,
  );
  // Fokus roving mengikuti tanggal terpilih (atau hari ini) di bulan yang
  // ditampilkan, kecuali pengguna sudah menggerakkannya dengan keyboard.
  const anchor = parseDateValue(selectedValue) ?? parseDateValue(today);
  const overrideParts = parseDateValue(focusedOverride);
  const focusedValue =
    overrideParts &&
    overrideParts.year === viewYear &&
    overrideParts.month === viewMonth
      ? (focusedOverride as string)
      : anchor && anchor.year === viewYear && anchor.month === viewMonth
        ? formatDateValue(anchor)
        : formatDateValue({ year: viewYear, month: viewMonth, day: 1 });

  const cells = buildCalendarCells(viewYear, viewMonth);

  function moveFocus(nextValue: string) {
    setFocusedValue(nextValue);
    const parts = parseDateValue(nextValue);
    if (parts && (parts.year !== viewYear || parts.month !== viewMonth)) {
      onViewChange(parts.year, parts.month);
    }
    requestAnimationFrame(() => {
      document
        .getElementById(`${idPrefix}-day-${nextValue}`)
        ?.focus({ preventScroll: true });
    });
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    cellValue: string,
  ) {
    const deltaByKey: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    if (event.key in deltaByKey) {
      event.preventDefault();
      moveFocus(addDaysToDateValue(cellValue, deltaByKey[event.key]));
      return;
    }
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      const parts = parseDateValue(cellValue);
      if (!parts) return;
      const next = addMonthsToYearMonth(
        parts.year,
        parts.month,
        event.key === "PageUp" ? -1 : 1,
      );
      const day = Math.min(parts.day, daysInMonth(next.year, next.month));
      moveFocus(formatDateValue({ ...next, day }));
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const parts = parseDateValue(cellValue);
      if (!parts) return;
      const weekday = new Date(
        Date.UTC(parts.year, parts.month - 1, parts.day),
      ).getUTCDay();
      moveFocus(
        addDaysToDateValue(cellValue, event.key === "Home" ? -weekday : 6 - weekday),
      );
    }
  }

  const prevMonth = addMonthsToYearMonth(viewYear, viewMonth, -1);
  const nextMonth = addMonthsToYearMonth(viewYear, viewMonth, 1);

  return (
    <div className="w-[280px] max-w-full p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[14px] leading-[22px] font-semibold text-ink">
          {MONTH_NAMES_ID[viewMonth - 1]} {viewYear}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Bulan sebelumnya, ${MONTH_NAMES_ID[prevMonth.month - 1]} ${prevMonth.year}`}
            onClick={() => onViewChange(prevMonth.year, prevMonth.month)}
            className="flex size-9 cursor-pointer items-center justify-center rounded-control text-muted transition-colors outline-none hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <MaterialIcon name="chevron_left" size={20} />
          </button>
          <button
            type="button"
            aria-label={`Bulan berikutnya, ${MONTH_NAMES_ID[nextMonth.month - 1]} ${nextMonth.year}`}
            onClick={() => onViewChange(nextMonth.year, nextMonth.month)}
            className="flex size-9 cursor-pointer items-center justify-center rounded-control text-muted transition-colors outline-none hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <MaterialIcon name="chevron_right" size={20} />
          </button>
        </div>
      </div>
      <div
        role="grid"
        aria-label={`Kalender ${MONTH_NAMES_ID[viewMonth - 1]} ${viewYear}`}
        className="grid grid-cols-7 gap-0.5"
      >
        {DAY_NAMES_ID.map((dayName) => (
          <span
            key={dayName}
            aria-hidden="true"
            className="flex h-8 items-center justify-center text-[12px] leading-4 font-medium text-muted"
          >
            {dayName}
          </span>
        ))}
        {cells.map((cell) => {
          const isSelected = cell.value === selectedValue;
          const isToday = cell.value === today;
          return (
            <button
              key={cell.value}
              id={`${idPrefix}-day-${cell.value}`}
              type="button"
              role="gridcell"
              aria-selected={isSelected}
              aria-label={formatDateLabel(cell.value)}
              aria-current={isToday ? "date" : undefined}
              tabIndex={cell.value === focusedValue ? 0 : -1}
              onClick={() => onSelect(cell.value)}
              onFocus={() => setFocusedValue(cell.value)}
              onKeyDown={(event) => handleKeyDown(event, cell.value)}
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center rounded-control text-[14px] leading-[22px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                isSelected
                  ? "bg-primary font-semibold text-primary-foreground hover:bg-primary"
                  : cn(
                      "hover:bg-tint",
                      cell.inCurrentMonth ? "text-ink" : "text-muted/60",
                      isToday && "font-semibold text-primary ring-1 ring-primary/50",
                    ),
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TimeColumns({
  idPrefix,
  value,
  onSelect,
  className,
}: {
  idPrefix: string;
  value: string;
  onSelect: (value: string) => void;
  className?: string;
}) {
  const parsed = parseTimeValue(value) ?? { hour: 9, minute: 0 };
  const hourListRef = React.useRef<HTMLDivElement | null>(null);
  const minuteListRef = React.useRef<HTMLDivElement | null>(null);
  const [focusedHour, setFocusedHour] = React.useState(parsed.hour);
  const [focusedMinute, setFocusedMinute] = React.useState(parsed.minute);

  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      hourListRef.current
        ?.querySelector<HTMLElement>(`[data-time-hour="${parsed.hour}"]`)
        ?.scrollIntoView({ block: "center" });
      minuteListRef.current
        ?.querySelector<HTMLElement>(`[data-time-minute="${parsed.minute}"]`)
        ?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
    // Hanya saat popup pertama tampil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleColumnKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    kind: "hour" | "minute",
    current: number,
  ) {
    const max = kind === "hour" ? 23 : 59;
    let next: number | null = null;
    if (event.key === "ArrowDown") next = Math.min(max, current + 1);
    if (event.key === "ArrowUp") next = Math.max(0, current - 1);
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = max;
    if (event.key === "PageDown") next = Math.min(max, current + 10);
    if (event.key === "PageUp") next = Math.max(0, current - 10);
    if (next === null) return;
    event.preventDefault();
    if (kind === "hour") setFocusedHour(next);
    else setFocusedMinute(next);
    requestAnimationFrame(() => {
      document
        .getElementById(`${idPrefix}-${kind}-${next}`)
        ?.focus({ preventScroll: true });
      document
        .getElementById(`${idPrefix}-${kind}-${next}`)
        ?.scrollIntoView({ block: "nearest" });
    });
  }

  const columnClassName =
    "flex max-h-full flex-col gap-0.5 overflow-y-auto p-1.5 [scrollbar-color:var(--ms-border)_transparent] [scrollbar-width:thin]";
  const itemClassName = (isSelected: boolean) =>
    cn(
      "flex min-h-10 w-14 shrink-0 cursor-pointer items-center justify-center rounded-badge text-[14px] leading-[22px] tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
      isSelected
        ? "bg-primary font-semibold text-primary-foreground hover:bg-primary"
        : "text-ink hover:bg-tint",
    );

  return (
    <div className={cn("flex items-stretch", className)}>
      <div
        ref={hourListRef}
        role="listbox"
        aria-label="Jam"
        className={columnClassName}
      >
        {Array.from({ length: 24 }, (_, hour) => (
          <button
            key={hour}
            id={`${idPrefix}-hour-${hour}`}
            data-time-hour={hour}
            type="button"
            role="option"
            aria-selected={hour === parsed.hour}
            tabIndex={hour === focusedHour ? 0 : -1}
            onClick={() => onSelect(formatTimeValue(hour, parsed.minute))}
            onFocus={() => setFocusedHour(hour)}
            onKeyDown={(event) => handleColumnKeyDown(event, "hour", hour)}
            className={itemClassName(hour === parsed.hour)}
          >
            {pad2(hour)}
          </button>
        ))}
      </div>
      <div aria-hidden="true" className="w-px bg-border" />
      <div
        ref={minuteListRef}
        role="listbox"
        aria-label="Menit"
        className={columnClassName}
      >
        {Array.from({ length: 60 }, (_, minute) => (
          <button
            key={minute}
            id={`${idPrefix}-minute-${minute}`}
            data-time-minute={minute}
            type="button"
            role="option"
            aria-selected={minute === parsed.minute}
            tabIndex={minute === focusedMinute ? 0 : -1}
            onClick={() => onSelect(formatTimeValue(parsed.hour, minute))}
            onFocus={() => setFocusedMinute(minute)}
            onKeyDown={(event) =>
              handleColumnKeyDown(event, "minute", minute)
            }
            className={itemClassName(minute === parsed.minute)}
          >
            {pad2(minute)}
          </button>
        ))}
      </div>
    </div>
  );
}

function usePickerId(id: string | undefined): string {
  const generated = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return id ?? `picker-${generated}`;
}

const DatePicker = React.forwardRef<HTMLButtonElement, PickerCommonProps>(
  (
    {
      id,
      name,
      value,
      onValueChange,
      onBlur,
      disabled,
      placeholder = "Pilih tanggal",
      className,
      wrapperClassName,
      "aria-label": ariaLabel,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
    },
    ref,
  ) => {
    const pickerId = usePickerId(id);
    const [open, setOpen] = React.useState(false);
    const anchor =
      parseDateValue(value) ?? parseDateValue(todayDateValue());
    const [view, setView] = React.useState({
      year: anchor?.year ?? 2026,
      month: anchor?.month ?? 1,
    });

    function handleOpenChange(nextOpen: boolean) {
      if (nextOpen) {
        const nextAnchor =
          parseDateValue(value) ?? parseDateValue(todayDateValue());
        if (nextAnchor) {
          setView({ year: nextAnchor.year, month: nextAnchor.month });
        }
      }
      setOpen(nextOpen);
    }

    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        {name ? (
          <input type="hidden" name={name} value={value ?? ""} readOnly />
        ) : null}
        <Popover.Root open={open} onOpenChange={handleOpenChange}>
          <PickerTrigger
            id={pickerId}
            disabled={disabled}
            onBlur={onBlur}
            ariaLabel={ariaLabel}
            ariaInvalid={ariaInvalid}
            ariaDescribedBy={ariaDescribedBy}
            className={className}
            icon="calendar_month"
            label={formatDateLabel(value)}
            placeholder={placeholder}
            triggerRef={ref}
          />
          <Popover.Portal>
            <Popover.Positioner
              side="bottom"
              align="start"
              sideOffset={4}
              collisionPadding={8}
              className="z-[60] outline-none"
            >
              <Popover.Popup
                data-slot="date-picker-popup"
                aria-label="Pilih tanggal"
                className={cn(popupClassName, "max-w-[calc(100vw-2rem)]")}
              >
                <CalendarGrid
                  idPrefix={pickerId}
                  selectedValue={value ?? ""}
                  viewYear={view.year}
                  viewMonth={view.month}
                  onViewChange={(year, month) => setView({ year, month })}
                  onSelect={(nextValue) => {
                    onValueChange?.(nextValue);
                    setOpen(false);
                  }}
                />
                <div className="flex items-center justify-between border-t border-border px-4 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      onValueChange?.(todayDateValue());
                      setOpen(false);
                    }}
                    className="min-h-9 cursor-pointer rounded-control px-2 text-[14px] leading-[22px] font-medium text-primary transition-colors outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary/30"
                  >
                    Hari ini
                  </button>
                  <span className="text-[12px] leading-4 text-muted">
                    {formatDateLabel(value) || placeholder}
                  </span>
                </div>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
);
DatePicker.displayName = "DatePicker";

const TimePicker = React.forwardRef<HTMLButtonElement, PickerCommonProps>(
  (
    {
      id,
      name,
      value,
      onValueChange,
      onBlur,
      disabled,
      placeholder = "Pilih jam",
      className,
      wrapperClassName,
      "aria-label": ariaLabel,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
    },
    ref,
  ) => {
    const pickerId = usePickerId(id);
    const [open, setOpen] = React.useState(false);

    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        {name ? (
          <input type="hidden" name={name} value={value ?? ""} readOnly />
        ) : null}
        <Popover.Root open={open} onOpenChange={setOpen}>
          <PickerTrigger
            id={pickerId}
            disabled={disabled}
            onBlur={onBlur}
            ariaLabel={ariaLabel}
            ariaInvalid={ariaInvalid}
            ariaDescribedBy={ariaDescribedBy}
            className={className}
            icon="schedule"
            label={formatTimeLabel(value)}
            placeholder={placeholder}
            triggerRef={ref}
          />
          <Popover.Portal>
            <Popover.Positioner
              side="bottom"
              align="start"
              sideOffset={4}
              collisionPadding={8}
              className="z-[60] outline-none"
            >
              <Popover.Popup
                data-slot="time-picker-popup"
                aria-label="Pilih jam"
                className={cn(
                  popupClassName,
                  "max-w-[calc(100vw-2rem)] overflow-hidden",
                )}
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-2">
                  <span className="text-[12px] leading-4 font-medium text-muted">
                    Jam
                  </span>
                  <span className="text-[12px] leading-4 font-medium text-muted">
                    Menit
                  </span>
                </div>
                {open ? (
                  <TimeColumns
                    idPrefix={pickerId}
                    value={value ?? ""}
                    onSelect={(nextValue) => onValueChange?.(nextValue)}
                    className="h-[264px]"
                  />
                ) : null}
                <div className="flex items-center justify-between border-t border-border px-4 py-2">
                  <span className="text-[14px] leading-[22px] font-medium text-ink tabular-nums">
                    {formatTimeLabel(value) || placeholder}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-h-9 cursor-pointer rounded-control bg-primary px-3 text-[14px] leading-[22px] font-medium text-primary-foreground transition-colors outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-primary/30"
                  >
                    Selesai
                  </button>
                </div>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
);
TimePicker.displayName = "TimePicker";

const DateTimePicker = React.forwardRef<
  HTMLButtonElement,
  PickerCommonProps
>(
  (
    {
      id,
      name,
      value,
      onValueChange,
      onBlur,
      disabled,
      placeholder = "Pilih tanggal dan jam",
      className,
      wrapperClassName,
      "aria-label": ariaLabel,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
    },
    ref,
  ) => {
    const pickerId = usePickerId(id);
    const [open, setOpen] = React.useState(false);
    const parsed = parseDateTimeValue(value);
    const draftDate = parsed?.date ?? todayDateValue();
    const draftTime = parsed?.time ?? "09:00";
    const anchor = parseDateValue(draftDate);
    const [view, setView] = React.useState({
      year: anchor?.year ?? 2026,
      month: anchor?.month ?? 1,
    });

    function handleOpenChange(nextOpen: boolean) {
      if (nextOpen) {
        const nextAnchor = parseDateValue(
          parseDateTimeValue(value)?.date ?? todayDateValue(),
        );
        if (nextAnchor) {
          setView({ year: nextAnchor.year, month: nextAnchor.month });
        }
      }
      setOpen(nextOpen);
    }

    const label = parsed
      ? `${formatDateLabel(parsed.date)} · ${formatTimeLabel(parsed.time)}`
      : "";

    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        {name ? (
          <input type="hidden" name={name} value={value ?? ""} readOnly />
        ) : null}
        <Popover.Root open={open} onOpenChange={handleOpenChange}>
          <PickerTrigger
            id={pickerId}
            disabled={disabled}
            onBlur={onBlur}
            ariaLabel={ariaLabel}
            ariaInvalid={ariaInvalid}
            ariaDescribedBy={ariaDescribedBy}
            className={className}
            icon="calendar_month"
            label={label}
            placeholder={placeholder}
            triggerRef={ref}
          />
          <Popover.Portal>
            <Popover.Positioner
              side="bottom"
              align="start"
              sideOffset={4}
              collisionPadding={8}
              className="z-[60] outline-none"
            >
              <Popover.Popup
                data-slot="date-time-picker-popup"
                aria-label="Pilih tanggal dan jam"
                className={cn(
                  popupClassName,
                  "max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto",
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-stretch">
                  <CalendarGrid
                    idPrefix={pickerId}
                    selectedValue={draftDate}
                    viewYear={view.year}
                    viewMonth={view.month}
                    onViewChange={(year, month) => setView({ year, month })}
                    onSelect={(nextDate) =>
                      onValueChange?.(joinDateTimeValue(nextDate, draftTime))
                    }
                  />
                  <div
                    aria-hidden="true"
                    className="h-px bg-border sm:h-auto sm:w-px"
                  />
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between px-4 pt-3 pb-1 sm:pt-4">
                      <span className="text-[12px] leading-4 font-medium text-muted">
                        Jam
                      </span>
                      <span className="text-[12px] leading-4 font-medium text-muted">
                        Menit
                      </span>
                    </div>
                    {open ? (
                      <TimeColumns
                        idPrefix={pickerId}
                        value={draftTime}
                        onSelect={(nextTime) =>
                          onValueChange?.(
                            joinDateTimeValue(draftDate, nextTime),
                          )
                        }
                        className="h-[200px] sm:h-auto sm:flex-1"
                      />
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      onValueChange?.(
                        joinDateTimeValue(todayDateValue(), draftTime),
                      )
                    }
                    className="min-h-9 cursor-pointer rounded-control px-2 text-[14px] leading-[22px] font-medium text-primary transition-colors outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-primary/30"
                  >
                    Hari ini
                  </button>
                  <span className="min-w-0 truncate text-[12px] leading-4 text-muted">
                    {label || placeholder}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-h-9 shrink-0 cursor-pointer rounded-control bg-primary px-3 text-[14px] leading-[22px] font-medium text-primary-foreground transition-colors outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-primary/30"
                  >
                    Selesai
                  </button>
                </div>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    );
  },
);
DateTimePicker.displayName = "DateTimePicker";

export { DatePicker, TimePicker, DateTimePicker };
