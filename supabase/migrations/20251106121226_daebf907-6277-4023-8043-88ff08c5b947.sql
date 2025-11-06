-- Fix search_path for the update function (proper order)
DROP TRIGGER IF EXISTS update_verified_answers_timestamp ON public.verified_answers;
DROP FUNCTION IF EXISTS update_verified_answers_updated_at();

CREATE OR REPLACE FUNCTION update_verified_answers_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_verified_answers_timestamp
BEFORE UPDATE ON public.verified_answers
FOR EACH ROW
EXECUTE FUNCTION update_verified_answers_updated_at();