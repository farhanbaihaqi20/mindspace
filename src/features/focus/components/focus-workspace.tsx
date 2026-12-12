"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { Select } from "@/components/ui/select";
import { NumberField } from "@/components/ui/number-field";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Pill } from "@/components/ui/pill";
import { SessionHistoryCard } from "@/features/focus/components/session-history-card";
import { StopSessionDialog } from "@/features/focus/components/stop-session-dialog";
import {
  finishFocusSessionAction,
  getFocusDataAction,
  pauseFocusSessionAction,
  resumeFocusSessionAction,
  startFocusSessionAction,
  type FocusMutationPayload,
} from "@/lib/focus/actions";
import {
  BREAK_DEFAULT_MINUTES,
  BREAK_MAX_MINUTES,
  BREAK_MIN_MINUTES,
  BREAK_PRESET_MINUTES,
  computeSessionElapsedSeconds,
  computeSessionRemainingSeconds,
  FOCUS_MAX_MINUTES,
  FOCUS_MIN_MINUTES,
  FOCUS_PHASE_LABELS,
  FOCUS_PRESET_MINUTES,
  formatCountdownClock,
  formatDurationSecondsCompact,
  formatMinutesRoundedSummary,
  formatSessionTimeRange,
  formatSessionTimestamp,
} from "@/lib/focus/constants";
import type {
  FocusPageData,
  FocusPlanItemContext,
  FocusSessionWithTask,
} from "@/lib/focus/queries";
import {
  focusSetupFormSchema,
  type FocusSetupFormValues,
} from "@/lib/focus/schemas";
import { transitionTaskStatusAction } from "@/lib/tasks/actions";
import { cn } from "@/lib/utils";
import type { FocusPhase, TaskStatus } from "@/types/database";

type FocusWorkspaceProps = {
  initialData: FocusPageData;
  initialLoadError?: string | null;
};

function resolveMoriAsset({
  activeSession,
  completedSession,
  selectedPhase,
}: {
  activeSession: FocusSessionWithTask | null;
  completedSession: FocusSessionWithTask | null;
  selectedPhase: FocusPhase;
}): { src: string; alt: string } {
  if (activeSession) {
    if (activeSession.status === "paused") {
      return {
        src: "/assets/mori/mori-calm.png",
        alt: "MORI menunggu dengan tenang saat sesi dijeda",
      };
    }
    if (activeSession.phase === "break") {
      return {
        src: "/assets/mori/mori-sleep.png",
        alt: "MORI beristirahat selama fase pemulihan",
      };
    }
    return {
      src: "/assets/mori/mori-focus.png",
      alt: "MORI menemani sesi fokus berjalan",
    };
  }

  if (completedSession) {
    if (completedSession.phase === "break") {
      return {
        src: "/assets/mori/mori-relax.png",
        alt: "MORI santai setelah fase pemulihan selesai",
      };
    }
    return {
      src: "/assets/mori/mori-celebrate.png",
      alt: "MORI merayakan sesi fokus yang selesai",
    };
  }

  if (selectedPhase === "break") {
    return {
      src: "/assets/mori/mori-sleep.png",
      alt: "MORI siap menemani fase pemulihan",
    };
  }

  return {
    src: "/assets/mori/mori-focus.png",
    alt: "MORI siap menemani sesi fokus",
  };
}

export function FocusWorkspace({
  initialData,
  initialLoadError = null,
}: FocusWorkspaceProps) {
  const router = useRouter();
  const [data, setData] = React.useState<FocusPageData>(initialData);
  const [serverOffsetMs, setServerOffsetMs] = React.useState<number>(() => {
    const parsed = Date.parse(initialData.serverNowIso);
    return Number.isNaN(parsed) ? 0 : parsed - Date.now();
  });
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());

  const [selectedPhase, setSelectedPhase] = React.useState<FocusPhase>(
    initialData.activeSession?.phase ??
      initialData.initialPhaseSuggestion ??
      "focus",
  );
  const [planItemContext, setPlanItemContext] =
    React.useState<FocusPlanItemContext | null>(
      initialData.initialPlanItemContext,
    );

  // Shown when page opens/reloads with an already running or paused session
  const [recoveryPromptSessionId, setRecoveryPromptSessionId] = React.useState<
    string | null
  >(initialData.activeSession?.id ?? null);
  const [stopDialogTarget, setStopDialogTarget] = React.useState<{
    session: FocusSessionWithTask;
    source: "controls" | "recovery";
  } | null>(null);

  // Completed session summary state (post-finish break offer & task completion action)
  const [completedSession, setCompletedSession] =
    React.useState<FocusSessionWithTask | null>(null);
  const [completedTaskStatus, setCompletedTaskStatus] =
    React.useState<TaskStatus | null>(null);

  const [isMutating, setIsMutating] = React.useState(false);
  const [isCompletingTask, setIsCompletingTask] = React.useState(false);
  const [isRefreshingHistory, setIsRefreshingHistory] = React.useState(false);
  const [isMobileSettingsOpen, setIsMobileSettingsOpen] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [historyError, setHistoryError] = React.useState<string | null>(
    initialLoadError,
  );
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const finishingSessionIdRef = React.useRef<string | null>(null);

  const initialFocusMinutes =
    initialData.initialPhaseSuggestion === "focus" &&
    initialData.initialDurationSuggestion
      ? initialData.initialDurationSuggestion
      : initialData.defaultFocusMinutes;

  const initialBreakMinutes =
    initialData.initialPhaseSuggestion === "break" &&
    initialData.initialDurationSuggestion
      ? initialData.initialDurationSuggestion
      : BREAK_DEFAULT_MINUTES;

  const setupForm = useForm<FocusSetupFormValues>({
    resolver: zodResolver(focusSetupFormSchema),
    mode: "onChange",
    defaultValues: {
      taskId: initialData.initialSelectedTaskId ?? "",
      focusMinutes: initialFocusMinutes,
      breakMinutes: initialBreakMinutes,
    },
  });

  const watchedTaskId = useWatch({
    control: setupForm.control,
    name: "taskId",
  });
  const watchedFocusMinutes = useWatch({
    control: setupForm.control,
    name: "focusMinutes",
  });
  const watchedBreakMinutes = useWatch({
    control: setupForm.control,
    name: "breakMinutes",
  });

  const safeFocusMinutes =
    typeof watchedFocusMinutes === "number" &&
    Number.isFinite(watchedFocusMinutes) &&
    watchedFocusMinutes >= FOCUS_MIN_MINUTES &&
    watchedFocusMinutes <= FOCUS_MAX_MINUTES
      ? watchedFocusMinutes
      : initialData.defaultFocusMinutes;

  const safeBreakMinutes =
    typeof watchedBreakMinutes === "number" &&
    Number.isFinite(watchedBreakMinutes) &&
    watchedBreakMinutes >= BREAK_MIN_MINUTES &&
    watchedBreakMinutes <= BREAK_MAX_MINUTES
      ? watchedBreakMinutes
      : BREAK_DEFAULT_MINUTES;

  React.useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const applyPageData = React.useCallback((nextData: FocusPageData) => {
    const parsedServerMs = Date.parse(nextData.serverNowIso);
    if (!Number.isNaN(parsedServerMs)) {
      setServerOffsetMs(parsedServerMs - Date.now());
    }
    setNowMs(Date.now());
    setData(nextData);
  }, []);

  const applyMutationPayload = React.useCallback(
    (payload: FocusMutationPayload) => {
      applyPageData(payload.pageData);
    },
    [applyPageData],
  );

  const activeSession = data.activeSession;
  const activeSessionId = activeSession?.id ?? null;
  const activeSessionStatus = activeSession?.status ?? null;
  const isSessionActive = Boolean(activeSession);

  // Sync clock ticks while running (only visual; elapsed always derived from persisted timestamp)
  React.useEffect(() => {
    if (activeSessionStatus !== "running") return;

    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);

    return () => window.clearInterval(intervalId);
  }, [activeSessionStatus]);

  // Re-sync with server when returning to an inactive tab or window
  const syncFromServer = React.useCallback(
    async (showLoader = false) => {
      if (showLoader) {
        setIsRefreshingHistory(true);
      }
      setHistoryError(null);

      try {
        const result = await getFocusDataAction();
        if (!result.ok) {
          setHistoryError(result.message);
          return;
        }
        applyPageData(result.data);
      } catch {
        setHistoryError("Gagal memuat ulang data sesi. Silakan coba lagi.");
      } finally {
        if (showLoader) {
          setIsRefreshingHistory(false);
        }
      }
    },
    [applyPageData],
  );

  React.useEffect(() => {
    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
        if (activeSessionId) {
          void syncFromServer(false);
        }
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [activeSessionId, syncFromServer]);

  const effectiveNowMs = nowMs + serverOffsetMs;
  const activeElapsedSeconds = activeSession
    ? computeSessionElapsedSeconds(activeSession, effectiveNowMs)
    : 0;
  const activeRemainingSeconds = activeSession
    ? computeSessionRemainingSeconds(activeSession, effectiveNowMs)
    : 0;

  // Schedule idempotent completion when a running session reaches 00:00
  React.useEffect(() => {
    if (!activeSession || activeSession.status !== "running") return;
    if (!activeSession.started_at) return;

    const startedMs = Date.parse(activeSession.started_at);
    if (Number.isNaN(startedMs)) return;

    const targetEndMs =
      startedMs +
      (activeSession.planned_seconds + activeSession.paused_seconds) * 1000;
    const delayMs = Math.max(0, targetEndMs - (Date.now() + serverOffsetMs));
    const targetSessionId = activeSession.id;

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      if (cancelled || finishingSessionIdRef.current === targetSessionId) {
        return;
      }
      finishingSessionIdRef.current = targetSessionId;
      setActionError(null);
      setIsMutating(true);

      void finishFocusSessionAction({ session_id: targetSessionId })
        .then((result) => {
          if (cancelled) return;
          if (!result.ok) {
            finishingSessionIdRef.current = null;
            setActionError(result.message);
            return;
          }
          applyMutationPayload(result.data);
          setRecoveryPromptSessionId(null);
          setCompletedSession(result.data.session);
          setCompletedTaskStatus(result.data.session.task_status);
          setSelectedPhase(result.data.session.phase);
          setToastMessage(
            result.message ??
              (result.data.session.phase === "break"
                ? "Fase pemulihan selesai."
                : "Sesi fokus selesai."),
          );
          router.refresh();
        })
        .catch(() => {
          if (cancelled) return;
          finishingSessionIdRef.current = null;
          setActionError("Gagal menyelesaikan sesi. Silakan coba lagi.");
        })
        .finally(() => {
          if (!cancelled) {
            setIsMutating(false);
          }
        });
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [activeSession, applyMutationPayload, router, serverOffsetMs]);

  async function handleStartSetupSubmit(values: FocusSetupFormValues) {
    if (isMutating) return;
    setActionError(null);
    setIsMutating(true);

    const durationMinutes =
      selectedPhase === "break" ? values.breakMinutes : values.focusMinutes;
    const chosenTaskId =
      selectedPhase === "focus" && values.taskId.trim()
        ? values.taskId.trim()
        : null;
    const chosenPlanItemId =
      planItemContext &&
      ((planItemContext.task_id ?? "") === (chosenTaskId ?? "") ||
        (selectedPhase === "break" && planItemContext.item_type === "break"))
        ? planItemContext.id
        : null;

    try {
      const result = await startFocusSessionAction({
        phase: selectedPhase,
        duration_minutes: durationMinutes,
        task_id: chosenTaskId,
        plan_item_id: chosenPlanItemId,
      });

      if (!result.ok) {
        if (result.code === "CONFLICT" && result.activeSession) {
          setRecoveryPromptSessionId(result.activeSession.id);
          await syncFromServer(false);
        }
        setActionError(result.message);
        return;
      }

      setCompletedSession(null);
      setCompletedTaskStatus(null);
      setRecoveryPromptSessionId(null);
      applyMutationPayload(result.data);
      setToastMessage(result.message ?? "Sesi dimulai.");
      router.refresh();
    } catch {
      setActionError("Gagal memulai sesi. Silakan coba lagi.");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleStartBreakFromCompleted(
    sourceFocusSession: FocusSessionWithTask,
  ) {
    if (isMutating) return;
    const breakValid = await setupForm.trigger("breakMinutes");
    if (!breakValid) {
      setActionError("Periksa kembali durasi pemulihan sebelum memulai.");
      return;
    }

    const breakMinutes = setupForm.getValues("breakMinutes");
    setActionError(null);
    setIsMutating(true);

    try {
      const result = await startFocusSessionAction({
        phase: "break",
        duration_minutes: breakMinutes,
        task_id: sourceFocusSession.task_id,
        plan_item_id: sourceFocusSession.plan_item_id,
      });

      if (!result.ok) {
        if (result.code === "CONFLICT" && result.activeSession) {
          setRecoveryPromptSessionId(result.activeSession.id);
          await syncFromServer(false);
        }
        setActionError(result.message);
        return;
      }

      setCompletedSession(null);
      setCompletedTaskStatus(null);
      setRecoveryPromptSessionId(null);
      setSelectedPhase("break");
      applyMutationPayload(result.data);
      setToastMessage(result.message ?? "Fase pemulihan dimulai.");
      router.refresh();
    } catch {
      setActionError("Gagal memulai fase pemulihan. Silakan coba lagi.");
    } finally {
      setIsMutating(false);
    }
  }

  async function handlePause() {
    if (!activeSession || isMutating) return;
    setActionError(null);
    setIsMutating(true);

    try {
      const result = await pauseFocusSessionAction({
        session_id: activeSession.id,
      });
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      applyMutationPayload(result.data);
      setToastMessage(result.message ?? "Sesi dijeda.");
    } catch {
      setActionError("Gagal menjeda sesi. Silakan coba lagi.");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleResume() {
    if (!activeSession || isMutating) return;
    setActionError(null);
    setIsMutating(true);

    try {
      const result = await resumeFocusSessionAction({
        session_id: activeSession.id,
      });
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setRecoveryPromptSessionId(null);
      applyMutationPayload(result.data);
      setToastMessage(result.message ?? "Sesi dilanjutkan.");
    } catch {
      setActionError("Gagal melanjutkan sesi. Silakan coba lagi.");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleCompleteLinkedTask() {
    if (!completedSession?.task_id || isCompletingTask) return;
    setActionError(null);
    setIsCompletingTask(true);

    try {
      const result = await transitionTaskStatusAction({
        task_id: completedSession.task_id,
        action: "complete",
      });

      if (!result.ok) {
        setActionError(result.message);
        return;
      }

      setCompletedTaskStatus("completed");
      await syncFromServer(false);
      setToastMessage(result.message ?? "Tugas ditandai selesai.");
      router.refresh();
    } catch {
      setActionError("Gagal menandai tugas selesai. Silakan coba lagi.");
    } finally {
      setIsCompletingTask(false);
    }
  }

  const displayPhase: FocusPhase =
    activeSession?.phase ?? completedSession?.phase ?? selectedPhase;

  const displaySeconds = activeSession
    ? activeRemainingSeconds
    : completedSession
      ? 0
      : (selectedPhase === "break" ? safeBreakMinutes : safeFocusMinutes) * 60;

  const statusPillText = (() => {
    if (activeSession) {
      const phaseUpper =
        activeSession.phase === "break" ? "FASE PEMULIHAN" : "FASE FOKUS";
      const statusUpper =
        activeSession.status === "paused" ? "DIJEDA" : "BERJALAN";
      return `${phaseUpper} · ${statusUpper}`;
    }
    if (completedSession) {
      const phaseUpper =
        completedSession.phase === "break" ? "FASE PEMULIHAN" : "FASE FOKUS";
      return `${phaseUpper} · SELESAI`;
    }
    return selectedPhase === "break"
      ? "FASE PEMULIHAN · SIAP"
      : "FASE FOKUS · SIAP";
  })();

  const selectedTaskOption = data.activeTasks.find(
    (t) => t.id === watchedTaskId,
  );

  const contextSubtitle = (() => {
    if (activeSession) {
      if (activeSession.task_id) {
        const prefix =
          activeSession.phase === "break" ? "Pemulihan · Tugas:" : "Tugas:";
        return `${prefix} ${activeSession.task_title ?? "Tugas terkait"}`;
      }
      return activeSession.phase === "break"
        ? "Fase Pemulihan Umum"
        : "Sesi Fokus Umum (tanpa tugas)";
    }

    if (completedSession) {
      if (completedSession.task_id) {
        return `Tugas: ${completedSession.task_title ?? "Tugas terkait"}`;
      }
      return completedSession.phase === "break"
        ? "Fase Pemulihan Umum selesai"
        : "Sesi Fokus Umum selesai";
    }

    if (selectedPhase === "break") {
      return selectedTaskOption
        ? `Pemulihan · Tugas: ${selectedTaskOption.title}`
        : "Fase Pemulihan Umum";
    }

    return selectedTaskOption
      ? `Tugas: ${selectedTaskOption.title}`
      : "Sesi Fokus Umum (tanpa tugas)";
  })();

  const moriAsset = resolveMoriAsset({
    activeSession,
    completedSession,
    selectedPhase,
  });

  const showRecoveryBanner =
    Boolean(activeSession) &&
    recoveryPromptSessionId === activeSession?.id &&
    activeRemainingSeconds > 0;

  const canCompleteTaskFromSummary = Boolean(
    completedSession &&
      completedSession.phase === "focus" &&
      completedSession.task_id &&
      (completedTaskStatus === "todo" || completedTaskStatus === "in_progress"),
  );

  const focusFieldError = setupForm.formState.errors.focusMinutes?.message;
  const breakFieldError = setupForm.formState.errors.breakMinutes?.message;

  const activeSettingsSummary = React.useMemo(() => {
    if (!activeSession) return null;
    const modeLabel = activeSession.task_title
      ? activeSession.task_title
      : activeSession.phase === "break"
        ? "Pemulihan Umum"
        : "Sesi Fokus Umum";
    const activeDurationMin = Math.max(
      1,
      Math.round(activeSession.planned_seconds / 60),
    );
    const focusMin =
      activeSession.phase === "focus" ? activeDurationMin : safeFocusMinutes;
    const breakMin =
      activeSession.phase === "break" ? activeDurationMin : safeBreakMinutes;
    return `${modeLabel} · Fokus ${focusMin} mnt · Pemulihan ${breakMin} mnt`;
  }, [activeSession, safeBreakMinutes, safeFocusMinutes]);

  function renderActionButtons(variantLayout: "desktop" | "mobile") {
    const isMobile = variantLayout === "mobile";

    if (activeSession) {
      if (activeSession.status === "running") {
        return isMobile ? (
          <div className="grid w-full grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isMutating}
              onClick={() =>
                setStopDialogTarget({
                  session: activeSession,
                  source: "controls",
                })
              }
              className="h-[48px] w-full"
            >
              Hentikan
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={isMutating}
              onClick={() => void handlePause()}
              className="h-[48px] w-full"
          loading={isMutating}
          loadingLabel="Memproses..."
            >
              {isMutating ? "Memproses..." : "Jeda"}
            </Button>
          </div>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              size="mobilePrimary"
              disabled={isMutating}
              onClick={() =>
                setStopDialogTarget({
                  session: activeSession,
                  source: "controls",
                })
              }
              className="min-w-[136px]"
            >
              Hentikan Sesi
            </Button>
            <Button
              type="button"
              variant="primary"
              size="mobilePrimary"
              disabled={isMutating}
              onClick={() => void handlePause()}
              className="min-w-[136px]"
          loading={isMutating}
          loadingLabel="Memproses..."
            >
              {isMutating ? "Memproses..." : "Jeda"}
            </Button>
          </>
        );
      }

      return isMobile ? (
        <div className="grid w-full grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isMutating}
            onClick={() =>
              setStopDialogTarget({
                session: activeSession,
                source: "controls",
              })
            }
            className="h-[48px] w-full"
          >
            Hentikan
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={isMutating}
            onClick={() => void handleResume()}
            className="h-[48px] w-full"
          loading={isMutating}
          loadingLabel="Memproses..."
          >
            {isMutating ? "Memproses..." : "Lanjutkan"}
          </Button>
        </div>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            size="mobilePrimary"
            disabled={isMutating}
            onClick={() =>
              setStopDialogTarget({
                session: activeSession,
                source: "controls",
              })
            }
            className="min-w-[136px]"
          >
            Hentikan Sesi
          </Button>
          <Button
            type="button"
            variant="primary"
            size="mobilePrimary"
            disabled={isMutating}
            onClick={() => void handleResume()}
            className="min-w-[136px]"
          loading={isMutating}
          loadingLabel="Memproses..."
          >
            {isMutating ? "Memproses..." : "Lanjutkan"}
          </Button>
        </>
      );
    }

    if (completedSession) {
      if (completedSession.phase === "focus") {
        return (
          <div className="flex w-full flex-col items-center gap-3">
            <div
              className={cn(
                "flex flex-wrap items-center justify-center gap-2",
                isMobile && "w-full flex-col",
              )}
            >
              <Button
                type="button"
                variant="primary"
                size="mobilePrimary"
                disabled={isMutating}
                onClick={() =>
                  void handleStartBreakFromCompleted(completedSession)
                }
                className={isMobile ? "h-[48px] w-full" : undefined}
          loading={isMutating}
          loadingLabel="Memulai..."
              >
                <MaterialIcon name="self_improvement" size={18} />
                <span>
                  {isMutating
                    ? "Memulai..."
                    : `Mulai Pemulihan (${safeBreakMinutes} mnt)`}
                </span>
              </Button>

              {canCompleteTaskFromSummary ? (
                <Button
                  type="button"
                  variant="outline"
                  size="mobilePrimary"
                  disabled={isCompletingTask || isMutating}
                  onClick={() => void handleCompleteLinkedTask()}
                  className={isMobile ? "h-[48px] w-full" : undefined}
          loading={isCompletingTask}
          loadingLabel="Menyimpan..."
                >
                  <MaterialIcon name="check_circle" size={18} />
                  <span>
                    {isCompletingTask ? "Menyimpan..." : "Tandai selesai"}
                  </span>
                </Button>
              ) : completedSession.task_id &&
                completedTaskStatus === "completed" ? (
                <Badge variant="completed">Tugas Selesai</Badge>
              ) : null}

              <Button
                type="button"
                variant="secondary"
                size="mobilePrimary"
                disabled={isMutating}
                onClick={() => {
                  setCompletedSession(null);
                  setCompletedTaskStatus(null);
                  setSelectedPhase("focus");
                }}
                className={isMobile ? "h-[48px] w-full" : undefined}
              >
                Sesi Baru
              </Button>
            </div>
          </div>
        );
      }

      return (
        <Button
          type="button"
          variant="primary"
          size="mobilePrimary"
          disabled={isMutating}
          onClick={() => {
            setCompletedSession(null);
            setCompletedTaskStatus(null);
            setSelectedPhase("focus");
          }}
          className={isMobile ? "h-[48px] w-full" : undefined}
        >
          Kembali ke Fase Fokus
        </Button>
      );
    }

    return (
      <Button
        type="submit"
        form="focus-setup-form"
        variant="primary"
        size="mobilePrimary"
        disabled={isMutating}
        className={isMobile ? "h-[48px] w-full" : "min-w-[180px]"}
          loading={isMutating}
          loadingLabel="Memulai..."
      >
        <MaterialIcon name="play_arrow" size={20} />
        <span>
          {isMutating
            ? "Memulai..."
            : selectedPhase === "break"
              ? `Mulai Pemulihan (${safeBreakMinutes} mnt)`
              : `Mulai Fokus (${safeFocusMinutes} mnt)`}
        </span>
      </Button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Header & Phase Switcher */}
      <BackButton fallbackHref="/dashboard" className="self-start" />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] leading-9 font-semibold text-ink">
            Focus &amp; Recovery
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Bekerja dengan tenang, lalu beri ruang untuk pemulihan.
          </p>
        </div>

        <div
          role="group"
          aria-label="Pilih fase sesi"
          className="grid w-full grid-cols-2 gap-1 rounded-control border border-border bg-surface p-1 lg:inline-flex lg:w-auto"
        >
          <button
            type="button"
            disabled={isSessionActive || isMutating}
            aria-pressed={displayPhase === "focus"}
            onClick={() => {
              setCompletedSession(null);
              setCompletedTaskStatus(null);
              setActionError(null);
              setSelectedPhase("focus");
            }}
            className={cn(
              "inline-flex h-[44px] items-center justify-center rounded-badge px-3 text-[12px] leading-4 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 lg:px-4",
              displayPhase === "focus"
                ? "bg-primary text-white"
                : "bg-surface text-ink hover:bg-tint/40",
            )}
          >
            <span className="lg:hidden">Fokus ({safeFocusMinutes} mnt)</span>
            <span className="hidden lg:inline">Fase Fokus</span>
          </button>
          <button
            type="button"
            disabled={isSessionActive || isMutating}
            aria-pressed={displayPhase === "break"}
            onClick={() => {
              setCompletedSession(null);
              setCompletedTaskStatus(null);
              setActionError(null);
              setSelectedPhase("break");
            }}
            className={cn(
              "inline-flex h-[44px] items-center justify-center rounded-badge px-3 text-[12px] leading-4 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 lg:px-4",
              displayPhase === "break"
                ? "bg-primary text-white"
                : "bg-surface text-ink hover:bg-tint/40",
            )}
          >
            <span className="lg:hidden">
              Pemulihan ({safeBreakMinutes} mnt)
            </span>
            <span className="hidden lg:inline">Fase Pemulihan</span>
          </button>
        </div>
      </div>

      {/* Missing URL context warning (ownership/not found generic) */}
      {data.missingContextMessage ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[14px] leading-[22px] font-medium text-danger"
        >
          <span>{data.missingContextMessage}</span>
        </div>
      ) : null}

      {/* Main 2-column layout (matches Figma 7:1479 on Desktop & single column on Mobile) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        {/* Left: Timer Card (+ mobile action row outside card) */}
        <div className="flex flex-col gap-3 lg:gap-0">
          <Card
            size="lg"
            tone="surface"
            data-slot="focus-timer-card"
            className="flex flex-col items-center gap-6 p-6 lg:p-8"
          >
          {/* Recovery banner when active session is restored from persisted timestamp */}
          {showRecoveryBanner && activeSession ? (
            <div
              role="region"
              aria-label="Pemulihan sesi aktif"
              data-slot="focus-recovery-banner"
              className="flex w-full flex-col gap-3 rounded-control border border-border bg-sand/40 p-4 text-left"
            >
              <div className="flex items-start gap-3">
                <MaterialIcon
                  name="history"
                  size={20}
                  className="mt-0.5 shrink-0 text-primary"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h2 className="text-[14px] leading-5 font-semibold text-ink">
                    Sesi sebelumnya masih aktif
                  </h2>
                  <p className="text-[13px] leading-5 text-muted">
                    {FOCUS_PHASE_LABELS[activeSession.phase]}{" "}
                    {activeSession.task_title
                      ? `untuk "${activeSession.task_title}"`
                      : "umum"}{" "}
                    {activeSession.started_at
                      ? `dimulai ${formatSessionTimestamp(
                          activeSession.started_at,
                          data.timezone,
                        )}. `
                      : ""}
                    Waktu berjalan ({formatDurationSecondsCompact(activeElapsedSeconds)})
                    dipulihkan dari timestamp server.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => {
                    if (activeSession.status === "paused") {
                      void handleResume();
                    } else {
                      setRecoveryPromptSessionId(null);
                    }
                  }}
                  className="min-h-[44px]"
                >
                  Lanjutkan Sesi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isMutating}
                  onClick={() =>
                    setStopDialogTarget({
                      session: activeSession,
                      source: "recovery",
                    })
                  }
                  className="min-h-[44px]"
                >
                  Hentikan Sesi
                </Button>
              </div>
            </div>
          ) : null}

          <div className="relative size-20 shrink-0 overflow-hidden rounded-full border border-border bg-tint lg:size-24">
            <Image
              src={moriAsset.src}
              alt={moriAsset.alt}
              fill
              sizes="(min-width: 1024px) 96px, 80px"
              className="object-cover"
              priority
            />
          </div>

          <div className="flex w-full flex-col items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-badge bg-tint px-2.5 text-[12px] leading-4 font-medium tracking-[0.12px] text-primary">
              {statusPillText}
            </span>

            <div
              role="timer"
              aria-live="off"
              aria-label={`Sisa waktu ${formatCountdownClock(displaySeconds)}`}
              data-slot="focus-countdown"
              className="text-center text-[40px] leading-[48px] font-semibold text-ink tabular-nums lg:text-[56px] lg:leading-[64px]"
            >
              {formatCountdownClock(displaySeconds)}
            </div>

            <p className="max-w-[520px] text-center text-[14px] leading-[22px] text-muted break-words">
              {contextSubtitle}
            </p>

            {planItemContext && !activeSession && !completedSession ? (
              <Pill variant="tint">
                Dari Jadwal Aktif ·{" "}
                {formatSessionTimeRange(
                  planItemContext.starts_at,
                  planItemContext.ends_at,
                  data.timezone,
                )}
              </Pill>
            ) : null}
          </div>

          {actionError ? (
            <div
              role="alert"
              className="w-full rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-center text-[13px] leading-5 font-medium text-danger"
            >
              {actionError}
            </div>
          ) : null}

          {/* Desktop Controls (inside Timer Card) */}
          <div className="hidden w-full flex-wrap items-center justify-center gap-2 lg:flex">
            {renderActionButtons("desktop")}
          </div>

          <p className="hidden max-w-[448px] text-center text-[14px] leading-[22px] text-muted lg:block">
            Catatan: Saat timer berakhir, status tugasmu tidak otomatis berubah
            menjadi Selesai—kamu tetap memegang kendali penuh.
          </p>
        </Card>

        {/* Mobile Controls (outside & directly below Timer Card per Figma 12:2) */}
        <div
          data-slot="focus-mobile-actions"
          className="flex w-full flex-col gap-2 lg:hidden"
        >
          {renderActionButtons("mobile")}
        </div>
        </div>

        {/* Right Column: Settings + Today Summary */}
        <div className="flex flex-col gap-4">
          <Card
            size="lg"
            tone="surface"
            data-slot="focus-settings-card"
            className="flex flex-col gap-4 p-5 lg:p-6"
          >
            <h2 className="hidden text-[16px] leading-6 font-semibold text-ink lg:block">
              Pengaturan Sesi
            </h2>

            <button
              type="button"
              aria-expanded={isMobileSettingsOpen}
              aria-controls="focus-settings-panel"
              onClick={() => setIsMobileSettingsOpen((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left cursor-pointer lg:hidden"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[16px] leading-6 font-semibold text-ink">
                  Pengaturan Sesi
                </span>
                {activeSettingsSummary ? (
                  <span className="truncate text-[12px] leading-4 text-muted">
                    {activeSettingsSummary}
                  </span>
                ) : null}
              </div>
              <MaterialIcon
                name={isMobileSettingsOpen ? "expand_less" : "expand_more"}
                size={20}
                className="shrink-0 text-muted"
              />
            </button>

            <div
              id="focus-settings-panel"
              className={cn(!isMobileSettingsOpen && "hidden lg:block")}
            >
              <form
                id="focus-setup-form"
                noValidate
                onSubmit={setupForm.handleSubmit(
                  handleStartSetupSubmit,
                  () => setIsMobileSettingsOpen(true),
                )}
                className="flex flex-col gap-4"
                aria-busy={isMutating}
              >
              <fieldset disabled={isMutating} className="contents">
              <Field label="Pilih Tugas / Mode" htmlFor="focus-task-select">
                <Controller
                  control={setupForm.control}
                  name="taskId"
                  render={({ field }) => (
                    <div className="relative">
                      <Select
                        id="focus-task-select"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        disabled={isSessionActive || isMutating}
                        value={field.value}
                        onValueChange={(nextValue) => {
                          field.onChange(nextValue);
                          if (
                            planItemContext &&
                            (planItemContext.task_id ?? "") !== nextValue
                          ) {
                            setPlanItemContext(null);
                          }
                        }}
                        options={[
                          {
                            value: "",
                            label: "Sesi Fokus Umum (tanpa tugas)",
                          },
                          ...data.activeTasks.map((task) => ({
                            value: task.id,
                            label: task.title,
                          })),
                        ]}
                      />
                    </div>
                  )}
                />
              </Field>

              {planItemContext ? (
                <div className="flex items-center justify-between gap-2 rounded-control border border-border bg-background px-3 py-2 text-[12px] leading-4 text-muted">
                  <span className="min-w-0 truncate">
                    Konteks jadwal:{" "}
                    {formatSessionTimeRange(
                      planItemContext.starts_at,
                      planItemContext.ends_at,
                      data.timezone,
                    )}
                  </span>
                  {!isSessionActive ? (
                    <button
                      type="button"
                      onClick={() => setPlanItemContext(null)}
                      className="shrink-0 font-medium text-primary hover:underline cursor-pointer"
                    >
                      Lepas
                    </button>
                  ) : null}
                </div>
              ) : null}

              {/* Focus duration presets + numeric input */}
              <Field
                label="Durasi Fokus (menit)"
                htmlFor="focus-duration-input"
                error={focusFieldError}
              >
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-3 gap-2">
                    {FOCUS_PRESET_MINUTES.map((preset) => {
                      const isSelected = watchedFocusMinutes === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={isSessionActive || isMutating}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setupForm.setValue("focusMinutes", preset, {
                              shouldValidate: true,
                            });
                          }}
                          className={cn(
                            "flex h-11 items-center justify-center rounded-control border text-[12px] leading-4 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
                            isSelected
                              ? "border-primary bg-tint text-primary"
                              : "border-border bg-background text-ink hover:bg-tint/40",
                          )}
                        >
                          {preset} mnt
                        </button>
                      );
                    })}
                  </div>
                  <Controller
                    control={setupForm.control}
                    name="focusMinutes"
                    render={({ field }) => (
                      <NumberField
                        id="focus-duration-input"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={
                          typeof field.value === "number" &&
                          !Number.isNaN(field.value)
                            ? field.value
                            : null
                        }
                        onValueChange={(nextValue) =>
                          field.onChange(nextValue ?? Number.NaN)
                        }
                        min={FOCUS_MIN_MINUTES}
                        max={FOCUS_MAX_MINUTES}
                        step={1}
                        disabled={isSessionActive || isMutating}
                        aria-invalid={Boolean(focusFieldError)}
                        aria-describedby={
                          focusFieldError ? "focus-duration-input-error" : undefined
                        }
                      />
                    )}
                  />
                </div>
              </Field>

              {/* Break duration presets + numeric input */}
              <Field
                label="Durasi Pemulihan (menit)"
                htmlFor="break-duration-input"
                error={breakFieldError}
              >
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    {BREAK_PRESET_MINUTES.map((preset) => {
                      const isSelected = watchedBreakMinutes === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={isSessionActive || isMutating}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setupForm.setValue("breakMinutes", preset, {
                              shouldValidate: true,
                            });
                          }}
                          className={cn(
                            "flex h-11 items-center justify-center rounded-control border text-[12px] leading-4 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
                            isSelected
                              ? "border-primary bg-tint text-primary"
                              : "border-border bg-background text-ink hover:bg-tint/40",
                          )}
                        >
                          {preset} mnt
                        </button>
                      );
                    })}
                  </div>
                  <Controller
                    control={setupForm.control}
                    name="breakMinutes"
                    render={({ field }) => (
                      <NumberField
                        id="break-duration-input"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={
                          typeof field.value === "number" &&
                          !Number.isNaN(field.value)
                            ? field.value
                            : null
                        }
                        onValueChange={(nextValue) =>
                          field.onChange(nextValue ?? Number.NaN)
                        }
                        min={BREAK_MIN_MINUTES}
                        max={BREAK_MAX_MINUTES}
                        step={1}
                        disabled={isSessionActive || isMutating}
                        aria-invalid={Boolean(breakFieldError)}
                        aria-describedby={
                          breakFieldError ? "break-duration-input-error" : undefined
                        }
                      />
                    )}
                  />
                </div>
              </Field>
            </fieldset>
          </form>
            </div>
          </Card>

          {/* Ringkasan Hari Ini */}
          <Card
            size="lg"
            tone="surface"
            data-slot="focus-today-summary-card"
            className="flex flex-col gap-2.5 p-5 lg:p-6"
          >
            <h2 className="text-[16px] leading-6 font-semibold text-ink">
              Ringkasan Hari Ini
            </h2>
            <div className="flex items-center justify-between text-[14px] leading-[22px]">
              <span className="text-muted">Sesi selesai</span>
              <span className="font-medium text-ink tabular-nums">
                {data.todaySummary.completedFocusCount} sesi
              </span>
            </div>
            <div className="flex items-center justify-between text-[14px] leading-[22px]">
              <span className="text-muted">Total durasi fokus</span>
              <span className="font-medium text-ink tabular-nums">
                {formatMinutesRoundedSummary(
                  data.todaySummary.totalFocusSeconds,
                )}
              </span>
            </div>
            <div className="flex items-center justify-between text-[14px] leading-[22px]">
              <span className="text-muted">Pemulihan</span>
              <span className="font-medium text-ink tabular-nums">
                {formatMinutesRoundedSummary(
                  data.todaySummary.totalBreakSeconds,
                )}
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Riwayat Sesi Terbaru */}
      <SessionHistoryCard
        sessions={data.recentSessions}
        timezone={data.timezone}
        isLoading={isRefreshingHistory}
        errorMessage={historyError}
        onRefresh={() => void syncFromServer(true)}
      />

      {/* Stop Confirmation Dialog */}
      {stopDialogTarget ? (
        <StopSessionDialog
          session={stopDialogTarget.session}
          elapsedSeconds={computeSessionElapsedSeconds(
            stopDialogTarget.session,
            effectiveNowMs,
          )}
          source={stopDialogTarget.source}
          onClose={() => setStopDialogTarget(null)}
          onStopped={(payload, message) => {
            setStopDialogTarget(null);
            setRecoveryPromptSessionId(null);
            applyMutationPayload(payload);
            setToastMessage(message);
            router.refresh();
          }}
        />
      ) : null}

      {/* Auto-dismiss Toast */}
      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-[84px] z-50 flex max-w-[380px] items-center gap-3 rounded-control border border-primary/30 bg-surface px-4 py-3 text-[14px] leading-[22px] font-medium text-ink shadow-md lg:bottom-6 lg:text-[13px] lg:leading-5"
        >
          <MaterialIcon
            name="check_circle"
            size={20}
            className="shrink-0 text-primary"
          />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToastMessage(null)}
            className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center text-muted hover:text-ink"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
