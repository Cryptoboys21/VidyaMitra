-- Phase 3: Exam Preparation - Answer verification and practice mode

-- Create answer_verifications table for student answer checking
CREATE TABLE IF NOT EXISTS public.answer_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_answer TEXT NOT NULL,
  is_correct BOOLEAN,
  tutor_feedback TEXT,
  verification_method TEXT NOT NULL, -- 'ai-check', 'self-assessment'
  verified_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create practice_sessions table for timed practice
CREATE TABLE IF NOT EXISTS public.practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  exam_type TEXT, -- 'JEE', 'NEET', 'UPSC', 'SAT', 'general'
  academic_level TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  questions_count INTEGER NOT NULL DEFAULT 10,
  score INTEGER DEFAULT 0,
  total_questions INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'completed', 'abandoned'
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create practice_questions table for questions in practice sessions
CREATE TABLE IF NOT EXISTS public.practice_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.practice_sessions(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.questions(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  topic TEXT,
  student_answer TEXT,
  is_correct BOOLEAN,
  time_spent_seconds INTEGER DEFAULT 0,
  answered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add exam_type column to questions table
ALTER TABLE public.questions
ADD COLUMN IF NOT EXISTS exam_type TEXT,
ADD COLUMN IF NOT EXISTS difficulty_level TEXT;

-- Enable RLS
ALTER TABLE public.answer_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_questions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for answer_verifications
CREATE POLICY "Students can view their own verifications"
ON public.answer_verifications
FOR SELECT
TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "Students can create their own verifications"
ON public.answer_verifications
FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Parents can view their students' verifications"
ON public.answer_verifications
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = answer_verifications.student_id
  )
);

-- RLS Policies for practice_sessions
CREATE POLICY "Students can view their own practice sessions"
ON public.practice_sessions
FOR SELECT
TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "Students can create their own practice sessions"
ON public.practice_sessions
FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own practice sessions"
ON public.practice_sessions
FOR UPDATE
TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' practice sessions"
ON public.practice_sessions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = practice_sessions.student_id
  )
);

-- RLS Policies for practice_questions
CREATE POLICY "Students can view questions in their sessions"
ON public.practice_questions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = practice_questions.session_id
    AND practice_sessions.student_id = auth.uid()
  )
);

CREATE POLICY "Students can insert questions in their sessions"
ON public.practice_questions
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = practice_questions.session_id
    AND practice_sessions.student_id = auth.uid()
  )
);

CREATE POLICY "Students can update questions in their sessions"
ON public.practice_questions
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM practice_sessions
    WHERE practice_sessions.id = practice_questions.session_id
    AND practice_sessions.student_id = auth.uid()
  )
);

-- Create indexes for performance
CREATE INDEX idx_answer_verifications_question ON answer_verifications(question_id);
CREATE INDEX idx_answer_verifications_student ON answer_verifications(student_id);
CREATE INDEX idx_practice_sessions_student ON practice_sessions(student_id);
CREATE INDEX idx_practice_sessions_status ON practice_sessions(status);
CREATE INDEX idx_practice_questions_session ON practice_questions(session_id);

COMMENT ON TABLE answer_verifications IS 'Stores student answer attempts with AI verification and feedback';
COMMENT ON TABLE practice_sessions IS 'Timed practice sessions for exam preparation';
COMMENT ON TABLE practice_questions IS 'Questions attempted during practice sessions';