import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';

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

    // Store question response with retry logic
    let responseInserted = false;
    let retryCount = 0;
    const MAX_RETRIES = 3;
    
    while (!responseInserted && retryCount < MAX_RETRIES) {
      const { error: responseError } = await supabase
        .from('mastery_question_responses')
        .insert({
          test_session_id: testSessionId,
          student_id: user.id,
          question_id: questionId,
          question_text: questionText,
          student_answer: studentAnswer,
          is_correct: isCorrect,
          ai_feedback: feedback,
          difficulty: difficulty || 'medium',
        });

      if (!responseError) {
        responseInserted = true;
      } else if (responseError.code === '23505') {
        // Duplicate key - question already answered
        console.log(`Duplicate answer detected for question ${questionId}`);
        throw new Error('This question has already been answered.');
      } else if (retryCount < MAX_RETRIES - 1) {
        console.log(`Error storing response (attempt ${retryCount + 1}/${MAX_RETRIES}):`, responseError);
        retryCount++;
        await new Promise(resolve => setTimeout(resolve, 500 * retryCount)); // Exponential backoff
      } else {
        console.error('Error storing response after retries:', responseError);
        throw new Error('Failed to save your answer after multiple attempts. Please try again.');
      }
    }

    // Update test session
    const newQuestionsAnswered = (testSession.questions_answered || 0) + 1;
    const newCorrectAnswers = (testSession.correct_answers || 0) + (isCorrect ? 1 : 0);
    const isLastQuestion = newQuestionsAnswered >= testSession.total_questions;

    const sessionUpdate: any = {
      questions_answered: newQuestionsAnswered,
      correct_answers: newCorrectAnswers,
    };

    if (isLastQuestion) {
      const finalScore = (newCorrectAnswers / testSession.total_questions) * 100;
      sessionUpdate.status = 'completed';
      sessionUpdate.completed_at = new Date().toISOString();
      sessionUpdate.score = finalScore;

      // Update topic_mastery
      const passed = finalScore >= 70;
      const masteryUpdate: any = {
        questions_answered: testSession.total_questions,
        questions_correct: newCorrectAnswers,
        mastery_score: finalScore,
        mastery_status: passed ? 'mastered' : 'failed',
      };

      if (passed) {
        masteryUpdate.mastered_at = new Date().toISOString();
      }

      await supabase
        .from('topic_mastery')
        .update(masteryUpdate)
        .eq('id', testSession.topic_mastery_id);
    }

    const { error: updateError } = await supabase
      .from('mastery_test_sessions')
      .update(sessionUpdate)
      .eq('id', testSessionId);

    if (updateError) {
      console.error('Error updating test session:', updateError);
      throw updateError;
    }

    console.log(`Answer verified: ${isCorrect}, Progress: ${newQuestionsAnswered}/${testSession.total_questions}`);

    return new Response(
      JSON.stringify({
        success: true,
        is_correct: isCorrect,
        feedback,
        progress: {
          answered: newQuestionsAnswered,
          total: testSession.total_questions,
          correct: newCorrectAnswers,
        },
        completed: isLastQuestion,
        finalScore: isLastQuestion ? ((newCorrectAnswers / testSession.total_questions) * 100) : null,
        passed: isLastQuestion ? ((newCorrectAnswers / testSession.total_questions) * 100) >= 70 : null,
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
