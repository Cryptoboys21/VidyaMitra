-- Create trigger to automatically calculate session duration when completed_at is set
CREATE OR REPLACE FUNCTION public.calculate_session_duration()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Calculate duration when completed_at is set
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL AND NEW.started_at IS NOT NULL THEN
    NEW.session_duration_minutes = GREATEST(1, EXTRACT(EPOCH FROM (NEW.completed_at - NEW.started_at)) / 60)::integer;
  END IF;
  
  -- Update last_interaction_at on any update
  NEW.last_interaction_at = NOW();
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists and create new one
DROP TRIGGER IF EXISTS calculate_session_duration_trigger ON teaching_sessions;

CREATE TRIGGER calculate_session_duration_trigger
BEFORE UPDATE ON teaching_sessions
FOR EACH ROW
EXECUTE FUNCTION calculate_session_duration();

-- Also update existing sessions that have completed_at but session_duration_minutes = 0
UPDATE teaching_sessions
SET session_duration_minutes = GREATEST(1, EXTRACT(EPOCH FROM (completed_at - started_at)) / 60)::integer
WHERE completed_at IS NOT NULL 
  AND started_at IS NOT NULL 
  AND session_duration_minutes = 0;