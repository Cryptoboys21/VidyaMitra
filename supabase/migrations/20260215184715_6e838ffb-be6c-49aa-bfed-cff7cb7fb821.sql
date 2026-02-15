-- Add onboarding_completed column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;

-- Update existing profiles to mark onboarding as completed (they've already been using the app)
UPDATE public.profiles SET onboarding_completed = true WHERE created_at < now() - interval '10 minutes';