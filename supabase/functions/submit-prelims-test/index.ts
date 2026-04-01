import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create user-scoped client just for auth verification
    const supabaseAuth = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });
    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) throw new Error('Unauthorized');

    // Use service_role client for database operations (RLS restricts student direct score updates)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { test_id, answers, time_taken_seconds } = await req.json();

    console.log('Submitting prelims test:', { test_id, answers_count: Object.keys(answers).length, time_taken_seconds });

    // Get test data
    const { data: test, error: fetchError } = await supabase
      .from('upsc_prelims_tests')
      .select('*')
      .eq('id', test_id)
      .eq('student_id', user.id)
      .single();

    if (fetchError || !test) throw new Error('Test not found');

    // Calculate score
    const questions = test.questions_data as any[];
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    let unanswered = 0;
    const questionAnalysis: any[] = [];
    const subjectWiseScore: any = {};

    questions.forEach((question: any) => {
      const userAnswer = answers[question.question_id];
      const isCorrect = userAnswer === question.correct_answer;
      const isAttempted = userAnswer !== undefined && userAnswer !== null;

      if (!isAttempted) {
        unanswered++;
      } else if (isCorrect) {
        correctAnswers++;
      } else {
        incorrectAnswers++;
      }

      // Subject-wise tracking
      if (!subjectWiseScore[question.subject]) {
        subjectWiseScore[question.subject] = {
          attempted: 0,
          correct: 0,
          incorrect: 0,
          score: 0,
          total_questions: 0
        };
      }
      subjectWiseScore[question.subject].total_questions++;
      if (isAttempted) {
        subjectWiseScore[question.subject].attempted++;
        if (isCorrect) {
          subjectWiseScore[question.subject].correct++;
          subjectWiseScore[question.subject].score += question.marks || 2;
        } else {
          subjectWiseScore[question.subject].incorrect++;
          subjectWiseScore[question.subject].score -= (test.test_metadata?.negative_marking || 0.66);
        }
      }

      questionAnalysis.push({
        question_id: question.question_id,
        question_number: question.question_number,
        subject: question.subject,
        topic: question.topic,
        user_answer: userAnswer || null,
        correct_answer: question.correct_answer,
        is_correct: isCorrect,
        is_attempted: isAttempted,
        marks: isAttempted ? (isCorrect ? (question.marks || 2) : -(test.test_metadata?.negative_marking || 0.66)) : 0,
        time_spent: null, // Could track per question if needed
      });
    });

    // Calculate total score
    const totalScore = correctAnswers * 2 - incorrectAnswers * (test.test_metadata?.negative_marking || 0.66);
    const maxScore = test.total_questions * 2;
    const percentage = (totalScore / maxScore) * 100;

    // Calculate accuracy
    const attempted = correctAnswers + incorrectAnswers;
    const accuracy = attempted > 0 ? (correctAnswers / attempted) * 100 : 0;

    // Update test with results
    const { data: updatedTest, error: updateError } = await supabase
      .from('upsc_prelims_tests')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        student_answers: answers,
        score: Math.max(0, totalScore), // Don't allow negative scores
        percentage: Math.max(0, percentage),
        correct_answers: correctAnswers,
        incorrect_answers: incorrectAnswers,
        unanswered: unanswered,
        time_taken_seconds,
        question_analysis: questionAnalysis,
        subject_wise_score: subjectWiseScore,
        accuracy_percentage: accuracy,
      })
      .eq('id', test_id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating test:', updateError);
      throw updateError;
    }

    return new Response(JSON.stringify({ 
      test: updatedTest,
      summary: {
        total_questions: test.total_questions,
        attempted,
        correct: correctAnswers,
        incorrect: incorrectAnswers,
        unanswered,
        score: Math.max(0, totalScore),
        max_score: maxScore,
        percentage: Math.max(0, percentage),
        accuracy,
        time_taken_minutes: Math.round(time_taken_seconds / 60),
        subject_wise_score: subjectWiseScore,
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in submit-prelims-test:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});