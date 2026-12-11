import type { ResourceRow } from "@/types/database";

/**
 * Resource Center domain constants (PRD Bagian 7.h, FR-RES-01 s.d. FR-RES-04).
 *
 * Kategori mengikuti PRD: self-care, produktivitas, dukungan kampus, dan
 * bantuan darurat. Slug disimpan di `resources.category` (text), label UI
 * Bahasa Indonesia netral.
 */
export const RESOURCE_CATEGORY_VALUES = [
  "self_care",
  "productivity",
  "campus_support",
  "emergency",
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORY_VALUES)[number];

export const RESOURCE_CATEGORY_LABELS: Record<ResourceCategory, string> = {
  self_care: "Perawatan Diri",
  productivity: "Produktivitas",
  campus_support: "Dukungan Kampus",
  emergency: "Bantuan Darurat",
};

export const RESOURCE_SELECT_COLUMNS =
  "id, title, category, body, official_url, verified_at, status, owner_label, created_at, updated_at";

/** Batas tampil awal daftar artikel sebelum "Tampilkan semua (n)". */
export const RESOURCE_VISIBLE_ROWS = 5;

/**
 * Gerbang tampil FR-RES-03/CON-17: hanya resource published dengan
 * verified_at terisi yang boleh tampil. Draft, needs_review, archived, dan
 * yang belum terverifikasi disembunyikan. Ini lapis kedua di atas RLS
 * `resources_select_published` yang menegakkan aturan yang sama di database.
 */
export function isVisibleResource(
  resource: Pick<ResourceRow, "status" | "verified_at">,
): boolean {
  return resource.status === "published" && resource.verified_at !== null;
}

export function filterVisibleResources(
  resources: ResourceRow[],
): ResourceRow[] {
  return resources.filter(isVisibleResource);
}

export function isResourceCategory(value: string): value is ResourceCategory {
  return (RESOURCE_CATEGORY_VALUES as readonly string[]).includes(value);
}

export function resourceCategoryLabel(category: string): string {
  return isResourceCategory(category)
    ? RESOURCE_CATEGORY_LABELS[category]
    : category;
}

/**
 * Mengelompokkan resource yang sudah lolos gerbang tampil per kategori.
 * Kategori tanpa artikel tetap hadir dengan array kosong supaya UI bisa
 * menampilkan keadaan "belum tersedia" yang jujur (FR-RES-04), bukan
 * menyembunyikan kategorinya.
 */
export function groupResourcesByCategory(
  resources: ResourceRow[],
): Record<ResourceCategory, ResourceRow[]> {
  const grouped: Record<ResourceCategory, ResourceRow[]> = {
    self_care: [],
    productivity: [],
    campus_support: [],
    emergency: [],
  };

  for (const resource of filterVisibleResources(resources)) {
    if (isResourceCategory(resource.category)) {
      grouped[resource.category].push(resource);
    }
  }

  return grouped;
}

/** Cuplikan kartu: paragraf pertama body, dipotong rapi bila terlalu panjang. */
export function resourceExcerpt(body: string, maxLength = 160): string {
  const firstParagraph = body.trim().split(/\n\s*\n/)[0]?.trim() ?? "";
  if (firstParagraph.length <= maxLength) {
    return firstParagraph;
  }
  const cut = firstParagraph.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * Label tanggal verifikasi sesuai frame: "Terverifikasi: 20 Nov 2026".
 * Diformat dalam zona waktu profil supaya tanggalnya konsisten dengan
 * kalender lokal pengguna.
 */
export function formatVerifiedDateLabel(
  verifiedAt: string,
  timezone: string,
): string {
  const date = new Date(verifiedAt);
  if (Number.isNaN(date.getTime())) {
    return "Terverifikasi";
  }
  const formatted = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: timezone,
  }).format(date);
  return `Terverifikasi: ${formatted}`;
}
