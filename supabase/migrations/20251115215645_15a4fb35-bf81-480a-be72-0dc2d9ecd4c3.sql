-- Create DAF (Detailed Application Form) profiles table
CREATE TABLE IF NOT EXISTS public.upsc_daf_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  educational_background JSONB,
  work_experience JSONB,
  hobbies JSONB,
  achievements JSONB,
  optional_subject TEXT,
  home_state TEXT,
  languages_known TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create mock interview sessions table
CREATE TABLE IF NOT EXISTS public.upsc_mock_interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  daf_profile_id UUID REFERENCES upsc_daf_profile(id),
  interview_type TEXT NOT NULL, -- 'personality_test', 'board_interview'
  conversation_history JSONB DEFAULT '[]'::jsonb,
  questions_asked INTEGER DEFAULT 0,
  duration_minutes INTEGER,
  evaluation JSONB,
  overall_score NUMERIC,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'in_progress',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.upsc_daf_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_mock_interviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies for DAF
CREATE POLICY "Users can view their own DAF profile"
  ON public.upsc_daf_profile FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can insert their own DAF profile"
  ON public.upsc_daf_profile FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own DAF profile"
  ON public.upsc_daf_profile FOR UPDATE
  USING (auth.uid() = student_id);

-- RLS Policies for Mock Interviews
CREATE POLICY "Users can view their own mock interviews"
  ON public.upsc_mock_interviews FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can insert their own mock interviews"
  ON public.upsc_mock_interviews FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own mock interviews"
  ON public.upsc_mock_interviews FOR UPDATE
  USING (auth.uid() = student_id);

-- Create indexes
CREATE INDEX idx_upsc_daf_profile_student_id ON public.upsc_daf_profile(student_id);
CREATE INDEX idx_upsc_mock_interviews_student_id ON public.upsc_mock_interviews(student_id);
CREATE INDEX idx_upsc_mock_interviews_status ON public.upsc_mock_interviews(status);

-- Triggers for updated_at
CREATE TRIGGER update_upsc_daf_profile_updated_at
  BEFORE UPDATE ON public.upsc_daf_profile
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_upsc_mock_interviews_updated_at
  BEFORE UPDATE ON public.upsc_mock_interviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();