
DROP POLICY IF EXISTS "System can insert voice usage logs" ON public.voice_usage_logs;

CREATE POLICY "Users can insert own voice usage logs"
  ON public.voice_usage_logs
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
