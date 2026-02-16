
-- Add tracking columns to homework_submissions
ALTER TABLE homework_submissions 
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS time_spent_seconds integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_help_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_help_topics jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS word_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paste_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS focus_loss_count integer DEFAULT 0;

-- Add topic to homework_assignments
ALTER TABLE homework_assignments
  ADD COLUMN IF NOT EXISTS topic text;
