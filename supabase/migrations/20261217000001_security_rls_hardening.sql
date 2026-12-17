-- MindSpace / Campus Rhythm — Security & RLS Hardening
-- Closes critical/easily exposed gaps without changing table schemas or app contracts:
-- 1. Lock search_path on helper functions (fixes Supabase Security Advisor function_search_path_mutable)
-- 2. Enforce cross-tenant FK ownership checks on focus_sessions (task_id & plan_item_id)
-- 3. Restrict direct function execution from anon role

-- =============================================================================
-- 1. LOCK SEARCH_PATH ON HELPER FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_valid_active_hours(val jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = pg_catalog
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

REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_valid_active_hours(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_valid_active_hours(jsonb) TO authenticated, service_role;

-- =============================================================================
-- 2. HARDEN focus_sessions RLS POLICIES (PREVENT CROSS-TENANT FK LINKING)
-- =============================================================================

DROP POLICY IF EXISTS focus_sessions_insert_own ON public.focus_sessions;
CREATE POLICY focus_sessions_insert_own ON public.focus_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND (
      focus_sessions.task_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.tasks t
        WHERE t.id = focus_sessions.task_id
          AND t.user_id = (select auth.uid())
      )
    )
    AND (
      focus_sessions.plan_item_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.schedule_items si
        JOIN public.schedule_plans sp ON sp.id = si.plan_id
        WHERE si.id = focus_sessions.plan_item_id
          AND sp.user_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS focus_sessions_update_own ON public.focus_sessions;
CREATE POLICY focus_sessions_update_own ON public.focus_sessions
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK (
    (select auth.uid()) = user_id
    AND (
      focus_sessions.task_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.tasks t
        WHERE t.id = focus_sessions.task_id
          AND t.user_id = (select auth.uid())
      )
    )
    AND (
      focus_sessions.plan_item_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.schedule_items si
        JOIN public.schedule_plans sp ON sp.id = si.plan_id
        WHERE si.id = focus_sessions.plan_item_id
          AND sp.user_id = (select auth.uid())
      )
    )
  );
