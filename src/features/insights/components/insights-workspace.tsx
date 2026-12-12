"use client";

import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { FocusDailyChart } from "@/features/insights/components/focus-daily-chart";
import { PeriodPickerSheet } from "@/features/insights/components/period-picker-sheet";
import {
  retryInsightReportAction,
  selectInsightPeriodAction,
} from "@/lib/insights/actions";
import { formatDecimalId } from "@/lib/insights/constants";
import type {
  InsightCheckinAverages,
  InsightDailyBucket,
  InsightMetricsJson,
  InsightNarrativeJson,
} from "@/lib/insights/aggregate";
import type { InsightPageData, LoadInsightResult } from "@/lib/insights/queries";

type InsightsWorkspaceProps = {
  initialResult: LoadInsightResult;
};

type PatternFactRow = {
  label: string;
  value: string;
};

function getPeakFocusBucket(
  buckets: ReadonlyArray<InsightDailyBucket>,
): InsightDailyBucket | null {
  return buckets.reduce<InsightDailyBucket | null>((best, current) => {
    if (current.focus_minutes <= 0) return best;
    if (!best || current.focus_minutes > best.focus_minutes) return current;
    return best;
  }, null);
}

function formatBannerPatternLine(metrics: InsightMetricsJson): string {
  const peakDay = getPeakFocusBucket(metrics.daily_buckets);
  const completedTasks = metrics.sources.tasks.completed_count;
  const totalTasks = metrics.sources.tasks.total_count;
  const avgEnergy = metrics.checkin_averages?.energy ?? null;

  if (metrics.sources.focus_sessions.completed_focus_count > 0 && peakDay) {
    const energySuffix =
      avgEnergy !== null
        ? ` dengan rata-rata energi ${formatDecimalId(avgEnergy)}/5.`
        : ".";
    return `Puncak fokus pada hari ${peakDay.full_day} (${peakDay.focus_minutes} menit) dan ${completedTasks} tugas selesai${energySuffix}`;
  }

  if (avgEnergy !== null) {
    return `Tercatat ${completedTasks} dari ${totalTasks} tugas selesai dengan rata-rata energi ${formatDecimalId(avgEnergy)}/5.`;
  }

  return `Tercatat ${completedTasks} dari ${totalTasks} tugas selesai pada ${metrics.distinct_data_days} hari aktif.`;
}

function formatMobileBannerPatternLine(metrics: InsightMetricsJson): string {
  const peakDay = getPeakFocusBucket(metrics.daily_buckets);
  const completedTasks = metrics.sources.tasks.completed_count;
  const avgEnergy = metrics.checkin_averages?.energy ?? null;

  if (metrics.sources.focus_sessions.completed_focus_count > 0 && peakDay) {
    const energySuffix =
      avgEnergy !== null ? ` · energi ${formatDecimalId(avgEnergy)}/5` : "";
    return `Puncak ${peakDay.full_day} ${peakDay.focus_minutes} mnt · ${completedTasks} tugas selesai${energySuffix}`;
  }

  if (avgEnergy !== null) {
    return `${completedTasks} tugas selesai · energi rata-rata ${formatDecimalId(avgEnergy)}/5`;
  }

  return `${completedTasks} tugas selesai pada ${metrics.distinct_data_days} hari aktif`;
}

function buildPatternFactRows(
  metrics: InsightMetricsJson,
  narrative: InsightNarrativeJson,
): PatternFactRow[] {
  const rows: PatternFactRow[] = [];

  rows.push({
    label: "Cakupan",
    value: `${metrics.distinct_data_days} dari ${metrics.period_days} hari terisi (${narrative.period_label} · ${metrics.timezone_tag})`,
  });

  const avg = metrics.checkin_averages;
  if (avg) {
    const dims: string[] = [];
    if (avg.mood !== null) dims.push(`mood ${formatDecimalId(avg.mood)}/5`);
    if (avg.energy !== null)
      dims.push(`energi ${formatDecimalId(avg.energy)}/5`);
    if (avg.stress !== null)
      dims.push(`stres ${formatDecimalId(avg.stress)}/5`);
    if (avg.focus !== null) dims.push(`fokus ${formatDecimalId(avg.focus)}/5`);

    if (dims.length > 0) {
      rows.push({
        label: "Check-in",
        value: `${dims.join(" · ")} (${metrics.sources.daily_checkins.valid_days} hari)`,
      });
    }
  }

  if (
    metrics.sources.tasks.total_count > 0 ||
    metrics.sources.tasks.completed_count > 0
  ) {
    rows.push({
      label: "Tugas selesai",
      value: `${metrics.sources.tasks.completed_count} dari ${metrics.sources.tasks.total_count} tugas`,
    });
  }

  const peakDay = getPeakFocusBucket(metrics.daily_buckets);
  if (metrics.sources.focus_sessions.completed_focus_count > 0) {
    const focusParts = [
      `${metrics.sources.focus_sessions.total_focus_minutes} mnt`,
      `${metrics.sources.focus_sessions.completed_focus_count} sesi`,
    ];
    if (metrics.sources.focus_sessions.completed_break_count > 0) {
      focusParts.push(
        `${metrics.sources.focus_sessions.completed_break_count} pemulihan`,
      );
    }
    if (peakDay) {
      focusParts.push(
        `tertinggi ${peakDay.full_day} ${peakDay.focus_minutes} mnt`,
      );
    }
    rows.push({
      label: "Fokus",
      value: focusParts.join(" · "),
    });
  } else {
    rows.push({
      label: "Fokus",
      value: "0 mnt · belum ada sesi fokus selesai",
    });
  }

  const daysWithTask = metrics.daily_buckets.filter(
    (d) => d.tasks_completed_count > 0,
  ).length;
  const daysWithFocus = metrics.daily_buckets.filter(
    (d) => d.completed_focus_sessions > 0,
  ).length;
  rows.push({
    label: "Distribusi",
    value: `${metrics.sources.daily_checkins.valid_days} hari check-in · ${daysWithTask} hari tugas · ${daysWithFocus} hari fokus`,
  });

  return rows.slice(0, 5);
}

function formatCheckinAverageSubtitle(
  averages: InsightCheckinAverages | null,
): string {
  if (!averages) {
    return "Belum ada catatan check-in pada periode ini";
  }

  const parts: string[] = [];
  if (averages.mood !== null) {
    parts.push(`mood ${formatDecimalId(averages.mood)}`);
  }
  if (averages.energy !== null) {
    parts.push(`energi ${formatDecimalId(averages.energy)}`);
  }
  if (averages.stress !== null) {
    parts.push(`stres ${formatDecimalId(averages.stress)}`);
  }
  if (averages.focus !== null) {
    parts.push(`fokus ${formatDecimalId(averages.focus)}`);
  }

  if (parts.length === 0) {
    return "Belum ada isian dimensi check-in pada periode ini";
  }

  return `Rata-rata ${parts.join(" · ")}`;
}

export function InsightsWorkspace({ initialResult }: InsightsWorkspaceProps) {
  const [reportData, setReportData] = React.useState<InsightPageData | null>(
    initialResult.ok ? initialResult.data : null,
  );
  const [errorState, setErrorState] = React.useState<{
    message: string;
    weekOffset: number;
  } | null>(
    initialResult.ok
      ? null
      : {
          message: initialResult.error,
          weekOffset: initialResult.selectedWeekOffset,
        },
  );
  const [selectedWeekOffset, setSelectedWeekOffset] = React.useState<number>(
    initialResult.ok
      ? initialResult.data.selectedWeekOffset
      : initialResult.selectedWeekOffset,
  );
  const [isLoadingArea, setIsLoadingArea] = React.useState(false);
  const [isPatternsOpenMobile, setIsPatternsOpenMobile] = React.useState(false);
  const [isMobilePeriodSheetOpen, setIsMobilePeriodSheetOpen] =
    React.useState(false);

  const periodOptions = initialResult.ok
    ? (reportData?.periodOptions ?? initialResult.data.periodOptions)
    : initialResult.periodOptions;
  const activeTimezone = initialResult.ok
    ? (reportData?.timezone ?? initialResult.data.timezone)
    : initialResult.timezone;

  async function handlePeriodChange(nextOffset: number) {
    setSelectedWeekOffset(nextOffset);
    setIsLoadingArea(true);
    setErrorState(null);

    try {
      const result = await selectInsightPeriodAction(nextOffset);
      if (!result.ok) {
        setReportData(null);
        setErrorState({
          message: result.message,
          weekOffset: nextOffset,
        });
        return;
      }
      setReportData(result.data);
      setErrorState(null);
    } catch {
      setReportData(null);
      setErrorState({
        message: "Gagal memuat laporan periode ini. Silakan coba lagi.",
        weekOffset: nextOffset,
      });
    } finally {
      setIsLoadingArea(false);
    }
  }

  async function handleRetry() {
    const targetOffset = errorState?.weekOffset ?? selectedWeekOffset;
    setIsLoadingArea(true);

    try {
      const result = await retryInsightReportAction(targetOffset);
      if (!result.ok) {
        setReportData(null);
        setErrorState({
          message: result.message,
          weekOffset: targetOffset,
        });
        return;
      }
      setReportData(result.data);
      setErrorState(null);
    } catch {
      setReportData(null);
      setErrorState({
        message: "Gagal menyusun laporan perkembangan. Silakan coba lagi.",
        weekOffset: targetOffset,
      });
    } finally {
      setIsLoadingArea(false);
    }
  }

  const activePeriod =
    periodOptions.find((opt) => opt.weekOffset === selectedWeekOffset) ??
    periodOptions[0];

  const activePeriodDisplayLabel = reportData
    ? `${activePeriod.rangeLabel} (${reportData.metrics.distinct_data_days}/${reportData.metrics.period_days} hari · ${activePeriod.timezoneTag})`
    : activePeriod.desktopLabel;

  const mobileSelectSuffix = reportData
    ? `${reportData.metrics.distinct_data_days}/${reportData.metrics.period_days} hari · ${reportData.selectedPeriod.timezoneTag}`
    : `${activePeriod.periodStart ? "7 hari" : ""} · ${activePeriod.timezoneTag}`;

  return (
    <div className="flex w-full flex-col gap-5 lg:gap-6">
      <BackButton fallbackHref="/dashboard" className="self-start" />
      {/* Title Row (Desktop 48:59) + Period Selector (Desktop select / Mobile 44px button + bottom sheet) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="hidden lg:flex lg:flex-col">
          <h1 className="text-[28px] leading-[36px] font-semibold text-ink">
            Laporan Perkembangan Personal
          </h1>
          <p className="text-[14px] leading-[22px] font-normal text-muted">
            Ringkasan deskriptif aktivitasmu selama 7 hari—bukan penilaian atau
            diagnosis klinis.
          </p>
        </div>

        {/* Accessible heading on mobile without altering 51:2 layout */}
        <h1 className="sr-only lg:hidden">Weekly Insight</h1>

        {/* Mobile Period Trigger (44px button opening bottom sheet; replaces giant native select popup) */}
        <div className="w-full lg:hidden">
          <button
            type="button"
            data-slot="insight-period-mobile-trigger"
            aria-label={`Pilih periode laporan (${activeTimezone})`}
            aria-haspopup="dialog"
            aria-expanded={isMobilePeriodSheetOpen}
            disabled={isLoadingArea}
            onClick={() => setIsMobilePeriodSheetOpen(true)}
            className="flex h-[44px] min-h-[44px] w-full items-center justify-between gap-2 rounded-control border border-border bg-surface pr-3 pl-4 text-left text-[14px] leading-5 font-medium text-ink transition-colors hover:bg-tint/30 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none disabled:opacity-60"
          >
            <span className="truncate">
              {isLoadingArea ? "Memuat..." : activePeriodDisplayLabel}
            </span>
            {isLoadingArea ? (
              <Spinner size={20} />
            ) : (
              <MaterialIcon
                name="expand_more"
              size={20}
                className="shrink-0 text-muted"
              />
            )}
          </button>
        </div>

        {/* Desktop Period Select (unchanged) */}
        <div className="relative hidden w-auto min-w-[290px] shrink-0 lg:block">
          <label htmlFor="insight-period-select" className="sr-only">
            Pilih periode laporan ({activeTimezone})
          </label>
          <Select
            id="insight-period-select"
            aria-label="Pilih periode laporan"
            value={selectedWeekOffset}
            disabled={isLoadingArea}
            onChange={(event) => {
              const parsed = Number(event.target.value);
              if (Number.isInteger(parsed)) {
                void handlePeriodChange(parsed);
              }
            }}
            className="font-medium"
          >
            {periodOptions.map((option) => (
              <option key={option.weekOffset} value={option.weekOffset}>
                {option.weekOffset === selectedWeekOffset && reportData
                  ? `${option.rangeLabel} (${reportData.metrics.distinct_data_days}/${reportData.metrics.period_days} hari · ${option.timezoneTag})`
                  : option.desktopLabel}
              </option>
            ))}
          </Select>
          <span className="sr-only" data-slot="insight-period-meta">
            {activePeriod.rangeLabel} · {activeTimezone} · {mobileSelectSuffix}
          </span>
        </div>
      </div>

      {isMobilePeriodSheetOpen ? (
        <PeriodPickerSheet
          options={periodOptions}
          selectedWeekOffset={selectedWeekOffset}
          activeTimezone={activeTimezone}
          currentCoverageLabel={reportData ? activePeriodDisplayLabel : null}
          onSelect={(offset) => {
            setIsMobilePeriodSheetOpen(false);
            if (offset !== selectedWeekOffset) {
              void handlePeriodChange(offset);
            }
          }}
          onClose={() => setIsMobilePeriodSheetOpen(false)}
        />
      ) : null}

      {/* Loading area state when switching period or retrying */}
      {isLoadingArea ? (
        <div
          role="status"
          aria-label="Memuat laporan periode terpilih"
          className="flex w-full flex-col gap-4 lg:gap-6"
        >
          <div className="flex items-center justify-center gap-3 py-2">
            <Spinner size={40} />
            <span className="text-[14px] leading-5 font-medium text-ink">
              Memuat...
            </span>
          </div>
          <div className="h-[116px] animate-pulse rounded-card border border-border bg-tint p-4 lg:p-6" />
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 lg:gap-6">
            <div className="hidden h-[128px] rounded-card border border-border bg-surface p-6 lg:block" />
            <div className="h-[92px] rounded-card border border-border bg-surface p-4 lg:h-[128px] lg:p-6" />
            <div className="h-[92px] rounded-card border border-border bg-surface p-4 lg:h-[128px] lg:p-6" />
          </div>
          <div className="h-[260px] rounded-card border border-border bg-surface p-4 lg:h-[310px] lg:p-6" />
        </div>
      ) : null}

      {/* Error / Failed state (FR-INS-08) — NEVER render half-baked data */}
      {!isLoadingArea && errorState ? (
        <Card
          tone="surface"
          size="lg"
          role="alert"
          data-slot="insights-error-card"
          className="flex flex-col gap-4 p-4 lg:p-6"
        >
          <div className="flex items-start gap-3">
            <MaterialIcon
              name="error_outline"
              size={22}
              className="mt-0.5 shrink-0 text-danger"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-danger uppercase">
                Status Laporan: Gagal Diproses
              </p>
              <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                Laporan perkembangan belum dapat ditampilkan
              </h2>
              <p className="text-[14px] leading-[22px] text-muted">
                {errorState.message}
              </p>
              <p className="text-[12px] leading-4 font-medium text-muted">
                Periode: {activePeriod.rangeLabel} · Zona waktu:{" "}
                {activeTimezone} ({activePeriod.timezoneTag})
              </p>
            </div>
          </div>
          <div>
            <Button
              type="button"
              variant="primary"
              onClick={() => void handleRetry()}
              className="min-h-[44px] w-full sm:w-auto"
            >
              Coba Lagi
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Insufficient Data state (FR-INS-04) — trimmed, NO trends, patterns, or charts */}
      {!isLoadingArea &&
      !errorState &&
      reportData &&
      reportData.status === "insufficient_data" ? (
        <Card
          tone="tint"
          size="lg"
          data-slot="insights-insufficient-card"
          className="flex flex-col gap-3 p-4 lg:p-6"
        >
          <div className="flex items-start gap-3 lg:gap-6">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-surface lg:size-16">
              <Image
                src="/assets/mori/mori-confused.png"
                alt="MORI memberi tahu data mingguan belum cukup"
                width={64}
                height={64}
                className="size-full object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-primary uppercase">
                Belum Cukup Data · {reportData.metrics.distinct_data_days} /{" "}
                {reportData.metrics.min_distinct_days} hari
              </p>
              <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                Belum cukup data untuk menyusun pola mingguan
              </h2>
              <p className="text-[14px] leading-[22px] text-ink">
                Baru tercatat {reportData.metrics.distinct_data_days} dari{" "}
                {reportData.metrics.min_distinct_days} hari, kurang{" "}
                {reportData.metrics.missing_days} hari lagi.
              </p>

              <div className="mt-1 flex flex-col divide-y divide-border/70 border-t border-border/70">
                <div className="flex items-baseline justify-between gap-3 py-2 text-[14px] leading-[22px]">
                  <span className="font-medium text-ink">
                    Isi check-in harian
                  </span>
                  <span className="text-right text-muted">
                    Mood, energi, stres, fokus
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2 text-[14px] leading-[22px]">
                  <span className="font-medium text-ink">
                    Tandai tugas selesai
                  </span>
                  <span className="text-right text-muted">Halaman Tugas</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2 text-[14px] leading-[22px]">
                  <span className="font-medium text-ink">
                    Selesaikan sesi fokus
                  </span>
                  <span className="text-right text-muted">
                    Focus &amp; Recovery
                  </span>
                </div>
              </div>

              <p className="pt-1 text-[12px] leading-4 font-medium text-muted">
                Sumber: Check-in (
                {reportData.metrics.sources.daily_checkins.valid_days} hari) ·
                Tugas ({reportData.metrics.sources.tasks.completed_count}) ·
                Fokus (
                {reportData.metrics.sources.focus_sessions.completed_focus_count}
                ) · {reportData.narrative.digital_source_note}
              </p>

              {reportData.metrics.anomalies.length > 0 ? (
                <div
                  data-slot="insights-anomalies-note"
                  className="border-t border-border/70 pt-2 text-[12px] leading-4 font-medium text-muted"
                >
                  Catatan validasi: {reportData.metrics.anomalies.join(" ")}
                </div>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      {/* Ready state (FR-INS-05, FR-INS-06, FR-INS-07) */}
      {!isLoadingArea &&
      !errorState &&
      reportData &&
      reportData.status === "ready" ? (
        <>
          {/* Insight Banner: compact on mobile (<=180px) and unchanged S11.1 on desktop */}
          <Card
            tone="tint"
            size="lg"
            data-slot="insights-banner"
            className="flex items-center gap-3 px-4 py-3 lg:gap-6 lg:p-6"
          >
            <div className="relative size-11 shrink-0 overflow-hidden rounded-full border border-border bg-surface lg:size-16">
              <Image
                src="/assets/mori/mori-read.png"
                alt="MORI membaca ringkasan perkembangan mingguan"
                width={64}
                height={64}
                className="size-full object-cover"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5 lg:gap-1">
              <p className="hidden text-[12px] leading-4 font-medium tracking-[0.12px] text-primary lg:block">
                {reportData.narrative.coverage_summary}
              </p>
              <p className="truncate text-[12px] leading-4 font-medium text-primary lg:hidden">
                {reportData.metrics.distinct_data_days}/
                {reportData.metrics.period_days} hari ·{" "}
                {reportData.selectedPeriod.timezoneTag} ·{" "}
                {reportData.metrics.sources.digital_activity_logs.log_count > 0
                  ? `Digital ${reportData.metrics.sources.digital_activity_logs.total_minutes} mnt`
                  : "Belum ada catatan digital"}
              </p>
              <p className="hidden text-[16px] leading-6 text-ink lg:block">
                {formatBannerPatternLine(reportData.metrics)}
              </p>
              <p className="line-clamp-2 text-[14px] leading-5 text-ink lg:hidden">
                {formatMobileBannerPatternLine(reportData.metrics)}
              </p>
            </div>
          </Card>

          {/* Metrics Row (Desktop 48:75 = 3 cards / Mobile 51:16 = 2 cards) */}
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 lg:gap-6">
            {/* Desktop Card 1: Check-in Tercatat */}
            <Card
              tone="surface"
              size="lg"
              data-slot="metric-checkin"
              className="hidden flex-col gap-1 p-6 lg:flex"
            >
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted">
                CHECK-IN TERCATAT
              </p>
              <p className="text-[28px] leading-[36px] font-semibold text-ink">
                {reportData.metrics.sources.daily_checkins.valid_days} /{" "}
                {reportData.metrics.period_days} hari
              </p>
              <p className="text-[14px] leading-[22px] text-muted">
                {formatCheckinAverageSubtitle(
                  reportData.metrics.checkin_averages,
                )}
              </p>
            </Card>

            {/* Card 2: Tugas Selesai */}
            <Card
              tone="surface"
              size="lg"
              data-slot="metric-tasks"
              className="flex flex-col gap-1 p-4 lg:p-6"
            >
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted">
                TUGAS SELESAI
              </p>
              <p className="hidden text-[28px] leading-[36px] font-semibold text-ink lg:block">
                {reportData.metrics.sources.tasks.completed_count} tugas
              </p>
              <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
                Dari {reportData.metrics.sources.tasks.total_count} tugas dalam
                periode
              </p>
              <p className="text-[22px] leading-[28px] font-semibold text-ink lg:hidden">
                {reportData.metrics.sources.tasks.completed_count} /{" "}
                {reportData.metrics.sources.tasks.total_count}
              </p>
            </Card>

            {/* Card 3: Durasi Fokus */}
            <Card
              tone="surface"
              size="lg"
              data-slot="metric-focus"
              className="flex flex-col gap-1 p-4 lg:p-6"
            >
              <p className="hidden text-[12px] leading-4 font-medium tracking-[0.12px] text-muted lg:block">
                DURASI FOKUS
              </p>
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted lg:hidden">
                TOTAL FOKUS
              </p>
              <p className="hidden text-[28px] leading-[36px] font-semibold text-ink lg:block">
                {reportData.metrics.sources.focus_sessions.total_focus_minutes}{" "}
                menit
              </p>
              <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
                {
                  reportData.metrics.sources.focus_sessions
                    .completed_focus_count
                }{" "}
                sesi fokus ·{" "}
                {
                  reportData.metrics.sources.focus_sessions
                    .completed_break_count
                }{" "}
                sesi pemulihan
              </p>
              <p className="text-[22px] leading-[28px] font-semibold text-ink lg:hidden">
                {reportData.metrics.sources.focus_sessions.total_focus_minutes}{" "}
                mnt
              </p>
            </Card>
          </div>

          {/* Chart Card (Desktop 48:88 / Mobile 51:23) */}
          <Card
            tone="surface"
            size="lg"
            data-slot="insights-chart-card"
            className="flex flex-col gap-2 p-4 lg:gap-4 lg:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <h2 className="hidden text-[18px] leading-[26px] font-semibold text-ink lg:block">
                  Durasi Fokus Harian (Menit)
                </h2>
                <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
                  Perbandingan menit fokus
                </p>
                <h2 className="text-[16px] leading-6 font-semibold text-ink lg:hidden">
                  Fokus Harian (Menit)
                </h2>
              </div>
              <div className="hidden items-center gap-1.5 lg:flex">
                <span
                  aria-hidden="true"
                  className="size-3 shrink-0 rounded-badge bg-primary"
                />
                <span className="text-[12px] leading-4 font-medium text-ink">
                  Fokus (mnt)
                </span>
              </div>
            </div>

            <div className="hidden h-px w-full bg-border lg:block" />

            <FocusDailyChart
              buckets={
                reportData.metrics.daily_buckets as ReadonlyArray<InsightDailyBucket>
              }
              periodLabel={reportData.narrative.period_label}
              timezoneTag={reportData.selectedPeriod.timezoneTag}
            />

            <div className="hidden h-px w-full bg-border lg:block" />

            <p className="text-[14px] leading-[22px] text-muted">
              {reportData.narrative.chart_text_summary}
            </p>
          </Card>

          {/* Pola Minggu Ini (collapsed disclosure on mobile, expanded on desktop) */}
          <Card
            tone="surface"
            size="lg"
            data-slot="insights-patterns-card"
            className="flex flex-col p-4 lg:p-6"
          >
            <button
              type="button"
              aria-expanded={isPatternsOpenMobile}
              aria-controls="insights-patterns-panel"
              onClick={() => setIsPatternsOpenMobile((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left lg:hidden"
            >
              <span className="text-[16px] leading-6 font-semibold text-ink">
                Pola Minggu Ini
              </span>
              <MaterialIcon
                name={isPatternsOpenMobile ? "expand_less" : "expand_more"}
                size={20}
                className="shrink-0 text-muted"
              />
            </button>

            <h2 className="hidden pb-3 text-[18px] leading-[26px] font-semibold text-ink lg:block">
              Pola Minggu Ini
            </h2>

            <div
              id="insights-patterns-panel"
              className={
                isPatternsOpenMobile
                  ? "mt-2 flex flex-col divide-y divide-border border-t border-border lg:mt-0"
                  : "hidden flex-col divide-y divide-border border-t border-border lg:flex"
              }
            >
              {buildPatternFactRows(
                reportData.metrics,
                reportData.narrative,
              ).map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-0.5 py-2.5 text-[14px] leading-[22px] sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <span className="shrink-0 font-medium text-muted">
                    {row.label}
                  </span>
                  <span className="text-ink sm:text-right">{row.value}</span>
                </div>
              ))}

              {reportData.metrics.anomalies.length > 0 ? (
                <p
                  data-slot="insights-anomalies-note"
                  className="pt-2.5 text-[12px] leading-4 font-medium text-muted"
                >
                  Catatan validasi: {reportData.metrics.anomalies.join(" ")}
                </p>
              ) : null}
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}
