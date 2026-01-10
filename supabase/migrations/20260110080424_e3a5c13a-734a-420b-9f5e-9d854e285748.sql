-- Add anti-cheating and numerical question support columns to mastery_test_sessions
ALTER TABLE mastery_test_sessions 
  ADD COLUMN IF NOT EXISTS integrity_score NUMERIC DEFAULT 100,
  ADD COLUMN IF NOT EXISTS integrity_flags JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS auto_submitted_count INTEGER DEFAULT 0;

-- Add comment for documentation
COMMENT ON COLUMN mastery_test_sessions.integrity_score IS 'Score from 0-100 tracking test integrity (tab switches, copy attempts, etc.)';
COMMENT ON COLUMN mastery_test_sessions.integrity_flags IS 'JSON object containing specific integrity violations detected';
COMMENT ON COLUMN mastery_test_sessions.auto_submitted_count IS 'Number of questions auto-submitted due to time expiry';