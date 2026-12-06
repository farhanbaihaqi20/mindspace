export type MoodLevel =
  | "very_low"
  | "low"
  | "neutral"
  | "good"
  | "very_good";

export type TaskDifficulty = "easy" | "medium" | "hard";

export type TaskPriority = "low" | "normal" | "high" | "urgent";

export type TaskCategory = "academic" | "organization" | "personal" | "other";

export type TaskStatus = "todo" | "in_progress" | "completed" | "cancelled";

export type SchedulePlanStatus =
  | "draft"
  | "accepted"
  | "rejected"
  | "superseded"
  | "failed";

export type ScheduleItemType = "focus" | "break" | "general";

export type ScheduleItemStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "skipped"
  | "rescheduled";

export type FocusSessionStatus =
  | "ready"
  | "running"
  | "paused"
  | "completed"
  | "cancelled"
  | "interrupted";

export type FocusPhase = "focus" | "break";

export type DigitalCategory =
  | "academic"
  | "social_media"
  | "entertainment"
  | "communication"
  | "other";

export type InsightStatus =
  | "queued"
  | "generating"
  | "ready"
  | "insufficient_data"
  | "failed"
  | "stale";

export type ResourceStatus =
  | "draft"
  | "published"
  | "archived"
  | "needs_review";

export type ActiveHours = {
  start: string;
  end: string;
};

export type ProfileRow = {
  id: string;
  display_name: string | null;
  timezone: string;
  focus_preference: number | null;
  active_hours: ActiveHours | null;
  onboarding_completed: boolean;
  consent_data_processing: boolean | null;
  consent_data_processing_at: string | null;
  consent_notifications: boolean | null;
  consent_notifications_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DailyCheckinRow = {
  id: string;
  user_id: string;
  local_date: string;
  mood: MoodLevel | null;
  energy: number | null;
  stress: number | null;
  focus: number | null;
  sleep_minutes: number | null;
  created_at: string;
  updated_at: string;
};

export type TaskRow = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  deadline_at: string;
  estimated_minutes: number;
  difficulty: TaskDifficulty;
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  completed_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AvailabilityBlockRow = {
  id: string;
  user_id: string;
  starts_at: string;
  ends_at: string;
  label: string | null;
  source: string | null;
  created_at: string;
  updated_at: string;
};

export type SchedulePlanRow = {
  id: string;
  user_id: string;
  plan_date: string;
  version: number;
  status: SchedulePlanStatus;
  input_snapshot: Record<string, unknown>;
  generated_at: string;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ScheduleItemRow = {
  id: string;
  plan_id: string;
  task_id: string | null;
  starts_at: string;
  ends_at: string;
  item_type: ScheduleItemType;
  status: ScheduleItemStatus;
  reason: string;
  created_at: string;
  updated_at: string;
};

export type FocusSessionRow = {
  id: string;
  user_id: string;
  task_id: string | null;
  plan_item_id: string | null;
  status: FocusSessionStatus;
  phase: FocusPhase;
  started_at: string | null;
  ended_at: string | null;
  planned_seconds: number;
  actual_seconds: number;
  paused_seconds: number;
  created_at: string;
  updated_at: string;
};

export type DigitalActivityLogRow = {
  id: string;
  user_id: string;
  local_date: string;
  category: DigitalCategory;
  duration_minutes: number;
  note: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type InsightReportRow = {
  id: string;
  user_id: string;
  period_start: string;
  period_end: string;
  status: InsightStatus;
  metrics_json: Record<string, unknown>;
  insights_json: Record<string, unknown>;
  generated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ResourceRow = {
  id: string;
  title: string;
  category: string;
  body: string;
  official_url: string | null;
  verified_at: string | null;
  status: ResourceStatus;
  owner_label: string;
  created_at: string;
  updated_at: string;
};
