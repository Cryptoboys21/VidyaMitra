-- Add performance indexes for frequently queried columns (fixed version)
CREATE INDEX IF NOT EXISTS idx_questions_student_id ON public.questions(student_id);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON public.questions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_subject ON public.questions(subject);

CREATE INDEX IF NOT EXISTS idx_teaching_sessions_student_id ON public.teaching_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_started_at ON public.teaching_sessions(started_at DESC);

CREATE INDEX IF NOT EXISTS idx_practice_sessions_student_id ON public.practice_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_created_at ON public.practice_sessions(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_progress_student_id ON public.student_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_date ON public.student_progress(date DESC);

CREATE INDEX IF NOT EXISTS idx_learning_paths_student_id ON public.learning_paths(student_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_subject ON public.learning_paths(subject);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred_user_id ON public.referrals(referred_user_id);

-- Add composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_questions_student_subject ON public.questions(student_id, subject);
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_student_subject ON public.teaching_sessions(student_id, subject);

-- Add index for tutor conversations (using student_id)
CREATE INDEX IF NOT EXISTS idx_tutor_conversations_student_id ON public.tutor_conversations(student_id);
CREATE INDEX IF NOT EXISTS idx_tutor_conversations_created_at ON public.tutor_conversations(created_at DESC);