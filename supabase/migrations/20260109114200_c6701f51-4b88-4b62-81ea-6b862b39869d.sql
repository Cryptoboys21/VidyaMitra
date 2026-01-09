-- Phase 1: Create reference_chapter_topics table for detailed topic management
CREATE TABLE IF NOT EXISTS public.reference_chapter_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_textbook_id UUID REFERENCES public.curriculum_textbook_references(id) ON DELETE CASCADE,
  chapter_index INTEGER NOT NULL,
  chapter_title TEXT NOT NULL,
  topic_index INTEGER NOT NULL,
  topic_name TEXT NOT NULL,
  sub_topics JSONB DEFAULT '[]',
  learning_objectives JSONB DEFAULT '[]',
  estimated_hours NUMERIC DEFAULT 1,
  prerequisite_topics TEXT[],
  difficulty_level TEXT DEFAULT 'medium',
  ai_tutor_function TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(reference_textbook_id, chapter_index, topic_index)
);

-- Add AI tutor function column to curriculum_textbook_references
ALTER TABLE public.curriculum_textbook_references 
ADD COLUMN IF NOT EXISTS ai_tutor_function TEXT;

-- Add topics enhancement tracking to textbook_indices
ALTER TABLE public.textbook_indices 
ADD COLUMN IF NOT EXISTS topics_source TEXT DEFAULT 'extracted',
ADD COLUMN IF NOT EXISTS topics_enhanced BOOLEAN DEFAULT false;

-- Enable RLS
ALTER TABLE public.reference_chapter_topics ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read reference topics (for learning)
CREATE POLICY "Anyone can view reference topics" 
ON public.reference_chapter_topics FOR SELECT USING (true);

-- Allow authenticated users to manage (for admin functionality)
CREATE POLICY "Authenticated users can manage reference topics"
ON public.reference_chapter_topics FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_reference_topics_textbook_chapter 
ON public.reference_chapter_topics(reference_textbook_id, chapter_index);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_reference_topics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_reference_chapter_topics_updated_at ON public.reference_chapter_topics;
CREATE TRIGGER update_reference_chapter_topics_updated_at
BEFORE UPDATE ON public.reference_chapter_topics
FOR EACH ROW
EXECUTE FUNCTION update_reference_topics_updated_at();