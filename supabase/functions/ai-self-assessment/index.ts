import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * AI Self-Assessment Function
 * Continuously learns from student outcomes to improve prediction accuracy
 * No human experts - pure AI learning from data patterns
 */

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    console.log('AI Self-Assessment: Analyzing prediction accuracy patterns');

    // Analyze mastery test patterns
    const { data: masteryTests, error: masteryError } = await supabaseClient
      .from('mastery_test_sessions')
      .select(`
        *,
        mastery_question_responses(ai_feedback, is_correct, difficulty)
      `)
      .eq('status', 'completed')
      .gte('completed_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('completed_at', { ascending: false });

    if (masteryError) {
      console.error('Error fetching mastery tests:', masteryError);
      throw masteryError;
    }

    // Analyze learning velocity trends
    const { data: velocityData, error: velocityError } = await supabaseClient
      .from('learning_velocity')
      .select('*')
      .gte('week_start_date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
      .order('week_start_date', { ascending: false });

    if (velocityError) {
      console.error('Error fetching velocity:', velocityError);
    }

    const insights = {
      totalTests: masteryTests?.length || 0,
      aiAccuracyByDifficulty: {} as Record<string, { correct: number; total: number; accuracy: number }>,
      improvementPatterns: [] as any[],
      calibrationInsights: [] as any[],
    };

    // Analyze AI accuracy by difficulty level
    masteryTests?.forEach(test => {
      const responses = Array.isArray(test.mastery_question_responses) ? test.mastery_question_responses : [];
      responses.forEach((response: any) => {
        const difficulty = response.difficulty || 'medium';
        if (!insights.aiAccuracyByDifficulty[difficulty]) {
          insights.aiAccuracyByDifficulty[difficulty] = { correct: 0, total: 0, accuracy: 0 };
        }
        insights.aiAccuracyByDifficulty[difficulty].total++;
        if (response.is_correct) {
          insights.aiAccuracyByDifficulty[difficulty].correct++;
        }
      });
    });

    // Calculate accuracy percentages
    Object.keys(insights.aiAccuracyByDifficulty).forEach(difficulty => {
      const stats = insights.aiAccuracyByDifficulty[difficulty];
      stats.accuracy = (stats.correct / stats.total) * 100;
    });

    // Identify improvement patterns from learning velocity
    if (velocityData && velocityData.length > 1) {
      for (let i = 0; i < velocityData.length - 1; i++) {
        const current = velocityData[i];
        const previous = velocityData[i + 1];
        
        if (current.velocity_score && previous.velocity_score) {
          const improvement = current.velocity_score - previous.velocity_score;
          if (Math.abs(improvement) > 0.1) {
            insights.improvementPatterns.push({
              student_id: current.student_id,
              subject: current.subject,
              improvement,
              week: current.week_start_date,
              trend: improvement > 0 ? 'improving' : 'declining',
            });
          }
        }
      }
    }

    // Generate calibration insights
    for (const [difficulty, stats] of Object.entries(insights.aiAccuracyByDifficulty)) {
      if (stats.accuracy < 80) {
        insights.calibrationInsights.push({
          area: `${difficulty} difficulty questions`,
          accuracy: stats.accuracy,
          recommendation: 'AI should be more conservative with predictions in this area',
          action: 'increase_sampling',
        });
      } else if (stats.accuracy > 95 && stats.total > 50) {
        insights.calibrationInsights.push({
          area: `${difficulty} difficulty questions`,
          accuracy: stats.accuracy,
          recommendation: 'AI is highly accurate in this area',
          action: 'decrease_sampling',
        });
      }
    }

    // Store self-assessment results
    await supabaseClient.from('algorithm_metrics').insert({
      metric_type: 'ai_self_assessment',
      subject: 'all',
      value: Object.values(insights.aiAccuracyByDifficulty).reduce((sum, s) => sum + s.accuracy, 0) / Object.keys(insights.aiAccuracyByDifficulty).length || 0,
      sample_size: insights.totalTests,
      metadata: {
        insights,
        timestamp: new Date().toISOString(),
      },
    });

    console.log('AI Self-Assessment complete:', insights);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'AI self-assessment completed',
        insights,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in ai-self-assessment:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
