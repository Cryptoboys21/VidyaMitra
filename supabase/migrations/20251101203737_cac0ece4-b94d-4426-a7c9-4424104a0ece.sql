-- Add missing indexes for better query performance

-- Index on mastery_test_sessions.status for filtering active/completed tests
CREATE INDEX IF NOT EXISTS idx_mastery_test_sessions_status 
ON mastery_test_sessions(status);

-- Composite index on teaching_sessions for finding active sessions by student
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_student_active 
ON teaching_sessions(student_id, is_active) 
WHERE is_active = true;

-- Composite index for mastery_test_sessions cleanup queries
CREATE INDEX IF NOT EXISTS idx_mastery_test_sessions_cleanup 
ON mastery_test_sessions(status, created_at);

-- GIN index on teaching_sessions.messages for faster JSONB queries (if needed)
-- Note: Only create if you need to search inside messages, otherwise skip for performance
-- CREATE INDEX IF NOT EXISTS idx_teaching_sessions_messages_gin 
-- ON teaching_sessions USING GIN (messages);

-- Index on teaching_sessions for cleanup by started_at
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_started_at 
ON teaching_sessions(started_at) 
WHERE is_active = true;

-- Composite index for student progress queries
CREATE INDEX IF NOT EXISTS idx_student_progress_student_date 
ON student_progress(student_id, date DESC);

-- Index for parent-student relationships
CREATE INDEX IF NOT EXISTS idx_parent_students_parent 
ON parent_students(parent_id);

-- Index for questions by created_at for recent questions queries
CREATE INDEX IF NOT EXISTS idx_questions_student_created 
ON questions(student_id, created_at DESC);

-- Index for practice sessions by status and completion
CREATE INDEX IF NOT EXISTS idx_practice_sessions_student_completed 
ON practice_sessions(student_id, status, completed_at DESC);

-- Index for mastery_question_responses for test session lookups
CREATE INDEX IF NOT EXISTS idx_mastery_responses_session 
ON mastery_question_responses(test_session_id, question_id);

-- Index for referral lookups
CREATE INDEX IF NOT EXISTS idx_referral_codes_code 
ON referral_codes(code) 
WHERE code IS NOT NULL;

-- Index for learning paths subject queries
CREATE INDEX IF NOT EXISTS idx_learning_paths_student_subject 
ON learning_paths(student_id, subject);

ANALYZE mastery_test_sessions;
ANALYZE teaching_sessions;
ANALYZE questions;
ANALYZE student_progress;
ANALYZE practice_sessions;
