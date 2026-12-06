import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import {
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
      ? `Tenggat ${formatPlanTimeOnly(taskMeta.deadline_at, timezone)}`
      : null;

  const priorityLabel =
    !isBreak && taskMeta ? PRIORITY_BADGE_LABELS[taskMeta.priority] : null;

  return (
    <div
      data-slot="plan-row"
      className="flex flex-col gap-2 lg:flex-row lg:items-start lg:gap-4"
    >
      {/* Desktop left time rail (matching Figma 7:663) */}
      <div className="hidden w-[112px] shrink-0 flex-col pt-1 lg:flex">
        <span
          className={cn(
            "text-[16px] leading-6 font-semibold tabular-nums",
            isBreak ? "text-danger" : "text-ink",
          )}
        >
          {startLabel}
        </span>
        <span className="text-[12px] leading-4 font-medium text-muted">
          {durationMinutes} menit
        </span>
      </div>

      {/* Item card */}
      <div
        className={cn(
          "flex flex-1 flex-col gap-2 rounded-card border border-border p-4",
          isBreak ? "bg-sand/40" : "bg-background",
        )}
      >
        {/* Mobile top time + badge line (matching Figma 7:1219) */}
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <span
            className={cn(
              "text-[14px] leading-5 font-medium tabular-nums",
              isBreak ? "text-danger" : "text-primary",
            )}
          >
            {rangeLabel} ({durationMinutes} mnt)
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">{isBreak ? "Istirahat" : "Fokus"}</Badge>
            {isBreak ? (
              <MaterialIcon
                name="coffee"
                size={20}
                className="text-accent"
              />
            ) : null}
          </div>
        </div>

        {/* Title + desktop badges */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] leading-6 font-semibold text-ink break-words">
              {activityTitle}
            </h3>
            <p className="hidden text-[12px] leading-4 font-medium text-muted lg:mt-0.5 lg:block">
              {rangeLabel}
            </p>
          </div>

          <div className="hidden shrink-0 flex-wrap items-center gap-1.5 lg:flex">
            <Badge variant="outline">{isBreak ? "Istirahat" : "Fokus"}</Badge>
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
            {isBreak ? (
              <MaterialIcon
                name="coffee"
                size={20}
                className="ml-1 text-accent"
              />
            ) : null}
          </div>
        </div>

        {/* Mobile priority & deadline badges */}
        {!isBreak && (priorityLabel || deadlineTimeLabel) ? (
          <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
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
          </div>
        ) : null}

        {/* Reason & optional edit button */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-[14px] leading-[22px] text-muted">
            {!isBreak ? (
              <>
                <span className="font-semibold text-ink">
                  Alasan rekomendasi:
                </span>{" "}
                {item.reason}
              </>
            ) : (
              item.reason
            )}
          </p>

          {canEdit && !isBreak && onEditItem ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditItem(item)}
              className="shrink-0 self-start sm:self-end"
            >
              <MaterialIcon name="edit" size={18} />
              Ubah
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
