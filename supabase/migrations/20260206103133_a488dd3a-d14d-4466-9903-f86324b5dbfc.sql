-- Drop and recreate the atomic function with new parameters for chapter_topic_progress sync
CREATE OR REPLACE FUNCTION public.submit_mastery_answer_atomic(
  p_test_session_id uuid,
  p_student_id uuid,
  p_question_id text,
  p_question_text text,
  p_student_answer text,
  p_is_correct boolean,
  p_ai_feedback text,
  p_difficulty text,
  -- NEW PARAMETERS for chapter_topic_progress sync
  p_student_textbook_id uuid DEFAULT NULL,
  p_chapter_index integer DEFAULT NULL,
  p_topic_index integer DEFAULT NULL
)
RETURNS TABLE(success boolean, answered integer, total integer, correct integer, completed boolean, final_score numeric, passed boolean, error_message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_session RECORD;
  v_new_answered INTEGER;
  v_new_correct INTEGER;
  v_is_last BOOLEAN;
  v_final_score NUMERIC;
  v_passed BOOLEAN;
  v_current_attempts INTEGER;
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
    
    -- ============= NEW: Update chapter_topic_progress in same transaction =============
    IF p_student_textbook_id IS NOT NULL AND p_chapter_index IS NOT NULL AND p_topic_index IS NOT NULL THEN
      -- Get current attempts
      SELECT COALESCE(attempts, 0) INTO v_current_attempts
      FROM chapter_topic_progress
      WHERE student_textbook_id = p_student_textbook_id
        AND chapter_index = p_chapter_index
        AND topic_index = p_topic_index;
      
      -- Update the chapter_topic_progress record
      UPDATE chapter_topic_progress
      SET 
        mastery_status = CASE WHEN v_passed THEN 'mastered' ELSE 'in_progress' END,
        mastery_score = v_final_score,
        attempts = COALESCE(v_current_attempts, 0) + 1,
        last_attempt_at = NOW(),
        mastered_at = CASE WHEN v_passed THEN NOW() ELSE mastered_at END,
        updated_at = NOW()
      WHERE student_textbook_id = p_student_textbook_id
        AND chapter_index = p_chapter_index
        AND topic_index = p_topic_index;
      
      -- Unlock next topic if passed
      IF v_passed THEN
        -- Unlock next topic in the same chapter
        UPDATE chapter_topic_progress
        SET 
          mastery_status = 'unlocked',
          updated_at = NOW()
        WHERE student_textbook_id = p_student_textbook_id
          AND chapter_index = p_chapter_index
          AND topic_index = p_topic_index + 1
          AND mastery_status = 'locked';
        
        -- If no next topic in chapter, check if we need to handle chapter completion
        -- (This is handled separately in the frontend for now)
      END IF;
      
      RAISE NOTICE 'Updated chapter_topic_progress: textbook=%, chapter=%, topic=%, passed=%', 
        p_student_textbook_id, p_chapter_index, p_topic_index, v_passed;
    END IF;
    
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
$function$;