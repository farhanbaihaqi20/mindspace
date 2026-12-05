-- MindSpace / Campus Rhythm — Slice S1: Least-privilege table grants for anon and authenticated roles
-- Ensures PostgREST/Supabase Auth roles have required table-level privileges governed by RLS policies.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Revoke broad default privileges (e.g. TRUNCATE) from client roles on domain tables
REVOKE ALL ON TABLE
  public.profiles,
  public.daily_checkins,
  public.tasks,
  public.availability_blocks,
  public.schedule_plans,
  public.schedule_items,
  public.focus_sessions,
  public.digital_activity_logs,
  public.insight_reports,
  public.resources
FROM anon, authenticated;

-- Authenticated student operations (governed by RLS ownership policies)
GRANT SELECT, INSERT, UPDATE ON TABLE
  public.profiles,
  public.daily_checkins,
  public.tasks,
  public.schedule_plans,
  public.schedule_items,
  public.focus_sessions,
  public.digital_activity_logs,
  public.insight_reports
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.availability_blocks
TO authenticated;

-- Public/student read-only access to published & verified resources (governed by RLS)
GRANT SELECT ON TABLE
  public.resources
TO anon, authenticated;
