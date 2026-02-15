
CREATE OR REPLACE FUNCTION public.rollback_question_count(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE subscriptions
  SET questions_used = GREATEST(0, questions_used - 1)
  WHERE user_id = p_user_id;
  
  RETURN FOUND;
END;
$$;
