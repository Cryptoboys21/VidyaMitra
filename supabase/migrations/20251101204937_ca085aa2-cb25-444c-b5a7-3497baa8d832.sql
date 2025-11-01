-- Create atomic function to increment question count with row-level locking
CREATE OR REPLACE FUNCTION public.increment_question_count(
  p_subscription_id UUID
)
RETURNS TABLE(
  allowed BOOLEAN,
  questions_used INTEGER,
  questions_limit INTEGER,
  plan_type TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_used INTEGER;
  v_current_limit INTEGER;
  v_plan TEXT;
BEGIN
  -- Lock the row and get current state
  -- FOR UPDATE prevents other transactions from reading/modifying this row
  SELECT subscriptions.questions_used, subscriptions.questions_limit, subscriptions.plan_type
  INTO v_current_used, v_current_limit, v_plan
  FROM subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;
  
  -- Check if subscription exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found';
  END IF;
  
  -- Check if under limit
  IF v_current_used < v_current_limit THEN
    -- Atomically increment
    UPDATE subscriptions
    SET questions_used = questions_used + 1
    WHERE id = p_subscription_id;
    
    -- Return success with new count
    RETURN QUERY SELECT 
      true,
      v_current_used + 1,
      v_current_limit,
      v_plan;
  ELSE
    -- At or over limit - do not increment
    RETURN QUERY SELECT 
      false,
      v_current_used,
      v_current_limit,
      v_plan;
  END IF;
END;
$$;