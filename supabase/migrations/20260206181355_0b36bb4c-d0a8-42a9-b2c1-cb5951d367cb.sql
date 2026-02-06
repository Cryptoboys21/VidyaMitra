ALTER TABLE public.mastery_test_sessions
  ADD COLUMN IF NOT EXISTS student_textbook_id uuid REFERENCES public.student_textbooks(id),
  ADD COLUMN IF NOT EXISTS chapter_index integer,
  ADD COLUMN IF NOT EXISTS topic_index integer;