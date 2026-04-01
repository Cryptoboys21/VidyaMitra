
-- Drop the insecure public UPDATE policy
DROP POLICY IF EXISTS "System can update mappings" ON public.student_reference_mappings;

-- Service role can update any mapping (for backend operations)
CREATE POLICY "Service role can update mappings"
  ON public.student_reference_mappings
  FOR UPDATE TO service_role
  USING (true)
  WITH CHECK (true);

-- Students can only update their own mappings
CREATE POLICY "Students can update own mappings"
  ON public.student_reference_mappings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.student_textbooks st
      WHERE st.id = student_textbook_id AND st.student_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.student_textbooks st
      WHERE st.id = student_textbook_id AND st.student_id = auth.uid()
    )
  );
