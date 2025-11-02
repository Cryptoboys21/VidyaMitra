-- Add test regeneration and flagging capabilities
ALTER TABLE mastery_test_sessions
ADD COLUMN is_flagged BOOLEAN DEFAULT false,
ADD COLUMN flag_reason TEXT,
ADD COLUMN flagged_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE topic_mastery
ADD COLUMN regeneration_count INTEGER DEFAULT 0,
ADD COLUMN last_regeneration_at TIMESTAMP WITH TIME ZONE;

-- Index for flagged tests (for admin review)
CREATE INDEX idx_mastery_test_sessions_flagged 
ON mastery_test_sessions(is_flagged) 
WHERE is_flagged = true;

-- RLS policies for flagging
CREATE POLICY "Students can flag their own tests"
ON mastery_test_sessions
FOR UPDATE
USING (auth.uid() = student_id)
WITH CHECK (auth.uid() = student_id);

COMMENT ON COLUMN mastery_test_sessions.is_flagged IS 'Student reported test has invalid questions';
COMMENT ON COLUMN mastery_test_sessions.flag_reason IS 'Reason why test was flagged by student';
COMMENT ON COLUMN topic_mastery.regeneration_count IS 'Number of times test was regenerated (max 3)';
COMMENT ON COLUMN topic_mastery.last_regeneration_at IS 'Last time test was regenerated';