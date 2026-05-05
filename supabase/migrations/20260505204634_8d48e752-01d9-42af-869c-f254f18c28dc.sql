CREATE OR REPLACE FUNCTION public.increment_question_count(p_subscription_id uuid)
 RETURNS TABLE(allowed boolean, questions_used integer, questions_limit integer, plan_type text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_used INTEGER;
  v_limit INTEGER;
  v_plan TEXT;
BEGIN
  SELECT s.questions_used, s.questions_limit, s.plan_type
  INTO v_used, v_limit, v_plan
  FROM subscriptions s
  WHERE s.id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found';
  END IF;

  IF v_used < v_limit THEN
    UPDATE subscriptions
    SET questions_used = subscriptions.questions_used + 1
    WHERE id = p_subscription_id;

    RETURN QUERY SELECT TRUE, v_used + 1, v_limit, v_plan;
  ELSE
    RETURN QUERY SELECT FALSE, v_used, v_limit, v_plan;
  END IF;
END;
$function$;