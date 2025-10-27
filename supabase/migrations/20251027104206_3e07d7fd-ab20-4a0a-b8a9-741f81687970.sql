-- Phase 1: Expand Grade & Board Support

-- Add new fields to profiles table for board/state/medium support
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS state text,
ADD COLUMN IF NOT EXISTS medium text DEFAULT 'English';

-- Update curriculum_type to support more boards
COMMENT ON COLUMN public.profiles.curriculum_type IS 'CBSE, ICSE, IB, or State Board name';
COMMENT ON COLUMN public.profiles.state IS 'State name for State Board students';
COMMENT ON COLUMN public.profiles.medium IS 'Medium of instruction: English, Hindi, or Regional language';

-- Create curriculum_syllabus table for board-specific syllabus
CREATE TABLE IF NOT EXISTS public.curriculum_syllabus (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  board text NOT NULL,
  grade integer NOT NULL CHECK (grade >= 3 AND grade <= 12),
  subject text NOT NULL,
  topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(board, grade, subject)
);

ALTER TABLE public.curriculum_syllabus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view curriculum syllabus"
ON public.curriculum_syllabus
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Phase 3: Dual Mode - Teaching vs Hints

-- Add mode fields to practice_sessions
ALTER TABLE public.practice_sessions
ADD COLUMN IF NOT EXISTS mode text DEFAULT 'practice' CHECK (mode IN ('practice', 'test')),
ADD COLUMN IF NOT EXISTS hints_allowed boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS hint_penalty_percentage integer DEFAULT 10;

-- Create question_attempts table for detailed scoring
CREATE TABLE IF NOT EXISTS public.question_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id uuid REFERENCES public.questions(id),
  student_id uuid NOT NULL,
  session_id uuid REFERENCES public.practice_sessions(id),
  hints_used_count integer DEFAULT 0,
  time_taken_seconds integer DEFAULT 0,
  is_correct boolean,
  student_answer text,
  base_score integer DEFAULT 10,
  hint_penalty integer DEFAULT 0,
  final_score integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  answered_at timestamp with time zone
);

ALTER TABLE public.question_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view their own attempts"
ON public.question_attempts
FOR SELECT
USING (student_id = auth.uid());

CREATE POLICY "Students can create their own attempts"
ON public.question_attempts
FOR INSERT
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own attempts"
ON public.question_attempts
FOR UPDATE
USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' attempts"
ON public.question_attempts
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = question_attempts.student_id
  )
);

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_question_attempts_student_id ON public.question_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_question_attempts_session_id ON public.question_attempts(session_id);
CREATE INDEX IF NOT EXISTS idx_curriculum_syllabus_lookup ON public.curriculum_syllabus(board, grade, subject);

-- Update trigger for curriculum_syllabus
CREATE TRIGGER update_curriculum_syllabus_updated_at
BEFORE UPDATE ON public.curriculum_syllabus
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();