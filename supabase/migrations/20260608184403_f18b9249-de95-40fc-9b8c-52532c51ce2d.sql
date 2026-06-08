DROP POLICY IF EXISTS "Experts can update their assigned reviews" ON public.ai_evaluation_review_queue;
DROP POLICY IF EXISTS "Experts update assigned reviews" ON public.ai_evaluation_review_queue;
DROP POLICY IF EXISTS "experts_update_assigned" ON public.ai_evaluation_review_queue;

CREATE POLICY "Experts can update only their assigned reviews"
ON public.ai_evaluation_review_queue
FOR UPDATE
TO authenticated
USING (
  assigned_to IN (SELECT id FROM public.expert_profiles WHERE user_id = auth.uid())
)
WITH CHECK (
  assigned_to IN (SELECT id FROM public.expert_profiles WHERE user_id = auth.uid())
);