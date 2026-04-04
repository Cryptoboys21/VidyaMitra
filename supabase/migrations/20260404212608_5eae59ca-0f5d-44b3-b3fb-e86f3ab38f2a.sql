-- Fix 1: Allow 'abandoned' status in mastery_test_sessions
ALTER TABLE public.mastery_test_sessions DROP CONSTRAINT IF EXISTS mastery_test_sessions_status_check;
ALTER TABLE public.mastery_test_sessions ADD CONSTRAINT mastery_test_sessions_status_check CHECK (status IN ('in_progress', 'completed', 'abandoned'));

-- Remove duplicate cron job
SELECT cron.unschedule('daily-cleanup-stuck-sessions');