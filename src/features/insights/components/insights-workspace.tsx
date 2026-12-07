"use client";

import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { FocusDailyChart } from "@/features/insights/components/focus-daily-chart";
import {
  retryInsightReportAction,
  selectInsightPeriodAction,
} from "@/lib/insights/actions";
import { formatDecimalId } from "@/lib/insights/constants";
import type {
  InsightCheckinAverages,
  InsightDailyBucket,
} from "@/lib/insights/aggregate";
import type { InsightPageData, LoadInsightResult } from "@/lib/insights/queries";

type InsightsWorkspaceProps = {
  initialResult: LoadInsightResult;
};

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

  const mobileSelectSuffix = reportData
    ? `${reportData.metrics.distinct_data_days}/${reportData.metrics.period_days} hari · ${reportData.selectedPeriod.timezoneTag}`
    : `${activePeriod.periodStart ? "7 hari" : ""} · ${activePeriod.timezoneTag}`;

  return (
    <div className="flex w-full flex-col gap-4 lg:gap-6">
      {/* Title Row (Desktop 48:59) + Period Selector (Desktop 48:64 / Mobile 51:9) */}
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

        <div className="relative w-full shrink-0 lg:w-auto lg:min-w-[290px]">
          <label htmlFor="insight-period-select" className="sr-only">
            Pilih periode laporan ({activeTimezone})
          </label>
          <select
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
            className="h-[44px] min-h-[44px] w-full appearance-none rounded-control border border-border bg-surface pr-10 pl-4 text-[14px] leading-5 font-medium text-ink transition-colors outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60 lg:border-[1.5px] lg:border-primary/75"
          >
            {periodOptions.map((option) => (
              <option key={option.weekOffset} value={option.weekOffset}>
                {option.weekOffset === selectedWeekOffset && reportData
                  ? `${option.rangeLabel} (${reportData.metrics.distinct_data_days}/${reportData.metrics.period_days} hari · ${option.timezoneTag})`
                  : option.desktopLabel}
              </option>
            ))}
          </select>
          <MaterialIcon
            name="arrow_drop_down"
            size={20}
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
          />
          <span className="sr-only" data-slot="insight-period-meta">
            {activePeriod.rangeLabel} · {activeTimezone} · {mobileSelectSuffix}
          </span>
        </div>
      </div>

      {/* Loading area state when switching period or retrying */}
      {isLoadingArea ? (
        <div
          role="status"
          aria-label="Memuat laporan periode terpilih"
          className="flex w-full animate-pulse flex-col gap-4 lg:gap-6"
        >
          <div className="h-[116px] rounded-card border border-border bg-tint p-4 lg:p-6" />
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

      {/* Insufficient Data state (FR-INS-04) — NO trends, patterns, or charts */}
      {!isLoadingArea &&
      !errorState &&
      reportData &&
      reportData.status === "insufficient_data" ? (
        <Card
          tone="tint"
          size="lg"
          data-slot="insights-insufficient-card"
          className="flex flex-col gap-4 p-4 lg:p-6"
        >
          <div className="flex items-start gap-4 lg:gap-6">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-surface lg:size-16">
              <Image
                src="/assets/mori/mori-confused.png"
                alt="MORI memberi tahu data mingguan belum cukup"
                width={64}
                height={64}
                className="size-full object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-primary uppercase">
                Belum Cukup Data · {reportData.metrics.distinct_data_days} dari{" "}
                {reportData.metrics.min_distinct_days} hari terisi
              </p>
              <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                Belum cukup data untuk menyusun pola mingguan
              </h2>
              <p className="text-[14px] leading-[22px] text-ink lg:text-[16px] lg:leading-6">
                Pada periode{" "}
                <span className="font-medium">
                  {reportData.narrative.period_label}
                </span>{" "}
                ({reportData.timezone} · {reportData.selectedPeriod.timezoneTag}
                ), baru tercatat{" "}
                <span className="font-medium">
                  {reportData.metrics.distinct_data_days} hari
                </span>{" "}
                data yang valid dan masih kurang{" "}
                <span className="font-medium">
                  {reportData.metrics.missing_days} hari
                </span>{" "}
                lagi untuk mencapai ambang minimal{" "}
                {reportData.metrics.min_distinct_days} hari berbeda.
              </p>

              <div className="flex flex-col gap-1 pt-1">
                <p className="text-[14px] leading-[22px] font-medium text-ink">
                  Yang dapat dicatat terlebih dahulu:
                </p>
                <ul className="list-disc space-y-1 pl-5 text-[14px] leading-[22px] text-ink">
                  {reportData.narrative.guidance.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <p className="pt-1 text-[12px] leading-4 font-medium text-muted">
                Cakupan sumber: Check-in ({reportData.metrics.sources.daily_checkins.valid_days}{" "}
                hari), Tugas selesai ({reportData.metrics.sources.tasks.completed_count}),{" "}
                Sesi fokus selesai ({reportData.metrics.sources.focus_sessions.completed_focus_count}).{" "}
                {reportData.narrative.digital_source_note}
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
          {/* Insight Banner (Desktop 48:69 / Mobile 51:12) */}
          <Card
            tone="tint"
            size="lg"
            data-slot="insights-banner"
            className="flex items-start gap-4 p-4 lg:items-center lg:gap-6 lg:p-6"
          >
            <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-surface lg:size-16">
              <Image
                src="/assets/mori/mori-read.png"
                alt="MORI membaca ringkasan perkembangan mingguan"
                width={64}
                height={64}
                className="size-full object-cover"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="text-[12px] leading-4 font-medium tracking-[0.12px] text-primary">
                {reportData.narrative.coverage_summary}
              </p>
              <p className="text-[14px] leading-[22px] text-ink lg:text-[16px] lg:leading-6">
                {reportData.narrative.lead_summary}
              </p>

              {reportData.narrative.bullets.length > 1 ? (
                <ul className="list-disc space-y-1 pl-5 text-[14px] leading-[22px] text-ink">
                  {reportData.narrative.bullets.slice(1).map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}

              {reportData.metrics.anomalies.length > 0 ? (
                <p
                  data-slot="insights-anomalies-note"
                  className="pt-1 text-[12px] leading-4 font-medium text-muted"
                >
                  Catatan validasi: {reportData.metrics.anomalies.join(" ")}
                </p>
              ) : null}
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
        </>
      ) : null}
    </div>
  );
}
