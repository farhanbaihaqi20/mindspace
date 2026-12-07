"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import type { PlanFeasibilityReport } from "@/lib/engine/types";
import { FEASIBILITY_STATUS_LABELS } from "@/lib/planner/constants";
import type { PlannerTaskMeta } from "@/lib/planner/queries";

const DEFAULT_LIST_LIMIT = 5;

type FeasibilityCardProps = {
  feasibility: PlanFeasibilityReport;
  taskMetaMap?: Record<string, PlannerTaskMeta>;
};

export function FeasibilityCard({
  feasibility,
  taskMetaMap = {},
}: FeasibilityCardProps) {
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [conflictsOpen, setConflictsOpen] = React.useState(false);
  const [showAllUnplaced, setShowAllUnplaced] = React.useState(false);
  const [showAllConflicts, setShowAllConflicts] = React.useState(false);

  const unplacedCount = feasibility.unplaced_tasks.length;
  const conflictCount = feasibility.conflicts.length;
  const adjustmentCount = feasibility.adjustments.length;

  const hasLayer2Details =
    unplacedCount > 0 || adjustmentCount > 0 || conflictCount > 0;

  const visibleUnplaced = showAllUnplaced
    ? feasibility.unplaced_tasks
    : feasibility.unplaced_tasks.slice(0, DEFAULT_LIST_LIMIT);

  const visibleConflicts = showAllConflicts
    ? feasibility.conflicts
    : feasibility.conflicts.slice(0, DEFAULT_LIST_LIMIT);

  // Layer 1 verdict fragments (counts only, never enumerating task names)
  const verdictParts: string[] = [];
  if (feasibility.deficit_minutes > 0) {
    verdictParts.push(`Defisit sekitar ${feasibility.deficit_minutes} menit`);
  }
  if (unplacedCount > 0) {
    verdictParts.push(`${unplacedCount} tugas belum terjadwal`);
  }
  if (verdictParts.length === 0) {
    if (feasibility.status === "feasible") {
      verdictParts.push(
        `${feasibility.placed_focus_minutes} mnt fokus · ${feasibility.placed_break_minutes} mnt jeda`,
      );
    } else if (conflictCount > 0) {
      verdictParts.push(`${conflictCount} catatan jadwal`);
    }
  }

  return (
    <Card
      size="lg"
      tone="surface"
      data-slot="feasibility-card"
      className="flex flex-col p-5 lg:p-6"
    >
      {/* Layer 1: Single decision line always visible (all viewports) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-primary">
            <MaterialIcon name="info" size={20} />
            <h2 className="text-[16px] leading-6 font-semibold text-ink">
              Feasibility
            </h2>
          </div>

          {hasLayer2Details ? (
            <button
              type="button"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer lg:min-h-0 lg:text-[13px]"
            >
              {detailsOpen ? "Tutup rincian" : "Lihat rincian"}
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              feasibility.status === "feasible"
                ? "inProgress"
                : feasibility.status === "partial"
                  ? "outlineDanger"
                  : "overdue"
            }
          >
            {FEASIBILITY_STATUS_LABELS[feasibility.status]}
          </Badge>
          <span className="text-[14px] leading-[22px] font-medium text-ink lg:text-[13px] lg:leading-5">
            {verdictParts.join(" · ")}
          </span>
        </div>
      </div>

      {/* Layer 2: Structured lists behind "Lihat rincian" */}
      {detailsOpen && hasLayer2Details ? (
        <div className="mt-4 divide-y divide-border border-t border-border">
          {unplacedCount > 0 ? (
            <div className="flex flex-col gap-2 py-3 first:pt-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] leading-4 font-semibold tracking-[0.12px] text-danger uppercase">
                  Tugas Belum Tertampung ({unplacedCount})
                </p>
              </div>

              <ul className="divide-y divide-border">
                {visibleUnplaced.map((unplaced) => (
                  <li
                    key={unplaced.task_id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                  >
                    <span className="min-w-0 flex-1 text-[14px] leading-[22px] font-medium text-ink break-words">
                      {unplaced.title}
                    </span>
                    <Badge variant="outlineDanger" className="shrink-0">
                      Sisa {unplaced.unplaced_minutes} mnt
                    </Badge>
                  </li>
                ))}
              </ul>

              {unplacedCount > DEFAULT_LIST_LIMIT ? (
                <button
                  type="button"
                  onClick={() => setShowAllUnplaced((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center self-start text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer lg:min-h-0 lg:text-[13px]"
                >
                  {showAllUnplaced
                    ? "Tampilkan lebih sedikit"
                    : `Tampilkan semua (${unplacedCount})`}
                </button>
              ) : null}
            </div>
          ) : null}

          {adjustmentCount > 0 ? (
            <div className="flex flex-col gap-2 py-3">
              <p className="text-[12px] leading-4 font-semibold tracking-[0.12px] text-muted uppercase">
                Saran Penyesuaian
              </p>
              <ul className="divide-y divide-border">
                {feasibility.adjustments.map((adjustment, idx) => (
                  <li
                    key={idx}
                    className="py-2 first:pt-1 last:pb-0 text-[14px] leading-[22px] text-muted lg:text-[13px] lg:leading-5"
                  >
                    {adjustment}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Layer 3: Slot conflicts & deadline risks collapsed inside Layer 2 */}
          {conflictCount > 0 ? (
            <div className="flex flex-col gap-2 py-3 last:pb-0">
              <button
                type="button"
                aria-expanded={conflictsOpen}
                onClick={() => setConflictsOpen((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center justify-between gap-2 text-left text-[14px] leading-5 font-medium text-ink hover:text-primary cursor-pointer lg:min-h-0 lg:text-[13px]"
              >
                <span>Risiko &amp; konflik slot ({conflictCount})</span>
                <MaterialIcon
                  name={conflictsOpen ? "expand_less" : "expand_more"}
                  size={20}
                  className="shrink-0 text-muted"
                />
              </button>

              {conflictsOpen ? (
                <div className="flex flex-col gap-2">
                  <ul className="divide-y divide-border">
                    {visibleConflicts.map((conflict, idx) => {
                      const conflictTaskTitle = conflict.task_id
                        ? (taskMetaMap[conflict.task_id]?.title ??
                          feasibility.unplaced_tasks.find(
                            (u) => u.task_id === conflict.task_id,
                          )?.title)
                        : null;

                      return (
                        <li
                          key={`${conflict.code}-${idx}`}
                          className="flex flex-col gap-1 py-2.5 first:pt-1 last:pb-0 text-[14px] leading-[22px] lg:text-[13px] lg:leading-5"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant={
                                conflict.severity === "error"
                                  ? "overdue"
                                  : "outlineDanger"
                              }
                            >
                              {conflict.code === "CAPACITY_DEFICIT"
                                ? "Defisit"
                                : conflict.code === "DEADLINE_UNREACHABLE"
                                  ? "Tenggat"
                                  : conflict.code === "OVERLAP"
                                    ? "Benturan"
                                    : "Ketersediaan"}
                            </Badge>
                            {conflictTaskTitle ? (
                              <span className="font-medium text-ink">
                                {conflictTaskTitle}
                              </span>
                            ) : null}
                          </div>
                          <p className="font-medium text-ink">
                            {conflict.code === "CAPACITY_DEFICIT"
                              ? `Kapasitas waktu tersedia (${feasibility.total_usable_minutes} menit) lebih kecil dari total kebutuhan (${feasibility.total_task_minutes} menit tugas).`
                              : conflict.code === "DEADLINE_UNREACHABLE"
                                ? "Slot yang tersedia melewati tenggat waktu tugas."
                                : conflict.reason}
                          </p>
                          <p className="text-muted">{conflict.suggestion}</p>
                        </li>
                      );
                    })}
                  </ul>

                  {conflictCount > DEFAULT_LIST_LIMIT ? (
                    <button
                      type="button"
                      onClick={() => setShowAllConflicts((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center self-start text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer lg:min-h-0 lg:text-[13px]"
                    >
                      {showAllConflicts
                        ? "Tampilkan lebih sedikit"
                        : `Tampilkan semua (${conflictCount})`}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
