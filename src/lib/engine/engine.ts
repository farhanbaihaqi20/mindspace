import { addDays, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { id as idLocale } from "date-fns/locale";
import {
  ENGINE_CAPACITY_CONFIG,
  ENGINE_DIFFICULTY_LABELS,
  ENGINE_FALLBACK_COPY,
  ENGINE_PRIORITY_LABELS,
  ENGINE_SCORING_CONFIG,
  ENGINE_VERSION,
  resolveEngineActiveHours,
  resolveEngineFocusPreference,
  resolveEngineTimezone,
} from "@/lib/engine/constants";
import type {
  CandidateScheduleCheckItem,
  CheckinSnapshotStatus,
  EngineAvailabilityInput,
  EngineCapacityProfile,
  EngineCheckinInput,
  EngineProfileInput,
  EngineRunResult,
  EngineScheduleItemDraft,
  EngineTaskInput,
  FeasibilityConflict,
  FeasibilityStatus,
  InternalScoredTask,
  PlanFeasibilityReport,
  PlanInputSnapshot,
  RecommendationEngineInput,
  UnplacedTaskSummary,
  UsableWindowSnapshot,
} from "@/lib/engine/types";
import type { TaskPriority } from "@/types/database";

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;

type InternalWindow = {
  startMs: number;
  endMs: number;
  cursorMs: number;
  sourceBlockId: string;
  label: string | null;
  placedFocusCount: number;
};

type TaskPlacementState = {
  scored: InternalScoredTask;
  targetBlockMinutes: number;
  remainingMinutes: number;
  placedMinutes: number;
  draftItems: Array<{
    windowIndex: number;
    startMs: number;
    endMs: number;
    minutes: number;
    hasBreakBefore: boolean;
    breakStartMs?: number;
    breakEndMs?: number;
  }>;
};

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function getNextCalendarDate(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  const utc = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)),
  );
  return format(addDays(utc, 1), "yyyy-MM-dd");
}

function formatTimeRangeLabel(
  startMs: number,
  endMs: number,
  timezone: string,
): string {
  const startLabel = formatInTimeZone(new Date(startMs), timezone, "HH.mm");
  const endLabel = formatInTimeZone(new Date(endMs), timezone, "HH.mm");
  return `${startLabel}-${endLabel}`;
}

function formatDeadlineLabel(deadlineIso: string, timezone: string): string {
  return formatInTimeZone(
    new Date(deadlineIso),
    timezone,
    "d MMM yyyy, HH.mm",
    { locale: idLocale },
  );
}

export function calculateUrgencyScore(
  deadlineAtIso: string,
  referenceNowIso: string,
): {
  score: number;
  hoursUntilDeadline: number;
  bucketLabel: string;
} {
  const deadlineMs = new Date(deadlineAtIso).getTime();
  const referenceNowMs = new Date(referenceNowIso).getTime();
  const hoursUntilDeadline = (deadlineMs - referenceNowMs) / HOUR_MS;

  for (const bracket of ENGINE_SCORING_CONFIG.urgencyBracketsHours) {
    if (hoursUntilDeadline <= bracket.maxHours) {
      return {
        score: bracket.score,
        hoursUntilDeadline,
        bucketLabel:
          hoursUntilDeadline < 0
            ? "deadline sudah terlewat"
            : bracket.label,
      };
    }
  }

  return {
    score: ENGINE_SCORING_CONFIG.urgencyOverflowScore,
    hoursUntilDeadline,
    bucketLabel: ENGINE_SCORING_CONFIG.urgencyOverflowLabel,
  };
}

export function calculatePriorityScore(priority: TaskPriority): number {
  return ENGINE_SCORING_CONFIG.priorityWeights[priority];
}

export function calculateTaskScore(
  task: EngineTaskInput,
  referenceNowIso: string,
  suggestedBlockMinutes: number,
): InternalScoredTask {
  const urgency = calculateUrgencyScore(task.deadline_at, referenceNowIso);
  const priorityScore = calculatePriorityScore(task.priority);
  const rawScore =
    ENGINE_SCORING_CONFIG.weights.urgency * urgency.score +
    ENGINE_SCORING_CONFIG.weights.priority * priorityScore;
  const baseScore = Math.round(rawScore * 100) / 100;

  return {
    task,
    urgencyScore: urgency.score,
    priorityScore,
    baseScore,
    hoursUntilDeadline: urgency.hoursUntilDeadline,
    urgencyLabel: urgency.bucketLabel,
    suggestedBlockMinutes,
  };
}

export function sortScoredTasks(
  scoredTasks: InternalScoredTask[],
): InternalScoredTask[] {
  return [...scoredTasks].sort((a, b) => {
    if (b.baseScore !== a.baseScore) {
      return b.baseScore - a.baseScore;
    }

    const deadlineDiff =
      new Date(a.task.deadline_at).getTime() -
      new Date(b.task.deadline_at).getTime();
    if (deadlineDiff !== 0) {
      return deadlineDiff;
    }

    const createdDiff =
      new Date(a.task.created_at).getTime() -
      new Date(b.task.created_at).getTime();
    if (createdDiff !== 0) {
      return createdDiff;
    }

    return a.task.id.localeCompare(b.task.id);
  });
}

export function deriveCapacityProfile(
  profile: EngineProfileInput | null,
  checkin: EngineCheckinInput | null,
  planDate: string,
  referenceNowIso: string,
): EngineCapacityProfile {
  const focusResolved = resolveEngineFocusPreference(profile?.focus_preference);
  // Audit fix C2 (2026-12-07): the check-in status label is relative to the
  // plan date, not to the generation day. The caller guarantees the check-in
  // is the latest one with local_date <= planDate, so "current" means the
  // check-in belongs to the plan date itself.
  void referenceNowIso;
  const planLocalDate = planDate;

  let checkinStatus: CheckinSnapshotStatus = "none";
  let checkinFallbackLabel: string = ENGINE_FALLBACK_COPY.noCheckin;
  let checkinDateUsed: string | null = null;

  let lowEnergyOrFocus = false;
  let highEnergyAndFocus = false;
  let highStress = false;

  if (checkin) {
    checkinDateUsed = checkin.local_date;
    const hasWellbeingMetrics =
      checkin.energy !== null ||
      checkin.focus !== null ||
      checkin.stress !== null;

    if (!hasWellbeingMetrics) {
      checkinStatus = "partial_empty";
      checkinFallbackLabel = `${ENGINE_FALLBACK_COPY.partialEmptyCheckinPrefix} (${checkin.local_date}) ${ENGINE_FALLBACK_COPY.partialEmptyCheckinSuffix}`;
    } else {
      if (checkin.local_date === planLocalDate) {
        checkinStatus = "current";
        checkinFallbackLabel = `${ENGINE_FALLBACK_COPY.currentCheckinPrefix} (${checkin.local_date}).`;
      } else {
        checkinStatus = "historical";
        checkinFallbackLabel = `${ENGINE_FALLBACK_COPY.historicalCheckinPrefix} ${checkin.local_date} ${ENGINE_FALLBACK_COPY.historicalCheckinSuffix}`;
      }

      const {
        lowEnergyMax,
        lowFocusMax,
        highEnergyMin,
        highFocusMin,
        highStressMin,
      } = ENGINE_CAPACITY_CONFIG.wellbeingThresholds;

      lowEnergyOrFocus =
        (checkin.energy !== null && checkin.energy <= lowEnergyMax) ||
        (checkin.focus !== null && checkin.focus <= lowFocusMax);

      highEnergyAndFocus =
        checkin.energy !== null &&
        checkin.energy >= highEnergyMin &&
        checkin.focus !== null &&
        checkin.focus >= highFocusMin;

      highStress =
        checkin.stress !== null && checkin.stress >= highStressMin;
    }
  }

  let targetBlockMinutes = focusResolved.minutes;
  if (lowEnergyOrFocus) {
    targetBlockMinutes = Math.min(
      targetBlockMinutes,
      ENGINE_CAPACITY_CONFIG.adaptedBlockMinutes.lowEnergyOrFocus,
    );
  } else if (highStress) {
    targetBlockMinutes = Math.min(
      targetBlockMinutes,
      ENGINE_CAPACITY_CONFIG.adaptedBlockMinutes.highStressCap,
    );
  }

  targetBlockMinutes = Math.min(
    ENGINE_CAPACITY_CONFIG.focusBlock.maxMinutes,
    Math.max(ENGINE_CAPACITY_CONFIG.focusBlock.minMinutes, targetBlockMinutes),
  );

  const breakMinutes =
    highStress || lowEnergyOrFocus
      ? ENGINE_CAPACITY_CONFIG.breakMinutes.recovery
      : ENGINE_CAPACITY_CONFIG.breakMinutes.standard;

  return {
    preferredFocusMinutes: focusResolved.minutes,
    targetBlockMinutes,
    breakMinutes,
    lowEnergyOrFocus,
    highEnergyAndFocus,
    highStress,
    checkinStatus,
    checkinFallbackLabel,
    checkinDateUsed,
  };
}

function getTaskTargetBlockMinutes(
  task: EngineTaskInput,
  capacity: EngineCapacityProfile,
): number {
  let block = capacity.targetBlockMinutes;

  if (
    task.difficulty === "hard" &&
    !capacity.highEnergyAndFocus &&
    !capacity.lowEnergyOrFocus
  ) {
    block = Math.min(
      block,
      ENGINE_CAPACITY_CONFIG.adaptedBlockMinutes.hardTaskDefaultCap,
    );
  }

  return Math.min(
    ENGINE_CAPACITY_CONFIG.focusBlock.maxMinutes,
    Math.max(ENGINE_CAPACITY_CONFIG.focusBlock.minMinutes, block),
  );
}

export function intersectAvailabilityWithActiveHours(params: {
  availabilityBlocks: EngineAvailabilityInput[];
  planDate: string;
  timezone: string;
  activeHours: { start: string; end: string };
}): {
  usableWindows: InternalWindow[];
  usableSnapshots: UsableWindowSnapshot[];
  outsideActiveHoursMinutes: number;
  availabilityOverlapConflicts: FeasibilityConflict[];
} {
  const { availabilityBlocks, planDate, timezone, activeHours } = params;
  const nextDate = getNextCalendarDate(planDate);

  const dayStartMs = fromZonedTime(
    `${planDate}T00:00:00`,
    timezone,
  ).getTime();
  const dayEndMs = fromZonedTime(
    `${nextDate}T00:00:00`,
    timezone,
  ).getTime();

  const activeStartMs = fromZonedTime(
    `${planDate}T${activeHours.start}:00`,
    timezone,
  ).getTime();
  const activeEndMs = fromZonedTime(
    `${planDate}T${activeHours.end}:00`,
    timezone,
  ).getTime();

  const sortedBlocks = [...availabilityBlocks]
    .map((block) => ({
      ...block,
      startMs: new Date(block.starts_at).getTime(),
      endMs: new Date(block.ends_at).getTime(),
    }))
    .filter(
      (b) =>
        Number.isFinite(b.startMs) &&
        Number.isFinite(b.endMs) &&
        b.endMs > b.startMs,
    )
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs || a.id.localeCompare(b.id));

  // Audit fix A4 (2026-12-07): overlapping availability blocks are merged
  // into usable windows below, so raw block overlap is not a feasibility
  // conflict on the generate path. Previously the merged windows produced a
  // valid draft that was still labelled "infeasible" because of these
  // conflicts. Overlap between schedule items themselves is still detected
  // by checkScheduleFeasibility.
  const availabilityOverlapConflicts: FeasibilityConflict[] = [];

  let outsideActiveHoursMinutes = 0;
  const rawIntersections: InternalWindow[] = [];

  for (const block of sortedBlocks) {
    const dayIntersectionStart = Math.max(block.startMs, dayStartMs);
    const dayIntersectionEnd = Math.min(block.endMs, dayEndMs);
    const dayMinutes =
      dayIntersectionEnd > dayIntersectionStart
        ? Math.floor((dayIntersectionEnd - dayIntersectionStart) / MINUTE_MS)
        : 0;

    const slotStartMs = Math.max(block.startMs, activeStartMs);
    const slotEndMs = Math.min(block.endMs, activeEndMs);
    const activeMinutes =
      slotEndMs > slotStartMs
        ? Math.floor((slotEndMs - slotStartMs) / MINUTE_MS)
        : 0;

    if (dayMinutes > activeMinutes) {
      outsideActiveHoursMinutes += dayMinutes - activeMinutes;
    }

    if (slotEndMs > slotStartMs && activeMinutes > 0) {
      // Align endMs to whole minutes cleanly
      const alignedEndMs = slotStartMs + activeMinutes * MINUTE_MS;
      rawIntersections.push({
        startMs: slotStartMs,
        endMs: alignedEndMs,
        cursorMs: slotStartMs,
        sourceBlockId: block.id,
        label: block.label,
        placedFocusCount: 0,
      });
    }
  }

  // Ensure usableWindows are strictly non-overlapping so generated schedule items can never overlap
  const usableWindows: InternalWindow[] = [];
  for (const candidate of rawIntersections) {
    const prev = usableWindows[usableWindows.length - 1];
    if (!prev) {
      usableWindows.push(candidate);
      continue;
    }
    if (candidate.startMs < prev.endMs) {
      if (candidate.endMs > prev.endMs) {
        const trimmedStart = prev.endMs;
        const trimmedMinutes = Math.floor(
          (candidate.endMs - trimmedStart) / MINUTE_MS,
        );
        if (trimmedMinutes > 0) {
          usableWindows.push({
            ...candidate,
            startMs: trimmedStart,
            cursorMs: trimmedStart,
            endMs: trimmedStart + trimmedMinutes * MINUTE_MS,
          });
        }
      }
    } else {
      usableWindows.push(candidate);
    }
  }

  const usableSnapshots: UsableWindowSnapshot[] = usableWindows.map((w) => ({
    starts_at: new Date(w.startMs).toISOString(),
    ends_at: new Date(w.endMs).toISOString(),
    minutes: Math.floor((w.endMs - w.startMs) / MINUTE_MS),
    source_block_id: w.sourceBlockId,
    label: w.label,
  }));

  return {
    usableWindows,
    usableSnapshots,
    outsideActiveHoursMinutes,
    availabilityOverlapConflicts,
  };
}

/**
 * Planned size of the next focus chunk for a task (audit fix A1, 2026-12-07).
 *
 * PRD 10.6 fixes focus blocks at 25-50 minutes, so the split of the remaining
 * minutes is planned up front: the remainder is divided into
 * `ceil(remaining / target)` near-equal blocks; if that average would fall
 * below the 25-minute minimum, the block count is reduced until every block
 * is at least 25 minutes. The only chunk allowed below 25 minutes is a task
 * whose total remaining work is itself below 25 minutes (single whole block).
 * Examples: 30 with target 25 -> [30]; 60 with target 25 -> [30, 30];
 * 100 with target 30 -> [25, 25, 25, 25].
 */
function planChunkMinutes(
  remainingMinutes: number,
  targetBlockMinutes: number,
): number {
  const minBlock = ENGINE_CAPACITY_CONFIG.focusBlock.minMinutes;

  if (remainingMinutes <= targetBlockMinutes) {
    return remainingMinutes;
  }

  let blockCount = Math.ceil(remainingMinutes / targetBlockMinutes);
  if (remainingMinutes / blockCount < minBlock) {
    blockCount = Math.max(1, Math.floor(remainingMinutes / minBlock));
  }

  const base = Math.floor(remainingMinutes / blockCount);
  const extra = remainingMinutes - base * blockCount;
  return extra > 0 ? base + 1 : base;
}

function computeChunkDuration(
  remainingMinutes: number,
  targetBlockMinutes: number,
  availableForFocusMinutes: number,
): number {
  if (remainingMinutes <= 0 || availableForFocusMinutes <= 0) {
    return 0;
  }

  const minPartial = ENGINE_CAPACITY_CONFIG.focusBlock.minPartialPlacementMinutes;

  // Task fits completely inside a single block in this window
  if (
    remainingMinutes <= availableForFocusMinutes &&
    remainingMinutes <= targetBlockMinutes
  ) {
    return remainingMinutes;
  }

  const planned = planChunkMinutes(remainingMinutes, targetBlockMinutes);

  if (planned <= availableForFocusMinutes) {
    return planned;
  }

  // The window cannot hold the whole planned block. Placing a shortened
  // block is only allowed when it still respects the 25-minute minimum;
  // otherwise the window tail is left empty and placement continues in the
  // next window, so no sub-minimum sliver is ever produced.
  if (availableForFocusMinutes >= Math.min(remainingMinutes, minPartial)) {
    return availableForFocusMinutes;
  }

  return 0;
}

function buildFocusItemReason(params: {
  scored: InternalScoredTask;
  chunkMinutes: number;
  partIndex: number;
  totalParts: number;
  capacity: EngineCapacityProfile;
  isPartialPlacement: boolean;
}): string {
  const {
    scored,
    chunkMinutes,
    partIndex,
    totalParts,
    capacity,
    isPartialPlacement,
  } = params;
  const { task, urgencyLabel } = scored;
  const priorityLabel = ENGINE_PRIORITY_LABELS[task.priority];
  const difficultyLabel = ENGINE_DIFFICULTY_LABELS[task.difficulty];

  const baseReason =
    totalParts > 1
      ? `Bagian ${partIndex} dari ${totalParts} untuk tugas "${task.title}" (${chunkMinutes} menit) karena ${urgencyLabel} dan tingkat kepentingan ${priorityLabel}.`
      : `Tugas "${task.title}" (${chunkMinutes} menit) ditempatkan sesuai urutan prioritas karena ${urgencyLabel} dan tingkat kepentingan ${priorityLabel}.`;

  const notes: string[] = [];

  if (totalParts > 1 || isPartialPlacement) {
    notes.push(
      `Tugas berdurasi ${task.estimated_minutes} menit (tingkat kesulitan ${difficultyLabel}) dipecah menjadi blok ${chunkMinutes} menit agar lebih terkelola.`,
    );
  }

  if (capacity.lowEnergyOrFocus) {
    notes.push(
      "Ukuran blok disesuaikan lebih singkat mengikuti energi atau fokus yang dilaporkan rendah tanpa menghapus tugas prioritas tinggi.",
    );
  } else if (capacity.highStress) {
    notes.push(
      "Ritme blok dan jeda disesuaikan untuk memberi ruang pemulihan saat tingkat stres dilaporkan tinggi.",
    );
  } else if (capacity.checkinStatus === "none") {
    notes.push("Rekomendasi tidak memakai check-in hari ini.");
  } else if (
    capacity.checkinStatus === "historical" &&
    capacity.checkinDateUsed
  ) {
    notes.push(
      `Penyesuaian kapasitas merujuk catatan check-in tanggal ${capacity.checkinDateUsed}.`,
    );
  }

  return notes.length > 0 ? `${baseReason} ${notes.join(" ")}` : baseReason;
}

function buildBreakItemReason(capacity: EngineCapacityProfile, isTrailingRecovery: boolean): string {
  if (capacity.highStress) {
    return isTrailingRecovery
      ? `Jeda pemulihan ${capacity.breakMinutes} menit ditawarkan setelah sesi fokus; tingkat stres yang dilaporkan tinggi sehingga waktu jeda tambahan disarankan.`
      : `Jeda ${capacity.breakMinutes} menit setelah blok fokus; tingkat stres yang dilaporkan tinggi sehingga jeda pemulihan lebih panjang ditawarkan.`;
  }

  if (capacity.lowEnergyOrFocus) {
    return `Jeda ${capacity.breakMinutes} menit untuk menjaga ritme dan memulihkan fokus saat energi atau fokus dilaporkan rendah.`;
  }

  return `Jeda ${capacity.breakMinutes} menit setelah blok fokus untuk menjaga ritme kerja tetap seimbang.`;
}

/**
 * Standalone feasibility checker (PRD Section 10.7) — verifies overlap,
 * availability coverage, capacity deficit, deadline reachability, duration
 * integrity, and empty valid plans. Reusable for S8 edit validation and ENG-T06.
 */
export function checkScheduleFeasibility(params: {
  items: CandidateScheduleCheckItem[];
  tasks: EngineTaskInput[];
  usableWindows: Array<{ starts_at: string; ends_at: string }>;
  outsideActiveHoursMinutes: number;
  availabilityOverlapConflicts?: FeasibilityConflict[];
  unplacedTasks: UnplacedTaskSummary[];
  breakMinutesPerTransition: number;
  timezone: string;
  referenceNowIso: string;
}): PlanFeasibilityReport {
  const {
    items,
    tasks,
    usableWindows,
    outsideActiveHoursMinutes,
    availabilityOverlapConflicts = [],
    unplacedTasks,
    breakMinutesPerTransition,
    timezone,
    referenceNowIso,
  } = params;

  // Audit fix A4 (2026-12-07): availabilityOverlapConflicts is accepted for
  // signature compatibility but no longer seeds the conflict list or the
  // overlap flag: availability windows are merged before this check runs, so
  // only overlaps between schedule items themselves count as conflicts.
  void availabilityOverlapConflicts;
  const conflicts: FeasibilityConflict[] = [];
  const adjustments = new Set<string>();
  let hasOverlapConflict = false;

  // 1. Check item duration integrity & pairwise overlap
  const sortedItems = [...items]
    .map((item, idx) => ({
      ...item,
      idx,
      startMs: new Date(item.starts_at).getTime(),
      endMs: new Date(item.ends_at).getTime(),
    }))
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);

  for (const item of sortedItems) {
    if (
      !Number.isFinite(item.startMs) ||
      !Number.isFinite(item.endMs) ||
      item.endMs <= item.startMs
    ) {
      conflicts.push({
        code: "DURATION_INTEGRITY",
        severity: "error",
        task_id: item.task_id,
        starts_at: item.starts_at,
        ends_at: item.ends_at,
        reason:
          "Item jadwal memiliki rentang waktu tidak valid (waktu selesai harus lebih akhir dari waktu mulai).",
        suggestion: "Perbaiki rentang waktu item agar durasi bernilai positif.",
      });
    }
  }

  for (let i = 0; i < sortedItems.length; i += 1) {
    for (let j = i + 1; j < sortedItems.length; j += 1) {
      const a = sortedItems[i];
      const b = sortedItems[j];
      if (b.startMs < a.endMs && b.endMs > a.startMs) {
        hasOverlapConflict = true;
        const overlapStart = Math.max(a.startMs, b.startMs);
        const overlapEnd = Math.min(a.endMs, b.endMs);
        conflicts.push({
          code: "OVERLAP",
          severity: "error",
          task_id: b.task_id ?? a.task_id,
          starts_at: new Date(overlapStart).toISOString(),
          ends_at: new Date(overlapEnd).toISOString(),
          reason: `Dua kandidat slot bertabrakan pada ${formatTimeRangeLabel(overlapStart, overlapEnd, timezone)}.`,
          suggestion:
            "Geser salah satu item ke blok waktu tersedia lain agar tidak tumpang tindih.",
        });
      }
    }
  }

  // 2. Availability coverage
  const windowRanges = usableWindows.map((w) => ({
    startMs: new Date(w.starts_at).getTime(),
    endMs: new Date(w.ends_at).getTime(),
  }));

  for (const item of sortedItems) {
    const insideWindow = windowRanges.some(
      (w) => item.startMs >= w.startMs && item.endMs <= w.endMs,
    );
    if (!insideWindow) {
      conflicts.push({
        code: "OUTSIDE_AVAILABILITY",
        severity: "error",
        task_id: item.task_id,
        starts_at: item.starts_at,
        ends_at: item.ends_at,
        reason: `Slot ${formatTimeRangeLabel(item.startMs, item.endMs, timezone)} berada di luar irisan Waktu Tersedia dan jam aktif profil.`,
        suggestion:
          "Tambahkan blok Waktu Tersedia atau sesuaikan jam aktif di Pengaturan.",
      });
    }
  }

  // 3. Duration integrity & placed minutes per task
  const placedFocusByTask = new Map<string, number>();
  let placedFocusMinutes = 0;
  let placedBreakMinutes = 0;

  for (const item of sortedItems) {
    const mins = Math.max(
      0,
      Math.round((item.endMs - item.startMs) / MINUTE_MS),
    );
    if (item.item_type === "break") {
      placedBreakMinutes += mins;
    } else {
      placedFocusMinutes += mins;
      if (item.task_id) {
        placedFocusByTask.set(
          item.task_id,
          (placedFocusByTask.get(item.task_id) ?? 0) + mins,
        );
      }
    }
  }

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const unplacedMap = new Map(unplacedTasks.map((u) => [u.task_id, u]));

  for (const task of tasks) {
    const placed = placedFocusByTask.get(task.id) ?? 0;
    const unplaced = unplacedMap.get(task.id)?.unplaced_minutes ?? 0;
    if (placed > task.estimated_minutes || placed + unplaced !== task.estimated_minutes) {
      conflicts.push({
        code: "DURATION_INTEGRITY",
        severity: "error",
        task_id: task.id,
        reason: `Integritas durasi tugas "${task.title}" tidak konsisten (terjadwal ${placed} menit, belum terjadwal ${unplaced} menit dari estimasi ${task.estimated_minutes} menit).`,
        suggestion:
          "Jalankan ulang penyusunan rencana atau periksa estimasi durasi tugas.",
      });
    }
  }

  // 4. Deadline reachability
  const referenceNowMs = new Date(referenceNowIso).getTime();
  const flaggedDeadlineTasks = new Set<string>();

  for (const item of sortedItems) {
    if (item.item_type !== "focus" || !item.task_id) continue;
    const task = taskMap.get(item.task_id);
    if (!task) continue;
    const deadlineMs = new Date(task.deadline_at).getTime();
    if (item.endMs > deadlineMs && !flaggedDeadlineTasks.has(task.id)) {
      flaggedDeadlineTasks.add(task.id);
      conflicts.push({
        code: "DEADLINE_UNREACHABLE",
        severity: "warning",
        task_id: task.id,
        starts_at: item.starts_at,
        ends_at: item.ends_at,
        reason: `Slot untuk "${task.title}" berakhir setelah tenggat (${formatDeadlineLabel(task.deadline_at, timezone)}). Tugas ini berisiko terlambat.`,
        suggestion:
          "Tambahkan slot waktu lebih awal, pecah target pengerjaan, atau sesuaikan tenggat tugas.",
      });
      adjustments.add(
        "Tambahkan blok Waktu Tersedia lebih awal untuk tugas yang tenggatnya mendekat.",
      );
    }
  }

  for (const unplaced of unplacedTasks) {
    const deadlineMs = new Date(unplaced.deadline_at).getTime();
    if (deadlineMs <= referenceNowMs && !flaggedDeadlineTasks.has(unplaced.task_id)) {
      flaggedDeadlineTasks.add(unplaced.task_id);
      conflicts.push({
        code: "DEADLINE_UNREACHABLE",
        severity: "warning",
        task_id: unplaced.task_id,
        reason: `Tenggat tugas "${unplaced.title}" (${formatDeadlineLabel(unplaced.deadline_at, timezone)}) sudah lewat dan belum mendapat slot waktu.`,
        suggestion:
          "Prioritaskan ruang waktu baru atau perbarui tenggat tugas jika perlu dijadwalkan ulang.",
      });
    }
  }

  // 5. Capacity deficit
  const totalTaskMinutes = tasks.reduce(
    (acc, task) => acc + task.estimated_minutes,
    0,
  );
  const totalUsableMinutes = windowRanges.reduce(
    (acc, w) => acc + Math.max(0, Math.floor((w.endMs - w.startMs) / MINUTE_MS)),
    0,
  );

  const totalUnplacedMinutes = unplacedTasks.reduce(
    (acc, u) => acc + u.unplaced_minutes,
    0,
  );
  const extraTransitionsNeeded =
    unplacedTasks.length > 0 ? Math.max(0, unplacedTasks.length) : 0;
  const estimatedNeededBreakMinutes =
    placedBreakMinutes + extraTransitionsNeeded * breakMinutesPerTransition;

  const deficitMinutes =
    totalUnplacedMinutes > 0
      ? Math.max(
          totalUnplacedMinutes,
          totalTaskMinutes + estimatedNeededBreakMinutes - totalUsableMinutes,
        )
      : 0;

  if (unplacedTasks.length > 0 && deficitMinutes > 0) {
    const unplacedTitles = unplacedTasks
      .map((u) => `"${u.title}" (${u.unplaced_minutes} menit)`)
      .join(", ");
    conflicts.push({
      code: "CAPACITY_DEFICIT",
      severity: "warning",
      reason: `Terdapat defisit kapasitas sekitar ${deficitMinutes} menit (total kebutuhan tugas ${totalTaskMinutes} menit, waktu tersedia ${totalUsableMinutes} menit). Tugas yang belum tertampung penuh: ${unplacedTitles}.`,
      suggestion:
        "Perpanjang blok Waktu Tersedia, kurangi beban tugas hari ini, atau jadwalkan sebagian tugas ke hari lain.",
    });
    adjustments.add(
      `Tambah Waktu Tersedia minimal ${deficitMinutes} menit agar seluruh tugas tertampung.`,
    );
    adjustments.add(
      "Pilih tugas prioritas utama terlebih dahulu dan pindahkan sisanya ke tanggal berikutnya.",
    );
  }

  if (outsideActiveHoursMinutes > 0) {
    adjustments.add(
      `Ada ${outsideActiveHoursMinutes} menit blok Waktu Tersedia di luar jam aktif profil yang tidak dipakai.`,
    );
  }

  // 6. Empty valid plan check
  const focusItemsCount = sortedItems.filter(
    (item) => item.item_type !== "break",
  ).length;
  if (focusItemsCount === 0) {
    conflicts.push({
      code: "EMPTY_VALID_PLAN",
      severity: "error",
      reason:
        "Tidak ada satu pun blok tugas yang dapat ditempatkan secara valid pada slot waktu tersedia.",
      suggestion:
        "Tambahkan blok Waktu Tersedia minimal 25 menit yang berada di dalam jam aktif profil.",
    });
  }

  let status: FeasibilityStatus = "feasible";
  if (focusItemsCount === 0 || hasOverlapConflict) {
    status = "infeasible";
  } else if (
    unplacedTasks.length > 0 ||
    conflicts.some((c) => c.code === "DEADLINE_UNREACHABLE")
  ) {
    status = "partial";
  }

  return {
    status,
    total_task_minutes: totalTaskMinutes,
    total_usable_minutes: totalUsableMinutes,
    placed_focus_minutes: placedFocusMinutes,
    placed_break_minutes: placedBreakMinutes,
    deficit_minutes: deficitMinutes,
    outside_active_hours_minutes: outsideActiveHoursMinutes,
    has_overlap_conflict: hasOverlapConflict,
    unplaced_tasks: unplacedTasks,
    conflicts,
    adjustments: Array.from(adjustments),
  };
}

/**
 * Pure deterministic rule-based Recommendation Engine (PRD Section 10).
 * Given identical inputs (including referenceNowIso), produces identical ordering,
 * slot boundaries, and explanations.
 */
export function runRecommendationEngine(
  input: RecommendationEngineInput,
): EngineRunResult {
  if (!isValidCalendarDate(input.planDate)) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Tanggal rencana tidak valid.",
      fieldErrors: { plan_date: "Format tanggal rencana harus YYYY-MM-DD yang valid." },
    };
  }

  const refDate = new Date(input.referenceNowIso);
  if (Number.isNaN(refDate.getTime())) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Timestamp referensi tidak valid.",
    };
  }

  const tzResolved = resolveEngineTimezone(input.profile?.timezone);
  const focusResolved = resolveEngineFocusPreference(
    input.profile?.focus_preference,
  );
  const activeHoursResolved = resolveEngineActiveHours(
    input.profile?.active_hours,
  );

  // Step 1 & 2: Collect & Validate active tasks
  const activeTasks = input.tasks.filter(
    (t) =>
      (t.status === "todo" || t.status === "in_progress") &&
      t.archived_at === null,
  );

  for (const task of activeTasks) {
    if (
      !Number.isInteger(task.estimated_minutes) ||
      task.estimated_minutes <= 0 ||
      Number.isNaN(new Date(task.deadline_at).getTime()) ||
      Number.isNaN(new Date(task.created_at).getTime())
    ) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: `Data tugas "${task.title}" memiliki estimasi durasi atau tanggal yang tidak valid.`,
      };
    }
  }

  if (activeTasks.length === 0) {
    return {
      ok: false,
      code: "INSUFFICIENT_INPUT",
      message:
        "Belum ada tugas aktif yang perlu dijadwalkan. Tambahkan atau aktifkan tugas terlebih dahulu.",
    };
  }

  // Step 3 & 5 (part 1): Fallback & Capacity adaptation
  const capacity = deriveCapacityProfile(
    input.profile,
    input.checkin,
    input.planDate,
    input.referenceNowIso,
  );

  // Step 4: Analyze urgency & priority, then sort deterministically.
  // Audit fix C1 (owner decision, 2026-12-07): urgency is measured from the
  // start of plan_date in the profile timezone, not from the generation
  // instant, so a plan generated days ahead scores deadlines relative to
  // the day being planned.
  const scoreReferenceIso = fromZonedTime(
    `${input.planDate}T00:00:00`,
    tzResolved.timezone,
  ).toISOString();
  const scoredUnsorted = activeTasks.map((task) => {
    const suggestedBlock = getTaskTargetBlockMinutes(task, capacity);
    return calculateTaskScore(task, scoreReferenceIso, suggestedBlock);
  });
  const rankedTasks = sortScoredTasks(scoredUnsorted);

  // Step 6a: Intersect availability blocks with profile active_hours for planDate
  const {
    usableWindows,
    usableSnapshots,
    outsideActiveHoursMinutes,
    availabilityOverlapConflicts,
  } = intersectAvailabilityWithActiveHours({
    availabilityBlocks: input.availabilityBlocks,
    planDate: input.planDate,
    timezone: tzResolved.timezone,
    activeHours: activeHoursResolved.activeHours,
  });

  const buildSnapshot = (
    feasibility: PlanFeasibilityReport,
  ): PlanInputSnapshot => ({
    engine_version: ENGINE_VERSION,
    plan_date: input.planDate,
    reference_now: input.referenceNowIso,
    score_reference_at: scoreReferenceIso,
    profile: {
      timezone: tzResolved.timezone,
      timezone_fallback_used: tzResolved.fallbackUsed,
      focus_preference: focusResolved.minutes,
      focus_preference_fallback_used: focusResolved.fallbackUsed,
      active_hours: activeHoursResolved.activeHours,
      active_hours_fallback_used: activeHoursResolved.fallbackUsed,
    },
    checkin: {
      status: capacity.checkinStatus,
      checkin_id: input.checkin?.id ?? null,
      local_date: input.checkin?.local_date ?? null,
      mood: input.checkin?.mood ?? null,
      energy: input.checkin?.energy ?? null,
      stress: input.checkin?.stress ?? null,
      focus: input.checkin?.focus ?? null,
      sleep_minutes_ignored:
        input.checkin === null || input.checkin.sleep_minutes === null,
      fallback_label: capacity.checkinFallbackLabel,
    },
    tasks: rankedTasks.map(({ task }) => ({
      id: task.id,
      title: task.title,
      deadline_at: task.deadline_at,
      estimated_minutes: task.estimated_minutes,
      difficulty: task.difficulty,
      priority: task.priority,
      category: task.category,
      status: task.status,
      created_at: task.created_at,
    })),
    availability_blocks: input.availabilityBlocks.map((b) => ({
      id: b.id,
      starts_at: b.starts_at,
      ends_at: b.ends_at,
      label: b.label,
      source: b.source,
    })),
    usable_windows: usableSnapshots,
    accepted_plan_context: input.acceptedPlan
      ? {
          id: input.acceptedPlan.id,
          plan_date: input.acceptedPlan.plan_date,
          version: input.acceptedPlan.version,
          accepted_at: input.acceptedPlan.accepted_at,
        }
      : null,
    feasibility,
  });

  if (usableWindows.length === 0) {
    const emptyUnplaced: UnplacedTaskSummary[] = rankedTasks.map(({ task }) => ({
      task_id: task.id,
      title: task.title,
      estimated_minutes: task.estimated_minutes,
      placed_minutes: 0,
      unplaced_minutes: task.estimated_minutes,
      deadline_at: task.deadline_at,
      reason:
        "Tidak ada slot waktu tersedia yang beririsan dengan jam aktif pada tanggal rencana ini.",
    }));

    const infeasibleReport = checkScheduleFeasibility({
      items: [],
      tasks: activeTasks,
      usableWindows: [],
      outsideActiveHoursMinutes,
      availabilityOverlapConflicts,
      unplacedTasks: emptyUnplaced,
      breakMinutesPerTransition: capacity.breakMinutes,
      timezone: tzResolved.timezone,
      referenceNowIso: input.referenceNowIso,
    });

    return {
      ok: false,
      code: "INSUFFICIENT_INPUT",
      message:
        "Tidak ada blok waktu tersedia yang beririsan dengan jam aktif pada tanggal rencana ini. Tambahkan atau perbarui Waktu Tersedia di Pengaturan.",
      snapshot: buildSnapshot(infeasibleReport),
      internalScores: rankedTasks,
    };
  }

  // Step 6b: Schedule tasks chronologically across usable windows
  const placementStates: TaskPlacementState[] = rankedTasks.map((scored) => ({
    scored,
    targetBlockMinutes: scored.suggestedBlockMinutes,
    remainingMinutes: scored.task.estimated_minutes,
    placedMinutes: 0,
    draftItems: [],
  }));

  for (const state of placementStates) {
    for (let wIdx = 0; wIdx < usableWindows.length; wIdx += 1) {
      if (state.remainingMinutes <= 0) break;

      const win = usableWindows[wIdx];
      while (state.remainingMinutes > 0) {
        const freeMinutes = Math.floor((win.endMs - win.cursorMs) / MINUTE_MS);
        const needsBreakBefore = win.placedFocusCount > 0;
        const breakCost = needsBreakBefore ? capacity.breakMinutes : 0;
        const availableForFocus = freeMinutes - breakCost;

        if (availableForFocus <= 0) break;

        const chunkMinutes = computeChunkDuration(
          state.remainingMinutes,
          state.targetBlockMinutes,
          availableForFocus,
        );

        if (chunkMinutes <= 0) break;

        let breakStartMs: number | undefined;
        let breakEndMs: number | undefined;
        if (needsBreakBefore) {
          breakStartMs = win.cursorMs;
          breakEndMs = win.cursorMs + capacity.breakMinutes * MINUTE_MS;
          win.cursorMs = breakEndMs;
        }

        const focusStartMs = win.cursorMs;
        const focusEndMs = focusStartMs + chunkMinutes * MINUTE_MS;
        win.cursorMs = focusEndMs;
        win.placedFocusCount += 1;

        state.remainingMinutes -= chunkMinutes;
        state.placedMinutes += chunkMinutes;
        state.draftItems.push({
          windowIndex: wIdx,
          startMs: focusStartMs,
          endMs: focusEndMs,
          minutes: chunkMinutes,
          hasBreakBefore: needsBreakBefore,
          breakStartMs,
          breakEndMs,
        });
      }
    }
  }

  // Step 6c: Build schedule_items with explanations
  const rawScheduleItems: Array<EngineScheduleItemDraft & { sortStartMs: number }> = [];

  for (const state of placementStates) {
    const totalParts = state.draftItems.length;
    const isPartialPlacement = state.remainingMinutes > 0;

    state.draftItems.forEach((chunk, index) => {
      if (chunk.hasBreakBefore && chunk.breakStartMs !== undefined && chunk.breakEndMs !== undefined) {
        rawScheduleItems.push({
          sortStartMs: chunk.breakStartMs,
          task_id: null,
          starts_at: new Date(chunk.breakStartMs).toISOString(),
          ends_at: new Date(chunk.breakEndMs).toISOString(),
          item_type: "break",
          status: "pending",
          reason: buildBreakItemReason(capacity, false),
        });
      }

      rawScheduleItems.push({
        sortStartMs: chunk.startMs,
        task_id: state.scored.task.id,
        starts_at: new Date(chunk.startMs).toISOString(),
        ends_at: new Date(chunk.endMs).toISOString(),
        item_type: "focus",
        status: "pending",
        reason: buildFocusItemReason({
          scored: state.scored,
          chunkMinutes: chunk.minutes,
          partIndex: index + 1,
          totalParts,
          capacity,
          isPartialPlacement,
        }),
      });
    });
  }

  // Trailing recovery break for high stress when a window has a single focus block and spare room
  if (capacity.highStress) {
    for (const win of usableWindows) {
      const remainingMinutes = Math.floor((win.endMs - win.cursorMs) / MINUTE_MS);
      if (
        win.placedFocusCount === 1 &&
        remainingMinutes >= capacity.breakMinutes
      ) {
        const breakStartMs = win.cursorMs;
        const breakEndMs = breakStartMs + capacity.breakMinutes * MINUTE_MS;
        win.cursorMs = breakEndMs;
        rawScheduleItems.push({
          sortStartMs: breakStartMs,
          task_id: null,
          starts_at: new Date(breakStartMs).toISOString(),
          ends_at: new Date(breakEndMs).toISOString(),
          item_type: "break",
          status: "pending",
          reason: buildBreakItemReason(capacity, true),
        });
      }
    }
  }

  const orderedItems: EngineScheduleItemDraft[] = rawScheduleItems
    .sort((a, b) => a.sortStartMs - b.sortStartMs)
    .map((entry) => ({
      task_id: entry.task_id,
      starts_at: entry.starts_at,
      ends_at: entry.ends_at,
      item_type: entry.item_type,
      status: entry.status,
      reason: entry.reason,
    }));

  // Step 7: Build unplaced tasks & run feasibility checker
  const unplacedTasks: UnplacedTaskSummary[] = placementStates
    .filter((state) => state.remainingMinutes > 0)
    .map((state) => {
      const { task } = state.scored;
      const reason =
        state.placedMinutes > 0
          ? `Baru ${state.placedMinutes} dari ${task.estimated_minutes} menit dapat ditempatkan; sisa ${state.remainingMinutes} menit belum tertampung karena keterbatasan blok waktu tersedia.`
          : `Tugas "${task.title}" (${task.estimated_minutes} menit) belum mendapat slot karena kapasitas waktu tersedia tidak mencukupi blok fokus minimum (${ENGINE_CAPACITY_CONFIG.focusBlock.minPartialPlacementMinutes} menit).`;

      return {
        task_id: task.id,
        title: task.title,
        estimated_minutes: task.estimated_minutes,
        placed_minutes: state.placedMinutes,
        unplaced_minutes: state.remainingMinutes,
        deadline_at: task.deadline_at,
        reason,
      };
    });

  const feasibility = checkScheduleFeasibility({
    items: orderedItems,
    tasks: activeTasks,
    usableWindows: usableSnapshots,
    outsideActiveHoursMinutes,
    availabilityOverlapConflicts,
    unplacedTasks,
    breakMinutesPerTransition: capacity.breakMinutes,
    timezone: tzResolved.timezone,
    referenceNowIso: input.referenceNowIso,
  });

  const snapshot = buildSnapshot(feasibility);
  const focusCount = orderedItems.filter((i) => i.item_type !== "break").length;

  return {
    ok: true,
    planStatus: focusCount === 0 ? "failed" : "draft",
    items: orderedItems,
    snapshot,
    capacity,
    internalScores: rankedTasks,
  };
}
