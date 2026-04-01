
-- =============================================
-- FIX 1: Prevent subscription duplication bypass
-- =============================================

-- Add unique constraint on user_id to prevent duplicate subscriptions
ALTER TABLE public.subscriptions
  ADD CONSTRAINT subscriptions_user_id_unique UNIQUE (user_id);

-- Drop the old INSERT policy that allowed unlimited free plan creation
DROP POLICY IF EXISTS "Users can create their own free subscription" ON public.subscriptions;

-- New INSERT policy: only if no existing subscription
CREATE POLICY "Users can create initial free subscription"
  ON public.subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND plan_type = 'free'
    AND questions_limit = 10
    AND questions_used = 0
    AND NOT EXISTS (
      SELECT 1 FROM public.subscriptions s WHERE s.user_id = auth.uid()
    )
  );

-- =============================================
-- FIX 2: Prevent demo session anonymous flooding
-- =============================================

-- Drop the permissive public INSERT policy
DROP POLICY IF EXISTS "Anyone can create demo sessions" ON public.demo_sessions;

-- Replace with authenticated-only INSERT policy
CREATE POLICY "Authenticated users can create demo sessions"
  ON public.demo_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Add a trigger to validate demo session data size
CREATE OR REPLACE FUNCTION public.validate_demo_session_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Reject oversized conversation_history (max 50KB)
  IF NEW.conversation_history IS NOT NULL AND
     octet_length(NEW.conversation_history::text) > 51200 THEN
    RAISE EXCEPTION 'conversation_history exceeds maximum allowed size';
  END IF;

  -- Limit session_id length
  IF length(NEW.session_id) > 100 THEN
    RAISE EXCEPTION 'session_id exceeds maximum allowed length';
  END IF;

  -- Limit questions_asked to reasonable range
  IF NEW.questions_asked IS NOT NULL AND NEW.questions_asked > 10 THEN
    RAISE EXCEPTION 'questions_asked exceeds maximum allowed value';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_demo_session_data
  BEFORE INSERT OR UPDATE ON public.demo_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_demo_session_insert();
