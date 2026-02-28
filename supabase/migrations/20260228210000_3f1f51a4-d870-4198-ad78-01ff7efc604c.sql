
-- Create drishti_scan_events table
CREATE TABLE public.drishti_scan_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  session_id UUID,
  image_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing',
  subject TEXT,
  chapter TEXT,
  topic TEXT,
  is_correct BOOLEAN,
  error_step_index INTEGER,
  error_step_text TEXT,
  correct_step_hint TEXT,
  socratic_hint TEXT,
  concept_tag TEXT,
  mapped_dna_point_id INTEGER,
  mapped_dna_point_name TEXT,
  error_severity TEXT DEFAULT 'medium',
  total_steps_detected INTEGER,
  transcription TEXT,
  vlm_internal_solution TEXT,
  processing_latency_ms INTEGER,
  confidence NUMERIC,
  classroom_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create drishti_dna_logs table
CREATE TABLE public.drishti_dna_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scan_event_id UUID NOT NULL REFERENCES public.drishti_scan_events(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  dna_point_id INTEGER NOT NULL,
  dna_point_name TEXT NOT NULL,
  concept_tag TEXT NOT NULL,
  misconception_type TEXT,
  mastery_score_change NUMERIC,
  confidence_before NUMERIC,
  confidence_after NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_drishti_scan_events_student ON public.drishti_scan_events(student_id);
CREATE INDEX idx_drishti_scan_events_classroom ON public.drishti_scan_events(classroom_id);
CREATE INDEX idx_drishti_scan_events_created ON public.drishti_scan_events(created_at DESC);
CREATE INDEX idx_drishti_dna_logs_student ON public.drishti_dna_logs(student_id);
CREATE INDEX idx_drishti_dna_logs_scan ON public.drishti_dna_logs(scan_event_id);

-- Enable RLS
ALTER TABLE public.drishti_scan_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drishti_dna_logs ENABLE ROW LEVEL SECURITY;

-- RLS: Students can insert and read their own scans
CREATE POLICY "Students can insert own scans" ON public.drishti_scan_events
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can read own scans" ON public.drishti_scan_events
  FOR SELECT USING (auth.uid() = student_id);

-- RLS: Service role can do everything (for edge functions)
CREATE POLICY "Service role full access scans" ON public.drishti_scan_events
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- RLS: Teachers can read scans for students in their classrooms
CREATE POLICY "Teachers can read classroom scans" ON public.drishti_scan_events
  FOR SELECT USING (
    classroom_id IS NOT NULL AND
    public.is_classroom_teacher(auth.uid(), classroom_id)
  );

-- RLS: Institute owners can read scans for their classrooms
CREATE POLICY "Institute owners can read scans" ON public.drishti_scan_events
  FOR SELECT USING (
    classroom_id IS NOT NULL AND
    public.is_institute_owner(auth.uid(), public.get_classroom_institute(classroom_id))
  );

-- RLS: Parents can read their linked child's scans
CREATE POLICY "Parents can read child scans" ON public.drishti_scan_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = drishti_scan_events.student_id
    )
  );

-- DNA logs RLS
CREATE POLICY "Students can read own dna logs" ON public.drishti_dna_logs
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Service role full access dna logs" ON public.drishti_dna_logs
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Parents can read child dna logs" ON public.drishti_dna_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = drishti_dna_logs.student_id
    )
  );

-- Create storage bucket for drishti scans
INSERT INTO storage.buckets (id, name, public)
VALUES ('drishti-scans', 'drishti-scans', false);

-- Storage RLS: Users can upload to their own folder
CREATE POLICY "Users can upload own drishti scans"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'drishti-scans' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Storage RLS: Users can read their own scans
CREATE POLICY "Users can read own drishti scans"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'drishti-scans' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Enable realtime for scan events
ALTER PUBLICATION supabase_realtime ADD TABLE public.drishti_scan_events;
