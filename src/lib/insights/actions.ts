"use server";

import { z } from "zod";
import { INSIGHT_PERIOD_PRESETS_COUNT } from "@/lib/insights/constants";
import {
  loadOrGenerateInsightReport,
  type LoadInsightResult,
} from "@/lib/insights/queries";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

const insightPeriodInputSchema = z.object({
  weekOffset: z
    .number()
    .int()
    .min(0)
    .max(INSIGHT_PERIOD_PRESETS_COUNT - 1),
  forceRegenerate: z.boolean().optional(),
});

export type InsightActionResponse =
  | {
      ok: true;
      data: Extract<LoadInsightResult, { ok: true }>["data"];
    }
  | {
      ok: false;
      code: "UNAUTHENTICATED" | "VALIDATION_ERROR" | "FAILED";
      message: string;
      result?: Extract<LoadInsightResult, { ok: false }>;
    };

async function runInsightPeriodAction(
  input: z.infer<typeof insightPeriodInputSchema>,
): Promise<InsightActionResponse> {
  const parsed = insightPeriodInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periode laporan tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "Sesi akun tidak aktif. Silakan masuk kembali.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", user.id)
    .maybeSingle<Pick<ProfileRow, "timezone">>();

  if (profileError) {
    return {
      ok: false,
      code: "FAILED",
      message: "Gagal memuat profil pengguna. Silakan coba lagi.",
    };
  }

  const loaded = await loadOrGenerateInsightReport({
    supabase,
    userId: user.id,
    profile: profile ?? null,
    weekOffset: parsed.data.weekOffset,
    forceRegenerate: Boolean(parsed.data.forceRegenerate),
  });

  if (!loaded.ok) {
    return {
      ok: false,
      code: "FAILED",
      message: loaded.error,
      result: loaded,
    };
  }

  return {
    ok: true,
    data: loaded.data,
  };
}

export async function selectInsightPeriodAction(
  weekOffset: number,
): Promise<InsightActionResponse> {
  return runInsightPeriodAction({ weekOffset, forceRegenerate: false });
}

export async function retryInsightReportAction(
  weekOffset: number,
): Promise<InsightActionResponse> {
  return runInsightPeriodAction({ weekOffset, forceRegenerate: true });
}
