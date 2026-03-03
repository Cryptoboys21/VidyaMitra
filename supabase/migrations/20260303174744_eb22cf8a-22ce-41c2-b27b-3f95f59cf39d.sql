
-- Issue 1: Drop duplicate trigger on student_handwriting_profiles
-- First check which triggers exist and drop the redundant one
DROP TRIGGER IF EXISTS update_student_handwriting_profiles_updated_at ON public.student_handwriting_profiles;
-- Keep the other one (update_handwriting_profile_updated_at) if it exists

-- Issue 5: Add updated_at column + trigger to drishti_scan_events
ALTER TABLE public.drishti_scan_events 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();

CREATE TRIGGER update_drishti_scan_events_updated_at
BEFORE UPDATE ON public.drishti_scan_events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();
