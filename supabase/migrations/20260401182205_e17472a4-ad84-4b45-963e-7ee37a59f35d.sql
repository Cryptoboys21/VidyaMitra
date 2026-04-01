-- ============ FIX 1: Handwriting profiles - remove old public policy and duplicate ============
DROP POLICY IF EXISTS "Service role full access to handwriting profiles" ON public.student_handwriting_profiles;
DROP POLICY IF EXISTS "Students can read own handwriting profile" ON public.student_handwriting_profiles;

-- ============ FIX 2: Grade anomalies - restrict updates to admins only ============
DROP POLICY IF EXISTS "Authenticated users can update anomalies" ON public.grade_anomalies;

CREATE POLICY "Admins can update anomalies"
ON public.grade_anomalies
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ FIX 3: Realtime - add RLS on realtime.messages ============
ALTER TABLE IF EXISTS realtime.messages ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to listen only to channels that include their own user ID
CREATE POLICY "Users can only receive their own realtime messages"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  realtime.topic() = 'system' OR
  EXISTS (
    SELECT 1 WHERE realtime.topic() ~ ('^' || auth.uid()::text)
  ) OR
  EXISTS (
    SELECT 1 WHERE realtime.topic() ~ (auth.uid()::text || '$')
  ) OR
  realtime.topic() ~ auth.uid()::text
);