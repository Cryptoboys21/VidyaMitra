CREATE TRIGGER update_student_handwriting_profiles_updated_at
  BEFORE UPDATE ON public.student_handwriting_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();