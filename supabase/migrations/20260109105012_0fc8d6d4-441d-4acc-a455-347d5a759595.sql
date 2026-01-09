-- Create student_textbooks table for managing multiple textbooks per student
CREATE TABLE public.student_textbooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  textbook_index_id UUID NOT NULL REFERENCES public.textbook_indices(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  total_chapters INTEGER DEFAULT 0,
  completed_chapters INTEGER DEFAULT 0,
  current_chapter_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, textbook_index_id)
);

-- Create chapter_topic_progress table for tracking individual topic progress
CREATE TABLE public.chapter_topic_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_textbook_id UUID NOT NULL REFERENCES public.student_textbooks(id) ON DELETE CASCADE,
  chapter_index INTEGER NOT NULL,
  chapter_title TEXT NOT NULL,
  topic_index INTEGER NOT NULL,
  topic_name TEXT NOT NULL,
  mastery_status TEXT DEFAULT 'locked' CHECK (mastery_status IN ('locked', 'unlocked', 'in_progress', 'mastered')),
  mastery_score NUMERIC DEFAULT 0,
  attempts INTEGER DEFAULT 0,
  last_attempt_at TIMESTAMPTZ,
  mastered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, student_textbook_id, chapter_index, topic_index)
);

-- Enable RLS on both tables
ALTER TABLE public.student_textbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_topic_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies for student_textbooks
CREATE POLICY "Students can view their own textbooks"
  ON public.student_textbooks FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own textbooks"
  ON public.student_textbooks FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own textbooks"
  ON public.student_textbooks FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Students can delete their own textbooks"
  ON public.student_textbooks FOR DELETE
  USING (auth.uid() = student_id);

-- RLS Policies for chapter_topic_progress
CREATE POLICY "Students can view their own topic progress"
  ON public.chapter_topic_progress FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own topic progress"
  ON public.chapter_topic_progress FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own topic progress"
  ON public.chapter_topic_progress FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Students can delete their own topic progress"
  ON public.chapter_topic_progress FOR DELETE
  USING (auth.uid() = student_id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_student_textbook_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_student_textbooks_updated_at
  BEFORE UPDATE ON public.student_textbooks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_student_textbook_updated_at();

CREATE TRIGGER update_chapter_topic_progress_updated_at
  BEFORE UPDATE ON public.chapter_topic_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.update_student_textbook_updated_at();

-- Create indexes for performance
CREATE INDEX idx_student_textbooks_student_id ON public.student_textbooks(student_id);
CREATE INDEX idx_student_textbooks_active ON public.student_textbooks(student_id, is_active);
CREATE INDEX idx_chapter_topic_progress_student ON public.chapter_topic_progress(student_id);
CREATE INDEX idx_chapter_topic_progress_textbook ON public.chapter_topic_progress(student_textbook_id);
CREATE INDEX idx_chapter_topic_progress_chapter ON public.chapter_topic_progress(student_textbook_id, chapter_index);