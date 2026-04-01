
-- FIX 1: EduCoin wallet initial balance manipulation
DROP POLICY IF EXISTS "Users can create their own wallet" ON public.educoin_wallets;
DROP POLICY IF EXISTS "Users can insert their own wallet" ON public.educoin_wallets;

CREATE POLICY "Users can create zero-balance wallet"
  ON public.educoin_wallets
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND balance = 0
    AND lifetime_earned = 0
    AND monthly_earned = 0
    AND lifetime_redeemed = 0
  );

-- FIX 2: Contact form spam prevention
DROP POLICY IF EXISTS "Anyone can insert contact submissions" ON public.contact_submissions;
DROP POLICY IF EXISTS "Users can insert contact submissions" ON public.contact_submissions;

CREATE POLICY "Authenticated users can submit contact forms"
  ON public.contact_submissions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id OR user_id IS NULL
  );

-- Add validation trigger for contact submissions
CREATE OR REPLACE FUNCTION public.validate_contact_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF length(NEW.name) > 200 THEN
    RAISE EXCEPTION 'Name exceeds maximum length';
  END IF;
  IF length(NEW.email) > 320 THEN
    RAISE EXCEPTION 'Email exceeds maximum length';
  END IF;
  IF length(NEW.subject) > 500 THEN
    RAISE EXCEPTION 'Subject exceeds maximum length';
  END IF;
  IF length(NEW.message) > 5000 THEN
    RAISE EXCEPTION 'Message exceeds maximum length';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_contact_submission_data
  BEFORE INSERT ON public.contact_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_contact_submission();
