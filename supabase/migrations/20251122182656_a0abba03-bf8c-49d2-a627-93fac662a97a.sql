-- Add competitive exam fields to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS exam_prep_stage TEXT,
ADD COLUMN IF NOT EXISTS target_exam_year INTEGER,
ADD COLUMN IF NOT EXISTS preferred_services TEXT[];

-- Add comment for documentation
COMMENT ON COLUMN profiles.exam_prep_stage IS 'Preparation stage for competitive exams (prelims, mains, interview, beginner)';
COMMENT ON COLUMN profiles.target_exam_year IS 'Target year for competitive exam';
COMMENT ON COLUMN profiles.preferred_services IS 'Array of preferred civil services (IAS, IPS, IFS, etc.)';