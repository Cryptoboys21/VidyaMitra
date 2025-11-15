-- UPSC/MPSC Foundation Tables

-- 1. UPSC Question Bank (PYQs and Practice Questions)
CREATE TABLE IF NOT EXISTS public.upsc_question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('prelims_mcq', 'mains_short', 'mains_long', 'essay')),
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  sub_topic TEXT,
  year INTEGER,
  marks INTEGER,
  word_limit INTEGER,
  difficulty_level TEXT CHECK (difficulty_level IN ('easy', 'medium', 'hard')),
  exam_type TEXT NOT NULL CHECK (exam_type IN ('UPSC', 'MPSC')),
  paper_name TEXT,
  is_pyq BOOLEAN DEFAULT false,
  tags TEXT[],
  reference_links TEXT[],
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. UPSC Answer Practice
CREATE TABLE IF NOT EXISTS public.upsc_answer_practice (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.upsc_question_bank(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  student_answer TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  time_taken_minutes INTEGER,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  
  -- AI Evaluation Results
  overall_score NUMERIC(5,2),
  structure_score NUMERIC(5,2),
  content_score NUMERIC(5,2),
  analysis_score NUMERIC(5,2),
  presentation_score NUMERIC(5,2),
  
  -- Detailed Feedback
  strengths TEXT[],
  improvements TEXT[],
  missing_points TEXT[],
  current_affairs_missed TEXT[],
  model_answer TEXT,
  evaluator_feedback TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. UPSC Current Affairs
CREATE TABLE IF NOT EXISTS public.upsc_current_affairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  full_content TEXT,
  source_url TEXT,
  published_date DATE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('National', 'International', 'Economy', 'Environment', 'Science & Tech', 'Security', 'Social Issues', 'Governance', 'Art & Culture')),
  
  -- UPSC Relevance
  syllabus_topics TEXT[] NOT NULL DEFAULT '{}',
  prelims_potential TEXT,
  mains_potential TEXT,
  relevance_score INTEGER CHECK (relevance_score >= 1 AND relevance_score <= 10),
  
  -- Metadata
  tags TEXT[],
  key_facts TEXT[],
  important_dates DATE[],
  related_articles UUID[],
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. UPSC Essay Practice
CREATE TABLE IF NOT EXISTS public.upsc_essay_practice (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  essay_topic TEXT NOT NULL,
  essay_category TEXT CHECK (essay_category IN ('Philosophical', 'Social', 'Contemporary', 'Ethical', 'Political', 'Economic')),
  student_essay TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  time_taken_minutes INTEGER,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  
  -- AI Evaluation (Each out of 50)
  depth_originality_score NUMERIC(5,2),
  structure_coherence_score NUMERIC(5,2),
  language_expression_score NUMERIC(5,2),
  examples_perspectives_score NUMERIC(5,2),
  conclusion_impact_score NUMERIC(5,2),
  total_score NUMERIC(6,2),
  
  -- Detailed Feedback
  strengths TEXT[],
  improvements TEXT[],
  missing_perspectives TEXT[],
  evaluator_feedback TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. UPSC Study Roadmap
CREATE TABLE IF NOT EXISTS public.upsc_study_roadmap (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Input Parameters
  target_exam_year INTEGER NOT NULL,
  preparation_start_date DATE NOT NULL,
  daily_study_hours NUMERIC(4,2) NOT NULL,
  is_working_professional BOOLEAN DEFAULT false,
  optional_subject TEXT,
  current_knowledge_level TEXT CHECK (current_knowledge_level IN ('beginner', 'intermediate', 'advanced')),
  
  -- Generated Roadmap
  roadmap_data JSONB NOT NULL,
  phase_wise_plan JSONB NOT NULL,
  daily_timetable JSONB,
  revision_cycles JSONB,
  mock_test_schedule JSONB,
  
  -- Progress Tracking
  current_phase TEXT,
  syllabus_completion_percentage JSONB,
  last_updated TIMESTAMPTZ DEFAULT now(),
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. UPSC Prelims Tests
CREATE TABLE IF NOT EXISTS public.upsc_prelims_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  test_type TEXT NOT NULL CHECK (test_type IN ('topic_based', 'mock_test', 'pyq_based', 'current_affairs')),
  test_name TEXT NOT NULL,
  
  -- Test Configuration
  total_questions INTEGER NOT NULL DEFAULT 100,
  duration_minutes INTEGER NOT NULL DEFAULT 120,
  subjects_covered TEXT[],
  topics_covered TEXT[],
  difficulty_level TEXT,
  
  -- Questions Data
  questions_data JSONB NOT NULL,
  
  -- Student Performance
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  time_taken_minutes INTEGER,
  questions_attempted INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  wrong_answers INTEGER DEFAULT 0,
  unattempted INTEGER DEFAULT 0,
  score NUMERIC(6,2),
  
  -- Analytics
  topic_wise_accuracy JSONB,
  time_per_question_avg NUMERIC(5,2),
  marked_for_review INTEGER[],
  student_answers JSONB,
  
  status TEXT DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_upsc_question_bank_subject ON public.upsc_question_bank(subject);
CREATE INDEX IF NOT EXISTS idx_upsc_question_bank_topic ON public.upsc_question_bank(topic);
CREATE INDEX IF NOT EXISTS idx_upsc_question_bank_year ON public.upsc_question_bank(year);
CREATE INDEX IF NOT EXISTS idx_upsc_question_bank_exam_type ON public.upsc_question_bank(exam_type);

CREATE INDEX IF NOT EXISTS idx_upsc_answer_practice_student ON public.upsc_answer_practice(student_id);
CREATE INDEX IF NOT EXISTS idx_upsc_answer_practice_date ON public.upsc_answer_practice(submitted_at);

CREATE INDEX IF NOT EXISTS idx_upsc_current_affairs_date ON public.upsc_current_affairs(published_date);
CREATE INDEX IF NOT EXISTS idx_upsc_current_affairs_category ON public.upsc_current_affairs(category);

CREATE INDEX IF NOT EXISTS idx_upsc_essay_practice_student ON public.upsc_essay_practice(student_id);
CREATE INDEX IF NOT EXISTS idx_upsc_study_roadmap_student ON public.upsc_study_roadmap(student_id);
CREATE INDEX IF NOT EXISTS idx_upsc_prelims_tests_student ON public.upsc_prelims_tests(student_id);

-- Enable RLS
ALTER TABLE public.upsc_question_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_answer_practice ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_current_affairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_essay_practice ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_study_roadmap ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_prelims_tests ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Question Bank: Read-only for all authenticated users
CREATE POLICY "Authenticated users can view question bank"
  ON public.upsc_question_bank FOR SELECT
  TO authenticated
  USING (true);

-- Answer Practice: Students can only access their own
CREATE POLICY "Students can view own answer practice"
  ON public.upsc_answer_practice FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Students can insert own answer practice"
  ON public.upsc_answer_practice FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Parents can view students answer practice"
  ON public.upsc_answer_practice FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = upsc_answer_practice.student_id
    )
  );

-- Current Affairs: Read-only for all authenticated users
CREATE POLICY "Authenticated users can view current affairs"
  ON public.upsc_current_affairs FOR SELECT
  TO authenticated
  USING (true);

-- Essay Practice: Students can only access their own
CREATE POLICY "Students can view own essays"
  ON public.upsc_essay_practice FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Students can insert own essays"
  ON public.upsc_essay_practice FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Parents can view students essays"
  ON public.upsc_essay_practice FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = upsc_essay_practice.student_id
    )
  );

-- Study Roadmap: Students can only access their own
CREATE POLICY "Students can manage own roadmap"
  ON public.upsc_study_roadmap FOR ALL
  TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Parents can view students roadmap"
  ON public.upsc_study_roadmap FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = upsc_study_roadmap.student_id
    )
  );

-- Prelims Tests: Students can only access their own
CREATE POLICY "Students can manage own prelims tests"
  ON public.upsc_prelims_tests FOR ALL
  TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Parents can view students prelims tests"
  ON public.upsc_prelims_tests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = upsc_prelims_tests.student_id
    )
  );

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_upsc_question_bank_updated_at BEFORE UPDATE ON public.upsc_question_bank FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_upsc_current_affairs_updated_at BEFORE UPDATE ON public.upsc_current_affairs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_upsc_study_roadmap_updated_at BEFORE UPDATE ON public.upsc_study_roadmap FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_upsc_prelims_tests_updated_at BEFORE UPDATE ON public.upsc_prelims_tests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();