-- Add database indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_questions_student_id ON public.questions(student_id);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON public.questions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hints_question_id ON public.hints(question_id);
CREATE INDEX IF NOT EXISTS idx_tutor_conversations_student_id ON public.tutor_conversations(student_id);
CREATE INDEX IF NOT EXISTS idx_tutor_conversations_question_id ON public.tutor_conversations(question_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_student_id ON public.learning_paths(student_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_student_id ON public.student_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_demo_sessions_user_id ON public.demo_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred_user_id ON public.referrals(referred_user_id);
CREATE INDEX IF NOT EXISTS idx_textbook_indices_student_id ON public.textbook_indices(student_id);
CREATE INDEX IF NOT EXISTS idx_learning_timeline_student_id ON public.learning_timeline(student_id);

-- Add rate limiting table for demo endpoint
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  request_count INTEGER DEFAULT 1,
  window_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_user_endpoint ON public.rate_limits(user_id, endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window_start ON public.rate_limits(window_start);

-- Enable RLS on rate_limits
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- RLS policies for rate_limits
CREATE POLICY "Users can view their own rate limits"
  ON public.rate_limits FOR SELECT
  USING (auth.uid() = user_id);

-- Add composite index for better query performance on questions
CREATE INDEX IF NOT EXISTS idx_questions_student_subject ON public.questions(student_id, subject);

-- Add index for learning paths subject lookups
CREATE INDEX IF NOT EXISTS idx_learning_paths_student_subject ON public.learning_paths(student_id, subject);