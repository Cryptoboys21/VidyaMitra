-- Create beta_user_feedback table for tracking user feedback during beta testing
CREATE TABLE IF NOT EXISTS public.beta_user_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  feedback_text TEXT NOT NULL,
  sentiment TEXT CHECK (sentiment IN ('positive', 'negative', 'neutral')) DEFAULT 'neutral',
  category TEXT CHECK (category IN ('accuracy', 'ux', 'feature', 'bug')) DEFAULT 'ux',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.beta_user_feedback ENABLE ROW LEVEL SECURITY;

-- Allow users to insert their own feedback
CREATE POLICY "Users can insert their own feedback"
ON public.beta_user_feedback
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Allow users to view their own feedback
CREATE POLICY "Users can view their own feedback"
ON public.beta_user_feedback
FOR SELECT
USING (auth.uid() = user_id);

-- Allow admins to view all feedback
CREATE POLICY "Admins can view all feedback"
ON public.beta_user_feedback
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_beta_feedback_user_id ON public.beta_user_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_beta_feedback_created_at ON public.beta_user_feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_beta_feedback_category ON public.beta_user_feedback(category);
CREATE INDEX IF NOT EXISTS idx_beta_feedback_sentiment ON public.beta_user_feedback(sentiment);