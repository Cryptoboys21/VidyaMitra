-- Add missing columns to learning_timeline table for proper progress tracking
ALTER TABLE public.learning_timeline 
ADD COLUMN IF NOT EXISTS subject TEXT,
ADD COLUMN IF NOT EXISTS current_chapter INTEGER DEFAULT 1;

-- Update existing records with subject from textbook_indices
UPDATE public.learning_timeline lt
SET subject = ti.subject
FROM public.textbook_indices ti
WHERE lt.textbook_index_id = ti.id
AND lt.subject IS NULL;

-- Now make subject NOT NULL since all existing records are updated
ALTER TABLE public.learning_timeline 
ALTER COLUMN subject SET NOT NULL;

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_learning_timeline_student_subject 
ON public.learning_timeline(student_id, subject);

-- Add comment for documentation
COMMENT ON COLUMN public.learning_timeline.current_chapter IS 'Current chapter number the student is on (1-based)';
COMMENT ON COLUMN public.learning_timeline.subject IS 'Subject of the textbook (Math, Physics, Chemistry, etc.)';
