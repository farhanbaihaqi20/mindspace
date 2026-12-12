"use client";

import * as React from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import {
  FOCUS_PHASE_BADGE_LABELS,
  FOCUS_STATUS_LABELS,
  formatDurationSecondsCompact,
  formatSessionTimeRange,
} from "@/lib/focus/constants";
import type { FocusSessionWithTask } from "@/lib/focus/queries";
import type { FocusSessionStatus } from "@/types/database";

type SessionHistoryCardProps = {
  sessions: FocusSessionWithTask[];
  timezone: string;
  isLoading: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
};

const STATUS_BADGE_VARIANT: Record<FocusSessionStatus, BadgeProps["variant"]> =
  {
    ready: "todo",
    running: "inProgress",
    paused: "outline",
    completed: "completed",
    cancelled: "neutral",
    interrupted: "outlineDanger",
  };

export function SessionHistoryCard({
  sessions,
  timezone,
  isLoading,
  errorMessage,
  onRefresh,
}: SessionHistoryCardProps) {
  return (
    <Card
      size="lg"
      tone="surface"
      data-slot="focus-history-card"
      className="flex flex-col gap-4 p-5 lg:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[16px] leading-6 font-semibold text-ink">
            Riwayat Sesi Terbaru
          </h2>
          <p className="text-[12px] leading-4 text-muted">
            Catatan sesi fokus dan pemulihan sesuai zona waktu profilmu.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          loading={isLoading}
          loadingLabel="Memuat..."
          aria-label="Muat ulang riwayat sesi"
          className="min-h-[44px] lg:min-h-0"
        >
          <MaterialIcon name="refresh" size={18} />
          <span>Muat ulang</span>
        </Button>
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-label="Memuat riwayat sesi"
          className="flex animate-pulse flex-col divide-y divide-border"
        >
          <div className="flex flex-col gap-2 py-3">
            <div className="h-4 w-48 rounded-control bg-tint" />
            <div className="h-4 w-64 max-w-full rounded-control bg-tint" />
          </div>
          <div className="flex flex-col gap-2 py-3">
            <div className="h-4 w-44 rounded-control bg-tint" />
            <div className="h-4 w-56 max-w-full rounded-control bg-tint" />
          </div>
          <div className="flex flex-col gap-2 py-3">
            <div className="h-4 w-40 rounded-control bg-tint" />
            <div className="h-4 w-60 max-w-full rounded-control bg-tint" />
          </div>
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-control border border-danger/30 bg-danger/10 p-4 text-[14px] leading-[22px] text-danger sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{errorMessage}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="min-h-[44px] lg:min-h-0"
          >
            Coba Lagi
          </Button>
        </div>
      ) : sessions.length === 0 ? (
        <div className="border-t border-border pt-4 text-[14px] leading-[22px] text-muted">
          Belum ada riwayat sesi fokus atau pemulihan. Mulai sesi pertamamu dari
          timer di atas.
        </div>
      ) : (
        <div className="divide-y divide-border border-t border-border">
          {sessions.map((session) => {
            const contextTitle = session.task_id
              ? (session.task_title ?? "Tugas tidak tersedia")
              : session.phase === "break"
                ? "Pemulihan Umum"
                : "Sesi Fokus Umum";
            const timeLabel = formatSessionTimeRange(
              session.started_at,
              session.ended_at,
              session.created_at,
              timezone,
            );
            const actualLabel = formatDurationSecondsCompact(
              session.actual_seconds,
            );
            const plannedLabel = formatDurationSecondsCompact(
              session.planned_seconds,
            );

            return (
              <div
                key={session.id}
                data-slot="focus-history-row"
                className="flex flex-col gap-2 py-3.5 first:pt-3.5 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[14px] leading-5 font-medium text-ink">
                      {contextTitle}
                    </span>
                    <Badge variant="outline">
                      {FOCUS_PHASE_BADGE_LABELS[session.phase]}
                    </Badge>
                  </div>
                  <span className="text-[12px] leading-4 text-muted tabular-nums">
                    {timeLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <span className="text-[13px] leading-5 text-ink tabular-nums">
                    Aktual {actualLabel} / Rencana {plannedLabel}
                  </span>
                  <Badge variant={STATUS_BADGE_VARIANT[session.status]}>
                    {FOCUS_STATUS_LABELS[session.status]}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
