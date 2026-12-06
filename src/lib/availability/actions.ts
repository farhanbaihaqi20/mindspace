"use server";

import { revalidatePath } from "next/cache";
import {
  AVAILABILITY_MANUAL_SOURCE,
  AVAILABILITY_SELECT_COLUMNS,
  formatAvailabilityCollisionMessage,
  resolveAvailabilityTimezone,
} from "@/lib/availability/constants";
import {
  createAvailabilityBlockServerSchema,
  deleteAvailabilityBlockSchema,
  updateAvailabilityBlockServerSchema,
  type CreateAvailabilityBlockInput,
  type DeleteAvailabilityBlockInput,
  type UpdateAvailabilityBlockInput,
} from "@/lib/availability/schemas";
import { markPlansStale } from "@/lib/engine/stale";
import { createClient } from "@/lib/supabase/server";
import type { AvailabilityBlockRow } from "@/types/database";

const GENERIC_NOT_FOUND_MESSAGE =
  "Blok waktu tidak ditemukan atau kamu tidak memiliki akses.";

export type AvailabilityErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export type AvailabilityActionResult<T = AvailabilityBlockRow> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      code: AvailabilityErrorCode;
      message: string;
      fieldErrors?: Record<string, string>;
    };

function mapZodIssues(
  issues: { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function normalizeLabel(value?: string | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function resolveUserTimezone(userId: string): Promise<string> {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle<{ timezone: string }>();

  return resolveAvailabilityTimezone(profile?.timezone);
}

async function findOverlappingBlock(params: {
  userId: string;
  startsAtIso: string;
  endsAtIso: string;
  excludeBlockId?: string;
}): Promise<{ block: AvailabilityBlockRow | null; error: boolean }> {
  const supabase = await createClient();
  let query = supabase
    .from("availability_blocks")
    .select(AVAILABILITY_SELECT_COLUMNS)
    .eq("user_id", params.userId)
    .lt("starts_at", params.endsAtIso)
    .gt("ends_at", params.startsAtIso)
    .order("starts_at", { ascending: true })
    .limit(1);

  if (params.excludeBlockId) {
    query = query.neq("id", params.excludeBlockId);
  }

  const { data, error } = await query.returns<AvailabilityBlockRow[]>();
  if (error) {
    return { block: null, error: true };
  }

  return { block: data?.[0] ?? null, error: false };
}

export async function listAvailabilityBlocksAction(): Promise<
  AvailabilityActionResult<AvailabilityBlockRow[]>
> {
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

  const { data, error } = await supabase
    .from("availability_blocks")
    .select(AVAILABILITY_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .order("starts_at", { ascending: true })
    .returns<AvailabilityBlockRow[]>();

  if (error || !data) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memuat daftar blok waktu tersedia. Silakan coba lagi.",
    };
  }

  return {
    ok: true,
    data,
  };
}

export async function createAvailabilityBlockAction(
  input: CreateAvailabilityBlockInput,
): Promise<AvailabilityActionResult<AvailabilityBlockRow>> {
  const parsed = createAvailabilityBlockServerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali waktu dan label blok yang dimasukkan.",
      fieldErrors: mapZodIssues(parsed.error.issues),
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

  const startsAtIso = new Date(parsed.data.starts_at).toISOString();
  const endsAtIso = new Date(parsed.data.ends_at).toISOString();

  const overlapCheck = await findOverlappingBlock({
    userId: user.id,
    startsAtIso,
    endsAtIso,
  });

  if (overlapCheck.error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa benturan waktu. Silakan coba lagi.",
    };
  }

  if (overlapCheck.block) {
    const timezone = await resolveUserTimezone(user.id);
    const conflictMessage = formatAvailabilityCollisionMessage(
      overlapCheck.block,
      timezone,
    );
    return {
      ok: false,
      code: "CONFLICT",
      message: conflictMessage,
      fieldErrors: {
        starts_at: conflictMessage,
      },
    };
  }

  const { data: createdBlock, error: insertError } = await supabase
    .from("availability_blocks")
    .insert({
      user_id: user.id,
      starts_at: startsAtIso,
      ends_at: endsAtIso,
      label: normalizeLabel(parsed.data.label),
      source: AVAILABILITY_MANUAL_SOURCE,
    })
    .select(AVAILABILITY_SELECT_COLUMNS)
    .single<AvailabilityBlockRow>();

  if (insertError || !createdBlock) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Blok waktu gagal disimpan. Silakan coba lagi.",
    };
  }

  await markPlansStale(
    user.id,
    "Blok waktu tersedia ditambahkan setelah draft dibuat.",
  );

  revalidatePath("/settings");
  revalidatePath("/planner");

  return {
    ok: true,
    data: createdBlock,
    message: "Blok waktu tersedia berhasil ditambahkan.",
  };
}

export async function updateAvailabilityBlockAction(
  input: UpdateAvailabilityBlockInput,
): Promise<AvailabilityActionResult<AvailabilityBlockRow>> {
  const parsed = updateAvailabilityBlockServerSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.block_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Periksa kembali perubahan blok waktu.",
      fieldErrors,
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

  const { data: existingBlock, error: fetchError } = await supabase
    .from("availability_blocks")
    .select(AVAILABILITY_SELECT_COLUMNS)
    .eq("id", parsed.data.block_id)
    .eq("user_id", user.id)
    .maybeSingle<AvailabilityBlockRow>();

  if (fetchError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa data blok waktu. Silakan coba lagi.",
    };
  }

  if (!existingBlock) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  const startsAtIso = new Date(parsed.data.starts_at).toISOString();
  const endsAtIso = new Date(parsed.data.ends_at).toISOString();

  const overlapCheck = await findOverlappingBlock({
    userId: user.id,
    startsAtIso,
    endsAtIso,
    excludeBlockId: existingBlock.id,
  });

  if (overlapCheck.error) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Gagal memeriksa benturan waktu. Silakan coba lagi.",
    };
  }

  if (overlapCheck.block) {
    const timezone = await resolveUserTimezone(user.id);
    const conflictMessage = formatAvailabilityCollisionMessage(
      overlapCheck.block,
      timezone,
    );
    return {
      ok: false,
      code: "CONFLICT",
      message: conflictMessage,
      fieldErrors: {
        starts_at: conflictMessage,
      },
    };
  }

  const { data: updatedBlock, error: updateError } = await supabase
    .from("availability_blocks")
    .update({
      starts_at: startsAtIso,
      ends_at: endsAtIso,
      label: normalizeLabel(parsed.data.label),
      source: AVAILABILITY_MANUAL_SOURCE,
    })
    .eq("id", existingBlock.id)
    .eq("user_id", user.id)
    .select(AVAILABILITY_SELECT_COLUMNS)
    .maybeSingle<AvailabilityBlockRow>();

  if (updateError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Perubahan blok waktu gagal disimpan. Silakan coba lagi.",
    };
  }

  if (!updatedBlock) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  await markPlansStale(
    user.id,
    "Blok waktu tersedia diperbarui setelah draft dibuat.",
  );

  revalidatePath("/settings");
  revalidatePath("/planner");

  return {
    ok: true,
    data: updatedBlock,
    message: "Perubahan blok waktu berhasil disimpan.",
  };
}

export async function deleteAvailabilityBlockAction(
  input: DeleteAvailabilityBlockInput,
): Promise<AvailabilityActionResult<{ id: string }>> {
  const parsed = deleteAvailabilityBlockSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = mapZodIssues(parsed.error.issues);
    if (fieldErrors.block_id) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: GENERIC_NOT_FOUND_MESSAGE,
      };
    }
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Permintaan penghapusan blok tidak valid.",
      fieldErrors,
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

  const { data: deletedBlock, error: deleteError } = await supabase
    .from("availability_blocks")
    .delete()
    .eq("id", parsed.data.block_id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle<{ id: string }>();

  if (deleteError) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Blok waktu gagal dihapus. Silakan coba lagi.",
    };
  }

  if (!deletedBlock) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: GENERIC_NOT_FOUND_MESSAGE,
    };
  }

  await markPlansStale(
    user.id,
    "Blok waktu tersedia dihapus setelah draft dibuat.",
  );

  revalidatePath("/settings");
  revalidatePath("/planner");

  return {
    ok: true,
    data: { id: deletedBlock.id },
    message: "Blok waktu berhasil dihapus.",
  };
}
