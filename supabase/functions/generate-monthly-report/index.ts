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

    const { studentId, month } = await req.json();
    const userId = studentId || user.id;
    const reportMonth = month || new Date().toISOString().split('T')[0].substring(0, 7) + '-01';

    console.log('Generating monthly report for user:', userId, 'month:', reportMonth);

    // Get date range for the month
    const startDate = new Date(reportMonth);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    // Get progress for the month
    const { data: progressData } = await supabase
      .from('student_progress')
      .select('*')
      .eq('student_id', userId)
      .gte('date', startDate.toISOString().split('T')[0])
      .lte('date', endDate.toISOString().split('T')[0]);

    const totalQuestions = progressData?.reduce((sum, p) => sum + (p.questions_asked || 0), 0) || 0;
    const totalHints = progressData?.reduce((sum, p) => sum + (p.hints_used || 0), 0) || 0;
    const totalTime = progressData?.reduce((sum, p) => sum + (p.time_spent_minutes || 0), 0) || 0;

    // Get subjects data
    const subjectsMap = new Map();
    progressData?.forEach(p => {
      const subjects = p.subjects as any[] || [];
      subjects.forEach((s: any) => {
        if (!subjectsMap.has(s.subject)) {
          subjectsMap.set(s.subject, {
            subject: s.subject,
            questions: 0,
            time: 0,
            topics: []
          });
        }
        const subj = subjectsMap.get(s.subject);
        subj.questions += s.questions_asked || 0;
        subj.time += s.time_spent_minutes || 0;
      });
    });

    // Get mastery data for topics
    const { data: masteryData } = await supabase
      .from('topic_mastery')
      .select('subject, topic, mastery_status, mastered_at')
      .eq('student_id', userId)
      .eq('mastery_status', 'mastered')
      .gte('mastered_at', startDate.toISOString())
      .lte('mastered_at', endDate.toISOString());

    const topicsMastered = masteryData?.length || 0;

    // Group mastered topics by subject
    masteryData?.forEach(m => {
      if (subjectsMap.has(m.subject)) {
        subjectsMap.get(m.subject).topics.push(m.topic);
      }
    });

    // Get weak areas cleared
    const { data: weakAreasStart } = await supabase
      .from('topic_mastery')
      .select('id')
      .eq('student_id', userId)
      .in('mastery_status', ['struggling', 'failed'])
      .lt('updated_at', startDate.toISOString());

    const { data: weakAreasEnd } = await supabase
      .from('topic_mastery')
      .select('id')
      .eq('student_id', userId)
      .in('mastery_status', ['struggling', 'failed'])
      .lt('updated_at', endDate.toISOString());

    const weakAreasCleared = (weakAreasStart?.length || 0) - (weakAreasEnd?.length || 0);

    // Calculate average mastery time
    const { data: masteryTimes } = await supabase
      .from('topic_mastery')
      .select('created_at, mastered_at')
      .eq('student_id', userId)
      .eq('mastery_status', 'mastered')
      .gte('mastered_at', startDate.toISOString())
      .lte('mastered_at', endDate.toISOString());

    let avgMasteryTime = 0;
    if (masteryTimes && masteryTimes.length > 0) {
      const times = masteryTimes.map(m => {
        const start = new Date(m.created_at).getTime();
        const end = new Date(m.mastered_at).getTime();
        return (end - start) / (1000 * 60); // minutes
      });
      avgMasteryTime = times.reduce((a, b) => a + b, 0) / times.length;
    }

    // Get predictions for improvement
    const { data: predictions } = await supabase
      .from('grade_predictions')
      .select('subject, predicted_improvement')
      .eq('student_id', userId)
      .gte('prediction_date', startDate.toISOString())
      .lte('prediction_date', endDate.toISOString());

    const avgPredictedImprovement = predictions && predictions.length > 0
      ? predictions.reduce((sum, p) => sum + (p.predicted_improvement || 0), 0) / predictions.length
      : 0;

    // Get actual improvement if available
    const { data: actualGrades } = await supabase
      .from('student_grades')
      .select('subject, percentage')
      .eq('student_id', userId)
      .gte('upload_date', startDate.toISOString())
      .lte('upload_date', endDate.toISOString())
      .neq('grade_type', 'baseline');

    let actualImprovement = null;
    if (actualGrades && actualGrades.length > 0) {
      // Calculate average improvement across subjects
      const improvements = await Promise.all(
        actualGrades.map(async (g) => {
          const { data: baseline } = await supabase
            .from('student_grades')
            .select('percentage')
            .eq('student_id', userId)
            .eq('subject', g.subject)
            .eq('grade_type', 'baseline')
            .order('upload_date', { ascending: false })
            .limit(1)
            .maybeSingle();

          return baseline ? g.percentage - baseline.percentage : 0;
        })
      );
      actualImprovement = improvements.reduce((a, b) => a + b, 0) / improvements.length;
    }

    // Engagement metrics
    const engagementMetrics = {
      daysActive: progressData?.length || 0,
      avgDailyTime: totalTime / (progressData?.length || 1),
      avgDailyQuestions: totalQuestions / (progressData?.length || 1),
      consistency: (progressData?.length || 0) / 30 * 100
    };

    // Create or update report
    const { data: reportData, error: reportError } = await supabase
      .from('learning_velocity_reports')
      .upsert({
        student_id: userId,
        report_month: reportMonth,
        topics_mastered: topicsMastered,
        weak_areas_cleared: Math.max(0, weakAreasCleared),
        avg_mastery_time_minutes: avgMasteryTime,
        questions_asked: totalQuestions,
        predicted_improvement: avgPredictedImprovement,
        actual_improvement: actualImprovement,
        subjects_data: Array.from(subjectsMap.values()),
        engagement_metrics: engagementMetrics
      }, {
        onConflict: 'student_id,report_month'
      })
      .select()
      .single();

    if (reportError) {
      console.error('Error creating report:', reportError);
      throw reportError;
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        report: reportData
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-monthly-report:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
