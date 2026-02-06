-- Drop the old 8-parameter overload of submit_mastery_answer_atomic
-- This eliminates PostgreSQL function overload ambiguity
DROP FUNCTION IF EXISTS public.submit_mastery_answer_atomic(uuid, uuid, text, text, text, boolean, text, text);