
-- Trigger function: auto-add teacher role when assigned to classroom
CREATE OR REPLACE FUNCTION public.auto_assign_teacher_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.teacher_id, 'teacher')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER auto_teacher_role_on_assignment
  AFTER INSERT ON public.classroom_teachers
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_teacher_role();

-- Trigger function: auto-add student role when enrolled in classroom
CREATE OR REPLACE FUNCTION public.auto_assign_student_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.student_id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER auto_student_role_on_enrollment
  AFTER INSERT ON public.classroom_students
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_student_role();
