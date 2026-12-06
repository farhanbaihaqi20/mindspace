-- MindSpace / Campus Rhythm — Slice S3: Nullable Consent Columns on public.profiles
-- Adds consent_data_processing, consent_data_processing_at, consent_notifications, and consent_notifications_at.
-- NULL means the user has never answered yet.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS consent_data_processing boolean,
  ADD COLUMN IF NOT EXISTS consent_data_processing_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_notifications boolean,
  ADD COLUMN IF NOT EXISTS consent_notifications_at timestamptz;
