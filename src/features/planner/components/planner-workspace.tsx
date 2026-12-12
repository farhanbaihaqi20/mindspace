"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { Spinner } from "@/components/ui/spinner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MaterialIcon } from "@/components/ui/material-icon";
import { AcceptPlanDialog } from "@/features/planner/components/accept-plan-dialog";
import { EditDraftDialog } from "@/features/planner/components/edit-draft-dialog";
import { FeasibilityCard } from "@/features/planner/components/feasibility-card";
import { PlanRow } from "@/features/planner/components/plan-row";
import { RejectPlanDialog } from "@/features/planner/components/reject-plan-dialog";
import { AvailabilityFormDialog } from "@/features/settings/components/availability-form-dialog";
import { addTwoHoursCappedAtSameDay } from "@/lib/availability/constants";
import { generatePlanAction } from "@/lib/engine/actions";
import { isValidCalendarDate } from "@/lib/engine/engine";
import { getPlannerDataAction } from "@/lib/planner/actions";
import {
  formatPlanDateLabel,
  formatPlanTimeRange,
  formatPlanTimestampLabel,
  getShortTimezoneTag,
} from "@/lib/planner/constants";
import type { PlannerDayData, PlannerPlanBundle } from "@/lib/planner/queries";
import { cn } from "@/lib/utils";
import type { ScheduleItemRow } from "@/types/database";

type PlannerWorkspaceProps = {
  initialData: PlannerDayData;
  initialLoadError?: string | null;
};

function addCalendarDays(dateStr: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  return format(addDays(new Date(Date.UTC(y, m - 1, d)), days), "yyyy-MM-dd");
}

function getDefaultBlockRangeForPlanner(
  planDate: string,
  activeHours: { start: string; end: string },
): { defaultStartLocal: string; defaultEndLocal: string } {
  const twoHoursAfterStart = addTwoHoursCappedAtSameDay(activeHours.start);
  const endTime =
    twoHoursAfterStart <= activeHours.end
      ? twoHoursAfterStart
      : activeHours.end;
  return {
    defaultStartLocal: `${planDate}T${activeHours.start}`,
    defaultEndLocal: `${planDate}T${endTime}`,
  };
}

export function PlannerWorkspace({
  initialData,
  initialLoadError = null,
}: PlannerWorkspaceProps) {
  const router = useRouter();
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
  const [acceptTarget, setAcceptTarget] = React.useState<{
    planId: string;
    version: number;
    isStale: boolean;
    staleReason: string | null;
  } | null>(null);
  const [showAcceptedItemsWithDraft, setShowAcceptedItemsWithDraft] =
    React.useState(false);
  const [inputSummaryExpandedMobile, setInputSummaryExpandedMobile] =
    React.useState(false);
  const [isAddBlockOpen, setIsAddBlockOpen] = React.useState(false);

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

  function handleSelectDate(nextDate: string) {
    if (!isValidCalendarDate(nextDate)) return;
    setSelectedDate(nextDate);
    void loadDate(nextDate);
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

  const displayFeasibility =
    data.draftPlan?.feasibility ?? data.acceptedPlan?.feasibility ?? null;

  const formattedPlanDate = formatPlanDateLabel(data.planDate, data.timezone);
  const timezoneTag = getShortTimezoneTag(data.timezone);
  const hasUsableWindows = data.usableWindowsForDate.length > 0;
  const quickDateChips = React.useMemo(
    () => [
      { label: "Hari ini", date: data.todayLocalDate },
      { label: "Besok", date: addCalendarDays(data.todayLocalDate, 1) },
      { label: "Lusa", date: addCalendarDays(data.todayLocalDate, 2) },
    ],
    [data.todayLocalDate],
  );
  const defaultBlockRange = React.useMemo(
    () => getDefaultBlockRangeForPlanner(data.planDate, data.activeHours),
    [data.activeHours, data.planDate],
  );

  // Concise mobile 1-line summary for Ringkasan Input
  const checkinShortLabel = (() => {
    const status = activeBundle?.snapshot.checkin?.status;
    const dateUsed = activeBundle?.snapshot.checkin?.local_date;
    if (status === "none") return "Tanpa check-in hari ini";
    if (status === "historical" && dateUsed) return `Check-in ${dateUsed}`;
    if (status === "current") return "Check-in hari ini";
    if (status === "partial_empty") return "Check-in parsial";
    return "Check-in opsional";
  })();

  const blockShortLabel =
    data.usableWindowsForDate.length === 1
      ? `Blok ${formatPlanTimeRange(
          data.usableWindowsForDate[0].starts_at,
          data.usableWindowsForDate[0].ends_at,
          data.timezone,
        )}`
      : `${data.usableWindowsForDate.length} blok waktu`;

  const mobileCompactSummary = `${checkinShortLabel} · ${blockShortLabel} · ${data.activeTaskCount} tugas aktif`;
  const showFullInputOnMobile = !hasUsableWindows || inputSummaryExpandedMobile;

  // Concise status phrase for sticky mobile bottom bar
  const stickyStatusPhrase = data.draftPlan
    ? data.draftPlan.isStale
      ? `Draft v${data.draftPlan.plan.version} · Perlu diperbarui`
      : `Draft v${data.draftPlan.plan.version} · Belum aktif`
    : data.acceptedPlan
      ? `Rencana Aktif v${data.acceptedPlan.plan.version}`
      : "Belum ada rencana";

  const generateDisabled =
    isGenerating || isLoadingDate || !hasUsableWindows;

  const generateButtonLabel = isGenerating
    ? "Menyusun Rencana..."
    : activeBundle
      ? "Generate Draft Ulang"
      : "Generate Plan";

  return (
    <div className="flex w-full flex-col gap-5 pb-24 lg:gap-6 lg:pb-0">
      <BackButton fallbackHref="/dashboard" className="self-start" />
      {/* Header row (no duplicate status badge next to title) */}
      <div className="flex flex-col gap-1">
        <h1 className="text-[24px] leading-8 font-semibold text-ink lg:text-[28px] lg:leading-9">
          Adaptive Planner
        </h1>
        <p className="text-[14px] leading-[22px] text-muted">
          Rekomendasi jadwal disusun dari tugas aktif, waktu tersedia, dan
          kapasitas energimu.
        </p>
      </div>

      {/* Borderless date toolbar: 2-row grid on mobile (<1024px), single row on desktop */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Mobile Row 1 / Desktop Left */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 lg:flex lg:flex-wrap lg:items-center lg:gap-3">
          <label
            htmlFor="planner-date-input"
            className="text-[14px] leading-[22px] font-semibold text-ink lg:leading-5"
          >
            Jadwal untuk Tanggal · {timezoneTag}
          </label>
          <Input
            id="planner-date-input"
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            disabled={isLoadingDate || isGenerating}
            className="h-11 w-[142px] px-2.5 text-[14px] lg:h-10 lg:w-[164px] lg:px-4"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Muat ulang data planner"
            title="Muat ulang data planner"
            onClick={() => void loadDate(data.planDate)}
            disabled={isLoadingDate || isGenerating}
            className="size-11 lg:hidden"
          >
            {isLoadingDate ? (
              <Spinner size={20} />
              ) : (
              <MaterialIcon name="refresh" size={20} />
              )}
          </Button>
        </div>

        {/* Mobile Row 2 / Desktop Chips + Refresh */}
        <div className="flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Pilih tanggal cepat"
            className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 lg:overflow-visible lg:pb-0"
          >
            {quickDateChips.map((chip) => {
              const isActive = data.planDate === chip.date;
              return (
                <button
                  key={chip.label}
                  type="button"
                  aria-pressed={isActive}
                  disabled={isLoadingDate || isGenerating}
                  onClick={() => handleSelectDate(chip.date)}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-pill border px-4 text-[14px] leading-5 font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50 lg:min-h-0 lg:h-9 lg:px-3 lg:text-[13px] lg:leading-4",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-ink hover:bg-tint/60",
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Muat ulang data planner"
            title="Muat ulang data planner"
            onClick={() => void loadDate(data.planDate)}
            disabled={isLoadingDate || isGenerating}
            className="hidden size-9 lg:inline-flex"
          >
            {isLoadingDate ? (
              <Spinner size={18} />
              ) : (
              <MaterialIcon name="refresh" size={18} />
              )}
          </Button>
        </div>
      </div>

      {/* Responsive Grid:
          Mobile (<1024px): Jadwal (order-1) -> Ringkasan Input (order-2) -> Feasibility (order-3)
          Desktop (>=1024px): Left column (Ringkasan Input row 1, Feasibility row 2) | Right column (Jadwal spanning rows) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(300px,355px)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-6">
        {/* 1. JADWAL (Timeline / Accepted / Draft / Empty) */}
        <div className="order-1 flex flex-col gap-4 lg:order-none lg:col-start-2 lg:row-span-3 lg:row-start-1">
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
                onClick={() => void loadDate(data.planDate)}
                loading={isLoadingDate}
                loadingLabel="Memuat..."
                className="min-h-[44px] lg:min-h-0"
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
              <div className="h-14 w-full rounded-control bg-sand/40" />
              <div className="h-20 w-full rounded-control bg-background" />
              <div className="h-10 w-full rounded-control bg-sand/40" />
              <div className="h-20 w-full rounded-control bg-background" />
            </Card>
          ) : (
            <>
              {/* Compact single-line Accepted summary bar when a newer draft also exists */}
              {data.acceptedPlan && data.draftPlan ? (
                <Card
                  size="lg"
                  tone="surface"
                  className="flex flex-col gap-3 px-4 py-3.5 lg:px-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="completed">Accepted</Badge>
                      <span className="text-[14px] leading-[22px] font-semibold text-ink lg:leading-5">
                        Rencana Aktif v{data.acceptedPlan.plan.version}
                      </span>
                      {data.acceptedPlan.plan.accepted_at ? (
                        <span className="text-[14px] leading-[22px] text-muted lg:text-[12px] lg:leading-4">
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
                      className="min-h-[44px] lg:min-h-0"
                    >
                      {showAcceptedItemsWithDraft
                        ? "Sembunyikan"
                        : "Lihat jadwal aktif"}
                    </Button>
                  </div>

                  {showAcceptedItemsWithDraft ? (
                    <div className="divide-y divide-border border-t border-border pt-2">
                      {data.acceptedPlan.items.map((item) => (
                        <PlanRow
                          key={item.id}
                          item={item}
                          timezone={data.timezone}
                          taskMeta={
                            item.task_id
                              ? data.acceptedPlan!.taskMetaMap[item.task_id]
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
                      className="flex items-start gap-2.5 rounded-control border border-danger/40 bg-sand/40 px-4 py-3"
                    >
                      <MaterialIcon
                        name="warning"
                        size={18}
                        className="mt-0.5 shrink-0 text-danger"
                      />
                      <p className="text-[14px] leading-[22px] text-ink lg:text-[13px] lg:leading-5">
                        <span className="font-semibold">
                          Draft perlu diperbarui.
                        </span>{" "}
                        Input berubah sejak draft ini dibuat
                        {data.draftPlan.staleReason
                          ? ` (${data.draftPlan.staleReason})`
                          : "."}{" "}
                        <span className="text-muted">
                          Tekan Generate Draft Ulang secara manual untuk
                          menghitung ulang.
                        </span>
                      </p>
                    </div>
                  ) : null}

                  {/* Lean draft decision toolbar */}
                  <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 shrink-0 items-center rounded-badge border border-border bg-sand/40 px-2 text-[12px] leading-4 font-medium text-ink">
                        Draft v{data.draftPlan.plan.version}
                      </span>
                      <div className="flex flex-col">
                        <h2 className="text-[16px] leading-6 font-semibold text-ink lg:text-[15px] lg:leading-5">
                          Draft v{data.draftPlan.plan.version} menunggu
                          keputusanmu
                        </h2>
                        <p className="text-[14px] leading-[22px] text-muted lg:text-[12px] lg:leading-4">
                          Tidak aktif otomatis sebelum kamu terima.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setRejectTarget({
                            planId: data.draftPlan!.plan.id,
                            version: data.draftPlan!.plan.version,
                          })
                        }
                        disabled={isGenerating}
                        className="min-h-[44px] lg:min-h-0"
                      >
                        Tolak Draft
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog()}
                        disabled={
                          isGenerating || draftFocusItems.length === 0
                        }
                        className="min-h-[44px] lg:min-h-0"
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          setAcceptTarget({
                            planId: data.draftPlan!.plan.id,
                            version: data.draftPlan!.plan.version,
                            isStale: data.draftPlan!.isStale,
                            staleReason: data.draftPlan!.staleReason,
                          })
                        }
                        disabled={isGenerating}
                        className="min-h-[44px] lg:min-h-0"
                      >
                        Terima Rencana
                      </Button>
                    </div>
                  </div>

                  {/* Plain divide-y timeline rows */}
                  <div className="divide-y divide-border">
                    {data.draftPlan.items.map((item) => (
                      <PlanRow
                        key={item.id}
                        item={item}
                        timezone={data.timezone}
                        taskMeta={
                          item.task_id
                            ? data.draftPlan!.taskMetaMap[item.task_id]
                            : null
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
                  className="flex flex-col gap-3 p-5 lg:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="completed">Accepted</Badge>
                      <h2 className="text-[16px] leading-6 font-semibold text-ink">
                        Rencana Aktif v{data.acceptedPlan.plan.version}
                      </h2>
                    </div>
                    <span className="text-[14px] leading-[22px] text-muted lg:text-[12px] lg:leading-4">
                      {data.acceptedPlan.plan.accepted_at
                        ? `Diterima ${formatPlanTimestampLabel(
                            data.acceptedPlan.plan.accepted_at,
                            data.timezone,
                          )}`
                        : "Jadwal aktif untuk tanggal ini"}
                    </span>
                  </div>

                  <div className="divide-y divide-border">
                    {data.acceptedPlan.items.map((item) => (
                      <PlanRow
                        key={item.id}
                        item={item}
                        timezone={data.timezone}
                        taskMeta={
                          item.task_id
                            ? data.acceptedPlan!.taskMetaMap[item.task_id]
                            : null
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
                  className="flex flex-col items-center justify-center gap-4 p-6 text-center lg:p-8"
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
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {hasUsableWindows ? (
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => void handleGeneratePlan()}
                        disabled={isGenerating || isLoadingDate}
                        className="min-h-[44px]"
          loading={isGenerating}
          loadingLabel="Menyusun Rencana..."
                      >
                        {isGenerating ? "Menyusun Rencana..." : "Generate Plan"}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setIsAddBlockOpen(true)}
                        disabled={isLoadingDate || isGenerating}
                        className="min-h-[44px]"
                      >
                        <MaterialIcon name="add" size={18} />
                        <span>Tambah Blok untuk Tanggal Ini</span>
                      </Button>
                    )}
                  </div>
                </Card>
              )}
            </>
          )}
        </div>

        {/* 2. RINGKASAN INPUT (order-2 on mobile, left col row 1 on desktop) */}
        <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-1">
          <Card
            size="lg"
            tone="surface"
            data-slot="input-summary-card"
            className="flex flex-col p-5 lg:p-6"
          >
            {/* Mobile compact collapsed summary (when usable windows exist & not expanded) */}
            {!showFullInputOnMobile ? (
              <div className="flex flex-col gap-3 lg:hidden">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] leading-6 font-semibold text-ink">
                    Ringkasan Input
                  </h2>
                  <button
                    type="button"
                    aria-expanded={false}
                    onClick={() => setInputSummaryExpandedMobile(true)}
                    className="inline-flex min-h-[44px] items-center text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer"
                  >
                    Detail
                  </button>
                </div>
                <p className="text-[14px] leading-[22px] text-muted">
                  {mobileCompactSummary}
                </p>
                {generateError ? (
                  <div
                    role="alert"
                    className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2.5 text-[14px] leading-[22px] font-medium text-danger"
                  >
                    {generateError}
                  </div>
                ) : null}
                <Button
                  type="button"
                  variant="primary"
                  className="min-h-[44px] w-full"
                  onClick={() => void handleGeneratePlan()}
                  disabled={generateDisabled}
                  loading={isGenerating}
                  loadingLabel="Menyusun Rencana..."
                >
                  {generateButtonLabel}
                </Button>
              </div>
            ) : null}

            {/* Full Input Summary (always visible on desktop >=1024px, visible on mobile when expanded or no usable windows) */}
            <div
              className={cn(
                "divide-y divide-border",
                !showFullInputOnMobile && "hidden lg:block",
              )}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 pb-4">
                <div className="flex min-w-0 items-center gap-3">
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
                    <p className="text-[14px] leading-[22px] font-medium text-muted lg:text-[12px] lg:leading-4">
                      {formattedPlanDate}
                    </p>
                  </div>
                </div>

                {hasUsableWindows ? (
                  <button
                    type="button"
                    aria-expanded={true}
                    onClick={() => setInputSummaryExpandedMobile(false)}
                    className="inline-flex min-h-[44px] shrink-0 items-center text-[14px] leading-5 font-medium text-primary hover:underline cursor-pointer lg:hidden"
                  >
                    Tutup
                  </button>
                ) : null}
              </div>

              {/* Row 1: Check-in & rhythm summary */}
              <div className="py-4 text-[14px] leading-[22px] text-ink lg:text-[13px] lg:leading-5">
                <p>{checkinSummaryText}</p>
                <p className="mt-1 text-[14px] leading-[22px] text-muted lg:text-[12px] lg:leading-4">
                  Preferensi {data.focusPreference} menit fokus · Jam aktif{" "}
                  {data.activeHours.start}–{data.activeHours.end} ·{" "}
                  {data.activeTaskCount} tugas aktif
                </p>
              </div>

              {/* Row 2: Availability blocks or neutral empty guide */}
              <div className="flex flex-col gap-2 py-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] leading-[22px] font-medium text-ink lg:leading-5">
                    Blok Waktu Tersedia · {formattedPlanDate}
                  </p>
                  <Link
                    href="/settings"
                    className="inline-flex min-h-[44px] shrink-0 items-center text-[14px] leading-5 font-medium text-primary hover:underline lg:min-h-0 lg:text-[12px] lg:leading-4"
                  >
                    Atur
                  </Link>
                </div>

                {hasUsableWindows ? (
                  <div className="divide-y divide-border">
                    {data.usableWindowsForDate.map((win) => (
                      <div
                        key={`${win.source_block_id}-${win.starts_at}`}
                        className="flex items-center justify-between gap-2 py-2 first:pt-1 last:pb-0 text-[14px] leading-[22px] lg:text-[13px] lg:leading-5"
                      >
                        <span className="truncate font-medium text-ink">
                          {win.label?.trim() || "Waktu Tersedia"}
                        </span>
                        <span className="shrink-0 text-[14px] font-medium text-muted tabular-nums lg:text-[12px]">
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
                  <div
                    data-slot="empty-availability-guide"
                    className="flex flex-col gap-2.5 pt-1 text-[14px] leading-[22px] text-ink lg:text-[13px] lg:leading-5"
                  >
                    <p className="text-muted">
                      Belum ada blok waktu tersedia yang beririsan dengan jam
                      aktif untuk {formattedPlanDate}.
                    </p>

                    {data.nearestAvailableDates.length > 0 ? (
                      <div className="flex flex-col gap-1.5">
                        <p className="text-[14px] leading-[22px] font-medium text-ink lg:text-[12px] lg:leading-4">
                          Tanggal terdekat dengan blok tersedia:{" "}
                          {data.nearestAvailableDates
                            .map((item) => item.shortLabel)
                            .join(", ")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {data.nearestAvailableDates.map((item) => (
                            <Button
                              key={item.date}
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleSelectDate(item.date)}
                              disabled={isLoadingDate || isGenerating}
                              className="min-h-[44px] lg:min-h-0"
                            >
                              Pindah ke {item.shortLabel}
                            </Button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setIsAddBlockOpen(true)}
                      disabled={isLoadingDate || isGenerating}
                      className="min-h-[44px] w-full lg:min-h-0"
                    >
                      <MaterialIcon name="add" size={18} />
                      <span>Tambah Blok untuk Tanggal Ini</span>
                    </Button>
                  </div>
                )}
              </div>

              {/* Footer: Error + Generate CTA */}
              <div className="flex flex-col gap-2 pt-4">
                {generateError ? (
                  <div
                    role="alert"
                    className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2.5 text-[14px] leading-[22px] font-medium text-danger lg:text-[13px] lg:leading-5"
                  >
                    {generateError}
                  </div>
                ) : null}

                <Button
                  type="button"
                  variant="primary"
                  className="min-h-[44px] w-full"
                  onClick={() => void handleGeneratePlan()}
                  disabled={generateDisabled}
                  loading={isGenerating}
                  loadingLabel="Menyusun Rencana..."
                >
                  {generateButtonLabel}
                </Button>
                {!hasUsableWindows ? (
                  <p className="text-[14px] leading-[22px] text-muted lg:text-[12px] lg:leading-4">
                    Generate memerlukan minimal satu blok waktu tersedia pada
                    tanggal terpilih.
                  </p>
                ) : null}
              </div>
            </div>
          </Card>
        </div>

        {/* 3. FEASIBILITY (order-3 on mobile, left col row 2 on desktop) */}
        {displayFeasibility ? (
          <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2">
            <FeasibilityCard
              feasibility={displayFeasibility}
              taskMetaMap={data.taskMetaMap}
            />
          </div>
        ) : null}
      </div>

      {/* Sticky mobile bottom action bar (<1024px), docked cleanly above BottomNavigation (68px) */}
      <div
        data-slot="mobile-sticky-generate-bar"
        className="fixed inset-x-0 bottom-[68px] z-20 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-2.5 shadow-sm lg:hidden"
      >
        <span className="min-w-0 truncate text-[14px] leading-[22px] font-medium text-ink">
          {stickyStatusPhrase}
        </span>
        <Button
          type="button"
          variant="primary"
          onClick={() => void handleGeneratePlan()}
          disabled={generateDisabled}
          className="min-h-[44px] shrink-0"
          loading={isGenerating}
          loadingLabel="Menyusun..."
        >
          {isGenerating
            ? "Menyusun..."
            : activeBundle
              ? "Generate Draft Ulang"
              : "Generate Plan"}
        </Button>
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

      {/* Accept confirmation dialog (audit fix B5, 2026-12-07): accepting a
          stale draft stays allowed, but the dialog states it explicitly. */}
      {acceptTarget ? (
        <AcceptPlanDialog
          planId={acceptTarget.planId}
          planVersion={acceptTarget.version}
          isStale={acceptTarget.isStale}
          staleReason={acceptTarget.staleReason}
          onClose={() => setAcceptTarget(null)}
          onAccepted={(nextData, message) => {
            setData(nextData);
            setAcceptTarget(null);
            setShowAcceptedItemsWithDraft(false);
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

      {/* Shared Availability Block Dialog */}
      {isAddBlockOpen ? (
        <AvailabilityFormDialog
          mode="create"
          block={null}
          timezone={data.timezone}
          defaultStartLocal={defaultBlockRange.defaultStartLocal}
          defaultEndLocal={defaultBlockRange.defaultEndLocal}
          onClose={() => setIsAddBlockOpen(false)}
          onSuccess={(_savedBlock, message) => {
            setIsAddBlockOpen(false);
            setToastMessage(message);
            void loadDate(data.planDate);
            router.refresh();
          }}
        />
      ) : null}

      {/* Auto-dismiss toast (positioned above sticky bar on mobile) */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-[144px] z-50 flex max-w-[380px] items-center gap-3 rounded-control border border-primary/30 bg-surface px-4 py-3 text-[14px] leading-[22px] font-medium text-ink shadow-md lg:bottom-6 lg:text-[13px] lg:leading-5"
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
