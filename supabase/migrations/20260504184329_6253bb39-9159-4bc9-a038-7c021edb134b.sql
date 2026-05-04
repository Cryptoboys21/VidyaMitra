
-- Restrict UPSC question bank reads to admins only (teachers no longer see official_answer_key)
DROP POLICY IF EXISTS "Admins and teachers can view full question bank" ON public.upsc_question_bank;
CREATE POLICY "Admins can view full question bank"
ON public.upsc_question_bank
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Protect integrity/flagging fields on mastery_test_sessions from student modification
CREATE OR REPLACE FUNCTION public.protect_mastery_test_session_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF OLD.integrity_score IS DISTINCT FROM NEW.integrity_score
     OR OLD.integrity_flags IS DISTINCT FROM NEW.integrity_flags
     OR OLD.is_flagged IS DISTINCT FROM NEW.is_flagged
     OR OLD.flag_reason IS DISTINCT FROM NEW.flag_reason
     OR OLD.flagged_at IS DISTINCT FROM NEW.flagged_at
     OR OLD.auto_submitted_count IS DISTINCT FROM NEW.auto_submitted_count
     OR OLD.student_id IS DISTINCT FROM NEW.student_id
     OR OLD.topic_mastery_id IS DISTINCT FROM NEW.topic_mastery_id
     OR OLD.subject IS DISTINCT FROM NEW.subject
     OR OLD.topic IS DISTINCT FROM NEW.topic
     OR OLD.total_questions IS DISTINCT FROM NEW.total_questions
     OR OLD.questions_data IS DISTINCT FROM NEW.questions_data THEN
    RAISE EXCEPTION 'You cannot modify protected fields on a mastery test session';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_mastery_test_session_fields_trg ON public.mastery_test_sessions;
CREATE TRIGGER protect_mastery_test_session_fields_trg
BEFORE UPDATE ON public.mastery_test_sessions
FOR EACH ROW EXECUTE FUNCTION public.protect_mastery_test_session_fields();
