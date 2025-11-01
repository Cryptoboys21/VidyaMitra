-- Create topic_mastery table to track student mastery of topics
CREATE TABLE IF NOT EXISTS public.topic_mastery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  mastery_status TEXT NOT NULL DEFAULT 'learning' CHECK (mastery_status IN ('learning', 'testing', 'mastered', 'failed')),
  questions_generated JSONB DEFAULT '[]'::jsonb,
  questions_answered INTEGER DEFAULT 0,
  questions_correct INTEGER DEFAULT 0,
  mastery_score DECIMAL(5,2) DEFAULT 0.00,
  mastery_threshold DECIMAL(5,2) DEFAULT 70.00,
  attempts INTEGER DEFAULT 0,
  last_test_at TIMESTAMPTZ,
  mastered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, subject, topic)
);

-- Create mastery_test_sessions table to track each test attempt
CREATE TABLE IF NOT EXISTS public.mastery_test_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_mastery_id UUID REFERENCES public.topic_mastery(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  questions_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_questions INTEGER NOT NULL DEFAULT 10,
  questions_answered INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  score DECIMAL(5,2) DEFAULT 0.00,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create mastery_question_responses table for individual question tracking
CREATE TABLE IF NOT EXISTS public.mastery_question_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_session_id UUID NOT NULL REFERENCES public.mastery_test_sessions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  question_text TEXT NOT NULL,
  student_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  ai_feedback TEXT,
  difficulty TEXT,
  answered_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_topic_mastery_student ON public.topic_mastery(student_id);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_status ON public.topic_mastery(mastery_status);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_subject_topic ON public.topic_mastery(student_id, subject, topic);
CREATE INDEX IF NOT EXISTS idx_test_sessions_student ON public.mastery_test_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_test_sessions_topic_mastery ON public.mastery_test_sessions(topic_mastery_id);
CREATE INDEX IF NOT EXISTS idx_question_responses_session ON public.mastery_question_responses(test_session_id);
CREATE INDEX IF NOT EXISTS idx_question_responses_student ON public.mastery_question_responses(student_id);

-- Enable RLS
ALTER TABLE public.topic_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mastery_test_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mastery_question_responses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for topic_mastery
CREATE POLICY "Students can view their own mastery records"
  ON public.topic_mastery FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own mastery records"
  ON public.topic_mastery FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own mastery records"
  ON public.topic_mastery FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' mastery records"
  ON public.topic_mastery FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = topic_mastery.student_id
    )
  );

-- RLS Policies for mastery_test_sessions
CREATE POLICY "Students can view their own test sessions"
  ON public.mastery_test_sessions FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own test sessions"
  ON public.mastery_test_sessions FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own test sessions"
  ON public.mastery_test_sessions FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' test sessions"
  ON public.mastery_test_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = mastery_test_sessions.student_id
    )
  );

-- RLS Policies for mastery_question_responses
CREATE POLICY "Students can view their own question responses"
  ON public.mastery_question_responses FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own question responses"
  ON public.mastery_question_responses FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' question responses"
  ON public.mastery_question_responses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = mastery_question_responses.student_id
    )
  );

-- Trigger to update updated_at on topic_mastery
CREATE OR REPLACE FUNCTION public.update_topic_mastery_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trigger_update_topic_mastery_updated_at
  BEFORE UPDATE ON public.topic_mastery
  FOR EACH ROW
  EXECUTE FUNCTION public.update_topic_mastery_updated_at();