-- Create essays table for UPSC/MPSC essay practice
CREATE TABLE IF NOT EXISTS public.upsc_essays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  theme TEXT NOT NULL,
  word_count_target INTEGER DEFAULT 1000,
  essay_content TEXT,
  word_count INTEGER,
  time_taken_minutes INTEGER,
  ai_evaluation JSONB,
  score NUMERIC,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.upsc_essays ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own essays"
  ON public.upsc_essays FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can insert their own essays"
  ON public.upsc_essays FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own essays"
  ON public.upsc_essays FOR UPDATE
  USING (auth.uid() = student_id);

-- Create index for faster queries
CREATE INDEX idx_upsc_essays_student_id ON public.upsc_essays(student_id);
CREATE INDEX idx_upsc_essays_submitted_at ON public.upsc_essays(submitted_at);

-- Trigger for updated_at
CREATE TRIGGER update_upsc_essays_updated_at
  BEFORE UPDATE ON public.upsc_essays
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();