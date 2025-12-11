-- Add preferred_currency column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS preferred_currency text DEFAULT 'INR';

-- Add comment
COMMENT ON COLUMN public.profiles.preferred_currency IS 'User preferred currency for displaying prices';