import type {
  ActiveHours,
  AvailabilityBlockRow,
  DailyCheckinRow,
  MoodLevel,
  ProfileRow,
  ScheduleItemRow,
  ScheduleItemType,
  SchedulePlanRow,
  TaskCategory,
  TaskDifficulty,
  TaskPriority,
  TaskRow,
  TaskStatus,
} from "@/types/database";

export type CheckinSnapshotStatus =
  | "none"
  | "current"
  | "historical"
  | "partial_empty";

export type FeasibilityStatus = "feasible" | "partial" | "infeasible";

export type FeasibilityConflictCode =
  | "CAPACITY_DEFICIT"
  | "DEADLINE_UNREACHABLE"
  | "OVERLAP"
  | "OUTSIDE_AVAILABILITY"
  | "DURATION_INTEGRITY"
  | "EMPTY_VALID_PLAN";

export type FeasibilityConflict = {
  code: FeasibilityConflictCode;
  severity: "warning" | "error";
  task_id?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  reason: string;
  suggestion: string;
};

export type UnplacedTaskSummary = {
  task_id: string;
  title: string;
  estimated_minutes: number;
  placed_minutes: number;
  unplaced_minutes: number;
  deadline_at: string;
  reason: string;
};

export type UsableWindowSnapshot = {
  starts_at: string;
  ends_at: string;
  minutes: number;
  source_block_id: string;
  label: string | null;
};

export type PlanFeasibilityReport = {
  status: FeasibilityStatus;
  total_task_minutes: number;
  total_usable_minutes: number;
  placed_focus_minutes: number;
  placed_break_minutes: number;
  deficit_minutes: number;
  outside_active_hours_minutes: number;
  has_overlap_conflict: boolean;
  unplaced_tasks: UnplacedTaskSummary[];
  conflicts: FeasibilityConflict[];
  adjustments: string[];
};

export type PlanInputSnapshot = {
  engine_version: string;
  plan_date: string;
  reference_now: string;
  /**
   * Instant used as the reference point for urgency scoring: the start of
   * `plan_date` in the profile timezone (owner decision C1, 2026-12-07).
   * Optional because snapshots written before the fix do not carry it.
   */
  score_reference_at?: string;
  profile: {
    timezone: string;
    timezone_fallback_used: boolean;
    focus_preference: number;
    focus_preference_fallback_used: boolean;
    active_hours: ActiveHours;
    active_hours_fallback_used: boolean;
  };
  checkin: {
    status: CheckinSnapshotStatus;
    checkin_id: string | null;
    local_date: string | null;
    mood: MoodLevel | null;
    energy: number | null;
    stress: number | null;
    focus: number | null;
    sleep_minutes_ignored: boolean;
    fallback_label: string;
  };
  tasks: Array<{
    id: string;
    title: string;
    deadline_at: string;
    estimated_minutes: number;
    difficulty: TaskDifficulty;
    priority: TaskPriority;
    category: TaskCategory;
    status: TaskStatus;
    created_at: string;
  }>;
  availability_blocks: Array<{
    id: string;
    starts_at: string;
    ends_at: string;
    label: string | null;
    source: string | null;
  }>;
  usable_windows: UsableWindowSnapshot[];
  accepted_plan_context: {
    id: string;
    plan_date: string;
    version: number;
    accepted_at: string | null;
  } | null;
  feasibility: PlanFeasibilityReport;
  stale?: boolean;
  stale_at?: string;
  stale_reason?: string;
};

export type EngineTaskInput = Pick<
  TaskRow,
  | "id"
  | "title"
  | "deadline_at"
  | "estimated_minutes"
  | "difficulty"
  | "priority"
  | "category"
  | "status"
  | "archived_at"
  | "created_at"
>;

export type EngineAvailabilityInput = Pick<
  AvailabilityBlockRow,
  "id" | "starts_at" | "ends_at" | "label" | "source"
>;

export type EngineCheckinInput = Pick<
  DailyCheckinRow,
  "id" | "local_date" | "mood" | "energy" | "stress" | "focus" | "sleep_minutes"
>;

export type EngineProfileInput = Pick<
  ProfileRow,
  "timezone" | "focus_preference" | "active_hours"
>;

export type EngineAcceptedPlanInput = Pick<
  SchedulePlanRow,
  "id" | "plan_date" | "version" | "accepted_at"
>;

export type RecommendationEngineInput = {
  planDate: string;
  referenceNowIso: string;
  profile: EngineProfileInput | null;
  checkin: EngineCheckinInput | null;
  tasks: EngineTaskInput[];
  availabilityBlocks: EngineAvailabilityInput[];
  acceptedPlan: EngineAcceptedPlanInput | null;
};

/**
 * Strictly internal scoring breakdown — must never be persisted to UI-facing
 * reasons or returned to browser UI components.
 */
export type InternalScoredTask = {
  task: EngineTaskInput;
  urgencyScore: number;
  priorityScore: number;
  baseScore: number;
  hoursUntilDeadline: number;
  urgencyLabel: string;
  suggestedBlockMinutes: number;
};

export type EngineScheduleItemDraft = {
  task_id: string | null;
  starts_at: string;
  ends_at: string;
  item_type: ScheduleItemType;
  status: "pending";
  reason: string;
};

export type EngineCapacityProfile = {
  preferredFocusMinutes: number;
  targetBlockMinutes: number;
  breakMinutes: number;
  lowEnergyOrFocus: boolean;
  highEnergyAndFocus: boolean;
  highStress: boolean;
  checkinStatus: CheckinSnapshotStatus;
  checkinFallbackLabel: string;
  checkinDateUsed: string | null;
};

export type EngineRunResult =
  | {
      ok: true;
      planStatus: "draft" | "failed";
      items: EngineScheduleItemDraft[];
      snapshot: PlanInputSnapshot;
      capacity: EngineCapacityProfile;
      /** Internal diagnostics for server tests/reports only (never sent to UI). */
      internalScores: InternalScoredTask[];
    }
  | {
      ok: false;
      code: "VALIDATION_ERROR" | "INSUFFICIENT_INPUT" | "ENGINE_FAILED";
      message: string;
      fieldErrors?: Record<string, string>;
      snapshot?: PlanInputSnapshot;
      internalScores?: InternalScoredTask[];
    };

export type CandidateScheduleCheckItem = {
  id?: string;
  task_id: string | null;
  starts_at: string;
  ends_at: string;
  item_type: ScheduleItemType;
};

export type GeneratedPlanSummary = {
  plan: SchedulePlanRow;
  items: ScheduleItemRow[];
  feasibility: PlanFeasibilityReport;
  checkinFallbackLabel: string;
  checkinStatus: CheckinSnapshotStatus;
  checkinDateUsed: string | null;
};
