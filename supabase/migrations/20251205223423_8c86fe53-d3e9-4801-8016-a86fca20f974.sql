-- Create educoin_wallets table
CREATE TABLE public.educoin_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  balance INTEGER NOT NULL DEFAULT 0,
  lifetime_earned INTEGER NOT NULL DEFAULT 0,
  lifetime_redeemed INTEGER NOT NULL DEFAULT 0,
  monthly_earned INTEGER NOT NULL DEFAULT 0,
  monthly_earned_reset_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create educoin_transactions table
CREATE TABLE public.educoin_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  wallet_id UUID NOT NULL REFERENCES public.educoin_wallets(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earn', 'redeem', 'expire', 'bonus')),
  amount INTEGER NOT NULL,
  source_type TEXT NOT NULL,
  source_id UUID,
  description TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_expired BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create educoin_redemptions table
CREATE TABLE public.educoin_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  wallet_id UUID NOT NULL REFERENCES public.educoin_wallets(id) ON DELETE CASCADE,
  voucher_brand TEXT NOT NULL,
  voucher_category TEXT NOT NULL,
  coins_spent INTEGER NOT NULL CHECK (coins_spent >= 500),
  voucher_value_inr INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  voucher_code TEXT,
  delivered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create educoin_monthly_limits table
CREATE TABLE public.educoin_monthly_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  month_year TEXT NOT NULL,
  earned_this_month INTEGER NOT NULL DEFAULT 0,
  redemptions_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, month_year)
);

-- Create indexes for better performance
CREATE INDEX idx_educoin_wallets_user_id ON public.educoin_wallets(user_id);
CREATE INDEX idx_educoin_transactions_user_id ON public.educoin_transactions(user_id);
CREATE INDEX idx_educoin_transactions_wallet_id ON public.educoin_transactions(wallet_id);
CREATE INDEX idx_educoin_transactions_expires_at ON public.educoin_transactions(expires_at) WHERE expires_at IS NOT NULL AND is_expired = false;
CREATE INDEX idx_educoin_redemptions_user_id ON public.educoin_redemptions(user_id);
CREATE INDEX idx_educoin_redemptions_status ON public.educoin_redemptions(status);
CREATE INDEX idx_educoin_monthly_limits_user_month ON public.educoin_monthly_limits(user_id, month_year);

-- Enable RLS
ALTER TABLE public.educoin_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educoin_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educoin_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educoin_monthly_limits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for educoin_wallets
CREATE POLICY "Users can view their own wallet"
ON public.educoin_wallets FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own wallet"
ON public.educoin_wallets FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can manage all wallets"
ON public.educoin_wallets FOR ALL
USING (true)
WITH CHECK (true);

-- RLS Policies for educoin_transactions
CREATE POLICY "Users can view their own transactions"
ON public.educoin_transactions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all transactions"
ON public.educoin_transactions FOR ALL
USING (true)
WITH CHECK (true);

-- RLS Policies for educoin_redemptions
CREATE POLICY "Users can view their own redemptions"
ON public.educoin_redemptions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own redemptions"
ON public.educoin_redemptions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can manage all redemptions"
ON public.educoin_redemptions FOR ALL
USING (true)
WITH CHECK (true);

-- RLS Policies for educoin_monthly_limits
CREATE POLICY "Users can view their own monthly limits"
ON public.educoin_monthly_limits FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all monthly limits"
ON public.educoin_monthly_limits FOR ALL
USING (true)
WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_educoin_updated_at()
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

-- Triggers for updated_at
CREATE TRIGGER update_educoin_wallets_updated_at
BEFORE UPDATE ON public.educoin_wallets
FOR EACH ROW EXECUTE FUNCTION public.update_educoin_updated_at();

CREATE TRIGGER update_educoin_redemptions_updated_at
BEFORE UPDATE ON public.educoin_redemptions
FOR EACH ROW EXECUTE FUNCTION public.update_educoin_updated_at();

CREATE TRIGGER update_educoin_monthly_limits_updated_at
BEFORE UPDATE ON public.educoin_monthly_limits
FOR EACH ROW EXECUTE FUNCTION public.update_educoin_updated_at();

-- Function to atomically award educoins
CREATE OR REPLACE FUNCTION public.award_educoins(
  p_user_id UUID,
  p_amount INTEGER,
  p_source_type TEXT,
  p_source_id UUID,
  p_description TEXT
)
RETURNS TABLE(
  success BOOLEAN,
  new_balance INTEGER,
  monthly_earned INTEGER,
  monthly_limit_reached BOOLEAN,
  coins_awarded INTEGER,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  WHERE user_id = p_user_id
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
    WHERE id = v_wallet.id;
    v_wallet.monthly_earned := 0;
  END IF;
  
  -- Get or create monthly limits record
  SELECT * INTO v_monthly
  FROM educoin_monthly_limits
  WHERE user_id = p_user_id AND month_year = v_current_month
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
  
  -- Update wallet
  UPDATE educoin_wallets
  SET 
    balance = balance + v_coins_to_award,
    lifetime_earned = lifetime_earned + v_coins_to_award,
    monthly_earned = monthly_earned + v_coins_to_award
  WHERE id = v_wallet.id;
  
  -- Update monthly limits
  UPDATE educoin_monthly_limits
  SET earned_this_month = earned_this_month + v_coins_to_award
  WHERE id = v_monthly.id;
  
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
$$;

-- Function to atomically redeem educoins
CREATE OR REPLACE FUNCTION public.redeem_educoins(
  p_user_id UUID,
  p_coins_amount INTEGER,
  p_voucher_brand TEXT,
  p_voucher_category TEXT
)
RETURNS TABLE(
  success BOOLEAN,
  redemption_id UUID,
  new_balance INTEGER,
  voucher_value_inr INTEGER,
  redemptions_this_month INTEGER,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_monthly RECORD;
  v_current_month TEXT;
  v_redemption_id UUID;
  v_voucher_value INTEGER;
BEGIN
  v_current_month := to_char(CURRENT_DATE, 'YYYY-MM');
  
  -- Validate minimum redemption
  IF p_coins_amount < 500 THEN
    RETURN QUERY SELECT 
      false, NULL::UUID, 0, 0, 0, 'Minimum redemption is 500 EduCoins'::TEXT;
    RETURN;
  END IF;
  
  -- Get wallet
  SELECT * INTO v_wallet
  FROM educoin_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT 
      false, NULL::UUID, 0, 0, 0, 'Wallet not found'::TEXT;
    RETURN;
  END IF;
  
  -- Check balance
  IF v_wallet.balance < p_coins_amount THEN
    RETURN QUERY SELECT 
      false, NULL::UUID, v_wallet.balance, 0, 0, 'Insufficient balance'::TEXT;
    RETURN;
  END IF;
  
  -- Get or create monthly limits
  SELECT * INTO v_monthly
  FROM educoin_monthly_limits
  WHERE user_id = p_user_id AND month_year = v_current_month
  FOR UPDATE;
  
  IF NOT FOUND THEN
    INSERT INTO educoin_monthly_limits (user_id, month_year, earned_this_month, redemptions_count)
    VALUES (p_user_id, v_current_month, 0, 0)
    RETURNING * INTO v_monthly;
  END IF;
  
  -- Check monthly redemption limit (max 3 per month)
  IF v_monthly.redemptions_count >= 3 THEN
    RETURN QUERY SELECT 
      false, NULL::UUID, v_wallet.balance, 0, v_monthly.redemptions_count,
      'Maximum 3 redemptions per month reached'::TEXT;
    RETURN;
  END IF;
  
  -- Calculate voucher value (100 coins = ₹10)
  v_voucher_value := (p_coins_amount / 100) * 10;
  
  -- Deduct from wallet
  UPDATE educoin_wallets
  SET 
    balance = balance - p_coins_amount,
    lifetime_redeemed = lifetime_redeemed + p_coins_amount
  WHERE id = v_wallet.id;
  
  -- Increment redemption count
  UPDATE educoin_monthly_limits
  SET redemptions_count = redemptions_count + 1
  WHERE id = v_monthly.id;
  
  -- Create redemption record
  INSERT INTO educoin_redemptions (
    user_id, wallet_id, voucher_brand, voucher_category, coins_spent, voucher_value_inr, status
  ) VALUES (
    p_user_id, v_wallet.id, p_voucher_brand, p_voucher_category, p_coins_amount, v_voucher_value, 'pending'
  )
  RETURNING id INTO v_redemption_id;
  
  -- Create transaction record
  INSERT INTO educoin_transactions (
    user_id, wallet_id, transaction_type, amount, source_type, source_id, description
  ) VALUES (
    p_user_id, v_wallet.id, 'redeem', -p_coins_amount, 'redemption', v_redemption_id,
    'Redeemed for ' || p_voucher_brand || ' voucher worth ₹' || v_voucher_value
  );
  
  RETURN QUERY SELECT 
    true,
    v_redemption_id,
    v_wallet.balance - p_coins_amount,
    v_voucher_value,
    v_monthly.redemptions_count + 1,
    NULL::TEXT;
END;
$$;

-- Function to get wallet summary
CREATE OR REPLACE FUNCTION public.get_educoin_wallet_summary(p_user_id UUID)
RETURNS TABLE(
  wallet_id UUID,
  balance INTEGER,
  lifetime_earned INTEGER,
  lifetime_redeemed INTEGER,
  monthly_earned INTEGER,
  monthly_remaining INTEGER,
  redemptions_this_month INTEGER,
  redemptions_remaining INTEGER,
  expiring_soon INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet RECORD;
  v_monthly RECORD;
  v_current_month TEXT;
  v_expiring INTEGER;
BEGIN
  v_current_month := to_char(CURRENT_DATE, 'YYYY-MM');
  
  -- Get wallet
  SELECT * INTO v_wallet
  FROM educoin_wallets
  WHERE user_id = p_user_id;
  
  IF NOT FOUND THEN
    -- Create wallet if not exists
    INSERT INTO educoin_wallets (user_id)
    VALUES (p_user_id)
    RETURNING * INTO v_wallet;
  END IF;
  
  -- Get monthly limits
  SELECT * INTO v_monthly
  FROM educoin_monthly_limits
  WHERE user_id = p_user_id AND month_year = v_current_month;
  
  IF NOT FOUND THEN
    INSERT INTO educoin_monthly_limits (user_id, month_year)
    VALUES (p_user_id, v_current_month)
    RETURNING * INTO v_monthly;
  END IF;
  
  -- Calculate expiring soon (within 30 days)
  SELECT COALESCE(SUM(amount), 0) INTO v_expiring
  FROM educoin_transactions
  WHERE user_id = p_user_id
    AND transaction_type = 'earn'
    AND is_expired = false
    AND expires_at IS NOT NULL
    AND expires_at <= now() + INTERVAL '30 days'
    AND expires_at > now();
  
  RETURN QUERY SELECT
    v_wallet.id,
    v_wallet.balance,
    v_wallet.lifetime_earned,
    v_wallet.lifetime_redeemed,
    COALESCE(v_monthly.earned_this_month, 0),
    2000 - COALESCE(v_monthly.earned_this_month, 0),
    COALESCE(v_monthly.redemptions_count, 0),
    3 - COALESCE(v_monthly.redemptions_count, 0),
    v_expiring;
END;
$$;