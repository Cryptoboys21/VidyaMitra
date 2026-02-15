CREATE POLICY "Users can create their own free subscription"
ON public.subscriptions
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id 
  AND plan_type = 'free'
  AND questions_limit = 10
  AND questions_used = 0
);