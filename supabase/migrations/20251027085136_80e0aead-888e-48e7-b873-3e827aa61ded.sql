-- Create storage bucket for textbook indices
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'textbook-indices',
  'textbook-indices',
  false,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']
);

-- Storage policies for textbook indices
CREATE POLICY "Students can upload their own textbook indices"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'textbook-indices' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Students can view their own textbook indices"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'textbook-indices' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Students can delete their own textbook indices"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'textbook-indices' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Table for storing textbook indices metadata
CREATE TABLE public.textbook_indices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  book_title TEXT,
  publisher TEXT,
  grade_level TEXT,
  image_url TEXT NOT NULL,
  extracted_chapters JSONB DEFAULT '[]'::jsonb,
  processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for personalized learning timelines
CREATE TABLE public.learning_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  textbook_index_id UUID NOT NULL REFERENCES textbook_indices(id) ON DELETE CASCADE,
  exam_date DATE NOT NULL,
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  current_chapter_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, textbook_index_id)
);

-- Enable RLS
ALTER TABLE public.textbook_indices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_timeline ENABLE ROW LEVEL SECURITY;

-- RLS policies for textbook_indices
CREATE POLICY "Students can view their own textbook indices"
ON public.textbook_indices
FOR SELECT
USING (student_id = auth.uid());

CREATE POLICY "Students can create their own textbook indices"
ON public.textbook_indices
FOR INSERT
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own textbook indices"
ON public.textbook_indices
FOR UPDATE
USING (student_id = auth.uid());

CREATE POLICY "Students can delete their own textbook indices"
ON public.textbook_indices
FOR DELETE
USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' textbook indices"
ON public.textbook_indices
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = textbook_indices.student_id
  )
);

-- RLS policies for learning_timeline
CREATE POLICY "Students can view their own learning timeline"
ON public.learning_timeline
FOR SELECT
USING (student_id = auth.uid());

CREATE POLICY "Students can create their own learning timeline"
ON public.learning_timeline
FOR INSERT
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own learning timeline"
ON public.learning_timeline
FOR UPDATE
USING (student_id = auth.uid());

CREATE POLICY "Students can delete their own learning timeline"
ON public.learning_timeline
FOR DELETE
USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' learning timeline"
ON public.learning_timeline
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = learning_timeline.student_id
  )
);

-- Trigger for updated_at on textbook_indices
CREATE TRIGGER update_textbook_indices_updated_at
BEFORE UPDATE ON public.textbook_indices
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Trigger for updated_at on learning_timeline
CREATE TRIGGER update_learning_timeline_updated_at
BEFORE UPDATE ON public.learning_timeline
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Indexes for performance
CREATE INDEX idx_textbook_indices_student_id ON public.textbook_indices(student_id);
CREATE INDEX idx_textbook_indices_status ON public.textbook_indices(processing_status);
CREATE INDEX idx_learning_timeline_student_id ON public.learning_timeline(student_id);
CREATE INDEX idx_learning_timeline_exam_date ON public.learning_timeline(exam_date);