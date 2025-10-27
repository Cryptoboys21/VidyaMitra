-- Create referral system tables
CREATE TABLE IF NOT EXISTS public.referral_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  total_referrals INTEGER DEFAULT 0,
  bonus_questions_earned INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  bonus_awarded BOOLEAN DEFAULT false,
  UNIQUE(referred_user_id)
);

CREATE TABLE IF NOT EXISTS public.demo_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  questions_asked INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  converted_to_user_id UUID REFERENCES auth.users(id),
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for referral_codes
CREATE POLICY "Users can view their own referral code"
  ON public.referral_codes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own referral code"
  ON public.referral_codes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own referral code"
  ON public.referral_codes FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for referrals
CREATE POLICY "Users can view their referrals"
  ON public.referrals FOR SELECT
  USING (auth.uid() = referrer_id OR auth.uid() = referred_user_id);

CREATE POLICY "System can create referrals"
  ON public.referrals FOR INSERT
  WITH CHECK (true);

-- RLS Policies for demo_sessions (public access for demo)
CREATE POLICY "Anyone can create demo sessions"
  ON public.demo_sessions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can view their demo session"
  ON public.demo_sessions FOR SELECT
  USING (true);

CREATE POLICY "Anyone can update their demo session"
  ON public.demo_sessions FOR UPDATE
  USING (true);

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  exists BOOLEAN;
BEGIN
  LOOP
    code := upper(substring(md5(random()::text) from 1 for 8));
    SELECT EXISTS(SELECT 1 FROM public.referral_codes WHERE referral_codes.code = code) INTO exists;
    EXIT WHEN NOT exists;
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to award referral bonus
CREATE OR REPLACE FUNCTION public.award_referral_bonus()
RETURNS TRIGGER AS $$
BEGIN
  -- Award 20 questions to referrer
  UPDATE public.subscriptions
  SET questions_limit = questions_limit + 20
  WHERE user_id = NEW.referrer_id;
  
  -- Award 20 questions to referred user
  UPDATE public.subscriptions
  SET questions_limit = questions_limit + 20
  WHERE user_id = NEW.referred_user_id;
  
  -- Update referral code stats
  UPDATE public.referral_codes
  SET total_referrals = total_referrals + 1,
      bonus_questions_earned = bonus_questions_earned + 20
  WHERE user_id = NEW.referrer_id;
  
  -- Mark bonus as awarded
  NEW.bonus_awarded = true;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to award bonus when referral is created
CREATE TRIGGER trigger_award_referral_bonus
  BEFORE INSERT ON public.referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.award_referral_bonus();

-- Add referral tracking to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referred_by_code TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_bonus_claimed BOOLEAN DEFAULT false;