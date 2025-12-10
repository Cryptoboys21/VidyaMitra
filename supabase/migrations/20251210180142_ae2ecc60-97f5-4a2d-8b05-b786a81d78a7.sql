-- Phase 1: Student Learning Profile - Foundation for Adaptive Learning

-- Create student_learning_profiles table
CREATE TABLE public.student_learning_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE,
  
  -- Learning pace (calculated from velocity)
  learning_pace TEXT DEFAULT 'moderate' CHECK (learning_pace IN ('fast', 'moderate', 'slow')),
  preferred_session_length INTEGER DEFAULT 30,
  
  -- Difficulty calibration (0.0 = very easy, 1.0 = expert)
  current_difficulty_level NUMERIC DEFAULT 0.5 CHECK (current_difficulty_level >= 0 AND current_difficulty_level <= 1),
  difficulty_progression_rate NUMERIC DEFAULT 0.05 CHECK (difficulty_progression_rate >= 0 AND difficulty_progression_rate <= 0.2),
  
  -- Weak areas tracking
  weak_concepts JSONB DEFAULT '[]'::jsonb,
  mastered_concepts JSONB DEFAULT '[]'::jsonb,
  
  -- Learning patterns
  best_subjects JSONB DEFAULT '[]'::jsonb,
  struggle_patterns JSONB DEFAULT '[]'::jsonb,
  
  -- Engagement patterns
  avg_session_duration_minutes NUMERIC DEFAULT 0,
  preferred_study_time TEXT DEFAULT 'anytime' CHECK (preferred_study_time IN ('morning', 'afternoon', 'evening', 'night', 'anytime')),
  consistency_score NUMERIC DEFAULT 0 CHECK (consistency_score >= 0 AND consistency_score <= 100),
  
  -- AI tutor preferences
  preferred_hint_level INTEGER DEFAULT 2 CHECK (preferred_hint_level >= 1 AND preferred_hint_level <= 3),
  analogies_that_worked JSONB DEFAULT '[]'::jsonb,
  misconceptions_identified JSONB DEFAULT '[]'::jsonb,
  
  -- Statistics
  total_questions_attempted INTEGER DEFAULT 0,
  total_questions_correct INTEGER DEFAULT 0,
  total_mastery_tests_taken INTEGER DEFAULT 0,
  total_mastery_tests_passed INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.student_learning_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Students can view their own learning profile"
ON public.student_learning_profiles FOR SELECT
USING (student_id = auth.uid());

CREATE POLICY "Students can insert their own learning profile"
ON public.student_learning_profiles FOR INSERT
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own learning profile"
ON public.student_learning_profiles FOR UPDATE
USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students' learning profiles"
ON public.student_learning_profiles FOR SELECT
USING (EXISTS (
  SELECT 1 FROM parent_students
  WHERE parent_students.parent_id = auth.uid()
  AND parent_students.student_id = student_learning_profiles.student_id
));

CREATE POLICY "Service role can manage all learning profiles"
ON public.student_learning_profiles FOR ALL
USING (true)
WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_student_learning_profiles_student_id ON public.student_learning_profiles(student_id);
CREATE INDEX idx_student_learning_profiles_difficulty ON public.student_learning_profiles(current_difficulty_level);

-- Trigger to update updated_at
CREATE TRIGGER update_student_learning_profiles_updated_at
BEFORE UPDATE ON public.student_learning_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update learning profile after mastery test
CREATE OR REPLACE FUNCTION public.update_learning_profile_after_mastery_test()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile RECORD;
  v_new_difficulty NUMERIC;
  v_score_impact NUMERIC;
  v_pass_rate NUMERIC;
BEGIN
  -- Only process when test is completed
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    
    -- Get or create learning profile
    SELECT * INTO v_profile
    FROM student_learning_profiles
    WHERE student_id = NEW.student_id
    FOR UPDATE;
    
    IF NOT FOUND THEN
      INSERT INTO student_learning_profiles (student_id)
      VALUES (NEW.student_id)
      RETURNING * INTO v_profile;
    END IF;
    
    -- Calculate score impact (positive if above 70%, negative if below)
    v_score_impact := (NEW.score / 100.0) - 0.7;
    
    -- Calculate new difficulty level
    v_new_difficulty := v_profile.current_difficulty_level + (v_score_impact * v_profile.difficulty_progression_rate);
    v_new_difficulty := GREATEST(0.1, LEAST(1.0, v_new_difficulty));
    
    -- Update weak/mastered concepts based on test result
    IF NEW.score >= 70 THEN
      -- Add to mastered concepts
      UPDATE student_learning_profiles
      SET 
        current_difficulty_level = v_new_difficulty,
        total_mastery_tests_taken = total_mastery_tests_taken + 1,
        total_mastery_tests_passed = total_mastery_tests_passed + 1,
        mastered_concepts = mastered_concepts || jsonb_build_array(jsonb_build_object(
          'subject', NEW.subject,
          'topic', NEW.topic,
          'mastered_at', NOW(),
          'score', NEW.score
        )),
        -- Remove from weak concepts if it was there
        weak_concepts = (
          SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
          FROM jsonb_array_elements(weak_concepts) elem
          WHERE NOT (elem->>'subject' = NEW.subject AND elem->>'topic' = NEW.topic)
        ),
        updated_at = NOW()
      WHERE student_id = NEW.student_id;
    ELSE
      -- Add to weak concepts
      UPDATE student_learning_profiles
      SET 
        current_difficulty_level = v_new_difficulty,
        total_mastery_tests_taken = total_mastery_tests_taken + 1,
        weak_concepts = weak_concepts || jsonb_build_array(jsonb_build_object(
          'subject', NEW.subject,
          'topic', NEW.topic,
          'last_failed_at', NOW(),
          'score', NEW.score,
          'fail_count', COALESCE((
            SELECT (elem->>'fail_count')::int + 1
            FROM jsonb_array_elements(weak_concepts) elem
            WHERE elem->>'subject' = NEW.subject AND elem->>'topic' = NEW.topic
            LIMIT 1
          ), 1)
        )),
        updated_at = NOW()
      WHERE student_id = NEW.student_id;
    END IF;
    
    -- Update learning pace based on pass rate
    v_pass_rate := CASE 
      WHEN v_profile.total_mastery_tests_taken > 0 
      THEN (v_profile.total_mastery_tests_passed + CASE WHEN NEW.score >= 70 THEN 1 ELSE 0 END)::NUMERIC / 
           (v_profile.total_mastery_tests_taken + 1)
      ELSE CASE WHEN NEW.score >= 70 THEN 1.0 ELSE 0.0 END
    END;
    
    UPDATE student_learning_profiles
    SET learning_pace = CASE
      WHEN v_pass_rate >= 0.8 AND v_new_difficulty >= 0.6 THEN 'fast'
      WHEN v_pass_rate <= 0.5 OR v_new_difficulty <= 0.3 THEN 'slow'
      ELSE 'moderate'
    END
    WHERE student_id = NEW.student_id;
    
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on mastery_test_sessions
CREATE TRIGGER trigger_update_learning_profile_after_mastery_test
AFTER UPDATE ON public.mastery_test_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_learning_profile_after_mastery_test();

-- Function to update learning profile from answer verifications
CREATE OR REPLACE FUNCTION public.update_learning_profile_from_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update question statistics
  INSERT INTO student_learning_profiles (student_id, total_questions_attempted, total_questions_correct)
  VALUES (
    NEW.student_id, 
    1, 
    CASE WHEN NEW.is_correct THEN 1 ELSE 0 END
  )
  ON CONFLICT (student_id) 
  DO UPDATE SET
    total_questions_attempted = student_learning_profiles.total_questions_attempted + 1,
    total_questions_correct = student_learning_profiles.total_questions_correct + 
      CASE WHEN NEW.is_correct THEN 1 ELSE 0 END,
    updated_at = NOW();
  
  RETURN NEW;
END;
$$;

-- Create trigger on answer_verifications
CREATE TRIGGER trigger_update_learning_profile_from_verification
AFTER INSERT ON public.answer_verifications
FOR EACH ROW
EXECUTE FUNCTION public.update_learning_profile_from_verification();