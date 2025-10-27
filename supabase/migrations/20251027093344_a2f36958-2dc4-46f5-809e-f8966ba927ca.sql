-- Phase 3: Add tables for progressive learning system

-- Teaching sessions table (replaces the hint-only approach)
CREATE TABLE IF NOT EXISTS public.teaching_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE,
  tutor_type TEXT NOT NULL,
  session_type TEXT NOT NULL DEFAULT 'question_help', -- question_help, concept_explanation, practice, assessment
  topic TEXT,
  subject TEXT NOT NULL,
  academic_level TEXT NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  concepts_covered TEXT[] DEFAULT '{}'::text[],
  student_understanding_level INTEGER DEFAULT 0, -- 0-100 scale
  is_active BOOLEAN DEFAULT true,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_interaction_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Concept explanations table (AI-generated lessons)
CREATE TABLE IF NOT EXISTS public.concept_explanations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  concept_name TEXT NOT NULL,
  academic_level TEXT NOT NULL,
  explanation_content JSONB NOT NULL, -- Structured content with sections
  real_world_examples TEXT[],
  common_misconceptions TEXT[],
  prerequisites TEXT[],
  related_concepts TEXT[],
  difficulty_level TEXT NOT NULL,
  times_accessed INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Learning paths table (track student journey)
CREATE TABLE IF NOT EXISTS public.learning_paths (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  current_topic TEXT,
  topics_completed TEXT[] DEFAULT '{}'::text[],
  topics_in_progress TEXT[] DEFAULT '{}'::text[],
  concepts_mastered TEXT[] DEFAULT '{}'::text[],
  concepts_struggling TEXT[] DEFAULT '{}'::text[],
  total_teaching_time_minutes INTEGER DEFAULT 0,
  questions_asked INTEGER DEFAULT 0,
  practice_problems_completed INTEGER DEFAULT 0,
  overall_progress_percentage INTEGER DEFAULT 0,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, subject)
);

-- Enable RLS
ALTER TABLE public.teaching_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.concept_explanations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;

-- RLS Policies for teaching_sessions
CREATE POLICY "Students can view their own teaching sessions"
  ON public.teaching_sessions FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students can create their own teaching sessions"
  ON public.teaching_sessions FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own teaching sessions"
  ON public.teaching_sessions FOR UPDATE
  USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' teaching sessions"
  ON public.teaching_sessions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = teaching_sessions.student_id
    )
  );

-- RLS Policies for concept_explanations
CREATE POLICY "Students can view their own concept explanations"
  ON public.concept_explanations FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students can create their own concept explanations"
  ON public.concept_explanations FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own concept explanations"
  ON public.concept_explanations FOR UPDATE
  USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' concept explanations"
  ON public.concept_explanations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = concept_explanations.student_id
    )
  );

-- RLS Policies for learning_paths
CREATE POLICY "Students can view their own learning paths"
  ON public.learning_paths FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students can insert their own learning paths"
  ON public.learning_paths FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own learning paths"
  ON public.learning_paths FOR UPDATE
  USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' learning paths"
  ON public.learning_paths FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = learning_paths.student_id
    )
  );

-- Add indexes for performance
CREATE INDEX idx_teaching_sessions_student_id ON public.teaching_sessions(student_id);
CREATE INDEX idx_teaching_sessions_question_id ON public.teaching_sessions(question_id);
CREATE INDEX idx_teaching_sessions_is_active ON public.teaching_sessions(is_active);
CREATE INDEX idx_concept_explanations_student_subject ON public.concept_explanations(student_id, subject);
CREATE INDEX idx_learning_paths_student_subject ON public.learning_paths(student_id, subject);