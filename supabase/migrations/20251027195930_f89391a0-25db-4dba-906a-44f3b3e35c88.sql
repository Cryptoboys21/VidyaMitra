-- Add session_duration_minutes to teaching_sessions
ALTER TABLE public.teaching_sessions 
ADD COLUMN IF NOT EXISTS session_duration_minutes INTEGER DEFAULT 0;

-- Create function to calculate session duration
CREATE OR REPLACE FUNCTION calculate_session_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
    NEW.session_duration_minutes = EXTRACT(EPOCH FROM (NEW.completed_at - NEW.started_at)) / 60;
  END IF;
  
  -- Update last_interaction_at on any update
  NEW.last_interaction_at = NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for session duration calculation
DROP TRIGGER IF EXISTS update_session_duration ON public.teaching_sessions;
CREATE TRIGGER update_session_duration
  BEFORE UPDATE ON public.teaching_sessions
  FOR EACH ROW
  EXECUTE FUNCTION calculate_session_duration();

-- Create function to auto-update learning paths
CREATE OR REPLACE FUNCTION update_learning_path_from_session()
RETURNS TRIGGER AS $$
DECLARE
  existing_path RECORD;
BEGIN
  -- Get existing learning path
  SELECT * INTO existing_path
  FROM public.learning_paths
  WHERE student_id = NEW.student_id AND subject = NEW.subject;
  
  IF existing_path IS NULL THEN
    -- Create new learning path
    INSERT INTO public.learning_paths (
      student_id,
      subject,
      current_topic,
      topics_in_progress,
      concepts_covered,
      questions_asked,
      total_teaching_time_minutes,
      last_activity_at
    ) VALUES (
      NEW.student_id,
      NEW.subject,
      NEW.topic,
      ARRAY[NEW.topic],
      COALESCE((NEW.concepts_covered)::text[], ARRAY[]::text[]),
      1,
      COALESCE(NEW.session_duration_minutes, 0),
      NOW()
    );
  ELSE
    -- Update existing path
    UPDATE public.learning_paths
    SET
      current_topic = NEW.topic,
      topics_in_progress = CASE 
        WHEN NEW.topic = ANY(topics_in_progress) THEN topics_in_progress
        WHEN NEW.topic = ANY(topics_completed) THEN topics_in_progress
        ELSE array_append(topics_in_progress, NEW.topic)
      END,
      topics_completed = CASE
        WHEN NEW.completed_at IS NOT NULL AND NOT (NEW.topic = ANY(topics_completed)) THEN
          array_append(
            array_remove(topics_completed, NEW.topic),
            NEW.topic
          )
        ELSE topics_completed
      END,
      concepts_mastered = CASE
        WHEN NEW.completed_at IS NOT NULL THEN
          array_cat(
            COALESCE(concepts_mastered, ARRAY[]::text[]),
            COALESCE((NEW.concepts_covered)::text[], ARRAY[]::text[])
          )
        ELSE concepts_mastered
      END,
      questions_asked = questions_asked + 1,
      total_teaching_time_minutes = total_teaching_time_minutes + COALESCE(NEW.session_duration_minutes, 0),
      last_activity_at = NOW()
    WHERE id = existing_path.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to update learning paths when session completes
DROP TRIGGER IF EXISTS sync_learning_path ON public.teaching_sessions;
CREATE TRIGGER sync_learning_path
  AFTER INSERT OR UPDATE ON public.teaching_sessions
  FOR EACH ROW
  WHEN (NEW.completed_at IS NOT NULL OR NEW.is_active = true)
  EXECUTE FUNCTION update_learning_path_from_session();