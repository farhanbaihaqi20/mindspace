-- MindSpace / Campus Rhythm — Slice S1: Canonical Schema, Enums, Constraints, Indexes, and RLS
-- Sources: docs/PRD.md (Section 11 & Section 20), docs/Framework_and_States.md (Section 5, 9, 10, 11)

-- =============================================================================
-- 1. ENUMS
-- =============================================================================

CREATE TYPE public.mood_level AS ENUM (
  'very_low',
  'low',
  'neutral',
  'good',
  'very_good'
);

CREATE TYPE public.task_difficulty AS ENUM (
  'easy',
  'medium',
  'hard'
);

CREATE TYPE public.task_priority AS ENUM (
  'low',
  'normal',
  'high',
  'urgent'
);

CREATE TYPE public.task_category AS ENUM (
  'academic',
  'organization',
  'personal',
  'other'
);

CREATE TYPE public.task_status AS ENUM (
  'todo',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TYPE public.schedule_plan_status AS ENUM (
  'draft',
  'accepted',
  'rejected',
  'superseded',
  'failed'
);

CREATE TYPE public.schedule_item_type AS ENUM (
  'focus',
  'break',
  'general'
);

CREATE TYPE public.schedule_item_status AS ENUM (
  'pending',
  'in_progress',
  'completed',
  'skipped',
  'rescheduled'
);

CREATE TYPE public.focus_session_status AS ENUM (
  'ready',
  'running',
  'paused',
  'completed',
  'cancelled',
  'interrupted'
);

CREATE TYPE public.focus_phase AS ENUM (
  'focus',
  'break'
);

CREATE TYPE public.digital_category AS ENUM (
  'academic',
  'social_media',
  'entertainment',
  'communication',
  'other'
);

CREATE TYPE public.insight_status AS ENUM (
  'queued',
  'generating',
  'ready',
  'insufficient_data',
  'failed',
  'stale'
);

CREATE TYPE public.resource_status AS ENUM (
  'draft',
  'published',
  'archived',
  'needs_review'
);

-- =============================================================================
-- 2. HELPER FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- Validates active_hours JSON shape: {"start":"HH:mm","end":"HH:mm"} with end > start
CREATE OR REPLACE FUNCTION public.is_valid_active_hours(val jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT
    jsonb_typeof(val) = 'object'
    AND (val ? 'start')
    AND (val ? 'end')
    AND (SELECT count(*) FROM jsonb_object_keys(val)) = 2
    AND jsonb_typeof(val -> 'start') = 'string'
    AND jsonb_typeof(val -> 'end') = 'string'
    AND (val ->> 'start') ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'
    AND (val ->> 'end') ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'
    AND (val ->> 'end')::time > (val ->> 'start')::time;
$$;

-- =============================================================================
-- 3. TABLES
-- =============================================================================

-- 3.1 profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(btrim(display_name)) > 0),
  timezone text NOT NULL DEFAULT 'Asia/Jakarta' CHECK (char_length(btrim(timezone)) > 0),
  focus_preference integer CHECK (focus_preference IS NULL OR focus_preference > 0),
  active_hours jsonb CHECK (active_hours IS NULL OR public.is_valid_active_hours(active_hours)),
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 3.2 daily_checkins (unique per user_id + local_date)
CREATE TABLE public.daily_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date date NOT NULL,
  mood public.mood_level,
  energy smallint CHECK (energy IS NULL OR energy BETWEEN 1 AND 5),
  stress smallint CHECK (stress IS NULL OR stress BETWEEN 1 AND 5),
  focus smallint CHECK (focus IS NULL OR focus BETWEEN 1 AND 5),
  sleep_minutes integer CHECK (sleep_minutes IS NULL OR sleep_minutes >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT daily_checkins_user_local_date_unique UNIQUE (user_id, local_date)
);

-- 3.3 tasks
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) > 0),
  description text,
  deadline_at timestamptz NOT NULL,
  estimated_minutes integer NOT NULL CHECK (estimated_minutes > 0),
  difficulty public.task_difficulty NOT NULL DEFAULT 'medium',
  priority public.task_priority NOT NULL DEFAULT 'normal',
  category public.task_category NOT NULL DEFAULT 'other',
  status public.task_status NOT NULL DEFAULT 'todo',
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT tasks_completed_at_required CHECK (
    status <> 'completed' OR completed_at IS NOT NULL
  )
);

-- 3.4 availability_blocks
CREATE TABLE public.availability_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  label text,
  source text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT availability_blocks_end_after_start CHECK (ends_at > starts_at)
);

-- 3.5 schedule_plans
CREATE TABLE public.schedule_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_date date NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  status public.schedule_plan_status NOT NULL DEFAULT 'draft',
  input_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  generated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT schedule_plans_user_date_version_unique UNIQUE (user_id, plan_date, version),
  CONSTRAINT schedule_plans_accepted_at_required CHECK (
    status <> 'accepted' OR accepted_at IS NOT NULL
  )
);

-- 3.6 schedule_items (ownership proven via parent schedule_plans)
CREATE TABLE public.schedule_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.schedule_plans(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  item_type public.schedule_item_type NOT NULL,
  status public.schedule_item_status NOT NULL DEFAULT 'pending',
  reason text NOT NULL CHECK (char_length(btrim(reason)) > 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT schedule_items_end_after_start CHECK (ends_at > starts_at)
);

-- 3.7 focus_sessions
CREATE TABLE public.focus_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  plan_item_id uuid REFERENCES public.schedule_items(id) ON DELETE SET NULL,
  status public.focus_session_status NOT NULL DEFAULT 'ready',
  phase public.focus_phase NOT NULL DEFAULT 'focus',
  started_at timestamptz,
  ended_at timestamptz,
  planned_seconds integer NOT NULL CHECK (planned_seconds >= 0),
  actual_seconds integer NOT NULL DEFAULT 0 CHECK (actual_seconds >= 0),
  paused_seconds integer NOT NULL DEFAULT 0 CHECK (paused_seconds >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT focus_sessions_ended_after_started CHECK (
    ended_at IS NULL OR started_at IS NULL OR ended_at >= started_at
  )
);

-- 3.8 digital_activity_logs
CREATE TABLE public.digital_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date date NOT NULL,
  category public.digital_category NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes >= 0),
  note text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 3.9 insight_reports
CREATE TABLE public.insight_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  status public.insight_status NOT NULL DEFAULT 'queued',
  metrics_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  insights_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  generated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT insight_reports_period_valid CHECK (period_end >= period_start)
);

-- 3.10 resources (verified content catalog, unlinked to personal user records)
CREATE TABLE public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) > 0),
  category text NOT NULL CHECK (char_length(btrim(category)) > 0),
  body text NOT NULL CHECK (char_length(btrim(body)) > 0),
  official_url text,
  verified_at timestamptz,
  status public.resource_status NOT NULL DEFAULT 'draft',
  owner_label text NOT NULL CHECK (char_length(btrim(owner_label)) > 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT resources_published_requires_verified CHECK (
    status <> 'published' OR verified_at IS NOT NULL
  )
);

-- =============================================================================
-- 4. INDEXES (PRD Section 11.4)
-- =============================================================================

CREATE INDEX idx_daily_checkins_user_local_date
  ON public.daily_checkins (user_id, local_date);

CREATE INDEX idx_tasks_user_status_deadline
  ON public.tasks (user_id, status, deadline_at);

CREATE INDEX idx_tasks_user_archived_at
  ON public.tasks (user_id, archived_at);

CREATE INDEX idx_tasks_user_active_deadline
  ON public.tasks (user_id, deadline_at)
  WHERE archived_at IS NULL;

CREATE INDEX idx_availability_blocks_user_range
  ON public.availability_blocks (user_id, starts_at, ends_at);

CREATE INDEX idx_schedule_plans_user_date_status
  ON public.schedule_plans (user_id, plan_date, status);

CREATE UNIQUE INDEX idx_schedule_plans_one_accepted_per_date
  ON public.schedule_plans (user_id, plan_date)
  WHERE status = 'accepted';

CREATE INDEX idx_schedule_items_plan_starts_at
  ON public.schedule_items (plan_id, starts_at);

CREATE INDEX idx_focus_sessions_user_status_started_at
  ON public.focus_sessions (user_id, status, started_at);

CREATE INDEX idx_digital_activity_logs_user_date_active
  ON public.digital_activity_logs (user_id, local_date)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_insight_reports_user_period_status
  ON public.insight_reports (user_id, period_start, period_end, status);

CREATE INDEX idx_resources_status_category_verified_at
  ON public.resources (status, category, verified_at);

-- =============================================================================
-- 5. UPDATED_AT TRIGGERS
-- =============================================================================

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_daily_checkins_updated_at
  BEFORE UPDATE ON public.daily_checkins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_availability_blocks_updated_at
  BEFORE UPDATE ON public.availability_blocks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_schedule_plans_updated_at
  BEFORE UPDATE ON public.schedule_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_schedule_items_updated_at
  BEFORE UPDATE ON public.schedule_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_focus_sessions_updated_at
  BEFORE UPDATE ON public.focus_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_digital_activity_logs_updated_at
  BEFORE UPDATE ON public.digital_activity_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_insight_reports_updated_at
  BEFORE UPDATE ON public.insight_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_resources_updated_at
  BEFORE UPDATE ON public.resources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 6. ROW LEVEL SECURITY (PRD Section 11.5)
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insight_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

-- profiles: owner SELECT / INSERT / UPDATE
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- daily_checkins: owner SELECT / INSERT / UPDATE
CREATE POLICY daily_checkins_select_own ON public.daily_checkins
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY daily_checkins_insert_own ON public.daily_checkins
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY daily_checkins_update_own ON public.daily_checkins
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- tasks: owner SELECT / INSERT / UPDATE (soft delete via archived_at)
CREATE POLICY tasks_select_own ON public.tasks
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY tasks_insert_own ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY tasks_update_own ON public.tasks
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- availability_blocks: owner SELECT / INSERT / UPDATE / DELETE
CREATE POLICY availability_blocks_select_own ON public.availability_blocks
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY availability_blocks_insert_own ON public.availability_blocks
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY availability_blocks_update_own ON public.availability_blocks
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY availability_blocks_delete_own ON public.availability_blocks
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- schedule_plans: owner SELECT / INSERT / UPDATE (no hard delete from client)
CREATE POLICY schedule_plans_select_own ON public.schedule_plans
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY schedule_plans_insert_own ON public.schedule_plans
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY schedule_plans_update_own ON public.schedule_plans
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- schedule_items: ownership proven via parent schedule_plans (+ optional task ownership)
CREATE POLICY schedule_items_select_own ON public.schedule_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.schedule_plans sp
      WHERE sp.id = schedule_items.plan_id
        AND sp.user_id = (select auth.uid())
    )
  );

CREATE POLICY schedule_items_insert_own ON public.schedule_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.schedule_plans sp
      WHERE sp.id = schedule_items.plan_id
        AND sp.user_id = (select auth.uid())
    )
    AND (
      schedule_items.task_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.tasks t
        WHERE t.id = schedule_items.task_id
          AND t.user_id = (select auth.uid())
      )
    )
  );

CREATE POLICY schedule_items_update_own ON public.schedule_items
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.schedule_plans sp
      WHERE sp.id = schedule_items.plan_id
        AND sp.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.schedule_plans sp
      WHERE sp.id = schedule_items.plan_id
        AND sp.user_id = (select auth.uid())
    )
    AND (
      schedule_items.task_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.tasks t
        WHERE t.id = schedule_items.task_id
          AND t.user_id = (select auth.uid())
      )
    )
  );

-- focus_sessions: owner SELECT / INSERT / UPDATE (no hard delete from client)
CREATE POLICY focus_sessions_select_own ON public.focus_sessions
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY focus_sessions_insert_own ON public.focus_sessions
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY focus_sessions_update_own ON public.focus_sessions
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- digital_activity_logs: owner SELECT / INSERT / UPDATE (soft delete via deleted_at)
CREATE POLICY digital_activity_logs_select_own ON public.digital_activity_logs
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY digital_activity_logs_insert_own ON public.digital_activity_logs
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY digital_activity_logs_update_own ON public.digital_activity_logs
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- insight_reports: owner SELECT / INSERT / UPDATE
CREATE POLICY insight_reports_select_own ON public.insight_reports
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY insight_reports_insert_own ON public.insight_reports
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY insight_reports_update_own ON public.insight_reports
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- resources: readable only when published and verified; mutations restricted to server/content role
CREATE POLICY resources_select_published ON public.resources
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND verified_at IS NOT NULL);
