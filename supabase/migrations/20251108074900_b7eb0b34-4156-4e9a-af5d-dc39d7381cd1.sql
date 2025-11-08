
-- Phase 7: Fix Student Dashboard RLS Security Issues
-- All required policies exist, but we need to fix subscription update permissions

-- ============================================
-- 1. Fix Subscriptions - Remove Direct Update Access
-- ============================================

-- Students should NOT be able to directly update subscriptions
-- They must use the increment_question_count() function which has proper atomicity
DROP POLICY IF EXISTS "Users can update their own subscription" ON subscriptions;

-- Students can only read their subscription
-- All updates must go through increment_question_count() function
CREATE POLICY "Students can only read their subscription"
ON subscriptions FOR SELECT
USING (user_id = auth.uid());

-- Service role can manage subscriptions (for admin operations)
CREATE POLICY "Service role can manage subscriptions"
ON subscriptions FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- ============================================
-- 2. Ensure Student Progress RLS Policies Exist
-- ============================================

-- Check if student_progress table exists and add policies if missing
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'student_progress') THEN
    
    -- Enable RLS if not already enabled
    ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
    
    -- Drop and recreate policies to ensure consistency
    DROP POLICY IF EXISTS "Students can view their own progress" ON student_progress;
    DROP POLICY IF EXISTS "Students can insert their own progress" ON student_progress;
    DROP POLICY IF EXISTS "Students can update their own progress" ON student_progress;
    DROP POLICY IF EXISTS "Parents can view their students' progress" ON student_progress;
    
    -- Students can view and update their own progress
    CREATE POLICY "Students can view their own progress"
    ON student_progress FOR SELECT
    USING (student_id = auth.uid());
    
    CREATE POLICY "Students can insert their own progress"
    ON student_progress FOR INSERT
    WITH CHECK (student_id = auth.uid());
    
    CREATE POLICY "Students can update their own progress"
    ON student_progress FOR UPDATE
    USING (student_id = auth.uid());
    
    -- Parents can view their students' progress
    CREATE POLICY "Parents can view their students' progress"
    ON student_progress FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM parent_students
        WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = student_progress.student_id
      )
    );
  END IF;
END $$;

-- ============================================
-- 3. Add Documentation Comment
-- ============================================

COMMENT ON TABLE subscriptions IS 'Student subscriptions. Updates must use increment_question_count() function to prevent quota bypasses.';
