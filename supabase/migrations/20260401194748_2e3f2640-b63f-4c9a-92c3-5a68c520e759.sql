
DROP POLICY IF EXISTS "All authenticated users can view prompt adjustments" ON public.ai_prompt_adjustments;

CREATE POLICY "Admins can view prompt adjustments"
  ON public.ai_prompt_adjustments
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
