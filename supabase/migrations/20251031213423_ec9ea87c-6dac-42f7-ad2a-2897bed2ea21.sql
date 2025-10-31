-- Add account_type to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS account_type TEXT DEFAULT 'trial' 
CHECK (account_type IN ('demo', 'trial', 'paid'));

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_profiles_account_type ON public.profiles(account_type);

-- Comment for clarity
COMMENT ON COLUMN public.profiles.account_type IS 
'User account type: demo (3 questions limit), trial (7-day full access), paid (unlimited)';