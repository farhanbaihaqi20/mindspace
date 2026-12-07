"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import {
  formatPlanDeadlineLabel,
  formatPlanTimeOnly,
  formatPlanTimeRange,
  getDurationMinutes,
  PRIORITY_BADGE_LABELS,
} from "@/lib/planner/constants";
import type { PlannerTaskMeta } from "@/lib/planner/queries";
import { cn } from "@/lib/utils";
import type { ScheduleItemRow } from "@/types/database";

type PlanRowProps = {
  item: ScheduleItemRow;
  timezone: string;
  taskMeta?: PlannerTaskMeta | null;
  canEdit?: boolean;
  onEditItem?: (item: ScheduleItemRow) => void;
};

export function PlanRow({
  item,
  timezone,
  taskMeta,
  canEdit = false,
  onEditItem,
}: PlanRowProps) {
  const [isReasonExpanded, setIsReasonExpanded] = React.useState(false);

  const isBreak = item.item_type === "break";
  const durationMinutes = getDurationMinutes(item.starts_at, item.ends_at);
  const startLabel = formatPlanTimeOnly(item.starts_at, timezone);
  const rangeLabel = formatPlanTimeRange(item.starts_at, item.ends_at, timezone);

  const activityTitle = isBreak
    ? "Istirahat / Pemulihan"
    : item.item_type === "general"
      ? "Sesi Fokus Umum"
      : (taskMeta?.title ?? "Sesi Fokus");

  const deadlineTimeLabel =
    !isBreak && taskMeta?.deadline_at
      ? `Tenggat ${formatPlanDeadlineLabel(taskMeta.deadline_at, item.starts_at, timezone)}`
      : null;

  const priorityLabel =
    !isBreak && taskMeta ? PRIORITY_BADGE_LABELS[taskMeta.priority] : null;

  if (isBreak) {
    return (
      <div
        data-slot="plan-row"
        data-item-type="break"
        className="flex flex-col gap-1.5 py-3 lg:flex-row lg:items-start lg:gap-5"
      >
        {/* Left time rail */}
        <div className="hidden w-[104px] shrink-0 flex-col lg:flex">
          <span className="text-[14px] leading-5 font-semibold text-danger tabular-nums">
            {startLabel}
          </span>
          <span className="text-[12px] leading-4 text-muted">
            {durationMinutes} menit
          </span>
        </div>

        {/* Lean single-line break body */}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <MaterialIcon
                name="coffee"
                size={18}
                className="shrink-0 text-accent"
              />
              <span className="text-[14px] leading-5 font-medium text-ink">
                {activityTitle}
              </span>
              <Badge variant="outline">Istirahat</Badge>
              <span className="text-[12px] leading-4 text-muted tabular-nums lg:hidden">
                {rangeLabel} · {durationMinutes} mnt
              </span>
              <span className="hidden text-[12px] leading-4 text-muted tabular-nums lg:inline">
                {rangeLabel}
              </span>
            </div>

            {item.reason ? (
              <button
                type="button"
                aria-expanded={isReasonExpanded}
                onClick={() => setIsReasonExpanded((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer lg:min-h-0 lg:text-[12px] lg:leading-4"
              >
                {isReasonExpanded ? "Tutup" : "Selengkapnya"}
              </button>
            ) : null}
          </div>

          {item.reason && isReasonExpanded ? (
            <p className="text-[14px] leading-[22px] text-muted lg:text-[13px] lg:leading-5">
              {item.reason}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      data-slot="plan-row"
      data-item-type={item.item_type}
      className="flex flex-col gap-1.5 py-4 first:pt-2 last:pb-0 lg:flex-row lg:items-start lg:gap-5"
    >
      {/* Left time rail */}
      <div className="hidden w-[104px] shrink-0 flex-col pt-0.5 lg:flex">
        <span className="text-[15px] leading-6 font-semibold text-ink tabular-nums">
          {startLabel}
        </span>
        <span className="text-[12px] leading-4 font-medium text-muted">
          {durationMinutes} menit
        </span>
      </div>

      {/* Main focus content */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {/* Mobile time header */}
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <span className="text-[14px] leading-[22px] font-medium text-primary tabular-nums">
            {rangeLabel} · {durationMinutes} mnt
          </span>
          {canEdit && onEditItem ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEditItem(item)}
              className="min-h-[44px] px-2.5 text-muted hover:text-ink"
            >
              <MaterialIcon name="edit" size={18} />
              <span>Ubah</span>
            </Button>
          ) : null}
        </div>

        {/* Row 1: Full-width title + desktop Ubah button */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 text-[16px] leading-6 font-semibold text-ink break-words">
            {activityTitle}
          </h3>
          {canEdit && onEditItem ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEditItem(item)}
              className="hidden h-8 shrink-0 px-2.5 text-muted hover:text-ink lg:inline-flex"
            >
              <MaterialIcon name="edit" size={18} />
              <span>Ubah</span>
            </Button>
          ) : null}
        </div>

        {/* Row 2: Small metadata badges below title */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline">Fokus</Badge>
          {priorityLabel ? (
            <Badge
              variant={
                taskMeta?.priority === "urgent" || taskMeta?.priority === "high"
                  ? "inProgress"
                  : "outline"
              }
            >
              {priorityLabel}
            </Badge>
          ) : null}
          {deadlineTimeLabel ? (
            <Badge variant="outline" className="text-muted">
              {deadlineTimeLabel}
            </Badge>
          ) : null}
          <span className="hidden text-[12px] leading-4 text-muted tabular-nums lg:inline">
            {rangeLabel}
          </span>
        </div>

        {/* Row 3: Reason with line-clamp-2 + Selengkapnya / Tutup */}
        <div className="flex flex-col items-start gap-1">
          <p
            className={cn(
              "text-[14px] leading-[22px] text-muted lg:text-[13px] lg:leading-5",
              !isReasonExpanded && "line-clamp-2",
            )}
          >
            <span className="font-medium text-ink">Alasan rekomendasi:</span>{" "}
            {item.reason}
          </p>
          {item.reason ? (
            <button
              type="button"
              aria-expanded={isReasonExpanded}
              onClick={() => setIsReasonExpanded((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer lg:min-h-0 lg:text-[12px] lg:leading-4"
            >
              {isReasonExpanded ? "Tutup" : "Selengkapnya"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
