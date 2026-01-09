-- Add status tracking columns to curriculum_textbook_references
ALTER TABLE curriculum_textbook_references 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS topics_complete BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Add comment for status column
COMMENT ON COLUMN curriculum_textbook_references.status IS 'draft, index_uploaded, topics_added, published';

-- Create student_reference_mappings table for tracking which students mapped to which references
CREATE TABLE IF NOT EXISTS student_reference_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_textbook_id UUID REFERENCES student_textbooks(id) ON DELETE CASCADE,
  reference_textbook_id UUID REFERENCES curriculum_textbook_references(id) ON DELETE SET NULL,
  matched_at TIMESTAMPTZ DEFAULT now(),
  match_confidence NUMERIC DEFAULT 0,
  chapters_mapped INTEGER DEFAULT 0,
  topics_populated INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on student_reference_mappings
ALTER TABLE student_reference_mappings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for student_reference_mappings
CREATE POLICY "Users can view their own mappings" 
ON student_reference_mappings 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM student_textbooks st 
    WHERE st.id = student_textbook_id 
    AND st.student_id = auth.uid()
  )
);

CREATE POLICY "System can insert mappings" 
ON student_reference_mappings 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "System can update mappings" 
ON student_reference_mappings 
FOR UPDATE 
USING (true);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_student_reference_mappings_student_textbook ON student_reference_mappings(student_textbook_id);
CREATE INDEX IF NOT EXISTS idx_student_reference_mappings_reference ON student_reference_mappings(reference_textbook_id);

-- Create trigger for updated_at
CREATE TRIGGER update_student_reference_mappings_updated_at
BEFORE UPDATE ON student_reference_mappings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();