"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { ResourceDetailDialog } from "@/features/resources/components/resource-detail-dialog";
import {
  RESOURCE_CATEGORY_LABELS,
  RESOURCE_CATEGORY_VALUES,
  RESOURCE_VISIBLE_ROWS,
  formatVerifiedDateLabel,
  groupResourcesByCategory,
  resourceCategoryLabel,
  resourceExcerpt,
  type ResourceCategory,
} from "@/lib/resources/constants";
import type { ResourcesPageData } from "@/lib/resources/queries";
import type { ResourceRow } from "@/types/database";
import { cn } from "@/lib/utils";

type CategoryFilter = "all" | ResourceCategory;

const FILTER_OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  ...RESOURCE_CATEGORY_VALUES.map((category) => ({
    value: category as CategoryFilter,
    label: RESOURCE_CATEGORY_LABELS[category],
  })),
];

/**
 * Keadaan kosong per kategori (FR-RES-04): kategori bantuan yang belum punya
 * informasi terverifikasi dinyatakan apa adanya, tanpa kontak karangan, dan
 * ditegaskan tidak menggantikan bantuan profesional.
 */
function emptyCategoryMessage(category: CategoryFilter): string {
  if (category === "campus_support" || category === "emergency") {
    return "Informasi terverifikasi untuk kategori ini belum tersedia. MindSpace tidak menampilkan kontak yang belum terverifikasi dan tidak menggantikan bantuan profesional atau layanan krisis.";
  }
  if (category === "all") {
    return "Belum ada artikel terverifikasi yang tersedia saat ini.";
  }
  return `Belum ada artikel terverifikasi pada kategori ${RESOURCE_CATEGORY_LABELS[category]}.`;
}

function ResourceCard({
  resource,
  timezone,
  onOpen,
}: {
  resource: ResourceRow;
  timezone: string;
  onOpen: (resource: ResourceRow) => void;
}) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-3">
        <Badge variant="inProgress">
          {resourceCategoryLabel(resource.category)}
        </Badge>
        {resource.verified_at ? (
          <p className="hidden text-[12px] leading-4 text-muted lg:block">
            {formatVerifiedDateLabel(resource.verified_at, timezone)}
          </p>
        ) : null}
      </div>

      <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
        {resource.title}
      </h2>

      {resource.verified_at ? (
        <p className="text-[12px] leading-4 text-muted lg:hidden">
          {formatVerifiedDateLabel(resource.verified_at, timezone)}
        </p>
      ) : null}

      <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
        {resourceExcerpt(resource.body)}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <p className="hidden text-[12px] leading-4 text-muted lg:block">
          Sumber: {resource.owner_label}
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={() => onOpen(resource)}
          className="min-h-[44px] px-3 text-primary"
          aria-label={`Baca artikel ${resource.title}`}
        >
          Baca artikel
          <MaterialIcon name="arrow_forward" size={18} />
        </Button>
      </div>
    </Card>
  );
}

export function ResourcesWorkspace({
  initialData,
}: {
  initialData: ResourcesPageData;
}) {
  const router = useRouter();
  const { timezone, resources } = initialData;
  const [filter, setFilter] = React.useState<CategoryFilter>("all");
  const [showAll, setShowAll] = React.useState(false);
  const [selected, setSelected] = React.useState<ResourceRow | null>(null);

  const grouped = React.useMemo(
    () => (resources === null ? null : groupResourcesByCategory(resources)),
    [resources],
  );

  const visibleResources = React.useMemo(() => {
    if (resources === null || grouped === null) {
      return [];
    }
    return filter === "all" ? resources : grouped[filter];
  }, [filter, grouped, resources]);

  const displayedResources = showAll
    ? visibleResources
    : visibleResources.slice(0, RESOURCE_VISIBLE_ROWS);

  function handleFilterChange(next: CategoryFilter) {
    setFilter(next);
    setShowAll(false);
  }

  return (
    <div className="flex w-full flex-col gap-4 lg:gap-6">
      {/* Hero desktop mengikuti frame 7:1071; mobile frame 7:1278 tanpa hero. */}
      <div className="hidden items-center gap-4 lg:flex">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-tint">
          <Image
            src="/assets/mori/mori-read.png"
            alt=""
            width={64}
            height={64}
            className="size-16 object-contain"
          />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] leading-[36px] font-semibold text-ink">
            Resource Center
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Panduan praktis self-care, manajemen waktu, dan direktori dukungan
            terverifikasi. Bukan pengganti layanan profesional.
          </p>
        </div>
      </div>
      <h1 className="sr-only lg:hidden">Resource Center</h1>

      <div
        role="group"
        aria-label="Filter kategori resource"
        className="flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleFilterChange(option.value)}
              className={cn(
                "inline-flex h-[44px] cursor-pointer items-center rounded-pill border px-4 text-[14px] leading-5 font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive
                  ? "border-primary bg-tint text-primary"
                  : "border-primary/40 bg-background text-ink hover:bg-tint/40",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {resources === null ? (
        <Card className="flex flex-col items-start gap-3 p-6">
          <div className="flex items-center gap-2 text-danger">
            <MaterialIcon name="error" size={20} />
            <p className="text-[16px] leading-6 font-semibold">
              Resource gagal dimuat
            </p>
          </div>
          <p className="text-[14px] leading-[22px] text-muted">
            Katalog resource tidak dapat dimuat saat ini. Silakan coba lagi.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.refresh()}
            className="min-h-[44px]"
          >
            Coba Lagi
          </Button>
        </Card>
      ) : displayedResources.length === 0 ? (
        <Card className="flex flex-col items-start gap-2 p-6">
          <p className="text-[16px] leading-6 font-semibold text-ink">
            Belum tersedia
          </p>
          <p className="max-w-[640px] text-[14px] leading-[22px] text-muted">
            {emptyCategoryMessage(filter)}
          </p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
            {displayedResources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                timezone={timezone}
                onOpen={setSelected}
              />
            ))}
          </div>

          {visibleResources.length > RESOURCE_VISIBLE_ROWS ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowAll((current) => !current)}
                className="min-h-[44px]"
              >
                {showAll
                  ? "Tampilkan lebih sedikit"
                  : `Tampilkan semua (${visibleResources.length})`}
              </Button>
            </div>
          ) : null}
        </>
      )}

      {selected ? (
        <ResourceDetailDialog
          resource={selected}
          timezone={timezone}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
