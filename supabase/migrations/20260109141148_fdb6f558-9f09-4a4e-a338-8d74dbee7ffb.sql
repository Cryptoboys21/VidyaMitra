-- Phase 1: Add reference textbook linking to student_textbooks
ALTER TABLE student_textbooks 
ADD COLUMN IF NOT EXISTS reference_textbook_id UUID REFERENCES curriculum_textbook_references(id);

ALTER TABLE student_textbooks 
ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'upload';

-- Add check constraint for source_type
ALTER TABLE student_textbooks 
ADD CONSTRAINT student_textbooks_source_type_check 
CHECK (source_type IN ('upload', 'reference'));

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_student_textbooks_reference 
ON student_textbooks(reference_textbook_id) 
WHERE reference_textbook_id IS NOT NULL;

-- Add comment for clarity
COMMENT ON COLUMN student_textbooks.source_type IS 'upload = student uploaded index image, reference = uses admin-published reference textbook';