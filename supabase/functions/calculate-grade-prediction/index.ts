import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authorization = req.headers.get('Authorization');
    if (!authorization) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authorization.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { studentId, subject } = await req.json();
    const userId = studentId || user.id;

    console.log('Calculating grade prediction for user:', userId, 'subject:', subject);

    // Get baseline grade
    const { data: baselineGrade } = await supabase
      .from('student_grades')
      .select('percentage')
      .eq('student_id', userId)
      .eq('subject', subject)
      .eq('grade_type', 'baseline')
      .order('upload_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!baselineGrade) {
      return new Response(
        JSON.stringify({ error: 'No baseline grade found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get mastery data for the subject
    const { data: masteryData } = await supabase
      .from('topic_mastery')
      .select('mastery_status, questions_answered, questions_correct')
      .eq('student_id', userId)
      .eq('subject', subject);

    const topicsMastered = masteryData?.filter(t => t.mastery_status === 'mastered').length || 0;
    const totalTopics = masteryData?.length || 1;
    const topicsMasteredPercentage = (topicsMastered / totalTopics) * 100;

    // Get test performance
    const { data: testSessions } = await supabase
      .from('mastery_test_sessions')
      .select('score, status')
      .eq('student_id', userId)
      .eq('subject', subject)
      .eq('status', 'completed');

    const testScores = testSessions?.map(t => t.score) || [];
    const avgTestScore = testScores.length > 0 
      ? testScores.reduce((a, b) => a + b, 0) / testScores.length 
      : 0;
    const testPassRate = testScores.length > 0
      ? (testScores.filter(s => s >= 70).length / testScores.length) * 100
      : 0;

    // Get engagement metrics
    const { data: progressData } = await supabase
      .from('student_progress')
      .select('time_spent_minutes, questions_asked')
      .eq('student_id', userId)
      .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

    const totalTimeSpent = progressData?.reduce((sum, p) => sum + (p.time_spent_minutes || 0), 0) || 0;
    const totalQuestions = progressData?.reduce((sum, p) => sum + (p.questions_asked || 0), 0) || 0;
    const daysActive = progressData?.length || 0;
    const engagementConsistency = daysActive >= 20 ? 100 : (daysActive / 20) * 100;

    // Calculate weak areas cleared
    const { data: weakTopics } = await supabase
      .from('topic_mastery')
      .select('mastery_status')
      .eq('student_id', userId)
      .eq('subject', subject)
      .in('mastery_status', ['struggling', 'failed']);

    const weakAreasCount = weakTopics?.length || 0;
    const weakAreaImprovement = weakAreasCount > 0 ? ((totalTopics - weakAreasCount) / totalTopics) * 100 : 100;

    // Prediction formula (weighted)
    const predictedImprovement = 
      (topicsMasteredPercentage * 0.3) +
      (testPassRate * 0.4) +
      (engagementConsistency * 0.2) +
      (weakAreaImprovement * 0.1);

    const predictedGrade = Math.min(100, baselineGrade.percentage + (predictedImprovement * 0.25));
    const confidenceScore = Math.min(100, 
      (topicsMastered >= 5 ? 40 : topicsMastered * 8) +
      (testScores.length >= 3 ? 40 : testScores.length * 13) +
      (daysActive >= 15 ? 20 : daysActive * 1.33)
    );

    const metrics = {
      topicsMastered,
      totalTopics,
      topicsMasteredPercentage,
      avgTestScore,
      testPassRate,
      totalTimeSpent,
      totalQuestions,
      daysActive,
      engagementConsistency,
      weakAreasCount,
      weakAreaImprovement
    };

    // Insert prediction
    const { data: predictionData, error: predictionError } = await supabase
      .from('grade_predictions')
      .insert({
        student_id: userId,
        subject,
        predicted_grade: predictedGrade,
        confidence_score: confidenceScore,
        baseline_grade: baselineGrade.percentage,
        predicted_improvement: predictedGrade - baselineGrade.percentage,
        based_on_metrics: metrics
      })
      .select()
      .single();

    if (predictionError) {
      console.error('Error inserting prediction:', predictionError);
      throw predictionError;
    }

    // Update impact analytics
    await supabase
      .from('impact_analytics')
      .upsert({
        student_id: userId,
        subject,
        current_predicted_grade: predictedGrade,
        platform_hours: totalTimeSpent / 60,
        topics_mastered: topicsMastered,
        test_pass_rate: testPassRate,
        weak_areas_cleared: totalTopics - weakAreasCount,
        engagement_consistency: engagementConsistency,
        last_updated: new Date().toISOString()
      }, {
        onConflict: 'student_id,subject'
      });

    return new Response(
      JSON.stringify({ 
        success: true, 
        prediction: predictionData,
        metrics
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in calculate-grade-prediction:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
