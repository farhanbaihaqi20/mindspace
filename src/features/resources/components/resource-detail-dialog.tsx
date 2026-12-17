"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { useDialogBehavior } from "@/features/tasks/components/use-dialog-behavior";
import {
  formatVerifiedDateLabel,
  resourceCategoryLabel,
} from "@/lib/resources/constants";
import type { ResourceRow } from "@/types/database";

type ResourceDetailDialogProps = {
  resource: ResourceRow;
  timezone: string;
  onClose: () => void;
};

function getSafeExternalUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Detail artikel Resource Center (FR-RES-02): isi artikel, owner/sumber,
 * tanggal verifikasi, dan tautan resmi hanya bila benar-benar terisi.
 */
export function ResourceDetailDialog({
  resource,
  timezone,
  onClose,
}: ResourceDetailDialogProps) {
  const { containerRef, handleBackdropMouseDown } = useDialogBehavior(onClose);
  const safeOfficialUrl = getSafeExternalUrl(resource.official_url);
  const paragraphs = resource.body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-detail-dialog-title"
      onMouseDown={handleBackdropMouseDown}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <Card
        size="lg"
        tone="surface"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-[640px] overflow-y-auto p-6 shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <Badge variant="inProgress">
            {resourceCategoryLabel(resource.category)}
          </Badge>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail artikel"
            className="flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-tint/60 hover:text-ink"
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        <h2
          id="resource-detail-dialog-title"
          className="mt-2 text-[20px] leading-[28px] font-semibold text-ink"
        >
          {resource.title}
        </h2>

        <div className="mt-3 flex flex-col gap-3">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className="text-[14px] leading-[22px] text-ink"
            >
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-1 border-t border-border pt-4">
          <p className="text-[12px] leading-4 text-muted">
            Sumber: {resource.owner_label}
          </p>
          {resource.verified_at ? (
            <p className="text-[12px] leading-4 text-muted">
              {formatVerifiedDateLabel(resource.verified_at, timezone)}
            </p>
          ) : null}
          {safeOfficialUrl ? (
            <a
              href={safeOfficialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-[14px] leading-5 font-medium text-primary underline-offset-4 hover:underline"
            >
              Buka tautan resmi
              <MaterialIcon name="open_in_new" size={18} />
            </a>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="min-h-[44px]"
          >
            Tutup
          </Button>
        </div>
      </Card>
    </div>
  );
}
