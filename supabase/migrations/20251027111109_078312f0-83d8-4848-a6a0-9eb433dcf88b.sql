-- Make grade nullable in curriculum_syllabus for college programs
ALTER TABLE public.curriculum_syllabus
ALTER COLUMN grade DROP NOT NULL;