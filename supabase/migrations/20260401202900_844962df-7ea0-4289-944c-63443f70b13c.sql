
-- FIX 1: Mastery test score injection
-- Students should only be able to START test sessions, not create completed ones
DROP POLICY IF EXISTS "Students can insert their own test sessions" ON public.mastery_test_sessions;

CREATE POLICY "Students can only start test sessions"
  ON public.mastery_test_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = student_id
    AND status = 'in_progress'
    AND score IS NULL
    AND correct_answers = 0
    AND questions_answered = 0
  );

-- FIX 2: Student grade falsification
-- Remove the unrestricted UPDATE policy — all grade updates must go through service_role edge functions
DROP POLICY IF EXISTS "Students can update their own grades" ON public.student_grades;
