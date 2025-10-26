-- Phase 1: Add subject tutor tracking and academic level support

-- Add tutor_type column to questions table to track which tutor handled the question
ALTER TABLE public.questions 
ADD COLUMN IF NOT EXISTS tutor_type TEXT DEFAULT 'general',
ADD COLUMN IF NOT EXISTS academic_level TEXT DEFAULT 'high-school',
ADD COLUMN IF NOT EXISTS detected_topic TEXT;

-- Add curriculum_type and preferred_language to profiles for global scalability
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS curriculum_type TEXT DEFAULT 'CBSE',
ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'English';

-- Add comments for documentation
COMMENT ON COLUMN questions.tutor_type IS 'Subject-specific tutor that handled this question (math, physics, chemistry, biology, computer-science, etc.)';
COMMENT ON COLUMN questions.academic_level IS 'Academic level: K-12, college, competitive-exam, professional';
COMMENT ON COLUMN questions.detected_topic IS 'AI-detected specific topic within the subject';
COMMENT ON COLUMN profiles.curriculum_type IS 'Curriculum standard: CBSE, ICSE, IB, Cambridge, State-Board, etc.';
COMMENT ON COLUMN profiles.preferred_language IS 'Student preferred language for tutoring: English, Hindi, Marathi, etc.';