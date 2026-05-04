
-- 1. Restrict AI internal metrics to admins/reviewers only
DROP POLICY IF EXISTS "All authenticated users can view algorithm metrics" ON public.algorithm_metrics;
CREATE POLICY "Admins can view algorithm metrics"
  ON public.algorithm_metrics FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "All authenticated users can view validation metrics" ON public.answer_validation_metrics;
-- "Admins can view all answer_validation_metrics" already exists

DROP POLICY IF EXISTS "Allow read access to calibration data" ON public.ai_confidence_calibration;
CREATE POLICY "Admins can view calibration data"
  ON public.ai_confidence_calibration FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- calibration_windows already admin-only via ALL policy; ensure no public select
-- (no broad policy exists; nothing to drop)

-- 2. Restrict DNA teaching adaptations to admins (and teachers, excluding sensitive prompts via app layer)
DROP POLICY IF EXISTS "Authenticated users can view adaptations" ON public.dna_teaching_adaptations;
CREATE POLICY "Admins can view teaching adaptations"
  ON public.dna_teaching_adaptations FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. upsc_question_bank_student is a SECURITY INVOKER view over upsc_question_bank.
-- Underlying table only has admins/teachers SELECT policy, so students cannot access it.
-- This finding is a false positive given security_invoker=true.

-- 4. contact_submissions: add admin SELECT/UPDATE so staff can process
CREATE POLICY "Admins can view all contact submissions"
  ON public.contact_submissions FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update contact submissions"
  ON public.contact_submissions FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 5. Restrict teacher access to homework-papers storage to assigned classrooms only.
-- File path convention: <student_id>/<filename>
DROP POLICY IF EXISTS "Teachers view homework papers" ON storage.objects;
CREATE POLICY "Teachers view assigned homework papers"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'homework-papers'
    AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR EXISTS (
        SELECT 1
        FROM public.classroom_students cs
        JOIN public.classroom_teachers ct ON ct.classroom_id = cs.classroom_id
        WHERE cs.student_id::text = (storage.foldername(name))[1]
          AND ct.teacher_id = auth.uid()
          AND cs.is_active = true
          AND ct.is_active = true
      )
    )
  );
