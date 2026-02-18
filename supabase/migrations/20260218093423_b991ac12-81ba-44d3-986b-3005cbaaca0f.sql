
-- Add structured questions, chapter reference to homework_assignments
ALTER TABLE homework_assignments
  ADD COLUMN IF NOT EXISTS questions jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS chapter_name text,
  ADD COLUMN IF NOT EXISTS reference_id uuid REFERENCES curriculum_textbook_references(id);
