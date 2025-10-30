-- Phase 2 Advanced Features Tables

-- Hint generations tracking
CREATE TABLE IF NOT EXISTS public.hint_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  difficulty TEXT,
  hints_generated JSONB NOT NULL,
  language TEXT DEFAULT 'English',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Practice question sets
CREATE TABLE IF NOT EXISTS public.practice_question_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT DEFAULT 'medium',
  questions JSONB NOT NULL,
  metadata JSONB,
  language TEXT DEFAULT 'English',
  completed BOOLEAN DEFAULT FALSE,
  score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-world examples log
CREATE TABLE IF NOT EXISTS public.realworld_examples_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  concept TEXT NOT NULL,
  subject TEXT NOT NULL,
  country TEXT DEFAULT 'India',
  examples_generated JSONB NOT NULL,
  language TEXT DEFAULT 'English',
  helpful_rating INTEGER CHECK (helpful_rating >= 1 AND helpful_rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Study sessions with analytics
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  topics_covered TEXT[] DEFAULT ARRAY[]::TEXT[],
  duration_minutes INTEGER DEFAULT 0,
  questions_attempted INTEGER DEFAULT 0,
  questions_correct INTEGER DEFAULT 0,
  hints_used INTEGER DEFAULT 0,
  focus_score INTEGER CHECK (focus_score >= 0 AND focus_score <= 100),
  session_type TEXT, -- 'practice', 'learning', 'revision'
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE
);

-- Add RLS policies
ALTER TABLE public.hint_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_question_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.realworld_examples_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies for hint_generations
CREATE POLICY "Users can view their own hint generations"
  ON public.hint_generations FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can create their own hint generations"
  ON public.hint_generations FOR INSERT
  WITH CHECK (auth.uid() = student_id);

-- RLS policies for practice_question_sets
CREATE POLICY "Users can view their own practice sets"
  ON public.practice_question_sets FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can create their own practice sets"
  ON public.practice_question_sets FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own practice sets"
  ON public.practice_question_sets FOR UPDATE
  USING (auth.uid() = student_id);

-- RLS policies for realworld_examples_log
CREATE POLICY "Users can view their own examples"
  ON public.realworld_examples_log FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can create their own examples"
  ON public.realworld_examples_log FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own examples"
  ON public.realworld_examples_log FOR UPDATE
  USING (auth.uid() = student_id);

-- RLS policies for study_sessions
CREATE POLICY "Users can view their own study sessions"
  ON public.study_sessions FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Users can create their own study sessions"
  ON public.study_sessions FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their own study sessions"
  ON public.study_sessions FOR UPDATE
  USING (auth.uid() = student_id);

-- Indexes for performance
CREATE INDEX idx_hint_generations_student ON public.hint_generations(student_id, created_at DESC);
CREATE INDEX idx_practice_sets_student ON public.practice_question_sets(student_id, subject, created_at DESC);
CREATE INDEX idx_examples_log_student ON public.realworld_examples_log(student_id, subject, created_at DESC);
CREATE INDEX idx_study_sessions_student ON public.study_sessions(student_id, started_at DESC);