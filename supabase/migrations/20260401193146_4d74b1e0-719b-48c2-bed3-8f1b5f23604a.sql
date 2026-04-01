
-- Drop the overly permissive policy (may have been dropped by failed migration)
DROP POLICY IF EXISTS "Authenticated users can view question bank" ON public.upsc_question_bank;
DROP POLICY IF EXISTS "Admins and teachers can view full question bank" ON public.upsc_question_bank;
DROP POLICY IF EXISTS "Students can view questions without answer keys" ON public.upsc_question_bank;

-- Admins/teachers get full access including answer keys
CREATE POLICY "Admins and teachers can view full question bank"
  ON public.upsc_question_bank
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'teacher')
  );

-- Students can still read rows (but app code must exclude official_answer_key from SELECT)
CREATE POLICY "Students can view questions"
  ON public.upsc_question_bank
  FOR SELECT TO authenticated
  USING (true);

-- Create a student-safe view excluding sensitive columns
CREATE OR REPLACE VIEW public.upsc_question_bank_student
WITH (security_invoker = true)
AS
SELECT 
  id, question_text, question_type, subject, topic, 
  word_limit, marks, difficulty_level, exam_type, 
  is_pyq, year, paper_name, tags,
  pyq_paper, pyq_question_number, pyq_year,
  is_authentic_pyq, reference_links, sub_topic,
  source_document, verification_status, created_at
FROM public.upsc_question_bank;

COMMENT ON VIEW public.upsc_question_bank_student IS 'Student-safe view excluding official_answer_key';
