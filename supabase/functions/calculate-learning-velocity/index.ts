import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Get Monday of the week for a date
function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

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

    const { studentId, subject, weekStart } = await req.json();
    const userId = studentId || user.id;
    const targetWeek = weekStart || getWeekStart(new Date());

    console.log('Calculating learning velocity for:', userId, subject, targetWeek);

    const weekStartDate = new Date(targetWeek);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 7);

    // Get topic mastery progress for the week
    const { data: topicProgress } = await supabase
      .from('topic_mastery')
      .select('mastery_status, created_at, updated_at, mastery_score')
      .eq('student_id', userId)
      .eq('subject', subject)
      .gte('updated_at', weekStartDate.toISOString())
      .lt('updated_at', weekEndDate.toISOString());

    const topicsStarted = topicProgress?.filter(t => 
      new Date(t.created_at) >= weekStartDate && new Date(t.created_at) < weekEndDate
    ).length || 0;

    const topicsCompleted = topicProgress?.filter(t => 
      t.mastery_status === 'mastered'
    ).length || 0;

    // Get test performance for the week
    const { data: testSessions } = await supabase
      .from('mastery_test_sessions')
      .select('score, status, completed_at')
      .eq('student_id', userId)
      .eq('subject', subject)
      .gte('completed_at', weekStartDate.toISOString())
      .lt('completed_at', weekEndDate.toISOString());

    const masteryTestsTaken = testSessions?.length || 0;
    const masteryTestsPassed = testSessions?.filter(t => t.score >= 70).length || 0;
    const avgMasteryScore = testSessions && testSessions.length > 0
      ? testSessions.reduce((sum, t) => sum + t.score, 0) / testSessions.length
      : null;

    // Get daily activity for the week
    const { data: dailyProgress } = await supabase
      .from('student_progress')
      .select('time_spent_minutes, questions_asked, date')
      .eq('student_id', userId)
      .gte('date', targetWeek)
      .lt('date', weekEndDate.toISOString().split('T')[0])
      .order('date', { ascending: true });

    const timeSpentMinutes = dailyProgress?.reduce((sum, d) => sum + (d.time_spent_minutes || 0), 0) || 0;
    const questionsAttempted = dailyProgress?.reduce((sum, d) => sum + (d.questions_asked || 0), 0) || 0;

    // Calculate consistency score (based on daily activity variance)
    let consistencyScore = 0;
    if (dailyProgress && dailyProgress.length > 1) {
      const dailyMinutes = dailyProgress.map(d => d.time_spent_minutes || 0);
      const mean = dailyMinutes.reduce((a, b) => a + b, 0) / dailyMinutes.length;
      const variance = dailyMinutes.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyMinutes.length;
      const stdDev = Math.sqrt(variance);
      const coefficientOfVariation = mean > 0 ? stdDev / mean : 0;
      
      // Lower CV = higher consistency. Convert to 0-100 scale
      consistencyScore = Math.max(0, Math.min(100, 100 - (coefficientOfVariation * 100)));
    }

    // Get answer verification data
    const { data: verifications } = await supabase
      .from('answer_verifications')
      .select('is_correct, created_at')
      .eq('student_id', userId)
      .gte('created_at', weekStartDate.toISOString())
      .lt('created_at', weekEndDate.toISOString());

    const questionsCorrect = verifications?.filter(v => v.is_correct).length || 0;

    // Calculate improvement rate (compare to previous week)
    const prevWeekStart = new Date(weekStartDate);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);
    
    const { data: prevWeekVelocity } = await supabase
      .from('learning_velocity')
      .select('velocity_score, avg_mastery_score')
      .eq('student_id', userId)
      .eq('subject', subject)
      .eq('week_start_date', prevWeekStart.toISOString().split('T')[0])
      .maybeSingle();

    let improvementRate = null;
    if (prevWeekVelocity && avgMasteryScore !== null && prevWeekVelocity.avg_mastery_score !== null) {
      improvementRate = avgMasteryScore - prevWeekVelocity.avg_mastery_score;
    }

    // Calculate overall velocity score (0-100)
    // Based on: topics completed (30%), questions correct rate (30%), time invested (20%), consistency (20%)
    const topicsScore = Math.min(100, (topicsCompleted / Math.max(1, topicsStarted)) * 100) * 0.3;
    const accuracyScore = questionsAttempted > 0 ? (questionsCorrect / questionsAttempted) * 100 * 0.3 : 0;
    const effortScore = Math.min(100, (timeSpentMinutes / 300) * 100) * 0.2; // 300 min = 5 hours per week target
    const consistencyComponent = consistencyScore * 0.2;
    
    // PHASE 2 FIX: Clamp velocity score to 100 (was exceeding in some cases)
    const velocityScore = Math.min(100, topicsScore + accuracyScore + effortScore + consistencyComponent);

    console.log('Velocity calculation:', {
      topicsScore,
      accuracyScore,
      effortScore,
      consistencyComponent,
      velocityScore
    });

    // Insert or update velocity record
    const { data: velocityData, error: velocityError } = await supabase
      .from('learning_velocity')
      .upsert({
        student_id: userId,
        subject: subject,
        week_start_date: targetWeek,
        topics_started: topicsStarted,
        topics_completed: topicsCompleted,
        questions_attempted: questionsAttempted,
        questions_correct: questionsCorrect,
        time_spent_minutes: timeSpentMinutes,
        mastery_tests_taken: masteryTestsTaken,
        mastery_tests_passed: masteryTestsPassed,
        avg_mastery_score: avgMasteryScore,
        improvement_rate: improvementRate,
        consistency_score: Math.round(consistencyScore * 10) / 10,
        velocity_score: Math.round(velocityScore * 10) / 10
      }, {
        onConflict: 'student_id,subject,week_start_date'
      })
      .select()
      .single();

    if (velocityError) {
      console.error('Error storing velocity:', velocityError);
      throw velocityError;
    }

    // Update algorithm metrics
    await supabase
      .from('algorithm_metrics')
      .insert({
        metric_type: 'learning_velocity_calculated',
        subject: subject,
        value: velocityScore,
        sample_size: dailyProgress?.length || 0,
        metadata: {
          week: targetWeek,
          consistency_score: consistencyScore,
          topics_completed: topicsCompleted
        }
      });

    return new Response(
      JSON.stringify({ 
        success: true,
        velocity: velocityData,
        insights: {
          velocity_rating: velocityScore >= 80 ? 'excellent' : velocityScore >= 60 ? 'good' : velocityScore >= 40 ? 'moderate' : 'needs_improvement',
          consistency_rating: consistencyScore >= 80 ? 'very_consistent' : consistencyScore >= 60 ? 'consistent' : 'variable',
          improvement_trend: improvementRate ? (improvementRate > 5 ? 'accelerating' : improvementRate > 0 ? 'improving' : 'stable') : 'insufficient_data'
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in calculate-learning-velocity:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});