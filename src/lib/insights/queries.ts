import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildInsightReportPayload,
  type InsightCheckinInput,
  type InsightDigitalLogInput,
  type InsightFocusSessionInput,
  type InsightMetricsJson,
  type InsightNarrativeJson,
  type InsightTaskInput,
} from "@/lib/insights/aggregate";
import {
  buildWeeklyPeriodRange,
  listWeeklyPeriodOptions,
  resolveInsightTimezone,
  type InsightPeriodOption,
} from "@/lib/insights/constants";
import type {
  InsightReportRow,
  InsightStatus,
  ProfileRow,
} from "@/types/database";

export type InsightPageData = {
  timezone: string;
  selectedWeekOffset: number;
  periodOptions: InsightPeriodOption[];
  selectedPeriod: InsightPeriodOption;
  reportId: string | null;
  status: Extract<InsightStatus, "ready" | "insufficient_data">;
  generatedAt: string | null;
  wasRegeneratedFromStale: boolean;
  metrics: InsightMetricsJson;
  narrative: InsightNarrativeJson;
};

export type LoadInsightResult =
  | {
      ok: true;
      data: InsightPageData;
    }
  | {
      ok: false;
      status: "failed";
      error: string;
      timezone: string;
      selectedWeekOffset: number;
      periodOptions: InsightPeriodOption[];
      selectedPeriod: InsightPeriodOption;
      reportId: string | null;
    };

const INSIGHT_REPORT_SELECT_COLUMNS =
  "id, user_id, period_start, period_end, status, metrics_json, insights_json, generated_at, created_at, updated_at";

function isStoredPayloadValid(
  report: InsightReportRow,
  timezone: string,
  expectedFingerprint: string,
): boolean {
  if (report.status !== "ready" && report.status !== "insufficient_data") {
    return false;
  }
  if (!report.generated_at) return false;

  const metrics = report.metrics_json as Partial<InsightMetricsJson> | null;
  const narrative = report.insights_json as Partial<InsightNarrativeJson> | null;
  if (!metrics || !narrative) return false;
  if (metrics.timezone !== timezone) return false;
  if (metrics.source_fingerprint !== expectedFingerprint) return false;
  if (
    narrative.status !== "ready" &&
    narrative.status !== "insufficient_data"
  ) {
    return false;
  }
  if (narrative.status !== report.status) return false;

  return true;
}

function anySourceUpdatedAfterGeneratedAt({
  generatedAtIso,
  checkins,
  tasks,
  focusSessions,
  digitalLogs,
}: {
  generatedAtIso: string;
  checkins: ReadonlyArray<InsightCheckinInput>;
  tasks: ReadonlyArray<InsightTaskInput>;
  focusSessions: ReadonlyArray<InsightFocusSessionInput>;
  digitalLogs: ReadonlyArray<InsightDigitalLogInput>;
}): boolean {
  const generatedMs = Date.parse(generatedAtIso);
  if (!Number.isFinite(generatedMs)) return true;

  for (const row of checkins) {
    if (Date.parse(row.updated_at) > generatedMs) return true;
  }
  for (const row of tasks) {
    if (Date.parse(row.updated_at) > generatedMs) return true;
  }
  for (const row of focusSessions) {
    if (Date.parse(row.updated_at) > generatedMs) return true;
  }
  for (const row of digitalLogs) {
    if (Date.parse(row.updated_at) > generatedMs) return true;
  }
  return false;
}

export async function loadOrGenerateInsightReport({
  supabase,
  userId,
  profile,
  weekOffset = 0,
  forceRegenerate = false,
}: {
  supabase: SupabaseClient;
  userId: string;
  profile: Pick<ProfileRow, "timezone"> | null;
  weekOffset?: number;
  forceRegenerate?: boolean;
}): Promise<LoadInsightResult> {
  const timezone = resolveInsightTimezone(profile?.timezone);
  const periodOptions = listWeeklyPeriodOptions(timezone);
  const selectedPeriod = buildWeeklyPeriodRange(timezone, weekOffset);

  const [checkinsRes, tasksRes, focusRes, digitalRes, existingReportRes] =
    await Promise.all([
      supabase
        .from("daily_checkins")
        .select(
          "id, local_date, mood, energy, stress, focus, sleep_minutes, created_at, updated_at",
        )
        .eq("user_id", userId)
        .gte("local_date", selectedPeriod.periodStart)
        .lte("local_date", selectedPeriod.periodEnd)
        .order("local_date", { ascending: true })
        .returns<InsightCheckinInput[]>(),
      supabase
        .from("tasks")
        .select(
          "id, status, deadline_at, completed_at, archived_at, created_at, updated_at",
        )
        .eq("user_id", userId)
        .is("archived_at", null)
        .returns<InsightTaskInput[]>(),
      supabase
        .from("focus_sessions")
        .select(
          "id, status, phase, started_at, ended_at, planned_seconds, actual_seconds, created_at, updated_at",
        )
        .eq("user_id", userId)
        .in("status", ["completed", "cancelled", "interrupted"])
        .returns<InsightFocusSessionInput[]>(),
      supabase
        .from("digital_activity_logs")
        .select(
          "id, local_date, category, duration_minutes, deleted_at, created_at, updated_at",
        )
        .eq("user_id", userId)
        .gte("local_date", selectedPeriod.periodStart)
        .lte("local_date", selectedPeriod.periodEnd)
        .is("deleted_at", null)
        .order("local_date", { ascending: true })
        .returns<InsightDigitalLogInput[]>(),
      supabase
        .from("insight_reports")
        .select(INSIGHT_REPORT_SELECT_COLUMNS)
        .eq("user_id", userId)
        .eq("period_start", selectedPeriod.periodStart)
        .eq("period_end", selectedPeriod.periodEnd)
        .order("updated_at", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle<InsightReportRow>(),
    ]);

  if (
    checkinsRes.error ||
    tasksRes.error ||
    focusRes.error ||
    digitalRes.error ||
    existingReportRes.error
  ) {
    // Record a failed generation attempt cleanly without returning partial data
    const { data: failedRow } = await supabase
      .from("insight_reports")
      .insert({
        user_id: userId,
        period_start: selectedPeriod.periodStart,
        period_end: selectedPeriod.periodEnd,
        status: "failed",
        metrics_json: {
          period_start: selectedPeriod.periodStart,
          period_end: selectedPeriod.periodEnd,
          timezone,
          error: "SOURCE_FETCH_FAILED",
        },
        insights_json: {
          status: "failed",
        },
        generated_at: null,
      })
      .select("id")
      .maybeSingle<{ id: string }>();

    return {
      ok: false,
      status: "failed",
      error: "Gagal memuat data sumber laporan perkembangan. Silakan coba lagi.",
      timezone,
      selectedWeekOffset: selectedPeriod.weekOffset,
      periodOptions,
      selectedPeriod,
      reportId: failedRow?.id ?? null,
    };
  }

  const checkins = checkinsRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const focusSessions = focusRes.data ?? [];
  const digitalLogs = digitalRes.data ?? [];
  const existingReport = existingReportRes.data ?? null;

  const computed = buildInsightReportPayload({
    periodOption: selectedPeriod,
    checkins,
    tasks,
    focusSessions,
    digitalLogs,
  });

  const isFresh =
    !forceRegenerate &&
    existingReport !== null &&
    isStoredPayloadValid(
      existingReport,
      timezone,
      computed.metricsJson.source_fingerprint,
    ) &&
    existingReport.generated_at !== null &&
    !anySourceUpdatedAfterGeneratedAt({
      generatedAtIso: existingReport.generated_at,
      checkins,
      tasks,
      focusSessions,
      digitalLogs,
    });

  if (isFresh && existingReport) {
    return {
      ok: true,
      data: {
        timezone,
        selectedWeekOffset: selectedPeriod.weekOffset,
        periodOptions,
        selectedPeriod,
        reportId: existingReport.id,
        status: existingReport.status as "ready" | "insufficient_data",
        generatedAt: existingReport.generated_at,
        wasRegeneratedFromStale: false,
        metrics: existingReport.metrics_json as unknown as InsightMetricsJson,
        narrative:
          existingReport.insights_json as unknown as InsightNarrativeJson,
      },
    };
  }

  const wasPreviouslyGenerated = existingReport !== null;
  const wasMarkedStaleBefore = existingReport?.status === "stale";

  if (
    existingReport &&
    (existingReport.status === "ready" ||
      existingReport.status === "insufficient_data")
  ) {
    await supabase
      .from("insight_reports")
      .update({ status: "stale" })
      .eq("id", existingReport.id)
      .eq("user_id", userId);
  }

  // Follow PRD state machine: insert as `generating`, then finalize to `ready` / `insufficient_data` or `failed`.
  const { data: generatingRow, error: insertError } = await supabase
    .from("insight_reports")
    .insert({
      user_id: userId,
      period_start: selectedPeriod.periodStart,
      period_end: selectedPeriod.periodEnd,
      status: "generating",
      metrics_json: {},
      insights_json: {},
      generated_at: null,
    })
    .select("id")
    .single<{ id: string }>();

  if (insertError || !generatingRow) {
    return {
      ok: false,
      status: "failed",
      error: "Gagal membuat laporan perkembangan. Silakan coba lagi.",
      timezone,
      selectedWeekOffset: selectedPeriod.weekOffset,
      periodOptions,
      selectedPeriod,
      reportId: null,
    };
  }

  const generatedAtIso = new Date().toISOString();
  const { data: finalizedRow, error: finalizeError } = await supabase
    .from("insight_reports")
    .update({
      status: computed.status,
      metrics_json: computed.metricsJson as unknown as Record<string, unknown>,
      insights_json: computed.insightsJson as unknown as Record<
        string,
        unknown
      >,
      generated_at: generatedAtIso,
    })
    .eq("id", generatingRow.id)
    .eq("user_id", userId)
    .select(INSIGHT_REPORT_SELECT_COLUMNS)
    .single<InsightReportRow>();

  if (finalizeError || !finalizedRow) {
    await supabase
      .from("insight_reports")
      .update({
        status: "failed",
        generated_at: null,
      })
      .eq("id", generatingRow.id)
      .eq("user_id", userId);

    return {
      ok: false,
      status: "failed",
      error: "Gagal menyimpan laporan perkembangan. Silakan coba lagi.",
      timezone,
      selectedWeekOffset: selectedPeriod.weekOffset,
      periodOptions,
      selectedPeriod,
      reportId: generatingRow.id,
    };
  }

  return {
    ok: true,
    data: {
      timezone,
      selectedWeekOffset: selectedPeriod.weekOffset,
      periodOptions,
      selectedPeriod,
      reportId: finalizedRow.id,
      status: computed.status,
      generatedAt: finalizedRow.generated_at,
      wasRegeneratedFromStale:
        wasMarkedStaleBefore ||
        (wasPreviouslyGenerated &&
          existingReport.status !== "failed" &&
          existingReport.status !== "queued" &&
          existingReport.status !== "generating"),
      metrics: computed.metricsJson,
      narrative: computed.insightsJson,
    },
  };
}
