-- Create atomic function to handle mastery answer submission with transaction
CREATE OR REPLACE FUNCTION public.submit_mastery_answer_atomic(
  p_test_session_id UUID,
  p_student_id UUID,
  p_question_id TEXT,
  p_question_text TEXT,
  p_student_answer TEXT,
  p_is_correct BOOLEAN,
  p_ai_feedback TEXT,
  p_difficulty TEXT
)
RETURNS TABLE(
  success BOOLEAN,
  answered INTEGER,
  total INTEGER,
  correct INTEGER,
  completed BOOLEAN,
  final_score NUMERIC,
  passed BOOLEAN,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session RECORD;
  v_new_answered INTEGER;
  v_new_correct INTEGER;
  v_is_last BOOLEAN;
  v_final_score NUMERIC;
  v_passed BOOLEAN;
BEGIN
  -- Lock the test session row to prevent race conditions
  SELECT * INTO v_session
  FROM mastery_test_sessions
  WHERE id = p_test_session_id AND student_id = p_student_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0, 0, false, 0::NUMERIC, false, 'Test session not found'::TEXT;
    RETURN;
  END IF;
  
  -- Check if session is already completed
  IF v_session.status = 'completed' THEN
    RETURN QUERY SELECT false, v_session.questions_answered, v_session.total_questions, 
                       v_session.correct_answers, true, v_session.score, 
                       (v_session.score >= 70), 'Test already completed'::TEXT;
    RETURN;
  END IF;
  
  -- Check for duplicate answer (question already answered)
  IF EXISTS (
    SELECT 1 FROM mastery_question_responses 
    WHERE test_session_id = p_test_session_id AND question_id = p_question_id
  ) THEN
    RETURN QUERY SELECT false, v_session.questions_answered, v_session.total_questions,
                       v_session.correct_answers, false, 0::NUMERIC, false, 
                       'Question already answered'::TEXT;
    RETURN;
  END IF;
  
  -- Insert question response
  INSERT INTO mastery_question_responses (
    test_session_id,
    student_id,
    question_id,
    question_text,
    student_answer,
    is_correct,
    ai_feedback,
    difficulty
  ) VALUES (
    p_test_session_id,
    p_student_id,
    p_question_id,
    p_question_text,
    p_student_answer,
    p_is_correct,
    p_ai_feedback,
    p_difficulty
  );
  
  -- Calculate new values
  v_new_answered := COALESCE(v_session.questions_answered, 0) + 1;
  v_new_correct := COALESCE(v_session.correct_answers, 0) + (CASE WHEN p_is_correct THEN 1 ELSE 0 END);
  v_is_last := v_new_answered >= v_session.total_questions;
  
  -- If last question, calculate final score and update everything atomically
  IF v_is_last THEN
    v_final_score := (v_new_correct::NUMERIC / v_session.total_questions::NUMERIC) * 100;
    v_passed := v_final_score >= 70;
    
    -- Update test session with completion
    UPDATE mastery_test_sessions
    SET 
      questions_answered = v_new_answered,
      correct_answers = v_new_correct,
      status = 'completed',
      completed_at = NOW(),
      score = v_final_score
    WHERE id = p_test_session_id;
    
    -- Update topic_mastery in same transaction
    UPDATE topic_mastery
    SET
      questions_answered = v_session.total_questions,
      questions_correct = v_new_correct,
      mastery_score = v_final_score,
      mastery_status = CASE WHEN v_passed THEN 'mastered' ELSE 'failed' END,
      mastered_at = CASE WHEN v_passed THEN NOW() ELSE mastered_at END,
      updated_at = NOW()
    WHERE id = v_session.topic_mastery_id;
    
    RETURN QUERY SELECT true, v_new_answered, v_session.total_questions, 
                       v_new_correct, true, v_final_score, v_passed, NULL::TEXT;
  ELSE
    -- Not last question, just update progress
    UPDATE mastery_test_sessions
    SET 
      questions_answered = v_new_answered,
      correct_answers = v_new_correct
    WHERE id = p_test_session_id;
    
    RETURN QUERY SELECT true, v_new_answered, v_session.total_questions,
                       v_new_correct, false, 0::NUMERIC, false, NULL::TEXT;
  END IF;
  
EXCEPTION WHEN OTHERS THEN
  -- If anything fails, entire transaction rolls back automatically
  RAISE WARNING 'Error in submit_mastery_answer_atomic: %', SQLERRM;
  RETURN QUERY SELECT false, 0, 0, 0, false, 0::NUMERIC, false, SQLERRM::TEXT;
END;
$$;