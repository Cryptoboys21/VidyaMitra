
-- Drop the old function first (return type is changing)
DROP FUNCTION IF EXISTS public.award_educoins(uuid, integer, text, uuid, text);

-- Recreate with out_ prefixed return columns to avoid ambiguity
CREATE OR REPLACE FUNCTION public.award_educoins(p_user_id uuid, p_amount integer, p_source_type text, p_source_id uuid, p_description text)
 RETURNS TABLE(out_success boolean, out_new_balance integer, out_monthly_earned integer, out_monthly_limit_reached boolean, out_coins_awarded integer, out_error_message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_wallet RECORD;
  v_monthly RECORD;
  v_current_month TEXT;
  v_coins_to_award INTEGER;
  v_remaining_monthly INTEGER;
BEGIN
  v_current_month := to_char(CURRENT_DATE, 'YYYY-MM');
  
  -- Get or create wallet
  SELECT * INTO v_wallet
  FROM educoin_wallets
  WHERE educoin_wallets.user_id = p_user_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    INSERT INTO educoin_wallets (user_id, balance, lifetime_earned, monthly_earned, monthly_earned_reset_date)
    VALUES (p_user_id, 0, 0, 0, CURRENT_DATE)
    RETURNING * INTO v_wallet;
  END IF;
  
  -- Reset monthly if needed
  IF v_wallet.monthly_earned_reset_date < date_trunc('month', CURRENT_DATE)::date THEN
    UPDATE educoin_wallets
    SET monthly_earned = 0, monthly_earned_reset_date = CURRENT_DATE
    WHERE educoin_wallets.id = v_wallet.id;
    v_wallet.monthly_earned := 0;
  END IF;
  
  -- Get or create monthly limits record
  SELECT * INTO v_monthly
  FROM educoin_monthly_limits
  WHERE educoin_monthly_limits.user_id = p_user_id AND educoin_monthly_limits.month_year = v_current_month
  FOR UPDATE;
  
  IF NOT FOUND THEN
    INSERT INTO educoin_monthly_limits (user_id, month_year, earned_this_month, redemptions_count)
    VALUES (p_user_id, v_current_month, 0, 0)
    RETURNING * INTO v_monthly;
  END IF;
  
  -- Calculate remaining monthly allowance (max 2000 per month)
  v_remaining_monthly := 2000 - v_monthly.earned_this_month;
  
  IF v_remaining_monthly <= 0 THEN
    RETURN QUERY SELECT 
      false,
      v_wallet.balance,
      v_monthly.earned_this_month,
      true,
      0,
      'Monthly earning limit of 2000 EduCoins reached'::TEXT;
    RETURN;
  END IF;
  
  -- Cap the award at remaining monthly limit
  v_coins_to_award := LEAST(p_amount, v_remaining_monthly);
  
  -- Update wallet (no table prefix on SET target - PostgreSQL requires bare column names on SET left side)
  UPDATE educoin_wallets
  SET 
    balance = educoin_wallets.balance + v_coins_to_award,
    lifetime_earned = educoin_wallets.lifetime_earned + v_coins_to_award,
    monthly_earned = educoin_wallets.monthly_earned + v_coins_to_award
  WHERE educoin_wallets.id = v_wallet.id;
  
  -- Update monthly limits
  UPDATE educoin_monthly_limits
  SET earned_this_month = educoin_monthly_limits.earned_this_month + v_coins_to_award
  WHERE educoin_monthly_limits.id = v_monthly.id;
  
  -- Create transaction record (coins expire in 6 months)
  INSERT INTO educoin_transactions (
    user_id, wallet_id, transaction_type, amount, source_type, source_id, description, expires_at
  ) VALUES (
    p_user_id, v_wallet.id, 'earn', v_coins_to_award, p_source_type, p_source_id, p_description,
    now() + INTERVAL '6 months'
  );
  
  RETURN QUERY SELECT 
    true,
    v_wallet.balance + v_coins_to_award,
    v_monthly.earned_this_month + v_coins_to_award,
    (v_monthly.earned_this_month + v_coins_to_award) >= 2000,
    v_coins_to_award,
    NULL::TEXT;
END;
$function$;
