"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { EditDraftDialog } from "@/features/planner/components/edit-draft-dialog";
import { PlanRow } from "@/features/planner/components/plan-row";
import { RejectPlanDialog } from "@/features/planner/components/reject-plan-dialog";
import { isValidCalendarDate } from "@/lib/engine/engine";
import { generatePlanAction } from "@/lib/engine/actions";
import {
  acceptPlanAction,
  getPlannerDataAction,
} from "@/lib/planner/actions";
import {
  FEASIBILITY_STATUS_LABELS,
  formatPlanDateLabel,
  formatPlanTimeRange,
  formatPlanTimestampLabel,
  getShortTimezoneTag,
} from "@/lib/planner/constants";
import type { PlannerDayData, PlannerPlanBundle } from "@/lib/planner/queries";
import type { ScheduleItemRow } from "@/types/database";

type PlannerWorkspaceProps = {
  initialData: PlannerDayData;
  initialLoadError?: string | null;
};

export function PlannerWorkspace({
  initialData,
  initialLoadError = null,
}: PlannerWorkspaceProps) {
  const [data, setData] = React.useState<PlannerDayData>(initialData);
  const [selectedDate, setSelectedDate] = React.useState<string>(
    initialData.planDate,
  );
  const [loadError, setLoadError] = React.useState<string | null>(
    initialLoadError,
  );
  const [generateError, setGenerateError] = React.useState<string | null>(null);
  const [decisionError, setDecisionError] = React.useState<string | null>(null);
  const [isLoadingDate, setIsLoadingDate] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isAccepting, setIsAccepting] = React.useState(false);
  const [showAcceptedItemsWithDraft, setShowAcceptedItemsWithDraft] =
    React.useState(false);

  const [rejectTarget, setRejectTarget] = React.useState<{
    planId: string;
    version: number;
  } | null>(null);
  const [editInitialItemId, setEditInitialItemId] = React.useState<
    string | null
  >(null);

  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const activeBundle: PlannerPlanBundle | null =
    data.draftPlan ?? data.acceptedPlan;

  const checkinSummaryText =
    data.draftPlan?.checkinFallbackLabel ??
    data.acceptedPlan?.checkinFallbackLabel ??
    "Siap menyusun jadwal harian dari tugas dan ketersediaan waktumu.";

  async function loadDate(targetDate: string) {
    setIsLoadingDate(true);
    setLoadError(null);
    setGenerateError(null);
    setDecisionError(null);
    setShowAcceptedItemsWithDraft(false);

    try {
      const result = await getPlannerDataAction(targetDate);
      if (!result.ok) {
        setLoadError(result.message);
        return;
      }
      setData(result.data);
    } catch {
      setLoadError("Gagal memuat data rencana jadwal. Silakan coba lagi.");
    } finally {
      setIsLoadingDate(false);
    }
  }

  function handleDateChange(event: React.ChangeEvent<HTMLInputElement>) {
    const nextDate = event.target.value;
    setSelectedDate(nextDate);
    if (isValidCalendarDate(nextDate)) {
      void loadDate(nextDate);
    }
  }

  async function handleGeneratePlan() {
    if (isGenerating || isLoadingDate) return;
    setIsGenerating(true);
    setGenerateError(null);
    setDecisionError(null);

    try {
      const result = await generatePlanAction(selectedDate);
      if (!result.ok) {
        setGenerateError(result.message);
        return;
      }

      const refreshed = await getPlannerDataAction(selectedDate);
      if (refreshed.ok) {
        setData(refreshed.data);
      }
      setToastMessage(
        result.message ??
          `Draft v${result.data.plan.version} berhasil disusun.`,
      );
    } catch {
      setGenerateError("Gagal menyusun draft rencana. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleAcceptDraft(planId: string) {
    if (isAccepting || isGenerating) return;
    setIsAccepting(true);
    setDecisionError(null);

    try {
      const result = await acceptPlanAction({ plan_id: planId });
      if (!result.ok) {
        setDecisionError(result.message);
        return;
      }

      setData(result.data);
      setShowAcceptedItemsWithDraft(false);
      setToastMessage(
        result.message ?? "Rencana diterima sebagai jadwal aktif.",
      );
    } catch {
      setDecisionError("Gagal menerima rencana. Silakan coba lagi.");
    } finally {
      setIsAccepting(false);
    }
  }

  function openEditDialog(targetItem?: ScheduleItemRow) {
    if (!data.draftPlan) return;
    const focusItems = data.draftPlan.items.filter(
      (item) => item.item_type === "focus",
    );
    if (focusItems.length === 0) return;
    setEditInitialItemId(targetItem?.id ?? focusItems[0].id);
  }

  const draftFocusItems = (data.draftPlan?.items ?? []).filter(
    (item) => item.item_type === "focus",
  );

  const headerStatusBadge = data.draftPlan ? (
    <span className="inline-flex h-6 shrink-0 items-center rounded-badge border border-border bg-sand/40 px-2 text-[12px] leading-4 font-medium text-ink">
      Draft v{data.draftPlan.plan.version} · Belum Aktif
    </span>
  ) : data.acceptedPlan ? (
    <Badge variant="completed">
      Accepted v{data.acceptedPlan.plan.version}
    </Badge>
  ) : (
    <Badge variant="outline">Belum Ada Rencana</Badge>
  );

  const displayFeasibility =
    data.draftPlan?.feasibility ?? data.acceptedPlan?.feasibility ?? null;

  const formattedPlanDate = formatPlanDateLabel(data.planDate, data.timezone);
  const timezoneTag = getShortTimezoneTag(data.timezone);

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Header row (matching Figma 7:663) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] leading-8 font-semibold text-ink lg:text-[28px] lg:leading-9">
              Adaptive Planner
            </h1>
            {headerStatusBadge}
          </div>
          <p className="text-[14px] leading-[22px] text-muted">
            Rekomendasi jadwal disusun dari tugas aktif, waktu tersedia, dan
            kapasitas energimu.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="planner-date-input"
              className="text-[12px] leading-4 font-medium text-muted"
            >
              Tanggal Rencana ({timezoneTag})
            </label>
            <Input
              id="planner-date-input"
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              disabled={isLoadingDate || isGenerating}
              className="h-11 w-[170px]"
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Muat ulang data planner"
            title="Muat ulang data planner"
            onClick={() => void loadDate(selectedDate)}
            disabled={isLoadingDate || isGenerating}
          >
            <MaterialIcon
              name="refresh"
              size={20}
              className={isLoadingDate ? "animate-spin" : undefined}
            />
          </Button>
        </div>
      </div>

      {/* Main grid: Left summary & feasibility + Right timeline */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(300px,355px)_minmax(0,1fr)]">
        {/* Left column */}
        <div className="flex flex-col gap-4">
          <Card
            size="lg"
            tone="surface"
            className="flex flex-col gap-4 border-[1.5px] border-primary/75 p-5 lg:p-6"
          >
            <div className="flex items-center gap-3">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-tint">
                <Image
                  src="/assets/mori/mori-calm.png"
                  alt="MORI Adaptive Planner"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] leading-6 font-semibold text-ink">
                  Ringkasan Input
                </h2>
                <p className="text-[12px] leading-4 font-medium text-muted">
                  {formattedPlanDate}
                </p>
              </div>
            </div>

            <div className="rounded-control border border-border bg-tint p-3 text-[13px] leading-5 text-ink">
              <p>{checkinSummaryText}</p>
              <p className="mt-1.5 text-[12px] leading-4 text-muted">
                Preferensi {data.focusPreference} menit fokus · Jam aktif{" "}
                {data.activeHours.start}–{data.activeHours.end} ·{" "}
                {data.activeTaskCount} tugas aktif
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] leading-5 font-medium text-ink">
                  Blok Waktu Tersedia
                </p>
                <Link
                  href="/settings"
                  className="text-[12px] leading-4 font-medium text-primary hover:underline"
                >
                  Atur
                </Link>
              </div>

              {data.usableWindowsForDate.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {data.usableWindowsForDate.map((win) => (
                    <div
                      key={`${win.source_block_id}-${win.starts_at}`}
                      className="flex items-center justify-between gap-2 rounded-control border border-border bg-background px-3 py-2 text-[13px]"
                    >
                      <span className="truncate font-medium text-ink">
                        {win.label?.trim() || "Waktu Tersedia"}
                      </span>
                      <span className="shrink-0 text-[12px] font-medium text-muted tabular-nums">
                        {formatPlanTimeRange(
                          win.starts_at,
                          win.ends_at,
                          data.timezone,
                        )}{" "}
                        ({win.minutes} mnt)
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-control border border-border bg-background p-3 text-[13px] leading-5 text-muted">
                  Belum ada blok Waktu Tersedia yang beririsan dengan jam aktif
                  pada tanggal ini.
                </div>
              )}
            </div>

            {generateError ? (
              <div
                role="alert"
                className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2.5 text-[13px] leading-5 font-medium text-danger"
              >
                {generateError}
              </div>
            ) : null}

            <Button
              type="button"
              variant="primary"
              className="w-full"
              onClick={() => void handleGeneratePlan()}
              disabled={isGenerating || isLoadingDate || isAccepting}
            >
              {isGenerating
                ? "Menyusun Rencana..."
                : activeBundle
                  ? "Generate Draft Ulang"
                  : "Generate Plan"}
            </Button>
          </Card>

          {/* Feasibility card */}
          {displayFeasibility ? (
            <Card
              size="lg"
              tone="surface"
              className="flex flex-col gap-3 border-[1.5px] border-primary/50 p-5 lg:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-primary">
                  <MaterialIcon name="info" size={20} />
                  <h2 className="text-[16px] leading-6 font-semibold">
                    Feasibility
                  </h2>
                </div>
                <Badge
                  variant={
                    displayFeasibility.status === "feasible"
                      ? "inProgress"
                      : displayFeasibility.status === "partial"
                        ? "outlineDanger"
                        : "overdue"
                  }
                >
                  {FEASIBILITY_STATUS_LABELS[displayFeasibility.status]}
                </Badge>
              </div>

              {displayFeasibility.status === "feasible" &&
              displayFeasibility.unplaced_tasks.length === 0 ? (
                <p className="text-[14px] leading-[22px] text-ink">
                  Semua tugas berhasil dijadwalkan dalam waktu tersedia (
                  {displayFeasibility.placed_focus_minutes} menit fokus,{" "}
                  {displayFeasibility.placed_break_minutes} menit jeda).
                </p>
              ) : (
                <p className="text-[14px] leading-[22px] text-ink">
                  {displayFeasibility.deficit_minutes > 0
                    ? `Terdapat defisit kapasitas ${displayFeasibility.deficit_minutes} menit (${displayFeasibility.placed_focus_minutes} dari ${displayFeasibility.total_task_minutes} menit tugas terjadwal).`
                    : `Sebagian tugas memerlukan perhatian batas waktu atau ketersediaan slot.`}
                </p>
              )}

              {displayFeasibility.unplaced_tasks.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <p className="text-[12px] leading-4 font-semibold tracking-[0.12px] text-danger uppercase">
                    Tugas Belum Tertampung ({displayFeasibility.unplaced_tasks.length})
                  </p>
                  {displayFeasibility.unplaced_tasks.map((unplaced) => (
                    <div
                      key={unplaced.task_id}
                      className="flex flex-col gap-1 rounded-control border border-danger/30 bg-background p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] leading-5 font-medium text-ink">
                          {unplaced.title}
                        </span>
                        <Badge variant="outlineDanger">
                          Sisa {unplaced.unplaced_minutes} mnt
                        </Badge>
                      </div>
                      <p className="text-[13px] leading-5 text-muted">
                        {unplaced.reason}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {displayFeasibility.conflicts.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {displayFeasibility.conflicts.map((conflict, idx) => (
                    <div
                      key={`${conflict.code}-${idx}`}
                      className="rounded-control border border-border bg-background p-3 text-[13px] leading-5"
                    >
                      <p className="font-medium text-ink">{conflict.reason}</p>
                      <p className="mt-1 text-muted">{conflict.suggestion}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>

        {/* Right column: Timeline, Draft Decisions, Accepted Plan, Empty/Error/Loading */}
        <div className="flex flex-col gap-4">
          {loadError ? (
            <Card
              size="lg"
              tone="surface"
              role="alert"
              className="flex flex-col items-start justify-between gap-3 border-danger/30 p-5 sm:flex-row sm:items-center"
            >
              <p className="text-[14px] leading-[22px] font-medium text-danger">
                {loadError}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void loadDate(selectedDate)}
                disabled={isLoadingDate}
              >
                Coba Lagi
              </Button>
            </Card>
          ) : null}

          {decisionError ? (
            <div
              role="alert"
              className="rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] leading-[22px] font-medium text-danger"
            >
              {decisionError}
            </div>
          ) : null}

          {isLoadingDate ? (
            <Card
              size="lg"
              tone="surface"
              role="status"
              aria-label="Memuat rencana jadwal"
              className="flex animate-pulse flex-col gap-4 p-5 lg:p-6"
            >
              <div className="h-20 w-full rounded-control bg-sand/40" />
              <div className="h-24 w-full rounded-card bg-background" />
              <div className="h-16 w-full rounded-card bg-sand/40" />
              <div className="h-24 w-full rounded-card bg-background" />
            </Card>
          ) : (
            <>
              {/* Active accepted plan summary when a newer draft also exists */}
              {data.acceptedPlan && data.draftPlan ? (
                <Card
                  size="lg"
                  tone="surface"
                  className="flex flex-col gap-3 p-5 lg:p-6"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="completed">Accepted</Badge>
                      <h2 className="text-[16px] leading-6 font-semibold text-ink">
                        Rencana Aktif v{data.acceptedPlan.plan.version}
                      </h2>
                      {data.acceptedPlan.plan.accepted_at ? (
                        <span className="text-[12px] leading-4 text-muted">
                          Diterima{" "}
                          {formatPlanTimestampLabel(
                            data.acceptedPlan.plan.accepted_at,
                            data.timezone,
                          )}
                        </span>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setShowAcceptedItemsWithDraft((prev) => !prev)
                      }
                    >
                      {showAcceptedItemsWithDraft
                        ? "Sembunyikan jadwal aktif"
                        : "Lihat jadwal aktif"}
                    </Button>
                  </div>
                  <p className="text-[13px] leading-5 text-muted">
                    Rencana aktif ini tetap berlaku dan tidak tergantikan sampai
                    kamu menerima draft baru di bawah.
                  </p>
                  {showAcceptedItemsWithDraft ? (
                    <div className="mt-2 flex flex-col gap-3 border-t border-border pt-4">
                      {data.acceptedPlan.items.map((item) => (
                        <PlanRow
                          key={item.id}
                          item={item}
                          timezone={data.timezone}
                          taskMeta={
                            item.task_id
                              ? data.taskMetaMap[item.task_id]
                              : null
                          }
                        />
                      ))}
                    </div>
                  ) : null}
                </Card>
              ) : null}

              {/* Draft Timeline Card */}
              {data.draftPlan ? (
                <Card
                  size="lg"
                  tone="surface"
                  className="flex flex-col gap-4 p-5 lg:p-6"
                >
                  {data.draftPlan.isStale ? (
                    <div
                      role="status"
                      className="flex items-start gap-3 rounded-control border border-danger/40 bg-sand/40 p-4"
                    >
                      <MaterialIcon
                        name="warning"
                        size={20}
                        className="mt-0.5 shrink-0 text-danger"
                      />
                      <div className="flex flex-col gap-1">
                        <p className="text-[14px] leading-5 font-semibold text-ink">
                          Draft perlu diperbarui
                        </p>
                        <p className="text-[13px] leading-5 text-muted">
                          Input perencanaan telah berubah sejak draft ini dibuat
                          {data.draftPlan.staleReason
                            ? ` (${data.draftPlan.staleReason})`
                            : "."}{" "}
                          Draft ini masih dapat dibaca, atau tekan{" "}
                          <span className="font-medium text-ink">
                            Generate Draft Ulang
                          </span>{" "}
                          secara manual untuk menghitung ulang.
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {/* Draft decision banner (matching Figma 7:769) */}
                  <div className="flex flex-col gap-3 rounded-control border border-border bg-sand/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="text-[16px] leading-6 font-semibold text-ink">
                        Draft v{data.draftPlan.plan.version} menunggu
                        keputusanmu
                      </h2>
                      <p className="text-[14px] leading-[22px] text-muted">
                        Draft tidak otomatis menjadi jadwal aktif sebelum kamu
                        menerimanya.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setRejectTarget({
                            planId: data.draftPlan!.plan.id,
                            version: data.draftPlan!.plan.version,
                          })
                        }
                        disabled={isAccepting || isGenerating}
                      >
                        Tolak Draft
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openEditDialog()}
                        disabled={
                          isAccepting ||
                          isGenerating ||
                          draftFocusItems.length === 0
                        }
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() =>
                          void handleAcceptDraft(data.draftPlan!.plan.id)
                        }
                        disabled={isAccepting || isGenerating}
                      >
                        {isAccepting ? "Menerima..." : "Terima Rencana"}
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    {data.draftPlan.items.map((item) => (
                      <PlanRow
                        key={item.id}
                        item={item}
                        timezone={data.timezone}
                        taskMeta={
                          item.task_id ? data.taskMetaMap[item.task_id] : null
                        }
                        canEdit
                        onEditItem={(target) => openEditDialog(target)}
                      />
                    ))}
                  </div>
                </Card>
              ) : data.acceptedPlan ? (
                /* Accepted Plan Full View when no pending draft */
                <Card
                  size="lg"
                  tone="surface"
                  className="flex flex-col gap-4 p-5 lg:p-6"
                >
                  <div className="flex flex-col gap-2 rounded-control border border-border bg-tint p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="completed">Accepted</Badge>
                        <h2 className="text-[16px] leading-6 font-semibold text-ink">
                          Rencana Aktif v{data.acceptedPlan.plan.version}
                        </h2>
                      </div>
                      <p className="text-[13px] leading-5 text-muted">
                        {data.acceptedPlan.plan.accepted_at
                          ? `Diterima pada ${formatPlanTimestampLabel(
                              data.acceptedPlan.plan.accepted_at,
                              data.timezone,
                            )}`
                          : "Jadwal aktif untuk tanggal ini."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    {data.acceptedPlan.items.map((item) => (
                      <PlanRow
                        key={item.id}
                        item={item}
                        timezone={data.timezone}
                        taskMeta={
                          item.task_id ? data.taskMetaMap[item.task_id] : null
                        }
                      />
                    ))}
                  </div>
                </Card>
              ) : (
                /* Empty state (no draft and no accepted plan for selectedDate) */
                <Card
                  size="lg"
                  tone="surface"
                  className="flex flex-col items-center justify-center gap-4 p-8 text-center"
                >
                  <div className="relative size-16 overflow-hidden rounded-full border border-border bg-tint">
                    <Image
                      src="/assets/mori/mori-wave.png"
                      alt="MORI menyapa di Adaptive Planner"
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex max-w-[460px] flex-col gap-1.5">
                    <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                      Belum ada rencana untuk {formattedPlanDate}
                    </h2>
                    <p className="text-[14px] leading-[22px] text-muted">
                      Rencana jadwal tidak dibuat otomatis. Tekan{" "}
                      <span className="font-medium text-ink">
                        Generate Plan
                      </span>{" "}
                      kapan pun kamu siap menyusun draft dari tugas aktif dan
                      waktu tersediamu.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => void handleGeneratePlan()}
                    disabled={isGenerating || isLoadingDate}
                  >
                    {isGenerating ? "Menyusun Rencana..." : "Generate Plan"}
                  </Button>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {/* Reject confirmation dialog */}
      {rejectTarget ? (
        <RejectPlanDialog
          planId={rejectTarget.planId}
          planVersion={rejectTarget.version}
          hasAcceptedPlan={Boolean(data.acceptedPlan)}
          onClose={() => setRejectTarget(null)}
          onRejected={(nextData, message) => {
            setData(nextData);
            setRejectTarget(null);
            setToastMessage(message);
          }}
        />
      ) : null}

      {/* Edit draft dialog */}
      {editInitialItemId && data.draftPlan && draftFocusItems.length > 0 ? (
        <EditDraftDialog
          planId={data.draftPlan.plan.id}
          planVersion={data.draftPlan.plan.version}
          focusItems={draftFocusItems}
          initialItemId={editInitialItemId}
          timezone={data.timezone}
          usableWindows={
            data.usableWindowsForDate.length > 0
              ? data.usableWindowsForDate
              : (data.draftPlan.snapshot.usable_windows ?? [])
          }
          taskMetaMap={data.taskMetaMap}
          onClose={() => setEditInitialItemId(null)}
          onEdited={(nextData, message) => {
            setData(nextData);
            setEditInitialItemId(null);
            setToastMessage(message);
          }}
        />
      ) : null}

      {/* Auto-dismiss toast */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 flex max-w-[380px] items-center gap-3 rounded-control border border-primary/30 bg-surface px-4 py-3 text-[13px] leading-5 font-medium text-ink shadow-md lg:bottom-6"
        >
          <MaterialIcon
            name="check_circle"
            size={20}
            className="shrink-0 text-primary"
          />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToastMessage(null)}
            className="text-muted hover:text-ink cursor-pointer"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
