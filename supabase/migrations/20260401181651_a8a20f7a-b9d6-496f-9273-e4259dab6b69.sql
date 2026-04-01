-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Service role full access handwriting profiles" ON public.student_handwriting_profiles;

-- Add proper service_role-scoped policy
CREATE POLICY "Service role full access handwriting profiles"
ON public.student_handwriting_profiles
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Add policy for students to read their own profiles
CREATE POLICY "Students can read own handwriting profiles"
ON public.student_handwriting_profiles
FOR SELECT
TO authenticated
USING (auth.uid() = student_id);