-- Create adaptive_study_roadmaps table for Phase 8
CREATE TABLE public.adaptive_study_roadmaps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  exam_date DATE NOT NULL,
  target_grade TEXT DEFAULT 'A',
  roadmap_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  student_context JSONB DEFAULT '{}'::jsonb,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, subject)
);

-- Enable RLS
ALTER TABLE public.adaptive_study_roadmaps ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Students can view their own roadmaps"
ON public.adaptive_study_roadmaps FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Students can create their own roadmaps"
ON public.adaptive_study_roadmaps FOR INSERT
WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own roadmaps"
ON public.adaptive_study_roadmaps FOR UPDATE
USING (auth.uid() = student_id);

CREATE POLICY "Students can delete their own roadmaps"
ON public.adaptive_study_roadmaps FOR DELETE
USING (auth.uid() = student_id);

-- Create trigger for updated_at
CREATE TRIGGER update_adaptive_roadmaps_updated_at
BEFORE UPDATE ON public.adaptive_study_roadmaps
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();