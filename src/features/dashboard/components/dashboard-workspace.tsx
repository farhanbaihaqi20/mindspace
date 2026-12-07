"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import {
  CHECKIN_SKIPPED_LABEL,
  formatCheckinUpdatedAtLabel,
  formatSleepMinutesDuration,
  MOOD_LABELS,
} from "@/lib/checkin/constants";
import {
  refreshAllDashboardAction,
  refreshCheckinWidgetAction,
  refreshFocusActivityWidgetAction,
  refreshScheduleWidgetAction,
  refreshTasksWidgetAction,
  type DashboardReadResult,
} from "@/lib/dashboard/actions";
import {
  extractFirstName,
  formatFocusStatValue,
  formatShortPlanDateLabel,
  formatShortTimeRange,
  getTimeOfDayGreeting,
} from "@/lib/dashboard/constants";
import type {
  DashboardCheckinWidgetData,
  DashboardFocusActivityWidgetData,
  DashboardInitialData,
  DashboardScheduleWidgetData,
  DashboardTasksWidgetData,
  WidgetQueryResult,
} from "@/lib/dashboard/queries";
import {
  formatTaskDeadlineLabel,
  getTaskDeadlineDayKind,
  isTaskOverdue,
  TASK_CATEGORY_LABELS,
  TASK_OVERDUE_LABEL,
  TASK_STATUS_LABELS,
} from "@/lib/tasks/constants";
import { cn } from "@/lib/utils";
import type { TaskRow } from "@/types/database";

type WidgetStatus = "loading" | "ready" | "error";

type WidgetState<T> = {
  status: WidgetStatus;
  data: T | null;
  error: string | null;
  isRefetching: boolean;
};

type DashboardWorkspaceProps = {
  initialData: DashboardInitialData;
  defaultDeadlineLocal: string;
};

function toInitialWidgetState<T>(result: WidgetQueryResult<T>): WidgetState<T> {
  if (result.ok) {
    return {
      status: "ready",
      data: result.data,
      error: null,
      isRefetching: false,
    };
  }
  return {
    status: "error",
    data: null,
    error: result.error,
    isRefetching: false,
  };
}

function getDurationMinutesLabel(startsAtIso: string, endsAtIso: string): string {
  const diffMs = new Date(endsAtIso).getTime() - new Date(startsAtIso).getTime();
  const minutes = Math.max(1, Math.round(diffMs / 60000));
  return `${minutes} mnt`;
}

function WidgetInlineError({
  message,
  onRetry,
  retrying,
}: {
  message: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-control border border-danger/30 bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5 text-[13px] leading-5 text-danger">
        <MaterialIcon name="error_outline" size={18} className="mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        disabled={retrying}
        className="min-h-[44px] w-full shrink-0 sm:w-auto"
      >
        {retrying ? "Memuat..." : "Coba Lagi"}
      </Button>
    </div>
  );
}

function WidgetRefreshButton({
  ariaLabel,
  onClick,
  busy,
}: {
  ariaLabel: string;
  onClick: () => void;
  busy: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={busy}
      aria-label={ariaLabel}
      title={ariaLabel}
      className="size-[44px] min-h-[44px] min-w-[44px] text-muted hover:text-ink"
    >
      <MaterialIcon
        name="refresh"
        size={18}
        className={busy ? "animate-spin" : undefined}
      />
    </Button>
  );
}

export function DashboardWorkspace({
  initialData,
  defaultDeadlineLocal,
}: DashboardWorkspaceProps) {
  const [checkinState, setCheckinState] = React.useState<
    WidgetState<DashboardCheckinWidgetData>
  >(() => toInitialWidgetState(initialData.checkinWidget));
  const [tasksState, setTasksState] = React.useState<
    WidgetState<DashboardTasksWidgetData>
  >(() => toInitialWidgetState(initialData.tasksWidget));
  const [scheduleState, setScheduleState] = React.useState<
    WidgetState<DashboardScheduleWidgetData>
  >(() => toInitialWidgetState(initialData.scheduleWidget));
  const [focusState, setFocusState] = React.useState<
    WidgetState<DashboardFocusActivityWidgetData>
  >(() => toInitialWidgetState(initialData.focusWidget));

  const skipStorageKey = React.useMemo(
    () =>
      `mindspace:dashboard:checkin-skipped:${initialData.userId}:${initialData.todayLocalDate}`,
    [initialData.todayLocalDate, initialData.userId],
  );

  const [fallbackSkipped, setFallbackSkipped] = React.useState(false);

  const subscribeSkipStorage = React.useCallback((onStoreChange: () => void) => {
    const handler = () => onStoreChange();
    window.addEventListener("mindspace-checkin-skip-change", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("mindspace-checkin-skip-change", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const getSkipSnapshot = React.useCallback(() => {
    try {
      return window.sessionStorage.getItem(skipStorageKey) === "1";
    } catch {
      return false;
    }
  }, [skipStorageKey]);

  const storageSkipped = React.useSyncExternalStore(
    subscribeSkipStorage,
    getSkipSnapshot,
    () => false,
  );
  const checkinSkipped = storageSkipped || fallbackSkipped;

  const [taskDialogOpen, setTaskDialogOpen] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const toastTimerRef = React.useRef<number | null>(null);
  const lastVisibilitySyncRef = React.useRef<number>(0);

  const showToast = React.useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleSkipCheckin = React.useCallback(() => {
    setFallbackSkipped(true);
    try {
      window.sessionStorage.setItem(skipStorageKey, "1");
      window.dispatchEvent(new Event("mindspace-checkin-skip-change"));
    } catch {
      // Ignore storage failures
    }
    showToast("Check-in dilewati untuk sesi ini. Semua fitur tetap bisa digunakan.");
  }, [showToast, skipStorageKey]);

  const handleResumeCheckinPrompt = React.useCallback(() => {
    setFallbackSkipped(false);
    try {
      window.sessionStorage.removeItem(skipStorageKey);
      window.dispatchEvent(new Event("mindspace-checkin-skip-change"));
    } catch {
      // Ignore storage failures
    }
  }, [skipStorageKey]);

  const createWidgetRefetcher = React.useCallback(
    <T,>(
      setter: React.Dispatch<React.SetStateAction<WidgetState<T>>>,
      fetcher: () => Promise<DashboardReadResult<T>>,
      fallbackError: string,
    ) => {
      return async () => {
        setter((prev) =>
          prev.data !== null
            ? { ...prev, isRefetching: true, error: null }
            : { status: "loading", data: null, error: null, isRefetching: false },
        );

        try {
          const result = await fetcher();
          if (result.ok) {
            setter({
              status: "ready",
              data: result.data,
              error: null,
              isRefetching: false,
            });
            return;
          }
          setter((prev) => ({
            status: "error",
            data: prev.data,
            error: result.message || fallbackError,
            isRefetching: false,
          }));
        } catch {
          setter((prev) => ({
            status: "error",
            data: prev.data,
            error: fallbackError,
            isRefetching: false,
          }));
        }
      };
    },
    [],
  );

  const refetchCheckin = React.useMemo(
    () =>
      createWidgetRefetcher(
        setCheckinState,
        refreshCheckinWidgetAction,
        "Gagal memuat ulang status check-in hari ini.",
      ),
    [createWidgetRefetcher],
  );

  const refetchTasks = React.useMemo(
    () =>
      createWidgetRefetcher(
        setTasksState,
        refreshTasksWidgetAction,
        "Gagal memuat ulang daftar tugas aktif.",
      ),
    [createWidgetRefetcher],
  );

  const refetchSchedule = React.useMemo(
    () =>
      createWidgetRefetcher(
        setScheduleState,
        refreshScheduleWidgetAction,
        "Gagal memuat ulang jadwal hari ini.",
      ),
    [createWidgetRefetcher],
  );

  const refetchFocus = React.useMemo(
    () =>
      createWidgetRefetcher(
        setFocusState,
        refreshFocusActivityWidgetAction,
        "Gagal memuat ulang ringkasan fokus hari ini.",
      ),
    [createWidgetRefetcher],
  );

  const syncVisibleWidgets = React.useCallback(() => {
    const now = Date.now();
    if (now - lastVisibilitySyncRef.current < 1500) {
      return;
    }
    lastVisibilitySyncRef.current = now;
    void Promise.allSettled([
      refetchCheckin(),
      refetchTasks(),
      refetchSchedule(),
      refetchFocus(),
    ]);
  }, [refetchCheckin, refetchFocus, refetchSchedule, refetchTasks]);

  React.useEffect(() => {
    let active = true;
    // Sync silently after mount so Next.js client router cache never serves stale widget data after mutations in /checkin, /tasks, /planner, or /focus.
    void refreshAllDashboardAction()
      .then((result) => {
        if (!active || !result.ok) return;
        const fresh = result.data;
        if (fresh.checkinWidget.ok) {
          setCheckinState({
            status: "ready",
            data: fresh.checkinWidget.data,
            error: null,
            isRefetching: false,
          });
        }
        if (fresh.tasksWidget.ok) {
          setTasksState({
            status: "ready",
            data: fresh.tasksWidget.data,
            error: null,
            isRefetching: false,
          });
        }
        if (fresh.scheduleWidget.ok) {
          setScheduleState({
            status: "ready",
            data: fresh.scheduleWidget.data,
            error: null,
            isRefetching: false,
          });
        }
        if (fresh.focusWidget.ok) {
          setFocusState({
            status: "ready",
            data: fresh.focusWidget.data,
            error: null,
            isRefetching: false,
          });
        }
      })
      .catch(() => {
        // Keep initial SSR data intact if background mount sync fails
      });

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncVisibleWidgets();
      }
    };
    const onWindowFocus = () => {
      syncVisibleWidgets();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onWindowFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onWindowFocus);
    };
  }, [syncVisibleWidgets]);

  const handleTaskCreated = React.useCallback(
    (_savedTask: TaskRow, message: string) => {
      setTaskDialogOpen(false);
      showToast(message || "Tugas baru berhasil ditambahkan.");
      void refetchTasks();
      void refetchSchedule();
    },
    [refetchSchedule, refetchTasks, showToast],
  );

  const greetingLabel = React.useMemo(
    () => getTimeOfDayGreeting(initialData.timezone),
    [initialData.timezone],
  );
  const firstName = React.useMemo(
    () => extractFirstName(initialData.displayName),
    [initialData.displayName],
  );

  const summarySubtitle = React.useMemo(() => {
    const activeCount = tasksState.data?.totalActiveCount ?? 0;
    const acceptedCount = scheduleState.data?.acceptedPlan?.items.length ?? 0;
    if (acceptedCount > 0) {
      return `${activeCount} tugas aktif menunggu dan jadwal hari ini siap dijalankan.`;
    }
    if (activeCount > 0) {
      return `${activeCount} tugas aktif tercatat. Kamu bisa susun jadwal di Planner atau langsung mulai fokus.`;
    }
    return "Mulai harimu dengan ritme yang tenang: cek kondisi, susun tugas, dan atur waktu fokus.";
  }, [scheduleState.data, tasksState.data]);

  const checkin = checkinState.data?.checkin ?? null;
  const tasksData = tasksState.data;
  const scheduleData = scheduleState.data;
  const focusData = focusState.data;

  return (
    <div className="flex w-full flex-col gap-6">
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-control border border-primary/25 bg-tint px-4 py-3 text-[13px] font-medium text-ink"
        >
          <div className="flex items-center gap-2">
            <MaterialIcon
              name="check_circle"
              size={18}
              className="shrink-0 text-primary"
            />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Tutup notifikasi"
            className="inline-flex size-[44px] cursor-pointer items-center justify-center rounded-control text-muted hover:text-ink"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>
      ) : null}

      {/* Top Section: Greeting + Check-in (Desktop Row 1), Jalan Pintas below Row 1 on Desktop and between Greeting & Check-in on Mobile */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch">
        {/* Greeting Card */}
        <Card className="order-1 flex flex-col justify-center gap-4 p-6 lg:col-start-1 lg:row-start-1">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-control bg-tint/50 sm:size-20">
              <Image
                src="/assets/mori/mori-wave.png"
                alt="Ilustrasi MORI menyapa"
                fill
                sizes="80px"
                className="object-contain p-1"
              />
            </div>
            <div className="min-w-0 flex-1">
              <Pill variant="tint" className="mb-2">
                Dashboard Harian
              </Pill>
              <h1 className="text-[24px] leading-[32px] font-semibold tracking-[-0.015em] text-ink lg:text-[28px] lg:leading-[36px]">
                {greetingLabel}, {firstName}
              </h1>
              <p className="mt-1 text-[14px] leading-[22px] text-muted">
                {summarySubtitle}
              </p>
            </div>
          </div>
        </Card>

        {/* Shortcut Strip ("Jalan Pintas") */}
        <div className="order-2 flex flex-col gap-2.5 lg:col-span-2 lg:row-start-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] leading-4 font-semibold tracking-[0.04em] text-muted uppercase">
              Jalan Pintas
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-3">
            <Link
              href="/checkin"
              className={cn(
                buttonVariants({ variant: "outline", size: "default" }),
                "min-h-[44px] w-full justify-start bg-surface",
              )}
            >
              <MaterialIcon name="mood" size={18} className="text-primary" />
              <span>Check-in</span>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => setTaskDialogOpen(true)}
              className="min-h-[44px] w-full justify-start bg-surface"
            >
              <MaterialIcon name="add_task" size={18} className="text-primary" />
              <span>Tambah Tugas</span>
            </Button>
            <Link
              href="/planner"
              className={cn(
                buttonVariants({ variant: "outline", size: "default" }),
                "min-h-[44px] w-full justify-start bg-surface",
              )}
            >
              <MaterialIcon
                name="calendar_today"
                size={18}
                className="text-primary"
              />
              <span>Planner</span>
            </Link>
            <Link
              href="/focus"
              className={cn(
                buttonVariants({ variant: "primary", size: "default" }),
                "min-h-[44px] w-full justify-start",
              )}
            >
              <MaterialIcon name="timer" size={18} />
              <span>Focus Timer</span>
            </Link>
          </div>
        </div>

        {/* Check-in Widget */}
        <Card
          tone={!checkin && !checkinSkipped && checkinState.status === "ready" ? "tint" : "surface"}
          className="order-3 flex flex-col justify-between gap-4 p-6 lg:order-2 lg:col-start-2 lg:row-start-1"
          data-testid="dashboard-checkin-widget"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Pill variant={checkin ? "tint" : "surface"}>
                {checkin
                  ? "Sudah check-in hari ini"
                  : checkinSkipped
                    ? "Dilewati hari ini"
                    : "Sukarela · Hari ini"}
              </Pill>
              {checkinState.isRefetching ? (
                <span className="text-[12px] text-muted">Memperbarui...</span>
              ) : null}
            </div>
            <WidgetRefreshButton
              ariaLabel="Muat ulang status check-in"
              onClick={() => void refetchCheckin()}
              busy={checkinState.status === "loading" || checkinState.isRefetching}
            />
          </div>

          {checkinState.status === "error" && checkinState.error ? (
            <WidgetInlineError
              message={checkinState.error}
              onRetry={() => void refetchCheckin()}
              retrying={checkinState.isRefetching}
            />
          ) : null}

          {checkinState.status === "loading" && !checkinState.data ? (
            <div className="flex animate-pulse flex-col gap-3">
              <div className="h-6 w-48 rounded-control bg-background" />
              <div className="h-4 w-full rounded-control bg-background" />
              <div className="h-11 w-40 rounded-control bg-background" />
            </div>
          ) : checkin ? (
            <div className="flex flex-col gap-3">
              <div>
                <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                  Ringkasan Check-in Hari Ini
                </h2>
                <p className="mt-0.5 text-[13px] leading-5 text-muted">
                  Diperbarui{" "}
                  {formatCheckinUpdatedAtLabel(
                    checkin.updated_at,
                    initialData.timezone,
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="inProgress">
                  Mood:{" "}
                  {checkin.mood
                    ? MOOD_LABELS[checkin.mood]
                    : CHECKIN_SKIPPED_LABEL}
                </Badge>
                {checkin.energy !== null ? (
                  <Badge variant="todo">Energi {checkin.energy}/5</Badge>
                ) : null}
                {checkin.stress !== null ? (
                  <Badge variant="todo">Stres {checkin.stress}/5</Badge>
                ) : null}
                {checkin.focus !== null ? (
                  <Badge variant="todo">Fokus {checkin.focus}/5</Badge>
                ) : null}
                {checkin.sleep_minutes !== null ? (
                  <Badge variant="neutral">
                    Tidur {formatSleepMinutesDuration(checkin.sleep_minutes)}
                  </Badge>
                ) : null}
              </div>
              <div className="pt-1">
                <Link
                  href="/checkin"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" }),
                    "min-h-[44px] w-full sm:w-auto",
                  )}
                >
                  Lihat Check-in
                </Link>
              </div>
            </div>
          ) : checkinState.data ? (
            checkinSkipped ? (
              <div className="flex flex-col gap-3">
                <div>
                  <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                    Check-in hari ini dilewati
                  </h2>
                  <p className="mt-1 text-[14px] leading-[22px] text-muted">
                    Tugas, planner, dan focus timer tetap aktif dan bisa langsung kamu gunakan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/checkin"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "default" }),
                      "min-h-[44px]",
                    )}
                  >
                    Isi Check-in
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    size="default"
                    onClick={handleResumeCheckinPrompt}
                    className="min-h-[44px]"
                  >
                    Tampilkan Prompt
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div>
                  <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                    Bagaimana energimu hari ini?
                  </h2>
                  <p className="mt-1 text-[14px] leading-[22px] text-muted">
                    Check-in singkat membantu menyesuaikan kapasitas jadwal hari ini, atau lewati bila ingin langsung bekerja.
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <Link
                    href="/checkin"
                    className={cn(
                      buttonVariants({ variant: "primary", size: "default" }),
                      "min-h-[44px] w-full sm:w-auto",
                    )}
                  >
                    Isi Check-in
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    size="default"
                    onClick={handleSkipCheckin}
                    className="min-h-[44px] w-full sm:w-auto"
                  >
                    Lewati Hari Ini
                  </Button>
                </div>
              </div>
            )
          ) : null}
        </Card>
      </section>

      {/* Main Content Grid:
          Mobile order: Jadwal Aktif -> Tugas Hari Ini -> Aktivitas Fokus
          Desktop 2 cols: Col 1 = Tugas Hari Ini (row-span-2), Col 2 Row 1 = Jadwal Aktif, Col 2 Row 2 = Aktivitas Fokus */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        {/* Widget Jadwal Aktif Hari Ini */}
        <Card
          className="order-1 flex flex-col gap-4 p-6 lg:order-none lg:col-start-2 lg:row-start-1"
          data-testid="dashboard-schedule-widget"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                  Jadwal Hari Ini
                </h2>
                {scheduleData?.acceptedPlan ? (
                  <Pill variant="tint">
                    Diterima · v{scheduleData.acceptedPlan.version}
                  </Pill>
                ) : null}
                {scheduleState.isRefetching ? (
                  <span className="text-[12px] text-muted">Memperbarui...</span>
                ) : null}
              </div>
              <p className="mt-0.5 text-[13px] leading-5 text-muted">
                Hanya rencana yang sudah diterima yang tampil sebagai jadwal aktif.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <WidgetRefreshButton
                ariaLabel="Muat ulang jadwal hari ini"
                onClick={() => void refetchSchedule()}
                busy={scheduleState.status === "loading" || scheduleState.isRefetching}
              />
            </div>
          </div>

          {scheduleState.status === "error" && scheduleState.error ? (
            <WidgetInlineError
              message={scheduleState.error}
              onRetry={() => void refetchSchedule()}
              retrying={scheduleState.isRefetching}
            />
          ) : null}

          {scheduleState.status === "loading" && !scheduleState.data ? (
            <div className="flex animate-pulse flex-col gap-3">
              <div className="h-16 w-full rounded-control bg-tint" />
              <div className="h-16 w-full rounded-control bg-tint" />
            </div>
          ) : scheduleData ? (
            <div className="flex flex-col gap-4">
              {/* Accepted Plan Only */}
              {scheduleData.acceptedPlan ? (
                scheduleData.acceptedPlan.items.length > 0 ? (
                  <ul className="flex flex-col gap-2.5">
                    {scheduleData.acceptedPlan.items.map((item) => {
                      const timeRange = formatShortTimeRange(
                        item.starts_at,
                        item.ends_at,
                        initialData.timezone,
                      );
                      const durationLabel = getDurationMinutesLabel(
                        item.starts_at,
                        item.ends_at,
                      );
                      const isBreak = item.item_type === "break";

                      return (
                        <li
                          key={item.id}
                          className={cn(
                            "flex flex-col gap-3 rounded-control border border-border p-3.5 sm:flex-row sm:items-center sm:justify-between",
                            isBreak ? "bg-sand/40" : "bg-background",
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[12px] font-semibold tracking-[0.02em] text-primary">
                                {timeRange}
                              </span>
                              <Badge variant={isBreak ? "neutral" : "todo"}>
                                {isBreak ? "Jeda" : durationLabel}
                              </Badge>
                            </div>
                            <p className="mt-1 truncate text-[14px] leading-5 font-medium text-ink">
                              {item.title}
                            </p>
                          </div>

                          {!isBreak ? (
                            <Link
                              href={`/focus?planItemId=${item.id}`}
                              className={cn(
                                buttonVariants({
                                  variant: "primary",
                                  size: "default",
                                }),
                                "min-h-[44px] w-full shrink-0 sm:w-auto",
                              )}
                            >
                              <MaterialIcon name="play_arrow" size={18} />
                              <span>Mulai Fokus</span>
                            </Link>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex flex-col gap-3 rounded-control border border-border bg-background p-4">
                    <p className="text-[14px] leading-[22px] text-muted">
                      Rencana hari ini diterima tanpa blok fokus terjadwal.
                    </p>
                    <div>
                      <Link
                        href="/planner"
                        className={cn(
                          buttonVariants({
                            variant: "outline",
                            size: "default",
                          }),
                          "min-h-[44px]",
                        )}
                      >
                        Buka Planner
                      </Link>
                    </div>
                  </div>
                )
              ) : (
                <div className="flex flex-col gap-3 rounded-control border border-border bg-background p-4">
                  <div>
                    <p className="text-[14px] font-medium text-ink">
                      Belum ada jadwal aktif hari ini
                    </p>
                    <p className="mt-1 text-[13px] leading-5 text-muted">
                      Susun dan terima draft jadwal di Planner untuk menampilkannya di sini.
                    </p>
                  </div>
                  <div>
                    <Link
                      href="/planner"
                      className={cn(
                        buttonVariants({ variant: "primary", size: "default" }),
                        "min-h-[44px] w-full sm:w-auto",
                      )}
                    >
                      Generate Plan
                    </Link>
                  </div>
                </div>
              )}

              {/* Unaccepted Draft Notice — STRICTLY SEPARATE from active schedule (FR-DASH-04) */}
              {scheduleData.pendingDraft ? (
                <Card
                  size="default"
                  tone="sand"
                  className="flex flex-col gap-2.5 p-4"
                  data-testid="dashboard-draft-notice"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                      <MaterialIcon name="pending_actions" size={18} />
                      Draft belum diterima
                    </span>
                    <Pill variant="surface">
                      {scheduleData.pendingDraft.isForToday
                        ? "Hari ini"
                        : formatShortPlanDateLabel(
                            scheduleData.pendingDraft.plan_date,
                            initialData.timezone,
                          )}{" "}
                      · v{scheduleData.pendingDraft.version}
                    </Pill>
                  </div>
                  <p className="text-[13px] leading-5 text-ink">
                    {scheduleData.pendingDraft.isForToday
                      ? "Kamu memiliki draft jadwal untuk hari ini yang belum diterima sebagai jadwal aktif."
                      : `Kamu memiliki draft jadwal untuk ${formatShortPlanDateLabel(scheduleData.pendingDraft.plan_date, initialData.timezone)} yang belum diterima.`}
                    {scheduleData.pendingDraft.isStale
                      ? " Data tugas atau check-in berubah sejak draft dibuat."
                      : ""}
                  </p>
                  <div>
                    <Link
                      href="/planner"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "default" }),
                        "min-h-[44px] w-full sm:w-auto",
                      )}
                    >
                      Tinjau Draft di Planner
                    </Link>
                  </div>
                </Card>
              ) : null}

              {scheduleData.acceptedPlan ? (
                <div className="flex justify-end">
                  <Link
                    href="/planner"
                    className={cn(
                      buttonVariants({ variant: "link" }),
                      "min-h-[44px] px-2",
                    )}
                  >
                    Kelola jadwal di Planner
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}
        </Card>

        {/* Widget Tugas Aktif Hari Ini */}
        <Card
          className="order-2 flex flex-col gap-4 p-6 lg:order-none lg:col-start-1 lg:row-start-1 lg:row-span-2"
          data-testid="dashboard-tasks-widget"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                  Tugas Aktif
                </h2>
                {tasksData ? (
                  <Pill variant="surface">{tasksData.totalActiveCount} aktif</Pill>
                ) : null}
                {tasksState.isRefetching ? (
                  <span className="text-[12px] text-muted">Memperbarui...</span>
                ) : null}
              </div>
              <p className="mt-0.5 text-[13px] leading-5 text-muted">
                Prioritas terdekat berdasarkan tenggat waktumu.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="default"
                onClick={() => setTaskDialogOpen(true)}
                className="min-h-[44px]"
              >
                <MaterialIcon name="add" size={18} />
                <span>Tambah</span>
              </Button>
              <WidgetRefreshButton
                ariaLabel="Muat ulang daftar tugas aktif"
                onClick={() => void refetchTasks()}
                busy={tasksState.status === "loading" || tasksState.isRefetching}
              />
            </div>
          </div>

          {tasksState.status === "error" && tasksState.error ? (
            <WidgetInlineError
              message={tasksState.error}
              onRetry={() => void refetchTasks()}
              retrying={tasksState.isRefetching}
            />
          ) : null}

          {tasksState.status === "loading" && !tasksState.data ? (
            <div className="flex animate-pulse flex-col gap-3">
              <div className="h-20 w-full rounded-control bg-tint" />
              <div className="h-20 w-full rounded-control bg-tint" />
              <div className="h-20 w-full rounded-control bg-tint" />
            </div>
          ) : tasksData ? (
            tasksData.tasks.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-control border border-border bg-background p-5">
                <p className="text-[14px] font-medium text-ink">
                  Belum ada tugas aktif saat ini
                </p>
                <p className="text-[13px] leading-5 text-muted">
                  Tambahkan tugas kuliah atau aktivitas yang ingin kamu selesaikan hari ini.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="default"
                  onClick={() => setTaskDialogOpen(true)}
                  className="min-h-[44px]"
                >
                  <MaterialIcon name="add_task" size={18} />
                  <span>Tambah Tugas Pertama</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <ul className="flex flex-col gap-2.5">
                  {tasksData.tasks.map((task) => {
                    const overdue = isTaskOverdue(
                      task,
                      tasksData.serverNowIso,
                      initialData.timezone,
                    );
                    const deadlineLabel = formatTaskDeadlineLabel(
                      task.deadline_at,
                      initialData.timezone,
                      tasksData.serverNowIso,
                    );
                    const dayKind = getTaskDeadlineDayKind(
                      task.deadline_at,
                      tasksData.serverNowIso,
                      initialData.timezone,
                    );

                    return (
                      <li
                        key={task.id}
                        className="flex flex-col gap-3 rounded-control border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                task.status === "in_progress"
                                  ? "inProgress"
                                  : "todo"
                              }
                            >
                              {TASK_STATUS_LABELS[task.status]}
                            </Badge>
                            {overdue ? (
                              <Badge variant="overdue">
                                {TASK_OVERDUE_LABEL}
                              </Badge>
                            ) : null}
                            <Pill variant="surface">
                              {TASK_CATEGORY_LABELS[task.category]}
                            </Pill>
                          </div>

                          <Link
                            href={`/tasks?taskId=${task.id}`}
                            className="mt-1 flex min-h-[44px] items-center truncate text-[15px] leading-5 font-semibold text-ink hover:text-primary"
                          >
                            {task.title}
                          </Link>

                          <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] leading-4 text-muted">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1",
                                overdue || dayKind === "today"
                                  ? "font-medium text-danger"
                                  : undefined,
                              )}
                            >
                              <MaterialIcon name="schedule" size={18} />
                              {deadlineLabel}
                            </span>
                            <span>Estimasi {task.estimated_minutes} mnt</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Link
                            href={`/focus?taskId=${task.id}`}
                            className={cn(
                              buttonVariants({
                                variant: "outline",
                                size: "default",
                              }),
                              "min-h-[44px] w-full sm:w-auto",
                            )}
                          >
                            <MaterialIcon name="timer" size={18} />
                            <span>Fokus</span>
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[12px] text-muted">
                    {tasksData.totalActiveCount > tasksData.tasks.length
                      ? `Menampilkan ${tasksData.tasks.length} dari ${tasksData.totalActiveCount} tugas aktif`
                      : `Menampilkan semua ${tasksData.tasks.length} tugas aktif`}
                  </span>
                  <Link
                    href="/tasks"
                    className={cn(
                      buttonVariants({ variant: "link" }),
                      "min-h-[44px] px-2",
                    )}
                  >
                    Lihat Semua Tugas
                  </Link>
                </div>
              </div>
            )
          ) : null}
        </Card>

        {/* Widget Aktivitas & Fokus Hari Ini */}
        <Card
          className="order-3 flex flex-col gap-4 p-6 lg:order-none lg:col-start-2 lg:row-start-2"
          data-testid="dashboard-focus-widget"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
                  Aktivitas Hari Ini
                </h2>
                {focusState.isRefetching ? (
                  <span className="text-[12px] text-muted">Memperbarui...</span>
                ) : null}
              </div>
              <p className="mt-0.5 text-[13px] leading-5 text-muted">
                Ringkasan sesi fokus dan kondisi harianmu hari ini.
              </p>
            </div>
            <WidgetRefreshButton
              ariaLabel="Muat ulang aktivitas fokus hari ini"
              onClick={() => void refetchFocus()}
              busy={focusState.status === "loading" || focusState.isRefetching}
            />
          </div>

          {focusState.status === "error" && focusState.error ? (
            <WidgetInlineError
              message={focusState.error}
              onRetry={() => void refetchFocus()}
              retrying={focusState.isRefetching}
            />
          ) : null}

          {focusState.status === "loading" && !focusState.data ? (
            <div className="grid animate-pulse grid-cols-2 gap-3">
              <div className="h-20 rounded-control bg-tint" />
              <div className="h-20 rounded-control bg-tint" />
            </div>
          ) : focusData ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-control border border-border bg-background p-3.5">
                  <span className="text-[12px] leading-4 text-muted">
                    Fokus Hari Ini
                  </span>
                  <p className="mt-1 text-[20px] leading-7 font-semibold text-ink">
                    {formatFocusStatValue(focusData.totalFocusSeconds)}
                  </p>
                </div>
                <div className="rounded-control border border-border bg-background p-3.5">
                  <span className="text-[12px] leading-4 text-muted">
                    Sesi Selesai
                  </span>
                  <p className="mt-1 text-[20px] leading-7 font-semibold text-ink">
                    {focusData.completedFocusCount} sesi
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 rounded-control border border-border bg-tint/50 px-3.5 py-2.5 text-[13px] leading-5 text-ink">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Status Check-in</span>
                  <span className="font-medium">
                    {checkin
                      ? checkin.mood
                        ? `Mood ${MOOD_LABELS[checkin.mood]}`
                        : CHECKIN_SKIPPED_LABEL
                      : checkinSkipped
                        ? CHECKIN_SKIPPED_LABEL
                        : "Belum diisi"}
                  </span>
                </div>
                {focusData.totalBreakSeconds > 0 || focusData.completedBreakCount > 0 ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted">Waktu Pemulihan</span>
                    <span className="font-medium">
                      {formatFocusStatValue(focusData.totalBreakSeconds)} (
                      {focusData.completedBreakCount} jeda)
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href="/focus"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "default" }),
                    "min-h-[44px] w-full sm:w-auto",
                  )}
                >
                  <MaterialIcon name="timer" size={18} />
                  <span>Mulai Sesi Fokus</span>
                </Link>
                <Link
                  href="/insights"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" }),
                    "min-h-[44px] w-full sm:w-auto",
                  )}
                >
                  <span>Lihat Weekly Insight</span>
                </Link>
              </div>
            </div>
          ) : null}
        </Card>
      </section>

      {taskDialogOpen ? (
        <TaskFormDialog
          mode="create"
          task={null}
          timezone={initialData.timezone}
          defaultDeadlineLocal={defaultDeadlineLocal}
          onClose={() => setTaskDialogOpen(false)}
          onSuccess={handleTaskCreated}
        />
      ) : null}
    </div>
  );
}
