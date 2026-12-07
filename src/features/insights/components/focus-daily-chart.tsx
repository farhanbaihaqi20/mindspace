"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import type { InsightDailyBucket } from "@/lib/insights/aggregate";

type FocusDailyChartProps = {
  buckets: ReadonlyArray<InsightDailyBucket>;
  periodLabel: string;
  timezoneTag: string;
};

type ChartDatum = {
  local_date: string;
  short_day: string;
  full_day: string;
  focus_minutes: number;
  completed_focus_sessions: number;
  displayValue: number;
  valueLabel: string;
};

function ChartTooltipContent({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: ChartDatum }>;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-control border border-border bg-surface px-3 py-2 text-[12px] leading-4 text-ink shadow-sm">
      <p className="font-semibold">
        {item.full_day} ({item.local_date})
      </p>
      <p className="mt-0.5 text-muted">
        {item.focus_minutes} menit · {item.completed_focus_sessions} sesi selesai
      </p>
    </div>
  );
}

const emptySubscribe = () => () => {};

export function FocusDailyChart({
  buckets,
  periodLabel,
  timezoneTag,
}: FocusDailyChartProps) {
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const totalMinutes = buckets.reduce(
    (sum, day) => sum + day.focus_minutes,
    0,
  );
  const maxMinutes = buckets.reduce(
    (max, day) => Math.max(max, day.focus_minutes),
    0,
  );

  // If the entire focus series is 0, render an explicit empty state instead of an empty chart (FR-INS-06).
  if (buckets.length === 0 || totalMinutes === 0) {
    return (
      <div
        data-slot="insights-chart-empty"
        className="flex min-h-[140px] w-full flex-col items-center justify-center rounded-control border border-dashed border-border bg-background/60 px-4 py-6 text-center"
      >
        <p className="text-[14px] leading-[22px] font-medium text-ink">
          Belum ada sesi fokus berstatus selesai pada periode ini.
        </p>
        <p className="mt-1 text-[12px] leading-4 text-muted">
          Grafik durasi fokus harian akan tampil setelah ada sesi fokus selesai.
        </p>
      </div>
    );
  }

  const zeroStubHeight = Math.max(2, Math.round(maxMinutes * 0.05));
  const chartData: ChartDatum[] = buckets.map((day) => ({
    local_date: day.local_date,
    short_day: day.short_day,
    full_day: day.full_day,
    focus_minutes: day.focus_minutes,
    completed_focus_sessions: day.completed_focus_sessions,
    displayValue: day.focus_minutes > 0 ? day.focus_minutes : zeroStubHeight,
    valueLabel: `${day.focus_minutes}m`,
  }));

  return (
    <div className="w-full">
      <div
        role="img"
        aria-label={`Grafik batang durasi fokus harian periode ${periodLabel} (${timezoneTag}), total ${totalMinutes} menit.`}
        className="h-[150px] w-full min-w-0 lg:h-[190px]"
      >
        {isClient ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 24, right: 6, left: 6, bottom: 2 }}
              barCategoryGap="22%"
            >
              <XAxis
                dataKey="short_day"
                axisLine={false}
                tickLine={false}
                interval={0}
                tick={{
                  fill: "var(--ms-muted)",
                  fontSize: 12,
                  fontWeight: 500,
                }}
              />
              <Tooltip
                cursor={{ fill: "var(--ms-tint)", fillOpacity: 0.35 }}
                content={<ChartTooltipContent />}
              />
              <Bar
                dataKey="displayValue"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.local_date}
                    fill={
                      entry.focus_minutes > 0
                        ? "var(--ms-primary)"
                        : "var(--ms-border)"
                    }
                  />
                ))}
                <LabelList
                  dataKey="valueLabel"
                  position="top"
                  offset={6}
                  style={{
                    fill: "var(--ms-ink)",
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full animate-pulse rounded-control bg-background/60"
          />
        )}
      </div>

      {/* Screen-reader tabular alternative (FR-INS-06) */}
      <div className="sr-only">
        <table>
          <caption>
            Tabel ringkasan aktivitas harian periode {periodLabel} ({timezoneTag})
          </caption>
          <thead>
            <tr>
              <th scope="col">Hari</th>
              <th scope="col">Tanggal</th>
              <th scope="col">Menit Fokus Selesai</th>
              <th scope="col">Sesi Fokus Selesai</th>
              <th scope="col">Tugas Selesai</th>
              <th scope="col">Check-in</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((day) => (
              <tr key={day.local_date}>
                <td>{day.full_day}</td>
                <td>{day.local_date}</td>
                <td>{day.focus_minutes} menit</td>
                <td>{day.completed_focus_sessions}</td>
                <td>{day.tasks_completed_count}</td>
                <td>{day.has_checkin ? "Tercatat" : "Tidak ada"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
