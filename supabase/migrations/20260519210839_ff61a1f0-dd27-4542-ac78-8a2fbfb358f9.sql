
CREATE OR REPLACE FUNCTION public.protect_topic_mastery_fields()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF OLD.mastery_score IS DISTINCT FROM NEW.mastery_score
     OR OLD.mastery_status IS DISTINCT FROM NEW.mastery_status
     OR OLD.mastered_at IS DISTINCT FROM NEW.mastered_at
     OR OLD.questions_answered IS DISTINCT FROM NEW.questions_answered
     OR OLD.questions_correct IS DISTINCT FROM NEW.questions_correct
     OR OLD.attempts IS DISTINCT FROM NEW.attempts
     OR OLD.student_id IS DISTINCT FROM NEW.student_id THEN
    RAISE EXCEPTION 'You cannot modify protected mastery fields directly';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_topic_mastery_fields ON public.topic_mastery;
CREATE TRIGGER trg_protect_topic_mastery_fields
BEFORE UPDATE ON public.topic_mastery
FOR EACH ROW EXECUTE FUNCTION public.protect_topic_mastery_fields();

CREATE OR REPLACE FUNCTION public.protect_chapter_topic_progress_fields()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF OLD.mastery_score IS DISTINCT FROM NEW.mastery_score
     OR OLD.mastery_status IS DISTINCT FROM NEW.mastery_status
     OR OLD.mastered_at IS DISTINCT FROM NEW.mastered_at
     OR OLD.attempts IS DISTINCT FROM NEW.attempts
     OR OLD.student_id IS DISTINCT FROM NEW.student_id THEN
    RAISE EXCEPTION 'You cannot modify protected chapter topic progress fields directly';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_chapter_topic_progress_fields ON public.chapter_topic_progress;
CREATE TRIGGER trg_protect_chapter_topic_progress_fields
BEFORE UPDATE ON public.chapter_topic_progress
FOR EACH ROW EXECUTE FUNCTION public.protect_chapter_topic_progress_fields();

CREATE POLICY "Block client updates on scan events"
ON public.drishti_scan_events
AS RESTRICTIVE FOR UPDATE
TO authenticated, anon
USING (false) WITH CHECK (false);

CREATE POLICY "Block client deletes on scan events"
ON public.drishti_scan_events
AS RESTRICTIVE FOR DELETE
TO authenticated, anon
USING (false);

CREATE OR REPLACE FUNCTION public.protect_prelims_test_fields()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF OLD.score IS DISTINCT FROM NEW.score
     OR OLD.correct_answers IS DISTINCT FROM NEW.correct_answers
     OR OLD.wrong_answers IS DISTINCT FROM NEW.wrong_answers
     OR OLD.questions_attempted IS DISTINCT FROM NEW.questions_attempted
     OR OLD.topic_wise_accuracy IS DISTINCT FROM NEW.topic_wise_accuracy
     OR OLD.status IS DISTINCT FROM NEW.status
     OR OLD.student_id IS DISTINCT FROM NEW.student_id THEN
    RAISE EXCEPTION 'You cannot modify protected prelims test scoring fields';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_prelims_test_fields ON public.upsc_prelims_tests;
CREATE TRIGGER trg_protect_prelims_test_fields
BEFORE UPDATE ON public.upsc_prelims_tests
FOR EACH ROW EXECUTE FUNCTION public.protect_prelims_test_fields();

DROP POLICY IF EXISTS "Members can view institute rows (non-sensitive via view)" ON public.institutes;
DROP POLICY IF EXISTS "Members can view institute rows" ON public.institutes;

CREATE OR REPLACE VIEW public.institutes_member_view
WITH (security_invoker = true) AS
SELECT i.id, i.name, i.institute_type, i.city, i.state, i.is_active, i.created_at
FROM public.institutes i
WHERE public.is_institute_member(auth.uid(), i.id);

GRANT SELECT ON public.institutes_member_view TO authenticated;
