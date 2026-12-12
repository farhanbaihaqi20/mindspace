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
  DASHBOARD_ACTIVE_TASKS_LIMIT,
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
    };
  }
  return {
    status: "error",
    data: null,
    error: result.error,
  };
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
      className="flex flex-col gap-3 rounded-control border border-danger/30 bg-background p-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2 text-[13px] leading-5 text-danger">
        <MaterialIcon
          name="error_outline"
          size={18}
          className="mt-0.5 shrink-0"
        />
        <span>{message}</span>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        disabled={retrying}
        className="min-h-[44px] w-full shrink-0 sm:w-auto"
          loading={retrying}
          loadingLabel="Memuat..."
      >
        {retrying ? "Memuat..." : "Coba Lagi"}
      </Button>
    </div>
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

  const [retryingKey, setRetryingKey] = React.useState<string | null>(null);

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
    showToast("Check-in dilewati untuk sesi ini.");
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

  const createSilentRefetcher = React.useCallback(
    <T,>(
      key: string,
      setter: React.Dispatch<React.SetStateAction<WidgetState<T>>>,
      fetcher: () => Promise<DashboardReadResult<T>>,
      fallbackError: string,
      options?: { showRetrying?: boolean },
    ) => {
      return async () => {
        if (options?.showRetrying) {
          setRetryingKey(key);
        }
        try {
          const result = await fetcher();
          if (result.ok) {
            setter({
              status: "ready",
              data: result.data,
              error: null,
            });
            return;
          }
          setter((prev) => ({
            status: "error",
            data: prev.data,
            error: result.message || fallbackError,
          }));
        } catch {
          setter((prev) => ({
            status: "error",
            data: prev.data,
            error: fallbackError,
          }));
        } finally {
          if (options?.showRetrying) {
            setRetryingKey((curr) => (curr === key ? null : curr));
          }
        }
      };
    },
    [],
  );

  const refetchCheckin = React.useMemo(
    () =>
      createSilentRefetcher(
        "checkin",
        setCheckinState,
        refreshCheckinWidgetAction,
        "Gagal memuat status check-in hari ini.",
      ),
    [createSilentRefetcher],
  );

  const refetchTasks = React.useMemo(
    () =>
      createSilentRefetcher(
        "tasks",
        setTasksState,
        refreshTasksWidgetAction,
        "Gagal memuat daftar tugas aktif.",
      ),
    [createSilentRefetcher],
  );

  const refetchSchedule = React.useMemo(
    () =>
      createSilentRefetcher(
        "schedule",
        setScheduleState,
        refreshScheduleWidgetAction,
        "Gagal memuat jadwal aktif hari ini.",
      ),
    [createSilentRefetcher],
  );

  const refetchFocus = React.useMemo(
    () =>
      createSilentRefetcher(
        "focus",
        setFocusState,
        refreshFocusActivityWidgetAction,
        "Gagal memuat aktivitas fokus hari ini.",
      ),
    [createSilentRefetcher],
  );

  const retryCheckin = React.useMemo(
    () =>
      createSilentRefetcher(
        "checkin",
        setCheckinState,
        refreshCheckinWidgetAction,
        "Gagal memuat status check-in hari ini.",
        { showRetrying: true },
      ),
    [createSilentRefetcher],
  );

  const retryTasks = React.useMemo(
    () =>
      createSilentRefetcher(
        "tasks",
        setTasksState,
        refreshTasksWidgetAction,
        "Gagal memuat daftar tugas aktif.",
        { showRetrying: true },
      ),
    [createSilentRefetcher],
  );

  const retrySchedule = React.useMemo(
    () =>
      createSilentRefetcher(
        "schedule",
        setScheduleState,
        refreshScheduleWidgetAction,
        "Gagal memuat jadwal aktif hari ini.",
        { showRetrying: true },
      ),
    [createSilentRefetcher],
  );

  const retryFocus = React.useMemo(
    () =>
      createSilentRefetcher(
        "focus",
        setFocusState,
        refreshFocusActivityWidgetAction,
        "Gagal memuat aktivitas fokus hari ini.",
        { showRetrying: true },
      ),
    [createSilentRefetcher],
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
    // Silent background sync after mount so cross-route navigation updates cleanly without wiping SSR state.
    void refreshAllDashboardAction()
      .then((result) => {
        if (!active || !result.ok) return;
        const fresh = result.data;
        if (fresh.checkinWidget.ok) {
          setCheckinState({
            status: "ready",
            data: fresh.checkinWidget.data,
            error: null,
          });
        }
        if (fresh.tasksWidget.ok) {
          setTasksState({
            status: "ready",
            data: fresh.tasksWidget.data,
            error: null,
          });
        }
        if (fresh.scheduleWidget.ok) {
          setScheduleState({
            status: "ready",
            data: fresh.scheduleWidget.data,
            error: null,
          });
        }
        if (fresh.focusWidget.ok) {
          setFocusState({
            status: "ready",
            data: fresh.focusWidget.data,
            error: null,
          });
        }
      })
      .catch(() => {
        // Keep SSR initialData intact if background sync fails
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

  const checkin = checkinState.data?.checkin ?? null;
  const tasksData = tasksState.data;
  const scheduleData = scheduleState.data;
  const focusData = focusState.data;

  const activeTaskCount = tasksData?.totalActiveCount ?? 0;
  const pendingDraftCount = scheduleData?.pendingDraft ? 1 : 0;
  const focusMinutesToday = Math.floor(
    Math.max(0, focusData?.totalFocusSeconds ?? 0) / 60,
  );
  const visibleTasks = (tasksData?.tasks ?? []).slice(
    0,
    DASHBOARD_ACTIVE_TASKS_LIMIT,
  );

  const desktopGreetingSubtitle = React.useMemo(() => {
    if (pendingDraftCount > 0) {
      return `Kamu punya ${activeTaskCount} tugas aktif dan ${pendingDraftCount} draft jadwal yang menunggu ditinjau.`;
    }
    if (activeTaskCount > 0) {
      return `Kamu punya ${activeTaskCount} tugas aktif dan belum ada draft jadwal yang menunggu.`;
    }
    return "Belum ada tugas aktif — tambahkan tugas atau mulai sesi fokusmu.";
  }, [activeTaskCount, pendingDraftCount]);

  const mobileGreetingSummary = `${activeTaskCount} tugas aktif · ${focusMinutesToday} mnt fokus hari ini`;

  const isCheckinPromptState =
    checkinState.status === "ready" && !checkin && !checkinSkipped;

  return (
    <div className="flex w-full flex-col gap-4 lg:gap-8">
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

      {/* Row 1 (Desktop: Greeting 1.39fr | Check-in 1fr) + (Mobile: 1. Greeting, 2. Jalan Pintas 4 tiles, 3. Check-in) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.39fr)_minmax(0,1fr)] lg:items-stretch lg:gap-6">
        {/* 1. Greeting Card */}
        <Card className="order-1 flex items-center gap-4 p-4 lg:col-start-1 lg:row-start-1 lg:gap-6 lg:p-6">
          <div className="relative size-[56px] shrink-0 overflow-hidden rounded-full border border-border bg-surface lg:size-[80px]">
            <Image
              src="/assets/mori/mori-wave.png"
              alt="Maskot MORI"
              fill
              sizes="(min-width: 1024px) 80px, 56px"
              className="object-cover"
            />
          </div>

          {/* Mobile Greeting Text (frame 7:587) */}
          <div className="min-w-0 flex-1 lg:hidden">
            <h1 className="text-[22px] leading-7 font-semibold text-ink">
              Halo, {firstName}
            </h1>
            <p className="mt-0.5 text-[14px] leading-[22px] font-normal text-muted">
              {mobileGreetingSummary}
            </p>
          </div>

          {/* Desktop Greeting Text (frame 2:2) */}
          <div className="hidden min-w-0 flex-1 flex-col gap-1 lg:flex">
            <p className="text-[12px] leading-4 font-medium tracking-[0.04em] text-muted uppercase">
              {greetingLabel}, {firstName}
            </p>
            <h1 className="text-[28px] leading-[36px] font-semibold tracking-[-0.015em] text-ink">
              Temukan ritme yang pas untuk hari ini.
            </h1>
            <p className="text-[14px] leading-[22px] font-normal text-muted">
              {desktopGreetingSubtitle}
            </p>
          </div>
        </Card>

        {/* 2. Mobile-only Jalan Pintas (frame 7:587: 4 square icon tiles) */}
        <div className="order-2 flex flex-col gap-2 lg:hidden">
          <h2 className="text-[14px] leading-5 font-semibold text-ink">
            Jalan Pintas
          </h2>
          <div className="grid grid-cols-4 justify-items-center gap-3">
            <Link
              href="/planner"
              className="flex size-[65px] flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface text-ink transition-colors hover:bg-tint/40"
            >
              <MaterialIcon
                name="event_note"
                size={20}
                className="text-primary"
              />
              <span className="text-[12px] leading-4 font-semibold">
                Planner
              </span>
            </Link>
            <Link
              href="/focus"
              className="flex size-[65px] flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface text-ink transition-colors hover:bg-tint/40"
            >
              <MaterialIcon name="timer" size={20} className="text-primary" />
              <span className="text-[12px] leading-4 font-medium">Fokus</span>
            </Link>
            <Link
              href="/insights"
              className="flex size-[65px] flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface text-ink transition-colors hover:bg-tint/40"
            >
              <MaterialIcon
                name="insights"
                size={20}
                className="text-primary"
              />
              <span className="text-[12px] leading-4 font-medium">
                Insight
              </span>
            </Link>
            <Link
              href="/checkin"
              className="flex size-[65px] flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface text-ink transition-colors hover:bg-tint/40"
            >
              <MaterialIcon
                name="self_improvement"
                size={20}
                className="text-primary"
              />
              <span className="text-[12px] leading-4 font-medium">
                Check-in
              </span>
            </Link>
          </div>
        </div>

        {/* 3. Daily Check-in Card (Desktop col-start-2, Mobile order-3) */}
        <Card
          tone={isCheckinPromptState ? "tint" : "surface"}
          className="order-3 flex flex-col justify-between gap-3 p-4 lg:order-2 lg:col-start-2 lg:row-start-1 lg:gap-4 lg:p-6"
          data-testid="dashboard-checkin-widget"
        >
          {checkinState.status === "error" && checkinState.error ? (
            <WidgetInlineError
              message={checkinState.error}
              onRetry={() => void retryCheckin()}
              retrying={retryingKey === "checkin"}
            />
          ) : null}

          {checkinState.status === "loading" && !checkinState.data ? (
            <div className="flex animate-pulse flex-col gap-3">
              <div className="h-6 w-32 rounded-badge bg-background" />
              <div className="h-6 w-52 rounded-control bg-background" />
              <div className="h-11 w-44 rounded-control bg-background" />
            </div>
          ) : checkin ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] leading-6 font-semibold text-ink lg:text-[18px] lg:leading-[26px]">
                  Daily Check-in Hari Ini
                </h2>
                <Pill variant="tint">Sudah diisi</Pill>
              </div>
              <p className="text-[12px] leading-4 text-muted">
                Diperbarui{" "}
                {formatCheckinUpdatedAtLabel(
                  checkin.updated_at,
                  initialData.timezone,
                )}
              </p>
              <div className="flex flex-wrap gap-1.5">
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
              <div>
                <Link
                  href="/checkin"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "default" }),
                    "min-h-[44px]",
                  )}
                >
                  Lihat Check-in
                </Link>
              </div>
            </div>
          ) : checkinState.data ? (
            checkinSkipped ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] leading-6 font-semibold text-ink lg:text-[18px] lg:leading-[26px]">
                    Daily Check-in Dilewati
                  </h2>
                  <Pill variant="default">Dilewati</Pill>
                </div>
                <p className="text-[14px] leading-[22px] text-muted">
                  Tugas, planner, dan timer fokus tetap bisa digunakan normal.
                </p>
                <div className="flex flex-wrap items-center gap-2">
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
              <>
                {/* Mobile Check-in Prompt (frame 7:587) */}
                <div className="flex flex-col gap-2 lg:hidden">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] leading-6 font-semibold text-ink">
                      Daily Check-in (Opsional)
                    </h2>
                    <Pill variant="surface">Sukarela</Pill>
                  </div>
                  <p className="text-[14px] leading-[22px] text-ink">
                    Catat mood dan energimu hari ini, atau lewati.
                  </p>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={handleSkipCheckin}
                      className="min-h-[44px] bg-surface"
                    >
                      Lewati
                    </Button>
                    <Link
                      href="/checkin"
                      className={cn(
                        buttonVariants({ variant: "primary", size: "default" }),
                        "min-h-[44px] px-6",
                      )}
                    >
                      Isi Check-in
                    </Link>
                  </div>
                </div>

                {/* Desktop Check-in Prompt (frame 2:2) */}
                <div className="hidden flex-col justify-between gap-4 lg:flex">
                  <div className="flex flex-col items-start gap-1">
                    <Pill variant="surface">Sukarela · Hari Ini</Pill>
                    <h2 className="mt-1 text-[18px] leading-[26px] font-semibold text-ink">
                      Belum mengisi Daily Check-in?
                    </h2>
                    <p className="text-[14px] leading-[22px] text-ink">
                      Ceritakan energi dan fokusmu hari ini agar planner lebih akurat—atau lewati saja.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href="/checkin"
                      className={cn(
                        buttonVariants({ variant: "primary", size: "default" }),
                        "min-h-[44px]",
                      )}
                    >
                      Isi Check-in
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={handleSkipCheckin}
                      className="min-h-[44px] border-[1.5px] border-primary/75 bg-surface text-ink hover:bg-background"
                    >
                      Lewati Hari Ini
                    </Button>
                  </div>
                </div>
              </>
            )
          ) : null}
        </Card>
      </section>

      {/* Row 2:
          Desktop: Left = Tugas Hari Ini (row-span-2) | Right = Jadwal Aktif (Accepted) + Aktivitas Fokus
          Mobile:  4. Tugas Hari Ini -> Quick actions (+ Tugas, Mulai Fokus) -> 5. Jadwal Aktif (terbatas) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.39fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        {/* 5 (Mobile) / Right Top (Desktop): Jadwal Aktif */}
        <Card
          className="order-3 flex flex-col gap-2 p-4 lg:order-none lg:col-start-2 lg:row-start-1 lg:gap-4 lg:p-6"
          data-testid="dashboard-schedule-widget"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] leading-6 font-semibold text-ink lg:text-[18px] lg:leading-[26px]">
              <span className="lg:hidden">Jadwal Aktif</span>
              <span className="hidden lg:inline">Jadwal Aktif (Accepted)</span>
            </h2>
            {scheduleData?.acceptedPlan ? (
              <Badge variant="inProgress">
                <span className="lg:hidden">
                  Accepted v{scheduleData.acceptedPlan.version}
                </span>
                <span className="hidden lg:inline">
                  Versi {scheduleData.acceptedPlan.version} Aktif
                </span>
              </Badge>
            ) : null}
          </div>

          {scheduleState.status === "error" && scheduleState.error ? (
            <WidgetInlineError
              message={scheduleState.error}
              onRetry={() => void retrySchedule()}
              retrying={retryingKey === "schedule"}
            />
          ) : null}

          {scheduleState.status === "loading" && !scheduleState.data ? (
            <div className="flex animate-pulse flex-col gap-2">
              <div className="h-11 w-full rounded-control bg-tint" />
              <div className="h-11 w-full rounded-control bg-tint" />
            </div>
          ) : scheduleData ? (
            <div className="flex flex-col gap-2">
              {scheduleData.acceptedPlan ? (
                scheduleData.acceptedPlan.items.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {scheduleData.acceptedPlan.items.map((item) => {
                      const timeRange = formatShortTimeRange(
                        item.starts_at,
                        item.ends_at,
                        initialData.timezone,
                      );
                      const isBreak = item.item_type === "break";

                      if (isBreak) {
                        return (
                          <li
                            key={item.id}
                            data-testid="dashboard-schedule-break-row"
                            className="flex items-center justify-between gap-3 rounded-badge border border-border bg-sand/50 px-3 py-1"
                          >
                            <span className="min-w-0 truncate text-[13px] leading-[18px] text-ink">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-[12px] leading-4 font-medium text-danger">
                              {timeRange}
                            </span>
                          </li>
                        );
                      }

                      return (
                        <li key={item.id}>
                          <Link
                            href={`/focus?planItemId=${item.id}`}
                            className="flex min-h-[44px] items-center justify-between gap-3 rounded-control border border-border bg-background px-3 py-2 transition-colors hover:border-primary/50"
                          >
                            <span className="min-w-0 truncate text-[14px] leading-[22px] text-ink">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-[12px] leading-4 font-medium text-muted">
                              {timeRange}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-background px-3 py-2">
                    <span className="text-[14px] leading-[22px] text-muted">
                      Rencana diterima tanpa blok fokus.
                    </span>
                    <Link
                      href="/planner"
                      className="inline-flex min-h-[44px] shrink-0 items-center text-[14px] font-medium text-primary hover:underline"
                    >
                      Buka Planner
                    </Link>
                  </div>
                )
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-background p-3">
                  <span className="text-[14px] leading-[22px] text-muted">
                    Belum ada jadwal aktif hari ini.
                  </span>
                  <Link
                    href="/planner"
                    className={cn(
                      buttonVariants({ variant: "primary", size: "default" }),
                      "min-h-[44px] shrink-0",
                    )}
                  >
                    Generate Plan
                  </Link>
                </div>
              )}

              {/* Overflow summary link when accepted plan has > 5 items */}
              {scheduleData.acceptedPlan &&
              scheduleData.acceptedPlan.hiddenItemsCount > 0 ? (
                <Link
                  href="/planner"
                  data-testid="dashboard-schedule-more-link"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-control border border-border bg-surface px-3 py-2 text-[13px] leading-5 font-medium text-ink transition-colors hover:border-primary/50"
                >
                  <span className="truncate">
                    + {scheduleData.acceptedPlan.hiddenItemsCount} item lagi ·{" "}
                    <span className="text-primary">Lihat Jadwal Lengkap</span>
                  </span>
                </Link>
              ) : null}

              {/* Draft Notice: strictly ONE separate row inside the same card (bg-sand/40) */}
              {scheduleData.pendingDraft ? (
                <Link
                  href="/planner"
                  data-testid="dashboard-draft-notice"
                  className="flex min-h-[44px] items-center justify-between gap-3 rounded-control border border-border bg-sand/40 px-3 py-2 transition-colors hover:border-primary/50"
                >
                  <span className="min-w-0 truncate text-[14px] leading-[22px] text-ink">
                    <span className="lg:hidden">
                      Draft v{scheduleData.pendingDraft.version} tersedia untuk
                      ditinjau
                    </span>
                    <span className="hidden lg:inline">
                      Ada{" "}
                      <strong className="font-semibold">
                        Draft v{scheduleData.pendingDraft.version}
                      </strong>{" "}
                      {scheduleData.pendingDraft.isForToday
                        ? "yang belum disetujui."
                        : `(${formatShortPlanDateLabel(scheduleData.pendingDraft.plan_date, initialData.timezone)}) yang belum disetujui.`}
                    </span>
                  </span>
                  <span className="shrink-0 text-[14px] leading-5 font-medium text-primary">
                    <span className="lg:hidden">Buka</span>
                    <span className="hidden lg:inline">Tinjau Draft</span>
                  </span>
                </Link>
              ) : null}
            </div>
          ) : null}
        </Card>

        {/* 4 (Mobile) / Left (Desktop): Tugas Hari Ini */}
        <Card
          className="order-1 flex flex-col gap-2 p-4 lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:gap-4 lg:p-6"
          data-testid="dashboard-tasks-widget"
        >
          {/* Card Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[16px] leading-6 font-semibold text-ink lg:text-[18px] lg:leading-[26px]">
                Tugas Hari Ini
              </h2>
              <p className="hidden text-[14px] leading-[22px] text-muted lg:block">
                Fokus pada prioritas terdekat tanpa terburu-buru.
              </p>
            </div>

            {/* Mobile: "Lihat Semua" link */}
            <Link
              href="/tasks"
              className="inline-flex min-h-[44px] shrink-0 items-center px-1 text-[14px] leading-5 font-medium text-primary hover:underline lg:hidden"
            >
              Lihat Semua
            </Link>

            {/* Desktop: "+ Tambah Tugas" button + optional "Lihat Semua" if > 3 */}
            <div className="hidden shrink-0 items-center gap-3 lg:flex">
              {activeTaskCount > DASHBOARD_ACTIVE_TASKS_LIMIT ? (
                <Link
                  href="/tasks"
                  className="text-[14px] leading-5 font-medium text-primary hover:underline"
                >
                  Lihat Semua
                </Link>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                size="default"
                onClick={() => setTaskDialogOpen(true)}
                className="min-h-[44px]"
              >
                <MaterialIcon name="add" size={18} />
                <span>Tambah Tugas</span>
              </Button>
            </div>
          </div>

          <div className="hidden h-px w-full bg-border lg:block" />

          {tasksState.status === "error" && tasksState.error ? (
            <WidgetInlineError
              message={tasksState.error}
              onRetry={() => void retryTasks()}
              retrying={retryingKey === "tasks"}
            />
          ) : null}

          {tasksState.status === "loading" && !tasksState.data ? (
            <div className="flex animate-pulse flex-col gap-2">
              <div className="h-16 w-full rounded-control bg-tint" />
              <div className="h-16 w-full rounded-control bg-tint" />
              <div className="h-16 w-full rounded-control bg-tint" />
            </div>
          ) : tasksData ? (
            visibleTasks.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-control border border-border bg-background p-4">
                <p className="text-[14px] leading-[22px] text-muted">
                  Belum ada tugas aktif hari ini.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="default"
                  onClick={() => setTaskDialogOpen(true)}
                  className="hidden min-h-[44px] lg:inline-flex"
                >
                  <MaterialIcon name="add" size={18} />
                  <span>Tambah Tugas</span>
                </Button>
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {visibleTasks.map((task) => {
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

                  return (
                    <li key={task.id}>
                      <Link
                        href={`/tasks?taskId=${task.id}`}
                        className="flex min-h-[44px] items-center justify-between gap-3 rounded-control border border-border bg-background p-2.5 transition-colors hover:border-primary/50 lg:p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] leading-5 font-medium text-ink lg:text-[16px] lg:leading-6 lg:font-semibold">
                            {task.title}
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 truncate text-[12px] leading-4 font-medium",
                              overdue ? "text-danger" : "text-muted",
                            )}
                          >
                            {TASK_CATEGORY_LABELS[task.category]} ·{" "}
                            {task.estimated_minutes} menit ·{" "}
                            {overdue
                              ? "Lewat Tenggat"
                              : `Tenggat ${deadlineLabel}`}
                          </p>
                        </div>
                        <Badge
                          variant={
                            overdue
                              ? "overdue"
                              : task.status === "in_progress"
                                ? "inProgress"
                                : "todo"
                          }
                          className="shrink-0"
                        >
                          {overdue
                            ? TASK_OVERDUE_LABEL
                            : TASK_STATUS_LABELS[task.status]}
                        </Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )
          ) : null}
        </Card>

        {/* Mobile quick actions attached directly under Tugas Hari Ini ("+ Tugas" + "Mulai Fokus") */}
        <div className="order-2 flex items-center justify-end gap-2 lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => setTaskDialogOpen(true)}
            className="min-h-[44px] bg-surface"
          >
            + Tugas
          </Button>
          <Link
            href="/focus"
            className={cn(
              buttonVariants({ variant: "primary", size: "default" }),
              "min-h-[44px] px-6",
            )}
          >
            <MaterialIcon name="play_arrow" size={18} />
            <span>Mulai Fokus</span>
          </Link>
        </div>

        {/* Desktop Right Bottom: Aktivitas Fokus Card (frame 2:2) */}
        <Card
          className="hidden flex-col gap-4 p-6 lg:col-start-2 lg:row-start-2 lg:flex"
          data-testid="dashboard-focus-widget"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              Aktivitas Fokus
            </h2>
            <MaterialIcon name="timer" size={22} className="text-muted" />
          </div>

          {focusState.status === "error" && focusState.error ? (
            <WidgetInlineError
              message={focusState.error}
              onRetry={() => void retryFocus()}
              retrying={retryingKey === "focus"}
            />
          ) : null}

          {focusState.status === "loading" && !focusState.data ? (
            <div className="grid animate-pulse grid-cols-2 gap-4">
              <div className="h-[90px] rounded-control bg-tint" />
              <div className="h-[90px] rounded-control bg-tint" />
            </div>
          ) : focusData ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-control border border-border bg-background p-4">
                  <p className="text-[28px] leading-[36px] font-semibold text-ink">
                    {formatFocusStatValue(focusData.totalFocusSeconds)}
                  </p>
                  <p className="text-[14px] leading-[22px] text-muted">
                    Fokus hari ini
                  </p>
                </div>
                <div className="rounded-control border border-border bg-background p-4">
                  <p className="text-[28px] leading-[36px] font-semibold text-ink">
                    {focusData.completedFocusCount} sesi
                  </p>
                  <p className="text-[14px] leading-[22px] text-muted">
                    {focusData.completedBreakCount > 0 ||
                    focusData.totalBreakSeconds > 0
                      ? "Dengan jeda"
                      : "Sesi selesai"}
                  </p>
                </div>
              </div>

              <Link
                href="/focus"
                className={cn(
                  buttonVariants({ variant: "primary", size: "default" }),
                  "min-h-[44px] w-full",
                )}
              >
                <MaterialIcon name="play_arrow" size={18} />
                <span>Mulai Sesi Fokus</span>
              </Link>
            </>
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
