import { formatInTimeZone } from "date-fns-tz";
import { summarizeFocusSessionsR4 } from "@/lib/focus/constants";
import {
  formatDecimalId,
  formatFullWeekdayId,
  formatShortWeekdayId,
  INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE,
  INSIGHT_MAX_NARRATIVE_BULLETS,
  INSIGHT_MIN_DISTINCT_DAYS,
  INSIGHT_PERIOD_DAYS,
  isValidLocalDateString,
  listPeriodLocalDates,
  MOOD_NUMERIC_SCORES,
  type InsightPeriodOption,
} from "@/lib/insights/constants";
import type {
  DailyCheckinRow,
  FocusSessionRow,
  TaskRow,
} from "@/types/database";

export type InsightDailyBucket = {
  local_date: string;
  short_day: string;
  full_day: string;
  has_checkin: boolean;
  checkin_mood: number | null;
  checkin_energy: number | null;
  checkin_stress: number | null;
  checkin_focus: number | null;
  tasks_completed_count: number;
  focus_minutes: number;
  focus_seconds: number;
  completed_focus_sessions: number;
  completed_break_sessions: number;
  has_any_data: boolean;
};

export type InsightCheckinAverages = {
  mood: number | null;
  energy: number | null;
  stress: number | null;
  focus: number | null;
  sleep_minutes: number | null;
  counts: {
    mood: number;
    energy: number;
    stress: number;
    focus: number;
    sleep_minutes: number;
  };
};

export type InsightMetricsJson = {
  period_start: string;
  period_end: string;
  period_days: number;
  timezone: string;
  timezone_tag: string;
  min_distinct_days: number;
  distinct_data_days: number;
  missing_days: number;
  coverage_ratio: number;
  source_fingerprint: string;
  sources: {
    daily_checkins: {
      available: true;
      valid_days: number;
      duplicate_count: number;
      empty_count: number;
    };
    tasks: {
      available: true;
      completed_count: number;
      total_count: number;
      due_in_period_count: number;
    };
    focus_sessions: {
      available: true;
      completed_focus_count: number;
      completed_break_count: number;
      total_focus_minutes: number;
      total_focus_seconds: number;
      excluded_non_completed_count: number;
    };
    digital_activity_logs: {
      available: false;
      note: string;
    };
  };
  checkin_averages: InsightCheckinAverages | null;
  daily_buckets: InsightDailyBucket[];
  anomalies: string[];
};

export type InsightNarrativeJson = {
  status: "ready" | "insufficient_data";
  period_start: string;
  period_end: string;
  period_label: string;
  timezone: string;
  timezone_tag: string;
  distinct_data_days: number;
  min_distinct_days: number;
  missing_days: number;
  coverage_summary: string;
  lead_summary: string;
  bullets: string[];
  chart_text_summary: string;
  guidance: string[];
  digital_source_note: string;
  anomalies: string[];
};

export type InsightComputedReport = {
  status: "ready" | "insufficient_data";
  metricsJson: InsightMetricsJson;
  insightsJson: InsightNarrativeJson;
};

export type InsightCheckinInput = Pick<
  DailyCheckinRow,
  | "id"
  | "local_date"
  | "mood"
  | "energy"
  | "stress"
  | "focus"
  | "sleep_minutes"
  | "created_at"
  | "updated_at"
>;

export type InsightTaskInput = Pick<
  TaskRow,
  | "id"
  | "status"
  | "deadline_at"
  | "completed_at"
  | "archived_at"
  | "created_at"
  | "updated_at"
>;

export type InsightFocusSessionInput = Pick<
  FocusSessionRow,
  | "id"
  | "status"
  | "phase"
  | "started_at"
  | "ended_at"
  | "planned_seconds"
  | "actual_seconds"
  | "created_at"
  | "updated_at"
>;

function parseValidTimestamp(iso: string | null | undefined): number | null {
  if (!iso || typeof iso !== "string") return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function isValidScale1to5(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

function isValidMood(value: unknown): value is keyof typeof MOOD_NUMERIC_SCORES {
  return typeof value === "string" && value in MOOD_NUMERIC_SCORES;
}

function isValidSleepMinutes(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 1440
  );
}

function hasAnyValidCheckinValue(row: InsightCheckinInput): boolean {
  return (
    isValidMood(row.mood) ||
    isValidScale1to5(row.energy) ||
    isValidScale1to5(row.stress) ||
    isValidScale1to5(row.focus) ||
    isValidSleepMinutes(row.sleep_minutes)
  );
}

function roundOneDecimal(sum: number, count: number): number | null {
  if (count <= 0) return null;
  return Math.round((sum / count) * 10) / 10;
}

function buildSourceFingerprint({
  periodOption,
  checkins,
  tasks,
  focusSessions,
}: {
  periodOption: InsightPeriodOption;
  checkins: ReadonlyArray<InsightCheckinInput>;
  tasks: ReadonlyArray<InsightTaskInput>;
  focusSessions: ReadonlyArray<InsightFocusSessionInput>;
}): string {
  const checkinSig = [...checkins]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((c) => `${c.id}:${c.updated_at}`)
    .join(",");

  const taskSig = [...tasks]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((t) => `${t.id}:${t.status}:${t.updated_at}`)
    .join(",");

  const sessionSig = [...focusSessions]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(
      (s) =>
        `${s.id}:${s.status}:${s.phase}:${s.actual_seconds}:${s.updated_at}`,
    )
    .join(",");

  return [
    periodOption.periodStart,
    periodOption.periodEnd,
    periodOption.timezone,
    `c=${checkinSig}`,
    `t=${taskSig}`,
    `f=${sessionSig}`,
    `min=${INSIGHT_MIN_DISTINCT_DAYS}`,
  ].join("|");
}

/**
 * Pure deterministic validator, R4 focus aggregator, descriptive metrics
 * calculator, and non-diagnostic Indonesian narrative builder for S11.
 */
export function buildInsightReportPayload({
  periodOption,
  checkins,
  tasks,
  focusSessions,
}: {
  periodOption: InsightPeriodOption;
  checkins: ReadonlyArray<InsightCheckinInput>;
  tasks: ReadonlyArray<InsightTaskInput>;
  focusSessions: ReadonlyArray<InsightFocusSessionInput>;
}): InsightComputedReport {
  const { periodStart, periodEnd, timezone, timezoneTag, rangeLabel } =
    periodOption;

  const periodDates = listPeriodLocalDates(periodStart, periodEnd, timezone);
  const periodDateSet = new Set(periodDates);
  const anomalies: string[] = [];

  // -------------------------------------------------------------------------
  // 1. Validate & clean daily_checkins (FR-INS-03)
  // -------------------------------------------------------------------------
  const checkinByDate = new Map<string, InsightCheckinInput>();
  let duplicateCheckinCount = 0;
  let emptyCheckinCount = 0;

  for (const row of checkins) {
    if (!isValidLocalDateString(row.local_date)) {
      anomalies.push(
        `Catatan check-in dengan tanggal tidak valid (${String(row.local_date)}) diabaikan.`,
      );
      continue;
    }

    if (!periodDateSet.has(row.local_date)) {
      anomalies.push(
        `Catatan check-in pada ${row.local_date} berada di luar periode laporan dan diabaikan.`,
      );
      continue;
    }

    const existing = checkinByDate.get(row.local_date);
    if (existing) {
      duplicateCheckinCount += 1;
      const existingUpdated = parseValidTimestamp(existing.updated_at) ?? 0;
      const currentUpdated = parseValidTimestamp(row.updated_at) ?? 0;
      if (currentUpdated >= existingUpdated) {
        checkinByDate.set(row.local_date, row);
      }
      continue;
    }

    checkinByDate.set(row.local_date, row);
  }

  if (duplicateCheckinCount > 0) {
    anomalies.push(
      `Ditemukan ${duplicateCheckinCount} duplikat check-in pada tanggal lokal yang sama; hanya pembaruan terbaru yang dipakai.`,
    );
  }

  const validCheckinByDate = new Map<string, InsightCheckinInput>();
  for (const [localDate, row] of checkinByDate.entries()) {
    if (!hasAnyValidCheckinValue(row)) {
      emptyCheckinCount += 1;
      continue;
    }
    validCheckinByDate.set(localDate, row);
  }

  if (emptyCheckinCount > 0) {
    anomalies.push(
      `${emptyCheckinCount} catatan check-in tanpa nilai isian diabaikan dari metrik.`,
    );
  }

  // -------------------------------------------------------------------------
  // 2. Validate & filter tasks in period (FR-INS-02, FR-INS-03, FR-INS-05)
  // -------------------------------------------------------------------------
  const tasksCompletedPerDate = new Map<string, number>();
  const completedTaskIds = new Set<string>();
  const periodTaskIds = new Set<string>();
  const dueInPeriodTaskIds = new Set<string>();
  let invalidTaskCount = 0;

  for (const task of tasks) {
    if (task.archived_at !== null) {
      continue;
    }

    const deadlineMs = parseValidTimestamp(task.deadline_at);
    if (deadlineMs === null) {
      invalidTaskCount += 1;
      continue;
    }

    const deadlineLocalDate = formatInTimeZone(
      new Date(deadlineMs),
      timezone,
      "yyyy-MM-dd",
    );
    const isDueInPeriod = periodDateSet.has(deadlineLocalDate);
    if (isDueInPeriod && task.status !== "cancelled") {
      dueInPeriodTaskIds.add(task.id);
      periodTaskIds.add(task.id);
    }

    if (task.status === "completed") {
      const completedMs = parseValidTimestamp(task.completed_at);
      if (completedMs === null) {
        invalidTaskCount += 1;
        continue;
      }

      const completedLocalDate = formatInTimeZone(
        new Date(completedMs),
        timezone,
        "yyyy-MM-dd",
      );
      if (periodDateSet.has(completedLocalDate)) {
        completedTaskIds.add(task.id);
        periodTaskIds.add(task.id);
        tasksCompletedPerDate.set(
          completedLocalDate,
          (tasksCompletedPerDate.get(completedLocalDate) ?? 0) + 1,
        );
      }
    }
  }

  if (invalidTaskCount > 0) {
    anomalies.push(
      `${invalidTaskCount} data tugas dengan tanggal tidak valid atau waktu selesai kosong diabaikan dari metrik.`,
    );
  }

  // -------------------------------------------------------------------------
  // 3. Validate & filter focus_sessions using R4 (FR-INS-03, R4)
  // -------------------------------------------------------------------------
  const validPeriodFocusSessionsByDate = new Map<
    string,
    InsightFocusSessionInput[]
  >();
  const allPeriodFocusSessions: InsightFocusSessionInput[] = [];
  let missingActualSecondsCount = 0;
  let invalidSessionTimestampCount = 0;
  let excludedNonCompletedFocusCount = 0;

  for (const session of focusSessions) {
    const startedMs = parseValidTimestamp(session.started_at);
    const endedMs = parseValidTimestamp(session.ended_at);

    if (session.started_at !== null && startedMs === null) {
      invalidSessionTimestampCount += 1;
      continue;
    }

    if (session.ended_at !== null && endedMs === null) {
      invalidSessionTimestampCount += 1;
      continue;
    }

    if (startedMs !== null && endedMs !== null && endedMs < startedMs) {
      invalidSessionTimestampCount += 1;
      continue;
    }

    const isFinishedStatus =
      session.status === "completed" ||
      session.status === "cancelled" ||
      session.status === "interrupted";

    if (!isFinishedStatus) {
      continue;
    }

    if (startedMs === null) {
      invalidSessionTimestampCount += 1;
      continue;
    }

    const sessionLocalDate = formatInTimeZone(
      new Date(startedMs),
      timezone,
      "yyyy-MM-dd",
    );

    if (!periodDateSet.has(sessionLocalDate)) {
      continue;
    }

    const hasValidActualSeconds =
      typeof session.actual_seconds === "number" &&
      Number.isFinite(session.actual_seconds) &&
      session.actual_seconds > 0;

    if (session.status === "completed" && !hasValidActualSeconds) {
      missingActualSecondsCount += 1;
      continue;
    }

    if (session.phase === "focus" && session.status !== "completed") {
      excludedNonCompletedFocusCount += 1;
    }

    allPeriodFocusSessions.push(session);
    const bucketList = validPeriodFocusSessionsByDate.get(sessionLocalDate);
    if (bucketList) {
      bucketList.push(session);
    } else {
      validPeriodFocusSessionsByDate.set(sessionLocalDate, [session]);
    }
  }

  if (missingActualSecondsCount > 0) {
    anomalies.push(
      `${missingActualSecondsCount} sesi selesai tidak memiliki durasi aktual (actual_seconds > 0) sehingga diabaikan dari metrik.`,
    );
  }

  if (invalidSessionTimestampCount > 0) {
    anomalies.push(
      `${invalidSessionTimestampCount} sesi fokus dengan timestamp tidak valid atau kosong diabaikan dari metrik.`,
    );
  }

  // -------------------------------------------------------------------------
  // 4. Build daily buckets & count distinct data days (FR-INS-04)
  // -------------------------------------------------------------------------
  const fullDailyBuckets: InsightDailyBucket[] = periodDates.map((localDate) => {
    const checkin = validCheckinByDate.get(localDate) ?? null;
    const tasksCompletedCount = tasksCompletedPerDate.get(localDate) ?? 0;
    const daySessions = validPeriodFocusSessionsByDate.get(localDate) ?? [];
    const dayR4 = summarizeFocusSessionsR4(daySessions);

    const hasCheckin = checkin !== null;
    const hasTaskCompleted = tasksCompletedCount > 0;
    const hasCompletedFocus = dayR4.completedFocusCount > 0;
    const hasAnyData = hasCheckin || hasTaskCompleted || hasCompletedFocus;

    return {
      local_date: localDate,
      short_day: formatShortWeekdayId(localDate, timezone),
      full_day: formatFullWeekdayId(localDate, timezone),
      has_checkin: hasCheckin,
      checkin_mood:
        checkin && isValidMood(checkin.mood)
          ? MOOD_NUMERIC_SCORES[checkin.mood]
          : null,
      checkin_energy:
        checkin && isValidScale1to5(checkin.energy) ? checkin.energy : null,
      checkin_stress:
        checkin && isValidScale1to5(checkin.stress) ? checkin.stress : null,
      checkin_focus:
        checkin && isValidScale1to5(checkin.focus) ? checkin.focus : null,
      tasks_completed_count: tasksCompletedCount,
      focus_minutes: Math.round(dayR4.totalFocusSeconds / 60),
      focus_seconds: dayR4.totalFocusSeconds,
      completed_focus_sessions: dayR4.completedFocusCount,
      completed_break_sessions: dayR4.completedBreakCount,
      has_any_data: hasAnyData,
    };
  });

  const distinctDataDays = fullDailyBuckets.filter(
    (day) => day.has_any_data,
  ).length;
  const missingDays = Math.max(0, INSIGHT_MIN_DISTINCT_DAYS - distinctDataDays);
  const periodR4 = summarizeFocusSessionsR4(allPeriodFocusSessions);
  const totalFocusMinutes = Math.round(periodR4.totalFocusSeconds / 60);

  const fingerprint = buildSourceFingerprint({
    periodOption,
    checkins,
    tasks,
    focusSessions,
  });

  const baseSources: InsightMetricsJson["sources"] = {
    daily_checkins: {
      available: true,
      valid_days: validCheckinByDate.size,
      duplicate_count: duplicateCheckinCount,
      empty_count: emptyCheckinCount,
    },
    tasks: {
      available: true,
      completed_count: completedTaskIds.size,
      total_count: periodTaskIds.size,
      due_in_period_count: dueInPeriodTaskIds.size,
    },
    focus_sessions: {
      available: true,
      completed_focus_count: periodR4.completedFocusCount,
      completed_break_count: periodR4.completedBreakCount,
      total_focus_minutes: totalFocusMinutes,
      total_focus_seconds: periodR4.totalFocusSeconds,
      excluded_non_completed_count: excludedNonCompletedFocusCount,
    },
    digital_activity_logs: {
      available: false,
      note: INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE,
    },
  };

  // -------------------------------------------------------------------------
  // 5. Insufficient data gate (FR-INS-04) — NEVER expose trends or charts
  // -------------------------------------------------------------------------
  if (distinctDataDays < INSIGHT_MIN_DISTINCT_DAYS) {
    const coverageSummary = `Cakupan data: ${distinctDataDays} dari ${INSIGHT_PERIOD_DAYS} hari terisi (ambang minimal ${INSIGHT_MIN_DISTINCT_DAYS} hari) · ${timezone} (${timezoneTag}) · ${INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE}`;
    const leadSummary = `Data pada periode ${rangeLabel} (${timezone} · ${timezoneTag}) baru tercatat pada ${distinctDataDays} hari dan masih kurang ${missingDays} hari untuk menyusun ringkasan pola mingguan.`;

    return {
      status: "insufficient_data",
      metricsJson: {
        period_start: periodStart,
        period_end: periodEnd,
        period_days: INSIGHT_PERIOD_DAYS,
        timezone,
        timezone_tag: timezoneTag,
        min_distinct_days: INSIGHT_MIN_DISTINCT_DAYS,
        distinct_data_days: distinctDataDays,
        missing_days: missingDays,
        coverage_ratio:
          Math.round((distinctDataDays / INSIGHT_PERIOD_DAYS) * 100) / 100,
        source_fingerprint: fingerprint,
        sources: baseSources,
        checkin_averages: null,
        daily_buckets: [],
        anomalies,
      },
      insightsJson: {
        status: "insufficient_data",
        period_start: periodStart,
        period_end: periodEnd,
        period_label: rangeLabel,
        timezone,
        timezone_tag: timezoneTag,
        distinct_data_days: distinctDataDays,
        min_distinct_days: INSIGHT_MIN_DISTINCT_DAYS,
        missing_days: missingDays,
        coverage_summary: coverageSummary,
        lead_summary: leadSummary,
        bullets: [],
        chart_text_summary: "",
        guidance: [
          "Isi Daily Check-in (mood, energi, tingkat stres, atau kesiapan fokus).",
          "Tandai tugas yang selesai di halaman Tugas.",
          "Selesaikan sesi fokus di Focus & Recovery hingga status selesai.",
        ],
        digital_source_note: INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE,
        anomalies,
      },
    };
  }

  // -------------------------------------------------------------------------
  // 6. Compute descriptive averages (FR-INS-05)
  // -------------------------------------------------------------------------
  let moodSum = 0;
  let moodCount = 0;
  let energySum = 0;
  let energyCount = 0;
  let stressSum = 0;
  let stressCount = 0;
  let focusSum = 0;
  let focusCount = 0;
  let sleepSum = 0;
  let sleepCount = 0;

  for (const row of validCheckinByDate.values()) {
    if (isValidMood(row.mood)) {
      moodSum += MOOD_NUMERIC_SCORES[row.mood];
      moodCount += 1;
    }
    if (isValidScale1to5(row.energy)) {
      energySum += row.energy;
      energyCount += 1;
    }
    if (isValidScale1to5(row.stress)) {
      stressSum += row.stress;
      stressCount += 1;
    }
    if (isValidScale1to5(row.focus)) {
      focusSum += row.focus;
      focusCount += 1;
    }
    if (isValidSleepMinutes(row.sleep_minutes)) {
      sleepSum += row.sleep_minutes;
      sleepCount += 1;
    }
  }

  const checkinAverages: InsightCheckinAverages = {
    mood: roundOneDecimal(moodSum, moodCount),
    energy: roundOneDecimal(energySum, energyCount),
    stress: roundOneDecimal(stressSum, stressCount),
    focus: roundOneDecimal(focusSum, focusCount),
    sleep_minutes:
      sleepCount > 0 ? Math.round(sleepSum / sleepCount) : null,
    counts: {
      mood: moodCount,
      energy: energyCount,
      stress: stressCount,
      focus: focusCount,
      sleep_minutes: sleepCount,
    },
  };

  // -------------------------------------------------------------------------
  // 7. Build descriptive, non-diagnostic narrative (FR-INS-07)
  // -------------------------------------------------------------------------
  const bullets: string[] = [];

  bullets.push(
    `Pada periode ${rangeLabel} (${timezone} · ${timezoneTag}), data tercatat pada ${distinctDataDays} dari ${INSIGHT_PERIOD_DAYS} hari dari modul Check-in, Tugas, dan Sesi Fokus (${INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE}).`,
  );

  const dimensionParts: string[] = [];
  if (checkinAverages.mood !== null) {
    dimensionParts.push(`mood ${formatDecimalId(checkinAverages.mood)}/5`);
  }
  if (checkinAverages.energy !== null) {
    dimensionParts.push(`energi ${formatDecimalId(checkinAverages.energy)}/5`);
  }
  if (checkinAverages.stress !== null) {
    dimensionParts.push(
      `tingkat stres ${formatDecimalId(checkinAverages.stress)}/5`,
    );
  }
  if (checkinAverages.focus !== null) {
    dimensionParts.push(
      `kesiapan fokus ${formatDecimalId(checkinAverages.focus)}/5`,
    );
  }

  if (dimensionParts.length > 0) {
    bullets.push(
      `Dari ${validCheckinByDate.size} hari check-in, rata-rata nilai tercatat meliputi ${dimensionParts.join(", ")} pada skala 1–5.`,
    );
  }

  if (periodTaskIds.size > 0 || completedTaskIds.size > 0) {
    bullets.push(
      `Sebanyak ${completedTaskIds.size} dari ${periodTaskIds.size} tugas dalam periode ini tercatat berstatus selesai.`,
    );
  }

  const peakFocusBucket = fullDailyBuckets.reduce<InsightDailyBucket | null>(
    (best, current) => {
      if (current.focus_minutes <= 0) return best;
      if (!best || current.focus_minutes > best.focus_minutes) return current;
      return best;
    },
    null,
  );
  const zeroFocusDaysCount = fullDailyBuckets.filter(
    (day) => day.focus_minutes === 0,
  ).length;

  if (periodR4.completedFocusCount > 0 && peakFocusBucket) {
    const breakSuffix =
      periodR4.completedBreakCount > 0
        ? ` serta ${periodR4.completedBreakCount} sesi pemulihan`
        : "";
    bullets.push(
      `Total durasi fokus selesai tercatat ${totalFocusMinutes} menit dari ${periodR4.completedFocusCount} sesi fokus${breakSuffix}, dengan durasi tertinggi pada hari ${peakFocusBucket.full_day} (${peakFocusBucket.focus_minutes} menit).`,
    );
  } else {
    bullets.push(
      `Belum ada sesi fokus berstatus selesai yang tercatat pada periode ${rangeLabel}.`,
    );
  }

  if (bullets.length < INSIGHT_MAX_NARRATIVE_BULLETS) {
    const daysWithCompletedTask = fullDailyBuckets.filter(
      (d) => d.tasks_completed_count > 0,
    ).length;
    const daysWithCompletedFocus = fullDailyBuckets.filter(
      (d) => d.completed_focus_sessions > 0,
    ).length;
    bullets.push(
      `Distribusi harian mencakup ${validCheckinByDate.size} hari check-in, ${daysWithCompletedTask} hari penyelesaian tugas, dan ${daysWithCompletedFocus} hari sesi fokus selesai.`,
    );
  }

  const cappedBullets = bullets.slice(0, INSIGHT_MAX_NARRATIVE_BULLETS);

  const chartTextSummary =
    totalFocusMinutes > 0 && peakFocusBucket
      ? zeroFocusDaysCount > 0
        ? `Ringkasan tekstual: Puncak durasi fokus tercatat pada hari ${peakFocusBucket.full_day} (${peakFocusBucket.focus_minutes} menit) dari total ${totalFocusMinutes} menit, dengan ${zeroFocusDaysCount} hari tanpa sesi fokus selesai.`
        : `Ringkasan tekstual: Puncak durasi fokus tercatat pada hari ${peakFocusBucket.full_day} (${peakFocusBucket.focus_minutes} menit) dari total ${totalFocusMinutes} menit di seluruh ${INSIGHT_PERIOD_DAYS} hari.`
      : `Ringkasan tekstual: Belum ada sesi fokus berstatus selesai pada periode ${rangeLabel} (${timezoneTag}).`;

  const coverageSummary = `CAKUPAN DATA: ${distinctDataDays} DARI ${INSIGHT_PERIOD_DAYS} HARI TERISI (AMBANG AWAL ${INSIGHT_MIN_DISTINCT_DAYS} HARI) · ${timezone} (${timezoneTag}) · ${INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE.toUpperCase()}`;

  return {
    status: "ready",
    metricsJson: {
      period_start: periodStart,
      period_end: periodEnd,
      period_days: INSIGHT_PERIOD_DAYS,
      timezone,
      timezone_tag: timezoneTag,
      min_distinct_days: INSIGHT_MIN_DISTINCT_DAYS,
      distinct_data_days: distinctDataDays,
      missing_days: 0,
      coverage_ratio:
        Math.round((distinctDataDays / INSIGHT_PERIOD_DAYS) * 100) / 100,
      source_fingerprint: fingerprint,
      sources: baseSources,
      checkin_averages: checkinAverages,
      daily_buckets: fullDailyBuckets,
      anomalies,
    },
    insightsJson: {
      status: "ready",
      period_start: periodStart,
      period_end: periodEnd,
      period_label: rangeLabel,
      timezone,
      timezone_tag: timezoneTag,
      distinct_data_days: distinctDataDays,
      min_distinct_days: INSIGHT_MIN_DISTINCT_DAYS,
      missing_days: 0,
      coverage_summary: coverageSummary,
      lead_summary: cappedBullets[0],
      bullets: cappedBullets,
      chart_text_summary: chartTextSummary,
      guidance: [],
      digital_source_note: INSIGHT_DIGITAL_SOURCE_UNAVAILABLE_NOTE,
      anomalies,
    },
  };
}
