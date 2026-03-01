
-- Add batch_id to drishti_scan_events for multi-page scanning
ALTER TABLE public.drishti_scan_events 
ADD COLUMN IF NOT EXISTS batch_id uuid DEFAULT NULL;

-- Create index for batch lookups
CREATE INDEX IF NOT EXISTS idx_drishti_scan_events_batch_id 
ON public.drishti_scan_events(batch_id) WHERE batch_id IS NOT NULL;

-- Create student_handwriting_profiles table
CREATE TABLE IF NOT EXISTS public.student_handwriting_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL UNIQUE,
  handwriting_notes text DEFAULT '',
  common_confusions jsonb DEFAULT '[]'::jsonb,
  sample_count integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS policies
ALTER TABLE public.student_handwriting_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can read own handwriting profile"
ON public.student_handwriting_profiles FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Service role full access to handwriting profiles"
ON public.student_handwriting_profiles FOR ALL
USING (true)
WITH CHECK (true);

-- Updated_at trigger
CREATE TRIGGER update_handwriting_profile_updated_at
  BEFORE UPDATE ON public.student_handwriting_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();
