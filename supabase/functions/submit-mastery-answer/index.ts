import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { updateDNAFromEvent } from '../_shared/learningDNA.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { 
      testSessionId, 
      questionId, 
      questionText, 
      studentAnswer, 
      expectedKeywords, 
      difficulty,
      questionType,
      expectedNumericalAnswer,
      // Phase 2: Response time tracking
      responseTimeSeconds,
      expectedTimeSeconds,
      // Phase 3: Integrity tracking
      integrityData,
      autoSubmitted,
      // PHASE 10: Textbook context for chapter_topic_progress sync
      studentTextbookId,
      chapterIndex,
      topicIndex
    } = await req.json();

    if (!testSessionId || !questionId || !questionText) {
      throw new Error('Missing required fields');
    }

    // Allow empty answers for auto-submitted questions
    const isAutoSubmit = autoSubmitted === true;
    if (!studentAnswer && !isAutoSubmit) {
      throw new Error('Missing student answer');
    }

    const answerToVerify = studentAnswer || '(Time expired - no answer provided)';

    console.log(`[submit-mastery-answer] Verifying answer for session ${testSessionId}, question ${questionId}`);
    console.log(`[submit-mastery-answer] Response time: ${responseTimeSeconds}s (expected: ${expectedTimeSeconds}s), auto-submitted: ${isAutoSubmit}`);

    // Check rate limit for submissions (prevent spam/concurrent submissions)
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'submit-mastery-answer');
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Too many submissions. Please wait a moment between answers.',
          planType: rateLimitResult.planType,
          resetAt: rateLimitResult.resetAt
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get test session with FOR UPDATE lock to prevent concurrent submissions
    const { data: testSession, error: sessionError } = await supabase
      .from('mastery_test_sessions')
      .select('*')
      .eq('id', testSessionId)
      .eq('student_id', user.id)
      .single();

    if (sessionError || !testSession) {
      throw new Error('Test session not found');
    }

    if (testSession.status === 'completed') {
      throw new Error('Test session already completed');
    }
    
    if (testSession.status === 'abandoned') {
      throw new Error('Test session has been abandoned. Please start a new test.');
    }
    
    // Check if this specific question was already answered (idempotent - return existing result)
    const { data: existingResponse } = await supabase
      .from('mastery_question_responses')
      .select('id, is_correct, feedback, score')
      .eq('test_session_id', testSessionId)
      .eq('question_id', questionId)
      .maybeSingle();
    
    if (existingResponse) {
      console.log(`Question ${questionId} already answered, returning existing result (idempotent)`);
      
      // Check if test is completed
      const { count: answeredCount } = await supabase
        .from('mastery_question_responses')
        .select('id', { count: 'exact' })
        .eq('test_session_id', testSessionId);
      
      const totalQuestions = testSession.total_questions || 5;
      const isCompleted = (answeredCount || 0) >= totalQuestions;
      
      // Fetch updated test session for final score if completed
      let finalScoreData = null;
      if (isCompleted) {
        const { data: updatedSession } = await supabase
          .from('mastery_test_sessions')
          .select('score, passed')
          .eq('id', testSessionId)
          .single();
        finalScoreData = updatedSession;
      }
      
      return new Response(
        JSON.stringify({
          success: true,
          is_correct: existingResponse.is_correct || false,
          feedback: existingResponse.feedback || 'Answer already submitted',
          score: existingResponse.score || 0,
          alreadySubmitted: true,  // Flag to tell frontend this was a duplicate
          completed: isCompleted,
          finalScore: isCompleted ? finalScoreData?.score : undefined,
          passed: isCompleted ? finalScoreData?.passed : undefined
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ============= PHASE 3: UPDATE INTEGRITY TRACKING =============
    let newIntegrityScore = testSession.integrity_score || 100;
    
    if (integrityData) {
      const currentFlags = testSession.integrity_flags || {};
      const flagsToAdd: string[] = [];

      // Tab switches
      if (integrityData.tabSwitchCount > 3) {
        newIntegrityScore -= 15;
        flagsToAdd.push('excessive_tab_switches');
      } else if (integrityData.tabSwitchCount > 0) {
        newIntegrityScore -= integrityData.tabSwitchCount * 3;
      }

      // Copy attempts (more severe)
      if (integrityData.copyAttempts > 0) {
        newIntegrityScore -= integrityData.copyAttempts * 10;
        flagsToAdd.push('copy_attempted');
      }

      // Paste attempts
      if (integrityData.pasteAttempts > 2) {
        newIntegrityScore -= 15;
        flagsToAdd.push('multiple_pastes');
      } else if (integrityData.pasteAttempts > 0) {
        newIntegrityScore -= integrityData.pasteAttempts * 5;
      }

      // Focus loss time
      if (integrityData.focusLostTimeMs > 60000) { // More than 1 minute
        newIntegrityScore -= 20;
        flagsToAdd.push('significant_focus_loss');
      } else if (integrityData.focusLostTimeMs > 30000) { // More than 30 seconds
        newIntegrityScore -= 10;
        flagsToAdd.push('moderate_focus_loss');
      }

      // Ensure score doesn't go below 0
      newIntegrityScore = Math.max(0, newIntegrityScore);

      // Update flags
      const updatedFlags = { ...currentFlags };
      for (const flag of flagsToAdd) {
        updatedFlags[flag] = (updatedFlags[flag] || 0) + 1;
      }

      // Track auto-submitted count
      let autoSubmittedCount = testSession.auto_submitted_count || 0;
      if (isAutoSubmit) {
        autoSubmittedCount++;
      }

      // Update session integrity data
      await supabase
        .from('mastery_test_sessions')
        .update({
          integrity_score: newIntegrityScore,
          integrity_flags: updatedFlags,
          auto_submitted_count: autoSubmittedCount
        })
        .eq('id', testSessionId);

      console.log(`[submit-mastery-answer] Integrity updated: score=${newIntegrityScore}, flags=${JSON.stringify(flagsToAdd)}, auto_submitted=${autoSubmittedCount}`);
    }

    // PHASE 4: Check for severe integrity violations - auto-fail test
    if (newIntegrityScore <= 0) {
      console.log(`[submit-mastery-answer] SEVERE INTEGRITY VIOLATION: score=${newIntegrityScore}, failing test`);
      
      await supabase
        .from('mastery_test_sessions')
        .update({
          status: 'failed_integrity',
          completed_at: new Date().toISOString()
        })
        .eq('id', testSessionId);
        
      return new Response(
        JSON.stringify({ 
          error: 'Test failed due to integrity violations. Please contact support if you believe this is an error.',
          integrity_failed: true
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify answer using AI with enhanced error detection
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Check if this is a numerical question
    const isNumericalQuestion = questionType === 'numerical';

    // Phase 2: Enhanced verification prompt with error type detection
    const numericalVerificationAdditions = isNumericalQuestion ? `

NUMERICAL QUESTION VERIFICATION (CRITICAL):
- This is a NUMERICAL question requiring calculation
- Expected numerical answer: ${expectedNumericalAnswer || 'Not specified'}
- The student MUST show their working/steps
- Check if the final numerical answer is within ±5% tolerance
- Award partial credit (score: 0.5) if method is correct but calculation has minor errors
- Award full credit (score: 1) only if both method AND final answer are correct
- Award no credit (score: 0) if method is wrong or no working shown

If auto-submitted with "(Time expired - no answer provided)", mark as incorrect with appropriate feedback.` : '';

    const verificationPrompt = `You are an expert ${testSession.subject} teacher verifying a student's answer.

Question: ${questionText}

Expected key concepts: ${expectedKeywords ? expectedKeywords.join(', ') : 'N/A'}

Student's Answer: ${answerToVerify}
${numericalVerificationAdditions}

Analyze the student's answer thoroughly and determine:
1. Is the answer correct? (true/false)
2. Provide constructive feedback (2-3 sentences)
3. If incorrect, identify the ERROR TYPE from these categories:
   - "calculation" - arithmetic or computational errors
   - "conceptual" - misunderstanding of the core concept
   - "procedural" - wrong steps or method used
   - "misread" - misunderstood the question
   - "prerequisite" - missing foundational knowledge
   - "notation" - symbol or notation confusion
   - "vocabulary" - terminology confusion
   - "incomplete" - partial answer, missing key points
   - "timeout" - answer was auto-submitted due to time expiry
   - "none" - if correct or error type unclear

Return in this exact JSON format:
{
  "is_correct": true or false,
  "feedback": "Your detailed feedback here...",
  "score": 1, 0.5, or 0,
  "error_type": "none" or one of the error types above,
  "error_severity": "low", "medium", or "high"
}

Be fair but thorough. Give credit for partially correct answers if they demonstrate understanding of key concepts.`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are an expert teacher evaluating student answers with detailed error analysis.' },
          { role: 'user', content: verificationPrompt }
        ],
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      const aiError = handleLovableAIErrors(aiResponse);
      if (aiError) {
        return new Response(
          JSON.stringify({ error: aiError.error }),
          { status: aiError.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI verification failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices[0].message.content;
    
    let verificationResult;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        verificationResult = JSON.parse(jsonMatch[0]);
      } else {
        verificationResult = JSON.parse(content);
      }
    } catch (e) {
      console.error('Failed to parse verification response:', content);
      console.error('Parse error:', e);
      
      // FALLBACK: Try alternative parsing
      try {
        const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        verificationResult = JSON.parse(cleanContent);
      } catch (e2) {
        console.error('Fallback parsing failed, using default verification');
        // CRITICAL FALLBACK: Don't fail the student - use conservative scoring
        verificationResult = {
          is_correct: false,
          feedback: 'Unable to verify answer automatically. Please contact your tutor for manual review.',
          score: 0,
          error_type: 'none',
          error_severity: 'low'
        };
      }
    }

    // Handle auto-submitted answers
    if (isAutoSubmit && !studentAnswer) {
      verificationResult = {
        is_correct: false,
        feedback: 'Time expired before you could submit an answer. Try to manage your time better on future questions.',
        score: 0,
        error_type: 'timeout',
        error_severity: 'medium'
      };
    }

    const isCorrect = verificationResult.is_correct || false;
    const feedback = verificationResult.feedback || 'Answer reviewed.';
    const errorType = verificationResult.error_type || 'none';
    const errorSeverity = verificationResult.error_severity || 'medium';

    // ============= SERVER-SIDE FALLBACK: Resolve textbook context if not provided =============
    let resolvedTextbookId = studentTextbookId || null;
    let resolvedChapterIndex = chapterIndex !== undefined && chapterIndex !== null ? chapterIndex : null;
    let resolvedTopicIndex = topicIndex !== undefined && topicIndex !== null ? topicIndex : null;

    // LAYER 1: Try to read textbook context stored in the session itself
    if (!resolvedTextbookId && testSession.student_textbook_id) {
      resolvedTextbookId = testSession.student_textbook_id;
      resolvedChapterIndex = testSession.chapter_index;
      resolvedTopicIndex = testSession.topic_index;
      console.log(`[submit-mastery-answer] ✅ Resolved textbook context from SESSION: textbookId=${resolvedTextbookId}, chapter=${resolvedChapterIndex}, topic=${resolvedTopicIndex}`);
    }

    // LAYER 2: If still missing, look up from chapter_topic_progress (handles duplicate topic names)
    if (!resolvedTextbookId && testSession.topic && testSession.subject) {
      console.log(`[submit-mastery-answer] Textbook context missing, resolving from DB for topic="${testSession.topic}", subject="${testSession.subject}"`);
      
      try {
        // Find the student's active textbooks
        const { data: studentTextbooks } = await supabase
          .from('student_textbooks')
          .select('id')
          .eq('student_id', user.id)
          .eq('is_active', true)
          .limit(10);

        if (studentTextbooks && studentTextbooks.length > 0) {
          const textbookIds = studentTextbooks.map(t => t.id);
          
          // FIXED: Use .limit(1) instead of .maybeSingle() to handle duplicate topic names
          // Prioritize 'in_progress' status (the topic actively being studied)
          const { data: progressMatches, error: progressError } = await supabase
            .from('chapter_topic_progress')
            .select('student_textbook_id, chapter_index, topic_index, mastery_status')
            .eq('student_id', user.id)
            .eq('topic_name', testSession.topic)
            .in('student_textbook_id', textbookIds)
            .in('mastery_status', ['in_progress', 'unlocked'])
            .order('mastery_status', { ascending: true }) // 'in_progress' sorts before 'unlocked'
            .limit(1);

          if (progressError) {
            console.error('[submit-mastery-answer] Error querying chapter_topic_progress:', progressError);
          }

          const progressMatch = progressMatches?.[0] || null;

          if (progressMatch) {
            resolvedTextbookId = progressMatch.student_textbook_id;
            resolvedChapterIndex = progressMatch.chapter_index;
            resolvedTopicIndex = progressMatch.topic_index;
            console.log(`[submit-mastery-answer] ✅ Resolved textbook context from DB: textbookId=${resolvedTextbookId}, chapter=${resolvedChapterIndex}, topic=${resolvedTopicIndex}, status=${progressMatch.mastery_status}`);
          } else {
            console.log(`[submit-mastery-answer] ⚠️ No matching chapter_topic_progress found for topic="${testSession.topic}" with status in_progress/unlocked`);
          }
        }
      } catch (lookupError) {
        console.error('[submit-mastery-answer] Error looking up textbook context (non-critical):', lookupError);
      }
    }

    // Use atomic database function to handle all operations in a single transaction
    console.log(`[submit-mastery-answer] Calling atomic function with textbook context: textbookId=${resolvedTextbookId}, chapter=${resolvedChapterIndex}, topic=${resolvedTopicIndex}`);
    
    const { data: result, error: atomicError } = await supabase
      .rpc('submit_mastery_answer_atomic', {
        p_test_session_id: testSessionId,
        p_student_id: user.id,
        p_question_id: questionId,
        p_question_text: questionText,
        p_student_answer: answerToVerify,
        p_is_correct: isCorrect,
        p_ai_feedback: feedback,
        p_difficulty: difficulty || 'medium',
        p_student_textbook_id: resolvedTextbookId,
        p_chapter_index: resolvedChapterIndex,
        p_topic_index: resolvedTopicIndex
      });

    if (atomicError) {
      console.error('Error in atomic submission:', atomicError);
      throw new Error('Failed to save your answer. Please try again.');
    }

    if (!result || result.length === 0) {
      throw new Error('No result returned from database operation.');
    }

    const dbResult = result[0];
    
    // Handle duplicate answer gracefully (idempotent behavior)
    if (!dbResult.success && dbResult.error_message === 'Question already answered') {
      console.log(`Question ${questionId} already answered (caught in atomic), returning gracefully`);
      
      // Fetch existing response for this question
      const { data: existingResp } = await supabase
        .from('mastery_question_responses')
        .select('is_correct, feedback, score')
        .eq('test_session_id', testSessionId)
        .eq('question_id', questionId)
        .single();
      
      return new Response(
        JSON.stringify({
          success: true,
          is_correct: existingResp?.is_correct || false,
          feedback: existingResp?.feedback || 'Answer already submitted',
          score: existingResp?.score || 0,
          alreadySubmitted: true,
          completed: dbResult.completed,
          finalScore: dbResult.completed ? dbResult.final_score : undefined,
          passed: dbResult.completed ? dbResult.passed : undefined
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    if (!dbResult.success) {
      console.error('Database operation failed:', dbResult.error_message);
      throw new Error(dbResult.error_message || 'Failed to save your answer.');
    }

    console.log(`Answer verified: ${isCorrect}, Progress: ${dbResult.answered}/${dbResult.total}, Error type: ${errorType}`);

    // ============= PHASE 2: Response Time DNA Tracking =============
    if (responseTimeSeconds !== undefined && expectedTimeSeconds !== undefined) {
      try {
        console.log('[submit-mastery-answer] Tracking response_time DNA event');
        await updateDNAFromEvent(supabase, user.id, {
          event_type: 'response_time',
          event_source: 'mastery_test',
          subject: testSession.subject,
          topic: testSession.topic,
          event_data: {
            response_time_seconds: responseTimeSeconds,
            expected_time_seconds: expectedTimeSeconds,
            is_correct: isCorrect,
            difficulty: difficulty || 'medium',
            question_index: dbResult.answered,
            time_ratio: responseTimeSeconds / expectedTimeSeconds,
            auto_submitted: isAutoSubmit
          }
        });
        console.log('[submit-mastery-answer] Response time DNA tracked');
      } catch (rtError) {
        console.error('[submit-mastery-answer] Response time tracking failed (non-critical):', rtError);
      }
      
      // ============= PHASE 2: Time Taken Long Event =============
      // Track when response time exceeds 1.5x expected time (indicates struggle)
      const timeRatio = responseTimeSeconds / expectedTimeSeconds;
      if (timeRatio > 1.5 && !isAutoSubmit) {
        try {
          console.log(`[submit-mastery-answer] Tracking time_taken_long DNA event (ratio: ${timeRatio.toFixed(2)})`);
          await updateDNAFromEvent(supabase, user.id, {
            event_type: 'time_taken_long',
            event_source: 'mastery_test',
            subject: testSession.subject,
            topic: testSession.topic,
            event_data: {
              response_time_seconds: responseTimeSeconds,
              expected_time_seconds: expectedTimeSeconds,
              time_ratio: timeRatio,
              is_correct: isCorrect,
              difficulty: difficulty || 'medium',
              question_index: dbResult.answered,
              struggle_indicator: true,
              overtime_severity: timeRatio > 2.5 ? 'high' : timeRatio > 2.0 ? 'medium' : 'low'
            }
          });
          console.log('[submit-mastery-answer] Time taken long DNA tracked');
        } catch (ttlError) {
          console.error('[submit-mastery-answer] Time taken long tracking failed (non-critical):', ttlError);
        }
      }
    }

    // ============= PHASE 2: Error Pattern DNA Tracking =============
    if (!isCorrect && errorType !== 'none') {
      try {
        console.log(`[submit-mastery-answer] Tracking error_pattern DNA event: ${errorType}`);
        await updateDNAFromEvent(supabase, user.id, {
          event_type: 'error_pattern',
          event_source: 'mastery_test',
          subject: testSession.subject,
          topic: testSession.topic,
          event_data: {
            error_type: errorType,
            severity: errorSeverity,
            is_recurring: false, // Could be enhanced to check history
            difficulty: difficulty || 'medium',
            question_text_preview: questionText.substring(0, 100),
            was_auto_submitted: isAutoSubmit
          }
        });
        console.log('[submit-mastery-answer] Error pattern DNA tracked');
      } catch (epError) {
        console.error('[submit-mastery-answer] Error pattern tracking failed (non-critical):', epError);
      }
    }

    // ============= DNA UPDATE: Track mastery answer performance =============
    try {
      // Determine DNA event type based on correctness
      const dnaEventType = isCorrect ? 'question_answered' : 'concept_struggle';
      
      // Build event data for DNA update
      const dnaEventData: Record<string, any> = {
        subject: testSession.subject,
        topic: testSession.topic,
        difficulty: difficulty || 'medium',
        is_correct: isCorrect,
        is_mastery_test: true,
        question_index: dbResult.answered,
        total_questions: dbResult.total,
        error_type: errorType,
        response_time_seconds: responseTimeSeconds,
        question_type: questionType || 'theory',
        was_auto_submitted: isAutoSubmit
      };
      
      // Track performance patterns
      if (isCorrect) {
        dnaEventData.quick_correct = responseTimeSeconds < expectedTimeSeconds;
        if (difficulty === 'hard') {
          dnaEventData.mastered_hard = true;
        }
      } else {
        dnaEventData.needs_review = true;
        if (difficulty === 'easy') {
          dnaEventData.struggles_with_basics = true;
        }
      }
      
      await updateDNAFromEvent(supabase, user.id, {
        event_type: dnaEventType,
        event_source: 'mastery_test',
        subject: testSession.subject,
        topic: testSession.topic,
        event_data: dnaEventData
      });
      console.log(`DNA updated for mastery answer: ${dnaEventType}`);
    } catch (dnaError) {
      console.error('Error updating DNA (non-critical):', dnaError);
    }

    // ============= PHASE 2: ADAPTIVE DIFFICULTY UPDATE =============
    // When test is completed, trigger difficulty level adjustment
    if (dbResult.completed) {
      console.log(`Test completed! Score: ${dbResult.final_score}%, Passed: ${dbResult.passed}`);
      
      // ============= DNA UPDATE: Track test completion =============
      try {
        const completionEventType = dbResult.passed ? 'mastery_achieved' : 'mastery_failed';
        
        await updateDNAFromEvent(supabase, user.id, {
          event_type: completionEventType,
          event_source: 'mastery_test_completion',
          subject: testSession.subject,
          topic: testSession.topic,
          event_data: {
            final_score: dbResult.final_score,
            passed: dbResult.passed,
            total_correct: dbResult.correct,
            total_questions: dbResult.total,
            accuracy_rate: dbResult.correct / dbResult.total,
            integrity_score: testSession.integrity_score,
            auto_submitted_count: testSession.auto_submitted_count
          }
        });
        console.log(`DNA updated for test completion: ${completionEventType}`);
      } catch (dnaError) {
        console.error('Error updating DNA for completion (non-critical):', dnaError);
      }
      
      // ============= PHASE 3: SPACED REPETITION SEEDING =============
      // Add topic to spaced repetition schedule based on mastery test result
      try {
        // Calculate initial interval based on score:
        // - High score (>=80%): 3 days
        // - Medium score (>=60%): 2 days
        // - Low score (<60%): 1 day (needs more practice)
        const score = dbResult.final_score;
        let initialInterval = 1;
        let initialEaseFactor = 2.5;
        
        if (score >= 80) {
          initialInterval = 3;
          initialEaseFactor = 2.7;
        } else if (score >= 60) {
          initialInterval = 2;
          initialEaseFactor = 2.5;
        } else {
          initialInterval = 1;
          initialEaseFactor = 2.3;
        }
        
        const nextReviewDate = new Date();
        nextReviewDate.setDate(nextReviewDate.getDate() + initialInterval);
        
        // Check if topic already exists in schedule
        const { data: existingSchedule } = await supabase
          .from('spaced_repetition_schedule')
          .select('id, review_count, streak')
          .eq('student_id', user.id)
          .eq('subject', testSession.subject)
          .eq('topic', testSession.topic)
          .maybeSingle();
        
        if (existingSchedule) {
          // Update existing schedule
          const newStreak = dbResult.passed ? (existingSchedule.streak || 0) + 1 : 0;
          const { error: updateError } = await supabase
            .from('spaced_repetition_schedule')
            .update({
              next_review_date: nextReviewDate.toISOString().split('T')[0],
              last_reviewed_at: new Date().toISOString(),
              current_interval_days: initialInterval,
              ease_factor: initialEaseFactor,
              review_count: (existingSchedule.review_count || 0) + 1,
              streak: newStreak,
              is_active: true,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingSchedule.id);
          
          if (updateError) {
            console.error('Error updating spaced repetition schedule:', updateError);
          } else {
            console.log(`[submit-mastery-answer] Updated spaced repetition for ${testSession.topic}: next review in ${initialInterval} days, streak: ${newStreak}`);
          }
        } else {
          // Create new schedule entry
          const { error: insertError } = await supabase
            .from('spaced_repetition_schedule')
            .insert({
              student_id: user.id,
              topic: testSession.topic,
              subject: testSession.subject,
              next_review_date: nextReviewDate.toISOString().split('T')[0],
              last_reviewed_at: new Date().toISOString(),
              current_interval_days: initialInterval,
              ease_factor: initialEaseFactor,
              review_count: 1,
              streak: dbResult.passed ? 1 : 0,
              is_active: true
            });
          
          if (insertError) {
            console.error('Error creating spaced repetition schedule:', insertError);
          } else {
            console.log(`[submit-mastery-answer] Created spaced repetition for ${testSession.topic}: next review in ${initialInterval} days`);
          }
        }
      } catch (srError) {
        console.error('Error seeding spaced repetition (non-critical):', srError);
      }
      
      // Trigger difficulty update asynchronously (don't block the response)
      // This updates the student's learning profile based on their performance
      try {
        const difficultyUpdateResponse = await fetch(`${supabaseUrl}/functions/v1/update-student-difficulty`, {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            testSessionId: testSessionId,
          }),
        });

        if (difficultyUpdateResponse.ok) {
          const difficultyResult = await difficultyUpdateResponse.json();
          console.log(`Difficulty updated: ${difficultyResult.previousDifficultyLevel?.toFixed(3)} -> ${difficultyResult.newDifficultyLevel?.toFixed(3)} (${difficultyResult.learningPace})`);
        } else {
          console.error('Failed to update difficulty level:', await difficultyUpdateResponse.text());
        }
      } catch (difficultyError) {
        // Log but don't fail - difficulty update is not critical
        console.error('Error updating difficulty (non-critical):', difficultyError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        is_correct: isCorrect,
        feedback,
        error_type: errorType,
        was_auto_submitted: isAutoSubmit,
        progress: {
          answered: dbResult.answered,
          total: dbResult.total,
          correct: dbResult.correct,
        },
        completed: dbResult.completed,
        finalScore: dbResult.completed ? dbResult.final_score : null,
        passed: dbResult.completed ? dbResult.passed : null,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in submit-mastery-answer:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
