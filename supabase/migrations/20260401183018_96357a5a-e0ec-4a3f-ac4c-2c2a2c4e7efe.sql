
-- 1. Fix reference_chapter_topics: restrict writes to admin only
DROP POLICY IF EXISTS "Authenticated users can manage reference topics" ON public.reference_chapter_topics;

CREATE POLICY "Authenticated users can read reference topics"
ON public.reference_chapter_topics
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage reference topics"
ON public.reference_chapter_topics
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix educoin_redemptions: remove user INSERT policy (redemptions must go through edge function)
DROP POLICY IF EXISTS "Users can create their own redemptions" ON public.educoin_redemptions;
