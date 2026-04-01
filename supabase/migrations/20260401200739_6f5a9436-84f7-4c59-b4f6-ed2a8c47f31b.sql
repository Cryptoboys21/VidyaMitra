
-- Trigger function to prevent students from modifying sensitive grade fields
CREATE OR REPLACE FUNCTION public.protect_grade_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Allow service_role to modify anything
  IF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- For non-service-role, prevent changes to sensitive fields
  IF OLD.verified_status IS DISTINCT FROM NEW.verified_status THEN
    RAISE EXCEPTION 'You cannot change the verification status of a grade record';
  END IF;

  IF OLD.marks_obtained IS DISTINCT FROM NEW.marks_obtained THEN
    RAISE EXCEPTION 'You cannot change marks_obtained after submission';
  END IF;

  IF OLD.max_marks IS DISTINCT FROM NEW.max_marks THEN
    RAISE EXCEPTION 'You cannot change max_marks after submission';
  END IF;

  IF OLD.percentage IS DISTINCT FROM NEW.percentage THEN
    RAISE EXCEPTION 'You cannot change percentage after submission';
  END IF;

  RETURN NEW;
END;
$$;

-- Attach trigger
CREATE TRIGGER protect_student_grades_sensitive_fields
  BEFORE UPDATE ON public.student_grades
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_grade_sensitive_fields();
