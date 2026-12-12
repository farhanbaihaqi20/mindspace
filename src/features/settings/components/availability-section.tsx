"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
import { AvailabilityFormDialog } from "@/features/settings/components/availability-form-dialog";
import { DeleteAvailabilityDialog } from "@/features/settings/components/delete-availability-dialog";
import { SectionHeading } from "@/features/settings/components/settings-shared";
import { listAvailabilityBlocksAction } from "@/lib/availability/actions";
import {
  formatAvailabilityDurationLabel,
  formatAvailabilityRangeLabel,
} from "@/lib/availability/constants";
import { formatTimezoneLabel } from "@/lib/profile/constants";
import { cn } from "@/lib/utils";
import type { AvailabilityBlockRow } from "@/types/database";

type AvailabilitySectionProps = {
  initialBlocks: AvailabilityBlockRow[];
  profileTimezone: string;
  defaultStartLocal: string;
  defaultEndLocal: string;
  initialLoadError?: string | null;
};

function sortBlocksByStart(
  items: AvailabilityBlockRow[],
): AvailabilityBlockRow[] {
  return [...items].sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
  );
}

function BlockRow({
  block,
  profileTimezone,
  isPast,
  onEdit,
  onDelete,
}: {
  block: AvailabilityBlockRow;
  profileTimezone: string;
  isPast: boolean;
  onEdit?: (block: AvailabilityBlockRow) => void;
  onDelete: (block: AvailabilityBlockRow) => void;
}) {
  const rangeLabel = formatAvailabilityRangeLabel(
    block.starts_at,
    block.ends_at,
    profileTimezone,
  );
  const durationLabel = formatAvailabilityDurationLabel(
    block.starts_at,
    block.ends_at,
  );

  return (
    <div className="flex flex-col gap-3 py-4 first:pt-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-[14px] leading-5 font-semibold",
              isPast ? "text-muted" : "text-ink",
            )}
          >
            {rangeLabel}
          </span>
          <Badge variant="neutral">{durationLabel}</Badge>
          {isPast ? <Badge variant="neutral">Lewat</Badge> : null}
        </div>
        {block.label ? (
          <p className="text-[14px] leading-5 text-muted">{block.label}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onEdit ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`Edit blok ${block.label ?? rangeLabel}`}
            onClick={() => onEdit(block)}
          >
            <MaterialIcon name="edit" size={18} />
            <span>Edit</span>
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Hapus blok ${block.label ?? rangeLabel}`}
          onClick={() => onDelete(block)}
          className="text-danger hover:bg-danger/10"
        >
          <MaterialIcon name="delete" size={18} />
          <span>Hapus</span>
        </Button>
      </div>
    </div>
  );
}

export function AvailabilitySection({
  initialBlocks,
  profileTimezone,
  defaultStartLocal,
  defaultEndLocal,
  initialLoadError = null,
}: AvailabilitySectionProps) {
  const router = useRouter();
  const [prevInitialBlocks, setPrevInitialBlocks] =
    React.useState<AvailabilityBlockRow[]>(initialBlocks);
  const [blocks, setBlocks] = React.useState<AvailabilityBlockRow[]>(() =>
    sortBlocksByStart(initialBlocks),
  );

  if (initialBlocks !== prevInitialBlocks) {
    setPrevInitialBlocks(initialBlocks);
    setBlocks(sortBlocksByStart(initialBlocks));
  }

  const [loadError, setLoadError] = React.useState<string | null>(
    initialLoadError,
  );
  const [refetchPending, setRefetchPending] = React.useState(false);
  const [pastExpanded, setPastExpanded] = React.useState(false);
  const [formDialogState, setFormDialogState] = React.useState<{
    open: boolean;
    mode: "create" | "edit";
    block: AvailabilityBlockRow | null;
  }>({
    open: false,
    mode: "create",
    block: null,
  });
  const [deleteTarget, setDeleteTarget] =
    React.useState<AvailabilityBlockRow | null>(null);
  const [successToast, setSuccessToast] = React.useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  // Batas mendatang/lampau dihitung sekali saat section dimuat; blok yang
  // selesai sesudah itu tetap tampil sebagai mendatang sampai muat ulang.
  const [nowMs] = React.useState(() => Date.now());
  const upcomingBlocks = blocks.filter(
    (block) => new Date(block.ends_at).getTime() > nowMs,
  );
  const pastBlocks = blocks.filter(
    (block) => new Date(block.ends_at).getTime() <= nowMs,
  );
  const isCompletelyEmpty = blocks.length === 0 && !loadError;

  const showSuccessToast = React.useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setSuccessToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setSuccessToast(null);
    }, 4000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  async function handleRetryLoad() {
    if (refetchPending) return;
    setRefetchPending(true);
    setLoadError(null);
    try {
      const result = await listAvailabilityBlocksAction();
      if (!result.ok) {
        setLoadError(result.message);
        return;
      }
      setBlocks(sortBlocksByStart(result.data));
      router.refresh();
    } catch {
      setLoadError(
        "Gagal memuat daftar blok waktu tersedia. Silakan coba lagi.",
      );
    } finally {
      setRefetchPending(false);
    }
  }

  function handleFormSuccess(savedBlock: AvailabilityBlockRow, message: string) {
    setBlocks((prev) => {
      const exists = prev.some((item) => item.id === savedBlock.id);
      const next = exists
        ? prev.map((item) => (item.id === savedBlock.id ? savedBlock : item))
        : [...prev, savedBlock];
      return sortBlocksByStart(next);
    });
    setFormDialogState({ open: false, mode: "create", block: null });
    showSuccessToast(message);
    router.refresh();
  }

  function handleDeletedSuccess(deletedId: string, message: string) {
    setBlocks((prev) => prev.filter((item) => item.id !== deletedId));
    setDeleteTarget(null);
    showSuccessToast(message);
    router.refresh();
  }

  function openCreateDialog() {
    setFormDialogState({ open: true, mode: "create", block: null });
  }

  return (
    <section
      aria-labelledby="availability-section-title"
      className="flex w-full flex-col"
    >
      <Card size="lg" tone="surface" className="flex flex-col gap-5 p-5 lg:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <SectionHeading
            id="availability-section-title"
            icon="event_available"
            title="Waktu Tersedia"
            description="Catat rentang tanggal dan waktu kosong sebagai acuan penyusunan jadwal."
            badge={
              <Pill variant="surface">
                {formatTimezoneLabel(profileTimezone)}
              </Pill>
            }
          />

          {isCompletelyEmpty ? null : (
            <Button
              type="button"
              variant="primary"
              size="default"
              onClick={openCreateDialog}
              className="w-full shrink-0 sm:w-auto"
            >
              <MaterialIcon name="add" size={18} />
              <span>Tambah Blok</span>
            </Button>
          )}
        </div>

        {loadError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
          >
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleRetryLoad()}
              disabled={refetchPending}
          loading={refetchPending}
          loadingLabel="Memuat..."
            >
              {refetchPending ? "Memuat..." : "Coba Lagi"}
            </Button>
          </div>
        ) : (
          <>
            {isCompletelyEmpty ? (
              <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-5 sm:flex-row sm:items-center">
                <div className="flex flex-col gap-0.5">
                  <p className="text-[14px] leading-5 font-semibold text-ink">
                    Belum ada blok waktu tersedia
                  </p>
                  <p className="text-[13px] leading-5 text-muted">
                    Tambahkan blok waktu kosong pertamamu untuk acuan
                    penyusunan jadwal.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="default"
                  onClick={openCreateDialog}
                  className="w-full shrink-0 sm:w-auto"
                >
                  <MaterialIcon name="add" size={18} />
                  <span>Tambah Blok</span>
                </Button>
              </div>
            ) : (
              <>
                {upcomingBlocks.length > 0 ? (
                  <div className="divide-y divide-border border-t border-border">
                    {upcomingBlocks.map((block) => (
                      <BlockRow
                        key={block.id}
                        block={block}
                        profileTimezone={profileTimezone}
                        isPast={false}
                        onEdit={(target) =>
                          setFormDialogState({
                            open: true,
                            mode: "edit",
                            block: target,
                          })
                        }
                        onDelete={setDeleteTarget}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="border-t border-border pt-4 text-[14px] leading-5 text-muted">
                    Belum ada blok mendatang. Tambahkan blok baru untuk acuan
                    penyusunan jadwal berikutnya.
                  </p>
                )}

                {pastBlocks.length > 0 ? (
                  <div className="flex flex-col">
                    <button
                      type="button"
                      aria-expanded={pastExpanded}
                      onClick={() => setPastExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1 self-start rounded-control text-[13px] leading-5 font-medium text-muted transition-colors outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/50"
                    >
                      <MaterialIcon
                        name={pastExpanded ? "expand_less" : "expand_more"}
                        size={18}
                        aria-hidden="true"
                      />
                      <span>Blok lampau ({pastBlocks.length})</span>
                    </button>

                    {pastExpanded ? (
                      <div className="divide-y divide-border">
                        {pastBlocks.map((block) => (
                          <BlockRow
                            key={block.id}
                            block={block}
                            profileTimezone={profileTimezone}
                            isPast
                            onDelete={setDeleteTarget}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </>
        )}
      </Card>

      {formDialogState.open ? (
        <AvailabilityFormDialog
          mode={formDialogState.mode}
          block={formDialogState.block}
          timezone={profileTimezone}
          defaultStartLocal={defaultStartLocal}
          defaultEndLocal={defaultEndLocal}
          onClose={() =>
            setFormDialogState({ open: false, mode: "create", block: null })
          }
          onSuccess={handleFormSuccess}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteAvailabilityDialog
          block={deleteTarget}
          timezone={profileTimezone}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeletedSuccess}
        />
      ) : null}

      {successToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 flex max-w-sm items-center gap-2 rounded-control border border-primary/40 bg-surface px-4 py-3 text-[14px] font-medium text-ink shadow-md lg:right-6 lg:bottom-6"
        >
          <MaterialIcon
            name="check_circle"
            size={20}
            className="shrink-0 text-primary"
          />
          <span>{successToast}</span>
        </div>
      ) : null}
    </section>
  );
}
