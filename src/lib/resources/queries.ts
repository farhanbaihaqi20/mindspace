import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  RESOURCE_SELECT_COLUMNS,
  filterVisibleResources,
} from "@/lib/resources/constants";
import type { ProfileRow, ResourceRow } from "@/types/database";

export type ResourcesPageData = {
  timezone: string;
  /** Published + verified resources; null when loading failed. */
  resources: ResourceRow[] | null;
};

/**
 * Memuat katalog Resource Center (PRD Bagian 7.h).
 *
 * Query memfilter status published dan verified_at terisi di server sebagai
 * lapis kedua di atas RLS `resources_select_published`. Tidak ada fallback
 * konten statis: bila seed belum diterapkan, hasilnya array kosong dan UI
 * menampilkan keadaan belum tersedia yang jujur (FR-RES-04, CON-17).
 */
export async function loadResourcesPageData({
  supabase,
  profile,
}: {
  supabase: SupabaseClient;
  profile: Pick<ProfileRow, "timezone"> | null;
}): Promise<ResourcesPageData> {
  const timezone = profile?.timezone ?? "Asia/Jakarta";

  const { data, error } = await supabase
    .from("resources")
    .select(RESOURCE_SELECT_COLUMNS)
    .eq("status", "published")
    .not("verified_at", "is", null)
    .order("verified_at", { ascending: false })
    .returns<ResourceRow[]>();

  return {
    timezone,
    resources: error ? null : filterVisibleResources(data ?? []),
  };
}
