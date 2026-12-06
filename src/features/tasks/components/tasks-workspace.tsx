"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { ArchiveTaskDialog } from "@/features/tasks/components/archive-task-dialog";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { transitionTaskStatusAction } from "@/lib/tasks/actions";
import {
  formatTaskCompletedLabel,
  formatTaskDeadlineLabel,
  getNextTaskStatus,
  isTaskOverdue,
  isTerminalTaskStatus,
  TASK_CATEGORY_LABELS,
  TASK_DIFFICULTY_LABELS,
  TASK_OVERDUE_LABEL,
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_WEIGHT,
  TASK_SORT_OPTIONS,
  TASK_STATUS_LABELS,
  type TaskFilterValue,
  type TaskSortValue,
  type TaskTransitionAction,
} from "@/lib/tasks/constants";
import { cn } from "@/lib/utils";
import type { TaskRow, TaskStatus } from "@/types/database";

type TasksWorkspaceProps = {
  initialTasks: TaskRow[];
  profileTimezone: string;
  serverNowIso: string;
  defaultDeadlineLocal: string;
  initialSelectedTaskId?: string | null;
  missingRequestedTask?: boolean;
};

function renderStatusBadge(status: TaskStatus) {
  if (status === "todo") {
    return <Badge variant="todo">{TASK_STATUS_LABELS.todo}</Badge>;
  }
  if (status === "in_progress") {
    return (
      <Badge variant="inProgress" className="border border-primary/50">
        {TASK_STATUS_LABELS.in_progress}
      </Badge>
    );
  }
  if (status === "completed") {
    return (
      <Badge variant="inProgress" className="border border-primary/50">
        {TASK_STATUS_LABELS.completed}
      </Badge>
    );
  }
  return <Badge variant="neutral">{TASK_STATUS_LABELS.cancelled}</Badge>;
}

export function TasksWorkspace({
  initialTasks,
  profileTimezone,
  serverNowIso,
  defaultDeadlineLocal,
  initialSelectedTaskId = null,
  missingRequestedTask = false,
}: TasksWorkspaceProps) {
  const router = useRouter();
  const [prevInitialTasks, setPrevInitialTasks] =
    React.useState<TaskRow[]>(initialTasks);
  const [tasks, setTasks] = React.useState<TaskRow[]>(initialTasks);

  if (initialTasks !== prevInitialTasks) {
    setPrevInitialTasks(initialTasks);
    setTasks(initialTasks);
  }

  const [filter, setFilter] = React.useState<TaskFilterValue>("all");
  const [sortBy, setSortBy] = React.useState<TaskSortValue>("deadline_asc");
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(
    () => {
      if (
        initialSelectedTaskId &&
        initialTasks.some((item) => item.id === initialSelectedTaskId)
      ) {
        return initialSelectedTaskId;
      }
      return initialTasks[0]?.id ?? null;
    },
  );
  const [formDialogState, setFormDialogState] = React.useState<{
    open: boolean;
    mode: "create" | "edit";
    task: TaskRow | null;
  }>({
    open: false,
    mode: "create",
    task: null,
  });
  const [archiveTarget, setArchiveTarget] = React.useState<TaskRow | null>(
    null,
  );
  const [statusError, setStatusError] = React.useState<string | null>(
    missingRequestedTask
      ? "Tugas tidak ditemukan atau kamu tidak memiliki akses."
      : null,
  );
  const [statusSuccess, setStatusSuccess] = React.useState<string | null>(null);
  const [transitionPending, setTransitionPending] = React.useState(false);

  const filteredAndSortedTasks = React.useMemo(() => {
    const filtered =
      filter === "all"
        ? tasks
        : tasks.filter((task) => task.status === filter);

    return [...filtered].sort((a, b) => {
      if (sortBy === "priority_desc") {
        const weightDiff =
          TASK_PRIORITY_WEIGHT[b.priority] - TASK_PRIORITY_WEIGHT[a.priority];
        if (weightDiff !== 0) return weightDiff;
        return (
          new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime()
        );
      }

      if (sortBy === "created_desc") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }

      return (
        new Date(a.deadline_at).getTime() - new Date(b.deadline_at).getTime()
      );
    });
  }, [tasks, filter, sortBy]);

  const selectedTask = React.useMemo(() => {
    if (filteredAndSortedTasks.length === 0) return null;
    return (
      filteredAndSortedTasks.find((item) => item.id === selectedTaskId) ??
      filteredAndSortedTasks[0]
    );
  }, [filteredAndSortedTasks, selectedTaskId]);

  const filterChips: Array<{ value: TaskFilterValue; label: string }> = [
    { value: "all", label: `Semua (${tasks.length})` },
    { value: "todo", label: TASK_STATUS_LABELS.todo },
    { value: "in_progress", label: TASK_STATUS_LABELS.in_progress },
    { value: "completed", label: TASK_STATUS_LABELS.completed },
    { value: "cancelled", label: TASK_STATUS_LABELS.cancelled },
  ];

  async function handleStatusTransition(
    task: TaskRow,
    action: TaskTransitionAction,
  ) {
    if (transitionPending) return;
    if (!getNextTaskStatus(task.status, action)) return;

    setStatusError(null);
    setStatusSuccess(null);
    setTransitionPending(true);

    try {
      const result = await transitionTaskStatusAction({
        task_id: task.id,
        action,
      });

      if (!result.ok) {
        setStatusError(result.message);
        return;
      }

      setTasks((prev) =>
        prev.map((item) => (item.id === result.data.id ? result.data : item)),
      );
      setStatusSuccess(result.message ?? "Status tugas berhasil diperbarui.");
      router.refresh();
    } catch {
      setStatusError("Gagal memperbarui status tugas. Silakan coba lagi.");
    } finally {
      setTransitionPending(false);
    }
  }

  function handleFormSuccess(savedTask: TaskRow, message: string) {
    setFormDialogState({ open: false, mode: "create", task: null });
    setStatusError(null);
    setStatusSuccess(message);
    setTasks((prev) => {
      const exists = prev.some((item) => item.id === savedTask.id);
      if (exists) {
        return prev.map((item) =>
          item.id === savedTask.id ? savedTask : item,
        );
      }
      return [savedTask, ...prev];
    });
    setSelectedTaskId(savedTask.id);
    router.refresh();
  }

  function handleArchived(archivedTaskId: string, message: string) {
    setArchiveTarget(null);
    setStatusError(null);
    setStatusSuccess(message);
    setTasks((prev) => {
      const remaining = prev.filter((item) => item.id !== archivedTaskId);
      setSelectedTaskId(remaining[0]?.id ?? null);
      return remaining;
    });
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-6 pb-20 lg:pb-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-ink lg:text-[28px] lg:leading-9">
            Daftar Tugas
          </h1>
          <p className="text-[14px] leading-[22px] text-muted">
            Kelola tugas kuliah, organisasi, dan pribadi sebagai bahan
            rekomendasi planner.
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          onClick={() =>
            setFormDialogState({ open: true, mode: "create", task: null })
          }
          className="hidden shrink-0 lg:inline-flex"
        >
          <MaterialIcon name="add" size={20} />
          <span>Buat Tugas Baru</span>
        </Button>
      </div>

      {statusError ? (
        <div
          role="alert"
          className="rounded-control border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] leading-5 font-medium text-danger"
        >
          {statusError}
        </div>
      ) : null}

      {statusSuccess ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-control border border-primary/25 bg-tint/60 px-4 py-3 text-[13px] leading-5 font-medium text-ink"
        >
          <MaterialIcon name="check_circle" size={18} className="text-primary" />
          <span>{statusSuccess}</span>
        </div>
      ) : null}

      <Card
        size="lg"
        tone="surface"
        className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          {filterChips.map((chip) => {
            const isActive = filter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => setFilter(chip.value)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center justify-center rounded-pill border px-3.5 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                  isActive
                    ? "border-primary bg-tint text-primary"
                    : "border-primary/40 bg-background text-ink hover:bg-tint/40",
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <label
            htmlFor="tasks-sort-select"
            className="text-[12px] leading-4 font-medium text-muted"
          >
            Urutkan:
          </label>
          <select
            id="tasks-sort-select"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as TaskSortValue)}
            className="h-9 cursor-pointer rounded-badge border border-primary/40 bg-background px-3 text-[12px] leading-4 font-medium text-ink outline-none focus-visible:border-primary"
          >
            {TASK_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {filteredAndSortedTasks.length === 0 ? (
        <Card
          size="lg"
          tone="surface"
          className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center"
        >
          <div className="relative size-20 overflow-hidden rounded-full border border-border bg-tint/40">
            <Image
              src="/assets/mori/mori-wave.png"
              alt="Maskot MORI"
              width={80}
              height={80}
              className="size-full object-cover"
            />
          </div>
          <div className="flex max-w-[420px] flex-col gap-1">
            <h2 className="text-[18px] leading-[26px] font-semibold text-ink">
              {tasks.length === 0
                ? "Belum ada tugas aktif"
                : "Tidak ada tugas pada filter ini"}
            </h2>
            <p className="text-[14px] leading-[22px] text-muted">
              {tasks.length === 0
                ? "Tambahkan tugas kuliah, organisasi, atau aktivitas pribadi agar planner dapat menyusunnya ke jadwal harianmu."
                : "Coba ubah filter status di atas atau tambahkan tugas baru."}
            </p>
          </div>
          {tasks.length === 0 ? (
            <Button
              type="button"
              size="lg"
              onClick={() =>
                setFormDialogState({ open: true, mode: "create", task: null })
              }
            >
              <MaterialIcon name="add" size={20} />
              <span>Buat Tugas Baru</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFilter("all")}
            >
              Tampilkan Semua Tugas
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)]">
          <div className="flex flex-col gap-4">
            {filteredAndSortedTasks.map((task) => {
              const isSelected = selectedTask?.id === task.id;
              const overdue = isTaskOverdue(
                task,
                serverNowIso,
                profileTimezone,
              );
              const isTerminal = isTerminalTaskStatus(task.status);
              const deadlineLabel = formatTaskDeadlineLabel(
                task.deadline_at,
                profileTimezone,
                serverNowIso,
              );

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setStatusError(null);
                    setSelectedTaskId(task.id);
                  }}
                  aria-current={isSelected ? "true" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer flex-col gap-3 rounded-control p-4 text-left transition-colors",
                    isSelected
                      ? "border-2 border-primary bg-surface"
                      : isTerminal
                        ? "border border-border bg-background/70 hover:border-primary/40"
                        : "border border-border bg-surface hover:border-primary/40",
                  )}
                >
                  <div className="flex flex-col gap-1">
                    <span
                      className={cn(
                        "text-[16px] leading-6 font-semibold",
                        isTerminal
                          ? "text-muted line-through"
                          : "text-ink",
                      )}
                    >
                      {task.title}
                    </span>

                    <span className="text-[12px] leading-4 font-medium text-muted">
                      {TASK_CATEGORY_LABELS[task.category]} &middot;{" "}
                      {task.estimated_minutes} menit
                      {task.status === "completed" && task.completed_at
                        ? ` · ${formatTaskCompletedLabel(task.completed_at, profileTimezone, serverNowIso)}`
                        : ` · Kesulitan: ${TASK_DIFFICULTY_LABELS[task.difficulty]} · Prioritas: ${TASK_PRIORITY_LABELS[task.priority]}`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {overdue ? (
                      <Badge variant="overdue">{TASK_OVERDUE_LABEL}</Badge>
                    ) : null}
                    {renderStatusBadge(task.status)}
                  </div>

                  {!isTerminal ? (
                    <span
                      className={cn(
                        "text-[12px] leading-4 font-medium",
                        overdue ? "text-danger" : "text-muted",
                      )}
                    >
                      Tenggat: {deadlineLabel}
                      {overdue ? " (Bisa dijadwalkan ulang)" : ""}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {selectedTask ? (
            <TaskDetailPanel
              task={selectedTask}
              timezone={profileTimezone}
              serverNowIso={serverNowIso}
              transitionPending={transitionPending}
              onTransition={(action) =>
                handleStatusTransition(selectedTask, action)
              }
              onEdit={() =>
                setFormDialogState({
                  open: true,
                  mode: "edit",
                  task: selectedTask,
                })
              }
              onRequestArchive={() => setArchiveTarget(selectedTask)}
            />
          ) : null}
        </div>
      )}

      <div className="fixed right-4 bottom-20 z-30 lg:hidden">
        <Button
          type="button"
          size="mobilePrimary"
          onClick={() =>
            setFormDialogState({ open: true, mode: "create", task: null })
          }
          className="shadow-md"
        >
          <MaterialIcon name="add" size={20} />
          <span>Tambah Tugas</span>
        </Button>
      </div>

      {formDialogState.open ? (
        <TaskFormDialog
          key={`${formDialogState.mode}-${formDialogState.task?.id ?? "new"}`}
          mode={formDialogState.mode}
          task={formDialogState.task}
          timezone={profileTimezone}
          defaultDeadlineLocal={defaultDeadlineLocal}
          onClose={() =>
            setFormDialogState({ open: false, mode: "create", task: null })
          }
          onSuccess={handleFormSuccess}
        />
      ) : null}

      {archiveTarget ? (
        <ArchiveTaskDialog
          key={archiveTarget.id}
          task={archiveTarget}
          onClose={() => setArchiveTarget(null)}
          onArchived={handleArchived}
        />
      ) : null}
    </div>
  );
}

type TaskDetailPanelProps = {
  task: TaskRow;
  timezone: string;
  serverNowIso: string;
  transitionPending: boolean;
  onTransition: (action: TaskTransitionAction) => void;
  onEdit: () => void;
  onRequestArchive: () => void;
};

function TaskDetailPanel({
  task,
  timezone,
  serverNowIso,
  transitionPending,
  onTransition,
  onEdit,
  onRequestArchive,
}: TaskDetailPanelProps) {
  const overdue = isTaskOverdue(task, serverNowIso, timezone);
  const isTerminal = isTerminalTaskStatus(task.status);
  const deadlineLabel = formatTaskDeadlineLabel(
    task.deadline_at,
    timezone,
    serverNowIso,
  );

  const canStart = getNextTaskStatus(task.status, "start") !== null;
  const canComplete = getNextTaskStatus(task.status, "complete") !== null;
  const canCancel = getNextTaskStatus(task.status, "cancel") !== null;

  const moriPose =
    task.status === "completed"
      ? "/assets/mori/mori-celebrate.png"
      : "/assets/mori/mori-wave.png";

  return (
    <Card
      size="lg"
      tone="surface"
      className="flex flex-col gap-5 p-5 lg:sticky lg:top-6 lg:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] leading-4 font-medium tracking-[0.12px] text-muted uppercase">
            DETAIL TUGAS
          </span>
          <h2 className="text-[16px] leading-6 font-semibold text-ink">
            {task.title}
          </h2>
        </div>

        <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-tint/40">
          <Image
            src={moriPose}
            alt="Maskot MORI"
            width={48}
            height={48}
            className="size-full object-cover"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {overdue ? (
          <Badge variant="overdue">{TASK_OVERDUE_LABEL}</Badge>
        ) : null}
        {renderStatusBadge(task.status)}
      </div>

      <p className="text-[14px] leading-[22px] text-ink">
        {task.description?.trim() || (
          <span className="text-muted">Belum ada catatan deskripsi.</span>
        )}
      </p>

      <div className="grid grid-cols-2 gap-4 rounded-control bg-background p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] leading-4 font-medium text-muted">
            Kategori
          </span>
          <span className="text-[14px] leading-5 font-medium text-ink">
            {TASK_CATEGORY_LABELS[task.category]}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] leading-4 font-medium text-muted">
            Estimasi
          </span>
          <span className="text-[14px] leading-5 font-medium text-ink">
            {task.estimated_minutes} menit
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] leading-4 font-medium text-muted">
            Kesulitan
          </span>
          <span className="text-[14px] leading-5 font-medium text-ink">
            {TASK_DIFFICULTY_LABELS[task.difficulty]}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[12px] leading-4 font-medium text-muted">
            Tingkat kepentingan
          </span>
          <span className="text-[14px] leading-5 font-medium text-ink">
            {TASK_PRIORITY_LABELS[task.priority]}
          </span>
        </div>

        <div className="col-span-2 flex flex-col gap-0.5 border-t border-border pt-3">
          <span className="text-[12px] leading-4 font-medium text-muted">
            Tenggat Waktu
          </span>
          <span
            className={cn(
              "text-[14px] leading-5 font-medium",
              overdue ? "text-danger" : "text-ink",
            )}
          >
            {deadlineLabel}
            {overdue ? " · Bisa dijadwalkan ulang" : ""}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-[14px] leading-5 font-medium text-ink">
          Ubah Status
        </span>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled
            aria-current={task.status === "todo" ? "true" : undefined}
            className={cn(
              "flex h-11 items-center justify-center rounded-control border px-3 text-[14px] font-medium transition-colors",
              task.status === "todo"
                ? "border-primary bg-tint text-primary"
                : "border-border bg-background/60 text-muted opacity-50",
            )}
          >
            Belum
          </button>

          <button
            type="button"
            disabled={!canStart || transitionPending}
            onClick={() => onTransition("start")}
            aria-current={task.status === "in_progress" ? "true" : undefined}
            className={cn(
              "flex h-11 items-center justify-center rounded-control border px-3 text-[14px] font-medium transition-colors",
              task.status === "in_progress"
                ? "border-primary bg-tint text-primary"
                : canStart
                  ? "cursor-pointer border-primary/70 bg-background text-ink hover:bg-tint/60"
                  : "border-border bg-background/60 text-muted opacity-50",
            )}
          >
            {canStart ? "Mulai" : "Berjalan"}
          </button>

          <button
            type="button"
            disabled={!canComplete || transitionPending}
            onClick={() => onTransition("complete")}
            aria-current={task.status === "completed" ? "true" : undefined}
            className={cn(
              "flex h-11 items-center justify-center rounded-control border px-3 text-[14px] font-medium transition-colors",
              task.status === "completed"
                ? "border-primary bg-tint text-primary"
                : canComplete
                  ? "cursor-pointer border-primary/70 bg-background text-ink hover:bg-tint/60"
                  : "border-border bg-background/60 text-muted opacity-50",
            )}
          >
            Selesai
          </button>

          <button
            type="button"
            disabled={!canCancel || transitionPending}
            onClick={() => onTransition("cancel")}
            aria-current={task.status === "cancelled" ? "true" : undefined}
            className={cn(
              "flex h-11 items-center justify-center rounded-control border px-3 text-[14px] font-medium transition-colors",
              task.status === "cancelled"
                ? "border-danger/60 bg-danger/10 text-danger"
                : canCancel
                  ? "cursor-pointer border-primary/70 bg-background text-ink hover:bg-danger/10 hover:text-danger"
                  : "border-border bg-background/60 text-muted opacity-50",
            )}
          >
            {task.status === "cancelled" ? "Batal" : "Batalkan"}
          </button>
        </div>

        {isTerminal ? (
          <p className="text-[12px] leading-4 text-muted">
            Status selesai atau dibatalkan bersifat final.
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 pt-1">
        <Button
          type="button"
          variant="secondary"
          onClick={onRequestArchive}
          disabled={transitionPending}
        >
          Arsipkan
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onEdit}
          disabled={transitionPending}
        >
          Edit Tugas
        </Button>
      </div>
    </Card>
  );
}
