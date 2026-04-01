
-- ============ mastery_test_sessions ============
-- Drop the overly permissive update policy
DROP POLICY IF EXISTS "Students can update their own test sessions" ON public.mastery_test_sessions;

-- Students can only update their own in-progress tests where score hasn't been set
CREATE POLICY "Students can update own in-progress tests"
  ON public.mastery_test_sessions
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid() AND status = 'in_progress' AND score IS NULL);

-- Service role can update any test (for scoring via edge functions)
DROP POLICY IF EXISTS "Service role full access mastery tests" ON public.mastery_test_sessions;
CREATE POLICY "Service role full access mastery tests"
  ON public.mastery_test_sessions
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- ============ upsc_prelims_tests ============
-- Drop the overly permissive ALL policy
DROP POLICY IF EXISTS "Students can manage own prelims tests" ON public.upsc_prelims_tests;

-- Students can read their own tests
CREATE POLICY "Students can read own prelims tests"
  ON public.upsc_prelims_tests
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- Students can create tests (via generate-prelims-test edge function with user auth)
CREATE POLICY "Students can create own prelims tests"
  ON public.upsc_prelims_tests
  FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

-- Students can only update their own non-completed tests (no direct score setting)
CREATE POLICY "Students can update own pending tests"
  ON public.upsc_prelims_tests
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid() AND status != 'completed')
  WITH CHECK (student_id = auth.uid() AND status != 'completed' AND score IS NULL);

-- Service role can do everything (for submit-prelims-test scoring)
CREATE POLICY "Service role full access prelims tests"
  ON public.upsc_prelims_tests
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);
