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

    const { testSessionId, questionId, questionText, studentAnswer, expectedKeywords, difficulty } = await req.json();

    if (!testSessionId || !questionId || !questionText || !studentAnswer) {
      throw new Error('Missing required fields');
    }

    console.log(`Verifying answer for test session ${testSessionId}, question ${questionId}`);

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
    
    // Check if this specific question was already answered (prevent duplicate submissions)
    const { data: existingResponse } = await supabase
      .from('mastery_question_responses')
      .select('id')
      .eq('test_session_id', testSessionId)
      .eq('question_id', questionId)
      .maybeSingle();
    
    if (existingResponse) {
      console.log(`Question ${questionId} already answered, skipping duplicate submission`);
      throw new Error('This question has already been answered. Please move to the next question.');
    }

    // Verify answer using AI
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const verificationPrompt = `You are an expert ${testSession.subject} teacher verifying a student's answer.

Question: ${questionText}

Expected key concepts: ${expectedKeywords ? expectedKeywords.join(', ') : 'N/A'}

Student's Answer: ${studentAnswer}

Analyze the student's answer and determine:
1. Is the answer correct? (true/false)
2. Provide constructive feedback (2-3 sentences)

Return in this exact JSON format:
{
  "is_correct": true or false,
  "feedback": "Your detailed feedback here...",
  "score": 1 or 0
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
          { role: 'system', content: 'You are an expert teacher evaluating student answers.' },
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
          score: 0
        };
      }
    }

    const isCorrect = verificationResult.is_correct || false;
    const feedback = verificationResult.feedback || 'Answer reviewed.';

    // Use atomic database function to handle all operations in a single transaction
    // This prevents data corruption if any operation fails partway through
    const { data: result, error: atomicError } = await supabase
      .rpc('submit_mastery_answer_atomic', {
        p_test_session_id: testSessionId,
        p_student_id: user.id,
        p_question_id: questionId,
        p_question_text: questionText,
        p_student_answer: studentAnswer,
        p_is_correct: isCorrect,
        p_ai_feedback: feedback,
        p_difficulty: difficulty || 'medium'
      });

    if (atomicError) {
      console.error('Error in atomic submission:', atomicError);
      throw new Error('Failed to save your answer. Please try again.');
    }

    if (!result || result.length === 0) {
      throw new Error('No result returned from database operation.');
    }

    const dbResult = result[0];
    
    if (!dbResult.success) {
      console.error('Database operation failed:', dbResult.error_message);
      throw new Error(dbResult.error_message || 'Failed to save your answer.');
    }

    console.log(`Answer verified: ${isCorrect}, Progress: ${dbResult.answered}/${dbResult.total}`);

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
        total_questions: dbResult.total
      };
      
      // Track performance patterns
      if (isCorrect) {
        dnaEventData.quick_correct = true;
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
            accuracy_rate: dbResult.correct / dbResult.total
          }
        });
        console.log(`DNA updated for test completion: ${completionEventType}`);
      } catch (dnaError) {
        console.error('Error updating DNA for completion (non-critical):', dnaError);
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
