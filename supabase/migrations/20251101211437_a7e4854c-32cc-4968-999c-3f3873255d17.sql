-- Add critical indexes for performance optimization

-- Index for teaching_sessions dashboard loading
-- Helps quickly find active sessions for a student in a specific subject
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_student_subject_active 
ON teaching_sessions(student_id, subject, is_active);

-- Index for questions subject-wise analytics
-- Helps with analytics queries that filter by subject and order by date
CREATE INDEX IF NOT EXISTS idx_questions_subject_created 
ON questions(subject, created_at DESC);

-- Index for mastery test progress tracking
-- Helps quickly find test sessions by student and status, ordered by date
CREATE INDEX IF NOT EXISTS idx_mastery_test_student_status_created 
ON mastery_test_sessions(student_id, status, created_at DESC);

-- Additional composite index for questions by student and subject (common query pattern)
CREATE INDEX IF NOT EXISTS idx_questions_student_subject_created 
ON questions(student_id, subject, created_at DESC);

-- Index for learning_paths by student and subject (frequently accessed together)
CREATE INDEX IF NOT EXISTS idx_learning_paths_student_subject 
ON learning_paths(student_id, subject);

-- Index for study_sessions by student and date range queries
CREATE INDEX IF NOT EXISTS idx_study_sessions_student_started 
ON study_sessions(student_id, started_at DESC);

-- Index for practice_sessions by student and status (for active session lookup)
CREATE INDEX IF NOT EXISTS idx_practice_sessions_student_status 
ON practice_sessions(student_id, status);

-- Log the indexes created
DO $$
BEGIN
  RAISE NOTICE 'Performance indexes created successfully:';
  RAISE NOTICE '✓ idx_teaching_sessions_student_subject_active';
  RAISE NOTICE '✓ idx_questions_subject_created';
  RAISE NOTICE '✓ idx_mastery_test_student_status_created';
  RAISE NOTICE '✓ idx_questions_student_subject_created';
  RAISE NOTICE '✓ idx_learning_paths_student_subject';
  RAISE NOTICE '✓ idx_study_sessions_student_started';
  RAISE NOTICE '✓ idx_practice_sessions_student_status';
END $$;