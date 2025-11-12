-- Phase 1: Database Schema Fixes

-- 1.1: Clean up existing duplicate baselines FIRST (keep earliest, delete others)
WITH ranked_baselines AS (
  SELECT id, 
         ROW_NUMBER() OVER (PARTITION BY student_id, subject 
                            ORDER BY upload_date ASC) as rn
  FROM student_grades
  WHERE grade_type = 'baseline'
)
DELETE FROM student_grades
WHERE id IN (
  SELECT id FROM ranked_baselines WHERE rn > 1
);

-- 1.2: Now add unique constraint for baseline using partial index
-- (prevents multiple baselines per student/subject)
CREATE UNIQUE INDEX IF NOT EXISTS unique_student_subject_baseline 
ON student_grades (student_id, subject, grade_type) 
WHERE (grade_type = 'baseline');

-- 1.3: Add helper function to get original baseline
CREATE OR REPLACE FUNCTION get_original_baseline(p_student_id UUID, p_subject TEXT)
RETURNS NUMERIC AS $$
  SELECT percentage
  FROM student_grades
  WHERE student_id = p_student_id 
    AND subject = p_subject 
    AND grade_type = 'baseline'
  ORDER BY upload_date ASC
  LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public;

-- Phase 5: Verify RLS - Add INSERT policy if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'student_grades' 
      AND policyname = 'Students can insert their own grades'
  ) THEN
    CREATE POLICY "Students can insert their own grades"
    ON student_grades
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = student_id);
  END IF;
END $$;